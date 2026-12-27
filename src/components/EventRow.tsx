import { Gift, Heart, MessageCircle, Radio, Share2, UserPlus, LogIn } from "lucide-react";
import { useApp } from "@/context/AppContext";
import type { EventType, LiveEvent } from "@/types";
import { fmtTime } from "@/utils/format";
import { Avatar } from "./ui/Avatar";
import { SourceBadge } from "./ui/SourceBadge";

export const eventMeta: Record<EventType, { icon: typeof Gift; color: string }> = {
  follow: { icon: UserPlus, color: "#34d399" },
  gift: { icon: Gift, color: "#f2c94c" },
  like: { icon: Heart, color: "#fb7185" },
  share: { icon: Share2, color: "#38bdf8" },
  comment: { icon: MessageCircle, color: "#a78bfa" },
  stream: { icon: Radio, color: "#f97316" },
  join: { icon: LogIn, color: "#94a3b8" },
};

export function EventRow({ e, compact }: { e: LiveEvent; compact?: boolean }) {
  const { t, lang } = useApp();
  const m = eventMeta[e.type];
  const Icon = m.icon;
  const desc = (() => {
    switch (e.type) {
      case "follow": return t.events.followed;
      case "gift": return `${t.events.sentGift} ${e.amount ?? 1}× ${e.text ?? ""}`;
      case "like": return `${t.events.liked}${e.amount ?? 1}`;
      case "share": return t.events.shared;
      case "comment": return `“${e.text}”`;
      case "join": return t.events.joined;
      case "stream": return e.text ?? "";
    }
  })();
  return (
    <div className="group flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2.5 transition hover:border-gold-300/20 hover:bg-white/[0.04] animate-slide-in">
      <div className="relative">
        <Avatar name={e.user} src={e.avatar} size={compact ? 32 : 38} />
        <span className="absolute -bottom-1 -end-1 grid h-5 w-5 place-items-center rounded-full ring-2 ring-ink-900" style={{ background: m.color }}>
          <Icon size={11} className="text-black" />
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm">
          <span className="font-bold text-zinc-100" dir="ltr">@{e.user}</span> <span className="text-zinc-400">{desc}</span>
        </p>
        <p className="mt-0.5 flex items-center gap-2 text-[11px] text-zinc-500">
          <span dir="ltr">{fmtTime(e.timestamp, lang)}</span>
          {!compact && <SourceBadge source={e.source} />}
        </p>
      </div>
    </div>
  );
}
