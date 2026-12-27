import type { ActiveUser, LiveChannel } from "@/types";

/**
 * DEMONSTRATION DATA ONLY.
 * These are fictional sample profiles used to showcase the UI when no
 * real backend is configured. They are always labeled "Demo data" in the UI.
 */

const px = (id: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=800&w=600`;

export const demoNames = [
  "sham_star", "damascus.vibes", "aleppo_gamer", "layla.art", "omar_beats", "noor.daily",
  "rami.plays", "yasmin_live", "karam.music", "hala.creates", "ziad_fit", "maya.talks",
  "tarek.chef", "sara_dance", "fadi.tech", "reem.style", "basel_fx", "dana.moon",
];

export const demoGifts = [
  { name: "Rose", diamonds: 1 },
  { name: "TikTok", diamonds: 1 },
  { name: "Finger Heart", diamonds: 5 },
  { name: "Doughnut", diamonds: 30 },
  { name: "Galaxy", diamonds: 1000 },
  { name: "Lion", diamonds: 29999 },
  { name: "Perfume", diamonds: 20 },
  { name: "Hand Hearts", diamonds: 100 },
];

export const demoComments = [
  "مرحبا من دمشق 🌹", "Hello from Germany!", "ما شاء الله البث رائع", "Can you play that song again?",
  "كيف حالك اليوم؟", "🔥🔥🔥", "Love this stream ❤", "سؤال: متى البث القادم؟", "first time here 👋",
  "أحلى بث 💛", "what game is this?", "Greetings from Aleppo", "تحية لكل المتابعين", "LOL 😂",
  "please say hi to me!", "صوتك جميل", "help — how do I join?", "Respect 🙌",
];

export const demoActiveUsers: ActiveUser[] = [
  { id: "u1", username: "sham_star", avatar: "", online: true, activity: "streaming" },
  { id: "u2", username: "layla.art", avatar: "", online: true, activity: "editing_alerts" },
  { id: "u3", username: "omar_beats", avatar: "", online: true, activity: "viewing_analytics" },
  { id: "u4", username: "noor.daily", avatar: "", online: false, activity: "idle" },
  { id: "u5", username: "rami.plays", avatar: "", online: true, activity: "streaming" },
  { id: "u6", username: "hala.creates", avatar: "", online: true, activity: "building_links" },
];

export const activityLabels: Record<string, { ar: string; en: string }> = {
  streaming: { ar: "يبث الآن", en: "Streaming now" },
  editing_alerts: { ar: "يعدّل التنبيهات", en: "Editing alerts" },
  viewing_analytics: { ar: "يراجع الإحصائيات", en: "Viewing analytics" },
  idle: { ar: "غير نشط", en: "Idle" },
  building_links: { ar: "ينشئ صفحة روابط", en: "Building link page" },
};

const now = Date.now();
export const demoChannels: LiveChannel[] = [
  { id: "ch1", username: "sham_star", avatar: "", cover: px(7676391), viewers: 12450, category: "lifestyle", description: "Evening chat & music from Damascus", activity: 92, startedAt: now - 1000 * 60 * 95 },
  { id: "ch2", username: "aleppo_gamer", avatar: "", cover: px(20040023), viewers: 8320, category: "gaming", description: "Ranked grind — road to Legend", activity: 78, startedAt: now - 1000 * 60 * 40 },
  { id: "ch3", username: "yasmin_live", avatar: "", cover: px(7676400), viewers: 5610, category: "talk", description: "Q&A with the community", activity: 85, startedAt: now - 1000 * 60 * 12 },
  { id: "ch4", username: "karam.music", avatar: "", cover: px(8303428), viewers: 3980, category: "music", description: "Oud covers & requests", activity: 64, startedAt: now - 1000 * 60 * 150 },
  { id: "ch5", username: "sara_dance", avatar: "", cover: px(7676484), viewers: 15200, category: "sports", description: "Dance workout — join in!", activity: 97, startedAt: now - 1000 * 60 * 25 },
  { id: "ch6", username: "maya.talks", avatar: "", cover: px(7676407), viewers: 2140, category: "talk", description: "Late night stories", activity: 55, startedAt: now - 1000 * 60 * 5 },
  { id: "ch7", username: "dana.moon", avatar: "", cover: px(7676485), viewers: 6720, category: "art", description: "Choreography & art session", activity: 71, startedAt: now - 1000 * 60 * 60 },
  { id: "ch8", username: "reem.style", avatar: "", cover: px(7676396), viewers: 4380, category: "lifestyle", description: "Food, fashion & fun", activity: 69, startedAt: now - 1000 * 60 * 18 },
];

export const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
