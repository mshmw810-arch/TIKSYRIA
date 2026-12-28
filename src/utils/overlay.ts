import type { PersistedSettings } from "@/types";

export type OverlayWidget = "alerts" | "goals" | "chat" | "events" | "countries";

/**
 * Builds a browser-source URL for an overlay widget. Widgets are served by
 * this same app in "overlay mode" (?overlay=...). Returns null until the
 * overlay base URL is configured — we never show placeholder/fake links.
 */
export function buildOverlayUrl(settings: PersistedSettings, widget: OverlayWidget, username: string): string | null {
  const base = settings.integrations.overlayBaseUrl.trim();
  if (!base) return null;
  try {
    const u = new URL(base);
    u.searchParams.set("overlay", widget);
    if (username) u.searchParams.set("username", username.replace(/^@/, ""));
    if (settings.integrations.backendUrl) u.searchParams.set("backend", settings.integrations.backendUrl);
    return u.toString();
  } catch {
    return null;
  }
}

export function buildPublicLinkUrl(settings: PersistedSettings): string | null {
  const base = settings.integrations.publicLinkBaseUrl.trim();
  const slug = settings.linkProfile.slug.trim();
  if (!base || !slug) return null;
  try {
    const u = new URL(base);
    u.searchParams.set("links", slug);
    return u.toString();
  } catch {
    return null;
  }
}
