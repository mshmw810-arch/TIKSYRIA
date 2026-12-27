import { useId } from "react";
import { fmtFull } from "@/utils/format";
import type { Lang } from "@/types";

/** RED PHANTOM designs. */
export type RedPhantomDesign = "heart" | "pulse" | "ember";

/** Heart silhouette on a 24×24 grid (outer contour of the glass heart). */
const HEART_PATH =
  "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z";

/** Small red particles that drift upward inside the stage (CSS animated). */
const PARTICLES: Array<{ x: number; delay: number; size: number; dur: number }> = [
  { x: 8, delay: 0, size: 4, dur: 6.2 },
  { x: 17, delay: 1.4, size: 3, dur: 7.4 },
  { x: 26, delay: 2.6, size: 5, dur: 5.8 },
  { x: 35, delay: 0.8, size: 3, dur: 8.1 },
  { x: 44, delay: 3.1, size: 4, dur: 6.6 },
  { x: 52, delay: 1.9, size: 3, dur: 7.1 },
  { x: 61, delay: 0.3, size: 5, dur: 5.9 },
  { x: 70, delay: 2.2, size: 3, dur: 8.4 },
  { x: 79, delay: 1.1, size: 4, dur: 6.8 },
  { x: 88, delay: 3.4, size: 3, dur: 7.6 },
  { x: 94, delay: 0.6, size: 4, dur: 6.1 },
  { x: 12, delay: 4.2, size: 3, dur: 9.2 },
  { x: 30, delay: 4.8, size: 3, dur: 8.8 },
  { x: 56, delay: 4.5, size: 4, dur: 9.6 },
  { x: 74, delay: 5.1, size: 3, dur: 8.9 },
  { x: 92, delay: 4.0, size: 3, dur: 9.4 },
];

export interface RedPhantomGoalProps {
  /** Real likes count for this session. */
  value: number;
  /** Goal target (always > 0). */
  target: number;
  design: RedPhantomDesign;
  /** Localised goal title, e.g. "هدف الإعجابات". */
  label: string;
  lang: Lang;
  /** Optional action text shown under the bar. */
  action?: string;
  /**
   * Preview animation value 0..1. When set, the widget animates from 0 to the
   * real value — used only by the "play preview" button in the dashboard.
   */
  demo?: number;
}

/**
 * RED PHANTOM likes-goal widget — deep black glass, neon red light, a 3-D glass
 * heart that fills with liquid to the real progress. The same component is
 * rendered in the dashboard preview and in the OBS / LIVE Studio overlay, so
 * the preview is always the real overlay.
 *
 * Designed on a fixed 560×340 canvas and scaled by the host (see `.rp-fit`).
 */
export function RedPhantomGoal({ value, target, design, label, lang, action, demo }: RedPhantomGoalProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const safeTarget = Math.max(1, target);
  const realPct = Math.max(0, Math.min(100, (value / safeTarget) * 100));
  const demoFactor = demo === undefined ? 1 : Math.max(0, Math.min(1, demo));
  const pct = demo === undefined ? realPct : realPct * demoFactor;
  const shown = Math.max(0, Math.round(value * demoFactor));
  const liquidY = 21.2 - 18.4 * (pct / 100);

  return (
    <div
      className={`rp rp--${design}`}
      data-design={design}
      role="img"
      aria-label={`${label}: ${fmtFull(shown, lang)} / ${fmtFull(safeTarget, lang)} (${Math.round(pct)}%)`}
    >
      <div className="rp-bg" aria-hidden="true" />
      <div className="rp-frame">
        <span className="rp-edge" aria-hidden="true" />
        <span className="rp-sheen" aria-hidden="true" />

        <div className="rp-head">
          <span className="rp-brand">
            <i aria-hidden="true" />
            RED PHANTOM
          </span>
          <span className="rp-label">{label}</span>
          <span className="rp-pct" dir="ltr">
            {Math.round(pct)}%
          </span>
        </div>

        <div className="rp-stage">
          <span className="rp-glow" aria-hidden="true" />
          <span className="rp-ring" aria-hidden="true" />
          {design === "pulse" && (
            <svg className="rp-ecg" viewBox="0 0 520 80" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 40 H150 L162 40 L170 18 L182 62 L192 40 H236 L248 28 L258 40 H300 L312 12 L326 68 L338 40 H520" />
            </svg>
          )}
          <div className="rp-particles" aria-hidden="true">
            {PARTICLES.map((p, i) => (
              <i
                key={i}
                style={{
                  left: `${p.x}%`,
                  width: p.size,
                  height: p.size,
                  animationDelay: `${p.delay}s`,
                  animationDuration: `${p.dur}s`,
                }}
              />
            ))}
          </div>

          <svg className="rp-heart" viewBox="0 0 24 24" aria-hidden="true">
            <defs>
              <clipPath id={`rp-clip-${uid}`}>
                <path d={HEART_PATH} />
              </clipPath>
              <linearGradient id={`rp-glass-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#ffffff" stopOpacity=".45" />
                <stop offset=".38" stopColor="#ff5a68" stopOpacity=".26" />
                <stop offset="1" stopColor="#4d000a" stopOpacity=".5" />
              </linearGradient>
              <linearGradient id={`rp-liquid-${uid}`} x1="0" y1="1" x2="0" y2="0">
                <stop offset="0" stopColor="#8f0010" />
                <stop offset=".45" stopColor="#ff1f35" />
                <stop offset="1" stopColor="#ff8a95" />
              </linearGradient>
            </defs>
            <g clipPath={`url(#rp-clip-${uid})`}>
              <path d={HEART_PATH} fill={`url(#rp-glass-${uid})`} />
              <g className="rp-liquid" style={{ transform: `translateY(${liquidY}px)` }}>
                <path
                  className="rp-wave"
                  d="M-24 0 q3 -1.1 6 0 t6 0 t6 0 t6 0 t6 0 t6 0 t6 0 t6 0 t6 0 t6 0 t6 0 t6 0 V24 H-24 Z"
                  fill={`url(#rp-liquid-${uid})`}
                />
              </g>
            </g>
            <path d={HEART_PATH} fill="none" stroke="rgba(255,196,202,.92)" strokeWidth=".32" />
            <ellipse className="rp-glint" cx="7.6" cy="7" rx="2.6" ry="1.1" transform="rotate(-28 7.6 7)" fill="#ffffff" fillOpacity=".55" />
          </svg>
        </div>

        <div className="rp-foot">
          <div className="rp-count" dir="ltr">
            <b>{fmtFull(shown, lang)}</b>
            <span>/ {fmtFull(safeTarget, lang)}</span>
          </div>
          <div className="rp-bar" aria-hidden="true">
            <i style={{ width: `${pct}%` }} />
          </div>
        </div>
        {action && <div className="rp-action">{action}</div>}
      </div>
    </div>
  );
}
