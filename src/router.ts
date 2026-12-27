import { useEffect, useState } from "react";

/** Public auth routes. Everything else renders the dashboard (or the public overlays). */
export const AUTH_PATHS = ["/login", "/signup", "/forgot-password", "/reset-password", "/verify-email"] as const;

export type AuthPath = (typeof AUTH_PATHS)[number];

const NAV_EVENT = "tiksyria:navigate";

export function normalizePath(pathname: string): string {
  if (!pathname || pathname === "/") return "/";
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

export function isAuthPath(path: string): path is AuthPath {
  return (AUTH_PATHS as readonly string[]).includes(path);
}

export function currentPath(): string {
  return normalizePath(window.location.pathname);
}

/**
 * Client-side navigation (History API).
 * `hash` carries the dashboard section (e.g. `#/goals`) so moving from
 * /account back to the dashboard keeps the section the user picked.
 */
export function navigate(to: string, options: { replace?: boolean; hash?: string } = {}) {
  const base = to.startsWith("/") ? to : `/${to}`;
  const target = options.hash ? `${base}#/${options.hash.replace(/^#?\/?/, "")}` : base;
  if (options.replace) window.history.replaceState({}, "", target);
  else window.history.pushState({}, "", target);
  window.dispatchEvent(new Event(NAV_EVENT));
  window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
}

export function usePathname(): string {
  const [path, setPath] = useState(() => currentPath());
  useEffect(() => {
    const update = () => setPath(currentPath());
    window.addEventListener("popstate", update);
    window.addEventListener(NAV_EVENT, update);
    return () => {
      window.removeEventListener("popstate", update);
      window.removeEventListener(NAV_EVENT, update);
    };
  }, []);
  return path;
}

/** `?next=/account` support so users land where they intended after signing in. */
export function nextPath(fallback = "/"): string {
  const raw = new URLSearchParams(window.location.search).get("next");
  if (!raw) return fallback;
  const decoded = raw.startsWith("/") ? raw : `/${raw}`;
  return decoded.startsWith("//") ? fallback : decoded;
}
