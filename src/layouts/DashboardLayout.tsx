import { useState, type ReactNode } from "react";
import { Sidebar, MobileNav } from "./Sidebar";
import { TopBar } from "./TopBar";
import { Toasts } from "@/components/Toasts";
import { useApp } from "@/context/AppContext";

export function DashboardLayout({ children }: { children: ReactNode }) {
  const [menu, setMenu] = useState(false);
  const { dir, t } = useApp();
  return (
    <div dir={dir} className="app-bg noise relative flex min-h-screen">
      <Sidebar />
      <MobileNav open={menu} onClose={() => setMenu(false)} />
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <TopBar onMenu={() => setMenu(true)} />
        <main className="mx-auto w-full max-w-[1600px] flex-1 px-3 py-6 sm:px-6 lg:px-8">{children}</main>
        <footer className="px-6 pb-6 pt-2 text-center text-[11px] text-zinc-600">
          © {new Date().getFullYear()} <span className="font-display font-bold tracking-widest text-gold-600" dir="ltr">TIKSYRIA</span> · {t.brand.tagline} · Not affiliated with TikTok / ByteDance.
        </footer>
      </div>
      <Toasts />
    </div>
  );
}
