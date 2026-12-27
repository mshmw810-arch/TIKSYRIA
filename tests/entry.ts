/**
 * Entry point bundled by `tests/auth.integration.mjs`.
 * Re-exports the real modules so the harness can drive them in Node.
 */
export { auth, passwordIssues, EMAIL_RE, normalizeEmail } from "@/services/auth";
export { settingsRepo, mergeSettings } from "@/services/settingsRepo";
export { setRememberSession, supabaseConfigured, supabaseConfigError } from "@/lib/supabase";
