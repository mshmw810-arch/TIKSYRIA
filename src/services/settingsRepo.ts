import { defaultSettings } from "@/data/defaults";
import { getSupabase } from "@/lib/supabase";
import type { PersistedSettings } from "@/types";

/** Deep-ish merge that always produces a complete settings object. */
export function mergeSettings(raw: unknown): PersistedSettings {
  const parsed = (raw && typeof raw === "object" ? raw : {}) as Partial<PersistedSettings>;
  return {
    ...defaultSettings,
    ...parsed,
    alerts: { ...defaultSettings.alerts, ...(parsed.alerts ?? {}) },
    integrations: { ...defaultSettings.integrations, ...(parsed.integrations ?? {}) },
    linkProfile: { ...defaultSettings.linkProfile, ...(parsed.linkProfile ?? {}) },
    goals: Array.isArray(parsed.goals) ? parsed.goals : defaultSettings.goals,
    challenges: Array.isArray(parsed.challenges) ? parsed.challenges : defaultSettings.challenges,
    social: Array.isArray(parsed.social) ? parsed.social : defaultSettings.social,
    links: Array.isArray(parsed.links) ? parsed.links : defaultSettings.links,
    favorites: Array.isArray(parsed.favorites) ? parsed.favorites : defaultSettings.favorites,
  };
}

export interface RemoteSettings {
  settings: PersistedSettings;
  /** ISO timestamp of the last remote write, used to pick the newest copy. */
  updatedAt: string;
}

/**
 * Per-user settings in Postgres (`public.user_settings`, one JSONB row per user).
 * RLS guarantees a user can only ever read/write their own row.
 */
export const settingsRepo = {
  async pull(userId: string): Promise<RemoteSettings | null> {
    const sb = getSupabase();
    if (!sb) return null;
    const { data, error } = await sb.from("user_settings").select("data, updated_at").eq("user_id", userId).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    const row = data as { data: unknown; updated_at: string | null };
    return { settings: mergeSettings(row.data), updatedAt: row.updated_at ?? new Date(0).toISOString() };
  },

  async push(userId: string, settings: PersistedSettings): Promise<string> {
    const sb = getSupabase();
    if (!sb) throw new Error("Supabase is not configured");
    const updatedAt = new Date().toISOString();
    const { error } = await sb.from("user_settings").upsert({ user_id: userId, data: settings, updated_at: updatedAt }, { onConflict: "user_id" });
    if (error) throw new Error(error.message);
    return updatedAt;
  },
};
