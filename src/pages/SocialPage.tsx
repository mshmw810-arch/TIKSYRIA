import { ExternalLink, Globe2, Save } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Field, Input, Toggle } from "@/components/ui/Form";
import { socialMeta } from "@/components/BrandIcons";
import { isValidUrl } from "@/utils/format";
import type { SocialLink } from "@/types";

/** Content of this section is hidden for now (empty section). Set to true to bring it back. */
const SECTION_CONTENT_ENABLED = false;


export default function SocialPage() {
  const { t, settings, updateSettings, notify } = useApp();
  const [draft, setDraft] = useState<SocialLink[]>(settings.social);
  const errs = draft.map((s) => (s.url.trim() && !isValidUrl(s.url.trim()) ? t.common.invalidUrl : null));

  const upd = (i: number, p: Partial<SocialLink>) => setDraft((d) => d.map((s, j) => {
    if (j !== i) return s;
    const next = { ...s, ...p };
    // Auto-suggest URL from handle when URL is empty or was auto-generated
    if (p.handle !== undefined) {
      const m = socialMeta[s.id];
      const auto = !s.url || s.url === m.base + s.handle.replace(/^@/, "");
      if (auto) next.url = p.handle.trim() ? m.base + p.handle.trim().replace(/^@/, "") : "";
    }
    return next;
  }));

  const save = () => {
    if (errs.some(Boolean)) return notify(t.common.invalidUrl, "error");
    updateSettings((s) => ({ ...s, social: draft.map((x) => ({ ...x, url: x.url.trim(), handle: x.handle.trim() })) }));
    notify(t.common.saved, "success");
  };

  return (
    <>
      <PageHeader title={t.social.title} subtitle={t.social.subtitle} icon={<Globe2 size={24} />} actions={SECTION_CONTENT_ENABLED ? (<Button variant="gold" icon={<Save size={15} />} onClick={save}>{t.common.save}</Button>) : undefined} />
      {SECTION_CONTENT_ENABLED && (<>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {draft.map((s, i) => {
          const m = socialMeta[s.id];
          return (
            <div key={s.id} className="glass card-3d overflow-hidden rounded-2xl animate-slide-in" style={{ animationDelay: `${i * 50}ms` }}>
              <div className="relative h-20" style={{ background: m.color }}>
                <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/70" />
                <div className="absolute -bottom-7 start-5 grid h-14 w-14 place-items-center rounded-2xl text-white ring-4 ring-ink-900" style={{ background: m.color, boxShadow: "0 10px 25px -8px rgba(0,0,0,.9), inset 0 1px 0 rgba(255,255,255,.4)" }}>
                  <m.Icon size={26} />
                </div>
                <div className="absolute top-3 end-3"><Toggle checked={s.visible} onChange={(v) => upd(i, { visible: v })} /></div>
              </div>
              <div className="space-y-3 p-5 pt-9">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-zinc-100">{m.name}</h3>
                  <span className="text-[11px] text-zinc-500">{s.visible ? t.social.visible : t.common.disabled}</span>
                </div>
                <Field label={t.social.handle}><Input dir="ltr" value={s.handle} placeholder="@username" onChange={(e) => upd(i, { handle: e.target.value })} /></Field>
                <Field label={t.social.url} error={errs[i]}><Input dir="ltr" value={s.url} placeholder={m.base} onChange={(e) => upd(i, { url: e.target.value })} invalid={!!errs[i]} /></Field>
                <Button variant="dark" size="sm" className="w-full justify-center" disabled={!s.url || !!errs[i]} icon={<ExternalLink size={13} />} onClick={() => window.open(s.url, "_blank", "noopener")}>{t.social.visit}</Button>
              </div>
            </div>
          );
        })}
      </div>
    </>)}</>
  );
}
