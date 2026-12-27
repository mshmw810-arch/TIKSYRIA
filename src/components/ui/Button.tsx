import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/utils/cn";

type Variant = "gold" | "dark" | "ghost" | "danger" | "success";
type Size = "sm" | "md" | "lg" | "icon";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
}

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-xs gap-1.5 rounded-lg",
  md: "h-10 px-4 text-sm gap-2 rounded-xl",
  lg: "h-12 px-6 text-base gap-2 rounded-xl",
  icon: "h-9 w-9 rounded-xl justify-center",
};

const variants: Record<Variant, string> = {
  gold: "btn-gold font-bold",
  dark: "btn-dark text-zinc-200 font-semibold",
  ghost: "text-zinc-400 hover:text-gold-300 hover:bg-white/5 font-semibold transition",
  danger: "btn-dark text-red-300 font-semibold hover:!border-red-500/50",
  success: "btn-dark text-emerald-300 font-semibold hover:!border-emerald-500/50",
};

export function Button({ variant = "dark", size = "md", icon, className, children, type = "button", ...rest }: Props) {
  return (
    <button type={type} className={cn("inline-flex items-center whitespace-nowrap select-none", sizes[size], variants[variant], className)} {...rest}>
      {icon}
      {children}
    </button>
  );
}
