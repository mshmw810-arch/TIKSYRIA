import { Check, Crown, Download, Play, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { AlertCard, alertIcons } from "@/components/AlertStage";
import { playSound } from "@/services/sound";
import type { AlertConfig, AlertKind } from "@/types";
import { cn } from "@/utils/cn";

type Cat = "all" | "gift" | "follow" | "like" | "share" | "custom";

interface Design {
  id: string;
  name: { ar: string; en: string };
  cat: Exclude<Cat, "all">;
  kind: AlertKind;
  premium: boolean;
  cfg: Pick<AlertConfig, "animation" | "accentColor" | "textColor" | "sound" | "message">;
}

const designs: Design[] = [
  { id: "d1", name: { ar: "التاج الذهبي", en: "Golden Crown" }, cat: "gift", kind: "gift", premium: true, cfg: { animation: "zoom", accentColor: "#f2c94c", textColor: "#fff7d6", sound: "coins", message: "👑 {user} sent {amount}× {gift}" } },
  { id: "d2", name: { ar: "مطر الماس", en: "Diamond Rain" }, cat: "gift", kind: "gift", premium: true, cfg: { animation: "bounce", accentColor: "#67e8f9", textColor: "#ffffff", sound: "coins", message: "💎 {user} → {gift} ×{amount}" } },
  { id: "d3", name: { ar: "وردة دمشقية", en: "Damask Rose" }, cat: "gift", kind: "gift", premium: false, cfg: { animation: "fade", accentColor: "#fb7185", textColor: "#fff1f2", sound: "chime", message: "🌹 {user} sent a {gift}" } },
  { id: "d4", name: { ar: "ترحيب نيون", en: "Neon Welcome" }, cat: "follow", kind: "follow", premium: false, cfg: { animation: "slide", accentColor: "#34d399", textColor: "#ecfdf5", sound: "chime", message: "✨ Welcome {user}!" } },
  { id: "d5", name: { ar: "بوابة النجوم", en: "Star Gate" }, cat: "follow", kind: "follow", premium: true, cfg: { animation: "zoom", accentColor: "#a78bfa", textColor: "#f5f3ff", sound: "fanfare", message: "🌟 {user} joined the family" } },
  { id: "d6", name: { ar: "قلوب طائرة", en: "Flying Hearts" }, cat: "like", kind: "like", premium: false, cfg: { animation: "bounce", accentColor: "#f43f5e", textColor: "#fff1f2", sound: "pop", message: "❤ {user} ×{amount}" } },
  { id: "d7", name: { ar: "نبض الإعجاب", en: "Like Pulse" }, cat: "like", kind: "like", premium: true, cfg: { animation: "zoom", accentColor: "#ec4899", textColor: "#ffffff", sound: "pop", message: "💗 {amount} likes from {user}" } },
  { id: "d8", name: { ar: "موجة المشاركة", en: "Share Wave" }, cat: "share", kind: "share", premium: false, cfg: { animation: "slide", accentColor: "#38bdf8", textColor: "#f0f9ff", sound: "whoosh", message: "🔁 {user} shared the LIVE" } },
  { id: "d9", name: { ar: "صاروخ الانتشار", en: "Viral Rocket" }, cat: "share", kind: "share", premium: true, cfg: { animation: "bounce", accentColor: "#f97316", textColor: "#fff7ed", sound: "whoosh", message: "🚀 {user} is spreading the word!" } },
  { id: "d10", name: { ar: "ألعاب نارية", en: "Fireworks" }, cat: "custom", kind: "special", premium: true, cfg: { animation: "zoom", accentColor: "#facc15", textColor: "#ffffff", sound: "fanfare", message: "🎆 {user} — legendary moment!" } },
  { id: "d11", name: { ar: "فخامة سوداء", en: "Black Luxe" }, cat: "custom", kind: "special", premium: true, cfg: { animation: "fade", accentColor: "#d4af37", textColor: "#fbe39a", sound: "chime", message: "◆ {user} ◆" } },
  { id: "d12", name: { ar: "برق", en: "Lightning" }, cat: "custom", kind: "special", premium: false, cfg: { animation: "slide", accentColor: "#60a5fa", textColor: "#eff6ff", sound: "whoosh", message: "⚡ {user} struck!" } },
];

const anim: Record<AlertConfig["animation"], string> = {
  bounce: "alert-bounce .7s cubic-bezier(.2,1.2,.4,1) both",
  zoom: "alert-zoom .55s cubic-bezier(.2,1.3,.4,1) both",
  slide: "alert-slide .5s ease-out both",
  fade: "alert-fade .6s ease-out both",
};

export default function StorePage() {
  const { t, lang, settings, updateSettings, notify } = useApp();
  const [preview, setPreview] = useState<{ d: Design; key: number } | null>(null);
  // Only the alert designs live in the store: no other categories are listed.
  const list = designs;

  const isInstalled = (d: Design) => {
    const a = settings.alerts[d.kind];
    return a.accentColor === d.cfg.accentColor && a.animation === d.cfg.animation && a.message === d.cfg.message;
  };

  const doPreview = (d: Design) => {
    setPreview({ d, key: Date.now() });
    playSound(d.cfg.sound, settings.alerts[d.kind].volume);
  };

  const install = (d: Design) => {
    updateSettings((s) => ({ ...s, alerts: { ...s.alerts, [d.kind]: { ...s.alerts[d.kind], ...d.cfg, enabled: true } } }));
    notify(t.store.installedToast, "success");
    doPreview(d);
  };

  const fullCfg = (d: Design): AlertConfig => ({ ...settings.alerts[d.kind], ...d.cfg });

  return (
    <>
      <PageHeader title={t.store.title} subtitle={t.store.subtitle} icon={<ShoppingBag size={24} />} />
      <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
        <div>
          <div className="mb-4 flex items-center gap-2 text-[13px] font-extrabold text-gold-300">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-b from-gold-300/25 to-gold-600/10 ring-1 ring-gold-300/25">
              <ShoppingBag size={14} />
            </span>
            {t.nav.alerts}
            <span className="rounded-md bg-black/40 px-1.5 py-0.5 text-[10px] font-bold text-zinc-400 ring-1 ring-white/8">{list.length}</span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3">
            {list.map((d, i) => {
              const Icon = alertIcons[d.kind];
              const inst = isInstalled(d);
              return (
                <div key={d.id} className="glass card-3d group overflow-hidden rounded-2xl animate-slide-in" style={{ animationDelay: `${i * 40}ms` }}>
                  <div className="relative grid h-36 place-items-center overflow-hidden" style={{ background: `radial-gradient(circle at 50% 120%, ${d.cfg.accentColor}55, transparent 65%), linear-gradient(180deg, #121216, #08080a)` }}>
                    <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(rgba(255,255,255,.25)_1px,transparent_1px)] [background-size:14px_14px]" />
                    <div className="relative grid h-16 w-16 place-items-center rounded-full transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6" style={{ background: `radial-gradient(circle at 30% 25%, rgba(255,255,255,.6), transparent 50%), linear-gradient(150deg, ${d.cfg.accentColor}, #000)`, boxShadow: `0 0 40px ${d.cfg.accentColor}88` }}>
                      <Icon size={28} className="text-white" />
                    </div>
                    <span className={cn("absolute top-3 end-3 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black", d.premium ? "btn-gold" : "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30")}>
                      {d.premium && <Crown size={10} />} {d.premium ? t.store.premium : t.store.free}
                    </span>
                  </div>
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-extrabold text-zinc-100">{d.name[lang]}</h3>
                      <span className="text-[11px] font-semibold text-zinc-500">{t.nav.alerts}</span>
                    </div>
                    <p className="mt-1 truncate text-xs text-zinc-500" dir="ltr">{d.cfg.message}</p>
                    <div className="mt-4 flex gap-2">
                      <Button size="sm" variant="dark" className="flex-1 justify-center" icon={<Play size={13} />} onClick={() => doPreview(d)}>{t.common.preview}</Button>
                      <Button size="sm" variant={inst ? "success" : "gold"} className="flex-1 justify-center" icon={inst ? <Check size={13} /> : <Download size={13} />} onClick={() => install(d)}>
                        {inst ? t.store.installed : t.store.install}
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="xl:sticky xl:top-24 xl:self-start">
          <Panel title={t.store.previewArea} icon={<Play size={16} />} gold>
            <div className="relative grid min-h-[260px] place-items-center overflow-hidden rounded-xl bg-[#060607] ring-1 ring-white/10" style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.05) 1px, transparent 1px)", backgroundSize: "18px 18px" }}>
              {preview ? (
                <div key={preview.key} className="w-[90%]" style={{ animation: anim[preview.d.cfg.animation] }}>
                  <AlertCard alert={{ kind: preview.d.kind, user: "sham_star", amount: 5, gift: "Rose" }} cfg={fullCfg(preview.d)} />
                </div>
              ) : (
                <p className="px-6 text-center text-sm text-zinc-500">{t.store.selectToPreview}</p>
              )}
            </div>
            {preview && (
              <div className="mt-4 flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-zinc-200">{preview.d.name[lang]}</span>
                <Button size="sm" variant="gold" icon={<Download size={13} />} onClick={() => install(preview.d)}>{t.store.install}</Button>
              </div>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
