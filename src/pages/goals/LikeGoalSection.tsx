import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Save,
  Settings2,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { LikeGoalWidget } from "@/components/goals/LikeGoalWidget";
import { buildOverlayUrl } from "@/utils/overlay";
import { copyText } from "@/utils/format";
import type { GoalConfig, LikeGoalDesign } from "@/types";

/** RED PHANTOM designs + Kurd.Live themes, navigated with the prev / next arrows. */
const DESIGNS: LikeGoalDesign[] = ["heart", "pulse", "ember", "kheart", "star", "sun"];

const FALLBACK: GoalConfig = { id: "likes", target: 1, action: "", enabled: true };

/** Fits the fixed 560×340 widget inside its container and scales it smoothly. */
function Fit({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      setScale(Math.min(w / 560, h / 340));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={ref} className="rp-fit">
      <div className="rp-fit-inner" style={{ transform: `scale(${scale})` }}>
        {children}
      </div>
    </div>
  );
}

/**
 * هدف الإعجابات — RED PHANTOM section.
 * Live preview of the real overlay (the same component OBS renders), overlay
 * link + copy, play/stop preview, settings, design navigation and zoom.
 */
export default function LikeGoalSection() {
  const { t, lang, settings, updateSettings, stats, status, notify, fireAlert, username } = useApp();

  const likes = useMemo<GoalConfig>(() => settings.goals.find((g) => g.id === "likes") ?? FALLBACK, [settings.goals]);
  const connected = status === "connected";
  const rtl = lang === "ar";

  const [draft, setDraft] = useState<GoalConfig>(likes);
  useEffect(() => {
    setDraft(likes);
  }, [likes]);

  // Session baseline: "reset progress" starts counting again from the current likes.
  const [baseline, setBaseline] = useState(0);
  const progress = connected ? Math.max(0, stats.likes - baseline) : 0;
  const pct = Math.min(100, (progress / Math.max(1, likes.target)) * 100);

  const [playing, setPlaying] = useState(false);
  const [demo, setDemo] = useState<number | undefined>(undefined);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [copied, setCopied] = useState(false);

  // "Play preview": animates the goal filling from 0 to the REAL current value.
  useEffect(() => {
    if (!playing) {
      setDemo(undefined);
      return;
    }
    let raf = 0;
    const DURATION = 2600;
    const HOLD = 900;
    const start = performance.now();
    let last = 0;
    const tick = (now: number) => {
      // ~30 fps is plenty for the preview and keeps the main thread free.
      if (now - last < 33) {
        raf = requestAnimationFrame(tick);
        return;
      }
      last = now;
      const elapsed = (now - start) % (DURATION + HOLD);
      const p = Math.min(1, elapsed / DURATION);
      const eased = 1 - Math.pow(1 - p, 3);
      setDemo(eased);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  // Goal reached → the same notification + alert as before.
  const reached = useRef(false);
  useEffect(() => {
    if (!likes.enabled) return;
    if (pct >= 100 && !reached.current) {
      reached.current = true;
      notify(`🎯 ${t.goals.likes} — ${t.goals.reached} ${likes.action}`, "success");
      fireAlert({ kind: "special", user: likes.action, amount: likes.target, gift: "" });
    }
  }, [pct, likes.enabled, likes.action, likes.target, notify, fireAlert, t]);

  // Esc closes the zoomed preview.
  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoom(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoom]);

  const design: LikeGoalDesign = settings.likeGoalDesign ?? "heart";
  const designIdx = Math.max(0, DESIGNS.indexOf(design));

  const setDesign = (index: number) => {
    const next = DESIGNS[(index + DESIGNS.length) % DESIGNS.length];
    updateSettings((s) => ({ ...s, likeGoalDesign: next }));
  };

  const overlayUrl = buildOverlayUrl(settings, "goals", username || settings.lastUsername);

  const copy = async () => {
    if (!overlayUrl) return;
    const ok = await copyText(overlayUrl);
    notify(ok ? t.common.copied : t.common.copyFailed, ok ? "success" : "error");
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    }
  };

  const save = () => {
    if (!Number.isFinite(draft.target) || draft.target <= 0) {
      notify(t.goals.targetInvalid, "error");
      return;
    }
    updateSettings((s) => ({ ...s, goals: s.goals.map((g) => (g.id === "likes" ? { ...draft, id: "likes" } : g)) }));
    notify(t.common.saved, "success");
  };

  const resetProgress = () => {
    setBaseline(stats.likes);
    reached.current = false;
    notify(t.goals.resetProgress, "info");
  };

  const widget = (
    <LikeGoalWidget
      value={progress}
      target={likes.target}
      design={design}
      label={t.goals.likes}
      lang={lang}
      action={likes.action}
      demo={demo}
    />
  );

  const PrevIcon = rtl ? ChevronRight : ChevronLeft;
  const NextIcon = rtl ? ChevronLeft : ChevronRight;

  return (
    <section className="rp-section" aria-label={t.goals.likes}>
      <div className="rp-section-head">
        <div>
          <p className="rp-kicker">
            <span className="rp-kicker-dot" aria-hidden="true" />
            RED PHANTOM
          </p>
          <h2 className="rp-title">{t.goals.likes}</h2>
          <p className="rp-sub">{t.goals.like.subtitle}</p>
        </div>
        <span className="rp-badge">
          {t.goals.like.designs[design]}
          <span className="rp-design-count" dir="ltr">
            {designIdx + 1} / {DESIGNS.length}
          </span>
        </span>
      </div>

      {/* overlay link + controls — same structure as the overlay card:
          settings · play · url · copy inside one flex row */}
      <div className="rp-toolbar">
        <div className="rp-url-row">
          <button
            type="button"
            className="rp-ctl rp-ctl--gear"
            onClick={() => setSettingsOpen((v) => !v)}
            aria-label={t.goals.like.settings}
            title={t.goals.like.settings}
            aria-expanded={settingsOpen}
          >
            <Settings2 size={19} />
          </button>
          <button
            type="button"
            className={`rp-ctl rp-ctl--play${playing ? " is-on" : ""}`}
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? t.goals.like.stop : t.goals.like.play}
            title={playing ? t.goals.like.stop : t.goals.like.play}
            aria-pressed={playing}
          >
            {playing ? <Pause size={20} /> : <Play size={20} />}
          </button>
          <input
            className="rp-input rp-url"
            dir="ltr"
            readOnly
            value={overlayUrl ?? ""}
            placeholder={t.goals.like.notConfigured}
            aria-label={t.goals.like.overlayLink}
            title={t.goals.like.overlayLink}
            onFocus={(e) => e.currentTarget.select()}
          />
          <button
            type="button"
            className="rp-ctl rp-ctl--glass"
            onClick={() => void copy()}
            disabled={!overlayUrl}
            aria-label={t.common.copy}
            title={t.common.copy}
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            <span>{t.common.copy}</span>
          </button>
        </div>
      </div>

      {/* real preview of the overlay */}
      <div className="rp-screen">
        <button type="button" className="rp-nav rp-nav--prev" onClick={() => setDesign(designIdx - 1)} aria-label={t.goals.like.prev}>
          <PrevIcon size={20} />
        </button>

        <div className="rp-viewport">
          <Fit key={design}>{widget}</Fit>
        </div>

        <button type="button" className="rp-nav rp-nav--next" onClick={() => setDesign(designIdx + 1)} aria-label={t.goals.like.next}>
          <NextIcon size={20} />
        </button>

        <button type="button" className="rp-zoom" onClick={() => setZoom(true)} aria-label={t.goals.like.zoom} title={t.goals.like.zoom}>
          <Maximize2 size={16} />
        </button>
      </div>

      <div className="rp-screen-foot">
        <div>
          <span className="rp-design-name">{t.goals.like.designs[design]}</span>
          <span className="rp-design-count" dir="ltr">
            {designIdx + 1} / {DESIGNS.length}
          </span>
        </div>
        <div className="rp-dots" role="tablist" aria-label={t.goals.like.designsLabel}>
          {DESIGNS.map((d, i) => (
            <button
              key={d}
              type="button"
              role="tab"
              aria-selected={i === designIdx}
              aria-current={i === designIdx}
              aria-label={t.goals.like.designs[d]}
              onClick={() => setDesign(i)}
            />
          ))}
        </div>
      </div>

      {/* goal settings */}
      {settingsOpen && (
        <div className="rp-panel">
          <div className="rp-panel-head">
            <h3>{t.goals.like.settings}</h3>
            <button type="button" className="rp-x" onClick={() => setSettingsOpen(false)} aria-label={t.common.close}>
              <X size={16} />
            </button>
          </div>
          <div className="rp-grid">
            <label className="rp-check">
              <input type="checkbox" checked={draft.enabled} onChange={(e) => setDraft((d) => ({ ...d, enabled: e.target.checked }))} />
              {t.goals.like.enabled}
            </label>
            <label className="rp-field">
              <span>{t.goals.target}</span>
              <input
                className="rp-input"
                type="number"
                min={1}
                value={draft.target}
                onChange={(e) => setDraft((d) => ({ ...d, target: Number(e.target.value) }))}
              />
            </label>
            <label className="rp-field">
              <span>{t.goals.action}</span>
              <input
                className="rp-input"
                value={draft.action}
                maxLength={60}
                onChange={(e) => setDraft((d) => ({ ...d, action: e.target.value }))}
              />
            </label>
          </div>
          <div className="rp-btns">
            <button type="button" className="rp-btn" onClick={resetProgress}>
              <RotateCcw size={15} />
              {t.goals.resetProgress}
            </button>
            <button type="button" className="rp-btn rp-btn--red" onClick={save}>
              <Save size={15} />
              {t.common.save}
            </button>
          </div>
        </div>
      )}

      {/* zoomed preview */}
      {zoom && (
        <div className="rp-modal" role="dialog" aria-modal="true" aria-label={t.goals.like.zoom} onClick={() => setZoom(false)}>
          <div className="rp-modal-inner" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="rp-modal-close" onClick={() => setZoom(false)} aria-label={t.common.close}>
              <X size={18} />
            </button>
            <Fit key={`zoom-${design}`}>{widget}</Fit>
          </div>
        </div>
      )}
    </section>
  );
}
