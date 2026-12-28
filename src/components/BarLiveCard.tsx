import { useEffect, useState } from "react";
import { AlignJustify, Check, Copy, Settings2, X } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { copyText, isValidUrl } from "@/utils/format";

const DEFAULT_BAR_LIVE_URL =
  "https://tikoverlay.live/widgets/bar-live/index.html?v=5.1&uid=98e48f69-2ffa-4e32-956d-22d959fccfa1";

/** Exact "Bar Live" overlay card from TikOverlay: settings, url, copy, iframe preview. */
export function BarLiveCard() {
  const { t, settings, updateSettings, notify } = useApp();

  const savedUrl = settings.barLiveUrl?.trim() || DEFAULT_BAR_LIVE_URL;
  const [urlText, setUrlText] = useState("loading...");
  const [urlDraft, setUrlDraft] = useState(savedUrl);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setUrlText(savedUrl);
    setUrlDraft(savedUrl);
  }, [savedUrl]);

  const copy = async () => {
    const ok = await copyText(savedUrl);
    notify(ok ? t.common.copied : t.common.copyFailed, ok ? "success" : "error");
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    }
  };

  const save = () => {
    const clean = urlDraft.trim();
    if (!isValidUrl(clean)) return notify(t.common.invalidUrl, "error");
    updateSettings((s) => ({ ...s, barLiveUrl: clean }));
    setSettingsOpen(false);
    notify(t.common.saved, "success");
  };

  return (
    <section className="overlay-card full-width" data-snow-done-data-snow="1" data-snow="3">
      <h3>
        <AlignJustify aria-hidden="true" />
        <span data-i18n="barLive.title">{t.barLive.title}</span>
      </h3>

      <div className="overlay-url-container">
        <button
          type="button"
          className="btn-settings"
          id="barLiveSettingsBtn"
          onClick={() => setSettingsOpen((v) => !v)}
          data-i18n-title="barLive.settings"
          title={t.barLive.settings}
          aria-label={t.barLive.settings}
          aria-expanded={settingsOpen}
        >
          <Settings2 aria-hidden="true" />
        </button>
        <input
          type="text"
          readOnly
          className="overlay-url"
          id="barLiveUrl"
          value={urlText}
          title={savedUrl}
          onFocus={(e) => e.currentTarget.select()}
        />
        <button type="button" className="btn-copy" onClick={() => void copy()} data-i18n="common.copy">
          {copied ? <Check size={14} /> : null}
          <span>{t.common.copy}</span>
        </button>
      </div>

      <div className="overlay-preview bar-live-card-preview loaded">
        <iframe
          id="barLivePreview"
          title="Bar Live"
          frameBorder={0}
          data-src="../widgets/bar-live/index.html?mock=1"
          data-loaded="true"
          src={savedUrl}
          allow="autoplay; fullscreen"
          allowFullScreen
        />
      </div>

      {settingsOpen && (
        <div className="bar-live-settings">
          <div className="bar-live-settings-head">
            <span>{t.barLive.settings}</span>
            <button type="button" onClick={() => setSettingsOpen(false)} aria-label={t.common.close}>
              <X size={15} />
            </button>
          </div>
          <input className="overlay-url" dir="ltr" value={urlDraft} onChange={(e) => setUrlDraft(e.target.value)} placeholder={DEFAULT_BAR_LIVE_URL} />
          <button type="button" className="btn-copy" onClick={save}>
            {t.common.save}
          </button>
        </div>
      )}
    </section>
  );
}
