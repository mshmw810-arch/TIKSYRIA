import type { InputHTMLAttributes, ReactNode } from "react";
import { Check, Eye, EyeOff, X } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { cn } from "@/utils/cn";

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "className"> {
  label: string;
  icon?: ReactNode;
  error?: string | null;
  hint?: ReactNode;
  trailing?: ReactNode;
}

/** Luxury inset input with a leading icon, gold focus ring and inline error. */
export function AuthInput({ label, icon, error, hint, trailing, id, ...rest }: FieldProps) {
  const inputId = id ?? `auth-${label.replace(/\s+/g, "-").toLowerCase()}`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="flex items-center gap-1.5 text-[12px] font-bold tracking-wide text-zinc-400">
        {label}
      </label>
      <div className="group relative">
        {icon && <span className="pointer-events-none absolute inset-y-0 start-3.5 grid place-items-center text-gold-400/70 transition-colors group-focus-within:text-gold-300">{icon}</span>}
        <input
          id={inputId}
          aria-invalid={!!error}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className={cn(
            "input h-11 w-full rounded-xl text-sm font-medium text-zinc-100 placeholder:font-normal placeholder:text-zinc-600",
            icon ? "ps-10" : "ps-3.5",
            trailing ? "pe-11" : "pe-3.5",
            error && "invalid",
          )}
          {...rest}
        />
        {trailing && <span className="absolute inset-y-0 end-1.5 grid place-items-center">{trailing}</span>}
      </div>
      {error ? (
        <p id={`${inputId}-error`} className="flex items-center gap-1 text-[11px] font-semibold text-red-400 animate-rise">
          <X size={12} /> {error}
        </p>
      ) : hint ? (
        <p className="text-[11px] text-zinc-500">{hint}</p>
      ) : null}
    </div>
  );
}

interface PasswordProps extends Omit<FieldProps, "type" | "trailing"> {
  autoComplete?: string;
}

/** Password input with an accessible show/hide toggle. */
export function AuthPassword({ label, icon, error, hint, ...rest }: PasswordProps) {
  const { t } = useApp();
  const [visible, setVisible] = useState(false);
  return (
    <AuthInput
      {...rest}
      label={label}
      icon={icon}
      error={error}
      hint={hint}
      type={visible ? "text" : "password"}
      autoCapitalize="off"
      spellCheck={false}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? t.auth.signIn.hidePassword : t.auth.signIn.showPassword}
          aria-pressed={visible}
          className="grid h-8 w-8 place-items-center rounded-lg text-zinc-500 transition hover:bg-white/5 hover:text-gold-300"
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      }
    />
  );
}

export function AuthCheckbox({ checked, onChange, children, invalid }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; invalid?: boolean }) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-2.5 text-[12.5px] leading-relaxed text-zinc-400 select-none", invalid && "text-red-300")}>
      <input type="checkbox" className="checkbox-gold mt-0.5 shrink-0" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  );
}

const levels = ["weak", "fair", "good", "strong"] as const;

/** Real-time password strength: length + letter + digit, plus a 4-segment meter. */
export function PasswordStrength({ value }: { value: string }) {
  const { t } = useApp();
  const checks = {
    length: value.length >= 8,
    letter: /[A-Za-z\u0600-\u06FF]/.test(value),
    digit: /\d/.test(value),
  };
  const score = (checks.length ? 1 : 0) + (checks.letter ? 1 : 0) + (checks.digit ? 1 : 0) + (value.length >= 12 ? 1 : 0);
  const label = score === 0 ? "" : t.auth.signUp.strength[levels[Math.max(0, score - 1)]];
  return (
    <div className="space-y-2 pt-1">
      <div className="flex gap-1.5" aria-hidden>
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={cn("strength-seg", score >= i && `on-${Math.min(4, score)}`)} />
        ))}
      </div>
      <div className="flex items-center justify-between gap-3 text-[11px]">
        <span className={cn("font-bold", score >= 3 ? "text-gold-300" : score >= 2 ? "text-amber-400" : "text-red-400")}>{label}</span>
        <span className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-zinc-500">
          <CheckItem ok={checks.length} text={t.auth.password.length} />
          <CheckItem ok={checks.letter} text={t.auth.password.letter} />
          <CheckItem ok={checks.digit} text={t.auth.password.digit} />
        </span>
      </div>
    </div>
  );
}

function CheckItem({ ok, text }: { ok: boolean; text: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 transition-colors", ok ? "text-emerald-400/90" : "text-zinc-600")}>
      {ok ? <Check size={11} /> : <X size={11} />} {text}
    </span>
  );
}
