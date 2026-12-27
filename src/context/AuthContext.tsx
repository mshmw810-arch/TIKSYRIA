import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabaseConfigError, supabaseConfigured } from "@/lib/supabase";
import { auth, type AuthResult, type Profile } from "@/services/auth";
import type { Lang } from "@/types";

export type AuthStatus = "loading" | "anonymous" | "authenticated";

interface AuthState {
  /** True when VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY are present and sane. */
  configured: boolean;
  configError: typeof supabaseConfigError;
  status: AuthStatus;
  user: User | null;
  profile: Profile | null;
  email: string | null;
  emailVerified: boolean;
  signIn: (email: string, password: string, remember: boolean) => Promise<AuthResult<User>>;
  signUp: (input: { fullName: string; email: string; password: string; locale: Lang }) => Promise<AuthResult<{ needsConfirmation: boolean }>>;
  signInWithGoogle: (nextPath?: string) => Promise<AuthResult<null>>;
  sendReset: (email: string) => Promise<AuthResult<null>>;
  resendConfirmation: (email: string) => Promise<AuthResult<null>>;
  verifySignupCode: (email: string, code: string) => Promise<AuthResult<User>>;
  updatePassword: (password: string) => Promise<AuthResult<User>>;
  signOut: () => Promise<AuthResult<null>>;
  signOutEverywhere: () => Promise<AuthResult<null>>;
  saveProfile: (patch: { fullName?: string; locale?: Lang; avatarUrl?: string }) => Promise<AuthResult<null>>;
  uploadAvatar: (file: File) => Promise<AuthResult<string>>;
  usernameAvailable: (candidate: string) => Promise<boolean>;
  setUsername: (candidate: string) => Promise<AuthResult<string>>;
  refreshProfile: () => Promise<void>;
  /** Raw session lookup — used by the recovery page to wait for the link token. */
  getSession: () => ReturnType<typeof auth.getSession>;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(supabaseConfigured ? "loading" : "anonymous");
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const mounted = useRef(true);

  const applyUser = useCallback(async (next: User | null) => {
    if (!mounted.current) return;
    setUser(next);
    if (!next) {
      setProfile(null);
      setStatus("anonymous");
      return;
    }
    const p = await auth.fetchProfile(next);
    if (!mounted.current) return;
    setProfile(p);
    setStatus("authenticated");
  }, []);

  useEffect(() => {
    mounted.current = true;
    if (!supabaseConfigured) {
      setStatus("anonymous");
      return () => {
        mounted.current = false;
      };
    }
    let alive = true;
    // A session may already exist (persisted from a previous visit).
    auth.getSession().then((session) => {
      if (alive) void applyUser(session?.user ?? null);
    });
    const unsubscribe = auth.onAuthStateChange((nextUser) => {
      if (alive) void applyUser(nextUser);
    });
    return () => {
      alive = false;
      mounted.current = false;
      unsubscribe();
    };
  }, [applyUser]);

  const refreshProfile = useCallback(async () => {
    if (user) await applyUser(user);
  }, [user, applyUser]);

  const value = useMemo<AuthState>(() => ({
    configured: supabaseConfigured,
    configError: supabaseConfigError,
    status,
    user,
    profile,
    email: user?.email ?? null,
    emailVerified: Boolean(user?.email_confirmed_at ?? user?.confirmed_at),
    signIn: (email, password, remember) => auth.signIn(email, password, remember),
    signUp: (input) => auth.signUp(input),
    signInWithGoogle: (nextPath) => auth.signInWithGoogle(nextPath),
    sendReset: (email) => auth.sendPasswordReset(email),
    resendConfirmation: (email) => auth.resendConfirmation(email),
    verifySignupCode: (email, code) => auth.verifySignupCode(email, code),
    updatePassword: (password) => auth.updatePassword(password),
    signOut: () => auth.signOut(),
    signOutEverywhere: () => auth.signOutEverywhere(),
    saveProfile: async (patch) => {
      if (!user) return { ok: false, code: "not_configured", message: "No session" };
      const result = await auth.updateProfile(user.id, patch);
      if (result.ok) await applyUser(user);
      return result;
    },
    uploadAvatar: async (file) => {
      if (!user) return { ok: false, code: "not_configured", message: "No session" };
      const result = await auth.uploadAvatar(user.id, file);
      if (result.ok) {
        await auth.updateProfile(user.id, { avatarUrl: result.data });
        await applyUser(user);
      }
      return result;
    },
    usernameAvailable: (candidate) => auth.usernameAvailable(candidate),
    setUsername: async (candidate) => {
      if (!user) return { ok: false, code: "not_configured", message: "No session" };
      const result = await auth.setUsername(candidate);
      if (result.ok) await applyUser(user);
      return result;
    },
    refreshProfile,
    getSession: () => auth.getSession(),
  }), [status, user, profile, applyUser, refreshProfile]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}
