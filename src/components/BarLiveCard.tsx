import { useEffect, useState } from "react";
import { AlignJustify, Check, Copy, RotateCw, Save, Settings2, X } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { copyText, isValidUrl } from "@/utils/format";

const DEFAULT_BAR_LIVE_URL =
  "https://tikoverlay.live/widgets/bar-live/index.html?v=5.1&uid=98e48f69-2ffa-4e32-956d-22d959fccfa1";

/** Full-width "Bar Live" overlay card: settings, overlay link, copy, iframe preview. */
export function BarLiveCard() {
  const { t, settings, updateSettings, notify } = useApp();

  const savedUrl = settings.barLiveUrl?.trim() || DEFAULT_BAR_LIVE_URL;
  const [urlText, setUrlText] = useState("loading...");
  const [urlDraft, setUrlDraft] = useState(savedUrl);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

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

  const toggleMock = () => {
    try {
      const u = new URL(urlDraft);
      if (u.searchParams.has("mock")) u.searchParams.delete("mock");
      else u.searchParams.set("mock", "1");
      setUrlDraft(u.toString());
    } catch {
      notify(t.common.invalidUrl, "error");
    }
  };

  const save = () => {
    const clean = urlDraft.trim();
    if (!isValidUrl(clean)) return notify(t.common.invalidUrl, "error");
    updateSettings((s) => ({ ...s, barLiveUrl: clean }));
    setReloadKey((k) => k + 1);
    setSettingsOpen(false);
    notify(t.common.saved, "success");
  };

  const mockEnabled = (() => {
    try {
      return new URL(urlDraft).searchParams.has("mock");
    } catch {
      return false;
    }
  })();

  return (
    <section className="overlay-card full-width" data-snow-done-data-snow="1" data-snow="3">
      <h3>
        <AlignJustify size={18} aria-hidden="true" />
        <span data-i18n="barLive.title">{t.barLive.title}</span>
      </h3>

      <div className="overlay-url-container">
        <button
          type="button"
          className={`btn-settings${settingsOpen ? " is-on" : ""}`}
          id="barLiveSettingsBtn"
          onClick={() => setSettingsOpen((v) => !v)}
          data-i18n-title="barLive.settings"
          title={t.barLive.settings}
          aria-label={t.barLive.settings}
          aria-expanded={settingsOpen}
        >
          <Settings2 size={16} aria-hidden="true" />
        </button>
        <input
          type="text"
          readOnly
          className="overlay-url"
          id="barLiveUrl"
          dir="ltr"
          value={urlText}
          title={savedUrl}
          onFocus={(e) => e.currentTarget.select()}
        />
        <button type="button" className="btn-copy" onClick={() => void copy()} data-i18n="common.copy">
          {copied ? <Check size={14} /> : <Copy size={14} />}
          <span>{t.common.copy}</span>
        </button>
      </div>

      <div className="overlay-preview bar-live-card-preview loaded">
        <iframe
          key={reloadKey}
          id="barLivePreview"
          title="Bar Live"
          src={savedUrl}
          frameBorder={0}
          allow="autoplay; fullscreen"
          allowFullScreen
        />
      </div>

      {settingsOpen && (
        <div className="overlay-settings-panel">
          <div className="overlay-settings-head">
            <h4>{t.barLive.settings}</h4>
            <button type="button" className="overlay-settings-close" onClick={() => setSettingsOpen(false)} aria-label={t.common.close}>
              <X size={15} />
            </button>
          </div>

          <label className="overlay-settings-field">
            <span>{t.barLive.url}</span>
            <input
              className="overlay-url"
              dir="ltr"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder={DEFAULT_BAR_LIVE_URL}
            />
          </label>

          <label className="overlay-settings-check">
            <input type="checkbox" checked={mockEnabled} onChange={toggleMock} />
            {t.barLive.mock}
          </label>

          <div className="overlay-settings-actions">
            <button type="button" onClick={() => setReloadKey((k) => k + 1)}>
              <RotateCw size={15} />
              {t.barLive.reload}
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
