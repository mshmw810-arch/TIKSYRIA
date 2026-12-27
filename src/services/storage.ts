import { mergeSettings } from "@/services/settingsRepo";
import type { PersistedSettings } from "@/types";

const KEY = "tiksyria:settings:v1";
const atKey = (key: string) => `${key}:updatedAt`;

/**
 * Local cache of the settings. It is scoped per account so that two users on the
 * same browser never see each other's data, and the guest key stays untouched.
 *
 * The source of truth for signed-in users is `public.user_settings` in Supabase
 * (see `settingsRepo`); this cache only keeps the UI instant on reload.
 */
export const storage = {
  key(userId?: string | null) {
    return userId ? `${KEY}:${userId}` : KEY;
  },

  load(userId?: string | null): PersistedSettings {
    try {
      const raw = localStorage.getItem(this.key(userId));
      if (!raw) return mergeSettings(null);
      return mergeSettings(JSON.parse(raw));
    } catch {
      return mergeSettings(null);
    }
  },

  save(settings: PersistedSettings, userId?: string | null) {
    try {
      const key = this.key(userId);
      localStorage.setItem(key, JSON.stringify(settings));
      localStorage.setItem(atKey(key), new Date().toISOString());
    } catch {
      /* storage full or unavailable */
    }
  },

  /** Timestamp of the last local write for this account (ISO), or null. */
  updatedAt(userId?: string | null): string | null {
    try {
      return localStorage.getItem(atKey(this.key(userId)));
    } catch {
      return null;
    }
  },

  clear(userId?: string | null) {
    try {
      const key = this.key(userId);
      localStorage.removeItem(key);
      localStorage.removeItem(atKey(key));
    } catch {
      /* ignore */
    }
  },
};
