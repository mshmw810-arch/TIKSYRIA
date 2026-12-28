import { useEffect, type ComponentType } from "react";
import { AppProvider, useApp } from "@/context/AppContext";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { LinkPagePreview } from "@/components/LinkPagePreview";
import { LogoMark } from "@/components/Logo";
import HomePage from "@/pages/HomePage";
import StorePage from "@/pages/StorePage";
import AlertsPage from "@/pages/AlertsPage";
import IntegrationsPage from "@/pages/IntegrationsPage";
import EventsPage from "@/pages/EventsPage";
import AnalyticsPage from "@/pages/AnalyticsPage";
import RankingsPage from "@/pages/RankingsPage";
import GoalsPage from "@/pages/GoalsPage";
import ChallengesPage from "@/pages/ChallengesPage";
import SocialPage from "@/pages/SocialPage";
import CommentsPage from "@/pages/CommentsPage";
import LinksPage from "@/pages/LinksPage";
import AccountPage from "@/pages/AccountPage";
import LegalPage from "@/pages/legal/LegalPage";
import OverlayView from "@/pages/OverlayView";
import SignInPage from "@/pages/auth/SignInPage";
import SignUpPage from "@/pages/auth/SignUpPage";
import ForgotPasswordPage from "@/pages/auth/ForgotPasswordPage";
import ResetPasswordPage from "@/pages/auth/ResetPasswordPage";
import VerifyEmailPage from "@/pages/auth/VerifyEmailPage";
import { guestMode } from "@/services/guest";
import { isAuthPath, navigate, nextPath, usePathname, type AuthPath } from "@/router";
import type { PageId } from "@/types";
import type { OverlayWidget } from "@/utils/overlay";

const pages: Record<PageId, ComponentType> = {
  home: HomePage,
  store: StorePage,
  alerts: AlertsPage,
  integrations: IntegrationsPage,
  events: EventsPage,
  analytics: AnalyticsPage,
  rankings: RankingsPage,
  goals: GoalsPage,
  challenges: ChallengesPage,
  social: SocialPage,
  comments: CommentsPage,
  links: LinksPage,
};

function Dashboard() {
  const { page } = useApp();
  const Page = pages[page] ?? HomePage;
  return (
    <DashboardLayout>
      <div key={page} className="animate-slide-in">
        <Page />
      </div>
    </DashboardLayout>
  );
}

function AccountRoute() {
  return (
    <DashboardLayout>
      <div className="animate-slide-in">
        <AccountPage />
      </div>
    </DashboardLayout>
  );
}

function PublicLinks() {
  const { settings, t, dir } = useApp();
  return (
    <div dir={dir} className="app-bg min-h-screen">
      <div className="mx-auto max-w-md">
        <LinkPagePreview settings={settings} emptyText={t.common.empty} />
      </div>
    </div>
  );
}

/** Branded loading state while the session is restored. */
function Splash() {
  return (
    <div className="app-bg noise grid min-h-screen place-items-center">
      <div className="flex flex-col items-center gap-4">
        <LogoMark size={64} className="animate-float auth-emblem" />
        <div className="h-1 w-28 overflow-hidden rounded-full bg-white/8">
          <div className="h-full w-1/3 animate-[shine_1.2s_linear_infinite] rounded-full bg-gradient-to-r from-transparent via-gold-300 to-transparent" />
        </div>
      </div>
    </div>
  );
}

function Redirect({ to }: { to: string }) {
  useEffect(() => {
    navigate(to, { replace: true });
  }, [to]);
  return <Splash />;
}

function AuthRoutes({ path }: { path: AuthPath }) {
  switch (path) {
    case "/login":
      return <SignInPage />;
    case "/signup":
      return <SignUpPage />;
    case "/forgot-password":
      return <ForgotPasswordPage />;
    case "/reset-password":
      return <ResetPasswordPage />;
    case "/verify-email":
      return <VerifyEmailPage />;
    default:
      return <SignInPage />;
  }
}

function Shell() {
  const path = usePathname();
  const auth = useAuth();

  // Public surfaces: OBS overlays and the link-in-bio page never require a session.
  const params = new URLSearchParams(window.location.search);
  const overlay = params.get("overlay") as OverlayWidget | null;
  if (overlay && ["alerts", "goals", "chat", "events", "countries"].includes(overlay)) return <OverlayView widget={overlay} />;
  if (params.get("links")) return <PublicLinks />;

  if (path === "/legal/terms") return <LegalPage kind="terms" />;
  if (path === "/legal/privacy") return <LegalPage kind="privacy" />;

  if (isAuthPath(path)) {
    const alreadyIn = auth.status === "authenticated";
    if (alreadyIn && (path === "/login" || path === "/signup" || path === "/forgot-password")) return <Redirect to={nextPath()} />;
    return <AuthRoutes path={path} />;
  }

  if (auth.status === "loading") return <Splash />;

  if (path === "/account") {
    if (!auth.configured) return guestMode.enabled() ? <AccountRoute /> : <Redirect to="/login" />;
    return auth.status === "authenticated" ? <AccountRoute /> : <Redirect to={`/login?next=${encodeURIComponent("/account")}`} />;
  }

  // No Supabase project in this build: real sign-in is impossible, so the only
  // way in is the clearly-labelled local guest mode.
  if (!auth.configured) {
    return guestMode.enabled() ? <Dashboard /> : <Redirect to="/login" />;
  }

  if (auth.status !== "authenticated") {
    const target = `${path === "/" ? "/" : path}${window.location.hash}`;
    return <Redirect to={`/login?next=${encodeURIComponent(target)}`} />;
  }

  return <Dashboard />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <Shell />
      </AppProvider>
    </AuthProvider>
  );
}
