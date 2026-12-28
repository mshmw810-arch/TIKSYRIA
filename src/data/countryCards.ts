/**
 * The ten original "OverlayLive Leaderboard" country flag designs, copied
 * byte-identical into `public/country-ranking-cards/`. The design list is
 * immutable — these are the user's own files, served as-is. The country
 * stored here is the theme each design was authored with; the widget may
 * re-theme the same design at runtime to any of the design's supported keys.
 */
export interface CountryCardDesign {
  /** Stable 1-based id used in URLs. */
  id: number;
  /** Original HTML file name, served from `/country-ranking-cards/`. */
  file: string;
  /** Original design title (from the HTML file). */
  title: string;
  /** Original theme key baked into the design. */
  country: string;
}

export const COUNTRY_CARD_DESIGNS: CountryCardDesign[] = [
  { id: 1, file: "index-overlaylive-leaderboard.html", title: "OverlayLive Leaderboard - Egypt Flags", country: "egypt" },
  { id: 2, file: "index-overlaylive-leaderboard11.html", title: "OverlayLive Leaderboard - Iraq Flags", country: "iraq" },
  { id: 3, file: "index-overlaylive-leaderboard111.html", title: "OverlayLive Leaderboard - Morocco Flags", country: "morocco" },
  { id: 4, file: "index-overlaylive-leaderboard15.html", title: "OverlayLive Leaderboard - Qatar Flags", country: "qatar" },
  { id: 5, file: "index-overlaylive-leaderboard2.html", title: "OverlayLive Leaderboard - Jordan Flags", country: "jordan" },
  { id: 6, file: "index-overlaylive-leaderboard22.html", title: "OverlayLive Leaderboard - Kurdistan Flags", country: "kurdistan" },
  { id: 7, file: "index-overlaylive-leaderboard3.html", title: "OverlayLive Leaderboard - Syria Flags", country: "syria" },
  { id: 8, file: "index-overlaylive-leaderboard4.html", title: "OverlayLive Leaderboard - Saudi Flags", country: "saudi" },
  { id: 9, file: "index-overlaylive-leaderboardام.html", title: "OverlayLive Leaderboard - UAE Flags", country: "uae" },
  { id: 10, file: "index-overlaylive-leaderboardلب.html", title: "OverlayLive Leaderboard - Lebanon Flags", country: "lebanon" },
];

export function designById(id: number): CountryCardDesign {
  return COUNTRY_CARD_DESIGNS.find((d) => d.id === id) ?? COUNTRY_CARD_DESIGNS[0];
}

export function designByFile(file: string): CountryCardDesign | undefined {
  return COUNTRY_CARD_DESIGNS.find((d) => d.file === file);
}

/** Filename → theme key embedded in the original design. */
export function defaultThemeForDesign(design: CountryCardDesign): string {
  return design.country;
}

/**
 * Theme keys the design's CSS blocks support (in addition to the generic
 * base theme). Country values here come from the design's own CSS — the
 * widget re-themes the HTML file at runtime by setting `data-country`.
 */
export const SUPPORTED_THEMES = new Set([
  "palestine", "saudi", "syria", "morocco", "kurdistan", "egypt", "iraq",
  "jordan", "lebanon", "uae", "kuwait", "qatar", "bahrain", "oman", "yemen",
  "libya", "tunisia", "algeria", "sudan", "turkey", "spain", "france",
  "germany", "italy", "uk", "portugal", "netherlands", "poland", "sweden",
  "greece", "ukraine", "albania", "brazil", "argentina", "mexico", "colombia",
  "chile", "peru", "venezuela", "ecuador", "uruguay", "cuba",
]);

/** Map of the design's theme key ↔ ISO alpha-2 country code (exclusive). */
export const ISO_TO_THEME: Record<string, string> = {
  EG: "egypt", IQ: "iraq", MA: "morocco", QA: "qatar", JO: "jordan",
  SY: "syria", SA: "saudi", AE: "uae", LB: "lebanon", PS: "palestine",
  KW: "kuwait", BH: "bahrain", OM: "oman", YE: "yemen", LY: "libya",
  TN: "tunisia", DZ: "algeria", SD: "sudan", TR: "turkey",
  ES: "spain", FR: "france", DE: "germany", IT: "italy", GB: "uk",
  PT: "portugal", NL: "netherlands", PL: "poland", SE: "sweden",
  GR: "greece", UA: "ukraine", AL: "albania", BR: "brazil", AR: "argentina",
  MX: "mexico", CO: "colombia", CL: "chile", PE: "peru", VE: "venezuela",
  EC: "ecuador", UY: "uruguay", CU: "cuba",
};

/**
 * Theme key for an ISO alpha-2 country code. Returns null when the design has
 * no CSS block for that country (the card will fall back to the design's base
 * theme — honest, since the design file cannot be faked with a different flag).
 */
export function themeForIsoCode(code: string): string | null {
  return ISO_TO_THEME[code.toUpperCase()] ?? null;
}
