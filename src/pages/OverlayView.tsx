import { useEffect, useRef, useState } from "react";
import { useApp, type FiredAlert } from "@/context/AppContext";
import { AlertCard } from "@/components/AlertStage";
import { EventRow } from "@/components/EventRow";
import { ProgressBar } from "@/components/ui/Form";
import { Avatar } from "@/components/ui/Avatar";
import { CountryLeaderboard } from "@/components/CountryLeaderboard";
import { defaultCountryBoard } from "@/data/countryBoard";
import { playSound } from "@/services/sound";
import { fmtFull } from "@/utils/format";
import type { OverlayWidget } from "@/utils/overlay";

const anims = {
  bounce: "alert-bounce .7s cubic-bezier(.2,1.2,.4,1) both",
  zoom: "alert-zoom .55s cubic-bezier(.2,1.3,.4,1) both",
  slide: "alert-slide .5s ease-out both",
  fade: "alert-fade .6s ease-out both",
};

function AlertsWidget() {
  const { lastAlert, settings } = useApp();
  const queue = useRef<FiredAlert[]>([]);
  const [current, setCurrent] = useState<FiredAlert | null>(null);

  useEffect(() => {
    if (lastAlert) queue.current = [...queue.current, lastAlert].slice(-10);
    if (!current && queue.current.length) setCurrent(queue.current.shift()!);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastAlert?.key]);

  useEffect(() => {
    if (!current) return;
    const cfg = settings.alerts[current.kind];
    playSound(cfg.sound, cfg.volume);
    const id = window.setTimeout(() => setCurrent(queue.current.shift() ?? null), cfg.duration * 1000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.key]);

  if (!current) return null;
  const cfg = settings.alerts[current.kind];
  return (
    <div className="grid min-h-screen place-items-center">
      <div key={current.key} className="w-[min(90vw,560px)]" style={{ animation: anims[cfg.animation] }}>
        <AlertCard alert={current} cfg={cfg} />
      </div>
    </div>
  );
}

function GoalsWidget() {
  const { settings, stats, t, lang } = useApp();
  return (
    <div className="space-y-3 p-6">
      {settings.goals.filter((g) => g.enabled).map((g) => {
        const value = g.id === "followers" ? stats.newFollowers : stats[g.id];
        return (
          <div key={g.id} className="glass-gold rounded-2xl p-4">
            <div className="mb-2 flex justify-between text-sm font-bold text-zinc-100">
              <span>{t.goals[g.id]}</span>
              <span dir="ltr">{fmtFull(value, lang)} / {fmtFull(g.target, lang)}</span>
            </div>
            <ProgressBar value={value} max={g.target} className="h-4" />
            {g.action && <p className="mt-2 text-xs text-zinc-400">{g.action}</p>}
          </div>
        );
      })}
    </div>
  );
}

function ChatWidget() {
  const { comments } = useApp();
  return (
    <div className="flex min-h-screen flex-col-reverse gap-2 p-4">
      {comments.filter((c) => !c.hidden).slice(0, 12).map((c) => (
        <div key={c.id} className={`flex items-start gap-2.5 rounded-2xl px-3 py-2 animate-slide-in ${c.highlighted ? "bg-gold-500/25 ring-1 ring-gold-300/60" : "bg-black/55"}`}>
          <Avatar name={c.user} src={c.avatar} size={30} />
          <p className="text-sm text-white"><b className="text-gold-200" dir="ltr">{c.nickname || c.user}</b> {c.text}</p>
        </div>
      ))}
    </div>
  );
}

function EventsWidget() {
  const { events } = useApp();
  return <div className="space-y-2 p-4">{events.slice(0, 8).map((e) => <EventRow key={e.id} e={e} compact />)}</div>;
}

function CountriesWidget() {
  const { settings, t, lang } = useApp();
  return (
    <CountryLeaderboard
      entries={settings.countryBoard?.length ? settings.countryBoard : defaultCountryBoard}
      reversed={!!settings.countryBoardReversed}
      lang={lang}
      title={t.rankings.countryBoard}
    />
  );
}

/** Transparent widget rendered for OBS / LIVE Studio browser sources. */
export default function OverlayView({ widget }: { widget: OverlayWidget }) {
  const { connect, startDemo, updateSettings, status, source } = useApp();
  const started = useRef(false);

  useEffect(() => {
    document.body.style.background = "transparent";
    if (started.current) return;
    started.current = true;
    const p = new URLSearchParams(window.location.search);
    const username = p.get("username") ?? "";
    const backend = p.get("backend");
    if (backend) updateSettings((s) => ({ ...s, integrations: { ...s.integrations, backendUrl: backend } }));
    window.setTimeout(() => {
      if (p.get("demo") === "1") startDemo(username);
      else if (username) connect(username);
    }, 50);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen" style={{ background: "transparent" }}>
      {source === "demo" && <div className="fixed top-2 start-2 rounded bg-amber-500/80 px-2 py-0.5 text-[10px] font-black text-black">DEMO</div>}
      {status === "error" && <div className="fixed top-2 start-2 rounded bg-red-600/80 px-2 py-0.5 text-[10px] font-bold text-white">TIKSYRIA: connection error</div>}
      {widget === "alerts" && <AlertsWidget />}
      {widget === "goals" && <GoalsWidget />}
      {widget === "chat" && <ChatWidget />}
      {widget === "events" && <EventsWidget />}
      {widget === "countries" && <CountriesWidget />}
    </div>
  );
}
