import type { SocialLink } from "@/types";

type P = { size?: number; className?: string };

const Instagram = ({ size = 20, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" /></svg>
);
const YouTube = ({ size = 20, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}><path d="M21.6 7.2a2.6 2.6 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.6 2.6 0 0 0 2.4 7.2 27 27 0 0 0 2 12a27 27 0 0 0 .4 4.8 2.6 2.6 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.6 2.6 0 0 0 1.8-1.8A27 27 0 0 0 22 12a27 27 0 0 0-.4-4.8ZM10 15V9l5.2 3L10 15Z" /></svg>
);
const TikTok = ({ size = 20, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}><path d="M16.6 2h-3.3v13.2a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9a6.3 6.3 0 1 0 5.3 6.2V8.6a7.9 7.9 0 0 0 4.4 1.4V6.7a4.5 4.5 0 0 1-4.4-4.7Z" /></svg>
);
const Facebook = ({ size = 20, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}><path d="M14 8.5V6.8c0-.8.5-1 1-1h2.5V2.1L14.3 2C10.8 2 10 4.6 10 6.3v2.2H7.5V12H10v10h4V12h3l.5-3.5H14Z" /></svg>
);
const Telegram = ({ size = 20, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}><path d="M21.4 3.6 2.9 10.7c-1.3.5-1.2 1.2-.2 1.5l4.7 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.4-1.5ZM9.6 13.5l8.6-5.4c.4-.3.8-.1.5.2l-7.2 6.5-.3 3.1-1.6-4.4Z" /></svg>
);
const Discord = ({ size = 20, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}><path d="M19.3 5.3A16.6 16.6 0 0 0 15.2 4l-.5 1a15.4 15.4 0 0 0-5.4 0l-.5-1a16.6 16.6 0 0 0-4.1 1.3A17.3 17.3 0 0 0 1.7 17a16.7 16.7 0 0 0 5 2.6l1.1-1.7a10.8 10.8 0 0 1-1.7-.8l.4-.3a11.9 11.9 0 0 0 11 0l.4.3-1.7.8 1.1 1.7a16.6 16.6 0 0 0 5-2.6 17.2 17.2 0 0 0-3-11.7ZM8.7 14.6c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Z" /></svg>
);

export const socialMeta: Record<SocialLink["id"], { name: string; Icon: (p: P) => React.ReactElement; color: string; base: string }> = {
  instagram: { name: "Instagram", Icon: Instagram, color: "linear-gradient(135deg,#feda75,#fa7e1e,#d62976,#962fbf,#4f5bd5)", base: "https://instagram.com/" },
  youtube: { name: "YouTube", Icon: YouTube, color: "linear-gradient(135deg,#ff4d4d,#b30000)", base: "https://youtube.com/@" },
  tiktok: { name: "TikTok", Icon: TikTok, color: "linear-gradient(135deg,#25f4ee,#111 45%,#111 55%,#fe2c55)", base: "https://www.tiktok.com/@" },
  facebook: { name: "Facebook", Icon: Facebook, color: "linear-gradient(135deg,#3b82f6,#1e3a8a)", base: "https://facebook.com/" },
  telegram: { name: "Telegram", Icon: Telegram, color: "linear-gradient(135deg,#38bdf8,#0369a1)", base: "https://t.me/" },
  discord: { name: "Discord", Icon: Discord, color: "linear-gradient(135deg,#818cf8,#4338ca)", base: "https://discord.gg/" },
};
