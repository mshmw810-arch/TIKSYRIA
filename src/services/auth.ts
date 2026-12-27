import type { AuthError, User } from "@supabase/supabase-js";
import { authRedirect, getSupabase, setRememberSession, supabaseConfigured } from "@/lib/supabase";
import type { Lang } from "@/types";

/** Machine-readable failure codes; the UI turns them into AR/EN copy. */
export type AuthErrorCode =
  | "not_configured"
  | "invalid_credentials"
  | "email_not_confirmed"
  | "user_exists"
  | "weak_password"
  | "same_password"
  | "rate_limit"
  | "expired_link"
  | "invalid_code"
  | "network"
  | "unknown";

export type AuthResult<T = null> = { ok: true; data: T } | { ok: false; code: AuthErrorCode; message: string };

const ok = <T,>(data: T): AuthResult<T> => ({ ok: true, data });
const fail = (code: AuthErrorCode, message: string): AuthResult<never> => ({ ok: false, code, message });

function mapAuthError(error: AuthError): AuthErrorCode {
  const code = (error.code ?? "").toLowerCase();
  const msg = (error.message ?? "").toLowerCase();
  if (code === "invalid_credentials" || msg.includes("invalid login credentials")) return "invalid_credentials";
  if (code === "email_not_confirmed" || msg.includes("email not confirmed")) return "email_not_confirmed";
  if (code === "user_already_exists" || code === "email_exists" || msg.includes("already registered")) return "user_exists";
  if (code === "weak_password" || msg.includes("password should be at least")) return "weak_password";
  if (code === "same_password" || msg.includes("different from the old password")) return "same_password";
  if (code.includes("rate_limit") || msg.includes("rate limit") || error.status === 429) return "rate_limit";
  if (code === "otp_expired" || msg.includes("expired") || msg.includes("invalid or has expired")) return "expired_link";
  if (error.status === 0 || msg.includes("failed to fetch") || msg.includes("networkerror")) return "network";
  return "unknown";
}

const notConfigured = () => fail("not_configured", "Supabase is not configured");

function client() {
  return getSupabase();
}

export const normalizeEmail = (value: string) => value.trim().toLowerCase();

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

/** Minimum viable password policy: 8+ chars, at least one letter and one digit. */
export function passwordIssues(password: string): string[] {
  const issues: string[] = [];
  if (password.length < 8) issues.push("length");
  if (!/[A-Za-z\u0600-\u06FF]/.test(password)) issues.push("letter");
  if (!/\d/.test(password)) issues.push("digit");
  return issues;
}

export interface Profile {
  id: string;
  fullName: string | null;
  avatarUrl: string | null;
  locale: Lang;
  username: string | null;
}

function profileFromUser(user: User): Profile {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const locale = meta.locale === "en" || meta.locale === "ar" ? (meta.locale as Lang) : "ar";
  return {
    id: user.id,
    fullName: (typeof meta.full_name === "string" && meta.full_name) || (typeof meta.name === "string" && meta.name) || null,
    avatarUrl: (typeof meta.avatar_url === "string" && meta.avatar_url) || (typeof meta.picture === "string" && meta.picture) || null,
    locale,
    username: null,
  };
}

export const auth = {
  get configured() {
    return supabaseConfigured;
  },

  async getSession() {
    const sb = client();
    if (!sb) return null;
    const { data } = await sb.auth.getSession();
    return data.session;
  },

  onAuthStateChange(callback: (user: User | null) => void) {
    const sb = client();
    if (!sb) return () => undefined;
    const { data } = sb.auth.onAuthStateChange((_event, session) => callback(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  },

  async signIn(email: string, password: string, remember: boolean): Promise<AuthResult<User>> {
    const sb = client();
    if (!sb) return notConfigured();
    setRememberSession(remember);
    try {
      const { data, error } = await sb.auth.signInWithPassword({ email: normalizeEmail(email), password });
      if (error) return fail(mapAuthError(error), error.message);
      if (!data.user) return fail("unknown", "No user returned");
      return ok(data.user);
    } catch {
      return fail("network", "Network request failed");
    }
  },

  async signUp(input: { fullName: string; email: string; password: string; locale: Lang }): Promise<AuthResult<{ needsConfirmation: boolean }>> {
    const sb = client();
    if (!sb) return notConfigured();
    try {
      const { data, error } = await sb.auth.signUp({
        email: normalizeEmail(input.email),
        password: input.password,
        options: {
          emailRedirectTo: authRedirect("/verify-email"),
          data: { full_name: input.fullName.trim(), locale: input.locale },
        },
      });
      if (error) return fail(mapAuthError(error), error.message);
      // With "Confirm email" enabled Supabase returns a user but no session.
      return ok({ needsConfirmation: !data.session });
    } catch {
      return fail("network", "Network request failed");
    }
  },

  async signInWithGoogle(nextPath = "/"): Promise<AuthResult<null>> {
    const sb = client();
    if (!sb) return notConfigured();
    try {
      const { error } = await sb.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: authRedirect(nextPath),
          queryParams: { prompt: "select_account" },
        },
      });
      if (error) return fail(mapAuthError(error), error.message);
      return ok(null); // browser is navigating to Google
    } catch {
      return fail("network", "Network request failed");
    }
  },

  async sendPasswordReset(email: string): Promise<AuthResult<null>> {
    const sb = client();
    if (!sb) return notConfigured();
    try {
      const { error } = await sb.auth.resetPasswordForEmail(normalizeEmail(email), {
        redirectTo: authRedirect("/reset-password"),
      });
      if (error) return fail(mapAuthError(error), error.message);
      return ok(null);
    } catch {
      return fail("network", "Network request failed");
    }
  },

  /** Re-sends the "confirm your email" message (Supabase `auth.resend`). */
  async resendConfirmation(email: string): Promise<AuthResult<null>> {
    const sb = client();
    if (!sb) return notConfigured();
    try {
      const { error } = await sb.auth.resend({
        type: "signup",
        email: normalizeEmail(email),
        options: { emailRedirectTo: authRedirect("/verify-email") },
      });
      if (error) return fail(mapAuthError(error), error.message);
      return ok(null);
    } catch {
      return fail("network", "Network request failed");
    }
  },

  /**
   * Verifies the 6-digit code from the signup e-mail (email OTP).
   * On success Supabase returns a real session, exactly like a password login.
   */
  async verifySignupCode(email: string, token: string): Promise<AuthResult<User>> {
    const sb = client();
    if (!sb) return notConfigured();
    const code = token.replace(/\D/g, "");
    if (code.length !== 6) return fail("invalid_code", "Code must be 6 digits");
    try {
      const { data, error } = await sb.auth.verifyOtp({ email: normalizeEmail(email), token: code, type: "signup" });
      if (error) {
        // Expired / already used codes are reported as a link error upstream.
        const mapped = mapAuthError(error);
        return fail(mapped === "expired_link" ? "invalid_code" : mapped, error.message);
      }
      if (!data.user) return fail("invalid_code", "No user returned");
      return ok(data.user);
    } catch {
      return fail("network", "Network request failed");
    }
  },

  async updatePassword(password: string): Promise<AuthResult<User>> {
    const sb = client();
    if (!sb) return notConfigured();
    try {
      const { data, error } = await sb.auth.updateUser({ password });
      if (error) return fail(mapAuthError(error), error.message);
      return ok(data.user);
    } catch {
      return fail("network", "Network request failed");
    }
  },

  async signOut(): Promise<AuthResult<null>> {
    const sb = client();
    if (!sb) return notConfigured();
    try {
      const { error } = await sb.auth.signOut();
      if (error) return fail(mapAuthError(error), error.message);
      return ok(null);
    } catch {
      return fail("network", "Network request failed");
    }
  },

  /** Revokes every refresh token for this user (all devices). */
  async signOutEverywhere(): Promise<AuthResult<null>> {
    const sb = client();
    if (!sb) return notConfigured();
    try {
      const { error } = await sb.auth.signOut({ scope: "global" });
      if (error) return fail(mapAuthError(error), error.message);
      return ok(null);
    } catch {
      return fail("network", "Network request failed");
    }
  },

  async fetchProfile(user: User): Promise<Profile> {
    const fallback = profileFromUser(user);
    const sb = client();
    if (!sb) return fallback;
    const { data, error } = await sb
      .from("profiles")
      .select("id, full_name, avatar_url, locale, username")
      .eq("id", user.id)
      .maybeSingle();
    if (error || !data) return fallback;
    const row = data as { id: string; full_name: string | null; avatar_url: string | null; locale: string | null; username: string | null };
    const profile: Profile = {
      id: row.id,
      fullName: row.full_name || fallback.fullName,
      avatarUrl: row.avatar_url || fallback.avatarUrl,
      locale: row.locale === "en" ? "en" : "ar",
      username: row.username,
    };

    // A Google account can sign in before the row has name/photo (e.g. an older
    // account created by e-mail): trust the provider metadata and fill the gaps.
    if (!row.full_name && fallback.fullName) {
      void sb.from("profiles").update({ full_name: fallback.fullName }).eq("id", user.id);
    }
    if (!row.avatar_url && fallback.avatarUrl) {
      void sb.from("profiles").update({ avatar_url: fallback.avatarUrl }).eq("id", user.id);
    }

    return profile;
  },

  async updateProfile(userId: string, patch: { fullName?: string; locale?: Lang; avatarUrl?: string }): Promise<AuthResult<null>> {
    const sb = client();
    if (!sb) return notConfigured();
    const row: Record<string, unknown> = { id: userId };
    if (patch.fullName !== undefined) row.full_name = patch.fullName.trim();
    if (patch.locale !== undefined) row.locale = patch.locale;
    if (patch.avatarUrl !== undefined) row.avatar_url = patch.avatarUrl;
    const { error } = await sb.from("profiles").upsert(row, { onConflict: "id" });
    if (error) return fail("unknown", error.message);
    // Keep auth metadata in sync so OAuth/email screens show the same name.
    const meta: Record<string, unknown> = {};
    if (patch.fullName !== undefined) meta.full_name = patch.fullName.trim();
    if (patch.locale !== undefined) meta.locale = patch.locale;
    if (Object.keys(meta).length) await sb.auth.updateUser({ data: meta });
    return ok(null);
  },

  async uploadAvatar(userId: string, file: File): Promise<AuthResult<string>> {
    const sb = client();
    if (!sb) return notConfigured();
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(file.type)) return fail("unknown", "Unsupported image type");
    if (file.size > 4 * 1024 * 1024) return fail("unknown", "Image is larger than 4MB");
    const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "png";
    const path = `${userId}/avatar-${Date.now()}.${ext}`;
    const { error } = await sb.storage.from("avatars").upload(path, file, { cacheControl: "3600", upsert: true, contentType: file.type });
    if (error) return fail("unknown", error.message);
    const { data } = sb.storage.from("avatars").getPublicUrl(path);
    return ok(data.publicUrl);
  },

  /** True when no other account owns this @handle (server-side check, RLS-safe). */
  async usernameAvailable(candidate: string): Promise<boolean> {
    const sb = client();
    if (!sb) return false;
    const { data, error } = await sb.rpc("username_available", { candidate });
    if (error) return false;
    return data === true;
  },

  /** Owner-only username change; the database enforces uniqueness. */
  async setUsername(candidate: string): Promise<AuthResult<string>> {
    const sb = client();
    if (!sb) return notConfigured();
    const cleaned = candidate.trim().replace(/^@/, "").toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(cleaned)) return fail("unknown", "invalid username");
    const { data, error } = await sb.rpc("set_username", { candidate: cleaned });
    if (error) {
      const taken = /username_taken/.test(error.message);
      return fail("unknown", taken ? "username_taken" : error.message);
    }
    return ok(String(data ?? cleaned));
  },
};
