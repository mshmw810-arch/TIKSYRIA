import emblem from "@/assets/emblem.png";
import { cn } from "@/utils/cn";

/**
 * TIKSYRIA mark: the futuristic crowned "S" emblem (transparent PNG, red neon).
 * Kept inside a square box with `object-contain` so the intrinsic 512×462 ratio never distorts.
 */
export function LogoMark({ size = 56, className }: { size?: number; className?: string }) {
  return (
    <img
      src={emblem}
      alt="TIKSYRIA"
      width={size}
      height={size}
      draggable={false}
      decoding="async"
      className={cn(
        "shrink-0 select-none object-contain drop-shadow-[0_8px_22px_rgba(220,38,38,0.28)]",
        className,
      )}
    />
  );
}

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <LogoMark size={compact ? 40 : 52} className="animate-float" />
      {!compact && (
        <div className="leading-none">
          <div className="font-display text-[22px] font-black tracking-[0.12em] text-gold-shine" dir="ltr">TIKSYRIA</div>
          <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.3em] text-zinc-500" dir="ltr">LIVE · CONTROL</div>
        </div>
      )}
    </div>
  );
}
