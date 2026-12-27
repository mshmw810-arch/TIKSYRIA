/**
 * Checks that the "Continue with Google" button performs a real OAuth redirect:
 * app → Supabase /auth/v1/authorize → accounts.google.com.
 *
 * Run: node tests/google-oauth.mjs   (dev server on :5173)
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = process.env.SMOKE_URL ?? "http://127.0.0.1:5173";
const PORT = 9337;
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

async function main() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "tiksyria-oauth-"));
  const child = spawn(
    EDGE,
    [
      "--headless=new", "--disable-gpu", "--no-sandbox", "--disable-crash-reporter",
      "--no-first-run", "--no-default-browser-check", `--remote-debugging-port=${PORT}`,
      "--window-size=1440,950", `--user-data-dir=${profile}`, `${BASE}/login`,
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
    await cdp.send("Page.enable");

    const hasButton = await waitFor(() => cdp.eval(`!!document.querySelector('button svg path[fill="#EA4335"]')`));
    check("Google button is rendered", hasButton === true);

    const clicked = await cdp.eval(`(() => {
      const btn = [...document.querySelectorAll('button')].find(b => b.querySelector('svg path[fill="#EA4335"]'));
      if (!btn) return false;
      btn.click();
      return true;
    })()`);
    check("Google button clickable", clicked === true);

    // The app redirects to Supabase /auth/v1/authorize which then forwards to Google.
    const host = await waitFor(async () => {
      const href = await cdp.eval(`location.href`);
      if (href.includes("accounts.google.com")) return "accounts.google.com";
      if (href.includes("/auth/v1/authorize")) return "supabase-authorize";
      return null;
    });

    check("click starts a real OAuth redirect", host === "accounts.google.com" || host === "supabase-authorize", `host=${host}`);

    if (host === "supabase-authorize") {
      // Follow the redirect chain by waiting for the final URL.
      const finalHost = await waitFor(async () => {
        const href = await cdp.eval(`location.href`);
        return href.includes("accounts.google.com") ? "accounts.google.com" : null;
      }, 20000);
      check("Supabase forwards to Google", finalHost === "accounts.google.com");
    }

    const finalUrl = await cdp.eval(`location.href`);
    const text = await cdp.eval(`document.body.innerText`).catch(() => "");
    check("Google sign-in page is reachable", /accounts\.google\.com/.test(finalUrl), finalUrl.slice(0, 90));
    check("Google does not show a client/redirect error", !/Error 400|redirect_uri_mismatch|invalid_client/i.test(text), text.slice(0, 120));

    log.push(`  INFO  final URL: ${finalUrl.split("?")[0]}`);
    ws.close();
  } finally {
    try { child.kill(); } catch { /* ignore */ }
    await sleep(400);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* ignore */ }
  }

  console.log("\nTIKSYRIA Google OAuth check\n" + log.join("\n"));
  const total = log.filter((l) => l.includes("PASS") || l.includes("FAIL")).length;
  console.log(`\n${total - failures}/${total} checks passed`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error("\nGoogle OAuth check failed:", e.message);
  console.log(log.join("\n"));
  process.exit(1);
});
