import type { ReactNode } from "react";
import { useAnimatedNumber } from "@/hooks/useAnimatedNumber";
import { useApp } from "@/context/AppContext";
import { fmtFull } from "@/utils/format";
import { cn } from "@/utils/cn";

interface Props {
  label: string;
  value: number | string;
  icon: ReactNode;
  tint?: string;
  footer?: ReactNode;
  delay?: number;
}

function Animated({ n }: { n: number }) {
  const { lang } = useApp();
  const v = useAnimatedNumber(n);
  return <>{fmtFull(v, lang)}</>;
}

export function StatCard({ label, value, icon, tint = "#f2c94c", footer, delay = 0 }: Props) {
  return (
    <div className="glass-gold card-3d group relative overflow-hidden rounded-2xl p-4 animate-slide-in" style={{ animationDelay: `${delay}ms` }}>
      <div className="pointer-events-none absolute -top-12 end-[-30px] h-32 w-32 rounded-full opacity-25 blur-2xl transition-opacity group-hover:opacity-50" style={{ background: tint }} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="line-clamp-2 text-xs font-semibold leading-snug text-zinc-400">{label}</p>
          <p className={cn("mt-2 text-2xl font-extrabold tabular-nums tracking-tight text-zinc-50 sm:text-[28px]")} dir="ltr">
            {typeof value === "number" ? <Animated n={value} /> : value}
          </p>
        </div>
        <div
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-white transition-transform group-hover:-translate-y-0.5 group-hover:rotate-[-6deg]"
          style={{
            background: `radial-gradient(circle at 30% 25%, rgba(255,255,255,.5), transparent 50%), linear-gradient(150deg, ${tint}, rgba(0,0,0,.6))`,
            boxShadow: `inset 0 -3px 6px rgba(0,0,0,.4), 0 8px 18px -6px ${tint}`,
          }}
        >
          {icon}
        </div>
      </div>
      {footer && <div className="mt-3 text-[11px] text-zinc-500">{footer}</div>}
      <div className="gold-line absolute inset-x-6 bottom-0 opacity-40" />
    </div>
  );
}
