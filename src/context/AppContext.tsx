import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { translations, type Dict } from "@/i18n/translations";
import { storage } from "@/services/storage";
import { mergeSettings, settingsRepo } from "@/services/settingsRepo";
import { DemoConnector, RelayConnector, uid, type ConnectorHandlers, type LiveConnector } from "@/services/liveConnector";
import { demoGifts } from "@/data/demo";
import { useAuth } from "@/context/AuthContext";
import { navigate } from "@/router";
import type {
  AlertKind, CommentItem, ConnectionStatus, DataSource, Lang, LiveEvent, PageId, PersistedSettings, StreamStats, Toast,
} from "@/types";

export interface Supporter {
  user: string;
  avatar?: string;
  diamonds: number;
  gifts: number;
  likes: number;
  shares: number;
  comments: number;
  source: DataSource;
}

export interface TimelinePoint {
  t: number;
  viewers: number;
  likes: number;
  gifts: number;
  followers: number;
  comments: number;
  shares: number;
}

export interface FiredAlert {
  key: string;
  kind: AlertKind;
  user: string;
  amount: number;
  gift: string;
}

export type SyncState = "idle" | "syncing" | "synced" | "error";

interface AppState {
  lang: Lang;
  t: Dict;
  dir: "rtl" | "ltr";
  setLang: (l: Lang) => void;
  page: PageId;
  setPage: (p: PageId) => void;
  settings: PersistedSettings;
  updateSettings: (fn: (s: PersistedSettings) => PersistedSettings) => void;
  status: ConnectionStatus;
  source: DataSource;
  username: string;
  stats: StreamStats;
  events: LiveEvent[];
  comments: CommentItem[];
  supporters: Record<string, Supporter>;
  timeline: TimelinePoint[];
  connect: (username: string) => boolean;
  startDemo: (username: string) => void;
  disconnect: () => void;
  clearEvents: () => void;
  resetSession: () => void;
  updateComment: (id: string, patch: Partial<CommentItem>) => void;
  toasts: Toast[];
  notify: (message: string, kind?: Toast["kind"]) => void;
  lastAlert: FiredAlert | null;
  fireAlert: (a: Omit<FiredAlert, "key">) => void;
  eventsPaused: boolean;
  setEventsPaused: (v: boolean) => void;
  /** Where settings are persisted: browser cache for guests, Supabase for accounts. */
  syncState: SyncState;
  lastSavedAt: string | null;
  syncNow: () => Promise<void>;
  /** True once the initial (remote) settings for the current account are loaded. */
  settingsReady: boolean;
}

const Ctx = createContext<AppState | null>(null);

const emptyStats: StreamStats = { viewers: 0, followers: 0, newFollowers: 0, likes: 0, gifts: 0, shares: 0, comments: 0, startedAt: null };
const giftValue = (name?: string) => demoGifts.find((g) => g.name === name)?.diamonds ?? 1;

export function AppProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [settings, setSettings] = useState<PersistedSettings>(() => storage.load(userId));
  const [settingsReady, setSettingsReady] = useState(false);
  const [syncState, setSyncState] = useState<SyncState>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [page, setPageState] = useState<PageId>(() => {
    const h = window.location.hash.replace("#/", "") as PageId;
    return h && translations.en.nav[h as keyof Dict["nav"]] ? h : "home";
  });
  const [status, setStatus] = useState<ConnectionStatus>("disconnected");
  const [source, setSource] = useState<DataSource>("none");
  const [username, setUsername] = useState("");
  const [stats, setStats] = useState<StreamStats>(emptyStats);
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [supporters, setSupporters] = useState<Record<string, Supporter>>({});
  const [timeline, setTimeline] = useState<TimelinePoint[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [lastAlert, setLastAlert] = useState<FiredAlert | null>(null);
  const [eventsPaused, setEventsPaused] = useState(false);
  const connectorRef = useRef<LiveConnector | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const statsRef = useRef(stats);
  statsRef.current = stats;

  const lang = settings.lang;
  const t = translations[lang];
  const dir = lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  // Hydrate the workspace for the current account: local cache first (instant),
  // then the copy stored in Supabase (source of truth for signed-in users).
  useEffect(() => {
    let cancelled = false;
    setSettingsReady(false);
    setSettings(storage.load(userId));
    setLastSavedAt(storage.updatedAt(userId));

    const hydrate = async () => {
      if (!userId) {
        if (!cancelled) {
          setSyncState("idle");
          setSettingsReady(true);
        }
        return;
      }
      setSyncState("syncing");
      try {
        const remote = await settingsRepo.pull(userId);
        if (cancelled) return;
        if (remote) {
          const localAt = storage.updatedAt(userId);
          const remoteTime = new Date(remote.updatedAt).getTime();
          const localTime = localAt ? new Date(localAt).getTime() : 0;
          if (remoteTime >= localTime) {
            setSettings(remote.settings);
            storage.save(remote.settings, userId);
          } else {
            await settingsRepo.push(userId, storage.load(userId));
          }
          setLastSavedAt(new Date(Math.max(remoteTime, localTime)).toISOString());
        } else {
          // First sign-in on this account: keep whatever workspace already existed here.
          let base = storage.load(userId);
          try {
            const guestRaw = localStorage.getItem(storage.key(null));
            if (guestRaw) base = mergeSettings(JSON.parse(guestRaw));
          } catch {
            /* ignore malformed guest cache */
          }
          setSettings(base);
          await settingsRepo.push(userId, base);
          setLastSavedAt(new Date().toISOString());
        }
        if (!cancelled) setSyncState("synced");
      } catch {
        if (!cancelled) setSyncState("error");
      } finally {
        if (!cancelled) setSettingsReady(true);
      }
    };
    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  // Debounced persistence: browser cache always, Supabase when signed in.
  useEffect(() => {
    if (!settingsReady) return;
    const id = window.setTimeout(() => {
      storage.save(settings, userId);
      setLastSavedAt(new Date().toISOString());
      if (!userId) return;
      setSyncState("syncing");
      settingsRepo
        .push(userId, settings)
        .then(() => setSyncState("synced"))
        .catch(() => setSyncState("error"));
    }, 700);
    return () => window.clearTimeout(id);
  }, [settings, userId, settingsReady]);

  const syncNow = useCallback(async () => {
    if (!userId) return;
    setSyncState("syncing");
    try {
      await settingsRepo.push(userId, settingsRef.current);
      storage.save(settingsRef.current, userId);
      setLastSavedAt(new Date().toISOString());
      setSyncState("synced");
    } catch {
      setSyncState("error");
    }
  }, [userId]);

  // Hash routing
  const setPage = useCallback((p: PageId) => {
    setPageState(p);
    // The dashboard lives at "/", so leaving /account (or any other route)
    // must also reset the pathname — otherwise the shell keeps rendering that
    // route and the sidebar looks frozen.
    if (window.location.pathname === "/") window.location.hash = `#/${p}`;
    else navigate("/", { hash: p });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);
  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash.replace("#/", "");
      if (h && h in translations.en.nav) setPageState(h as PageId);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const updateSettings = useCallback((fn: (s: PersistedSettings) => PersistedSettings) => setSettings(fn), []);
  const setLang = useCallback((l: Lang) => setSettings((s) => ({ ...s, lang: l })), []);

  const notify = useCallback((message: string, kind: Toast["kind"] = "info") => {
    const id = uid();
    setToasts((ts) => [...ts.slice(-3), { id, message, kind }]);
    window.setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 3200);
  }, []);

  const fireAlert = useCallback((a: Omit<FiredAlert, "key">) => setLastAlert({ ...a, key: uid() }), []);

  const handleEvent = useCallback((e: LiveEvent) => {
    setEvents((list) => [e, ...list].slice(0, 400));
    const amount = e.amount ?? 1;

    setStats((s) => {
      switch (e.type) {
        case "follow": return { ...s, followers: s.followers + 1, newFollowers: s.newFollowers + 1 };
        case "gift": return { ...s, gifts: s.gifts + amount };
        case "like": return { ...s, likes: s.likes + amount };
        case "share": return { ...s, shares: s.shares + 1 };
        case "comment": return { ...s, comments: s.comments + 1 };
        default: return s;
      }
    });

    if (e.type === "comment") {
      const keywords = (localStorage.getItem("tiksyria:keywords") ?? "").split(",").map((k) => k.trim().toLowerCase()).filter(Boolean);
      const text = e.text ?? "";
      const highlighted = keywords.some((k) => text.toLowerCase().includes(k));
      setComments((c) => [{ id: e.id, user: e.user, nickname: e.nickname, avatar: e.avatar, text, timestamp: e.timestamp, highlighted, hidden: false, source: e.source }, ...c].slice(0, 400));
    }

    if (["gift", "like", "share", "comment", "follow"].includes(e.type)) {
      setSupporters((m) => {
        const cur = m[e.user] ?? { user: e.user, avatar: e.avatar, diamonds: 0, gifts: 0, likes: 0, shares: 0, comments: 0, source: e.source };
        const next = { ...cur };
        if (e.type === "gift") { next.gifts += amount; next.diamonds += e.value ?? amount * giftValue(e.text); }
        if (e.type === "like") next.likes += amount;
        if (e.type === "share") next.shares += 1;
        if (e.type === "comment") next.comments += 1;
        return { ...m, [e.user]: next };
      });
    }

    // Challenge auto-progress
    const kindMap: Partial<Record<LiveEvent["type"], { kind: string; inc: number }>> = {
      like: { kind: "likes", inc: amount },
      gift: { kind: "gift", inc: amount },
      comment: { kind: "community", inc: 1 },
      follow: { kind: "follow", inc: 1 },
      share: { kind: "share", inc: 1 },
    };
    const cm = kindMap[e.type];
    if (cm) {
      setSettings((s) => ({
        ...s,
        challenges: s.challenges.map((c) => (c.kind === cm.kind && c.progress < c.target ? { ...c, progress: Math.min(c.target, c.progress + cm.inc) } : c)),
      }));
    }

    // Alerts
    const alertKind: AlertKind | null = e.type === "follow" ? "follow" : e.type === "gift" ? "gift" : e.type === "like" ? "like" : e.type === "share" ? "share" : null;
    if (alertKind) {
      const cfg = settingsRef.current.alerts[alertKind];
      if (cfg.enabled && amount >= cfg.minAmount) {
        setLastAlert({ key: e.id, kind: alertKind, user: e.nickname || e.user, amount, gift: e.text ?? "" });
      }
    }
  }, []);

  const handlers = useMemo<ConnectorHandlers>(() => ({
    onOpen: ({ username: u, source: src }) => {
      setStatus("connected");
      setSource(src);
      setUsername(u);
      notify(src === "demo" ? translations[settingsRef.current.lang].toasts.demoStarted : `${translations[settingsRef.current.lang].toasts.connected} @${u}`, src === "demo" ? "info" : "success");
    },
    onClose: (reason) => {
      setStatus((st) => (st === "error" ? st : "disconnected"));
      setSource("none");
      if (reason) notify(translations[settingsRef.current.lang].toasts.disconnected, "info");
    },
    onError: (msg) => {
      setStatus("error");
      setSource("none");
      notify(`${translations[settingsRef.current.lang].toasts.connectionFailed}: ${msg}`, "error");
    },
    onEvent: handleEvent,
    onStats: (p) => setStats((s) => {
      const clean = Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined)) as Partial<StreamStats>;
      return { ...s, ...clean };
    }),
  }), [handleEvent, notify]);

  const resetSession = useCallback(() => {
    setStats(emptyStats);
    setEvents([]);
    setComments([]);
    setSupporters({});
    setTimeline([]);
  }, []);

  const disconnect = useCallback(() => {
    connectorRef.current?.disconnect();
    connectorRef.current = null;
    setStatus("disconnected");
    setSource("none");
    setStats((s) => ({ ...s, viewers: 0, startedAt: null }));
    notify(translations[settingsRef.current.lang].toasts.disconnected, "info");
  }, [notify]);

  const begin = useCallback((c: LiveConnector, u: string) => {
    connectorRef.current?.disconnect();
    resetSession();
    connectorRef.current = c;
    setStatus("connecting");
    setUsername(u);
    setSettings((s) => ({ ...s, lastUsername: u }));
    c.connect(u);
  }, [resetSession]);

  /** Returns false when no real backend is configured. */
  const connect = useCallback((raw: string) => {
    const u = raw.trim().replace(/^@/, "");
    const url = settingsRef.current.integrations.backendUrl.trim();
    if (!url) return false;
    begin(new RelayConnector(url, handlers), u);
    return true;
  }, [begin, handlers]);

  const startDemo = useCallback((raw: string) => {
    const u = raw.trim().replace(/^@/, "") || "demo_creator";
    begin(new DemoConnector(handlers), u);
  }, [begin, handlers]);

  // Timeline sampling for analytics
  useEffect(() => {
    if (status !== "connected") return;
    const id = window.setInterval(() => {
      const s = statsRef.current;
      setTimeline((tl) => [...tl, { t: Date.now(), viewers: s.viewers, likes: s.likes, gifts: s.gifts, followers: s.followers, comments: s.comments, shares: s.shares }].slice(-240));
    }, 5000);
    return () => window.clearInterval(id);
  }, [status]);

  useEffect(() => () => connectorRef.current?.disconnect(), []);

  const clearEvents = useCallback(() => setEvents([]), []);
  const updateComment = useCallback((id: string, patch: Partial<CommentItem>) => {
    setComments((cs) => cs.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }, []);

  const value: AppState = {
    lang, t, dir, setLang, page, setPage, settings, updateSettings,
    status, source, username, stats, events, comments, supporters, timeline,
    connect, startDemo, disconnect, clearEvents, resetSession, updateComment,
    toasts, notify, lastAlert, fireAlert, eventsPaused, setEventsPaused,
    syncState, lastSavedAt, syncNow, settingsReady,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used inside AppProvider");
  return v;
}
