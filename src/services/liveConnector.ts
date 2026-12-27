import { demoComments, demoGifts, demoNames, pick } from "@/data/demo";
import type { DataSource, EventType, LiveEvent, StreamStats } from "@/types";

export interface ConnectorHandlers {
  onOpen: (info: { username: string; source: DataSource }) => void;
  onClose: (reason?: string) => void;
  onError: (message: string) => void;
  onEvent: (event: LiveEvent) => void;
  onStats: (stats: Partial<StreamStats>) => void;
}

export interface LiveConnector {
  readonly source: DataSource;
  connect(username: string): void;
  disconnect(): void;
}

let seq = 0;
export const uid = () => `${Date.now().toString(36)}-${(seq++).toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

/* ------------------------------------------------------------------ */
/* Real connector: talks to the TIKSYRIA relay server (see /server).   */
/* The relay uses a TikTok LIVE connector library server-side and      */
/* forwards normalized JSON messages: { type, data }.                  */
/* ------------------------------------------------------------------ */

interface RelayMessage {
  type: string;
  data?: Record<string, unknown>;
}

const str = (v: unknown) => (typeof v === "string" ? v : v == null ? undefined : String(v));
const num = (v: unknown) => (typeof v === "number" ? v : Number(v) || 0);

export class RelayConnector implements LiveConnector {
  readonly source: DataSource = "live";
  private ws: WebSocket | null = null;
  private closedByUser = false;

  constructor(private url: string, private h: ConnectorHandlers) {}

  connect(username: string) {
    this.closedByUser = false;
    let target: URL;
    try {
      target = new URL(this.url);
    } catch {
      this.h.onError("Invalid backend URL");
      return;
    }
    if (target.protocol === "http:") target.protocol = "ws:";
    if (target.protocol === "https:") target.protocol = "wss:";
    target.searchParams.set("username", username);

    try {
      this.ws = new WebSocket(target.toString());
    } catch (e) {
      this.h.onError((e as Error).message);
      return;
    }

    const timeout = window.setTimeout(() => {
      if (this.ws && this.ws.readyState !== WebSocket.OPEN) {
        this.h.onError("Connection timed out");
        this.ws.close();
      }
    }, 15000);

    this.ws.onmessage = (msg) => {
      let parsed: RelayMessage;
      try {
        parsed = JSON.parse(String(msg.data));
      } catch {
        return;
      }
      this.handle(parsed, username, timeout);
    };
    this.ws.onerror = () => this.h.onError("WebSocket error");
    this.ws.onclose = () => {
      window.clearTimeout(timeout);
      this.h.onClose(this.closedByUser ? undefined : "closed");
    };
  }

  private handle(m: RelayMessage, username: string, timeout: number) {
    const d = m.data ?? {};
    const base = {
      id: uid(),
      user: str(d.user) ?? str(d.uniqueId) ?? "unknown",
      nickname: str(d.nickname),
      avatar: str(d.avatar) ?? str(d.profilePictureUrl),
      timestamp: Date.now(),
      source: "live" as DataSource,
    };
    const emit = (type: EventType, extra: Partial<LiveEvent> = {}) => this.h.onEvent({ ...base, type, ...extra });

    switch (m.type) {
      case "connected":
        window.clearTimeout(timeout);
        this.h.onOpen({ username, source: "live" });
        this.h.onStats({
          viewers: num(d.viewerCount),
          followers: num(d.followerCount),
          likes: num(d.likeCount),
          startedAt: d.createTime ? num(d.createTime) * 1000 : Date.now(),
        });
        break;
      case "roomUser":
        this.h.onStats({ viewers: num(d.viewerCount) });
        break;
      case "stats":
        this.h.onStats({
          viewers: d.viewerCount != null ? num(d.viewerCount) : undefined,
          followers: d.followerCount != null ? num(d.followerCount) : undefined,
          likes: d.totalLikeCount != null ? num(d.totalLikeCount) : undefined,
        } as Partial<StreamStats>);
        break;
      case "chat":
        emit("comment", { text: str(d.comment) ?? str(d.text) ?? "" });
        break;
      case "gift":
        emit("gift", { text: str(d.giftName) ?? "Gift", amount: num(d.repeatCount) || 1, value: d.diamondCount ? num(d.diamondCount) * (num(d.repeatCount) || 1) : undefined });
        break;
      case "like":
        emit("like", { amount: num(d.likeCount) || 1 });
        if (d.totalLikeCount != null) this.h.onStats({ likes: num(d.totalLikeCount) });
        break;
      case "follow":
        emit("follow");
        break;
      case "share":
        emit("share");
        break;
      case "member":
        emit("join");
        break;
      case "streamEnd":
        emit("stream", { text: "Stream ended" });
        this.disconnect();
        break;
      case "error":
        window.clearTimeout(timeout);
        this.h.onError(str(d.message) ?? "Relay error");
        this.ws?.close();
        break;
    }
  }

  disconnect() {
    this.closedByUser = true;
    this.ws?.close();
    this.ws = null;
  }
}

/* ------------------------------------------------------------------ */
/* Demo connector: generates SIMULATED events. Every event and stat    */
/* is tagged source = "demo" and is displayed with a DEMO badge.       */
/* ------------------------------------------------------------------ */

export class DemoConnector implements LiveConnector {
  readonly source: DataSource = "demo";
  private timer: number | null = null;
  private statsTimer: number | null = null;
  private viewers = 0;

  constructor(private h: ConnectorHandlers) {}

  connect(username: string) {
    this.viewers = 120 + Math.floor(Math.random() * 400);
    window.setTimeout(() => {
      this.h.onOpen({ username, source: "demo" });
      this.h.onStats({ viewers: this.viewers, followers: 15000 + Math.floor(Math.random() * 30000), startedAt: Date.now() });
      this.h.onEvent({ id: uid(), type: "stream", user: username, text: "Demo session started", timestamp: Date.now(), source: "demo" });
    }, 700);

    const tick = () => {
      const r = Math.random();
      const user = pick(demoNames);
      const base = { id: uid(), user, timestamp: Date.now(), source: "demo" as DataSource };
      if (r < 0.34) this.h.onEvent({ ...base, type: "comment", text: pick(demoComments) });
      else if (r < 0.58) this.h.onEvent({ ...base, type: "like", amount: 1 + Math.floor(Math.random() * 30) });
      else if (r < 0.72) {
        const g = Math.random() < 0.85 ? pick(demoGifts.slice(0, 4)) : pick(demoGifts);
        this.h.onEvent({ ...base, type: "gift", text: g.name, amount: 1 + Math.floor(Math.random() * 5) });
      } else if (r < 0.82) this.h.onEvent({ ...base, type: "follow" });
      else if (r < 0.9) this.h.onEvent({ ...base, type: "share" });
      else this.h.onEvent({ ...base, type: "join" });
      this.timer = window.setTimeout(tick, 600 + Math.random() * 1400);
    };
    this.timer = window.setTimeout(tick, 1200);

    this.statsTimer = window.setInterval(() => {
      this.viewers = Math.max(20, this.viewers + Math.floor((Math.random() - 0.4) * 25));
      this.h.onStats({ viewers: this.viewers });
    }, 3000);
  }

  disconnect() {
    if (this.timer) window.clearTimeout(this.timer);
    if (this.statsTimer) window.clearInterval(this.statsTimer);
    this.timer = this.statsTimer = null;
    this.h.onClose();
  }
}

/** Ping an HTTP(S) health endpoint derived from the relay URL. */
export async function testBackend(url: string): Promise<boolean> {
  try {
    const u = new URL(url);
    if (u.protocol === "ws:") u.protocol = "http:";
    if (u.protocol === "wss:") u.protocol = "https:";
    u.pathname = "/health";
    u.search = "";
    const res = await fetch(u.toString(), { method: "GET" });
    return res.ok;
  } catch {
    return false;
  }
}
