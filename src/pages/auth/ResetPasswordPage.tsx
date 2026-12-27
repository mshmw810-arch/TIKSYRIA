import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, KeyRound, LinkIcon, ShieldCheck } from "lucide-react";
import { AuthNotice, AuthShell, AuthSubmit } from "@/components/auth/AuthShell";
import { AuthPassword, PasswordStrength } from "@/components/auth/fields";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { passwordIssues, type AuthErrorCode } from "@/services/auth";
import { navigate } from "@/router";

type Phase = "checking" | "ready" | "invalid" | "done";

/**
 * Landing page for the Supabase recovery link.
 * The client parses `#access_token=…&type=recovery` into a session, so we wait
 * for that session before letting the user set a new password.
 */
export default function ResetPasswordPage() {
  const { t } = useApp();
  const auth = useAuth();
  const [phase, setPhase] = useState<Phase>("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [failure, setFailure] = useState<AuthErrorCode | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let alive = true;
    let tries = 0;

    const poll = async () => {
      if (!alive) return;
      const session = await auth.getSession();
      if (!alive) return;
      if (session) {
        setPhase("ready");
        return;
      }
      tries += 1;
      if (tries > 20) {
        setPhase("invalid");
        return;
      }
      window.setTimeout(poll, 250);
    };
    void poll();
    return () => {
      alive = false;
    };
  }, [auth]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFailure(null);
    const issues = passwordIssues(password);
    if (issues.length) {
      setError(t.auth.errors.weak_password);
      return;
    }
    if (confirm !== password) {
      setError(t.auth.signUp.mismatch);
      return;
    }
    setError(null);
    setSubmitting(true);
    const result = await auth.updatePassword(password);
    setSubmitting(false);
    if (!result.ok) {
      setFailure(result.code);
      return;
    }
    setPhase("done");
  };

  if (phase === "checking") {
    return (
      <AuthShell title={t.auth.reset.title} compactHero>
        <p className="py-6 text-center text-sm text-zinc-400">{t.auth.verify.verifying}</p>
      </AuthShell>
    );
  }

  if (phase === "invalid") {
    return (
      <AuthShell title={t.auth.reset.invalidTitle} compactHero>
        <div className="space-y-4">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-red-400/25 bg-red-500/10 text-red-300">
            <LinkIcon size={26} />
          </div>
          <p className="text-center text-[13px] leading-relaxed text-zinc-400">{t.auth.reset.invalidBody}</p>
          <AuthSubmit type="button" onClick={() => navigate("/forgot-password")} icon={<KeyRound size={16} />}>
            {t.auth.reset.requestNew}
          </AuthSubmit>
          <button type="button" onClick={() => navigate("/login")} className="mx-auto block text-[12px] font-bold text-zinc-500 transition hover:text-gold-300">
            {t.auth.reset.backToSignIn}
          </button>
        </div>
      </AuthShell>
    );
  }

  if (phase === "done") {
    return (
      <AuthShell title={t.auth.reset.successTitle} compactHero>
        <div className="space-y-4">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-emerald-400/25 bg-emerald-500/10 text-emerald-300">
            <ShieldCheck size={26} />
          </div>
          <p className="text-center text-[13px] leading-relaxed text-zinc-400">{t.auth.reset.successBody}</p>
          <AuthSubmit type="button" onClick={() => navigate("/")} icon={<ArrowRight size={16} className="rtl:rotate-180" />}>
            {t.auth.verify.goToDashboard}
          </AuthSubmit>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t.auth.reset.title} subtitle={t.auth.reset.subtitle} compactHero>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {failure && <AuthNotice kind="error">{t.auth.errors[failure]}</AuthNotice>}
        <AuthPassword
          label={t.auth.reset.password}
          icon={<KeyRound size={16} />}
          autoComplete="new-password"
          placeholder="••••••••"
          value={password}
          error={error}
          onChange={(e) => {
            setPassword(e.target.value);
            setError(null);
            setFailure(null);
          }}
        />
        {password.length > 0 && <PasswordStrength value={password} />}
        <AuthPassword
          label={t.auth.reset.confirm}
          icon={<KeyRound size={16} />}
          autoComplete="new-password"
          placeholder="••••••••"
          value={confirm}
          onChange={(e) => {
            setConfirm(e.target.value);
            setError(null);
          }}
        />
        <AuthSubmit loading={submitting} icon={<ShieldCheck size={16} />}>
          {submitting ? t.auth.reset.updating : t.auth.reset.submit}
        </AuthSubmit>
      </form>
    </AuthShell>
  );
}
