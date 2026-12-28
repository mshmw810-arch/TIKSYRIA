import { useEffect, useRef, useState } from "react";
import { ArrowDownUp, Check, Copy, RotateCcw, Save, Settings2, Trophy, X } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { CountryLeaderboard } from "@/components/CountryLeaderboard";
import { defaultCountryBoard } from "@/data/countryBoard";
import { buildOverlayUrl } from "@/utils/overlay";
import { copyText } from "@/utils/format";
import type { CountryEntry } from "@/types";

/** Country leaderboard card in the Rankings section + fixed 560×680 preview. */
export function CountryLeaderboardCard() {
  const { t, lang, settings, updateSettings, notify, username } = useApp();

  const entries = settings.countryBoard?.length ? settings.countryBoard : defaultCountryBoard;
  const reversed = !!settings.countryBoardReversed;
  const overlayUrl = buildOverlayUrl(settings, "countries", username || settings.lastUsername);

  const [draft, setDraft] = useState<CountryEntry[]>(entries);
  const [draftReversed, setDraftReversed] = useState(reversed);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setDraft(entries);
    setDraftReversed(reversed);
  }, [entries, reversed]);

  useEffect(() => {
    if (!settingsOpen) return;
    setDraft(entries);
    setDraftReversed(reversed);
  }, [settingsOpen, entries, reversed]);

  // Keep the real 560×680 size on desktop; scale down only when the screen is narrower.
  const viewportRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setScale(Math.min(1, (w - 24) / 560));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const copy = async () => {
    if (!overlayUrl) return notify(t.integrations.configureFirst, "error");
    const ok = await copyText(overlayUrl);
    notify(ok ? t.common.copied : t.common.copyFailed, ok ? "success" : "error");
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    }
  };

  const toggleReverse = () => {
    updateSettings((s) => ({ ...s, countryBoardReversed: !s.countryBoardReversed }));
  };

  const setEntry = (index: number, patch: Partial<CountryEntry>) => {
    setDraft((d) => d.map((e, i) => (i === index ? { ...e, ...patch } : e)));
  };

  const save = () => {
    updateSettings((s) => ({
      ...s,
      countryBoard: draft.slice(0, 10),
      countryBoardReversed: draftReversed,
    }));
    setSettingsOpen(false);
    notify(t.common.saved, "success");
  };

  const reset = () => {
    setDraft(defaultCountryBoard);
    setDraftReversed(false);
  };

  return (
    <section className="cb-card glass-gold">
      <div className="cb-card-head">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gradient-to-b from-gold-300/25 to-gold-600/10 text-gold-300 ring-1 ring-gold-300/25">
            <Trophy size={16} />
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-[15px] font-bold text-zinc-100">{t.rankings.countryBoard}</h3>
            <p className="truncate text-[11px] text-zinc-400">{t.rankings.countryBoardSubtitle}</p>
          </div>
        </div>
        <span className="rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 bg-gold-400/15 text-gold-300 ring-gold-300/30" dir="ltr">560 × 680</span>
      </div>

      <div className="cb-toolbar">
        <button
          type="button"
          className={`cb-ctl${settingsOpen ? " is-on" : ""}`}
          onClick={() => setSettingsOpen((v) => !v)}
          title={t.common.edit}
          aria-label={t.common.edit}
          aria-expanded={settingsOpen}
        >
          <Settings2 size={17} />
        </button>
        <button
          type="button"
          className={`cb-ctl${reversed ? " is-on" : ""}`}
          onClick={toggleReverse}
          title={t.rankings.reverse}
          aria-label={t.rankings.reverse}
          aria-pressed={reversed}
        >
          <ArrowDownUp size={17} />
        </button>
        <input
          type="text"
          readOnly
          className="cb-url"
          dir="ltr"
          value={overlayUrl ?? ""}
          placeholder={t.integrations.configureFirst}
          aria-label={t.rankings.overlayLink}
          title={overlayUrl ?? ""}
          onFocus={(e) => e.currentTarget.select()}
        />
        <button type="button" className="cb-copy" onClick={() => void copy()} disabled={!overlayUrl}>
          {copied ? <Check size={15} /> : <Copy size={15} />}
          <span>{t.common.copy}</span>
        </button>
      </div>

      <div ref={viewportRef} className="cb-preview">
        <div className="cb-scaled" style={{ width: 560 * scale, height: 680 * scale }}>
          <div style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: 560, height: 680 }}>
            <CountryLeaderboard entries={entries} reversed={reversed} lang={lang} title={t.rankings.countryBoard} />
          </div>
        </div>
      </div>

      {settingsOpen && (
        <div className="cb-settings">
          <div className="cb-settings-head">
            <h4>{t.rankings.countries}</h4>
            <button type="button" onClick={() => setSettingsOpen(false)} aria-label={t.common.close}>
              <X size={15} />
            </button>
          </div>

          <label className="cb-check">
            <input type="checkbox" checked={draftReversed} onChange={(e) => setDraftReversed(e.target.checked)} />
            {t.rankings.reverse}
          </label>

          <div className="cb-list">
            {draft.slice(0, 10).map((entry, i) => (
              <div key={i} className="cb-edit-row">
                <span className="cb-edit-rank" dir="ltr">{i + 1}</span>
                <input
                  className="cb-input cb-flag-input"
                  value={entry.flag}
                  maxLength={8}
                  aria-label={t.rankings.flag}
                  onChange={(e) => setEntry(i, { flag: e.target.value })}
                />
                <input
                  className="cb-input"
                  value={entry.nameAr}
                  maxLength={40}
                  aria-label={`${t.rankings.name} (AR)`}
                  onChange={(e) => setEntry(i, { nameAr: e.target.value })}
                />
                <input
                  className="cb-input"
                  value={entry.nameEn}
                  maxLength={40}
                  dir="ltr"
                  aria-label={`${t.rankings.name} (EN)`}
                  onChange={(e) => setEntry(i, { nameEn: e.target.value })}
                />
              </div>
            ))}
          </div>

          <div className="cb-actions">
            <button type="button" onClick={reset}>
              <RotateCcw size={15} />
              {t.common.reset}
            </button>
            <button type="button" className="cb-save" onClick={save}>
              <Save size={15} />
              {t.common.save}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
