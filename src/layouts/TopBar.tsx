import { AtSign, Eye, FlaskConical, Languages, Loader2, Menu, Plug, PlugZap, Power, Users, WifiOff } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useApp } from "@/context/AppContext";
import { useAnimatedNumber } from "@/hooks/useAnimatedNumber";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { LogoMark } from "@/components/Logo";
import { AccountMenu } from "@/components/AccountMenu";
import { fmtNum, USERNAME_RE } from "@/utils/format";
import { cn } from "@/utils/cn";

function Counter({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  const { lang } = useApp();
  const v = useAnimatedNumber(value, 600);
  return (
    <div className="flex items-center gap-2 rounded-xl bg-black/30 px-3 py-1.5 ring-1 ring-white/5">
      <span className="text-gold-300">{icon}</span>
      <div className="leading-tight">
        <div className="text-[10px] font-semibold text-zinc-500">{label}</div>
        <div className="text-sm font-extrabold tabular-nums text-zinc-100" dir="ltr">{fmtNum(v, lang)}</div>
      </div>
    </div>
  );
}

export function StatusPill() {
  const { status, source, t } = useApp();
  const connected = status === "connected";
  const live = connected && source === "live";
  const demo = connected && source === "demo";
  const label = live ? t.top.live : demo ? t.top.demo : status === "connecting" ? t.top.connecting : status === "error" ? t.top.error : t.top.disconnected;
  return (
    <div
      className={cn(
        "flex h-10 items-center gap-2 rounded-xl px-3 text-xs font-extrabold tracking-wide ring-1",
        live && "bg-emerald-500/15 text-emerald-300 ring-emerald-400/40 shadow-[0_0_20px_-4px_rgba(52,211,153,.6)]",
        demo && "bg-amber-500/10 text-amber-300 ring-amber-400/40",
        status === "connecting" && "bg-sky-500/10 text-sky-300 ring-sky-400/30",
        (status === "disconnected" || status === "error") && "bg-red-500/10 text-red-300 ring-red-400/30",
      )}
      title={demo ? t.top.demoHint : undefined}
    >
      {status === "connecting" ? (
        <Loader2 size={14} className="animate-spin" />
      ) : connected ? (
        <span className="relative flex h-2.5 w-2.5">
          <span className={cn("absolute inset-0 rounded-full animate-pulse-ring", live ? "bg-emerald-400" : "bg-amber-400")} />
          <span className={cn("relative h-2.5 w-2.5 rounded-full", live ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,1)]" : "bg-amber-400")} />
        </span>
      ) : (
        <WifiOff size={14} />
      )}
      {demo && <FlaskConical size={13} />}
      <span className="uppercase">{label}</span>
    </div>
  );
}

export function TopBar({ onMenu }: { onMenu: () => void }) {
  const { t, lang, setLang, status, source, username, stats, connect, startDemo, disconnect, settings, setPage } = useApp();
  const [value, setValue] = useState(settings.lastUsername);
  const [error, setError] = useState<string | null>(null);
  const [noBackend, setNoBackend] = useState(false);
  const busy = status === "connecting";
  const connected = status === "connected";

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const v = value.trim();
    if (!v) return setError(t.top.usernameRequired);
    if (!USERNAME_RE.test(v)) return setError(t.top.usernameInvalid);
    setError(null);
    const ok = connect(v);
    setNoBackend(!ok);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-gold-300/10 bg-ink-950/75 backdrop-blur-2xl">
      <div className="gold-line absolute inset-x-0 bottom-0 opacity-40" />
      <div className="flex flex-wrap items-center gap-2.5 px-3 py-3 sm:px-5">
        <button onClick={onMenu} className="btn-dark grid h-10 w-10 place-items-center rounded-xl text-gold-300 lg:hidden" aria-label={t.top.menu}>
          <Menu size={19} />
        </button>
        <div className="flex items-center gap-2 lg:hidden">
          <LogoMark size={36} />
          <span className="font-display text-sm font-black tracking-[0.12em] text-gold-shine" dir="ltr">TIKSYRIA</span>
        </div>

        {/* Username + connect controls */}
        <form onSubmit={submit} className="order-last flex w-full min-w-0 items-start gap-2 md:order-none md:w-auto md:flex-1 xl:flex-none">
          <div className="relative min-w-0 flex-1 xl:w-[280px]">
            <AtSign size={16} className="pointer-events-none absolute top-3 left-3 text-gold-400" />
            <input
              value={value}
              onChange={(e) => { setValue(e.target.value); setError(null); }}
              placeholder={t.top.placeholder}
              dir="ltr"
              disabled={connected || busy}
              className={cn("input h-10 w-full rounded-xl pl-9 pr-3 text-sm font-semibold text-zinc-100 placeholder:font-normal placeholder:text-zinc-500 disabled:opacity-60", error && "invalid")}
              aria-label={t.top.placeholder}
              aria-invalid={!!error}
            />
            {error && <p className="absolute top-full mt-1 text-[11px] font-semibold text-red-400">{error}</p>}
          </div>
          <Button type="submit" variant="gold" disabled={connected || busy} icon={busy ? <Loader2 size={16} className="animate-spin" /> : <PlugZap size={16} />}>
            <span className="hidden sm:inline">{busy ? t.top.connecting : t.top.connect}</span>
          </Button>
          <Button variant="danger" onClick={() => { disconnect(); setNoBackend(false); }} disabled={!connected && !busy} icon={<Power size={16} />}>
            <span className="hidden sm:inline">{t.top.disconnect}</span>
          </Button>
        </form>

        <StatusPill />

        <div className="hidden items-center gap-2 sm:flex">
          <Counter icon={<Eye size={16} />} label={t.top.viewers} value={connected ? stats.viewers : 0} />
          <Counter icon={<Users size={16} />} label={t.top.followers} value={connected ? stats.followers : 0} />
        </div>

        <div className="ms-auto flex items-center gap-2">
          {/* connection info */}
          <div className="hidden items-center gap-2 rounded-xl bg-black/30 px-2.5 py-1.5 ring-1 ring-white/5 2xl:flex">
            <Avatar name={connected ? username : "?"} size={28} online={connected} />
            <div className="leading-tight">
              <div className="text-[10px] font-semibold text-zinc-500">{connected ? t.top.connectedAs : t.top.notConnected}</div>
              <div className="max-w-[120px] truncate text-xs font-bold text-zinc-200" dir="ltr">{connected ? `@${username}` : "—"}</div>
            </div>
            {connected && source === "demo" && <span className="rounded bg-amber-500/15 px-1.5 text-[9px] font-black text-amber-300">{t.top.demo}</span>}
          </div>

          <div className="flex h-10 items-center rounded-xl bg-black/30 p-1 ring-1 ring-white/5">
            <Languages size={15} className="mx-1.5 text-gold-400" />
            {(["ar", "en"] as const).map((l) => (
              <button
                key={l}
                onClick={() => setLang(l)}
                className={cn("h-8 rounded-lg px-2.5 text-xs font-extrabold transition", lang === l ? "btn-gold" : "text-zinc-400 hover:text-zinc-100")}
              >
                {l === "ar" ? "عربي" : "EN"}
              </button>
            ))}
          </div>

          <AccountMenu />

          {/* brand on the far end for LTR */}
          <div className="hidden items-center gap-2 ltr:lg:flex">
            <LogoMark size={36} />
            <span className="font-display text-sm font-black tracking-[0.12em] text-gold-shine" dir="ltr">TIKSYRIA</span>
          </div>
        </div>
      </div>

      {noBackend && !connected && !busy && (
        <div className="mx-3 mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-2.5 text-sm text-amber-200 sm:mx-5 animate-slide-in">
          <Plug size={16} className="shrink-0" />
          <span className="flex-1">{t.top.noBackend}</span>
          <Button size="sm" variant="dark" onClick={() => { setPage("integrations"); setNoBackend(false); }}>{t.nav.integrations}</Button>
          <Button size="sm" variant="gold" icon={<FlaskConical size={14} />} onClick={() => { startDemo(value); setNoBackend(false); }}>{t.top.startDemo}</Button>
        </div>
      )}
      {connected && source === "demo" && (
        <div className="flex items-center justify-center gap-2 bg-amber-500/10 px-3 py-1 text-[11px] font-bold text-amber-300">
          <FlaskConical size={12} /> {t.top.demoMode} — {t.top.demoHint}
        </div>
      )}
    </header>
  );
}
