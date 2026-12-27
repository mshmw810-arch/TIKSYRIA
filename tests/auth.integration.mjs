/**
 * Integration harness for the auth + settings layer.
 *
 * It boots a fake Supabase (GoTrue + PostgREST subset) on localhost, bundles the
 * real service layer with esbuild using that URL, and drives it through the same
 * calls the UI makes. This verifies request/response wiring, error mapping,
 * session persistence, bearer-token scoping and settings sync — without needing
 * a live project.
 *
 * Run: node tests/auth.integration.mjs
 */
import http from "node:http";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outFile = path.join(root, ".tmp", "auth-bundle.mjs");

let failures = 0;
const results = [];
function check(name, condition, detail = "") {
  if (condition) {
    results.push(`  PASS  ${name}`);
  } else {
    failures += 1;
    results.push(`  FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

/* ------------------------------------------------------------------ */
/* Fake Supabase                                                       */
/* ------------------------------------------------------------------ */
const users = new Map(); // email -> { id, email, password, confirmed, created_at }
const settingsRows = new Map(); // user_id -> { data, updated_at }
const profiles = new Map(); // user_id -> row
const calls = [];
let tokenCounter = 0;

const uid = () => crypto.randomUUID();
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");

function sessionFor(user) {
  tokenCounter += 1;
  return {
    access_token: `access-${tokenCounter}-${user.id}`,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: `refresh-${tokenCounter}`,
    user: {
      id: user.id,
      aud: "authenticated",
      role: "authenticated",
      email: user.email,
      email_confirmed_at: user.confirmed ? new Date().toISOString() : null,
      confirmed_at: user.confirmed ? new Date().toISOString() : null,
      created_at: user.created_at,
      updated_at: new Date().toISOString(),
      app_metadata: { provider: "email", providers: ["email"] },
      user_metadata: { full_name: user.full_name ?? null, locale: "ar" },
      identities: [],
    },
  };
}

function readBody(req) {
  return new Promise((resolve) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
}

function send(res, status, body, headers = {}) {
  const payload = body === undefined ? "" : JSON.stringify(body);
  res.writeHead(status, { "content-type": "application/json", ...headers });
  res.end(payload);
}

/** Maps the bearer token back to a user (stand-in for JWT verification). */
function userFromAuth(req) {
  const auth = req.headers.authorization ?? "";
  const token = auth.replace(/^Bearer\s+/i, "");
  for (const user of users.values()) {
    if (token.includes(user.id)) return user;
  }
  return null;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  const route = `${req.method} ${url.pathname}`;
  const raw = await new Promise((resolve) => {
    let data = "";
    req.on("data", (c) => (data += c));
    req.on("end", () => resolve(data));
  });
  let body = {};
  try {
    body = raw ? JSON.parse(raw) : {};
  } catch {
    body = {};
  }
  calls.push({ route, query: url.search, headers: req.headers, body, raw, time: Date.now() });

  // ---------------- auth ----------------
  if (route === "POST /auth/v1/signup") {
    const email = String(body.email ?? "").toLowerCase();
    if (users.has(email)) return send(res, 400, { code: "user_already_exists", message: "User already registered" });
    const user = { id: uid(), email, password: body.password, confirmed: false, created_at: new Date().toISOString(), full_name: body.data?.full_name };
    users.set(email, user);
    return send(res, 200, { user: sessionFor(user).user, session: null }); // confirmation required
  }

  if (route === "POST /auth/v1/token") {
    const grant = url.searchParams.get("grant_type");
    if (grant === "password") {
      const email = String(body.email ?? "").toLowerCase();
      const user = users.get(email);
      if (!user || user.password !== body.password) {
        return send(res, 400, { code: "invalid_credentials", error: "invalid_grant", message: "Invalid login credentials" });
      }
      if (!user.confirmed) {
        return send(res, 400, { code: "email_not_confirmed", error: "invalid_grant", message: "Email not confirmed" });
      }
      return send(res, 200, sessionFor(user));
    }
    if (grant === "refresh_token") {
      const first = [...users.values()][0];
      return send(res, 200, sessionFor(first));
    }
    return send(res, 400, { error: "unsupported_grant_type" });
  }

  if (route === "POST /auth/v1/recover") {
    const email = String(body.email ?? "").toLowerCase();
    if (!users.has(email)) return send(res, 200, {}); // Supabase does not leak existence
    return send(res, 200, {});
  }

  if (route === "PUT /auth/v1/user") {
    const user = userFromAuth(req);
    if (!user) return send(res, 401, { message: "Invalid token" });
    if (body.password) user.password = body.password;
    if (body.data) user.user_metadata_patch = body.data;
    return send(res, 200, sessionFor(user).user);
  }

  if (route === "GET /auth/v1/user") {
    const user = userFromAuth(req);
    if (!user) return send(res, 401, { message: "Invalid token" });
    return send(res, 200, sessionFor(user).user);
  }

  if (route === "POST /auth/v1/logout") {
    return send(res, 204);
  }

  // ---------------- PostgREST ----------------
  if (url.pathname === "/rest/v1/user_settings") {
    const user = userFromAuth(req);
    if (!user) return send(res, 401, { message: "JWT missing" });
    if (req.method === "GET") {
      const row = settingsRows.get(user.id);
      return send(res, 200, row ? [{ data: row.data, updated_at: row.updated_at }] : []);
    }
    if (req.method === "POST") {
      const row = Array.isArray(body) ? body[0] : body;
      settingsRows.set(user.id, { data: row.data, updated_at: row.updated_at ?? new Date().toISOString() });
      return send(res, 201, undefined, { prefer: "return=representation" });
    }
  }

  if (url.pathname === "/rest/v1/profiles") {
    const user = userFromAuth(req);
    if (!user) return send(res, 401, { message: "JWT missing" });
    if (req.method === "GET") {
      const row = profiles.get(user.id);
      return send(res, 200, row ? [row] : []);
    }
    if (req.method === "POST") {
      const row = Array.isArray(body) ? body[0] : body;
      profiles.set(row.id ?? user.id, { id: row.id ?? user.id, full_name: row.full_name ?? null, avatar_url: row.avatar_url ?? null, locale: row.locale ?? "ar" });
      return send(res, 201, undefined);
    }
  }

  return send(res, 404, { message: `No route for ${route}` });
});

/* ------------------------------------------------------------------ */
/* Build the real service layer against the fake server                */
/* ------------------------------------------------------------------ */
async function bundleServices(supabaseUrl, anonKey, outPath) {
  await build({
    entryPoints: [path.join(root, "tests", "entry.ts")],
    bundle: true,
    platform: "node",
    format: "esm",
    outfile: outPath,
    alias: { "@": path.join(root, "src") },
    define: {
      "import.meta.env": JSON.stringify({ VITE_SUPABASE_URL: supabaseUrl, VITE_SUPABASE_ANON_KEY: anonKey }),
    },
    logLevel: "silent",
  });
}

function polyfillStorage() {
  const make = () => {
    const map = new Map();
    return {
      getItem: (k) => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => map.set(k, String(v)),
      removeItem: (k) => map.delete(k),
      clear: () => map.clear(),
      key: (i) => [...map.keys()][i] ?? null,
      get length() {
        return map.size;
      },
    };
  };
  globalThis.localStorage = make();
  globalThis.sessionStorage = make();
}

/* ------------------------------------------------------------------ */
/* Scenarios                                                           */
/* ------------------------------------------------------------------ */
async function main() {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;
  const anonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9." + b64({ role: "anon" }) + ".signature";

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  polyfillStorage();
  await bundleServices(base, anonKey, outFile);
  const mod = await import(`file://${outFile.replace(/\\/g, "/")}?v=${Date.now()}`);
  const { auth, settingsRepo, mergeSettings, setRememberSession } = mod;

  // 1. sign-up returns "confirmation required" and asks for /verify-email
  const signUp = await auth.signUp({ fullName: "سامي اختبار", email: "Sami@Example.com", password: "Gold2026pass", locale: "ar" });
  const signupCall = calls.find((c) => c.route === "POST /auth/v1/signup");
  check("signUp succeeds", signUp.ok, JSON.stringify(signUp));
  check("signUp lower-cases the email", signupCall?.body?.email === "sami@example.com", signupCall?.raw?.slice(0, 120));
  check("signUp requires e-mail confirmation", signUp.ok && signUp.data.needsConfirmation === true);
  check("signUp redirects the confirmation e-mail to /verify-email", (signupCall?.query ?? "").includes("verify-email"), signupCall?.query);
  check("signUp forwards full_name + locale metadata", signupCall?.body?.data?.full_name === "سامي اختبار" && signupCall?.body?.data?.locale === "ar");

  // 2. unconfirmed login must fail with a mapped code
  const unconfirmed = await auth.signIn("sami@example.com", "Gold2026pass", true);
  check("unconfirmed login is rejected", !unconfirmed.ok && unconfirmed.code === "email_not_confirmed", JSON.stringify(unconfirmed));

  // 3. confirm the e-mail, then log in for real
  users.get("sami@example.com").confirmed = true;
  const login = await auth.signIn("sami@example.com", "Gold2026pass", true);
  check("signIn succeeds after confirmation", login.ok, JSON.stringify(login));
  check("signIn returns the user", login.ok && login.data.email === "sami@example.com");

  const persisted = JSON.parse(localStorage.getItem("tiksyria:auth:v1") ?? "null");
  check("session persisted in localStorage (remember me)", !!persisted?.access_token);
  const session = await auth.getSession();
  check("getSession restores the session", !!session?.access_token);

  // 4. wrong password
  const bad = await auth.signIn("sami@example.com", "nope-nope", true);
  check("wrong password → invalid_credentials", !bad.ok && bad.code === "invalid_credentials", JSON.stringify(bad));

  // 5. "remember me" off keeps the session in sessionStorage only
  setRememberSession(false);
  await auth.signIn("sami@example.com", "Gold2026pass", false);
  check("remember=off stores session in sessionStorage", !!sessionStorage.getItem("tiksyria:auth:v1") && !localStorage.getItem("tiksyria:auth:v1"));
  setRememberSession(true);
  await auth.signIn("sami@example.com", "Gold2026pass", true);

  // 6. password reset flow
  const reset = await auth.sendPasswordReset("Sami@Example.com");
  const recoverCall = calls.find((c) => c.route === "POST /auth/v1/recover");
  check("sendPasswordReset succeeds", reset.ok, JSON.stringify(reset));
  check("reset e-mail goes to /reset-password", (recoverCall?.query ?? "").includes("reset-password"), recoverCall?.query);

  const changed = await auth.updatePassword("NewGold2027");
  check("updatePassword succeeds", changed.ok, JSON.stringify(changed));
  const relogin = await auth.signIn("sami@example.com", "NewGold2027", true);
  check("new password works", relogin.ok, JSON.stringify(relogin));

  // 7. profile + settings sync (bearer scoping)
  const user = relogin.ok ? relogin.data : null;
  const profile = await auth.fetchProfile(user);
  check("profile falls back to metadata before the row exists", profile.fullName === "سامي اختبار", JSON.stringify(profile));

  const updated = await auth.updateProfile(user.id, { fullName: "Sami Tester", locale: "en" });
  check("updateProfile writes the row", updated.ok, JSON.stringify(updated));

  const merged = mergeSettings({ lang: "en", links: [{ id: "1", title: "Site", url: "https://x.dev", description: "" }] });
  check("mergeSettings fills every default", !!merged.alerts.gift && merged.links.length === 1 && merged.lang === "en");

  const pushedAt = await settingsRepo.push(user.id, merged);
  const row = settingsRows.get(user.id);
  check("settings pushed to user_settings", !!row && row.data.lang === "en");
  check("push returns an ISO timestamp", !Number.isNaN(Date.parse(pushedAt)));
  const bearer = calls.filter((c) => c.route === "POST /rest/v1/user_settings").pop()?.headers.authorization ?? "";
  check("REST calls carry the user bearer token", bearer.startsWith("Bearer access-"));

  const pulled = await settingsRepo.pull(user.id);
  check("settings pull returns the stored row", pulled?.settings.links[0]?.title === "Site");
  check("settings pull exposes updated_at", !!pulled?.updatedAt);

  // 8. sign-out clears the session
  const out = await auth.signOut();
  check("signOut succeeds", out.ok, JSON.stringify(out));
  const afterOut = await auth.getSession();
  check("session cleared after signOut", !afterOut?.access_token);

  // 9. a service_role key must be refused at boot
  const privileged = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9." + b64({ role: "service_role" }) + ".signature";
  await bundleServices(base, privileged, path.join(root, ".tmp", "auth-bundle-bad.mjs"));
  const badMod = await import(`file://${path.join(root, ".tmp", "auth-bundle-bad.mjs").replace(/\\/g, "/")}?v=${Date.now()}`);
  check("service_role key is detected", badMod.supabaseConfigured === false && badMod.supabaseConfigError === "service_role_key");

  // 10. missing configuration is reported, not faked
  await bundleServices("", "", path.join(root, ".tmp", "auth-bundle-empty.mjs"));
  const emptyMod = await import(`file://${path.join(root, ".tmp", "auth-bundle-empty.mjs").replace(/\\/g, "/")}?v=${Date.now()}`);
  const offline = await emptyMod.auth.signIn("a@b.co", "whatever", true);
  check("unconfigured build refuses to sign in", !offline.ok && offline.code === "not_configured", JSON.stringify(offline));

  console.log("\nTIKSYRIA auth integration\n" + results.join("\n"));
  console.log(`\n${results.length - failures}/${results.length} checks passed`);
  server.close();
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  server.close();
  process.exit(1);
});
