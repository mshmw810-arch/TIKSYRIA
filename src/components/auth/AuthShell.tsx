import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, Languages, Loader2, ShieldCheck } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { LogoMark } from "@/components/Logo";
import { Button } from "@/components/ui/Button";
import { navigate } from "@/router";
import { cn } from "@/utils/cn";

/** AR/EN switch shared by every auth screen. */
export function LangToggle() {
  const { lang, setLang } = useApp();
  return (
    <div className="flex h-9 items-center rounded-xl bg-black/40 p-1 ring-1 ring-white/8 backdrop-blur">
      <Languages size={14} className="mx-1.5 text-gold-400" />
      {(["ar", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={cn("h-7 rounded-lg px-2.5 text-[11px] font-extrabold transition", lang === l ? "btn-gold" : "text-zinc-400 hover:text-zinc-100")}
        >
          {l === "ar" ? "عربي" : "EN"}
        </button>
      ))}
    </div>
  );
}

interface ShellProps {
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** Hides the big emblem for compact screens such as reset-password. */
  compactHero?: boolean;
}

/**
 * Shared frame for every authentication screen: black stage, gold light,
 * floating 3D emblem, glass card, trust line.
 */
export function AuthShell({ title, subtitle, children, footer, compactHero }: ShellProps) {
  const { t, dir } = useApp();
  return (
    <div dir={dir} className="app-bg noise relative flex min-h-screen flex-col overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold-300/40 to-transparent" />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-gold-500/10 blur-[120px]" />

      <header className="relative z-10 flex items-center justify-between px-4 py-4 sm:px-8">
        <button type="button" onClick={() => navigate("/")} className="group flex items-center gap-2.5" aria-label="TIKSYRIA">
          <LogoMark size={38} className="transition-transform duration-500 group-hover:scale-105" />
          <span className="flex flex-col items-start leading-none">
            <span className="font-display text-[15px] font-black tracking-[0.18em] text-gold-shine" dir="ltr">TIKSYRIA</span>
            <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.28em] text-zinc-600" dir="ltr">LIVE · CONTROL</span>
          </span>
        </button>
        <LangToggle />
      </header>

      <main className="auth-stage relative z-10 flex flex-1 items-center justify-center px-4 py-6 sm:py-10">
        <div className="w-full max-w-[452px]">
          <div className="mb-6 flex flex-col items-center text-center">
            {!compactHero && (
              <div className="relative mb-5">
                <span className="absolute -inset-8 rounded-full bg-gold-400/15 blur-2xl animate-halo" />
                <span className="absolute -inset-2.5 rounded-[32px] border border-gold-300/15 animate-spin-slow" />
                <span className="absolute -inset-5 rounded-[38px] border border-gold-300/8" />
                <LogoMark size={compactHero ? 64 : 94} className="auth-emblem relative animate-float" />
              </div>
            )}
            <h1 className="font-display text-[26px] font-black leading-tight sm:text-[30px]">
              <span className="text-gold-shine">{title}</span>
            </h1>
            {subtitle && <p className="mt-2.5 max-w-[360px] text-[13px] leading-relaxed text-zinc-400">{subtitle}</p>}
          </div>

          <section className="auth-card p-5 sm:p-7">{children}</section>

          {footer && <div className="mt-5 text-center text-[13px] text-zinc-500">{footer}</div>}

          <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-[10.5px] font-medium text-zinc-600">
            <ShieldCheck size={12} className="text-gold-600" />
            {t.auth.footer}
          </p>
        </div>
      </main>
    </div>
  );
}

/** Inline status banner used for auth errors and success messages. */
export function AuthNotice({ kind, children }: { kind: "error" | "success" | "info"; children: ReactNode }) {
  const Icon = kind === "error" ? AlertTriangle : kind === "success" ? CheckCircle2 : Info;
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-[12.5px] font-medium leading-relaxed animate-rise",
        kind === "error" && "border-red-500/35 bg-red-500/10 text-red-200",
        kind === "success" && "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
        kind === "info" && "border-gold-300/25 bg-gold-300/8 text-gold-100/90",
      )}
    >
      <Icon size={16} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

/** Gold submit button with a spinner that keeps its width while loading. */
export function AuthSubmit({
  loading,
  children,
  icon,
  disabled,
  type = "submit",
  onClick,
}: {
  loading?: boolean;
  children: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  type?: "submit" | "button";
  onClick?: () => void;
}) {
  return (
    <Button type={type} onClick={onClick} variant="gold" size="lg" disabled={loading || disabled} icon={loading ? <Loader2 size={18} className="animate-spin" /> : icon} className="w-full justify-center">
      {children}
    </Button>
  );
}
