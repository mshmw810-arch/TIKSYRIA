import { useEffect, useState } from "react";
import { Save, Target } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { Field, Input, ProgressBar, Toggle } from "@/components/ui/Form";
import { fmtFull } from "@/utils/format";
import type { GoalConfig } from "@/types";

/** Followers / gifts / shares goals with live progress and editable settings. */
export default function GoalsPage() {
  const { t, lang, settings, updateSettings, stats, notify } = useApp();
  const [drafts, setDrafts] = useState<GoalConfig[]>(settings.goals);

  useEffect(() => {
    setDrafts(settings.goals);
  }, [settings.goals]);

  const valueFor = (id: GoalConfig["id"]) => (id === "followers" ? stats.newFollowers : stats[id]);

  const updateGoal = (goal: GoalConfig) => {
    setDrafts((d) => d.map((g) => (g.id === goal.id ? goal : g)));
    updateSettings((s) => ({ ...s, goals: s.goals.map((g) => (g.id === goal.id ? goal : g)) }));
  };

  const save = (goal: GoalConfig) => {
    if (!Number.isFinite(goal.target) || goal.target <= 0) {
      notify(t.goals.targetInvalid, "error");
      return;
    }
    updateGoal(goal);
    notify(t.common.saved, "success");
  };

  return (
    <>
      <PageHeader title={t.goals.title} subtitle={t.goals.subtitle} icon={<Target size={24} />} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {drafts.map((goal) => {
          const value = valueFor(goal.id);
          const pct = Math.min(100, Math.round((value / Math.max(1, goal.target)) * 100));
          return (
            <Panel
              key={goal.id}
              title={t.goals[goal.id]}
              icon={<Target size={16} />}
              actions={
                <Toggle
                  checked={goal.enabled}
                  label={goal.enabled ? t.common.enabled : t.common.disabled}
                  onChange={(enabled) => updateGoal({ ...goal, enabled })}
                />
              }
            >
              <div className="mb-2 flex justify-between text-xs text-zinc-400" dir="ltr">
                <span>{fmtFull(value, lang)} / {fmtFull(goal.target, lang)}</span>
                <span>{pct}%</span>
              </div>
              <ProgressBar value={value} max={goal.target} className="mb-4 h-3" />
              <div className="space-y-3">
                <Field label={t.goals.target}>
                  <Input
                    type="number"
                    min={1}
                    value={goal.target}
                    onChange={(e) => setDrafts((d) => d.map((g) => (g.id === goal.id ? { ...g, target: Number(e.target.value) } : g)))}
                  />
                </Field>
                <Field label={t.goals.action}>
                  <Input
                    value={goal.action}
                    maxLength={60}
                    onChange={(e) => setDrafts((d) => d.map((g) => (g.id === goal.id ? { ...g, action: e.target.value } : g)))}
                  />
                </Field>
                <Button variant="gold" size="sm" icon={<Save size={14} />} onClick={() => save(goal)} className="w-full justify-center">
                  {t.common.save}
                </Button>
              </div>
            </Panel>
          );
        })}
      </div>
    </>
  );
}
