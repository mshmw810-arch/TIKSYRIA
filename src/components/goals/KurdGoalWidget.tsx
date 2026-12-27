import { useEffect, useId, useLayoutEffect, useRef } from "react";
import { fmtFull } from "@/utils/format";
import type { Lang } from "@/types";
import heartMask from "@/assets/goals/heart_mask.png";
import heartShape from "@/assets/goals/heart_shape.webp";
import starFront from "@/assets/goals/star-front.png";
import sunFront from "@/assets/goals/sun-front.png";

export type KurdDesign = "kheart" | "star" | "sun";

interface Props {
  design: KurdDesign;
  /** Real likes count for this session. */
  value: number;
  /** Goal target (always > 0). */
  target: number;
  /** Localised goal title. */
  label: string;
  lang: Lang;
  /** Preview animation 0..1 (dashboard "play preview" button). */
  demo?: number;
}

const MOVEMENT_PATH: Record<"star" | "sun", string> = {
  star: "m 87.9292 1.2817 c -8.0802 0.0831 -14.2034 2.1662 -16.3613 3.0019 c -0.8674 0.318 -1.3535 0.5332 -1.3535 0.5332 h 0.0117 c -0.3587 0.1593 -17.1421 7.5335 -34.543 -0.004 h 0.0723 c -6.0535 -2.6336 -12.042 -3.4583 -17.2949 -3.4043 c -10.0282 0.1031 -17.375 3.4043 -17.375 3.4043 h 0.0371 V 164.102 H 140.2027 v -0.127 h 38.9629 V 6.4145 c -1.6596 -0.4729 -3.3327 -1.0268 -5.0176 -1.7598 h 0.1211 c -6.0249 -2.6048 -11.9824 -3.4209 -17.2109 -3.3672 c -10.0282 0.1031 -17.375 3.4023 -17.375 3.4023 h 0.0117 c -0.014 0.006 -0.21 0.0843 -0.2734 0.1113 h -0.1191 c -0.064 0.0285 -1.1612 0.5112 -3.0234 1.1016 c -5.8111 1.7869 -18.2776 4.3491 -31.127 -1.2168 h 0.0723 c -6.0535 -2.6336 -12.042 -3.4583 -17.2949 -3.4043 z",
  sun: "M124.91,0.61v0.22c0,0,0,0,0,0l-0.61,156.58H0L0.62,0.83h0V0.61c5.2,0,7.84,0.89,10.39,1.75c2.54,0.85,5.16,1.74,10.32,1.74c5.16,0,7.79-0.89,10.32-1.74c2.55-0.86,5.2-1.75,10.39-1.75s7.84,0.89,10.39,1.75C54.97,3.22,57.6,4.1,62.76,4.1c5.16,0,7.79-0.89,10.32-1.74c2.55-0.86,5.2-1.75,10.39-1.75c5.2,0,7.84,0.89,10.39,1.75c2.54,0.85,5.16,1.74,10.32,1.74c5.16,0,7.79-0.89,10.32-1.74C117.07,1.5,119.71,0.61,124.91,0.61z",
};

const FILL_PATH: Record<"star" | "sun", string> = {
  star: "M185.1,227.17l-43.61-22.81c-5.1-2.67-11.18-2.65-16.27,0.03L81.7,227.39c-12.81,6.77-27.82-4.09-25.4-18.38l8.22-48.52c0.96-5.67-0.93-11.46-5.06-15.46l-35.31-34.28c-10.4-10.09-4.71-27.72,9.63-29.84l48.69-7.18c5.69-0.84,10.61-4.43,13.14-9.59l21.69-44.18c6.39-13.01,24.91-13.04,31.35-0.07l21.87,44.09c2.56,5.15,7.49,8.72,13.18,9.54l48.72,6.98c14.34,2.05,20.1,19.66,9.75,29.8L207,144.72c-4.11,4.02-5.98,9.81-5,15.48l8.42,48.49C212.9,222.97,197.94,233.89,185.1,227.17z",
  sun: "M131.59,5.78c34.23-1.26,68.65,14.21,90.53,40.56c21.88,26.35,30.76,62.97,23.51,96.44c-7.25,33.47-30.44,63.1-61.13,78.29c-8.01,3.96-16.47,6.99-25.13,9.18c-16.6,4.21-34.09,5.36-50.95,2.35c-42.84-7.63-78.65-43.63-87.95-86.15c-9.29-42.51,6.99-87.2,39.89-115.69c5.31-4.6,12.56-10.15,18.84-13.29C99.07,7.57,119.31,5.71,131.59,5.78",
};

const PARTICLE_PATH: Record<"star" | "sun", string> = {
  star: "M168.97,194.3l-30.18-15.79c-3.53-1.85-7.74-1.84-11.26,0.02L97.4,194.45c-8.87,4.69-19.26-2.83-17.58-12.72l5.69-33.59c0.67-3.93-0.64-7.93-3.5-10.7l-24.44-23.73c-7.2-6.99-3.26-19.19,6.66-20.65l33.7-4.97c3.94-0.58,7.34-3.06,9.1-6.64l15.01-30.58c4.42-9,17.24-9.03,21.7-0.05l15.14,30.51c1.77,3.57,5.18,6.04,9.12,6.6l33.72,4.83c9.93,1.42,13.92,13.61,6.75,20.62l-24.34,23.83c-2.85,2.79-4.14,6.79-3.46,10.72l5.83,33.56C188.21,191.39,177.85,198.95,168.97,194.3z",
  sun: "M238.94,120c0,58.51-47.43,105.94-105.94,105.94S27.06,178.51,27.06,120S74.49,14.06,133,14.06S238.94,61.49,238.94,120z",
};

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

function useValues(value: number, target: number, demo?: number) {
  const safeTarget = Math.max(1, target);
  const factor = demo === undefined ? 1 : clamp01(demo);
  const shown = Math.max(0, Math.round(value * factor));
  const ratio = clamp01(shown / safeTarget);
  return { safeTarget, shown, ratio, pct: ratio * 100 };
}

/* ------------------------------------------------------------------ */
/* Heart — red glass heart with liquid waves (Kurd.Live "heart" theme) */
/* ------------------------------------------------------------------ */

function wavePath(level: number, amplitude: number, phase: number) {
  const offset = (i: number) => Math.sin(phase + i * 1.2) * amplitude;
  const y0 = level + offset(0);
  const y1 = level + offset(1);
  const y2 = level + offset(2);
  const y3 = level + offset(3);
  const y4 = level + offset(4);
  return `M0 ${y0} C70 ${y0 - 12} 125 ${y1 + 12} 190 ${y1} S315 ${y2 - 12} 380 ${y2} S455 ${y3 + 10} 420 ${y4} L420 420 L0 420 Z`;
}

function KurdHeart({ value, target, label, lang, demo }: Omit<Props, "design">) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const { safeTarget, shown, ratio, pct } = useValues(value, target, demo);
  const waveBack = useRef<SVGPathElement>(null);
  const waveFront = useRef<SVGPathElement>(null);
  const bubbles = useRef<SVGGElement>(null);

  // Liquid surface + two waves, driven by the real progress (rAF, no re-render).
  useEffect(() => {
    const back = waveBack.current;
    const front = waveFront.current;
    if (!back || !front) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
    let raf = 0;
    const update = (time = 0) => {
      const surface = 420 * (1 - ratio);
      const amplitude = ratio > 0 && ratio < 1 ? 7 : 0;
      const phase = reduced ? 0 : time / 650;
      back.setAttribute("d", wavePath(surface + 8, amplitude * 0.7, phase - 1));
      front.setAttribute("d", wavePath(surface, amplitude, phase));
      if (!reduced) raf = requestAnimationFrame(update);
    };
    update();
    return () => cancelAnimationFrame(raf);
  }, [ratio]);

  // Bubbles inside the liquid.
  useEffect(() => {
    const g = bubbles.current;
    if (!g) return;
    g.replaceChildren();
    if (ratio <= 0) return;
    const top = 420 * (1 - ratio);
    const amount = Math.min(10, Math.ceil(ratio * 10));
    for (let i = 0; i < amount; i += 1) {
      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      const x = 70 + ((i * 73 + 29) % 280);
      const y = top + 18 + ((i * 47 + 13) % Math.max(20, Math.floor(400 - top)));
      circle.setAttribute("class", "kg-bubble");
      circle.setAttribute("cx", String(x));
      circle.setAttribute("cy", String(Math.min(408, y)));
      circle.setAttribute("r", String(2 + (i % 3)));
      g.append(circle);
    }
  }, [ratio]);

  return (
    <div className="kg kg--heart" role="img" aria-label={`${label}: ${fmtFull(shown, lang)} / ${fmtFull(safeTarget, lang)} (${Math.floor(pct)}%)`}>
      <div className="kg-heart-wrap">
        <div className="kg-heart">
          <svg className="kg-liquid" viewBox="0 0 420 420" aria-hidden="true">
            <defs>
              <mask id={`kg-mask-${uid}`}>
                <image href={heartMask} x="0" y="0" width="420" height="420" preserveAspectRatio="xMidYMid meet" />
              </mask>
              <filter id={`kg-glow-${uid}`} x="-75%" y="-75%" width="250%" height="250%">
                <feGaussianBlur in="SourceAlpha" stdDeviation="16" result="blurA" />
                <feFlood floodColor="#ff0000" floodOpacity="0.55" result="colorA" />
                <feComposite in="colorA" in2="blurA" operator="in" result="glowA" />
                <feGaussianBlur in="SourceAlpha" stdDeviation="6" result="blurB" />
                <feFlood floodColor="#ff0000" floodOpacity="0.8" result="colorB" />
                <feComposite in="colorB" in2="blurB" operator="in" result="glowB" />
                <feMerge>
                  <feMergeNode in="glowA" />
                  <feMergeNode in="glowB" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <linearGradient id={`kg-wave-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#5a0000" />
                <stop offset="50%" stopColor="#af0000" />
                <stop offset="100%" stopColor="#ff0000" />
              </linearGradient>
            </defs>
            <g filter={`url(#kg-glow-${uid})`}>
              <path ref={waveBack} mask={`url(#kg-mask-${uid})`} fill="#8d0000" />
              <g ref={bubbles} mask={`url(#kg-mask-${uid})`} />
              <path ref={waveFront} mask={`url(#kg-mask-${uid})`} fill={`url(#kg-wave-${uid})`} />
            </g>
          </svg>
          <img className="kg-heart-shape" src={heartShape} alt="" draggable={false} />
          <div className="kg-percent">{Math.floor(pct)}%</div>
        </div>
        <div className="kg-label">{label}</div>
        <div className="kg-value" dir="ltr">
          {fmtFull(shown, lang)} / {fmtFull(safeTarget, lang)}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Star / Sun — glass shape filled with liquid (Kurd.Live themes)     */
/* ------------------------------------------------------------------ */

function KurdShape({ variant, value, target, label, lang, demo }: Omit<Props, "design"> & { variant: "star" | "sun" }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const { safeTarget, shown, pct } = useValues(value, target, demo);
  const particles = variant === "star" ? 5 : 10;
  const stageRef = useRef<HTMLDivElement>(null);

  // The Kurd stage is 500×560 and its text overflows to the right. Scale and
  // centre the real painted content so it fits the 560×340 canvas exactly.
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let alive = true;
    const measure = () => {
      if (!alive) return;
      stage.style.transform = "none";
      const sr = stage.getBoundingClientRect();
      const parts = stage.querySelectorAll<HTMLElement>(".kg-front, .kg-back, .kg-textcontainer");
      let x1 = Infinity;
      let y1 = Infinity;
      let x2 = -Infinity;
      let y2 = -Infinity;
      parts.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) return;
        x1 = Math.min(x1, r.left - sr.left);
        y1 = Math.min(y1, r.top - sr.top);
        x2 = Math.max(x2, r.right - sr.left);
        y2 = Math.max(y2, r.bottom - sr.top);
      });
      if (!Number.isFinite(x1)) return;
      const w = Math.max(1, x2 - x1);
      const h = Math.max(1, y2 - y1);
      const k = Math.min((560 - 24) / w, (340 - 24) / h, 1);
      const tx = 280 - k * (x1 + w / 2);
      const ty = 170 - k * (y1 + h / 2);
      stage.style.transform = `translate(${tx}px, ${ty}px) scale(${k})`;
    };
    measure();
    const timers = [window.setTimeout(measure, 350), window.setTimeout(measure, 900)];
    void document.fonts?.ready.then(measure).catch(() => undefined);
    return () => {
      alive = false;
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  return (
    <div
      className={`kg kg--${variant}`}
      role="img"
      aria-label={`${label}: ${fmtFull(shown, lang)} / ${fmtFull(safeTarget, lang)} (${Math.floor(pct)}%)`}
    >
      <div className="kg-stage" ref={stageRef}>
        <div className="kg-shape-wrap">
          <div className="kg-container">
            <img className="kg-front" src={variant === "star" ? starFront : sunFront} alt="" draggable={false} />
            <div className="kg-liquid">
              <div className="kg-mask" style={{ clipPath: `url(#kg-fill-${uid})` }}>
                <svg width="0" height="0" aria-hidden="true">
                  <defs>
                    <clipPath id={`kg-move-${uid}`}>
                      <path transform="translate(14.5,0) scale(3)" d={MOVEMENT_PATH[variant]} />
                    </clipPath>
                    <clipPath id={`kg-fill-${uid}`}>
                      <path transform="translate(-2.1,0) scale(0.8)" d={FILL_PATH[variant]} />
                    </clipPath>
                  </defs>
                </svg>
                <div className="kg-fill" style={{ height: `${pct}%`, clipPath: `url(#kg-move-${uid})` }} />
                <div className="kg-fill2" style={{ height: `${pct}%`, clipPath: `url(#kg-move-${uid})` }} />
                <div className="kg-particlecont" aria-hidden="true">
                  {Array.from({ length: particles }, (_, i) => (
                    <div key={i} className={`kg-particle kg-h${i + 1}`}>
                      <svg viewBox="0 0 217.4 217.4">
                        <path d={PARTICLE_PATH[variant]} />
                      </svg>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="kg-back" aria-hidden="true">
              <svg xmlns="http://www.w3.org/2000/svg" width="266.66666" height="240" viewBox="0 0 266.66666 240">
                <path
                  transform="translate(-2 40.000000) scale(0.76)"
                  style={{ fill: "#000000", fillOpacity: 0.7, strokeWidth: 8, strokeLinecap: "round" }}
                  d={FILL_PATH[variant]}
                />
              </svg>
            </div>
            <div className={`kg-bottomshadow${pct > 0 ? " is-on" : ""}`} />
          </div>
        </div>
        <div className="kg-textcontainer">
          <div className="kg-textbottom textGlowing" dir={lang === "ar" ? "rtl" : "ltr"}>
            <div className="kg-title">{label}</div>
            <p className="kg-text1" dir="ltr">
              {fmtFull(shown, lang)} / {fmtFull(safeTarget, lang)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Kurd.Live like-goal themes: red glass heart, star and sun. */
export function KurdGoalWidget(props: Props) {
  if (props.design === "kheart") return <KurdHeart {...props} />;
  return <KurdShape variant={props.design} {...props} />;
}
