import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, MailCheck, MailWarning, RefreshCw, ShieldCheck } from "lucide-react";
import { AuthNotice, AuthShell, AuthSubmit } from "@/components/auth/AuthShell";
import { CodeInput } from "@/components/auth/CodeInput";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { pendingEmail } from "@/services/guest";
import { navigate } from "@/router";

type Phase = "code" | "confirmed" | "error";

/**
 * Landing page after sign-up: the e-mail contains a 6-digit code (Supabase
 * email OTP). The user types it here and gets a real session — no link needed.
 * A confirmation *link* still works too, in which case the session is already
 * authenticated when the page opens.
 */
export default function VerifyEmailPage() {
  const { t } = useApp();
  const auth = useAuth();
  const [phase, setPhase] = useState<Phase>("code");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  const email = auth.email ?? pendingEmail.get();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const hash = window.location.hash;
    const errorText = params.get("error_description") ?? (/error_description=([^&]+)/.exec(hash)?.[1] ?? "").replace(/\+/g, " ");
    if (errorText) {
      setPhase("error");
      return;
    }
    if (auth.status === "authenticated" && auth.emailVerified) {
      pendingEmail.clear();
      setPhase("confirmed");
    }
  }, [auth.status, auth.emailVerified]);

  const submit = async (event?: FormEvent, value?: string) => {
    event?.preventDefault();
    if (!email) return;
    const token = value ?? code;
    if (token.length !== 6) {
      setError(t.auth.verify.codeInvalid);
      return;
    }
    setError(null);
    setSubmitting(true);
    const result = await auth.verifySignupCode(email, token);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.code === "invalid_code" ? t.auth.verify.codeInvalid : t.auth.errors[result.code]);
      setCode("");
      return;
    }
    pendingEmail.clear();
    navigate("/", { replace: true });
  };

  const resend = async () => {
    if (!email) return;
    setError(null);
    setResending(true);
    const result = await auth.resendConfirmation(email);
    setResending(false);
    if (!result.ok) {
      setError(t.auth.errors[result.code]);
      return;
    }
    setResent(true);
    setCode("");
  };

  if (phase === "confirmed") {
    return (
      <AuthShell title={t.auth.verify.confirmedTitle} compactHero>
        <div className="space-y-4">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-emerald-400/25 bg-emerald-500/10 text-emerald-300">
            <MailCheck size={26} />
          </div>
          <p className="text-center text-[13px] leading-relaxed text-zinc-400">{t.auth.verify.confirmedBody}</p>
          <AuthSubmit type="button" onClick={() => navigate("/")} icon={<ArrowRight size={16} className="rtl:rotate-180" />}>
            {t.auth.verify.goToDashboard}
          </AuthSubmit>
        </div>
      </AuthShell>
    );
  }

  if (phase === "error") {
    return (
      <AuthShell title={t.auth.verify.errorTitle} compactHero>
        <div className="space-y-4">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-red-400/25 bg-red-500/10 text-red-300">
            <MailWarning size={26} />
          </div>
          <p className="text-center text-[13px] leading-relaxed text-zinc-400">{t.auth.verify.errorBody}</p>
          <AuthSubmit type="button" onClick={() => navigate("/login")} icon={<ArrowRight size={16} className="rtl:rotate-180" />}>
            {t.auth.verify.backToSignIn}
          </AuthSubmit>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t.auth.verify.codeTitle} subtitle={t.auth.verify.codeSubtitle} compactHero>
      <form onSubmit={(e) => void submit(e)} className="space-y-5">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-gold-300/25 bg-gold-300/10 text-gold-300 animate-halo">
          <ShieldCheck size={26} />
        </div>

        {email && (
          <p className="rounded-xl border border-white/8 bg-black/30 px-3 py-2 text-center text-[13px] font-bold text-zinc-200" dir="ltr">
            {email}
          </p>
        )}

        {resent && <AuthNotice kind="success">{t.auth.verify.codeResent}</AuthNotice>}
        {error && <AuthNotice kind="error">{error}</AuthNotice>}

        <div className="space-y-2">
          <CodeInput
            value={code}
            onChange={(v) => {
              setCode(v);
              if (error) setError(null);
            }}
            onComplete={(v) => void submit(undefined, v)}
            disabled={submitting}
            invalid={!!error}
            autoFocus
          />
          <p className="text-center text-[11px] text-zinc-500">{t.auth.verify.codeHint}</p>
        </div>

        <AuthSubmit loading={submitting} icon={<ShieldCheck size={16} />} disabled={code.length !== 6}>
          {submitting ? t.auth.verify.codeSubmitting : t.auth.verify.codeSubmit}
        </AuthSubmit>

        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => void resend()}
            disabled={resending || !email}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-gold-300/90 transition hover:text-gold-200 disabled:opacity-50"
          >
            <RefreshCw size={13} className={resending ? "animate-spin" : undefined} />
            {resending ? t.auth.verify.resending : t.auth.verify.resend}
          </button>
          <button type="button" onClick={() => navigate("/login")} className="text-[12px] font-semibold text-zinc-500 transition hover:text-gold-300">
            {t.auth.verify.backToSignIn}
          </button>
        </div>
      </form>
    </AuthShell>
  );
}
