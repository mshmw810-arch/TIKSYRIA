import type { Lang } from "@/types";

export const fmtNum = (n: number, lang: Lang) => {
  const locale = lang === "ar" ? "ar-EG-u-nu-latn" : "en-US";
  if (Math.abs(n) >= 1_000_000) return new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(n / 1_000_000) + (lang === "ar" ? " مليون" : "M");
  if (Math.abs(n) >= 10_000) return new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(n / 1000) + (lang === "ar" ? " ألف" : "K");
  return new Intl.NumberFormat(locale).format(n);
};

export const fmtFull = (n: number, lang: Lang) => new Intl.NumberFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-US").format(n);

export const fmtDuration = (ms: number) => {
  if (ms < 0) ms = 0;
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((v) => String(v).padStart(2, "0")).join(":");
};

export const fmtTime = (ts: number, lang: Lang) =>
  new Date(ts).toLocaleTimeString(lang === "ar" ? "ar-EG-u-nu-latn" : "en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

export const isValidUrl = (v: string) => {
  try {
    const u = new URL(v);
    return ["http:", "https:", "ws:", "wss:"].includes(u.protocol);
  } catch {
    return false;
  }
};

export const USERNAME_RE = /^@?[A-Za-z0-9._]{2,24}$/;

export const joinUrl = (base: string, path: string) => base.replace(/\/+$/, "") + "/" + path.replace(/^\/+/, "");

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export function interpolate(tpl: string, vars: Record<string, string | number>) {
  return tpl.replace(/\{(\w+)\}/g, (_, k) => (vars[k] != null ? String(vars[k]) : `{${k}}`));
}
