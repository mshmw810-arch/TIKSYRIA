import { Activity, BarChart3, BellRing, Clock, Compass, Eye, Gift, Heart, Plug, Search, Share2, Sparkles, UserRound, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/context/AppContext";
import { useNow } from "@/hooks/useNow";
import { StatCard } from "@/components/StatCard";
import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { Chips, EmptyState } from "@/components/ui/Form";
import { LiveBadge, SourceBadge } from "@/components/ui/SourceBadge";
import { EventRow } from "@/components/EventRow";
import { LogoMark } from "@/components/Logo";
import { StatusPill } from "@/layouts/TopBar";
import { fetchActiveUsers, fetchLiveChannels } from "@/services/platformApi";
import { activityLabels } from "@/data/demo";
import { fmtDuration, fmtNum } from "@/utils/format";
import type { ActiveUser, DataSource, LiveChannel, PageId } from "@/types";
import { cn } from "@/utils/cn";

type ChannelFilter = "all" | "viewed" | "active" | "newest" | "categories";

function Welcome() {
  const { t, status, source, username } = useApp();
  const live = status === "connected" && source === "live";
  return (
    <section className="glass-gold shimmer-border relative mb-6 overflow-hidden rounded-3xl p-6 sm:p-8 animate-slide-in">
      <div className="pointer-events-none absolute -top-24 end-0 h-72 w-72 rounded-full bg-gold-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 start-10 h-60 w-60 rounded-full bg-gold-600/10 blur-3xl" />
      <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
        <div className="max-w-2xl">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <StatusPill />
            {live && <LiveBadge />}
            {status === "connected" && <span className="text-sm font-bold text-zinc-300" dir="ltr">@{username}</span>}
          </div>
          <h1 className="text-3xl font-black leading-tight text-zinc-50 sm:text-4xl lg:text-5xl">
            {t.home.welcome} <span className="font-display tracking-wider text-gold-shine" dir="ltr">TIKSYRIA</span>
          </h1>
          <p className="mt-3 text-base text-zinc-400 sm:text-lg">{t.home.subtitle}</p>
          {status !== "connected" && <p className="mt-4 inline-flex items-center gap-2 rounded-lg bg-black/30 px-3 py-1.5 text-xs text-zinc-400 ring-1 ring-white/5"><Sparkles size={13} className="text-gold-300" />{t.home.connectPrompt}</p>}
        </div>
        <div className="relative hidden shrink-0 md:block">
          <div className="absolute inset-0 rounded-full bg-gold-400/25 blur-2xl" />
          <LogoMark size={150} className="relative animate-float" />
        </div>
      </div>
    </section>
  );
}

function Overview() {
  const { t, stats, status, source } = useApp();
  const now = useNow(1000);
  const connected = status === "connected";
  const v = (n: number) => (connected ? n : 0);
  const duration = connected && stats.startedAt ? fmtDuration(now - stats.startedAt) : "00:00:00";
  return (
    <div className="mb-6">
      <div className="mb-3 flex items-center gap-3">
        <h2 className="text-lg font-extrabold text-zinc-100">{t.home.overview}</h2>
        {connected && <SourceBadge source={source} />}
        {connected && source === "live" && <LiveBadge />}
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label={t.home.viewers} value={v(stats.viewers)} icon={<Eye size={20} />} tint="#f43f5e" delay={0} />
        <StatCard label={t.home.followers} value={v(stats.followers)} icon={<Users size={20} />} tint="#10b981" delay={60} />
        <StatCard label={t.home.likes} value={v(stats.likes)} icon={<Heart size={20} />} tint="#ec4899" delay={120} />
        <StatCard label={t.home.gifts} value={v(stats.gifts)} icon={<Gift size={20} />} tint="#e0b03a" delay={180} />
        <StatCard label={t.home.shares} value={v(stats.shares)} icon={<Share2 size={20} />} tint="#0ea5e9" delay={240} />
        <StatCard label={t.home.duration} value={duration} icon={<Clock size={20} />} tint="#8b5cf6" delay={300} />
      </div>
    </div>
  );
}

function ActiveUsers() {
  const { t, lang, settings, notify } = useApp();
  const [users, setUsers] = useState<ActiveUser[]>([]);
  const [source, setSource] = useState<DataSource>("demo");
  useEffect(() => {
    let alive = true;
    fetchActiveUsers(settings.integrations.presenceUrl).then((r) => { if (alive) { setUsers(r.data); setSource(r.source); } });
    return () => { alive = false; };
  }, [settings.integrations.presenceUrl]);

  return (
    <Panel title={t.home.activeNow} icon={<Activity size={16} />} actions={<SourceBadge source={source} />} className="mb-6">
      {source === "demo" && <p className="mb-3 text-[11px] text-amber-300/80">{t.common.sampleLabel}</p>}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        {users.map((u, i) => (
          <div key={u.id} className="card-3d flex items-center gap-3 rounded-2xl border border-white/5 bg-white/[0.025] p-3 animate-slide-in 2xl:flex-col 2xl:text-center" style={{ animationDelay: `${i * 50}ms` }}>
            <Avatar name={u.username} src={u.avatar || undefined} size={48} online={u.online} ring={u.online} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-zinc-100" dir="ltr">@{u.username}</p>
              <p className={cn("text-[11px] font-semibold", u.online ? "text-emerald-400" : "text-zinc-500")}>{u.online ? t.home.online : t.home.away}</p>
              <p className="truncate text-[11px] text-zinc-500">{activityLabels[u.activity]?.[lang] ?? u.activity}</p>
            </div>
            <Button size="sm" variant="dark" icon={<UserRound size={13} />} onClick={() => notify(`@${u.username} — ${activityLabels[u.activity]?.[lang] ?? u.activity}`)}>
              {t.home.viewProfile}
            </Button>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function ChannelCard({ c, i }: { c: LiveChannel; i: number }) {
  const { t, lang } = useApp();
  return (
    <article className="glass card-3d group relative overflow-hidden rounded-2xl animate-slide-in" style={{ animationDelay: `${i * 40}ms` }}>
      <div className="relative aspect-[4/5] overflow-hidden">
        <img src={c.cover} alt={c.username} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-black/10" />
        <div className="absolute top-3 inset-x-3 flex items-center justify-between">
          <LiveBadge />
          <span className="flex items-center gap-1 rounded-md bg-black/60 px-2 py-0.5 text-[11px] font-bold text-white backdrop-blur" dir="ltr">
            <Eye size={12} /> {fmtNum(c.viewers, lang)}
          </span>
        </div>
        <div className="absolute inset-x-0 bottom-0 p-4">
          <div className="flex items-center gap-2.5">
            <Avatar name={c.username} src={c.avatar || undefined} size={40} ring />
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold text-white" dir="ltr">@{c.username}</p>
              <span className="inline-block rounded-full bg-gold-400/20 px-2 py-0.5 text-[10px] font-bold text-gold-200 ring-1 ring-gold-300/30">{t.categories[c.category as keyof typeof t.categories] ?? c.category}</span>
            </div>
          </div>
          <p className="mt-2 line-clamp-2 text-xs text-zinc-300">{c.description}</p>
          <Button
            variant="gold"
            size="sm"
            className="mt-3 w-full justify-center opacity-90 transition group-hover:opacity-100"
            icon={<Compass size={14} />}
            onClick={() => window.open(`https://www.tiktok.com/@${encodeURIComponent(c.username)}/live`, "_blank", "noopener")}
          >
            {t.home.watch}
          </Button>
        </div>
      </div>
    </article>
  );
}

function Channels() {
  const { t, settings } = useApp();
  const [channels, setChannels] = useState<LiveChannel[]>([]);
  const [source, setSource] = useState<DataSource>("demo");
  const [filter, setFilter] = useState<ChannelFilter>("all");
  const [category, setCategory] = useState("all");
  const [q, setQ] = useState("");

  useEffect(() => {
    let alive = true;
    fetchLiveChannels(settings.integrations.discoveryUrl).then((r) => { if (alive) { setChannels(r.data); setSource(r.source); } });
    return () => { alive = false; };
  }, [settings.integrations.discoveryUrl]);

  const list = useMemo(() => {
    let l = channels.filter((c) => (c.username + " " + c.description).toLowerCase().includes(q.trim().toLowerCase()));
    if (filter === "viewed") l = [...l].sort((a, b) => b.viewers - a.viewers);
    if (filter === "active") l = [...l].sort((a, b) => b.activity - a.activity);
    if (filter === "newest") l = [...l].sort((a, b) => b.startedAt - a.startedAt);
    if (filter === "categories" && category !== "all") l = l.filter((c) => c.category === category);
    return l;
  }, [channels, filter, category, q]);

  const cats = ["all", "gaming", "music", "talk", "art", "sports", "lifestyle"] as const;

  return (
    <Panel
      title={<span className="text-lg">{t.home.channels}</span>}
      icon={<Compass size={16} />}
      actions={<SourceBadge source={source} />}
      gold
      className="mb-6"
    >
      <p className="-mt-1 mb-4 text-sm text-zinc-400">{t.home.channelsSub}{source === "demo" && <span className="ms-2 text-[11px] text-amber-300/80">· {t.common.sampleLabel}</span>}</p>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Chips<ChannelFilter>
          value={filter}
          onChange={setFilter}
          options={[
            { id: "all", label: t.home.filterAll },
            { id: "viewed", label: t.home.filterViewed },
            { id: "active", label: t.home.filterActive },
            { id: "newest", label: t.home.filterNewest },
            { id: "categories", label: t.home.filterCategories },
          ]}
        />
        <div className="relative w-full lg:w-72">
          <Search size={15} className="pointer-events-none absolute top-3 start-3 text-zinc-500" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.home.searchCreators} className="input h-10 w-full rounded-xl ps-9 pe-3 text-sm text-zinc-100 placeholder:text-zinc-500" />
        </div>
      </div>
      {filter === "categories" && (
        <div className="mb-4 flex flex-wrap gap-2 animate-slide-in">
          {cats.map((c) => (
            <button key={c} onClick={() => setCategory(c)} className={cn("rounded-lg px-3 py-1.5 text-xs font-bold transition ring-1", category === c ? "bg-gold-400/20 text-gold-200 ring-gold-300/40" : "bg-white/[0.03] text-zinc-400 ring-white/5 hover:text-zinc-200")}>
              {t.categories[c]}
            </button>
          ))}
        </div>
      )}
      {list.length === 0 ? (
        <EmptyState icon={<Search size={22} />} text={t.home.noChannels} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
          {list.map((c, i) => <ChannelCard key={c.id} c={c} i={i} />)}
        </div>
      )}
    </Panel>
  );
}

function QuickPanel() {
  const { t, events, setPage } = useApp();
  const actions: { id: PageId; icon: React.ReactNode }[] = [
    { id: "alerts", icon: <BellRing size={18} /> },
    { id: "integrations", icon: <Plug size={18} /> },
    { id: "analytics", icon: <BarChart3 size={18} /> },
    { id: "events", icon: <Activity size={18} /> },
  ];
  return (
    <div className="mb-6 grid gap-6 lg:grid-cols-3">
      <Panel title={t.nav.events} icon={<Activity size={16} />} className="lg:col-span-2" actions={<Button size="sm" variant="ghost" onClick={() => setPage("events")}>{t.common.view}</Button>}>
        {events.length === 0 ? (
          <EmptyState icon={<Activity size={22} />} text={t.common.emptyEvents} />
        ) : (
          <div className="grid max-h-[340px] gap-2 overflow-y-auto pe-1 sm:grid-cols-2">
            {events.slice(0, 12).map((e) => <EventRow key={e.id} e={e} compact />)}
          </div>
        )}
      </Panel>
      <Panel title={t.home.quickActions} icon={<Sparkles size={16} />}>
        <div className="grid grid-cols-2 gap-3">
          {actions.map((a) => (
            <button key={a.id} onClick={() => setPage(a.id)} className="nav-item card-3d flex flex-col items-center gap-2 rounded-2xl border border-white/5 bg-white/[0.025] p-4">
              <span className="orb grid h-12 w-12 place-items-center rounded-full text-gold-300">{a.icon}</span>
              <span className="text-xs font-bold text-zinc-300">{t.nav[a.id]}</span>
            </button>
          ))}
        </div>
      </Panel>
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      <Welcome />
      <Overview />
      <QuickPanel />
      <ActiveUsers />
      <Channels />
    </>
  );
}
