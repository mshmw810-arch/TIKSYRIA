import { useMemo, useState, type FormEvent } from "react";
import { AtSign, KeyRound, LockKeyhole, UserRound, UserPlus } from "lucide-react";
import { AuthNotice, AuthShell, AuthSubmit } from "@/components/auth/AuthShell";
import { AuthCheckbox, AuthInput, AuthPassword, PasswordStrength } from "@/components/auth/fields";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { EMAIL_RE, passwordIssues, type AuthErrorCode } from "@/services/auth";
import { pendingEmail } from "@/services/guest";
import { navigate, nextPath } from "@/router";

export default function SignUpPage() {
  const { t, lang, notify } = useApp();
  const auth = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<{ fullName?: string; email?: string; password?: string; confirm?: string }>({});
  const [failure, setFailure] = useState<AuthErrorCode | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const passwordError = useMemo(() => {
    const issues = passwordIssues(password);
    if (!password || !issues.length) return null;
    return issues.map((i) => t.auth.password[i as "length" | "letter" | "digit"]).join(" · ");
  }, [password, t]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFailure(null);
    const next: typeof errors = {};
    if (fullName.trim().length < 2) next.fullName = t.common.required;
    if (!EMAIL_RE.test(email.trim())) next.email = t.auth.invalidEmail;
    if (passwordIssues(password).length) next.password = passwordError ?? t.auth.errors.weak_password;
    if (confirm !== password) next.confirm = t.auth.signUp.mismatch;
    setErrors(next);
    if (Object.keys(next).length) return;
    if (!accepted) {
      setFailure(null);
      setErrors({ ...next, confirm: t.auth.signUp.mustAccept });
      return;
    }

    setSubmitting(true);
    const result = await auth.signUp({ fullName, email, password, locale: lang });
    setSubmitting(false);

    if (!result.ok) {
      setFailure(result.code);
      return;
    }
    if (result.data.needsConfirmation) {
      pendingEmail.set(email.trim().toLowerCase());
      navigate("/verify-email");
      return;
    }
    notify(t.auth.signIn.success, "success");
    navigate(nextPath());
  };

  const google = async () => {
    setFailure(null);
    setGoogleLoading(true);
    const result = await auth.signInWithGoogle(nextPath());
    if (!result.ok) {
      setGoogleLoading(false);
      setFailure(result.code);
    }
  };

  return (
    <AuthShell
      title={t.auth.signUp.title}
      subtitle={t.auth.signUp.subtitle}
      footer={
        <span className="flex flex-wrap items-center justify-center gap-1.5">
          {t.auth.signUp.haveAccount}
          <button type="button" onClick={() => navigate("/login")} className="font-bold text-gold-300 underline-offset-4 transition hover:text-gold-200 hover:underline">
            {t.auth.signUp.signIn}
          </button>
        </span>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {failure && <AuthNotice kind="error">{t.auth.errors[failure]}</AuthNotice>}

        <AuthInput
          label={t.auth.signUp.fullName}
          icon={<UserRound size={16} />}
          autoComplete="name"
          placeholder={t.auth.signUp.fullNamePlaceholder}
          value={fullName}
          error={errors.fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            setErrors((x) => ({ ...x, fullName: undefined }));
          }}
        />

        <AuthInput
          label={t.auth.signUp.email}
          icon={<AtSign size={16} />}
          type="email"
          inputMode="email"
          dir="ltr"
          autoComplete="email"
          placeholder={t.auth.signIn.emailPlaceholder}
          value={email}
          error={errors.email}
          onChange={(e) => {
            setEmail(e.target.value);
            setErrors((x) => ({ ...x, email: undefined }));
            setFailure(null);
          }}
        />

        <div>
          <AuthPassword
            label={t.auth.signUp.password}
            icon={<KeyRound size={16} />}
            autoComplete="new-password"
            placeholder="••••••••"
            value={password}
            error={errors.password}
            onChange={(e) => {
              setPassword(e.target.value);
              setErrors((x) => ({ ...x, password: undefined }));
              setFailure(null);
            }}
          />
          {password.length > 0 ? <PasswordStrength value={password} /> : <p className="mt-1.5 text-[11px] text-zinc-500">{t.auth.signUp.passwordHint}</p>}
        </div>

        <AuthPassword
          label={t.auth.signUp.confirm}
          icon={<LockKeyhole size={16} />}
          autoComplete="new-password"
          placeholder="••••••••"
          value={confirm}
          error={errors.confirm}
          onChange={(e) => {
            setConfirm(e.target.value);
            setErrors((x) => ({ ...x, confirm: undefined }));
          }}
        />

        <div className="rounded-xl border border-white/6 bg-black/25 px-3.5 py-3">
          <AuthCheckbox checked={accepted} onChange={setAccepted} invalid={!!errors.confirm}>
            {t.auth.signUp.terms}{" "}
            <a href="/legal/terms" target="_blank" rel="noreferrer" className="font-bold text-gold-300 underline-offset-2 hover:underline">
              {t.auth.signUp.termsLink}
            </a>{" "}
            {t.auth.signUp.and}{" "}
            <a href="/legal/privacy" target="_blank" rel="noreferrer" className="font-bold text-gold-300 underline-offset-2 hover:underline">
              {t.auth.signUp.privacyLink}
            </a>
          </AuthCheckbox>
        </div>

        <AuthSubmit loading={submitting} icon={<UserPlus size={17} />}>
          {submitting ? t.auth.signUp.submitting : t.auth.signUp.submit}
        </AuthSubmit>

        <div className="auth-or my-1">{t.auth.signIn.or}</div>
        <GoogleButton onClick={google} loading={googleLoading} label={t.auth.signIn.google} />
        <p className="text-center text-[11px] text-zinc-600">{t.auth.signUp.googleNote}</p>
      </form>
    </AuthShell>
  );
}
