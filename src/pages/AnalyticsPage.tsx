import { BarChart3, Eye, Gauge, Gem, TrendingUp } from "lucide-react";
import { useMemo, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { useApp } from "@/context/AppContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Panel } from "@/components/ui/Panel";
import { Chips } from "@/components/ui/Form";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { StatCard } from "@/components/StatCard";
import type { DataSource } from "@/types";

/** Content of this section is hidden for now (empty section). Set to true to bring it back. */
const SECTION_CONTENT_ENABLED = false;


type Range = "1h" | "24h" | "7d" | "30d";

interface Point { label: string; viewers: number; followers: number; likes: number; gifts: number; comments: number; shares: number }

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function demoSeries(range: Range, lang: string): Point[] {
  const cfg = { "1h": { n: 12, step: 5 * 60e3 }, "24h": { n: 24, step: 3600e3 }, "7d": { n: 7, step: 86400e3 }, "30d": { n: 30, step: 86400e3 } }[range];
  const r = rng(range.length * 97 + cfg.n);
  const now = Date.now();
  let followers = 18000;
  return Array.from({ length: cfg.n }, (_, i) => {
    const ts = now - (cfg.n - 1 - i) * cfg.step;
    const wave = Math.sin((i / cfg.n) * Math.PI * 2) * 0.3 + 1;
    followers += Math.floor(r() * 120 * wave);
    const d = new Date(ts);
    const label = range === "1h" || range === "24h" ? d.toLocaleTimeString(lang === "ar" ? "ar-EG-u-nu-latn" : "en-US", { hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString(lang === "ar" ? "ar-EG-u-nu-latn" : "en-US", { month: "short", day: "numeric" });
    return {
      label,
      viewers: Math.floor((300 + r() * 900) * wave),
      followers,
      likes: Math.floor((2000 + r() * 8000) * wave),
      gifts: Math.floor((10 + r() * 80) * wave),
      comments: Math.floor((100 + r() * 400) * wave),
      shares: Math.floor((5 + r() * 40) * wave),
    };
  });
}

const tooltipStyle = { background: "rgba(12,12,14,.95)", border: "1px solid rgba(242,201,76,.3)", borderRadius: 12, color: "#eee", fontSize: 12 };
const axis = { stroke: "#52525b", fontSize: 11, tickLine: false, axisLine: false } as const;

export default function AnalyticsPage() {
  const { t, lang, timeline, source: connSource, status } = useApp();
  const [range, setRange] = useState<Range>("1h");

  const { data, source } = useMemo<{ data: Point[]; source: DataSource }>(() => {
    if (range === "1h" && status === "connected" && timeline.length >= 2) {
      return {
        source: connSource,
        data: timeline.map((p, i) => ({
          label: new Date(p.t).toLocaleTimeString(lang === "ar" ? "ar-EG-u-nu-latn" : "en-US", { minute: "2-digit", second: "2-digit" }),
          viewers: p.viewers,
          followers: p.followers,
          likes: i === 0 ? 0 : Math.max(0, p.likes - timeline[i - 1].likes),
          gifts: i === 0 ? 0 : Math.max(0, p.gifts - timeline[i - 1].gifts),
          comments: i === 0 ? 0 : Math.max(0, p.comments - timeline[i - 1].comments),
          shares: i === 0 ? 0 : Math.max(0, p.shares - timeline[i - 1].shares),
        })),
      };
    }
    return { data: demoSeries(range, lang), source: "demo" };
  }, [range, status, timeline, connSource, lang]);

  const totals = data.reduce((a, p) => ({ likes: a.likes + p.likes, gifts: a.gifts + p.gifts, comments: a.comments + p.comments, shares: a.shares + p.shares }), { likes: 0, gifts: 0, comments: 0, shares: 0 });
  const avg = Math.round(data.reduce((a, p) => a + p.viewers, 0) / Math.max(1, data.length));
  const peak = Math.max(0, ...data.map((p) => p.viewers));
  const engagementRate = avg ? Math.min(100, Math.round(((totals.comments + totals.shares + totals.gifts) / Math.max(1, avg * data.length)) * 1000) / 10) : 0;

  const pie = [
    { name: t.events.like, value: totals.likes, color: "#fb7185" },
    { name: t.events.comment, value: totals.comments * 10, color: "#a78bfa" },
    { name: t.events.share, value: totals.shares * 50, color: "#38bdf8" },
    { name: t.events.gift, value: totals.gifts * 40, color: "#f2c94c" },
  ];

  const ltr = { direction: "ltr" as const };

  return (
    <>
      <PageHeader title={t.analytics.title} subtitle={t.analytics.subtitle} icon={<BarChart3 size={24} />}
        actions={SECTION_CONTENT_ENABLED ? (<><SourceBadge source={source} /><Chips<Range> value={range} onChange={setRange} options={(["1h", "24h", "7d", "30d"] as Range[]).map((r) => ({ id: r, label: t.analytics.range[r] }))} /></>) : undefined}
      />
      {SECTION_CONTENT_ENABLED && (<>
      <p className="mb-5 rounded-xl bg-white/[0.02] px-4 py-2.5 text-xs text-zinc-500 ring-1 ring-white/5">{t.analytics.sessionNote}</p>
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={t.analytics.avgViewers} value={avg} icon={<Eye size={20} />} tint="#f43f5e" />
        <StatCard label={t.analytics.peakViewers} value={peak} icon={<TrendingUp size={20} />} tint="#10b981" />
        <StatCard label={t.analytics.engagementRate} value={`${engagementRate}%`} icon={<Gauge size={20} />} tint="#8b5cf6" />
        <StatCard label={t.analytics.giftValue} value={totals.gifts} icon={<Gem size={20} />} tint="#e0b03a" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={t.analytics.viewerGrowth} icon={<Eye size={16} />}>
          <div className="h-64" style={ltr}>
            <ResponsiveContainer>
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="gv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f2c94c" stopOpacity={0.5} /><stop offset="1" stopColor="#f2c94c" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid stroke="#ffffff10" vertical={false} />
                <XAxis dataKey="label" {...axis} />
                <YAxis {...axis} width={40} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="viewers" name={t.home.viewers} stroke="#f2c94c" strokeWidth={2.5} fill="url(#gv)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title={t.analytics.followerGrowth} icon={<TrendingUp size={16} />}>
          <div className="h-64" style={ltr}>
            <ResponsiveContainer>
              <LineChart data={data}>
                <CartesianGrid stroke="#ffffff10" vertical={false} />
                <XAxis dataKey="label" {...axis} />
                <YAxis {...axis} width={50} domain={["auto", "auto"]} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="followers" name={t.home.followers} stroke="#34d399" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title={t.analytics.likesTime} icon={<BarChart3 size={16} />}>
          <div className="h-64" style={ltr}>
            <ResponsiveContainer>
              <BarChart data={data}>
                <defs><linearGradient id="gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fb7185" /><stop offset="1" stopColor="#9f1239" /></linearGradient></defs>
                <CartesianGrid stroke="#ffffff10" vertical={false} />
                <XAxis dataKey="label" {...axis} />
                <YAxis {...axis} width={45} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#ffffff08" }} />
                <Bar dataKey="likes" name={t.home.likes} fill="url(#gl)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title={t.analytics.giftsTime} icon={<Gem size={16} />}>
          <div className="h-64" style={ltr}>
            <ResponsiveContainer>
              <BarChart data={data}>
                <defs><linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fbe39a" /><stop offset="1" stopColor="#a7771d" /></linearGradient></defs>
                <CartesianGrid stroke="#ffffff10" vertical={false} />
                <XAxis dataKey="label" {...axis} />
                <YAxis {...axis} width={40} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#ffffff08" }} />
                <Bar dataKey="gifts" name={t.home.gifts} fill="url(#gg)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title={t.analytics.engagement} icon={<Gauge size={16} />}>
          <div className="h-64" style={ltr}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={pie} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3} stroke="none">
                  {pie.map((p) => <Cell key={p.name} fill={p.color} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title={t.analytics.performance} icon={<TrendingUp size={16} />}>
          <div className="h-64" style={ltr}>
            <ResponsiveContainer>
              <AreaChart data={data}>
                <CartesianGrid stroke="#ffffff10" vertical={false} />
                <XAxis dataKey="label" {...axis} />
                <YAxis {...axis} width={40} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="comments" name={t.events.comment} stroke="#a78bfa" fill="#a78bfa33" strokeWidth={2} />
                <Area type="monotone" dataKey="shares" name={t.events.share} stroke="#38bdf8" fill="#38bdf833" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
    </>)}</>
  );
}
