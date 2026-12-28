import { Crown, Medal } from "lucide-react";
import type { CountryEntry, Lang } from "@/types";

export interface CountryLeaderboardProps {
  entries: CountryEntry[];
  reversed: boolean;
  lang: Lang;
  title: string;
}

/** Fixed 560×680 country leaderboard: rank 1–10, flag and country name per row. */
export function CountryLeaderboard({ entries, reversed, lang, title }: CountryLeaderboardProps) {
  const top = entries.slice(0, 10);
  const ordered = reversed ? [...top].reverse() : top;
  const total = top.length;

  return (
    <div className="cb-widget" dir={lang === "ar" ? "rtl" : "ltr"}>
      <div className="cb-widget-head">
        <span className="cb-crown">
          <Crown size={30} />
        </span>
        <div className="cb-head-text">
          <span className="cb-kicker" dir="ltr">TIKSYRIA · TOP 10</span>
          <h2>{title}</h2>
        </div>
      </div>

      <div className="cb-rows">
        {ordered.map((entry, i) => {
          const rank = reversed ? total - i : i + 1;
          return (
            <div key={i} className={`cb-row${rank <= 3 ? ` cb-row--top cb-row--${rank}` : ""}`}>
              <span className="cb-rank" dir="ltr">{rank}</span>
              <span className="cb-flag" aria-hidden="true">{entry.flag}</span>
              <span className="cb-name">{lang === "ar" ? (entry.nameAr || entry.nameEn) : (entry.nameEn || entry.nameAr)}</span>
              {rank <= 3 && <Medal className="cb-medal" size={16} />}
            </div>
          );
        })}
      </div>

      <div className="cb-widget-foot" dir="ltr">TIKSYRIA</div>
    </div>
  );
}
