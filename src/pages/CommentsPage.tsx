import { Eye, EyeOff, Info, MessagesSquare, Search, Star, StarOff } from "lucide-react";
import { useMemo, useState } from "react";
import { useApp } from "@/context/AppContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { EmptyState, Field, Input, Toggle } from "@/components/ui/Form";
import { Avatar } from "@/components/ui/Avatar";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { CopyField } from "@/components/CopyField";
import { buildOverlayUrl } from "@/utils/overlay";
import { fmtTime } from "@/utils/format";
import { cn } from "@/utils/cn";

/** Content of this section is hidden for now (empty section). Set to true to bring it back. */
const SECTION_CONTENT_ENABLED = false;


export default function CommentsPage() {
  const { t, lang, comments, updateComment, settings, username, source, status } = useApp();
  const [q, setQ] = useState("");
  const [onlyHl, setOnlyHl] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const [keywords, setKeywords] = useState(() => localStorage.getItem("tiksyria:keywords") ?? "");

  const saveKeywords = (v: string) => {
    setKeywords(v);
    localStorage.setItem("tiksyria:keywords", v);
  };

  const list = useMemo(() => comments.filter((c) =>
    (showHidden || !c.hidden) && (!onlyHl || c.highlighted) && (c.user + " " + c.text).toLowerCase().includes(q.toLowerCase()),
  ), [comments, q, onlyHl, showHidden]);

  const hlCount = comments.filter((c) => c.highlighted).length;

  return (
    <>
      <PageHeader title={t.comments.title} subtitle={t.comments.subtitle} icon={<MessagesSquare size={24} />} actions={SECTION_CONTENT_ENABLED ? (status === "connected" ? <SourceBadge source={source} /> : undefined) : undefined} />
      {SECTION_CONTENT_ENABLED && (<>
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <Panel
          title={`${t.comments.total}: ${comments.length}`}
          icon={<MessagesSquare size={16} />}
          actions={
            <div className="relative w-56">
              <Search size={14} className="pointer-events-none absolute top-3 start-3 text-zinc-500" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.common.search} className="input h-10 w-full rounded-xl ps-8 pe-3 text-sm text-zinc-100" />
            </div>
          }
        >
          <div className="mb-4 flex flex-wrap gap-4">
            <Toggle checked={onlyHl} onChange={setOnlyHl} label={`${t.comments.highlightedOnly} (${hlCount})`} />
            <Toggle checked={showHidden} onChange={setShowHidden} label={t.comments.showHidden} />
          </div>
          {list.length === 0 ? <EmptyState icon={<MessagesSquare size={22} />} text={t.common.emptyEvents} /> : (
            <div className="max-h-[65vh] space-y-2 overflow-y-auto pe-1">
              {list.map((c) => (
                <div key={c.id} className={cn("group flex items-start gap-3 rounded-xl border px-3 py-2.5 transition animate-slide-in", c.highlighted ? "border-gold-300/40 bg-gold-400/[0.07] shadow-[0_0_20px_-8px_rgba(242,201,76,.5)]" : "border-white/5 bg-white/[0.02]", c.hidden && "opacity-40")}>
                  <Avatar name={c.user} src={c.avatar} size={36} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-zinc-100" dir="ltr">@{c.user}</span>
                      <span className="text-[11px] text-zinc-500" dir="ltr">{fmtTime(c.timestamp, lang)}</span>
                      {c.highlighted && <Star size={12} className="fill-gold-300 text-gold-300" />}
                      <SourceBadge source={c.source} />
                    </div>
                    <p className="mt-0.5 break-words text-sm text-zinc-300">{c.text}</p>
                  </div>
                  <div className="flex shrink-0 gap-1 opacity-70 transition group-hover:opacity-100">
                    <Button size="icon" variant="ghost" onClick={() => updateComment(c.id, { highlighted: !c.highlighted })} title={c.highlighted ? t.comments.unhighlight : t.comments.highlight}>
                      {c.highlighted ? <StarOff size={15} /> : <Star size={15} />}
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => updateComment(c.id, { hidden: !c.hidden })} title={c.hidden ? t.comments.unhide : t.comments.hide}>
                      {c.hidden ? <Eye size={15} /> : <EyeOff size={15} />}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
        <div className="space-y-6">
          <Panel title={t.comments.keywords} icon={<Star size={16} />} gold>
            <Field hint={t.comments.keywordsHint}><Input value={keywords} onChange={(e) => saveKeywords(e.target.value)} placeholder="?, سؤال, help" /></Field>
          </Panel>
          <Panel>
            <p className="flex gap-2 text-xs leading-relaxed text-zinc-400"><Info size={15} className="mt-0.5 shrink-0 text-gold-300" />{t.comments.moderationNote}</p>
          </Panel>
          <Panel>
            <CopyField label={t.integrations.chatWidget} value={buildOverlayUrl(settings, "chat", username || settings.lastUsername)} disabledText={t.integrations.configureFirst} />
          </Panel>
        </div>
      </div>
    </>)}</>
  );
}
