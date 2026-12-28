export type Lang = "ar" | "en";

export type PageId =
  | "home"
  | "store"
  | "alerts"
  | "integrations"
  | "events"
  | "analytics"
  | "rankings"
  | "goals"
  | "challenges"
  | "social"
  | "comments"
  | "links";

/** Where the current data comes from. LIVE only when a real backend is streaming. */
export type DataSource = "live" | "demo" | "none";

export type ConnectionStatus = "disconnected" | "connecting" | "connected" | "error";

export type EventType = "follow" | "gift" | "like" | "share" | "comment" | "stream" | "join";

export interface LiveEvent {
  id: string;
  type: EventType;
  user: string;
  nickname?: string;
  avatar?: string;
  /** Gift name, comment text, or stream message */
  text?: string;
  /** Like count, gift repeat count, diamond value, etc. */
  amount?: number;
  /** Total diamond value (gifts), when provided by the backend */
  value?: number;
  timestamp: number;
  source: DataSource;
}

export interface StreamStats {
  viewers: number;
  followers: number;
  /** Follow events received during this session */
  newFollowers: number;
  likes: number;
  gifts: number;
  shares: number;
  comments: number;
  startedAt: number | null;
}

export interface CommentItem {
  id: string;
  user: string;
  nickname?: string;
  avatar?: string;
  text: string;
  timestamp: number;
  highlighted: boolean;
  hidden: boolean;
  source: DataSource;
}

export interface AlertConfig {
  enabled: boolean;
  message: string;
  sound: string;
  volume: number;
  animation: "bounce" | "zoom" | "slide" | "fade";
  duration: number;
  textColor: string;
  accentColor: string;
  minAmount: number;
}

export type AlertKind = "follow" | "gift" | "like" | "share" | "special";

export interface GoalConfig {
  id: "likes" | "followers" | "gifts" | "shares";
  target: number;
  action: string;
  enabled: boolean;
}

/**
 * Designs of the likes-goal widget:
 * RED PHANTOM (heart / pulse / ember) + the Kurd.Live themes (kheart / star / sun).
 */
export type LikeGoalDesign = "heart" | "pulse" | "ember" | "kheart" | "star" | "sun";

export interface Challenge {
  id: string;
  period: "daily" | "weekly";
  kind: "gift" | "likes" | "community" | "follow" | "share";
  title: string;
  target: number;
  progress: number;
  reward: string;
}

export interface SocialLink {
  id: "instagram" | "youtube" | "tiktok" | "facebook" | "telegram" | "discord";
  handle: string;
  url: string;
  visible: boolean;
}

export interface LinkItem {
  id: string;
  title: string;
  url: string;
  description: string;
}

export interface IntegrationSettings {
  /** WebSocket URL of a TikTok LIVE relay backend (see /server). */
  backendUrl: string;
  /** Public base URL where overlay widgets are hosted (for OBS browser sources). */
  overlayBaseUrl: string;
  /** Public base URL where the link-in-bio page is hosted. */
  publicLinkBaseUrl: string;
  /** Optional presence backend (REST) for active platform users. */
  presenceUrl: string;
  /** Optional discovery backend (REST) for live channels. */
  discoveryUrl: string;
}

export interface LinkPageProfile {
  title: string;
  bio: string;
  slug: string;
}

export interface PersistedSettings {
  lang: Lang;
  lastUsername: string;
  alerts: Record<AlertKind, AlertConfig>;
  goals: GoalConfig[];
  /** Chosen RED PHANTOM design for the likes goal (also used by the OBS overlay). */
  likeGoalDesign: LikeGoalDesign;
  /** Preview source for the likes-goal card: external TikOverlay iframe or this app's widget. */
  likeGoalSource?: "external" | "local";
  /** URL of the external likes-goal widget shown in the iframe (includes the account uid). */
  likeGoalExternalUrl?: string;
  challenges: Challenge[];
  social: SocialLink[];
  links: LinkItem[];
  linkProfile: LinkPageProfile;
  integrations: IntegrationSettings;
  favorites: string[];
}

export interface ActiveUser {
  id: string;
  username: string;
  avatar: string;
  online: boolean;
  activity: string;
}

export interface LiveChannel {
  id: string;
  username: string;
  avatar: string;
  cover: string;
  viewers: number;
  category: string;
  description: string;
  activity: number;
  startedAt: number;
}

export interface Toast {
  id: string;
  message: string;
  kind: "success" | "error" | "info";
}
