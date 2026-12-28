import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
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

/** Carousel order: the external TikOverlay iframe first, then this app's designs. */
const THEMES: Array<"external" | LikeGoalDesign> = ["external", ...DESIGNS];

const DEFAULT_EXTERNAL_URL =
  "https://tikoverlay.live/widgets/goals/like-goal/index.html?uid=98e48f69-2ffa-4e32-956d-22d959fccfa1";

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
 * هدف الإعجابات — overlay card with settings / test / overlay link / copy and a
 * large theme-navigated preview. By default the preview embeds the TikOverlay
 * like-goal iframe; the settings drawer switches to this app's own widget.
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
  const [copied, setCopied] = useState(false);

  const externalUrl = settings.likeGoalExternalUrl?.trim() || DEFAULT_EXTERNAL_URL;
  const localOverlayUrl = buildOverlayUrl(settings, "goals", username || settings.lastUsername);
  const savedDesign: LikeGoalDesign = settings.likeGoalDesign ?? "heart";

  const savedThemeIdx = settings.likeGoalSource === "local"
    ? 1 + Math.max(0, DESIGNS.indexOf(savedDesign))
    : 0;
  const [themeIdx, setThemeIdx] = useState(savedThemeIdx);
  useEffect(() => {
    setThemeIdx(savedThemeIdx);
  }, [savedThemeIdx]);

  const theme = THEMES[themeIdx] ?? "external";
  const design: LikeGoalDesign = theme === "external" ? savedDesign : theme;
  const urlValue = theme === "external" ? externalUrl : (localOverlayUrl ?? t.goals.like.notConfigured);

  // The readonly field starts at "loading..." and is filled on mount (same as the overlay card).
  const [urlText, setUrlText] = useState("loading...");
  useEffect(() => {
    setUrlText(urlValue);
  }, [urlValue]);

  const [urlDraft, setUrlDraft] = useState(externalUrl);
  useEffect(() => {
    setUrlDraft(externalUrl);
  }, [externalUrl]);

  useEffect(() => {
    if (!settingsOpen) return;
    setUrlDraft(externalUrl);
  }, [settingsOpen, externalUrl]);

  const selectTheme = (index: number) => {
    const nextIdx = (index + THEMES.length) % THEMES.length;
    const next = THEMES[nextIdx];
    setThemeIdx(nextIdx);
    updateSettings((s) =>
      next === "external"
        ? { ...s, likeGoalSource: "external" }
        : { ...s, likeGoalSource: "local", likeGoalDesign: next },
    );
  };

  const selectSource = (source: "external" | "local") => {
    selectTheme(source === "external" ? 0 : 1 + Math.max(0, DESIGNS.indexOf(savedDesign)));
  };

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

  const togglePlaying = () => {
    const next = !playing;
    setPlaying(next);
    // The demo fill is rendered by this app's widget, so switch away from the iframe.
    if (next && theme === "external") selectSource("local");
  };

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

  const copy = async () => {
    if (theme !== "external" && !localOverlayUrl) {
      notify(t.goals.like.notConfigured, "error");
      return;
    }
    const ok = await copyText(urlValue);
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
    const cleanUrl = urlDraft.trim();
    updateSettings((s) => ({
      ...s,
      goals: s.goals.map((g) => (g.id === "likes" ? { ...draft, id: "likes" } : g)),
      likeGoalExternalUrl: cleanUrl || DEFAULT_EXTERNAL_URL,
    }));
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
  const source: "external" | "local" = theme === "external" ? "external" : "local";

  return (
    <section className="overlay-card medium-width" data-snow-done-data-snow="1" data-snow="3" aria-label={t.goals.likes}>
      <h3 data-i18n="goals.likeGoal">{t.goals.likes}</h3>

      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 15 }}>
        <div className="overlay-url-container" style={{ flex: 1, display: "flex", gap: 8, alignItems: "center" }}>
          <button
            type="button"
            className={`btn-settings${settingsOpen ? " is-on" : ""}`}
            id="likeGoalSettingsBtn"
            onClick={() => setSettingsOpen((v) => !v)}
            data-i18n-title="goals.goalSettings"
            title={t.goals.like.settings}
            aria-label={t.goals.like.settings}
            aria-expanded={settingsOpen}
          >
            <Settings2 size={17} />
          </button>
          <button
            type="button"
            className={`btn-test-overlay${playing ? " is-on" : ""}`}
            id="likeGoalDemoFillBtn"
            onClick={togglePlaying}
            data-i18n-title="goals.likeGoalDemoFill"
            title={playing ? t.goals.like.stop : t.goals.like.play}
            aria-label={playing ? t.goals.like.stop : t.goals.like.play}
            aria-pressed={playing}
          >
            {playing ? <Pause size={17} /> : <Play size={17} />}
          </button>
          <input
            type="text"
            readOnly
            className="overlay-url"
            id="likeGoalOverlayUrl"
            dir="ltr"
            value={urlText}
            placeholder={t.goals.like.notConfigured}
            aria-label={t.goals.like.overlayLink}
            title={urlValue}
            onFocus={(e) => e.currentTarget.select()}
          />
          <button
            type="button"
            className="btn-copy"
            id="likeGoalCopyBtn"
            onClick={() => void copy()}
            disabled={theme !== "external" && !localOverlayUrl}
            data-i18n="common.copy"
          >
            {copied ? <Check size={15} /> : <Copy size={15} />}
            <span>{t.common.copy}</span>
          </button>
        </div>
      </div>

      <div className="overlay-preview large like-goal-preview-with-theme-nav loaded">
        <button
          type="button"
          className="like-goal-theme-fab like-goal-theme-fab--prev"
          onClick={() => selectTheme(themeIdx - 1)}
          data-i18n-title="goals.likeGoalThemePrev"
          title={t.goals.like.prev}
          aria-label={t.goals.like.prev}
        >
          <PrevIcon size={18} />
        </button>

        {theme === "external" ? (
          <iframe
            id="likeGoalPreview"
            title={t.goals.likes}
            src={externalUrl}
            frameBorder={0}
            allow="autoplay; fullscreen"
            allowFullScreen
          />
        ) : (
          <div id="likeGoalPreview" className="like-goal-local-stage">
            <Fit key={theme}>{widget}</Fit>
          </div>
        )}

        <button
          type="button"
          className="like-goal-theme-fab like-goal-theme-fab--next"
          onClick={() => selectTheme(themeIdx + 1)}
          data-i18n-title="goals.likeGoalThemeNext"
          title={t.goals.like.next}
          aria-label={t.goals.like.next}
        >
          <NextIcon size={18} />
        </button>
      </div>

      {settingsOpen && (
        <div className="overlay-settings-panel">
          <div className="overlay-settings-head">
            <h4>{t.goals.like.settings}</h4>
            <button type="button" className="overlay-settings-close" onClick={() => setSettingsOpen(false)} aria-label={t.common.close}>
              <X size={15} />
            </button>
          </div>

          <div className="overlay-settings-field">
            <span>{t.goals.like.source}</span>
            <div className="overlay-settings-source">
              <label>
                <input type="radio" name="likeGoalSource" checked={source === "external"} onChange={() => selectSource("external")} />
                {t.goals.like.sourceExternal}
              </label>
              <label>
                <input type="radio" name="likeGoalSource" checked={source === "local"} onChange={() => selectSource("local")} />
                {t.goals.like.sourceLocal} ({t.goals.like.designs[design]})
              </label>
            </div>
          </div>

          {source === "external" && (
            <label className="overlay-settings-field">
              <span>{t.goals.like.widgetUrl}</span>
              <input
                className="overlay-url"
                dir="ltr"
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                placeholder={DEFAULT_EXTERNAL_URL}
              />
            </label>
          )}

          <div className="overlay-settings-row">
            <label className="overlay-settings-check">
              <input type="checkbox" checked={draft.enabled} onChange={(e) => setDraft((d) => ({ ...d, enabled: e.target.checked }))} />
              {t.goals.like.enabled}
            </label>
            <label className="overlay-settings-field">
              <span>{t.goals.target}</span>
              <input
                className="overlay-url"
                type="number"
                min={1}
                value={draft.target}
                onChange={(e) => setDraft((d) => ({ ...d, target: Number(e.target.value) }))}
              />
            </label>
            <label className="overlay-settings-field">
              <span>{t.goals.action}</span>
              <input
                className="overlay-url"
                value={draft.action}
                maxLength={60}
                onChange={(e) => setDraft((d) => ({ ...d, action: e.target.value }))}
              />
            </label>
          </div>

          <div className="overlay-settings-actions">
            <button type="button" onClick={resetProgress}>
              <RotateCcw size={15} />
              {t.goals.resetProgress}
            </button>
            <button type="button" className="overlay-settings-save" onClick={save}>
              <Save size={15} />
              {t.common.save}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
