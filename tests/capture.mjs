/**
 * Captures screenshots of the app with headless Edge (DevTools protocol).
 * Usage: node tests/capture.mjs <base-url> <out-dir> [routes...]
 * Example: node tests/capture.mjs http://127.0.0.1:5175 screenshots /login /signup
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = process.argv[2] ?? "http://127.0.0.1:5175";
const OUT = path.resolve(process.argv[3] ?? "screenshots");
const ROUTES = process.argv.slice(4).length ? process.argv.slice(4) : ["/login", "/signup"];
const PORT = 9335;
const EDGE = process.env.EDGE_PATH ?? "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const WIDTH = 1440;
const HEIGHT = 940;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, timeout = 20000) {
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
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "tiksyria-shot-"));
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
      `--window-size=${WIDTH},${HEIGHT}`,
      `--user-data-dir=${profile}`,
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  try {
    const target = await waitFor(async () => {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      return (await res.json()).find((t) => t.type === "page");
    });
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      ws.addEventListener("open", res, { once: true });
      ws.addEventListener("error", rej, { once: true });
    });
    const cdp = new CDP(ws);
    await cdp.send("Runtime.enable");
    await cdp.send("Page.enable");
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });

    for (const route of ROUTES) {
      if (route === "/" && process.env.SMOKE_EMAIL) {
        // Sign in first so the dashboard can be captured behind the auth gate.
        await cdp.send("Page.navigate", { url: `${BASE}/login` });
        await sleep(2400);
        await cdp.send("Runtime.evaluate", {
          expression: `(() => {
            const fill = (sel, val) => {
              const el = document.querySelector(sel);
              Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, val);
              el.dispatchEvent(new Event('input', { bubbles: true }));
            };
            fill('form input[type="email"]', ${JSON.stringify(process.env.SMOKE_EMAIL)});
            fill('form input[type="password"]', ${JSON.stringify(process.env.SMOKE_PASSWORD ?? "")});
            document.querySelector('form button[type="submit"]').click();
          })()`,
        });
        await sleep(3200);
      } else {
        await cdp.send("Page.navigate", { url: BASE + route });
      }
      await sleep(2600);
      const shot = await cdp.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
      const name = route === "/" ? "home" : route.replace(/^\//, "").replace(/\//g, "-");
      const file = path.join(OUT, `${name}.png`);
      fs.writeFileSync(file, Buffer.from(shot.data, "base64"));
      console.log(`saved ${file}`);
    }
    ws.close();
  } finally {
    try {
      child.kill();
    } catch {
      /* ignore */
    }
    await sleep(500);
    try {
      fs.rmSync(profile, { recursive: true, force: true });
    } catch {
      /* browser may still hold the profile */
    }
  }
}

main().catch((e) => {
  console.error("capture failed:", e.message);
  process.exit(1);
});
