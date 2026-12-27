import { Activity, Pause, Play, Search, Trash2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useApp } from "@/context/AppContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Form";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { EventRow, eventMeta } from "@/components/EventRow";
import type { EventType, LiveEvent } from "@/types";
import { cn } from "@/utils/cn";

/** Content of this section is hidden for now (empty section). Set to true to bring it back. */
const SECTION_CONTENT_ENABLED = false;


const types: EventType[] = ["follow", "gift", "like", "share", "comment", "join", "stream"];

export default function EventsPage() {
  const { t, events, clearEvents, source, status, eventsPaused, setEventsPaused } = useApp();
  const [active, setActive] = useState<Set<EventType>>(new Set(types));
  const [q, setQ] = useState("");
  const frozen = useRef<LiveEvent[]>([]);
  if (!eventsPaused) frozen.current = events;
  const base = eventsPaused ? frozen.current : events;

  const list = useMemo(
    () => base.filter((e) => active.has(e.type) && (e.user + " " + (e.text ?? "")).toLowerCase().includes(q.toLowerCase())),
    [base, active, q],
  );

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    events.forEach((e) => (c[e.type] = (c[e.type] ?? 0) + 1));
    return c;
  }, [events]);

  const toggle = (ty: EventType) => setActive((s) => {
    const n = new Set(s);
    if (n.has(ty)) n.delete(ty); else n.add(ty);
    return n;
  });

  return (
    <>
      <PageHeader
        title={t.events.title}
        subtitle={t.events.subtitle}
        icon={<Activity size={24} />}
        actions={SECTION_CONTENT_ENABLED ? (
          <>
            {status === "connected" && <SourceBadge source={source} />}
            <Button variant="dark" icon={eventsPaused ? <Play size={15} /> : <Pause size={15} />} onClick={() => setEventsPaused(!eventsPaused)}>{eventsPaused ? t.events.resume : t.events.pause}</Button>
            <Button variant="danger" icon={<Trash2 size={15} />} onClick={clearEvents} disabled={!events.length}>{t.common.clear}</Button>
          </>
        ) : undefined}
      />
      {SECTION_CONTENT_ENABLED && (<>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {types.map((ty) => {
          const m = eventMeta[ty];
          const Icon = m.icon;
          const on = active.has(ty);
          return (
            <button key={ty} onClick={() => toggle(ty)} className={cn("glass card-3d flex items-center gap-2.5 rounded-xl p-3 text-start transition", !on && "opacity-40 grayscale")}>
              <span className="grid h-9 w-9 place-items-center rounded-full" style={{ background: `radial-gradient(circle at 30% 25%, rgba(255,255,255,.5), transparent 50%), ${m.color}`, boxShadow: `0 6px 16px -6px ${m.color}` }}>
                <Icon size={16} className="text-black" />
              </span>
              <div>
                <p className="text-xs font-bold text-zinc-200">{t.events[ty]}</p>
                <p className="text-sm font-extrabold tabular-nums text-zinc-100">{counts[ty] ?? 0}</p>
              </div>
            </button>
          );
        })}
      </div>
      <Panel
        title={`${list.length} / ${events.length}`}
        icon={<Activity size={16} />}
        actions={
          <div className="relative w-56">
            <Search size={14} className="pointer-events-none absolute top-3 start-3 text-zinc-500" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.common.search} className="input h-10 w-full rounded-xl ps-8 pe-3 text-sm text-zinc-100" />
          </div>
        }
      >
        {list.length === 0 ? (
          <EmptyState icon={<Activity size={22} />} text={t.common.emptyEvents} />
        ) : (
          <div className="grid max-h-[65vh] gap-2 overflow-y-auto pe-1 md:grid-cols-2">
            {list.map((e) => <EventRow key={e.id} e={e} />)}
          </div>
        )}
      </Panel>
    </>)}</>
  );
}
