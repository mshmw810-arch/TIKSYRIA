import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

interface Props {
  title?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  gold?: boolean;
  hover?: boolean;
}

export function Panel({ title, icon, actions, children, className, bodyClassName, gold, hover }: Props) {
  return (
    <section className={cn(gold ? "glass-gold" : "glass", "rounded-2xl overflow-hidden", hover && "card-3d", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {icon && (
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gradient-to-b from-gold-300/25 to-gold-600/10 text-gold-300 ring-1 ring-gold-300/25">
                {icon}
              </span>
            )}
            <h3 className="truncate text-[15px] font-bold text-zinc-100">{title}</h3>
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn("px-5 pb-5", !title && !actions && "pt-5", bodyClassName)}>{children}</div>
    </section>
  );
}
