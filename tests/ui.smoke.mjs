/**
 * Browser smoke test for the auth flow.
 *
 * Launches headless Edge with the DevTools protocol, drives the real UI:
 *   /login → type credentials → submit → dashboard → account page → sign out.
 *
 * Requires: dev server on http://127.0.0.1:5174 (with .env.local pointing at
 * tests/mock-supabase.mjs) and tests/mock-supabase.mjs running on :54321.
 *
 * Run: node tests/ui.smoke.mjs
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = process.env.SMOKE_URL ?? "http://127.0.0.1:5174";
const PORT = 9333;
const EDGE = process.env.EDGE_PATH ?? "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const EMAIL = "smoke@tiksyria.test";
const PASSWORD = "Gold2026pass";

let failures = 0;
const log = [];
function check(name, ok, detail = "") {
  log.push(`  ${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? ` — ${detail}` : ""}`);
  if (!ok) failures += 1;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, { timeout = 15000, interval = 200, label = "condition" } = {}) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    try {
      const value = await fn();
      if (value) return value;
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
    ws.addEventListener("message", (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
  async eval(expression) {
    const result = await this.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text ?? "evaluation failed");
    return result.result?.value;
  }
}

async function main() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "tiksyria-smoke-"));
  const child = spawn(
    EDGE,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--disable-crash-reporter",
      "--no-first-run",
      "--no-default-browser-check",
      `--remote-debugging-port=${PORT}`,
      "--window-size=1440,900",
      `--user-data-dir=${profile}`,
      `${BASE}/login`,
    ],
    { stdio: "ignore", detached: false },
  );

  try {
    const target = await waitFor(
      async () => {
        const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
        const list = await res.json();
        return list.find((t) => t.type === "page" && t.url.includes("/login"));
      },
      { label: "devtools target" },
    );

    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener("open", resolve, { once: true });
      ws.addEventListener("error", reject, { once: true });
    });
    const cdp = new CDP(ws);
    await cdp.send("Runtime.enable");
    await cdp.send("Page.enable");

    // --- 1. the login form is really rendered -------------------------------
    const hasForm = await waitFor(
      () => cdp.eval(`!!document.querySelector('form input[type="email"]') && !!document.querySelector('form input[type="password"]')`),
      { label: "login form" },
    );
    check("login form renders with e-mail + password", hasForm === true);
    const title = await cdp.eval(`document.querySelector('h1')?.innerText ?? ""`);
    check("headline greets the user", /TIKSYRIA/.test(title), title);
    const google = await cdp.eval(`!!document.querySelector('button svg path[fill="#EA4335"]')`);
    check("Google button uses the official mark", google === true);

    // --- 2. client-side validation blocks empty submits ---------------------
    await cdp.eval(`document.querySelector('form button[type="submit"]').click()`);
    await sleep(400);
    const stillLogin = await cdp.eval(`location.pathname`);
    const invalidShown = await cdp.eval(`document.body.innerText.includes('يرجى إدخال بريد إلكتروني صحيح')`);
    check("empty submit stays on /login", stillLogin === "/login", stillLogin);
    check("empty submit shows a validation message", invalidShown === true);

    // --- 3. wrong password surfaces the mapped error ------------------------
    const fill = (selector, value) => `(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(el, ${JSON.stringify(value)});
      el.dispatchEvent(new Event('input', { bubbles: true }));
    })()`;
    await cdp.eval(fill('form input[type="email"]', EMAIL));
    await cdp.eval(fill('form input[type="password"]', "wrong-password"));
    await cdp.eval(`document.querySelector('form button[type="submit"]').click()`);
    await waitFor(() => cdp.eval(`document.body.innerText.includes('البريد الإلكتروني أو كلمة المرور غير صحيحة')`), { label: "invalid credentials message" });
    check("wrong password shows the Arabic credentials error", true);

    // --- 4. correct password lands on the dashboard -------------------------
    await cdp.eval(fill('form input[type="password"]', PASSWORD));
    await cdp.eval(`document.querySelector('form button[type="submit"]').click()`);
    await waitFor(() => cdp.eval(`location.pathname === "/"`), { label: "redirect to dashboard" });
    const sessionStored = await cdp.eval(`!!localStorage.getItem('tiksyria:auth:v1')`);
    check("session persisted after login", sessionStored === true);
    const dashboard = await waitFor(() => cdp.eval(`document.body.innerText.includes('لوحة التحكم') || document.body.innerText.includes('مرحباً بك في')`), { label: "dashboard content" });
    check("dashboard renders for the signed-in user", dashboard === true);

    // --- 5. account page ----------------------------------------------------
    await cdp.eval(`document.querySelector('button[aria-haspopup="menu"]')?.click()`);
    await sleep(250);
    await cdp.eval(`[...document.querySelectorAll('[role="menuitem"]')].find(b => b.innerText.includes('تعديل الملف الشخصي'))?.click()`);
    await waitFor(() => cdp.eval(`location.pathname === "/account"`), { label: "account route" });
    const accountText = await cdp.eval(`document.body.innerText`);
    check("account page shows the e-mail", accountText.includes(EMAIL));
    check("account page exposes profile + security sections", accountText.includes("الملف الشخصي") && accountText.includes("الأمان"));
    check("account page shows the sync panel", accountText.includes("بياناتي"));

    // --- 6. sign out returns to /login and clears the session ---------------
    await cdp.eval(`document.querySelector('button[aria-haspopup="menu"]')?.click()`);
    await sleep(250);
    await cdp.eval(`[...document.querySelectorAll('button')].find(b => b.innerText.trim() === 'تسجيل الخروج')?.click()`);
    await waitFor(() => cdp.eval(`location.pathname === "/login"`), { label: "redirect after sign out" });
    const cleared = await cdp.eval(`!localStorage.getItem('tiksyria:auth:v1')`);
    check("sign out clears the stored session", cleared === true);

    // --- 7. protected route bounces back to /login --------------------------
    await cdp.eval(`history.pushState({}, '', '/account'); window.dispatchEvent(new PopStateEvent('popstate'))`);
    await waitFor(() => cdp.eval(`location.pathname === "/login" && location.search.includes('next=')`), { label: "guard redirect" });
    check("anonymous visit to /account is guarded", true);

    ws.close();
  } finally {
    try {
      child.kill();
    } catch {
      /* already gone */
    }
    await sleep(400);
    fs.rmSync(profile, { recursive: true, force: true });
  }

  console.log("\nTIKSYRIA UI smoke\n" + log.join("\n"));
  console.log(`\n${log.length - failures}/${log.length} checks passed`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error("\nUI smoke failed:", err.message);
  console.log(log.join("\n"));
  process.exit(1);
});
