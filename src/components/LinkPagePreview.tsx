import { ExternalLink } from "lucide-react";
import { LogoMark } from "./Logo";
import { Avatar } from "./ui/Avatar";
import { socialMeta } from "./BrandIcons";
import type { PersistedSettings } from "@/types";

export function LinkPagePreview({ settings, emptyText }: { settings: PersistedSettings; emptyText: string }) {
  const { linkProfile: p, links, social } = settings;
  const visibleSocial = social.filter((s) => s.visible && s.url);
  return (
    <div className="relative flex min-h-full flex-col items-center px-5 py-8 text-center">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-gold-400/20 to-transparent" />
      <Avatar name={p.title || "T"} size={84} ring />
      <h2 className="mt-4 text-xl font-black text-gold">{p.title || "TIKSYRIA"}</h2>
      {p.bio && <p className="mt-1.5 max-w-xs text-sm text-zinc-400">{p.bio}</p>}
      {visibleSocial.length > 0 && (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {visibleSocial.map((s) => {
            const m = socialMeta[s.id];
            return (
              <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer" className="grid h-10 w-10 place-items-center rounded-full text-white shadow-lg transition hover:-translate-y-0.5" style={{ background: m.color }} title={m.name}>
                <m.Icon size={18} />
              </a>
            );
          })}
        </div>
      )}
      <div className="mt-6 w-full max-w-sm space-y-3">
        {links.length === 0 && <p className="text-sm text-zinc-500">{emptyText}</p>}
        {links.map((l) => (
          <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="glass-gold card-3d group flex items-center gap-3 rounded-2xl px-4 py-3 text-start">
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold text-zinc-100">{l.title}</p>
              {l.description && <p className="truncate text-xs text-zinc-400">{l.description}</p>}
            </div>
            <ExternalLink size={16} className="shrink-0 text-gold-300 transition group-hover:translate-x-0.5" />
          </a>
        ))}
      </div>
      <div className="mt-auto flex items-center gap-1.5 pt-8 text-[10px] font-bold tracking-widest text-zinc-600" dir="ltr">
        <LogoMark size={16} /> TIKSYRIA
      </div>
    </div>
  );
}
