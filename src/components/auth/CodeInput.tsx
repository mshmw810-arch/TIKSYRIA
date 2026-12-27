import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { cn } from "@/utils/cn";

/**
 * Six-box one-time-code input.
 * Handles typing, auto-advance, backspace, arrows and pasting the whole code.
 */
export function CodeInput({
  value,
  onChange,
  onComplete,
  length = 6,
  disabled,
  invalid,
  autoFocus,
}: {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  length?: number;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
}) {
  const [chars, setChars] = useState<string[]>(() => Array.from({ length }, (_, i) => value[i] ?? ""));
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    setChars(Array.from({ length }, (_, i) => value[i] ?? ""));
  }, [value, length]);

  const emit = (next: string[]) => {
    setChars(next);
    const joined = next.join("");
    onChange(joined);
    if (joined.length === length) onComplete?.(joined);
  };

  const focusIndex = (i: number) => refs.current[Math.max(0, Math.min(length - 1, i))]?.focus();

  const handleChange = (index: number, raw: string) => {
    const digits = raw.replace(/\D/g, "");
    if (!digits) return;
    const next = [...chars];
    for (let k = 0; k < digits.length && index + k < length; k += 1) next[index + k] = digits[k];
    emit(next);
    focusIndex(index + digits.length);
  };

  const handleKey = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace") {
      event.preventDefault();
      const next = [...chars];
      if (next[index]) next[index] = "";
      else if (index > 0) {
        next[index - 1] = "";
        focusIndex(index - 1);
      }
      emit(next);
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      focusIndex(index - 1);
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      focusIndex(index + 1);
    }
  };

  const handlePaste = (index: number, event: ClipboardEvent<HTMLInputElement>) => {
    const text = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (!text) return;
    event.preventDefault();
    const next = [...chars];
    for (let k = 0; k < text.length && index + k < length; k += 1) next[index + k] = text[k];
    emit(next);
    focusIndex(index + text.length);
  };

  return (
    <div className="flex items-center justify-center gap-2" dir="ltr">
      {chars.map((char, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={char}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKey(i, e)}
          onPaste={(e) => handlePaste(i, e)}
          onFocus={(e) => e.currentTarget.select()}
          autoFocus={autoFocus && i === 0}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={length}
          disabled={disabled}
          aria-label={`${i + 1}`}
          className={cn(
            "input h-14 w-11 rounded-xl text-center text-2xl font-extrabold tabular-nums text-zinc-100 transition sm:h-16 sm:w-12 sm:text-3xl",
            invalid && "invalid",
            char && "border-gold-300/50 shadow-[0_0_0_3px_rgba(242,201,76,.08)]",
          )}
        />
      ))}
    </div>
  );
}
