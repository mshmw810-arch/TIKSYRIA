import type { AlertConfig, AlertKind, PersistedSettings } from "@/types";

const baseAlert = (over: Partial<AlertConfig>): AlertConfig => ({
  enabled: true,
  message: "{user}",
  sound: "chime",
  volume: 70,
  animation: "bounce",
  duration: 5,
  textColor: "#ffffff",
  accentColor: "#f2c94c",
  minAmount: 1,
  ...over,
});

export const defaultAlerts: Record<AlertKind, AlertConfig> = {
  follow: baseAlert({ message: "{user} followed!", sound: "chime" }),
  gift: baseAlert({ message: "{user} sent {amount}× {gift}", sound: "coins", animation: "zoom", accentColor: "#f2c94c" }),
  like: baseAlert({ message: "{user} sent {amount} likes ❤", sound: "pop", animation: "slide", accentColor: "#ff4d6d", minAmount: 10 }),
  share: baseAlert({ message: "{user} shared the LIVE!", sound: "whoosh", animation: "fade", accentColor: "#38bdf8" }),
  special: baseAlert({ message: "{user} — special moment!", sound: "fanfare", animation: "zoom", accentColor: "#a78bfa", duration: 7 }),
};

const env = (import.meta as unknown as { env: Record<string, string | undefined> }).env;

export const defaultSettings: PersistedSettings = {
  lang: "ar",
  lastUsername: "",
  alerts: defaultAlerts,
  goals: [
    { id: "likes", target: 10000, action: "Dance challenge 💃", enabled: true },
    { id: "followers", target: 100, action: "Q&A session", enabled: true },
    { id: "gifts", target: 50, action: "Giveaway 🎁", enabled: true },
    { id: "shares", target: 30, action: "Shout-out to sharers", enabled: true },
  ],
  likeGoalDesign: "heart",
  likeGoalSource: "external",
  likeGoalExternalUrl: "https://tikoverlay.live/widgets/goals/like-goal/index.html?uid=98e48f69-2ffa-4e32-956d-22d959fccfa1",
  challenges: [
    { id: "c1", period: "daily", kind: "likes", title: "5K likes today", target: 5000, progress: 0, reward: "🏅 Bronze badge" },
    { id: "c2", period: "daily", kind: "gift", title: "Receive 20 gifts", target: 20, progress: 0, reward: "🎤 Song request" },
    { id: "c3", period: "weekly", kind: "community", title: "200 comments this week", target: 200, progress: 0, reward: "👑 Community crown" },
    { id: "c4", period: "weekly", kind: "follow", title: "Gain 500 followers", target: 500, progress: 0, reward: "🏆 Gold trophy" },
    { id: "c5", period: "daily", kind: "share", title: "25 shares", target: 25, progress: 0, reward: "⭐ Star supporter" },
  ],
  social: [
    { id: "instagram", handle: "", url: "", visible: true },
    { id: "youtube", handle: "", url: "", visible: true },
    { id: "tiktok", handle: "", url: "", visible: true },
    { id: "facebook", handle: "", url: "", visible: true },
    { id: "telegram", handle: "", url: "", visible: true },
    { id: "discord", handle: "", url: "", visible: true },
  ],
  links: [],
  linkProfile: { title: "TIKSYRIA", bio: "", slug: "" },
  integrations: {
    backendUrl: env.VITE_TIKSYRIA_BACKEND_URL ?? "",
    overlayBaseUrl: env.VITE_TIKSYRIA_OVERLAY_URL ?? "",
    publicLinkBaseUrl: env.VITE_TIKSYRIA_PUBLIC_LINK_URL ?? "",
    presenceUrl: env.VITE_TIKSYRIA_PRESENCE_URL ?? "",
    discoveryUrl: env.VITE_TIKSYRIA_DISCOVERY_URL ?? "",
  },
  favorites: [],
};
