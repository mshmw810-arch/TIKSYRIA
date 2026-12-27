/**
 * Guest mode exists ONLY when the build has no Supabase project configured.
 * It is never presented as a real account: the UI labels it explicitly and
 * settings stay in this browser. Once Supabase is configured the dashboard
 * requires a real session and this flag is ignored.
 */
const KEY = "tiksyria:guest";

export const guestMode = {
  enabled(): boolean {
    try {
      return localStorage.getItem(KEY) === "1";
    } catch {
      return false;
    }
  },
  set(on: boolean) {
    try {
      if (on) localStorage.setItem(KEY, "1");
      else localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  },
};

/** Email awaiting confirmation, kept out of the URL (no leaking into history/referrers). */
const PENDING = "tiksyria:pending-email";

export const pendingEmail = {
  get(): string | null {
    try {
      return sessionStorage.getItem(PENDING);
    } catch {
      return null;
    }
  },
  set(email: string) {
    try {
      sessionStorage.setItem(PENDING, email);
    } catch {
      /* ignore */
    }
  },
  clear() {
    try {
      sessionStorage.removeItem(PENDING);
    } catch {
      /* ignore */
    }
  },
};
