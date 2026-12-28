import { Crown, Gift, Heart, Medal, MessageCircle, Share2, Star, Trophy } from "lucide-react";
import { useMemo, useState } from "react";
import { useApp, type Supporter } from "@/context/AppContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Panel } from "@/components/ui/Panel";
import { Chips, EmptyState } from "@/components/ui/Form";
import { Avatar } from "@/components/ui/Avatar";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { CountryLeaderboardCard } from "@/components/CountryLeaderboardCard";
import { fmtFull } from "@/utils/format";
import { cn } from "@/utils/cn";

/** Content of this section is hidden for now (empty section). Set to true to bring it back. */
const SECTION_CONTENT_ENABLED = false;


type Board = "gifters" | "supporters" | "likers" | "sharers" | "commenters";

export default function RankingsPage() {
  const { t, lang, supporters, source, status } = useApp();
  const [board, setBoard] = useState<Board>("gifters");

  const cfg: Record<Board, { icon: React.ReactNode; score: (s: Supporter) => number; unit: string }> = {
    gifters: { icon: <Gift size={14} />, score: (s) => s.diamonds, unit: t.rankings.diamonds },
    supporters: { icon: <Star size={14} />, score: (s) => s.diamonds * 10 + s.likes + s.shares * 20 + s.comments * 5, unit: t.rankings.points },
    likers: { icon: <Heart size={14} />, score: (s) => s.likes, unit: t.rankings.likes },
    sharers: { icon: <Share2 size={14} />, score: (s) => s.shares, unit: t.rankings.shares },
    commenters: { icon: <MessageCircle size={14} />, score: (s) => s.comments, unit: t.rankings.comments },
  };

  const ranked = useMemo(() => {
    const c = cfg[board];
    return Object.values(supporters).map((s) => ({ s, score: c.score(s) })).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 50);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supporters, board]);

  const podium = ranked.slice(0, 3);
  const order = [1, 0, 2];
  const medal = ["#f2c94c", "#d4d4d8", "#d97706"];

  return (
    <>
      <PageHeader title={t.rankings.title} subtitle={t.rankings.subtitle} icon={<Trophy size={24} />} actions={SECTION_CONTENT_ENABLED ? (status === "connected" ? <SourceBadge source={source} /> : undefined) : undefined} />
      <CountryLeaderboardCard />
      {SECTION_CONTENT_ENABLED && (<>
      <div className="mb-6">
        <Chips<Board> value={board} onChange={setBoard} options={(Object.keys(cfg) as Board[]).map((b) => ({ id: b, label: t.rankings[b], icon: cfg[b].icon }))} />
      </div>
      {ranked.length === 0 ? (
        <Panel><EmptyState icon={<Trophy size={22} />} text={t.common.emptyEvents} /></Panel>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-3 items-end gap-3 sm:gap-6">
            {order.map((idx) => {
              const p = podium[idx];
              if (!p) return <div key={idx} />;
              return (
                <div key={p.s.user} className={cn("glass-gold card-3d relative flex flex-col items-center rounded-2xl px-2 pt-6 pb-4 text-center animate-pop", idx === 0 ? "sm:pb-10" : "sm:pb-6")} style={{ animationDelay: `${idx * 100}ms` }}>
                  {idx === 0 && <Crown size={26} className="absolute -top-4 text-gold-300 drop-shadow-[0_4px_12px_rgba(242,201,76,.8)]" />}
                  <Avatar name={p.s.user} src={p.s.avatar} size={idx === 0 ? 76 : 60} ring />
                  <span className="mt-[-12px] grid h-7 w-7 place-items-center rounded-full text-xs font-black text-black ring-2 ring-ink-900" style={{ background: `radial-gradient(circle at 30% 25%, #fff, ${medal[idx]})` }}>{idx + 1}</span>
                  <p className="mt-2 max-w-full truncate text-sm font-extrabold text-zinc-100" dir="ltr">@{p.s.user}</p>
                  <p className="text-lg font-black text-gold">{fmtFull(p.score, lang)}</p>
                  <p className="text-[11px] text-zinc-500">{cfg[board].unit}</p>
                </div>
              );
            })}
          </div>
          <Panel title={t.rankings[board]} icon={<Medal size={16} />}>
            <div className="divide-y divide-white/5">
              {ranked.map((r, i) => (
                <div key={r.s.user} className="flex items-center gap-3 py-2.5 animate-slide-in">
                  <span className={cn("w-8 text-center text-sm font-black", i < 3 ? "text-gold" : "text-zinc-500")}>#{i + 1}</span>
                  <Avatar name={r.s.user} src={r.s.avatar} size={36} />
                  <span className="min-w-0 flex-1 truncate font-bold text-zinc-200" dir="ltr">@{r.s.user}</span>
                  <span className="hidden text-xs text-zinc-500 sm:inline">{r.s.gifts} 🎁 · {fmtFull(r.s.likes, lang)} ❤ · {r.s.shares} ↗ · {r.s.comments} 💬</span>
                  <span className="min-w-[90px] text-end text-sm font-extrabold tabular-nums text-gold-200">{fmtFull(r.score, lang)} <span className="text-[10px] font-semibold text-zinc-500">{cfg[board].unit}</span></span>
                </div>
              ))}
            </div>
          </Panel>
        </>
      )}
    </>)}</>
  );
}
