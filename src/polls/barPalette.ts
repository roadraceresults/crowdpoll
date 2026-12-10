import { CROWDPOLL_GREEN, CROWDPOLL_RED } from "../brandColors.js";

export interface BarPaletteColor {
  name: string;
  hex: string;
}

/**
 * The automatic palette, in the order the cards hand it out: neighbouring bars do not clash.
 * src/public/pollCard.js holds the same list as RESULTS_PALETTE_ENTRIES; tests/bar-palette.test.ts keeps the two in step.
 */
export const RESULTS_PALETTE: readonly BarPaletteColor[] = [
  { name: "maroon", hex: "#880015" },
  { name: "blue", hex: "#0808FD" },
  { name: "darkslateblue", hex: "#1A539E" },
  { name: "cornflowerblue", hex: "#0579C7" },
  { name: "mediumorchid", hex: "#B045B0" },
  { name: "black", hex: "#000000" },
  { name: "darkslategray", hex: "#404040" },
  { name: "gray", hex: "#757575" },
  { name: "teal", hex: "#007A7E" },
  { name: "olive", hex: "#7B7924" },
  { name: "chocolate", hex: "#C75000" },
  { name: "peru", hex: "#AB6621" },
  { name: "olivedrab", hex: "#387000" }, // TWEAK91: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
  { name: "purple", hex: "#800080" },
  { name: "mediumvioletred", hex: "#C74389" }
];

/** The Yes and No colours (SEMANTIC_AFFIRMATIVE_COLOR and SEMANTIC_NEGATIVE_COLOR in pollCard.js). */
export const AFFIRMATIVE_COLOR: BarPaletteColor = { name: "darkgreen", hex: CROWDPOLL_GREEN };
export const NEGATIVE_COLOR: BarPaletteColor = { name: "red", hex: CROWDPOLL_RED };

/**
 * The Dark scheme's palette: entry i is drawn in Dark wherever entry i of RESULTS_PALETTE would be. Colours are
 * stored and checked as the Light hex; this list only tells the creator's picker what Dark voters see.
 * src/public/pollCard.js holds the same list as RESULTS_PALETTE_ENTRIES_DARK; tests/bar-palette.test.ts keeps the two in step.
 */
export const RESULTS_PALETTE_DARK: readonly BarPaletteColor[] = [
  { name: "maroon", hex: "#880015" },
  { name: "blue", hex: "#0808FD" },
  { name: "darkslateblue", hex: "#1A539E" },
  { name: "cornflowerblue", hex: "#0579C7" },
  { name: "mediumorchid", hex: "#B045B0" },
  { name: "black", hex: "#000000" },
  { name: "darkslategray", hex: "#404040" },
  { name: "gray", hex: "#757575" },
  { name: "teal", hex: "#007A7E" },
  { name: "olive", hex: "#7B7924" },
  { name: "chocolate", hex: "#C75000" },
  { name: "peru", hex: "#AB6621" },
  { name: "olivedrab", hex: "#387000" }, // TWEAK91: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
  { name: "purple", hex: "#800080" },
  { name: "mediumvioletred", hex: "#C74389" }
];

/** The Yes and No colours for DARK MODE (SEMANTIC_AFFIRMATIVE_COLOR_DARK and SEMANTIC_NEGATIVE_COLOR_DARK in pollCard.js). */
export const AFFIRMATIVE_COLOR_DARK: BarPaletteColor = { name: "forestgreen", hex: CROWDPOLL_GREEN };
export const NEGATIVE_COLOR_DARK: BarPaletteColor = { name: "red", hex: CROWDPOLL_RED };


/** The creator's palette: the Yes and No colours, then the automatic palette. */
export const BAR_PALETTE: readonly BarPaletteColor[] = [AFFIRMATIVE_COLOR, NEGATIVE_COLOR, ...RESULTS_PALETTE];

/** The creator's palette in Dark, entry for entry. */
export const BAR_PALETTE_DARK: readonly BarPaletteColor[] = [AFFIRMATIVE_COLOR_DARK, NEGATIVE_COLOR_DARK, ...RESULTS_PALETTE_DARK];

/** The creator's palette as sent to the browser: each colour with the hex it is drawn as in Dark. */
export const SERVED_BAR_PALETTE: readonly (BarPaletteColor & { darkHex: string })[] =
  BAR_PALETTE.map((c, i) => ({ ...c, darkHex: BAR_PALETTE_DARK[i]?.hex ?? c.hex }));

const SIX_DIGIT_HEX = /^#[0-9A-Fa-f]{6}$/;

export function normalizeColor(value: unknown): string | undefined {
  return typeof value === "string" && SIX_DIGIT_HEX.test(value) ? value.toUpperCase() : undefined;
}

export function isPaletteColor(value: unknown): boolean {
  const hex = normalizeColor(value);
  return hex !== undefined && BAR_PALETTE.some((c) => c.hex === hex);
}
