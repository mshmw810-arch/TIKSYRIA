import { Gift, Heart, PartyPopper, RotateCcw, Save, Share2, Target, Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useApp } from "@/context/AppContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { Field, Input, ProgressBar, Toggle } from "@/components/ui/Form";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { CopyField } from "@/components/CopyField";
import { useAnimatedNumber } from "@/hooks/useAnimatedNumber";
import { buildOverlayUrl } from "@/utils/overlay";
import { fmtFull } from "@/utils/format";
import type { GoalConfig } from "@/types";

/** Content of this section is hidden for now (empty section). Set to true to bring it back. */
const SECTION_CONTENT_ENABLED = false;


const meta: Record<GoalConfig["id"], { icon: typeof Heart; color: "gold" | "emerald" | "rose" | "sky"; hex: string }> = {
  likes: { icon: Heart, color: "rose", hex: "#fb7185" },
  followers: { icon: Users, color: "emerald", hex: "#34d399" },
  gifts: { icon: Gift, color: "gold", hex: "#f2c94c" },
  shares: { icon: Share2, color: "sky", hex: "#38bdf8" },
};

function Pct({ v }: { v: number }) {
  const n = useAnimatedNumber(v);
  return <>{n}%</>;
}

export default function GoalsPage() {
  const { t, lang, settings, updateSettings, stats, status, source, notify, fireAlert, username } = useApp();
  const [draft, setDraft] = useState<GoalConfig[]>(settings.goals);
  const [baseline, setBaseline] = useState({ likes: 0, followers: 0, gifts: 0, shares: 0 });
  const reached = useRef<Set<string>>(new Set());
  const connected = status === "connected";

  const statOf = (id: GoalConfig["id"]) => (id === "followers" ? stats.newFollowers : stats[id]);
  const progress = (id: GoalConfig["id"]) => (connected ? Math.max(0, statOf(id) - baseline[id]) : 0);

  useEffect(() => {
    settings.goals.forEach((g) => {
      if (g.enabled && progress(g.id) >= g.target && !reached.current.has(g.id)) {
        reached.current.add(g.id);
        notify(`🎯 ${t.goals[g.id]} — ${t.goals.reached} ${g.action}`, "success");
        fireAlert({ kind: "special", user: g.action, amount: g.target, gift: "" });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats, settings.goals]);

  const errs = draft.map((g) => (!Number.isFinite(g.target) || g.target <= 0 ? t.goals.targetInvalid : null));

  const save = () => {
    if (errs.some(Boolean)) return notify(t.goals.targetInvalid, "error");
    updateSettings((s) => ({ ...s, goals: draft }));
    reached.current.clear();
    notify(t.common.saved, "success");
  };

  const resetSession = () => {
    setBaseline({ likes: stats.likes, followers: stats.newFollowers, gifts: stats.gifts, shares: stats.shares });
    reached.current.clear();
  };

  const upd = (i: number, p: Partial<GoalConfig>) => setDraft((d) => d.map((g, j) => (j === i ? { ...g, ...p } : g)));

  return (
    <>
      <PageHeader title={t.goals.title} subtitle={t.goals.subtitle} icon={<Target size={24} />}
        actions={SECTION_CONTENT_ENABLED ? (<>
          {connected && <SourceBadge source={source} />}
          <Button variant="dark" icon={<RotateCcw size={15} />} onClick={resetSession}>{t.goals.resetProgress}</Button>
          <Button variant="gold" icon={<Save size={15} />} onClick={save}>{t.common.save}</Button>
        </>) : undefined}
      />
      {SECTION_CONTENT_ENABLED && (<>
      <div className="grid gap-6 md:grid-cols-2">
        {draft.map((g, i) => {
          const m = meta[g.id];
          const Icon = m.icon;
          const p = progress(g.id);
          const pct = Math.min(100, Math.round((p / Math.max(1, g.target)) * 100));
          const done = pct >= 100;
          return (
            <Panel key={g.id} hover gold={done} title={t.goals[g.id]} icon={<Icon size={16} />} actions={<Toggle checked={g.enabled} onChange={(v) => upd(i, { enabled: v })} />}>
              <div className={g.enabled ? "" : "opacity-40"}>
                <div className="mb-3 flex items-end justify-between">
                  <div>
                    <p className="text-3xl font-black tabular-nums text-zinc-50" dir="ltr">{fmtFull(p, lang)}<span className="text-base font-bold text-zinc-500"> / {fmtFull(g.target, lang)}</span></p>
                    {done && <p className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-emerald-400 animate-pop"><PartyPopper size={15} /> {t.goals.reached}</p>}
                  </div>
                  <div className="relative grid h-16 w-16 place-items-center rounded-full" style={{ background: `conic-gradient(${m.hex} ${pct * 3.6}deg, rgba(255,255,255,.06) 0)` }}>
                    <div className="absolute inset-1.5 rounded-full bg-ink-900" />
                    <span className="relative text-sm font-black" style={{ color: m.hex }}><Pct v={pct} /></span>
                  </div>
                </div>
                <ProgressBar value={p} max={g.target} color={m.color} className="mb-5 h-4" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={t.goals.target} error={errs[i]}>
                  <Input type="number" min={1} value={g.target} onChange={(e) => upd(i, { target: Number(e.target.value) })} invalid={!!errs[i]} />
                </Field>
                <Field label={t.goals.action}>
                  <Input value={g.action} onChange={(e) => upd(i, { action: e.target.value })} maxLength={60} />
                </Field>
              </div>
            </Panel>
          );
        })}
      </div>
      <Panel className="mt-6">
        <CopyField label={t.integrations.goalsWidget} value={buildOverlayUrl(settings, "goals", username || settings.lastUsername)} disabledText={t.integrations.configureFirst} />
      </Panel>
    </>)}</>
  );
}
