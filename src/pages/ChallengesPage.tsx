import { Award, CalendarDays, CalendarRange, CheckCircle2, Gift, Heart, Plus, RotateCcw, Share2, Swords, Trash2, Users, UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useApp } from "@/context/AppContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { Chips, EmptyState, Field, Input, ProgressBar, Select } from "@/components/ui/Form";
import { uid } from "@/services/liveConnector";
import { fmtFull } from "@/utils/format";
import type { Challenge } from "@/types";
import { cn } from "@/utils/cn";

/** Content of this section is hidden for now (empty section). Set to true to bring it back. */
const SECTION_CONTENT_ENABLED = false;


const kindIcon: Record<Challenge["kind"], typeof Gift> = { gift: Gift, likes: Heart, community: Users, follow: UserPlus, share: Share2 };

export default function ChallengesPage() {
  const { t, lang, settings, updateSettings, notify } = useApp();
  const [period, setPeriod] = useState<"all" | "daily" | "weekly">("all");
  const [form, setForm] = useState({ title: "", target: 100, reward: "", period: "daily" as Challenge["period"], kind: "likes" as Challenge["kind"] });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const list = settings.challenges.filter((c) => period === "all" || c.period === period);
  const completed = settings.challenges.filter((c) => c.progress >= c.target);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!form.title.trim()) er.title = t.common.required;
    if (!form.reward.trim()) er.reward = t.common.required;
    if (!(form.target > 0)) er.target = t.goals.targetInvalid;
    setErrors(er);
    if (Object.keys(er).length) return;
    updateSettings((s) => ({ ...s, challenges: [...s.challenges, { id: uid(), ...form, title: form.title.trim(), reward: form.reward.trim(), progress: 0 }] }));
    setForm({ ...form, title: "", reward: "" });
    notify(t.common.saved, "success");
  };

  const patch = (id: string, fn: (c: Challenge) => Challenge | null) =>
    updateSettings((s) => ({ ...s, challenges: s.challenges.map((c) => (c.id === id ? fn(c) : c)).filter(Boolean) as Challenge[] }));

  return (
    <>
      <PageHeader title={t.challenges.title} subtitle={t.challenges.subtitle} icon={<Swords size={24} />} />
      {SECTION_CONTENT_ENABLED && (<>
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div>
          <div className="mb-4">
            <Chips value={period} onChange={setPeriod} options={[
              { id: "all", label: t.common.all },
              { id: "daily", label: t.challenges.daily, icon: <CalendarDays size={13} /> },
              { id: "weekly", label: t.challenges.weekly, icon: <CalendarRange size={13} /> },
            ]} />
          </div>
          {list.length === 0 ? <Panel><EmptyState icon={<Swords size={22} />} text={t.common.empty} /></Panel> : (
            <div className="grid gap-4 md:grid-cols-2">
              {list.map((c, i) => {
                const Icon = kindIcon[c.kind];
                const done = c.progress >= c.target;
                const pct = Math.round((c.progress / c.target) * 100);
                return (
                  <div key={c.id} className={cn(done ? "glass-gold" : "glass", "card-3d rounded-2xl p-4 animate-slide-in")} style={{ animationDelay: `${i * 40}ms` }}>
                    <div className="mb-3 flex items-start gap-3">
                      <span className={cn("orb grid h-11 w-11 shrink-0 place-items-center rounded-full", done ? "orb-active" : "text-gold-300")}><Icon size={18} /></span>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-extrabold text-zinc-100">{c.title}</h3>
                        <div className="mt-1 flex flex-wrap gap-1.5 text-[10px] font-bold">
                          <span className="rounded-full bg-white/5 px-2 py-0.5 text-zinc-400 ring-1 ring-white/10">{t.challenges[c.period]}</span>
                          <span className="rounded-full bg-gold-400/10 px-2 py-0.5 text-gold-300 ring-1 ring-gold-300/20">{t.challenges.kinds[c.kind]}</span>
                          {done && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-emerald-300 ring-1 ring-emerald-400/30"><CheckCircle2 size={10} />{t.challenges.complete}</span>}
                        </div>
                      </div>
                      <button onClick={() => patch(c.id, () => null)} className="text-zinc-500 transition hover:text-red-400" aria-label={t.common.delete}><Trash2 size={16} /></button>
                    </div>
                    <div className="mb-1.5 flex justify-between text-xs">
                      <span className="text-zinc-400">{t.challenges.progress}</span>
                      <span className="font-bold tabular-nums text-zinc-200" dir="ltr">{fmtFull(c.progress, lang)} / {fmtFull(c.target, lang)} · {pct}%</span>
                    </div>
                    <ProgressBar value={c.progress} max={c.target} color={done ? "emerald" : "gold"} />
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="truncate text-xs text-zinc-400">{t.challenges.reward}: <b className="text-gold-200">{c.reward}</b></span>
                      <div className="flex gap-1.5">
                        <Button size="sm" variant="dark" onClick={() => patch(c.id, (x) => ({ ...x, progress: 0 }))} aria-label={t.common.reset}><RotateCcw size={12} /></Button>
                        <Button size="sm" variant="gold" disabled={done} onClick={() => patch(c.id, (x) => ({ ...x, progress: Math.min(x.target, x.progress + Math.max(1, Math.round(x.target / 10))) }))}>{t.challenges.addProgress}</Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <div className="space-y-6">
          <Panel title={t.challenges.newChallenge} icon={<Plus size={16} />} gold>
            <form onSubmit={submit} className="space-y-3">
              <Field label={t.challenges.titleLabel} error={errors.title}><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} invalid={!!errors.title} maxLength={60} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label={t.challenges.period}>
                  <Select value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value as Challenge["period"] })}>
                    <option value="daily">{t.challenges.daily}</option>
                    <option value="weekly">{t.challenges.weekly}</option>
                  </Select>
                </Field>
                <Field label={t.challenges.kind}>
                  <Select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as Challenge["kind"] })}>
                    {(Object.keys(t.challenges.kinds) as Challenge["kind"][]).map((k) => <option key={k} value={k}>{t.challenges.kinds[k]}</option>)}
                  </Select>
                </Field>
              </div>
              <Field label={t.challenges.targetLabel} error={errors.target}><Input type="number" min={1} value={form.target} onChange={(e) => setForm({ ...form, target: Number(e.target.value) })} invalid={!!errors.target} /></Field>
              <Field label={t.challenges.rewardLabel} error={errors.reward}><Input value={form.reward} onChange={(e) => setForm({ ...form, reward: e.target.value })} invalid={!!errors.reward} maxLength={40} placeholder="🏆" /></Field>
              <Button type="submit" variant="gold" className="w-full justify-center" icon={<Plus size={15} />}>{t.common.add}</Button>
            </form>
          </Panel>
          <Panel title={t.challenges.achievements} icon={<Award size={16} />}>
            {completed.length === 0 ? <p className="py-4 text-center text-sm text-zinc-500">{t.common.empty}</p> : (
              <div className="grid grid-cols-3 gap-3">
                {completed.map((c) => (
                  <div key={c.id} className="flex flex-col items-center gap-1.5 text-center animate-pop" title={c.title}>
                    <span className="orb orb-active grid h-14 w-14 place-items-center rounded-full text-xl">{c.reward.match(/\p{Extended_Pictographic}/u)?.[0] ?? "🏆"}</span>
                    <span className="line-clamp-2 text-[10px] font-bold text-zinc-400">{c.title}</span>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </>)}</>
  );
}
