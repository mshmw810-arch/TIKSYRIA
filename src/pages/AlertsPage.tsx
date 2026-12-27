import { BellRing, Play, RotateCcw, Save, Volume2 } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Toggle } from "@/components/ui/Form";
import { AlertStage, alertIcons } from "@/components/AlertStage";
import { CopyField } from "@/components/CopyField";
import { defaultAlerts } from "@/data/defaults";
import { playSound } from "@/services/sound";
import { buildOverlayUrl } from "@/utils/overlay";
import type { AlertConfig, AlertKind } from "@/types";
import { cn } from "@/utils/cn";

/** Content of this section is hidden for now (empty section). Set to true to bring it back. */
const SECTION_CONTENT_ENABLED = false;


const kinds: AlertKind[] = ["follow", "gift", "like", "share", "special"];

export default function AlertsPage() {
  const { t, settings, updateSettings, fireAlert, notify, username } = useApp();
  const [kind, setKind] = useState<AlertKind>("follow");
  const [draft, setDraft] = useState<Record<AlertKind, AlertConfig>>(settings.alerts);
  const cfg = draft[kind];
  const dirty = JSON.stringify(draft) !== JSON.stringify(settings.alerts);

  const set = <K extends keyof AlertConfig>(k: K, v: AlertConfig[K]) => setDraft((d) => ({ ...d, [kind]: { ...d[kind], [k]: v } }));

  const durationErr = cfg.duration < 1 || cfg.duration > 30 ? "1–30" : null;
  const msgErr = !cfg.message.trim() ? t.common.required : null;

  const save = () => {
    if (durationErr || msgErr) return notify(t.common.required, "error");
    updateSettings((s) => ({ ...s, alerts: draft }));
    notify(t.common.saved, "success");
  };

  const test = () => {
    // Test uses draft values, so apply them first
    updateSettings((s) => ({ ...s, alerts: { ...s.alerts, [kind]: draft[kind] } }));
    window.setTimeout(() => fireAlert({ kind, user: username || "tiksyria_fan", amount: Math.max(cfg.minAmount, 5), gift: "Rose" }), 30);
  };

  const overlay = buildOverlayUrl(settings, "alerts", username || settings.lastUsername);

  return (
    <>
      <PageHeader
        title={t.alerts.title}
        subtitle={t.alerts.subtitle}
        icon={<BellRing size={24} />}
        actions={SECTION_CONTENT_ENABLED ? (
          <>
            <Button variant="dark" icon={<RotateCcw size={15} />} onClick={() => setDraft((d) => ({ ...d, [kind]: defaultAlerts[kind] }))}>{t.common.reset}</Button>
            <Button variant="gold" icon={<Save size={15} />} onClick={save} disabled={!dirty}>{t.common.save}</Button>
          </>
        ) : undefined}
      />
      {SECTION_CONTENT_ENABLED && (<>

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {kinds.map((k) => {
          const Icon = alertIcons[k];
          const a = draft[k];
          return (
            <button key={k} onClick={() => setKind(k)} className={cn("glass card-3d flex items-center gap-3 rounded-2xl p-3 text-start", kind === k && "!border-gold-300/50 shadow-[0_0_30px_-10px_rgba(242,201,76,.5)]")}>
              <span className={cn("orb grid h-11 w-11 shrink-0 place-items-center rounded-full", kind === k ? "orb-active" : "text-zinc-300")}><Icon size={18} /></span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-zinc-100">{t.alerts[k]}</p>
                <p className={cn("text-[11px] font-semibold", a.enabled ? "text-emerald-400" : "text-zinc-500")}>{a.enabled ? t.common.enabled : t.common.disabled}</p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_460px]">
        <Panel title={t.alerts[kind]} icon={(() => { const I = alertIcons[kind]; return <I size={16} />; })()} actions={<Toggle checked={cfg.enabled} onChange={(v) => set("enabled", v)} label={cfg.enabled ? t.common.enabled : t.common.disabled} />}>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label={t.alerts.message} hint={t.alerts.messageHint} error={msgErr} className="md:col-span-2">
              <Input value={cfg.message} onChange={(e) => set("message", e.target.value)} invalid={!!msgErr} maxLength={120} />
            </Field>
            <Field label={t.alerts.sound}>
              <div className="flex gap-2">
                <Select value={cfg.sound} onChange={(e) => set("sound", e.target.value)}>
                  {Object.entries(t.alerts.sounds).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </Select>
                <Button variant="dark" size="icon" onClick={() => playSound(cfg.sound, cfg.volume)} aria-label="play"><Volume2 size={16} /></Button>
              </div>
            </Field>
            <Field label={`${t.alerts.volume} — ${cfg.volume}%`}>
              <input type="range" min={0} max={100} value={cfg.volume} onChange={(e) => set("volume", Number(e.target.value))} className="mt-3 w-full" />
            </Field>
            <Field label={t.alerts.animation}>
              <div className="grid grid-cols-4 gap-1.5">
                {(Object.keys(t.alerts.animations) as AlertConfig["animation"][]).map((a) => (
                  <button key={a} onClick={() => set("animation", a)} className={cn("h-10 rounded-lg text-xs font-bold transition", cfg.animation === a ? "btn-gold" : "btn-dark text-zinc-300")}>{t.alerts.animations[a]}</button>
                ))}
              </div>
            </Field>
            <Field label={t.alerts.duration} error={durationErr}>
              <Input type="number" min={1} max={30} value={cfg.duration} onChange={(e) => set("duration", Number(e.target.value))} invalid={!!durationErr} />
            </Field>
            <Field label={t.alerts.textColor}>
              <div className="flex items-center gap-2">
                <input type="color" value={cfg.textColor} onChange={(e) => set("textColor", e.target.value)} className="h-10 w-14 cursor-pointer" />
                <Input value={cfg.textColor} onChange={(e) => set("textColor", e.target.value)} dir="ltr" />
              </div>
            </Field>
            <Field label={t.alerts.accentColor}>
              <div className="flex items-center gap-2">
                <input type="color" value={cfg.accentColor} onChange={(e) => set("accentColor", e.target.value)} className="h-10 w-14 cursor-pointer" />
                <Input value={cfg.accentColor} onChange={(e) => set("accentColor", e.target.value)} dir="ltr" />
              </div>
            </Field>
            {(kind === "gift" || kind === "like") && (
              <Field label={t.alerts.minAmount}>
                <Input type="number" min={1} value={cfg.minAmount} onChange={(e) => set("minAmount", Math.max(1, Number(e.target.value)))} />
              </Field>
            )}
          </div>
        </Panel>

        <div className="space-y-6 xl:sticky xl:top-24 xl:self-start">
          <Panel title={t.alerts.livePreview} icon={<Play size={16} />} gold actions={<Button size="sm" variant="gold" icon={<Play size={13} />} onClick={test}>{t.alerts.testAlert}</Button>}>
            <AlertStage />
          </Panel>
          <Panel>
            <CopyField label={t.alerts.overlayUrl} value={overlay} disabledText={t.integrations.configureFirst} />
          </Panel>
        </div>
      </div>
    </>)}</>
  );
}
