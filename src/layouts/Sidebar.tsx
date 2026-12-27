import { X } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { LogoMark } from "@/components/Logo";
import { Avatar } from "@/components/ui/Avatar";
import { navItems } from "./navItems";
import { navigate } from "@/router";
import { cn } from "@/utils/cn";
import type { PageId } from "@/types";

function NavButton({ id, Icon, active, onClick, label }: { id: PageId; Icon: (typeof navItems)[number]["icon"]; active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      key={id}
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className="nav-item group flex w-full flex-col items-center gap-1.5 rounded-xl px-1 py-2 outline-none focus-visible:ring-2 focus-visible:ring-gold-300/50"
    >
      <span className={cn("orb relative grid h-12 w-12 place-items-center rounded-full", active ? "orb-active" : "text-zinc-300")}>
        <Icon size={20} strokeWidth={2.2} />
        {active && <span className="absolute -inset-1 rounded-full ring-1 ring-gold-300/30" />}
      </span>
      <span className={cn("text-center text-[11px] font-bold leading-tight transition-colors", active ? "text-gold-300" : "text-zinc-400 group-hover:text-zinc-200")}>{label}</span>
    </button>
  );
}

export function Sidebar() {
  const { t, page, setPage } = useApp();
  const auth = useAuth();
  const accountName = auth.profile?.fullName || auth.email?.split("@")[0] || "TIKSYRIA";
  return (
    <aside className="glass sticky top-0 z-30 hidden h-screen w-[118px] shrink-0 flex-col border-y-0 lg:flex ltr:border-l-0 rtl:border-r-0" style={{ borderRadius: 0 }}>
      <button onClick={() => setPage("home")} className="flex flex-col items-center gap-1.5 px-2 pt-5 pb-4" aria-label="TIKSYRIA">
        <LogoMark size={58} className="animate-float" />
        <span className="font-display text-[13px] font-black tracking-[0.14em] text-gold-shine" dir="ltr">TIKSYRIA</span>
      </button>
      <div className="gold-line mx-4 opacity-60" />
      <nav className="no-scrollbar flex-1 space-y-0.5 overflow-y-auto px-2 py-3">
        {navItems.map(({ id, icon }) => (
          <NavButton key={id} id={id} Icon={icon} active={page === id} onClick={() => setPage(id)} label={t.nav[id]} />
        ))}
      </nav>
      <div className="border-t border-white/6 p-2">
        <button
          type="button"
          onClick={() => navigate("/account")}
          className="nav-item group flex w-full flex-col items-center gap-1.5 rounded-xl px-1 py-2"
          aria-label={t.account.title}
        >
          <Avatar name={accountName} src={auth.profile?.avatarUrl ?? undefined} size={34} ring={!!auth.user} />
          <span className="text-center text-[11px] font-bold leading-tight text-zinc-400 transition-colors group-hover:text-gold-300">{t.account.title}</span>
        </button>
      </div>
    </aside>
  );
}

export function MobileNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, page, setPage } = useApp();
  return (
    <div className={cn("fixed inset-0 z-50 lg:hidden", open ? "pointer-events-auto" : "pointer-events-none")}>
      <div className={cn("absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity", open ? "opacity-100" : "opacity-0")} onClick={onClose} />
      <div className={cn("glass-gold absolute inset-y-0 start-0 w-[300px] max-w-[85vw] overflow-y-auto p-5 transition-transform duration-300", open ? "translate-x-0" : "ltr:-translate-x-full rtl:translate-x-full")} style={{ background: "rgba(10,10,12,.96)" }}>
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LogoMark size={44} />
            <span className="font-display text-lg font-black tracking-[0.12em] text-gold-shine" dir="ltr">TIKSYRIA</span>
          </div>
          <button onClick={onClose} className="btn-dark grid h-9 w-9 place-items-center rounded-xl text-zinc-300" aria-label={t.common.close}><X size={18} /></button>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {navItems.map(({ id, icon }) => (
            <NavButton key={id} id={id} Icon={icon} active={page === id} label={t.nav[id]} onClick={() => { setPage(id); onClose(); }} />
          ))}
        </div>
      </div>
    </div>
  );
}
