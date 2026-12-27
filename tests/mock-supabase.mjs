/**
 * Minimal stand-in for Supabase (GoTrue + PostgREST) used for local UI checks.
 * Start: node tests/mock-supabase.mjs [port]
 * Then point VITE_SUPABASE_URL at it, e.g. http://127.0.0.1:54321
 *
 * Credentials accepted: any confirmed e-mail with password "Gold2026pass".
 */
import http from "node:http";

const PORT = Number(process.argv[2] ?? 54321);
const users = new Map();
const settings = new Map();
const profiles = new Map();

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
  "access-control-expose-headers": "*",
  "access-control-max-age": "600",
};

function send(res, status, body, extra = {}) {
  res.writeHead(status, { "content-type": "application/json", ...CORS, ...extra });
  res.end(body === undefined ? "" : JSON.stringify(body));
}

function session(user) {
  const token = `access-${user.id}`;
  return {
    access_token: token,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: `refresh-${user.id}`,
    user: {
      id: user.id,
      aud: "authenticated",
      role: "authenticated",
      email: user.email,
      email_confirmed_at: user.confirmed ? new Date().toISOString() : null,
      confirmed_at: user.confirmed ? new Date().toISOString() : null,
      created_at: user.created_at,
      app_metadata: { provider: "email", providers: ["email"] },
      user_metadata: { full_name: user.full_name ?? null, locale: "ar" },
      identities: [],
    },
  };
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") return send(res, 204, undefined);

  const url = new URL(req.url, "http://127.0.0.1");
  let raw = "";
  for await (const chunk of req) raw += chunk;
  let body = {};
  try {
    body = raw ? JSON.parse(raw) : {};
  } catch {
    body = {};
  }

  const token = (req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
  const me = () => [...users.values()].find((u) => token === `access-${u.id}` || token === `refresh-${u.id}`);

  if (url.pathname === "/auth/v1/signup" && req.method === "POST") {
    const email = String(body.email ?? "").toLowerCase();
    if (users.has(email)) return send(res, 400, { code: "user_already_exists", message: "User already registered" });
    const user = { id: crypto.randomUUID(), email, password: body.password, confirmed: false, created_at: new Date().toISOString(), full_name: body.data?.full_name };
    users.set(email, user);
    return send(res, 200, { user: session(user).user, session: null });
  }

  if (url.pathname === "/auth/v1/token") {
    const grant = url.searchParams.get("grant_type");
    if (grant === "password") {
      const email = String(body.email ?? "").toLowerCase();
      const user = users.get(email) ?? { id: crypto.randomUUID(), email, password: body.password, confirmed: true, created_at: new Date().toISOString() };
      users.set(email, user);
      if (body.password !== "Gold2026pass") return send(res, 400, { code: "invalid_credentials", error: "invalid_grant", message: "Invalid login credentials" });
      if (!user.confirmed) return send(res, 400, { code: "email_not_confirmed", error: "invalid_grant", message: "Email not confirmed" });
      return send(res, 200, session(user));
    }
    if (grant === "refresh_token") {
      const user = me() ?? [...users.values()][0];
      if (!user) return send(res, 400, { code: "invalid_grant", message: "Invalid Refresh Token" });
      return send(res, 200, session(user));
    }
  }

  if (url.pathname === "/auth/v1/recover") return send(res, 200, {});
  if (url.pathname === "/auth/v1/logout") return send(res, 204, undefined);

  if (url.pathname === "/auth/v1/user") {
    const user = me();
    if (!user) return send(res, 401, { message: "Invalid token" });
    if (req.method === "PUT" && body.password) user.password = body.password;
    return send(res, 200, session(user).user);
  }

  if (url.pathname === "/rest/v1/user_settings") {
    const user = me();
    if (!user) return send(res, 401, { message: "JWT missing" });
    if (req.method === "GET") {
      const row = settings.get(user.id);
      return send(res, 200, row ? [{ data: row.data, updated_at: row.updated_at }] : []);
    }
    if (req.method === "POST") {
      const row = Array.isArray(body) ? body[0] : body;
      settings.set(user.id, { data: row.data, updated_at: new Date().toISOString() });
      return send(res, 201, undefined);
    }
  }

  if (url.pathname === "/rest/v1/profiles") {
    const user = me();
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

  return send(res, 404, { message: `No mock route for ${req.method} ${url.pathname}` });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`mock supabase on http://127.0.0.1:${PORT}`);
});
