/**
 * PollCard.lineColorOn in jsdom: every automatic, Yes/No and manual colour,
 * on the light and the dark surface, reaches 3:1 non-text contrast, keeps its
 * hue and saturation, and is returned unchanged when it already reaches 3:1.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { startTestContext, type TestContext } from "./helpers/setup.js";
import { openPage, type BrowserPage } from "./helpers/browser.js";
import { BAR_PALETTE } from "../src/polls/barPalette.js";

const LIGHT = "#FFFFFF";
const DARK = "#707070"; // the Dark card (devScripts/COLOR-CONTRAST.md)

let ctx: TestContext;
let page: BrowserPage;
let colors: string[] = [];

type LineColorOn = (hex: string, surface: string | null) => string;
const lineColorOn = (hex: string, surface: string | null) =>
  (page.window as unknown as { PollCard: { lineColorOn: LineColorOn } }).PollCard.lineColorOn(hex, surface);

beforeAll(async () => {
  ctx = await startTestContext();
  const script = (await request(ctx.app).get("/pollCard.js")).text;
  const block = script.slice(script.indexOf("RESULTS_PALETTE_ENTRIES = ["));
  const automatic = (block.slice(0, block.indexOf("];")).match(/#[0-9A-Fa-f]{6}/g) ?? []).map((hex) => hex.toUpperCase());
  const manual = BAR_PALETTE.map((entry) => entry.hex.toUpperCase());
  colors = [...new Set([...automatic, "#006120", "#EC0606", ...manual])];
  page = await openPage(ctx, "index.html");
});

afterAll(async () => {
  page?.close();
  await ctx.stop();
});

// Relative luminance and contrast ratio as WCAG defines them: https://www.w3.org/TR/WCAG21/#dfn-contrast-ratio
function luminance(hex: string): number {
  const channel = (i: number) => {
    const v = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

function hueAndSaturation(hex: string): { h: number; s: number } {
  const [r, g, b] = [0, 1, 2].map((i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (!d) return { h: 0, s: 0 };
  const l = (max + min) / 2;
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s };
}

const hueDistance = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

describe("line colours on the graph's surface (C1)", () => {
  it("covers the automatic, Yes/No and manual colours", () => {
    // The creator's palette holds Yes, No and every automatic colour.
    expect(colors).toHaveLength(BAR_PALETTE.length);
  });

  for (const [name, surface] of [["light", LIGHT], ["dark", DARK]] as const) {
    it(`draws every colour at 3:1 or more on the ${name} surface, keeping its hue, and leaves a passing colour unchanged`, () => {
      for (const hex of colors) {
        const out = lineColorOn(hex, surface);
        expect(out, hex).toMatch(/^#[0-9A-F]{6}$/);
        expect(contrast(out, surface), hex).toBeGreaterThanOrEqual(3);
        if (contrast(hex, surface) >= 3) {
          expect(out, hex).toBe(hex);
          continue;
        }
        const before = hueAndSaturation(hex);
        const after = hueAndSaturation(out);
        if (before.s > 0) expect(hueDistance(before.h, after.h), hex).toBeLessThanOrEqual(1);
        // Rounding to #RRGGBB moves HSL saturation most for the palest shades, which the mid-grey Dark card asks for.
        expect(Math.abs(before.s - after.s), hex).toBeLessThanOrEqual(0.02);
      }
    });
  }

  it("shades to the nearest passing shade", () => {
    // Black already stands 4.24:1 on the mid-grey Dark card, so it is left as it is.
    expect(lineColorOn("#000000", DARK)).toBe("#000000");
    expect(lineColorOn("#880015", DARK)).toBe("#FFB8C3");
    expect(lineColorOn("#FFFF00", LIGHT)).toBe("#999900");
    expect(lineColorOn("#E0E0E0", LIGHT)).toBe("#949494");
  });

  it("draws each colour's line in its bar's fill, on the light and the dark card", () => {
    type BarColorsOf = (hex: string) => { light: { fill: string }; dark: { fill: string } };
    const barColorsOf = (page.window as unknown as { barColorsOf: BarColorsOf }).barColorsOf;
    const darkTwinOf = (page.window as unknown as { PollCard: { darkTwinOf: (hex: string) => string } }).PollCard.darkTwinOf;
    for (const hex of colors) {
      expect(barColorsOf(hex).light.fill.toUpperCase(), hex).toBe(lineColorOn(hex, LIGHT).toUpperCase());
      // TWEAK28: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. In Dark the bar is Light's (DARK_BARS_AS_LIGHT); the Dark line stays its Dark twin's shade.
      expect(barColorsOf(hex).dark.fill.toUpperCase(), hex).toBe(lineColorOn(hex, LIGHT).toUpperCase());
      expect(lineColorOn(darkTwinOf(hex), DARK), hex).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  it("returns the colour as given when there is no surface", () => {
    expect(lineColorOn("#0808fd", null)).toBe("#0808fd");
  });
});

// TWEAK26, TWEAK27: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. Two trial switches; TWEAK27's replaced TWEAK26's.
describe("the bar colour trials (TWEAK26, TWEAK27)", () => {
  it("draws Dark's bars as Light's while DARK_BARS_AS_LIGHT is true, and never both trials at once", () => {
    const source = readFileSync(path.resolve("src/public/pollCard.js"), "utf8");
    const switchOf = (name: string) => {
      const found = source.match(new RegExp(`const ${name} = (true|false);`));
      expect(found, name).not.toBeNull();
      return found![1] === "true";
    };
    const lightAsDark = switchOf("LIGHT_BARS_AS_DARK");
    const darkAsLight = switchOf("DARK_BARS_AS_LIGHT");
    expect(lightAsDark && darkAsLight).toBe(false);
    // TWEAK28: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. DARK_BARS_AS_LIGHT is kept on.
    expect(darkAsLight).toBe(true);
    if (!lightAsDark && !darkAsLight) return;
    type Drawn = { fill: string; track: string; inkOnTrack: string; inkOnFill: string; selectedFill: string };
    const barColorsOf = (page.window as unknown as { barColorsOf: (hex: string) => { light: Drawn; dark: Drawn } }).barColorsOf;
    for (const hex of ["#006120", "#EC0606", "#880015", "#757575", "#AB6621"]) {
      const { light, dark } = barColorsOf(hex);
      expect(dark, hex).toEqual(light);
      if (darkAsLight) expect(dark.fill.toUpperCase(), hex).toBe(lineColorOn(hex, LIGHT).toUpperCase());
    }
  });
});
