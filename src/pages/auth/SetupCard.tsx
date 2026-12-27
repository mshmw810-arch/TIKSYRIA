import { ArrowLeft, BookOpen, CheckCircle2, KeyRound, Terminal } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { AuthNotice } from "@/components/auth/AuthShell";
import { guestMode } from "@/services/guest";
import { navigate } from "@/router";

/**
 * Shown instead of the login form when the build has no Supabase project.
 * It never fakes a login: it explains exactly what is missing and offers an
 * explicitly-labelled local guest mode so the dashboard stays usable.
 */
export function SetupCard({ onGuest }: { onGuest: () => void }) {
  const { t } = useApp();
  const { configError } = useAuth();

  const problem =
    configError === "service_role_key" ? t.auth.setup.errorServiceRole : configError === "bad_url" ? t.auth.setup.errorBadUrl : t.auth.setup.errorMissing;

  const steps = [t.auth.setup.step1, t.auth.setup.step2, t.auth.setup.step3, t.auth.setup.step4];

  return (
    <div className="space-y-4">
      <AuthNotice kind="info">{problem}</AuthNotice>

      <ol className="space-y-2.5">
        {steps.map((step, i) => (
          <li key={i} className="flex items-start gap-3 rounded-xl border border-white/6 bg-black/25 px-3.5 py-2.5">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gradient-to-b from-gold-200 to-gold-600 text-[11px] font-black text-ink-950">{i + 1}</span>
            <span className="pt-0.5 text-[12.5px] leading-relaxed text-zinc-300">{step}</span>
          </li>
        ))}
      </ol>

      <div className="relative overflow-hidden rounded-xl border border-white/8 bg-black/50">
        <div className="flex items-center gap-1.5 border-b border-white/6 px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
          <Terminal size={12} /> .env
        </div>
        <pre dir="ltr" className="overflow-x-auto p-3 text-[11.5px] leading-relaxed text-zinc-300">
          <code>
            {`VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon public key>`}
          </code>
        </pre>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <a href="/docs/AUTH_SETUP.md" target="_blank" rel="noreferrer" className="block">
          <Button variant="gold" size="md" icon={<BookOpen size={15} />} className="w-full justify-center">
            {t.auth.setup.docs}
          </Button>
        </a>
        <Button variant="dark" size="md" icon={<KeyRound size={15} />} onClick={onGuest} className="w-full justify-center">
          {t.auth.setup.guest}
        </Button>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-500/5 px-3.5 py-2.5 text-[11.5px] leading-relaxed text-amber-200/80">
        <CheckCircle2 size={14} className="mt-0.5 shrink-0" />
        <span>{t.auth.setup.guestHint}</span>
      </div>

      <button
        type="button"
        onClick={() => navigate("/")}
        className="mx-auto flex items-center gap-1.5 text-[12px] font-semibold text-zinc-500 transition hover:text-gold-300"
      >
        <ArrowLeft size={13} className="rtl:rotate-180" /> {t.nav.home}
      </button>
    </div>
  );
}

/** Used by the sign-in screen when the guest flag was already chosen. */
export function useGuestEntry() {
  return () => {
    guestMode.set(true);
    navigate("/");
  };
}
