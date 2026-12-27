import { FlaskConical, Radio } from "lucide-react";
import { useApp } from "@/context/AppContext";
import type { DataSource } from "@/types";
import { cn } from "@/utils/cn";

/** Clearly distinguishes demo data from real live data. */
export function SourceBadge({ source, className }: { source: DataSource; className?: string }) {
  const { t } = useApp();
  if (source === "none") return null;
  const live = source === "live";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1",
        live ? "bg-emerald-500/15 text-emerald-300 ring-emerald-400/30" : "bg-amber-500/10 text-amber-300 ring-amber-400/30",
        className,
      )}
      title={live ? t.common.liveData : t.common.sampleLabel}
    >
      {live ? <Radio size={11} /> : <FlaskConical size={11} />}
      {live ? t.common.liveData : t.common.demoData}
    </span>
  );
}

export function LiveBadge({ className, label = "LIVE" }: { className?: string; label?: string }) {
  return (
    <span className={cn("relative inline-flex items-center gap-1.5 rounded-md bg-gradient-to-b from-rose-500 to-rose-700 px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-white shadow-[0_4px_12px_-2px_rgba(244,63,94,.6)] ring-1 ring-rose-300/40", className)}>
      <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/80" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
      </span>
      {label}
    </span>
  );
}
