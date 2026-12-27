/**
 * Verifies the Store page shows only the alert designs (no category chips).
 * Uses the mock Supabase so it can sign in without a real e-mail.
 *
 * Run: node tests/store.smoke.mjs   (dev server with mock env on :5176)
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = process.env.SMOKE_URL ?? "http://127.0.0.1:5176";
const PORT = 9338;
const EDGE = process.env.EDGE_PATH ?? "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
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
    await sleep(250);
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

async function main() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "tiksyria-store-"));
  const child = spawn(
    EDGE,
    [
      "--headless=new", "--disable-gpu", "--no-sandbox", "--disable-crash-reporter",
      "--no-first-run", "--no-default-browser-check", `--remote-debugging-port=${PORT}`,
      "--window-size=1440,1000", `--user-data-dir=${profile}`, `${BASE}/login`,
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

    await waitFor(() => cdp.eval(`!!document.querySelector('form input[type="email"]')`));
    await cdp.eval(fill('form input[type="email"]', "store@tiksyria.test"));
    await cdp.eval(fill('form input[type="password"]', "Gold2026pass"));
    await cdp.eval(`document.querySelector('form button[type="submit"]').click()`);
    try {
      await waitFor(() => cdp.eval(`location.pathname === "/"`), { label: "login" });
    } catch (e) {
      const path = await cdp.eval(`location.pathname`);
      const body = await cdp.eval(`document.body.innerText`);
      log.push(`  INFO  after login: path=${path} text=${body.replace(/\s+/g, " ").slice(0, 200)}`);
      throw e;
    }

    await cdp.eval(`history.pushState({}, '', '/store'); window.dispatchEvent(new PopStateEvent('popstate'))`);
    await waitFor(() => cdp.eval(`location.pathname === "/store"`));
    await sleep(2500);

    const text = await cdp.eval(`document.body.innerText`);
    const cards = await cdp.eval(`document.querySelectorAll('button') && [...document.querySelectorAll('div')].filter(d => d.textContent?.trim() === 'معاينة').length`);

    check("store page renders", text.includes("المتجر"));
    check("alert designs are listed", text.includes("التاج الذهبي") && text.includes("مطر الماس"), text.slice(0, 120));
    check("design count badge shows 12", text.includes("12"));
    check("gift/follow/like/share/custom chips are gone", !text.includes("هدايا") && !text.includes("متابعات") && !text.includes("إعجابات") && !text.includes("مشاركات") && !text.includes("مخصص"), text.slice(0, 160));
    check("every card is labelled as an alert", (text.match(/الأليرتات/g) ?? []).length >= 10, String((text.match(/الأليرتات/g) ?? []).length));
    check("preview panel still present", text.includes("المعاينة") || text.includes("اختر") || text.includes("معاينة"), "");
    log.push(`  INFO  preview buttons: ${cards}`);

    ws.close();
  } finally {
    try { child.kill(); } catch { /* ignore */ }
    await sleep(400);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* ignore */ }
  }

  console.log("\nTIKSYRIA store check\n" + log.join("\n"));
  const total = log.filter((l) => l.includes("PASS") || l.includes("FAIL")).length;
  console.log(`\n${total - failures}/${total} checks passed`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error("\nstore check failed:", e.message);
  console.log(log.join("\n"));
  process.exit(1);
});
