# TIKSYRIA — TikTok LIVE Control Dashboard

**TIKSYRIA** is a premium, bilingual (Arabic RTL / English LTR) dashboard for managing TikTok LIVE streams: real-time events, alerts, OBS overlays, analytics, rankings, goals, challenges, social profiles, comment moderation, and a link-in-bio page.

> TIKSYRIA is an independent project and is **not affiliated with TikTok or ByteDance**. The dashboard layout takes inspiration from common streaming-tool dashboards, but its design, code, and logo are all original.

## 🌐 Repository & automatic publishing

- **GitHub:** https://github.com/mshmw810-arch/TIKSYRIA
- Every change in this folder is committed and pushed to GitHub **automatically** by the
  `TIKSYRIA auto-sync` scheduled task (runs every 2 minutes, see `scripts/auto-sync.ps1`).
- Need it now? `npm run sync`.
- Secrets stay local: `.env` (Supabase keys), `node_modules`, `dist` and `.tmp` are ignored by `.gitignore`.

---

## ✨ Features

| Section | Highlights |
|---|---|
| **Top connection bar** | Username field with validation, Connect/Disconnect buttons, a LIVE / DEMO / Disconnected indicator, animated viewer and follower counters, AR/EN switcher, connection info |
| **Accounts (الحساب)** | Real sign-in/sign-up, Google OAuth, e-mail verification, password recovery, avatar + profile, account menu, per-user settings synced to Postgres |
| **Home (الرئيسية)** | Welcome hero, six animated 3D stat cards (viewers, followers, likes, gifts, shares, stream duration), a recent-events feed, quick actions, active platform users, and a live channel explorer with filters and search |
| **Store (المتجر)** | 12 animated alert designs with categories, a preview stage, and one-click install |
| **Alerts (الأليرتات)** | Settings per event type: message template, sound effect, volume, animation, duration, colors, and minimum amount. Includes a live preview and a test button |
| **Integrations (التركيبات)** | Relay backend, overlay URL, public link URL, and presence/discovery API settings. Includes OBS / LIVE Studio / Browser Source / tools / external guides with copy buttons and a backend health test |
| **Recent events (آخر الأحداث)** | Real-time feed with per-type filters, search, pause/resume, and clear |
| **Statistics (الإحصائيات)** | Recharts charts: viewer growth, follower growth, likes, gifts, engagement breakdown, and performance. Date-range filters |
| **Rankings (التصنيف)** | Top gifters, supporters, likers, sharers, and commenters, with a podium |
| **Goals (الأهداف)** | Likes, followers, gifts, and shares goals with animated progress, a percentage ring, and an action that fires when a goal is reached |
| **Challenges (التحديات)** | Daily and weekly challenges of several types. Progress updates automatically from live events. Includes rewards and achievements |
| **Social (السوشيال ميديا)** | Instagram, YouTube, TikTok, Facebook, Telegram, and Discord profile cards with URL validation |
| **Comments (التعليقات)** | Live chat feed with search, highlighting (manual or by keyword), and hide/unhide moderation |
| **Link Hub (تجميع الروابط)** | Add, edit, delete, and reorder links. Edit the page profile, preview it on a phone mockup, and copy the public link |

---

## 🔌 Real data vs. demo data

TIKSYRIA **never pretends to be connected to TikTok**:

- **LIVE (green):** shown only when the relay backend (`/server`) is streaming real TikTok LIVE events.
- **DEMO (amber):** if no backend is configured, pressing *Connect* offers a **Demo mode**. Demo mode clearly marks every simulated event, stat, and comment with a "Demo data" badge, and shows a banner across the top bar.
- **Active users and live channels:** these use clearly labeled sample data until you set `presenceUrl` / `discoveryUrl` to your own APIs.
- **Overlay links and the public link page:** these stay empty ("Not configured") until you set a base URL. The app never shows fake links.

---

## 🚀 Getting started

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build → dist/
npm run preview
```

Optional environment variables (see `.env.example`):

```
VITE_TIKSYRIA_BACKEND_URL=wss://your-relay.example.com
VITE_TIKSYRIA_OVERLAY_URL=https://your-dashboard.vercel.app/
VITE_TIKSYRIA_PUBLIC_LINK_URL=https://your-dashboard.vercel.app/
VITE_TIKSYRIA_PRESENCE_URL=
VITE_TIKSYRIA_DISCOVERY_URL=
```

You can also change all of these at runtime on the **Integrations** page. They are saved in the browser.

---

## 🔐 Accounts & authentication

TIKSYRIA ships with a complete, real authentication system built on **Supabase Auth** — no fake logins, no dummy buttons. Every screen is bilingual (AR RTL / EN LTR) and matches the black-and-gold identity.

| Screen | Route | What it does |
|---|---|---|
| Sign in | `/login` | E-mail + password, show/hide password, *remember me*, Google OAuth, forgot-password link |
| Create account | `/signup` | Full name, e-mail, password + confirmation, live strength meter, terms acceptance |
| Confirm e-mail | `/verify-email` | 6-digit code entry (email OTP) with resend — confirmation links still work too |
| Forgot password | `/forgot-password` | Sends a secure recovery link |
| New password | `/reset-password` | Consumes the recovery token and sets a new password |
| My account | `/account` | Avatar upload, full name, e-mail status, password change, language, sync status, sign out (this device / all devices) |
| Legal | `/legal/terms`, `/legal/privacy` | Short starter policies (review them before launch) |

**How it is wired**

- `src/lib/supabase.ts` — client singleton, "remember me" storage strategy, and a guard that refuses to boot with a `service_role` key.
- `src/services/auth.ts` — sign-up/in, Google OAuth, recovery, password update, profile + avatar, mapped error codes.
- `src/context/AuthContext.tsx` — session restore, user/profile state, auth actions.
- `src/services/settingsRepo.ts` — per-user settings in Postgres (`public.user_settings`).
- `src/router.ts` + `src/App.tsx` — tiny path router; the dashboard is gated behind a session, while OBS overlays (`?overlay=…`) and the link page (`?links=…`) stay public.

**Security model**

- Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` reach the browser. The anon key is public by design; **Row Level Security** in `supabase/migrations/20260101000000_tiksyria_auth.sql` restricts every row to its owner.
- The `service_role` key is never used in the frontend — the app actively detects and rejects it.
- Sessions are refresh-token based; *remember me* stores the session in `localStorage`, otherwise in `sessionStorage` (gone when the tab closes).
- Settings are cached per account in the browser for instant paint, then synced to Postgres (newest copy wins).

**Setup in three steps** — full walkthrough in [`docs/AUTH_SETUP.md`](docs/AUTH_SETUP.md):

1. Create a project at [supabase.com](https://supabase.com) and run the SQL migration (`supabase/migrations/…`, idempotent).
2. Copy `.env.example` to `.env` and fill `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`.
3. Add the redirect URLs `…/verify-email` and `…/reset-password` (and enable the Google provider) in Supabase → Authentication.

Until those keys exist, the app shows a clearly-labelled setup screen instead of a fake login, plus an explicit **guest mode** that keeps settings in the browser only.

**Tests** (no Supabase project required):

```bash
npm run typecheck     # TypeScript
npm run test:auth     # sign-up/in, reset, settings sync, RLS scoping against a mock API
npm run mock:supabase # mock Supabase on :54321
npm run test:ui       # headless-browser flow: login → dashboard → account → sign out
```

---

## 🛰️ Relay backend (real TikTok LIVE data)

Browsers can't connect to TikTok's LIVE WebCast service directly, so `/server` contains a small Node.js relay. It uses the community library [`tiktok-live-connector`](https://github.com/zerodytrash/TikTok-Live-Connector), which is unofficial and reverse-engineered.

```bash
cd server
npm install
PORT=8080 ALLOWED_ORIGINS=https://your-dashboard.vercel.app npm start
# health check: http://localhost:8080/health
```

Then set the backend URL to `ws://localhost:8080` (or `wss://…` in production) on the Integrations page, enter a username that is **currently LIVE**, and press **Connect**.

**Protocol:** `ws(s)://relay/?username=<creator>` → JSON messages `{ type, data }`, where `type` is one of `connected | roomUser | chat | gift | like | follow | share | member | streamEnd | error`.

**Hosting:** use any host that supports long-lived WebSockets, such as Railway, Render, Fly.io, or a VPS. A `Dockerfile` is included. *Vercel serverless functions can't hold WebSockets, so deploy the relay separately.*

Optional: `EULER_API_KEY`, if your version of the connector library needs a signing key.

---

## 🎥 OBS / TikTok LIVE Studio overlays

The dashboard also serves transparent overlay widgets:

```
https://your-dashboard/?overlay=alerts&username=<creator>&backend=<wss-url>
                         overlay=goals | chat | events
                         &demo=1   (for testing with simulated data)
```

Set **Overlay hosting base URL** on the Integrations page. The ✨ button fills in the current site URL. Then copy the generated URLs into OBS as a *Browser Source* (1920×1080).

The public link page is available at `?links=<slug>`.

> Settings are stored in `localStorage`. To sync settings between the dashboard and OBS or other devices, replace `src/services/storage.ts` with calls to your own persistence API. The interface is just `load()` and `save()`.

---

## ▲ Deploy to Vercel

1. Push the repository to GitHub.
2. Import it in Vercel. The framework is detected as **Vite**, and `vercel.json` is included.
3. Add the environment variables: `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` (required for accounts, Google OAuth and e-mail links) and, optionally, the `VITE_TIKSYRIA_*` ones.
4. Deploy. Then deploy `/server` to a WebSocket-capable host and paste its URL into the Integrations page.

---

## 🧱 Project structure

```
src/
├── assets/          emblem.png (crowned "S" mark) · logo.svg (legacy)
├── components/      Reusable UI (Logo, StatCard, AlertStage, EventRow, CopyField, BrandIcons…)
│   └── ui/          Primitives (Button, Panel, Form controls, Avatar, SourceBadge, PageHeader)
├── context/         AppContext (workspace + auth-aware persistence) · AuthContext (session)
├── data/            defaults.ts (initial settings) · demo.ts (labeled demonstration data)
├── hooks/           useAnimatedNumber, useNow
├── i18n/            translations.ts (complete Arabic + English dictionaries)
├── layouts/         DashboardLayout, TopBar, Sidebar (+ mobile drawer), navItems
├── lib/             supabase.ts (client + config guard)
├── pages/           12 dashboard pages + AccountPage + auth/ + legal/ + OverlayView
├── services/        auth, settingsRepo, storage, liveConnector (Relay + Demo), platformApi, sound
├── styles/          theme.css (gold/glass/3D design tokens & animations)
├── types/           Shared TypeScript types
└── utils/           format, overlay URL builders, cn
server/              Node.js WebSocket relay for TikTok LIVE
├── supabase/          SQL migration: profiles, user_settings, RLS, avatars bucket
├── docs/              AUTH_SETUP.md (Arabic + English setup guide)
└── tests/             auth integration harness · mock Supabase · browser smoke test
```

**Stack:** React 19 · TypeScript · Vite · Tailwind CSS v4 · Lucide icons · Recharts.
