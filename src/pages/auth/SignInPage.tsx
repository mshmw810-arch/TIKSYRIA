import { useState, type FormEvent } from "react";
import { AtSign, KeyRound, LogIn } from "lucide-react";
import { AuthNotice, AuthShell, AuthSubmit } from "@/components/auth/AuthShell";
import { AuthCheckbox, AuthInput, AuthPassword } from "@/components/auth/fields";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { EMAIL_RE, type AuthErrorCode } from "@/services/auth";
import { navigate, nextPath } from "@/router";
import { SetupCard, useGuestEntry } from "./SetupCard";

export default function SignInPage() {
  const { t, notify } = useApp();
  const auth = useAuth();
  const goGuest = useGuestEntry();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [failure, setFailure] = useState<AuthErrorCode | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFailure(null);
    const next: { email?: string; password?: string } = {};
    if (!EMAIL_RE.test(email.trim())) next.email = t.auth.invalidEmail;
    if (!password) next.password = t.common.required;
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    const result = await auth.signIn(email, password, remember);
    setSubmitting(false);
    if (!result.ok) {
      setFailure(result.code);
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
    // On success the browser navigates to Google, so the spinner stays on.
  };

  return (
    <AuthShell
      title={auth.configured ? t.auth.signIn.title : t.auth.setup.title}
      subtitle={auth.configured ? t.auth.signIn.subtitle : t.auth.setup.subtitle}
      footer={
        auth.configured ? (
          <span className="flex flex-wrap items-center justify-center gap-1.5">
            {t.auth.signIn.noAccount}
            <button type="button" onClick={() => navigate("/signup")} className="font-bold text-gold-300 underline-offset-4 transition hover:text-gold-200 hover:underline">
              {t.auth.signIn.createAccount}
            </button>
          </span>
        ) : null
      }
    >
      {!auth.configured ? (
        <SetupCard onGuest={goGuest} />
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          {failure && <AuthNotice kind="error">{t.auth.errors[failure]}</AuthNotice>}

          <AuthInput
            label={t.auth.signIn.email}
            icon={<AtSign size={16} />}
            type="email"
            inputMode="email"
            autoComplete="email"
            dir="ltr"
            placeholder={t.auth.signIn.emailPlaceholder}
            value={email}
            error={errors.email}
            onChange={(e) => {
              setEmail(e.target.value);
              setErrors((x) => ({ ...x, email: undefined }));
              setFailure(null);
            }}
          />

          <AuthPassword
            label={t.auth.signIn.password}
            icon={<KeyRound size={16} />}
            autoComplete="current-password"
            placeholder={t.auth.signIn.passwordPlaceholder}
            value={password}
            error={errors.password}
            onChange={(e) => {
              setPassword(e.target.value);
              setErrors((x) => ({ ...x, password: undefined }));
              setFailure(null);
            }}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <AuthCheckbox checked={remember} onChange={setRemember}>
              {t.auth.signIn.remember}
            </AuthCheckbox>
            <button type="button" onClick={() => navigate("/forgot-password")} className="text-[12.5px] font-bold text-gold-300/90 underline-offset-4 transition hover:text-gold-200 hover:underline">
              {t.auth.signIn.forgot}
            </button>
          </div>

          <AuthSubmit loading={submitting} icon={<LogIn size={17} />}>
            {submitting ? t.auth.signIn.submitting : t.auth.signIn.submit}
          </AuthSubmit>

          <div className="auth-or my-1">{t.auth.signIn.or}</div>

          <GoogleButton onClick={google} loading={googleLoading} />
        </form>
      )}
    </AuthShell>
  );
}
