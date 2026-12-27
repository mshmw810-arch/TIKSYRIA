/**
 * Checks the state of a build that has NO Supabase credentials:
 * it must show the setup card (never a fake login) and offer guest mode,
 * which is explicitly local-only.
 *
 * Run: node tests/ui.setup.mjs   (dev server on :5173 without VITE_SUPABASE_*)
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = process.env.SMOKE_URL ?? "http://127.0.0.1:5173";
const PORT = 9334;
const EDGE = process.env.EDGE_PATH ?? "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";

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

async function main() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "tiksyria-setup-"));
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
    { stdio: "ignore" },
  );

  try {
    const target = await waitFor(async () => {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      return (await res.json()).find((t) => t.type === "page" && t.url.includes("/login"));
    }, { label: "devtools target" });

    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      ws.addEventListener("open", res, { once: true });
      ws.addEventListener("error", rej, { once: true });
    });
    const cdp = new CDP(ws);
    await cdp.send("Runtime.enable");

    const text = await waitFor(() => cdp.eval(`document.body.innerText`), { label: "rendered body" });
    check("setup headline explains the missing configuration", text.includes("اربط Supabase"), text.slice(0, 120));
    check("setup lists the numbered steps", text.includes("supabase.com") && text.includes("VITE_SUPABASE_URL") && text.includes("Vercel"));
    check("no password field is shown", (await cdp.eval(`!document.querySelector('input[type="password"]')`)) === true);
    check("no fake sign-in button", (await cdp.eval(`!document.querySelector('form button[type="submit"]')`)) === true);
    check("guest entry is offered", text.includes("المتابعة كزائر"));
    check("guest mode is described as local-only", text.includes("هذا المتصفح فقط"));

    // Guest entry keeps the dashboard usable, clearly labelled.
    await cdp.eval(`[...document.querySelectorAll('button')].find(b => b.innerText.includes('المتابعة كزائر'))?.click()`);
    await waitFor(() => cdp.eval(`location.pathname === "/"`), { label: "guest dashboard" });
    const guestFlag = await cdp.eval(`localStorage.getItem('tiksyria:guest')`);
    check("guest flag persisted", guestFlag === "1");
    const dash = await waitFor(() => cdp.eval(`document.body.innerText.includes('مرحباً بك في')`), { label: "dashboard content" });
    check("dashboard opens in guest mode", dash === true);
    const noSession = await cdp.eval(`!localStorage.getItem('tiksyria:auth:v1')`);
    check("guest mode creates no auth session", noSession === true);

    ws.close();
  } finally {
    try {
      child.kill();
    } catch {
      /* ignore */
    }
    await sleep(400);
    try {
      fs.rmSync(profile, { recursive: true, force: true });
    } catch {
      /* the browser may still hold a handle on its profile directory */
    }
  }

  console.log("\nTIKSYRIA setup-screen smoke\n" + log.join("\n"));
  console.log(`\n${log.length - failures}/${log.length} checks passed`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error("\nsetup smoke failed:", e.message);
  console.log(log.join("\n"));
  process.exit(1);
});
