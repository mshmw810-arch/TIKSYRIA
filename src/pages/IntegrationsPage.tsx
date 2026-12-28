import { Cable, CheckCircle2, Globe, Layers, Loader2, MonitorPlay, Plug, Save, Server, Settings2, Video, Wand2, XCircle } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Form";
import { CopyField } from "@/components/CopyField";
import { BarLiveCard } from "@/components/BarLiveCard";
import { testBackend } from "@/services/liveConnector";
import { isValidUrl } from "@/utils/format";
import { buildOverlayUrl, type OverlayWidget } from "@/utils/overlay";
import type { IntegrationSettings } from "@/types";

/** Content of this section is hidden for now (empty section). Set to true to bring it back. */
const SECTION_CONTENT_ENABLED = false;


export default function IntegrationsPage() {
  const { t, settings, updateSettings, notify, username } = useApp();
  const [draft, setDraft] = useState<IntegrationSettings>(settings.integrations);
  const [testing, setTesting] = useState<null | "run" | "ok" | "fail">(null);

  const errors = Object.fromEntries(
    (Object.keys(draft) as (keyof IntegrationSettings)[]).map((k) => [k, draft[k].trim() && !isValidUrl(draft[k].trim()) ? t.common.invalidUrl : null]),
  ) as Record<keyof IntegrationSettings, string | null>;
  const hasErr = Object.values(errors).some(Boolean);

  const save = () => {
    if (hasErr) return notify(t.common.invalidUrl, "error");
    const clean = Object.fromEntries(Object.entries(draft).map(([k, v]) => [k, v.trim()])) as unknown as IntegrationSettings;
    updateSettings((s) => ({ ...s, integrations: clean }));
    notify(t.common.saved, "success");
  };

  const runTest = async () => {
    if (!draft.backendUrl || errors.backendUrl) return notify(t.common.invalidUrl, "error");
    setTesting("run");
    const ok = await testBackend(draft.backendUrl);
    setTesting(ok ? "ok" : "fail");
    notify(ok ? t.integrations.testOk : t.integrations.testFail, ok ? "success" : "error");
  };

  const useThisSite = (k: "overlayBaseUrl" | "publicLinkBaseUrl") => setDraft((d) => ({ ...d, [k]: window.location.origin + window.location.pathname }));

  const user = username || settings.lastUsername;
  const widget = (w: OverlayWidget) => buildOverlayUrl(settings, w, user);

  const cards = [
    { id: "obs", icon: <MonitorPlay size={18} />, title: t.integrations.obs, desc: t.integrations.obsDesc, steps: t.integrations.obsSteps, widgets: ["alerts", "goals", "chat", "events"] as OverlayWidget[] },
    { id: "studio", icon: <Video size={18} />, title: t.integrations.studio, desc: t.integrations.studioDesc, steps: t.integrations.studioSteps, widgets: ["alerts", "goals"] as OverlayWidget[] },
    { id: "browser", icon: <Globe size={18} />, title: t.integrations.browser, desc: t.integrations.browserDesc, steps: t.integrations.browserSteps, widgets: ["chat", "events"] as OverlayWidget[] },
    { id: "tools", icon: <Cable size={18} />, title: t.integrations.tools, desc: t.integrations.toolsDesc, steps: t.integrations.toolsSteps, widgets: [] as OverlayWidget[], extra: settings.integrations.backendUrl || null },
    { id: "external", icon: <Layers size={18} />, title: t.integrations.external, desc: t.integrations.externalDesc, steps: t.integrations.externalSteps, widgets: ["alerts", "events"] as OverlayWidget[] },
  ];
  const widgetLabel: Record<OverlayWidget, string> = { alerts: t.integrations.alertsWidget, goals: t.integrations.goalsWidget, chat: t.integrations.chatWidget, events: t.integrations.eventsWidget };

  return (
    <>
      <PageHeader title={t.integrations.title} subtitle={t.integrations.subtitle} icon={<Plug size={24} />} />
      <BarLiveCard />
      {SECTION_CONTENT_ENABLED && (<>

      <Panel title={t.integrations.config} icon={<Settings2 size={16} />} gold className="mb-6"
        actions={
          <>
            <Button variant="dark" onClick={runTest} disabled={testing === "run"} icon={testing === "run" ? <Loader2 size={15} className="animate-spin" /> : testing === "ok" ? <CheckCircle2 size={15} className="text-emerald-400" /> : testing === "fail" ? <XCircle size={15} className="text-red-400" /> : <Server size={15} />}>{t.integrations.test}</Button>
            <Button variant="gold" icon={<Save size={15} />} onClick={save}>{t.common.save}</Button>
          </>
        }
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Field label={t.integrations.backendUrl} hint={t.integrations.backendHint} error={errors.backendUrl} className="md:col-span-2">
            <Input dir="ltr" value={draft.backendUrl} placeholder="wss://" onChange={(e) => setDraft({ ...draft, backendUrl: e.target.value })} invalid={!!errors.backendUrl} />
          </Field>
          <Field label={t.integrations.overlayBase} hint={t.integrations.overlayHint} error={errors.overlayBaseUrl}>
            <div className="flex gap-2">
              <Input dir="ltr" value={draft.overlayBaseUrl} placeholder="https://" onChange={(e) => setDraft({ ...draft, overlayBaseUrl: e.target.value })} invalid={!!errors.overlayBaseUrl} />
              <Button variant="dark" size="icon" onClick={() => useThisSite("overlayBaseUrl")} title={window.location.origin}><Wand2 size={15} /></Button>
            </div>
          </Field>
          <Field label={t.integrations.publicLinkBase} error={errors.publicLinkBaseUrl}>
            <div className="flex gap-2">
              <Input dir="ltr" value={draft.publicLinkBaseUrl} placeholder="https://" onChange={(e) => setDraft({ ...draft, publicLinkBaseUrl: e.target.value })} invalid={!!errors.publicLinkBaseUrl} />
              <Button variant="dark" size="icon" onClick={() => useThisSite("publicLinkBaseUrl")} title={window.location.origin}><Wand2 size={15} /></Button>
            </div>
          </Field>
          <Field label={t.integrations.presenceUrl} error={errors.presenceUrl}>
            <Input dir="ltr" value={draft.presenceUrl} placeholder="https://" onChange={(e) => setDraft({ ...draft, presenceUrl: e.target.value })} invalid={!!errors.presenceUrl} />
          </Field>
          <Field label={t.integrations.discoveryUrl} error={errors.discoveryUrl}>
            <Input dir="ltr" value={draft.discoveryUrl} placeholder="https://" onChange={(e) => setDraft({ ...draft, discoveryUrl: e.target.value })} invalid={!!errors.discoveryUrl} />
          </Field>
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        {cards.map((c) => (
          <Panel key={c.id} title={c.title} icon={c.icon} hover
            actions={<span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ${settings.integrations.overlayBaseUrl || (c.id === "tools" && c.extra) ? "bg-emerald-500/15 text-emerald-300 ring-emerald-400/30" : "bg-zinc-500/10 text-zinc-400 ring-white/10"}`}>{settings.integrations.overlayBaseUrl || (c.id === "tools" && c.extra) ? t.common.enabled : t.common.notConfigured}</span>}
          >
            <p className="mb-4 text-sm text-zinc-400">{c.desc}</p>
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gold-400">{t.integrations.steps}</p>
            <ol className="mb-4 space-y-1.5">
              {c.steps.map((s, i) => (
                <li key={i} className="flex gap-2.5 text-sm text-zinc-300">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-gold-400/15 text-[10px] font-black text-gold-300 ring-1 ring-gold-300/30">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
            <div className="space-y-3">
              {c.id === "tools" && <CopyField label="WebSocket" value={c.extra ?? null} disabledText={t.integrations.backendHint} />}
              {c.widgets.map((w) => <CopyField key={w} label={widgetLabel[w]} value={widget(w)} disabledText={t.integrations.configureFirst} />)}
            </div>
          </Panel>
        ))}
      </div>
    </>)}</>
  );
}
