import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, Settings, ShieldCheck, UserRound } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { Avatar } from "@/components/ui/Avatar";
import { guestMode } from "@/services/guest";
import { navigate } from "@/router";
import { cn } from "@/utils/cn";

/**
 * Account menu in the top bar: avatar, name, e-mail and the account actions.
 * Signed-out visitors get a single "Sign in" button instead.
 */
export function AccountMenu({ compact = false }: { compact?: boolean }) {
  const { t, notify } = useApp();
  const auth = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!auth.user) {
    return (
      <button
        type="button"
        onClick={() => navigate("/login")}
        className="btn-gold inline-flex h-10 items-center gap-2 rounded-xl px-3.5 text-xs font-extrabold"
      >
        <UserRound size={15} />
        <span className="hidden sm:inline">{t.auth.signIn.submit}</span>
      </button>
    );
  }

  const name = auth.profile?.fullName || auth.email?.split("@")[0] || "TIKSYRIA";
  const email = auth.email ?? "";
  const handle = auth.profile?.username;

  const go = (hash?: string) => {
    setOpen(false);
    navigate("/account");
    if (hash) window.setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
  };

  const signOut = async () => {
    setBusy(true);
    await auth.signOut();
    guestMode.set(false);
    setBusy(false);
    setOpen(false);
    notify(t.account.signOut, "info");
    navigate("/login", { replace: true });
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn(
          "group flex h-10 items-center gap-2 rounded-xl border border-white/8 bg-black/35 px-2 transition hover:border-gold-300/35 hover:bg-black/50",
          open && "border-gold-300/40 bg-black/60",
        )}
      >
        <Avatar name={name} src={auth.profile?.avatarUrl ?? undefined} size={26} online={auth.emailVerified} />
        {!compact && (
          <span className="hidden max-w-[130px] flex-col items-start leading-tight sm:flex">
            <span className="truncate text-[12px] font-bold text-zinc-200">{name}</span>
            <span className="truncate text-[10px] text-zinc-500" dir="ltr">
              {handle ? `@${handle}` : email}
            </span>
          </span>
        )}
        <ChevronDown size={14} className={cn("text-gold-400 transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div
          role="menu"
          className="glass-gold absolute end-0 top-12 z-50 w-[266px] overflow-hidden rounded-2xl p-1.5 shadow-2xl animate-rise"
        >
          <div className="flex items-center gap-3 rounded-xl bg-black/30 px-3 py-3">
            <Avatar name={name} src={auth.profile?.avatarUrl ?? undefined} size={40} ring />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-extrabold text-zinc-100">{name}</p>
              {handle && (
                <p className="truncate text-[11px] font-semibold text-gold-300/90" dir="ltr">
                  @{handle}
                </p>
              )}
              <p className="truncate text-[10px] text-zinc-500" dir="ltr">
                {email}
              </p>
            </div>
          </div>

          <div className="my-1.5 flex items-center gap-1.5 px-3 text-[10px] font-bold text-emerald-300/90">
            <ShieldCheck size={11} />
            {auth.emailVerified ? t.account.security.emailVerified : t.account.security.emailUnverified}
          </div>

          <div className="gold-line mx-2 mb-1.5 opacity-50" />

          <MenuItem icon={<UserRound size={15} />} onClick={() => go("account-profile")} label={t.account.menu.profile} />
          <MenuItem icon={<Settings size={15} />} onClick={() => go("account-security")} label={t.account.menu.settings} />
          <div className="gold-line mx-2 my-1.5 opacity-40" />
          <MenuItem icon={<LogOut size={15} />} onClick={() => void signOut()} label={t.account.menu.signOut} danger disabled={busy} />
        </div>
      )}
    </div>
  );
}

function MenuItem({ icon, label, onClick, danger, disabled }: { icon: React.ReactNode; label: string; onClick: () => void; danger?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[12.5px] font-semibold transition disabled:opacity-50",
        danger ? "text-red-300 hover:bg-red-500/10" : "text-zinc-300 hover:bg-white/5 hover:text-gold-200",
      )}
    >
      {icon}
      {label}
    </button>
  );
}
