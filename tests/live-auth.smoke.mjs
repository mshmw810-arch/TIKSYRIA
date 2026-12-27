/**
 * Live end-to-end test against a REAL Supabase project.
 *
 * Two phases (Supabase requires e-mail confirmation, which a headless browser
 * cannot complete on its own):
 *
 *   SMOKE_MODE=signup  → fills the signup form, expects the /verify-email screen
 *   SMOKE_MODE=login   → signs in with an already-confirmed account, checks the
 *                        dashboard, the account page, sign-out and a second login
 *
 * Run:
 *   SMOKE_MODE=signup SMOKE_EMAIL=you+test@gmail.com SMOKE_PASSWORD=... node tests/live-auth.smoke.mjs
 *   SMOKE_MODE=login  SMOKE_EMAIL=you+test@gmail.com SMOKE_PASSWORD=... node tests/live-auth.smoke.mjs
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = process.env.SMOKE_URL ?? "http://127.0.0.1:5175";
const MODE = process.env.SMOKE_MODE ?? "signup";
const PORT = 9336;
const EDGE = process.env.EDGE_PATH ?? "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const stamp = Date.now().toString().slice(-7);
const EMAIL = process.env.SMOKE_EMAIL ?? `tikflux8+e2e${stamp}@gmail.com`;
const PASSWORD = process.env.SMOKE_PASSWORD ?? `Tk${stamp}!a9Zq`;
const NAME = "TIKSYRIA E2E";

let failures = 0;
const log = [];
function check(name, ok, detail = "") {
  log.push(`  ${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? ` — ${detail}` : ""}`);
  if (!ok) failures += 1;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, { timeout = 20000, interval = 250, label = "condition" } = {}) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try {
      const v = await fn();
      if (v) return v;
    } catch {
      /* retry */
    }
    await sleep(interval);
  }
  throw new Error(`Timed out waiting for ${label}`);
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

const fill = (selector, value, index = 0) => `(() => {
  const el = document.querySelectorAll(${JSON.stringify(selector)})[${index}];
  if (!el) return 'missing';
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(el, ${JSON.stringify(value)});
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  return 'ok';
})()`;

async function main() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "tiksyria-live-"));
  const startPath = MODE === "signup" ? "/signup" : "/login";
  const child = spawn(
    EDGE,
    [
      "--headless=new", "--disable-gpu", "--no-sandbox", "--disable-crash-reporter",
      "--no-first-run", "--no-default-browser-check", `--remote-debugging-port=${PORT}`,
      "--window-size=1440,950", `--user-data-dir=${profile}`, `${BASE}${startPath}`,
    ],
    { stdio: "ignore" },
  );

  try {
    const target = await waitFor(async () => {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      return (await res.json()).find((t) => t.type === "page" && t.url.includes(startPath));
    }, { label: "devtools target" });

    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      ws.addEventListener("open", res, { once: true });
      ws.addEventListener("error", rej, { once: true });
    });
    const cdp = new CDP(ws);
    await cdp.send("Runtime.enable");
    await cdp.send("Page.enable");

    if (MODE === "signup") {
      await waitFor(() => cdp.eval(`document.querySelectorAll('form input[type="password"]').length === 2`), { label: "signup form" });
      check("signup form renders", true);

      await cdp.eval(fill('form input:not([type="email"]):not([type="password"]):not([type="checkbox"])', NAME));
      await cdp.eval(fill('form input[type="email"]', EMAIL));
      await cdp.eval(fill('form input[type="password"]', PASSWORD, 0));
      await cdp.eval(fill('form input[type="password"]', PASSWORD, 1));
      await cdp.eval(`(() => { const c = document.querySelector('input[type="checkbox"]'); if (c && !c.checked) c.click(); return true; })()`);
      await sleep(300);
      await cdp.eval(`document.querySelector('form button[type="submit"]').click()`);

      const outcome = await waitFor(async () => {
        const p = await cdp.eval(`location.pathname`);
        return p === "/" || p === "/verify-email" ? p : null;
      }, { label: "signup outcome", timeout: 30000 });

      check("Supabase accepted the signup", true, "");
      check("confirmation screen shown for the new address", outcome === "/verify-email", `path=${outcome}`);
      log.push(`  INFO  e-mail used: ${EMAIL}`);
    } else {
      await waitFor(() => cdp.eval(`!!document.querySelector('form input[type="email"]')`), { label: "login form" });
      check("login form renders", true);

      await cdp.eval(fill('form input[type="email"]', EMAIL));
      await cdp.eval(fill('form input[type="password"]', PASSWORD, 0));
      await cdp.eval(`document.querySelector('form button[type="submit"]').click()`);

      const errText = await cdp.eval(`document.body.innerText`);
      const landed = await waitFor(async () => {
        const p = await cdp.eval(`location.pathname`);
        if (p === "/") return "/";
        if (errText.includes("يرجى تأكيد") || errText.includes("البريد الإلكتروني أو كلمة المرور")) return p;
        return null;
      }, { label: "login outcome", timeout: 30000 });

      check("login reaches the dashboard", landed === "/", `path=${landed}`);
      if (landed !== "/") {
        log.push("  INFO  " + (await cdp.eval(`document.body.innerText`)).replace(/\s+/g, " ").slice(0, 240));
        ws.close();
        return;
      }

      const session = await cdp.eval(`JSON.parse(localStorage.getItem('tiksyria:auth:v1') || 'null')?.access_token || ''`);
      check("Supabase session stored in the browser", typeof session === "string" && session.length > 20);
      check("dashboard renders for the signed-in user", (await waitFor(() => cdp.eval(`document.body.innerText.includes('مرحباً بك في')`), { label: "dashboard" })) === true);

      await sleep(2500); // let the debounced settings sync reach Postgres

      await cdp.eval(`document.querySelector('button[aria-haspopup="menu"]')?.click()`);
      await sleep(300);
      await cdp.eval(`[...document.querySelectorAll('[role="menuitem"]')].find(b => b.innerText.includes('تعديل الملف الشخصي'))?.click()`);
      await waitFor(() => cdp.eval(`location.pathname === "/account"`), { label: "account page" });
      const accountText = await cdp.eval(`document.body.innerText`);
      check("account page shows the real e-mail", accountText.includes(EMAIL));
      check("account page shows a verified e-mail", accountText.includes("موثّق"));

      await cdp.eval(`document.querySelector('button[aria-haspopup="menu"]')?.click()`);
      await sleep(300);
      await cdp.eval(`[...document.querySelectorAll('[role="menuitem"]')].find(b => b.innerText.trim() === 'تسجيل الخروج')?.click()`);
      await waitFor(() => cdp.eval(`location.pathname === "/login"`), { label: "logout" });
      check("sign out returns to /login", true);
      check("session cleared on sign out", (await cdp.eval(`!localStorage.getItem('tiksyria:auth:v1')`)) === true);

      await cdp.eval(fill('form input[type="email"]', EMAIL));
      await cdp.eval(fill('form input[type="password"]', PASSWORD, 0));
      await cdp.eval(`document.querySelector('form button[type="submit"]').click()`);
      await waitFor(() => cdp.eval(`location.pathname === "/"`), { label: "second login" });
      check("sign in again with the same account", true);
    }

    ws.close();
  } finally {
    try { child.kill(); } catch { /* ignore */ }
    await sleep(400);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* ignore */ }
  }

  const total = log.filter((l) => l.includes("PASS") || l.includes("FAIL")).length;
  console.log(`\nTIKSYRIA live auth [${MODE}] (${EMAIL})\n` + log.join("\n"));
  console.log(`\n${total - failures}/${total} checks passed`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error("\nlive auth test failed:", e.message);
  console.log(log.join("\n"));
  process.exit(1);
});
