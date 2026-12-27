/**
 * Regression test for the "stuck on /account" bug.
 *
 * Signs in, walks through several dashboard sections from the sidebar, opens
 * the account page, then navigates back to the dashboard — which used to leave
 * the user trapped on /account.
 *
 * Run: SMOKE_EMAIL=... SMOKE_PASSWORD=... node tests/navigation.smoke.mjs
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = process.env.SMOKE_URL ?? "http://127.0.0.1:5173";
// Unique port per run: a leftover headless browser from an earlier failed run
// would otherwise answer /json/list and we would drive its stale page.
const PORT = 9400 + Math.floor(Math.random() * 300);
const EDGE = process.env.EDGE_PATH ?? "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const EMAIL = process.env.SMOKE_EMAIL;
const PASSWORD = process.env.SMOKE_PASSWORD;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let failures = 0;
const log = [];
const check = (name, ok, detail = "") => {
  log.push(`  ${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? ` — ${detail}` : ""}`);
  if (!ok) failures += 1;
};

async function waitFor(fn, timeout = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try {
      const v = await fn();
      if (v) return v;
    } catch {
      /* retry */
    }
    await sleep(200);
  }
  throw new Error("timeout");
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener("message", (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const { resolve, reject } = this.pending.get(m.id);
        this.pending.delete(m.id);
        m.error ? reject(new Error(m.error.message)) : resolve(m.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
  async eval(expression) {
    const r = await this.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text ?? "eval failed");
    return r.result?.value;
  }
}

const fill = (sel, val, i = 0) => `(() => {
  const el = document.querySelectorAll(${JSON.stringify(sel)})[${i}];
  if (!el) return 'missing';
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(val)});
  el.dispatchEvent(new Event('input', { bubbles: true }));
  return 'ok';
})()`;

const clickText = (text) => `(() => {
  const el = [...document.querySelectorAll('button, a')].find(b => b.innerText.trim() === ${JSON.stringify(text)});
  if (!el) return false;
  el.click();
  return true;
})()`;

async function main() {
  if (!EMAIL || !PASSWORD) throw new Error("Set SMOKE_EMAIL and SMOKE_PASSWORD");
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "tiksyria-nav-"));
  const child = spawn(
    EDGE,
    [
      "--headless=new", "--disable-gpu", "--no-sandbox", "--disable-crash-reporter",
      "--no-first-run", "--no-default-browser-check", `--remote-debugging-port=${PORT}`,
      "--window-size=1500,1000", `--user-data-dir=${profile}`, `${BASE}/login`,
    ],
    { stdio: "ignore" },
  );

  try {
    const target = await waitFor(async () => {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      return (await res.json()).find((t) => t.type === "page" && t.url.includes("/login"));
    });
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      ws.addEventListener("open", res, { once: true });
      ws.addEventListener("error", rej, { once: true });
    });
    const cdp = new CDP(ws);
    await cdp.send("Runtime.enable");
    await cdp.send("Network.enable");
    const netLog = [];
    ws.addEventListener("message", (e) => {
      const m = JSON.parse(e.data);
      if (m.method === "Network.requestWillBeSent" && /auth\/v1/.test(m.params.request.url)) netLog.push(`REQ ${m.params.request.method} ${m.params.request.url.split("?")[0]}`);
      if (m.method === "Network.responseReceived" && /auth\/v1/.test(m.params.response.url)) netLog.push(`RES ${m.params.response.status}`);
      if (m.method === "Network.loadingFailed") netLog.push(`FAIL ${m.params.errorText}`);
    });

    // --- login ---------------------------------------------------------
    await waitFor(() => cdp.eval(`!!document.querySelector('form input[type="email"]')`));
    await sleep(3000); // let the Supabase client finish restoring the session
    await cdp.eval(`(() => {
      const set = (sel, v) => {
        const el = document.querySelector(sel);
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      };
      set('form input[type="email"]', ${JSON.stringify(EMAIL)});
      set('form input[type="password"]', ${JSON.stringify(PASSWORD)});
      return 'ok';
    })()`);
    await sleep(700); // let React commit the controlled values before submitting
    await cdp.eval(`document.querySelector('form button[type="submit"]').click()`);
    // Wait in one go: polling while the auth request is in flight is flaky here.
    await sleep(12000);
    let path = await cdp.eval(`location.pathname`);
    if (path !== "/") {
      await sleep(8000);
      path = await cdp.eval(`location.pathname`);
    }
    const body = await cdp.eval(`document.body.innerText`);
    check("login lands on the dashboard", path === "/", `path=${path} text=${body.replace(/\s+/g, " ").slice(0, 120)}`);
    if (path !== "/") {
      log.push(`  INFO  auth traffic: ${netLog.join(" | ") || "none"}`);
      throw new Error("login failed");
    }

    // --- sidebar navigation between sections ---------------------------
    const sections = [
      { label: "المتجر", marker: "المتجر" },
      { label: "الأهداف والإجراءات", marker: "الأهداف" },
      { label: "الإحصائيات", marker: "الإحصائيات" },
      { label: "التعليقات", marker: "التعليقات" },
    ];
    for (const s of sections) {
      const clicked = await cdp.eval(clickText(s.label));
      check(`sidebar opens «${s.label}»`, clicked === true);
      await sleep(900);
      const body = await cdp.eval(`document.body.innerText`);
      check(`«${s.label}» content is visible`, body.includes(s.marker));
      const stillDash = await cdp.eval(`location.pathname === "/"`);
      check(`«${s.label}» keeps the dashboard route`, stillDash === true);
    }

    // --- account page + escaping it ------------------------------------
    await cdp.eval(`document.querySelector('button[aria-haspopup="menu"]')?.click()`);
    await sleep(400);
    const items = await cdp.eval(`[...document.querySelectorAll('[role="menuitem"]')].map(b => b.innerText.trim())`);
    check("account menu lists its actions", Array.isArray(items) && items.length >= 3, JSON.stringify(items).slice(0, 120));
    await cdp.eval(`[...document.querySelectorAll('[role="menuitem"]')].find(b => b.innerText.includes('تعديل الملف الشخصي'))?.click()`);
    await sleep(1500);
    const accountPath = await cdp.eval(`location.pathname`);
    check("account page opens from the menu", accountPath === "/account", `path=${accountPath}`);
    const accountText = await cdp.eval(`document.body.innerText`);
    check("account page shows the e-mail", accountText.includes(EMAIL));

    const usernameShown = /@[a-z0-9_]{3,20}/i.test(accountText) || accountText.includes("اسم المستخدم");
    check("account page exposes a username", usernameShown === true, accountText.slice(0, 140));

    // The original bug: after /account the sidebar did nothing.
    const back = await cdp.eval(clickText("الرئيسية"));
    check("sidebar «الرئيسية» is clickable from /account", back === true);
    await sleep(1200);
    const pathAfter = await cdp.eval(`location.pathname`);
    check("leaving /account resets the route to the dashboard", pathAfter === "/", `path=${pathAfter}`);
    const homeText = await cdp.eval(`document.body.innerText`);
    check("dashboard home renders after leaving /account", homeText.includes("مرحباً بك في") || homeText.includes("الرئيسية"));

    const store = await cdp.eval(clickText("المتجر"));
    await sleep(900);
    const storeText = await cdp.eval(`document.body.innerText`);
    check("can navigate to another section right after /account", store === true && storeText.includes("المتجر"));

    // --- refresh keeps the session -------------------------------------
    await cdp.send("Page.enable");
    await cdp.send("Page.navigate", { url: `${BASE}/` });
    await sleep(3500);
    const afterReload = await cdp.eval(`location.pathname`);
    const reloadText = await cdp.eval(`document.body.innerText`);
    check("refresh keeps the session (no login loop)", afterReload === "/" && !reloadText.includes("مرحباً بعودتك"), `path=${afterReload}`);

    ws.close();
  } finally {
    try { child.kill(); } catch { /* ignore */ }
    await sleep(400);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* ignore */ }
  }

  console.log("\nTIKSYRIA navigation check\n" + log.join("\n"));
  const total = log.filter((l) => l.includes("PASS") || l.includes("FAIL")).length;
  console.log(`\n${total - failures}/${total} checks passed`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error("\nnavigation check failed:", e.message);
  console.log(log.join("\n"));
  process.exit(1);
});
