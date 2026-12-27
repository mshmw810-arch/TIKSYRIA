import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase browser client.
 *
 * Only PUBLIC values are read here: the project URL and the `anon` key.
 * The anon key is designed to be shipped to browsers — every table is protected
 * by Row Level Security (see `supabase/migrations`). A `service_role` key must
 * NEVER be placed in a VITE_* variable, so we actively refuse to boot with one.
 */

const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? "").trim();
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? "").trim();

/** Reads the `role` claim out of a JWT without verifying it (client-side sanity check only). */
function jwtRole(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = JSON.parse(atob(payload.padEnd(payload.length + ((4 - (payload.length % 4)) % 4), "=")));
    return typeof json?.role === "string" ? json.role : null;
  } catch {
    return null;
  }
}

const looksLikeUrl = /^https?:\/\/[^\s]+$/i.test(rawUrl);
const hasKey = rawKey.length > 20;
const privilegedKey = rawKey ? jwtRole(rawKey) === "service_role" : false;

/** Human-readable reason the client is unavailable, or null when everything is fine. */
export const supabaseConfigError: "missing" | "bad_url" | "service_role_key" | null = privilegedKey
  ? "service_role_key"
  : !rawUrl && !rawKey
    ? "missing"
    : !looksLikeUrl || !hasKey
      ? "bad_url"
      : null;

export const supabaseConfigured = supabaseConfigError === null;

const STORAGE_KEY = "tiksyria:auth:v1";
const REMEMBER_KEY = "tiksyria:auth:remember";

/**
 * "Remember me" decides where the session lives:
 * localStorage (survives restarts) or sessionStorage (dies with the tab).
 */
export function setRememberSession(remember: boolean) {
  try {
    localStorage.setItem(REMEMBER_KEY, remember ? "1" : "0");
  } catch {
    /* storage unavailable */
  }
}

function rememberSession(): boolean {
  try {
    return localStorage.getItem(REMEMBER_KEY) !== "0";
  } catch {
    return true;
  }
}

const authStorage = {
  getItem(key: string) {
    try {
      return localStorage.getItem(key) ?? sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key: string, value: string) {
    try {
      if (rememberSession()) {
        localStorage.setItem(key, value);
        sessionStorage.removeItem(key);
      } else {
        sessionStorage.setItem(key, value);
        localStorage.removeItem(key);
      }
    } catch {
      /* storage unavailable */
    }
  },
  removeItem(key: string) {
    try {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    } catch {
      /* storage unavailable */
    }
  },
};

let client: SupabaseClient | null = null;

/** Returns the singleton client, or null when the project is not configured. */
export function getSupabase(): SupabaseClient | null {
  if (!supabaseConfigured) return null;
  if (!client) {
    client = createClient(rawUrl, rawKey, {
      auth: {
        storage: authStorage,
        storageKey: STORAGE_KEY,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      global: {
        headers: { "x-client-info": "tiksyria-dashboard/1.0" },
      },
    });
  }
  return client;
}

/** Absolute URL used for auth e-mails / OAuth returns. */
export function authRedirect(path: string): string {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return `${origin}${path}`;
}
