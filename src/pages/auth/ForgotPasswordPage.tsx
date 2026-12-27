import { useState, type FormEvent } from "react";
import { ArrowLeft, AtSign, MailCheck, Send } from "lucide-react";
import { AuthNotice, AuthShell, AuthSubmit } from "@/components/auth/AuthShell";
import { AuthInput } from "@/components/auth/fields";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { EMAIL_RE, type AuthErrorCode } from "@/services/auth";
import { navigate } from "@/router";

export default function ForgotPasswordPage() {
  const { t } = useApp();
  const auth = useAuth();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [failure, setFailure] = useState<AuthErrorCode | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFailure(null);
    if (!EMAIL_RE.test(email.trim())) {
      setError(t.auth.invalidEmail);
      return;
    }
    setError(null);
    setSubmitting(true);
    const result = await auth.sendReset(email);
    setSubmitting(false);
    if (!result.ok) {
      setFailure(result.code);
      return;
    }
    setSentTo(email.trim().toLowerCase());
  };

  const back = (
    <button type="button" onClick={() => navigate("/login")} className="mx-auto flex items-center gap-1.5 text-[12.5px] font-bold text-zinc-500 transition hover:text-gold-300">
      <ArrowLeft size={13} className="rtl:rotate-180" /> {t.auth.forgot.backToSignIn}
    </button>
  );

  if (sentTo) {
    return (
      <AuthShell title={t.auth.forgot.sentTitle} compactHero footer={back}>
        <div className="space-y-4">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-emerald-400/25 bg-emerald-500/10 text-emerald-300">
            <MailCheck size={26} />
          </div>
          <p className="text-center text-[13px] leading-relaxed text-zinc-300">{t.auth.forgot.sentBody.replace("{email}", sentTo)}</p>
          <AuthNotice kind="info">{t.auth.verify.checkSpam}</AuthNotice>
          <AuthSubmit type="button" loading={false} onClick={() => navigate("/login")} icon={<ArrowLeft size={16} className="rtl:rotate-180" />}>
            {t.auth.forgot.backToSignIn}
          </AuthSubmit>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t.auth.forgot.title} subtitle={t.auth.forgot.subtitle} footer={back}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {failure && <AuthNotice kind="error">{t.auth.errors[failure]}</AuthNotice>}
        <AuthInput
          label={t.auth.signIn.email}
          icon={<AtSign size={16} />}
          type="email"
          inputMode="email"
          dir="ltr"
          autoComplete="email"
          placeholder={t.auth.signIn.emailPlaceholder}
          value={email}
          error={error}
          onChange={(e) => {
            setEmail(e.target.value);
            setError(null);
            setFailure(null);
          }}
        />
        <AuthSubmit loading={submitting} icon={<Send size={16} />}>
          {submitting ? t.auth.forgot.submitting : t.auth.forgot.submit}
        </AuthSubmit>
      </form>
    </AuthShell>
  );
}
