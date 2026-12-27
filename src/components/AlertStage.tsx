import { Gift, Heart, Share2, Sparkles, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { useApp, type FiredAlert } from "@/context/AppContext";
import { playSound } from "@/services/sound";
import type { AlertConfig, AlertKind } from "@/types";
import { interpolate } from "@/utils/format";
import { cn } from "@/utils/cn";

export const alertIcons: Record<AlertKind, typeof Gift> = { follow: UserPlus, gift: Gift, like: Heart, share: Share2, special: Sparkles };

const anims: Record<AlertConfig["animation"], string> = {
  bounce: "alert-bounce .7s cubic-bezier(.2,1.2,.4,1) both",
  zoom: "alert-zoom .55s cubic-bezier(.2,1.3,.4,1) both",
  slide: "alert-slide .5s ease-out both",
  fade: "alert-fade .6s ease-out both",
};

export function AlertCard({ alert, cfg, style }: { alert: Pick<FiredAlert, "kind" | "user" | "amount" | "gift">; cfg: AlertConfig; style?: React.CSSProperties }) {
  const Icon = alertIcons[alert.kind];
  return (
    <div
      className="relative flex items-center gap-4 rounded-2xl border px-5 py-4 backdrop-blur-xl"
      style={{
        borderColor: cfg.accentColor + "88",
        background: `linear-gradient(135deg, ${cfg.accentColor}33, rgba(10,10,12,.85) 55%)`,
        boxShadow: `0 20px 50px -15px ${cfg.accentColor}99, inset 0 1px 0 rgba(255,255,255,.15)`,
        ...style,
      }}
    >
      <div
        className="grid h-14 w-14 shrink-0 place-items-center rounded-full"
        style={{ background: `radial-gradient(circle at 30% 25%, rgba(255,255,255,.6), transparent 50%), linear-gradient(150deg, ${cfg.accentColor}, #000)`, boxShadow: `0 0 25px ${cfg.accentColor}` }}
      >
        <Icon size={26} className="text-white drop-shadow" />
      </div>
      <p className="text-lg font-extrabold leading-snug" style={{ color: cfg.textColor }}>
        {interpolate(cfg.message, { user: alert.user, amount: alert.amount, gift: alert.gift || "Rose" })}
      </p>
    </div>
  );
}

/** Renders the most recent fired alert using the user's configuration. */
export function AlertStage({ className, forceKind }: { className?: string; forceKind?: AlertKind }) {
  const { lastAlert, settings, t } = useApp();
  const [visible, setVisible] = useState<FiredAlert | null>(null);

  useEffect(() => {
    if (!lastAlert) return;
    if (forceKind && lastAlert.kind !== forceKind) return;
    const cfg = settings.alerts[lastAlert.kind];
    setVisible(lastAlert);
    playSound(cfg.sound, cfg.volume);
    const id = window.setTimeout(() => setVisible((v) => (v?.key === lastAlert.key ? null : v)), cfg.duration * 1000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastAlert?.key]);

  return (
    <div
      className={cn("relative grid min-h-[220px] place-items-center overflow-hidden rounded-2xl ring-1 ring-white/10", className)}
      style={{
        backgroundColor: "#060607",
        backgroundImage: "linear-gradient(45deg, rgba(255,255,255,.025) 25%, transparent 25%, transparent 75%, rgba(255,255,255,.025) 75%), linear-gradient(45deg, rgba(255,255,255,.025) 25%, transparent 25%, transparent 75%, rgba(255,255,255,.025) 75%)",
        backgroundSize: "24px 24px",
        backgroundPosition: "0 0, 12px 12px",
      }}
    >
      <span className="absolute top-3 start-3 rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400 ring-1 ring-white/10">1920×1080 · {t.alerts.livePreview}</span>
      {visible ? (
        <div key={visible.key} className="w-[min(90%,440px)]" style={{ animation: anims[settings.alerts[visible.kind].animation] }}>
          <AlertCard alert={visible} cfg={settings.alerts[visible.kind]} />
        </div>
      ) : (
        <p className="px-6 text-center text-sm text-zinc-500">{t.store.selectToPreview}</p>
      )}
    </div>
  );
}
