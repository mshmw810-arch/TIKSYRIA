import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/utils/cn";

export function Field({ label, hint, error, children, className }: { label?: ReactNode; hint?: ReactNode; error?: string | null; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      {label && <span className="block text-xs font-semibold text-zinc-400">{label}</span>}
      {children}
      {error ? <span className="block text-[11px] font-medium text-red-400">{error}</span> : hint ? <span className="block text-[11px] text-zinc-500">{hint}</span> : null}
    </label>
  );
}

export function Input({ className, invalid, ...rest }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input className={cn("input h-10 w-full rounded-xl px-3 text-sm text-zinc-100 placeholder:text-zinc-500", invalid && "invalid", className)} {...rest} />;
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn("input w-full rounded-xl px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500", className)} {...rest} />;
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn("input h-10 w-full rounded-xl px-3 text-sm text-zinc-100", className)} {...rest}>
      {children}
    </select>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="inline-flex items-center gap-2.5">
      <span className={cn("relative h-6 w-11 rounded-full transition-colors ring-1", checked ? "bg-gradient-to-b from-gold-300 to-gold-600 ring-gold-200/60" : "bg-ink-600 ring-white/10")}>
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-gradient-to-b from-white to-zinc-300 shadow transition-all", checked ? "start-[22px]" : "start-0.5")} />
      </span>
      {label && <span className="text-sm text-zinc-300">{label}</span>}
    </button>
  );
}

export function Chips<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { id: T; label: ReactNode; icon?: ReactNode }[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition",
            value === o.id ? "btn-gold" : "btn-dark text-zinc-300",
          )}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ProgressBar({ value, max, color = "gold", className }: { value: number; max: number; color?: "gold" | "emerald" | "rose" | "sky"; className?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  const colors = {
    gold: "from-gold-200 via-gold-400 to-gold-600",
    emerald: "from-emerald-300 to-emerald-600",
    rose: "from-rose-300 to-rose-600",
    sky: "from-sky-300 to-sky-600",
  };
  return (
    <div className={cn("relative h-3 overflow-hidden rounded-full bg-black/50 ring-1 ring-white/5 shadow-inner", className)}>
      <div className={cn("relative h-full rounded-full bg-gradient-to-r transition-[width] duration-700 ease-out", colors[color])} style={{ width: `${pct}%` }}>
        <div className="absolute inset-0 rounded-full bg-[linear-gradient(90deg,transparent,rgba(255,255,255,.45),transparent)] bg-[length:200%_100%] animate-shine" />
        <div className="absolute inset-x-0 top-0 h-1/2 rounded-full bg-white/25" />
      </div>
    </div>
  );
}

export function EmptyState({ icon, text, action }: { icon?: ReactNode; text: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
      {icon && <div className="orb grid h-14 w-14 place-items-center rounded-full text-gold-300">{icon}</div>}
      <p className="max-w-sm text-sm text-zinc-400">{text}</p>
      {action}
    </div>
  );
}
