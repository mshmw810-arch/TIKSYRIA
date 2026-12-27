import { demoActiveUsers, demoChannels } from "@/data/demo";
import type { ActiveUser, DataSource, LiveChannel } from "@/types";

export interface Sourced<T> {
  data: T;
  source: DataSource;
}

/**
 * Fetch currently-active platform users from a configured presence backend.
 * Expected response: ActiveUser[] JSON. Falls back to labeled demo data.
 */
export async function fetchActiveUsers(url: string): Promise<Sourced<ActiveUser[]>> {
  if (!url) return { data: demoActiveUsers, source: "demo" };
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(String(res.status));
    const json = (await res.json()) as ActiveUser[];
    return { data: Array.isArray(json) ? json : [], source: "live" };
  } catch {
    return { data: demoActiveUsers, source: "demo" };
  }
}

/**
 * Fetch live channels from a configured discovery backend.
 * Expected response: LiveChannel[] JSON. Falls back to labeled demo data.
 */
export async function fetchLiveChannels(url: string): Promise<Sourced<LiveChannel[]>> {
  if (!url) return { data: demoChannels, source: "demo" };
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(String(res.status));
    const json = (await res.json()) as LiveChannel[];
    return { data: Array.isArray(json) ? json : [], source: "live" };
  } catch {
    return { data: demoChannels, source: "demo" };
  }
}
