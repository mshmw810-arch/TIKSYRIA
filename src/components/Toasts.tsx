import { CheckCircle2, Info, XCircle } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { cn } from "@/utils/cn";

export function Toasts() {
  const { toasts } = useApp();
  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-[100] flex w-[min(92vw,420px)] -translate-x-1/2 flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            "glass-gold pointer-events-auto flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold animate-pop",
            t.kind === "error" && "!border-red-500/40",
            t.kind === "success" && "!border-emerald-500/40",
          )}
        >
          {t.kind === "success" ? <CheckCircle2 className="text-emerald-400" size={18} /> : t.kind === "error" ? <XCircle className="text-red-400" size={18} /> : <Info className="text-gold-300" size={18} />}
          <span className="text-zinc-100">{t.message}</span>
        </div>
      ))}
    </div>
  );
}
