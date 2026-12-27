import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { copyText } from "@/utils/format";
import { Button } from "./ui/Button";

export function CopyField({ value, label, disabledText }: { value: string | null; label?: string; disabledText?: string }) {
  const { t, notify } = useApp();
  const [done, setDone] = useState(false);
  const copy = async () => {
    if (!value) return;
    const ok = await copyText(value);
    notify(ok ? t.common.copied : t.common.copyFailed, ok ? "success" : "error");
    if (ok) {
      setDone(true);
      window.setTimeout(() => setDone(false), 1500);
    }
  };
  return (
    <div className="space-y-1.5">
      {label && <p className="text-xs font-semibold text-zinc-400">{label}</p>}
      <div className="flex items-center gap-2">
        <div className="input flex h-10 min-w-0 flex-1 items-center rounded-xl px-3 text-xs" dir="ltr">
          <span className={value ? "truncate text-zinc-200 font-mono" : "truncate text-zinc-500"}>{value ?? disabledText ?? t.common.notConfigured}</span>
        </div>
        <Button variant={value ? "gold" : "dark"} size="md" disabled={!value} onClick={copy} icon={done ? <Check size={15} /> : <Copy size={15} />}>
          {t.common.copy}
        </Button>
      </div>
    </div>
  );
}
