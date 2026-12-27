import { useState } from "react";
import { cn } from "@/utils/cn";

const palettes = [
  ["#f2c94c", "#a7771d"], ["#f472b6", "#9d174d"], ["#60a5fa", "#1e3a8a"], ["#34d399", "#065f46"],
  ["#a78bfa", "#4c1d95"], ["#fb923c", "#9a3412"], ["#22d3ee", "#155e75"], ["#f87171", "#7f1d1d"],
];

const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

interface Props {
  name: string;
  src?: string;
  size?: number;
  online?: boolean;
  ring?: boolean;
  className?: string;
}

export function Avatar({ name, src, size = 40, online, ring, className }: Props) {
  const [err, setErr] = useState(false);
  const [a, b] = palettes[hash(name) % palettes.length];
  const initials = name.replace(/[^A-Za-z0-9\u0600-\u06FF]/g, "").slice(0, 2).toUpperCase() || "?";
  return (
    <span className={cn("relative inline-block shrink-0", className)} style={{ width: size, height: size }}>
      <span
        className={cn("grid h-full w-full place-items-center overflow-hidden rounded-full font-extrabold text-white", ring && "ring-2 ring-gold-300/70 ring-offset-2 ring-offset-ink-900")}
        style={{
          background: `radial-gradient(circle at 30% 25%, rgba(255,255,255,.45), transparent 45%), linear-gradient(145deg, ${a}, ${b})`,
          fontSize: size * 0.36,
          boxShadow: "inset 0 -3px 6px rgba(0,0,0,.35), 0 4px 10px -3px rgba(0,0,0,.7)",
        }}
      >
        {src && !err ? <img src={src} alt={name} className="h-full w-full object-cover" onError={() => setErr(true)} /> : initials}
      </span>
      {online !== undefined && (
        <span className="absolute bottom-0 end-0 flex" style={{ width: size * 0.3, height: size * 0.3 }}>
          {online && <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/60" />}
          <span className={cn("relative h-full w-full rounded-full ring-2 ring-ink-900", online ? "bg-emerald-400 shadow-[0_0_10px_2px_rgba(52,211,153,.7)]" : "bg-zinc-500")} />
        </span>
      )}
    </span>
  );
}
