/**
 * Verifies the deployed Supabase project from the outside:
 *   - password sign-in through the Auth REST API
 *   - profiles + user_settings rows are readable by their owner
 *   - the same tables are NOT readable with the public anon key alone (RLS)
 *   - writes are scoped to the owner
 *
 * Usage:
 *   SMOKE_EMAIL=... SMOKE_PASSWORD=... node tests/live-rls.mjs
 */
import fs from "node:fs";

const env = Object.fromEntries(
  fs
    .readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l.trim() && !l.startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    }),
);

const URL_BASE = env.VITE_SUPABASE_URL;
const ANON = env.VITE_SUPABASE_ANON_KEY;
const EMAIL = process.env.SMOKE_EMAIL;
const PASSWORD = process.env.SMOKE_PASSWORD;

let failures = 0;
const log = [];
function check(name, ok, detail = "") {
  log.push(`  ${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? ` — ${detail}` : ""}`);
  if (!ok) failures += 1;
}

async function main() {
  if (!URL_BASE || !ANON) throw new Error("Missing Supabase env values in .env");
  if (!EMAIL || !PASSWORD) throw new Error("Set SMOKE_EMAIL and SMOKE_PASSWORD");

  // 1. password grant
  const tokenRes = await fetch(`${URL_BASE}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: ANON, "content-type": "application/json" },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  const session = await tokenRes.json();
  check("password grant succeeds", tokenRes.ok && !!session.access_token, `status=${tokenRes.status} ${session.error_description ?? session.msg ?? ""}`);
  if (!session.access_token) return;

  const uid = session.user?.id;
  check("user e-mail matches", session.user?.email?.toLowerCase() === EMAIL.toLowerCase(), session.user?.email);
  check("e-mail is confirmed", !!session.user?.email_confirmed_at);

  const authed = { apikey: ANON, authorization: `Bearer ${session.access_token}` };

  // 2. owner can read their profile
  const profRes = await fetch(`${URL_BASE}/rest/v1/profiles?select=id,full_name,locale&id=eq.${uid}`, { headers: authed });
  const profiles = await profRes.json();
  check("profiles row readable by its owner", Array.isArray(profiles) && profiles.length === 1, JSON.stringify(profiles).slice(0, 160));
  check("profile was created by the signup trigger", profiles?.[0]?.full_name?.length > 0, JSON.stringify(profiles?.[0]));

  // 3. owner can read their settings
  const setRes = await fetch(`${URL_BASE}/rest/v1/user_settings?select=user_id,data,updated_at`, { headers: authed });
  const rows = await setRes.json();
  check("user_settings row readable by its owner", Array.isArray(rows) && rows.length === 1, JSON.stringify(rows).slice(0, 160));
  check("settings contain the dashboard document", !!rows?.[0]?.data?.alerts, Object.keys(rows?.[0]?.data ?? {}).join(",").slice(0, 120));
  check("settings row belongs to the signed-in user", rows?.[0]?.user_id === uid);

  // 4. the anon key alone must not read anything (RLS)
  const anonSet = await fetch(`${URL_BASE}/rest/v1/user_settings?select=*`, { headers: { apikey: ANON } }).then((r) => r.json());
  const anonProf = await fetch(`${URL_BASE}/rest/v1/profiles?select=*`, { headers: { apikey: ANON } }).then((r) => r.json());
  check("RLS hides user_settings from anonymous callers", Array.isArray(anonSet) && anonSet.length === 0, JSON.stringify(anonSet).slice(0, 160));
  check("RLS hides profiles from anonymous callers", Array.isArray(anonProf) && anonProf.length === 0, JSON.stringify(anonProf).slice(0, 160));

  // 5. owner-only write: patching another user's row must not work
  const otherId = "00000000-0000-0000-0000-000000000000";
  const patchRes = await fetch(`${URL_BASE}/rest/v1/user_settings?user_id=eq.${otherId}`, {
    method: "PATCH",
    headers: { ...authed, "content-type": "application/json", prefer: "return=representation" },
    body: JSON.stringify({ data: { hacked: true } }),
  });
  const patched = await patchRes.json().catch(() => []);
  check("cannot modify another user's settings", Array.isArray(patched) && patched.length === 0, JSON.stringify(patched).slice(0, 160));

  // 6. round-trip write for the owner
  const writeRes = await fetch(`${URL_BASE}/rest/v1/user_settings?user_id=eq.${uid}`, {
    method: "PATCH",
    headers: { ...authed, "content-type": "application/json", prefer: "return=representation" },
    body: JSON.stringify({ data: { ...(rows?.[0]?.data ?? {}), lastUsername: "rls_check" } }),
  });
  const written = await writeRes.json().catch(() => []);
  check("owner can write their own settings", Array.isArray(written) && written[0]?.data?.lastUsername === "rls_check", JSON.stringify(written).slice(0, 160));

  // 7. revoke the session
  // --- usernames -------------------------------------------------------
  const profBefore = await fetch(`${URL_BASE}/rest/v1/profiles?select=username&id=eq.${uid}`, { headers: authed }).then((r) => r.json());
  check("profile has an auto-generated username", typeof profBefore?.[0]?.username === "string" && profBefore[0].username.length >= 3, JSON.stringify(profBefore));

  const fresh = `tk_${Date.now().toString().slice(-8)}`;
  const avail = await fetch(`${URL_BASE}/rest/v1/rpc/username_available`, {
    method: "POST",
    headers: { ...authed, "content-type": "application/json" },
    body: JSON.stringify({ candidate: fresh }),
  }).then((r) => r.json());
  check("username_available reports a free handle", avail === true, JSON.stringify(avail));

  const setRes2 = await fetch(`${URL_BASE}/rest/v1/rpc/set_username`, {
    method: "POST",
    headers: { ...authed, "content-type": "application/json" },
    body: JSON.stringify({ candidate: fresh }),
  });
  const newName = await setRes2.json().catch(() => null);
  check("set_username stores the new handle", newName === fresh, JSON.stringify(newName));

  const profAfter = await fetch(`${URL_BASE}/rest/v1/profiles?select=username&id=eq.${uid}`, { headers: authed }).then((r) => r.json());
  check("username persisted on the profile", profAfter?.[0]?.username === fresh, JSON.stringify(profAfter));

  const bad = await fetch(`${URL_BASE}/rest/v1/rpc/set_username`, {
    method: "POST",
    headers: { ...authed, "content-type": "application/json" },
    body: JSON.stringify({ candidate: "ab" }),
  }).then((r) => r.json());
  check("too-short usernames are rejected", !!bad?.message, JSON.stringify(bad));

  const out = await fetch(`${URL_BASE}/auth/v1/logout`, { method: "POST", headers: { apikey: ANON, authorization: `Bearer ${session.access_token}` } });
  check("logout endpoint accepts the session", out.status === 204 || out.status === 200, `status=${out.status}`);
}

main()
  .catch((e) => {
    check("unexpected failure", false, e.message);
  })
  .finally(() => {
    console.log("\nTIKSYRIA live RLS check\n" + log.join("\n"));
    const total = log.length;
    console.log(`\n${total - failures}/${total} checks passed`);
    process.exit(failures === 0 ? 0 : 1);
  });
