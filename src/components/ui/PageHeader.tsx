import type { ReactNode } from "react";

export function PageHeader({ title, subtitle, icon, actions }: { title: ReactNode; subtitle?: ReactNode; icon?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 animate-slide-in">
      <div className="flex items-center gap-4">
        {icon && <div className="orb orb-active grid h-14 w-14 shrink-0 place-items-center rounded-full">{icon}</div>}
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-gold sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-zinc-400">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
