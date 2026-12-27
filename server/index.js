/**
 * TIKSYRIA relay server
 * ---------------------------------------------------------------
 * Bridges TikTok LIVE events (via the unofficial `tiktok-live-connector`
 * library) to the TIKSYRIA dashboard over a plain WebSocket.
 *
 *   Browser  ──ws://host:8080/?username=creator──▶  relay  ──▶  TikTok LIVE
 *
 * Messages sent to the browser are JSON: { type, data }
 *   connected | roomUser | chat | gift | like | follow | share | member | streamEnd | error
 *
 * Deploy on any Node host that supports long-lived WebSockets
 * (Railway, Render, Fly.io, a VPS…). Vercel serverless functions do NOT
 * support persistent WebSockets, so host this part separately.
 */
import http from "node:http";
import { WebSocketServer } from "ws";
import * as TLC from "tiktok-live-connector";

const PORT = Number(process.env.PORT || 8080);
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || "*").split(",").map((s) => s.trim());

// Support both v1 (WebcastPushConnection) and v2 (TikTokLiveConnection) APIs.
const Connection = TLC.TikTokLiveConnection || TLC.WebcastPushConnection;

const user = (d = {}) => {
  const u = d.user || d;
  return {
    user: u.uniqueId || u.unique_id || "unknown",
    nickname: u.nickname,
    avatar: u.profilePictureUrl || u.profilePicture?.url?.[0],
  };
};

const server = http.createServer((req, res) => {
  const origin = req.headers.origin || "*";
  res.setHeader("Access-Control-Allow-Origin", ALLOWED_ORIGINS.includes("*") ? "*" : ALLOWED_ORIGINS.includes(origin) ? origin : "");
  if (req.url?.startsWith("/health")) {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ ok: true, service: "tiksyria-relay" }));
  }
  res.writeHead(404);
  res.end();
});

const wss = new WebSocketServer({ server });

wss.on("connection", async (ws, req) => {
  const origin = req.headers.origin || "";
  if (!ALLOWED_ORIGINS.includes("*") && !ALLOWED_ORIGINS.includes(origin)) {
    ws.close(1008, "origin not allowed");
    return;
  }
  const url = new URL(req.url || "/", "http://localhost");
  const username = (url.searchParams.get("username") || "").replace(/^@/, "").trim();
  const send = (type, data = {}) => ws.readyState === ws.OPEN && ws.send(JSON.stringify({ type, data }));

  if (!/^[A-Za-z0-9._]{2,24}$/.test(username)) {
    send("error", { message: "Invalid username" });
    return ws.close();
  }

  const tiktok = new Connection(username, {
    processInitialData: false,
    enableExtendedGiftInfo: true,
    ...(process.env.EULER_API_KEY ? { signApiKey: process.env.EULER_API_KEY } : {}),
  });

  tiktok.on("roomUser", (d) => send("roomUser", { viewerCount: d.viewerCount }));
  tiktok.on("chat", (d) => send("chat", { ...user(d), comment: d.comment }));
  tiktok.on("gift", (d) => {
    // Streakable gifts: only emit when the streak ends.
    if (d.giftType === 1 && !d.repeatEnd) return;
    send("gift", {
      ...user(d),
      giftName: d.giftName || d.extendedGiftInfo?.name || d.giftDetails?.giftName || "Gift",
      repeatCount: d.repeatCount || 1,
      diamondCount: d.diamondCount || d.extendedGiftInfo?.diamond_count || 0,
    });
  });
  tiktok.on("like", (d) => send("like", { ...user(d), likeCount: d.likeCount, totalLikeCount: d.totalLikeCount }));
  tiktok.on("follow", (d) => send("follow", user(d)));
  tiktok.on("share", (d) => send("share", user(d)));
  tiktok.on("member", (d) => send("member", user(d)));
  tiktok.on("streamEnd", () => { send("streamEnd"); ws.close(); });
  tiktok.on("error", (e) => console.error("[tiktok]", username, e?.message || e));

  try {
    const state = await tiktok.connect();
    const info = state?.roomInfo || {};
    send("connected", {
      roomId: state?.roomId,
      viewerCount: info.user_count ?? 0,
      likeCount: info.like_count ?? info.stats?.like_count ?? 0,
      followerCount: info.owner?.follow_info?.follower_count ?? 0,
      createTime: info.create_time,
    });
    console.log(`[relay] connected to @${username} (room ${state?.roomId})`);
  } catch (e) {
    send("error", { message: e?.message || "Failed to connect (is the user LIVE?)" });
    ws.close();
    return;
  }

  ws.on("close", () => {
    try { tiktok.disconnect(); } catch { /* noop */ }
    console.log(`[relay] client left @${username}`);
  });
});

server.listen(PORT, () => console.log(`TIKSYRIA relay listening on :${PORT}`));
