import { ArrowDown, ArrowUp, Check, Link2, Pencil, Plus, Smartphone, Trash2, UserRound, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useApp } from "@/context/AppContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { EmptyState, Field, Input, Textarea } from "@/components/ui/Form";
import { CopyField } from "@/components/CopyField";
import { LinkPagePreview } from "@/components/LinkPagePreview";
import { uid } from "@/services/liveConnector";
import { isValidUrl } from "@/utils/format";
import { buildPublicLinkUrl } from "@/utils/overlay";
import type { LinkItem } from "@/types";

/** Content of this section is hidden for now (empty section). Set to true to bring it back. */
const SECTION_CONTENT_ENABLED = false;


const emptyForm = { title: "", url: "", description: "" };

export default function LinksPage() {
  const { t, settings, updateSettings, notify } = useApp();
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const slugErr = settings.linkProfile.slug && !/^[a-z0-9-_]{2,32}$/i.test(settings.linkProfile.slug) ? "a-z, 0-9, - _ (2–32)" : null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!form.title.trim()) er.title = t.common.required;
    if (!isValidUrl(form.url.trim())) er.url = t.common.invalidUrl;
    setErrors(er);
    if (Object.keys(er).length) return;
    const item = { title: form.title.trim(), url: form.url.trim(), description: form.description.trim() };
    if (editing) {
      updateSettings((s) => ({ ...s, links: s.links.map((l) => (l.id === editing ? { ...l, ...item } : l)) }));
      notify(t.links.linkUpdated, "success");
    } else {
      updateSettings((s) => ({ ...s, links: [...s.links, { id: uid(), ...item }] }));
      notify(t.links.linkAdded, "success");
    }
    setForm(emptyForm);
    setEditing(null);
  };

  const startEdit = (l: LinkItem) => {
    setEditing(l.id);
    setForm({ title: l.title, url: l.url, description: l.description });
    setErrors({});
  };

  const move = (i: number, dir: -1 | 1) => updateSettings((s) => {
    const links = [...s.links];
    const j = i + dir;
    if (j < 0 || j >= links.length) return s;
    [links[i], links[j]] = [links[j], links[i]];
    return { ...s, links };
  });

  const remove = (id: string) => {
    updateSettings((s) => ({ ...s, links: s.links.filter((l) => l.id !== id) }));
    if (editing === id) { setEditing(null); setForm(emptyForm); }
    notify(t.links.linkDeleted, "info");
  };

  const setProfile = (p: Partial<typeof settings.linkProfile>) => updateSettings((s) => ({ ...s, linkProfile: { ...s.linkProfile, ...p } }));

  return (
    <>
      <PageHeader title={t.links.title} subtitle={t.links.subtitle} icon={<Link2 size={24} />} />
      {SECTION_CONTENT_ENABLED && (<>
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Panel title={t.links.profile} icon={<UserRound size={16} />}>
            <div className="grid gap-3 md:grid-cols-2">
              <Field label={t.links.pageTitle}><Input value={settings.linkProfile.title} onChange={(e) => setProfile({ title: e.target.value })} maxLength={40} /></Field>
              <Field label={t.links.slug} error={slugErr}><Input dir="ltr" value={settings.linkProfile.slug} onChange={(e) => setProfile({ slug: e.target.value.replace(/\s/g, "") })} placeholder="my-page" invalid={!!slugErr} /></Field>
              <Field label={t.links.bio} className="md:col-span-2"><Textarea rows={2} value={settings.linkProfile.bio} onChange={(e) => setProfile({ bio: e.target.value })} maxLength={160} /></Field>
            </div>
            <div className="mt-4">
              <CopyField label={t.links.publicLink} value={slugErr ? null : buildPublicLinkUrl(settings)} disabledText={t.links.configureBase} />
            </div>
          </Panel>

          <Panel title={editing ? t.common.edit : t.links.add} icon={editing ? <Pencil size={16} /> : <Plus size={16} />} gold>
            <form onSubmit={submit} className="grid gap-3 md:grid-cols-2">
              <Field label={t.links.titleLabel} error={errors.title}><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} invalid={!!errors.title} maxLength={60} /></Field>
              <Field label={t.links.urlLabel} error={errors.url}><Input dir="ltr" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://" invalid={!!errors.url} /></Field>
              <Field label={t.links.descLabel} className="md:col-span-2"><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={100} /></Field>
              <div className="flex gap-2 md:col-span-2">
                <Button type="submit" variant="gold" icon={editing ? <Check size={15} /> : <Plus size={15} />}>{editing ? t.common.save : t.links.add}</Button>
                {editing && <Button variant="dark" icon={<X size={15} />} onClick={() => { setEditing(null); setForm(emptyForm); setErrors({}); }}>{t.common.cancel}</Button>}
              </div>
            </form>
          </Panel>

          <Panel title={`${t.links.title} (${settings.links.length})`} icon={<Link2 size={16} />}>
            {settings.links.length === 0 ? <EmptyState icon={<Link2 size={22} />} text={t.common.empty} /> : (
              <div className="space-y-2">
                {settings.links.map((l, i) => (
                  <div key={l.id} className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2.5 animate-slide-in">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gold-400/10 text-xs font-black text-gold-300 ring-1 ring-gold-300/20">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-zinc-100">{l.title}</p>
                      <p className="truncate text-xs text-zinc-500" dir="ltr">{l.url}</p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button size="icon" variant="ghost" disabled={i === 0} onClick={() => move(i, -1)} title={t.common.moveUp}><ArrowUp size={15} /></Button>
                      <Button size="icon" variant="ghost" disabled={i === settings.links.length - 1} onClick={() => move(i, 1)} title={t.common.moveDown}><ArrowDown size={15} /></Button>
                      <Button size="icon" variant="ghost" onClick={() => startEdit(l)} title={t.common.edit}><Pencil size={15} /></Button>
                      <Button size="icon" variant="ghost" className="hover:!text-red-400" onClick={() => remove(l.id)} title={t.common.delete}><Trash2 size={15} /></Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>

        <div className="xl:sticky xl:top-24 xl:self-start">
          <Panel title={t.links.previewPage} icon={<Smartphone size={16} />}>
            <div className="mx-auto w-full max-w-[320px] rounded-[2.4rem] bg-gradient-to-b from-zinc-700 to-zinc-900 p-2.5 shadow-[0_30px_60px_-20px_rgba(0,0,0,.9)]">
              <div className="relative h-[560px] overflow-y-auto rounded-[2rem] bg-ink-950 app-bg no-scrollbar">
                <div className="sticky top-0 z-10 mx-auto mt-2 h-5 w-24 rounded-full bg-black" />
                <LinkPagePreview settings={settings} emptyText={t.common.empty} />
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </>)}</>
  );
}
