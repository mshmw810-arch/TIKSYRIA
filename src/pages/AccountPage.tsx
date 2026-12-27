import { useEffect, useRef, useState } from "react";
import { AtSign, BadgeCheck, BadgeAlert, Camera, Database, Globe2, KeyRound, LayoutDashboard, Loader2, LogOut, Mail, RefreshCw, ShieldCheck, UserRound } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { Input, Field } from "@/components/ui/Form";
import { Avatar } from "@/components/ui/Avatar";
import { AuthNotice } from "@/components/auth/AuthShell";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { passwordIssues } from "@/services/auth";
import { guestMode } from "@/services/guest";
import { navigate } from "@/router";
import { cn } from "@/utils/cn";
import type { Lang } from "@/types";

export default function AccountPage() {
  const { t, lang, setLang, notify, syncState, lastSavedAt, syncNow } = useApp();
  const auth = useAuth();

  const [name, setName] = useState(auth.profile?.fullName ?? "");
  const [savingName, setSavingName] = useState(false);
  const [username, setUsername] = useState(auth.profile?.username ?? "");
  const [usernameBusy, setUsernameBusy] = useState(false);
  const [usernameNotice, setUsernameNotice] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pwdBusy, setPwdBusy] = useState(false);
  const [pwdNotice, setPwdNotice] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [verifySent, setVerifySent] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setName(auth.profile?.fullName ?? "");
  }, [auth.profile?.fullName]);

  useEffect(() => {
    setUsername(auth.profile?.username ?? "");
  }, [auth.profile?.username]);

  const displayName = auth.profile?.fullName || auth.email?.split("@")[0] || "TIKSYRIA";
  const memberSince = auth.user?.created_at
    ? new Intl.DateTimeFormat(lang === "ar" ? "ar" : "en-GB", { year: "numeric", month: "long", day: "numeric" }).format(new Date(auth.user.created_at))
    : null;

  const saveName = async () => {
    if (!name.trim()) return;
    setSavingName(true);
    const result = await auth.saveProfile({ fullName: name.trim(), locale: lang });
    setSavingName(false);
    notify(result.ok ? t.account.profile.saved : t.auth.errors[result.code], result.ok ? "success" : "error");
  };

  const pickAvatar = async (file?: File | null) => {
    if (!file) return;
    setAvatarError(null);
    setUploading(true);
    const result = await auth.uploadAvatar(file);
    setUploading(false);
    if (!result.ok) {
      setAvatarError(result.message);
      return;
    }
    notify(t.account.profile.saved, "success");
  };

  const saveUsername = async () => {
    const candidate = username.trim().replace(/^@/, "").toLowerCase();
    setUsernameNotice(null);
    if (!/^[a-z0-9_]{3,20}$/.test(candidate)) {
      setUsernameNotice({ kind: "error", text: t.account.profile.usernameHint });
      return;
    }
    setUsernameBusy(true);
    const free = await auth.usernameAvailable(candidate);
    if (!free) {
      setUsernameBusy(false);
      setUsernameNotice({ kind: "error", text: t.account.profile.usernameTaken });
      return;
    }
    const result = await auth.setUsername(candidate);
    setUsernameBusy(false);
    if (!result.ok) {
      setUsernameNotice({ kind: "error", text: t.account.profile.usernameTaken });
      return;
    }
    setUsername(result.data);
    setUsernameNotice({ kind: "success", text: t.account.profile.usernameSaved });
    notify(t.account.profile.usernameSaved, "success");
  };

  const changePassword = async () => {
    setPwdNotice(null);
    if (passwordIssues(password).length) {
      setPwdNotice({ kind: "error", text: t.auth.errors.weak_password });
      return;
    }
    if (password !== confirm) {
      setPwdNotice({ kind: "error", text: t.auth.signUp.mismatch });
      return;
    }
    setPwdBusy(true);
    const result = await auth.updatePassword(password);
    setPwdBusy(false);
    if (!result.ok) {
      setPwdNotice({ kind: "error", text: t.auth.errors[result.code] });
      return;
    }
    setPassword("");
    setConfirm("");
    setPwdNotice({ kind: "success", text: t.auth.reset.successTitle });
  };

  const resendVerification = async () => {
    if (!auth.email) return;
    const result = await auth.resendConfirmation(auth.email);
    if (result.ok) setVerifySent(true);
    else notify(t.auth.errors[result.code], "error");
  };

  const signOut = async (everywhere = false) => {
    setSigningOut(true);
    await (everywhere ? auth.signOutEverywhere() : auth.signOut());
    guestMode.set(false);
    setSigningOut(false);
    navigate("/login", { replace: true });
  };

  const syncLabel =
    syncState === "syncing" ? t.account.data.syncing : syncState === "error" ? t.auth.errors.network : syncState === "synced" ? t.account.data.synced : t.account.data.lastSync;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.account.title}
        subtitle={t.account.subtitle}
        icon={<UserRound size={22} />}
        actions={
          <>
            <Button variant="gold" icon={<LayoutDashboard size={16} />} onClick={() => navigate("/", { hash: "home" })}>
              {t.nav.home}
            </Button>
            <Button variant="danger" icon={<LogOut size={16} />} onClick={() => void signOut(false)} disabled={signingOut}>
              {t.account.signOut}
            </Button>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.1fr_.9fr]">
        {/* Profile */}
        <div id="account-profile" className="scroll-mt-24">
        <Panel gold title={t.account.profile.title} icon={<UserRound size={15} />} hover>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="flex flex-col items-center gap-2">
              <div className="relative">
                <Avatar name={displayName} src={auth.profile?.avatarUrl ?? undefined} size={92} ring />
                {uploading && (
                  <span className="absolute inset-0 grid place-items-center rounded-full bg-black/60 text-gold-300">
                    <Loader2 size={22} className="animate-spin" />
                  </span>
                )}
              </div>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => void pickAvatar(e.target.files?.[0])} />
              <Button size="sm" variant="dark" icon={<Camera size={13} />} onClick={() => fileRef.current?.click()} disabled={uploading}>
                {uploading ? t.account.profile.uploading : t.account.profile.changeAvatar}
              </Button>
            </div>

            <div className="min-w-0 flex-1 space-y-3.5">
              <Field label={t.account.profile.fullName}>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t.auth.signUp.fullNamePlaceholder} />
              </Field>
              <Field label={t.account.profile.username} hint={t.account.profile.usernameHint}>
                <div className="flex gap-2">
                  <div className="relative min-w-0 flex-1">
                    <AtSign size={14} className="pointer-events-none absolute inset-y-0 start-3 my-auto text-gold-500" />
                    <Input
                      className="ps-8"
                      dir="ltr"
                      value={username}
                      placeholder="your_handle"
                      onChange={(e) => {
                        setUsername(e.target.value.replace(/\s+/g, "").toLowerCase());
                        setUsernameNotice(null);
                      }}
                    />
                  </div>
                  <Button size="md" variant="dark" icon={usernameBusy ? <Loader2 size={14} className="animate-spin" /> : <AtSign size={14} />} onClick={() => void saveUsername()} disabled={usernameBusy || !username.trim()}>
                    {usernameBusy ? t.account.profile.checking : t.common.save}
                  </Button>
                </div>
              </Field>
              {usernameNotice && <AuthNotice kind={usernameNotice.kind}>{usernameNotice.text}</AuthNotice>}
              <Field label={t.account.profile.email} hint={memberSince ? `${t.account.memberSince} ${memberSince}` : undefined}>
                <div className="input flex h-10 w-full items-center gap-2 rounded-xl px-3 text-sm text-zinc-400" dir="ltr">
                  <Mail size={14} className="shrink-0 text-gold-500" />
                  <span className="truncate">{auth.email ?? "—"}</span>
                  {auth.emailVerified ? (
                    <span className="ms-auto inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                      <BadgeCheck size={11} /> {t.account.security.emailVerified}
                    </span>
                  ) : (
                    <span className="ms-auto inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                      <BadgeAlert size={11} /> {t.account.security.emailUnverified}
                    </span>
                  )}
                </div>
              </Field>
              {avatarError && <AuthNotice kind="error">{avatarError}</AuthNotice>}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button variant="gold" size="sm" icon={<ShieldCheck size={14} />} onClick={() => void saveName()} disabled={savingName || !name.trim()}>
                  {t.account.profile.save}
                </Button>
                <span className="text-[11px] text-zinc-500">{t.account.profile.hint}</span>
              </div>
            </div>
          </div>
        </Panel>
        </div>

        <div className="space-y-5">
          {/* Preferences */}
          <Panel title={t.account.preferences.title} icon={<Globe2 size={15} />} hover>
            <div className="space-y-3">
              <p className="text-[12px] font-bold text-zinc-400">{t.account.preferences.language}</p>
              <div className="flex gap-2">
                {(["ar", "en"] as Lang[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLang(l)}
                    className={cn("h-9 flex-1 rounded-xl text-xs font-extrabold transition", lang === l ? "btn-gold" : "btn-dark text-zinc-300")}
                  >
                    {l === "ar" ? "العربية" : "English"}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-zinc-500">{t.account.preferences.languageHint}</p>
            </div>
          </Panel>

          {/* Data / sync */}
          <Panel title={t.account.data.title} icon={<Database size={15} />} hover>
            <div className="space-y-3">
              <p className="text-[12px] leading-relaxed text-zinc-400">{auth.user ? t.account.data.hint : t.account.data.guest}</p>
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/6 bg-black/25 px-3 py-2.5">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-bold",
                    syncState === "error" ? "bg-red-500/10 text-red-300" : syncState === "synced" ? "bg-emerald-500/10 text-emerald-300" : "bg-gold-300/10 text-gold-200",
                  )}
                >
                  {syncState === "syncing" ? <Loader2 size={12} className="animate-spin" /> : <Database size={12} />}
                  {syncLabel}
                </span>
                {lastSavedAt && (
                  <span className="text-[11px] text-zinc-500" dir="ltr">
                    {new Date(lastSavedAt).toLocaleTimeString(lang === "ar" ? "ar" : "en-GB", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                )}
                <Button size="sm" variant="dark" icon={<RefreshCw size={13} />} className="ms-auto" onClick={() => void syncNow()} disabled={!auth.user || syncState === "syncing"}>
                  {t.account.data.syncNow}
                </Button>
              </div>
            </div>
          </Panel>
        </div>

        {/* Security */}
        <div id="account-security" className="scroll-mt-24 lg:col-span-2">
        <Panel title={t.account.security.title} icon={<KeyRound size={15} />} hover>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-3">
              <Field label={t.auth.reset.password}>
                <Input type="password" value={password} autoComplete="new-password" onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
              </Field>
              <Field label={t.auth.reset.confirm}>
                <Input type="password" value={confirm} autoComplete="new-password" onChange={(e) => setConfirm(e.target.value)} placeholder="••••••••" />
              </Field>
              {pwdNotice && <AuthNotice kind={pwdNotice.kind}>{pwdNotice.text}</AuthNotice>}
              <Button variant="gold" size="sm" icon={<KeyRound size={14} />} onClick={() => void changePassword()} disabled={pwdBusy || !password}>
                {t.account.security.changePassword}
              </Button>
            </div>

            <div className="space-y-3 md:border-s md:border-white/6 md:ps-5">
              <div className="flex items-center gap-2 text-[12px] text-zinc-400">
                {auth.emailVerified ? <BadgeCheck size={15} className="text-emerald-400" /> : <BadgeAlert size={15} className="text-amber-400" />}
                {auth.emailVerified ? t.account.security.emailVerified : t.account.security.emailUnverified}
              </div>
              {!auth.emailVerified && (
                <Button size="sm" variant="dark" icon={<Mail size={13} />} onClick={() => void resendVerification()} disabled={verifySent}>
                  {verifySent ? t.account.security.verifySent : t.account.security.verifyNow}
                </Button>
              )}
              <div className="gold-line my-1 opacity-40" />
              <Button size="sm" variant="dark" icon={<LogOut size={13} />} onClick={() => void signOut(true)} disabled={signingOut}>
                {t.account.security.signOutAll}
              </Button>
            </div>
          </div>
        </Panel>
        </div>
      </div>
    </div>
  );
}
