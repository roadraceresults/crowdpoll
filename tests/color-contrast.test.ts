/**
 * devScripts/COLOR-CONTRAST.md is this test's data: every Frozen colours row keeps its values and every
 * Required pairs row reaches its minimum, in each scheme, with the colours m3-tokens.css sets.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { BAR_PALETTE, RESULTS_PALETTE } from "../src/polls/barPalette.js";
import * as brandColors from "../src/brandColors.js";

const root = path.resolve(".");
const publicDir = path.join(root, "src/public");
const read = (file: string) => readFileSync(file, "utf8");

type Scheme = "light" | "dark";
const SCHEMES: Scheme[] = ["light", "dark"];

const guideline = read(path.join(root, "devScripts", "COLOR-CONTRAST.md"));
const tokens = read(path.join(publicDir, "m3-tokens.css"));
const pollCardScript = read(path.join(publicDir, "pollCard.js"));

// ---------- The guideline's tables ----------

function sectionOf(markdown: string, heading: string): string {
  const start = markdown.indexOf(`\n## ${heading}\n`);
  if (start < 0) throw new Error(`COLOR-CONTRAST.md has no "## ${heading}" section`);
  const next = markdown.indexOf("\n## ", start + 1);
  return markdown.slice(start, next < 0 ? undefined : next);
}

function tableRows(section: string, header: string[]): string[][] {
  const lines = section.split("\n").map((line) => line.trim()).filter((line) => line.startsWith("|"));
  const cells = (line: string) => line.slice(1, -1).split("|").map((cell) => cell.trim());
  const at = lines.findIndex((line) => cells(line).join("|") === header.join("|"));
  if (at < 0) throw new Error(`no table headed ${header.join(" | ")}`);
  return lines.slice(at + 2).map(cells);
}

const unquote = (cell: string) => cell.replace(/^`|`$/g, "");

const frozen = tableRows(sectionOf(guideline, "Frozen colours"), ["Role", "Light", "Dark"])
  .map(([role, light, dark]) => ({ role: unquote(role!), light: unquote(light!).toUpperCase(), dark: unquote(dark!).toUpperCase() }));

interface Pair {
  foreground: string;
  background: string;
  min: number;
  below?: number;
  schemes: Scheme[];
  minimum: string;
}

function parseMinimum(cell: string): { min: number; below?: number } {
  const range = cell.match(/^([\d.]+)\s*–\s*<\s*([\d.]+)$/);
  if (range) return { min: Number(range[1]), below: Number(range[2]) };
  if (/^[\d.]+$/.test(cell)) return { min: Number(cell) };
  throw new Error(`unreadable minimum "${cell}"`);
}

function parseSchemes(cell: string): Scheme[] {
  if (cell === "both") return SCHEMES;
  if (cell === "light" || cell === "dark") return [cell];
  throw new Error(`unreadable schemes "${cell}"`);
}

const pairs: Pair[] = tableRows(sectionOf(guideline, "Required pairs"), ["Foreground", "Background", "Minimum", "Schemes", "Why"])
  .map(([foreground, background, minimum, schemes]) => ({
    foreground: unquote(foreground!),
    background: unquote(background!),
    ...parseMinimum(minimum!),
    schemes: parseSchemes(schemes!),
    minimum: minimum!
  }));

// ---------- Resolving a role per scheme, as the cascade does ----------

const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");

// Custom properties of every top-level block with exactly this selector, later blocks winning.
function propertiesOf(css: string, selector: string): Map<string, string> {
  const out = new Map<string, string>();
  const text = stripComments(css);
  let at = 0;
  for (;;) {
    at = text.indexOf(`\n${selector}{`, at);
    if (at < 0) return out;
    const body = text.slice(at + selector.length + 2, text.indexOf("\n}", at));
    for (const match of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out.set(match[1]!, match[2]!.trim());
    at += selector.length;
  }
}

const lightRoles = propertiesOf(tokens, ":root");
const lightAliases = propertiesOf(tokens, ':root:not([data-theme="dark"])');
const darkBlock = propertiesOf(tokens, ':root[data-theme="dark"]');
// The legacy palettes load after m3-tokens.css, so they outrank its plain :root at equal specificity.
const legacy = new Map([...propertiesOf(read(path.join(publicDir, "pollCard.css")), ":root"), ...propertiesOf(read(path.join(publicDir, "site.css")), ":root")]);

const cascade: Record<Scheme, Map<string, string>[]> = {
  light: [lightAliases, legacy, lightRoles],
  dark: [darkBlock, legacy, lightRoles]
};

function constantOf(name: string): string | undefined {
  return pollCardScript.match(new RegExp(`const ${name} = '(#[0-9A-Fa-f]{6})'`))?.[1]?.toUpperCase();
}

function resolve(role: string, scheme: Scheme, seen: string[] = []): string {
  if (!role.startsWith("--")) {
    const value = constantOf(role);
    if (!value) throw new Error(`${role} is not a colour constant in pollCard.js`);
    return value;
  }
  if (seen.includes(role)) throw new Error(`${scheme}: ${[...seen, role].join(" → ")} is circular`);
  const value = cascade[scheme].map((block) => block.get(role)).find((v) => v !== undefined);
  if (value === undefined) throw new Error(`${scheme}: ${role} is not set`);
  if (/^#[0-9A-Fa-f]{6}$/.test(value)) return value.toUpperCase();
  const alias = value.match(/^var\((--[\w-]+)\)$/);
  if (!alias) throw new Error(`${scheme}: ${role} is "${value}", neither a #RRGGBB colour nor a var()`);
  return resolve(alias[1]!, scheme, [...seen, role]);
}

// ---------- Contrast: https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio ----------

function luminance(hex: string): number {
  const channel = (i: number) => {
    const v = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

// ---------- Tests ----------

describe("COLOR-CONTRAST.md: frozen colours", () => {
  it("lists the frozen colours", () => {
    expect(frozen.length).toBeGreaterThan(0);
  });

  for (const row of frozen) {
    for (const scheme of SCHEMES) {
      it(`${scheme}: ${row.role} stays ${row[scheme]}`, () => {
        expect(resolve(row.role, scheme)).toBe(row[scheme]);
      });
    }
  }
});

describe("COLOR-CONTRAST.md: required pairs", () => {
  it("names only roles that resolve in their schemes", () => {
    for (const pair of pairs) {
      for (const scheme of pair.schemes) {
        expect(() => resolve(pair.foreground, scheme)).not.toThrow();
        expect(() => resolve(pair.background, scheme)).not.toThrow();
      }
    }
  });

  for (const pair of pairs) {
    for (const scheme of pair.schemes) {
      it(`${scheme}: ${pair.foreground} on ${pair.background} ≥ ${pair.minimum}`, () => {
        const foreground = resolve(pair.foreground, scheme);
        const background = resolve(pair.background, scheme);
        const ratio = contrast(foreground, background);
        const said = `${foreground} on ${background} is ${ratio.toFixed(2)}:1`;
        expect(ratio, said).toBeGreaterThanOrEqual(pair.min);
        if (pair.below !== undefined) expect(ratio, said).toBeLessThan(pair.below);
      });
    }
  }
});

// ---------- Result colours: the bars pollCard.js draws on the card ----------

interface BarColors { fill: string; track: string; inkOnTrack: string; inkOnFill: string; selectedFill: string }
type BarColorsOf = (hex: string) => Record<Scheme, BarColors>;

// The track tints m3-tokens.css sets, which pollCard.js reads once on load.
function trackTintToken(name: string): string {
  const match = new RegExp(`${name}:\\s*([0-9.]+%)\\s*;`).exec(tokens);
  if (!match) throw new Error(`${name} is not set in m3-tokens.css`);
  return match[1]!;
}
const TRACK_TINTS = { light: trackTintToken("--bar-track-tint"), dark: trackTintToken("--bar-track-tint-dark") };

// How far a track must stand from the card, per scheme, from m3-tokens.css (the house rule's value).
function trackContrastToken(name: string): number {
  const match = new RegExp(`${name}:\\s*([0-9.]+)\\s*;`).exec(tokens);
  if (!match) throw new Error(`${name} is not set in m3-tokens.css`);
  return Number(match[1]);
}
const TRACK_CONTRAST: Record<Scheme, number> = { light: trackContrastToken("--bar-track-contrast"), dark: trackContrastToken("--bar-track-contrast-dark") };

function loadBarColors(): BarColorsOf {
  const style = `<style>:root{ --bar-track-tint:${TRACK_TINTS.light}; --bar-track-tint-dark:${TRACK_TINTS.dark}; --bar-track-contrast:${TRACK_CONTRAST.light}; --bar-track-contrast-dark:${TRACK_CONTRAST.dark}; }</style>`;
  const { window } = new JSDOM(`<!doctype html><html><head>${style}</head><body></body></html>`, { url: "http://localhost/", runScripts: "outside-only", pretendToBeVisual: true });
  window.eval(pollCardScript);
  const read = (window as unknown as { barTrackTints: () => { light: number; dark: number; contrast: number; contrastDark: number } }).barTrackTints();
  if (Math.abs(read.light * 100 - parseFloat(TRACK_TINTS.light)) > 1e-9 || Math.abs(read.dark * 100 - parseFloat(TRACK_TINTS.dark)) > 1e-9
    || read.contrast !== TRACK_CONTRAST.light || read.contrastDark !== TRACK_CONTRAST.dark) {
    throw new Error(`pollCard.js read ${JSON.stringify(read)}, m3-tokens.css sets ${JSON.stringify({ ...TRACK_TINTS, contrast: TRACK_CONTRAST })}`);
  }
  const barColorsOf = (window as unknown as { barColorsOf: (hex: string) => { light: BarColors; dark: BarColors } }).barColorsOf;
  return (hex) => {
    const { light, dark } = barColorsOf(hex);
    return { light, dark };
  };
}

const paletteBlock = pollCardScript.slice(pollCardScript.indexOf("RESULTS_PALETTE_ENTRIES = ["));
const basePalette = (paletteBlock.slice(0, paletteBlock.indexOf("];")).match(/#[0-9A-Fa-f]{6}/g) ?? []).map((hex) => hex.toUpperCase());
const resultColors = [...new Set([
  ...basePalette,
  constantOf("SEMANTIC_AFFIRMATIVE_COLOR")!,
  constantOf("SEMANTIC_NEGATIVE_COLOR")!,
  ...BAR_PALETTE.map((c) => c.hex.toUpperCase()),
  "#000000", "#E0E0E0"
])];

// CIE76 colour difference over CIELAB (D65): https://en.wikipedia.org/wiki/Color_difference#CIE76
function labOf(hex: string): [number, number, number] {
  const linear = [0, 1, 2].map((i) => {
    const v = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  }) as [number, number, number];
  const [r, g, b] = linear;
  const xyz = [
    (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047,
    0.2126 * r + 0.7152 * g + 0.0722 * b,
    (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883
  ].map((t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116)) as [number, number, number];
  return [116 * xyz[1] - 16, 500 * (xyz[0] - xyz[1]), 200 * (xyz[1] - xyz[2])];
}

function deltaE(a: string, b: string): number {
  const [la, aa, ba] = labOf(a);
  const [lb, ab, bb] = labOf(b);
  return Math.hypot(la - lb, aa - ab, ba - bb);
}

const MIN_PALETTE_DELTA_E = 13;

// Hue in degrees and saturation, 0 to 1: https://www.w3.org/TR/css-color-4/#rgb-to-hsl
function hslOf(hex: string): [number, number] {
  const [r, g, b] = [0, 1, 2].map((i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  if (d === 0) return [0, 0];
  const saturation = d / (1 - Math.abs(2 * l - 1));
  const hue = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [hue * 60, saturation];
}

describe("COLOR-CONTRAST.md: result colours", () => {
  const barColorsOf = loadBarColors();

  it("draws each Light palette colour, Yes and No in Dark from their Dark twins, and any other colour from itself", () => {
    const { window } = new JSDOM("<!doctype html><html><head></head><body></body></html>", { url: "http://localhost/", runScripts: "outside-only", pretendToBeVisual: true });
    window.eval(pollCardScript);
    const darkTwinOf = (window as unknown as { PollCard: { darkTwinOf: (hex: string) => string } }).PollCard.darkTwinOf;
    const darkBlock = pollCardScript.slice(pollCardScript.indexOf("RESULTS_PALETTE_ENTRIES_DARK = ["));
    const darkPalette = (darkBlock.slice(0, darkBlock.indexOf("]")).match(/#[0-9A-Fa-f]{6}/g) ?? []).map((hex) => hex.toUpperCase());
    expect(darkPalette).toHaveLength(basePalette.length);
    basePalette.forEach((hex, i) => {
      expect(darkTwinOf(hex).toUpperCase(), hex).toBe(darkPalette[i]);
      expect(darkTwinOf(hex.toLowerCase()).toUpperCase(), hex).toBe(darkPalette[i]);
    });
    expect(darkTwinOf(constantOf("SEMANTIC_AFFIRMATIVE_COLOR")!).toUpperCase()).toBe(constantOf("SEMANTIC_AFFIRMATIVE_COLOR_DARK"));
    expect(darkTwinOf(constantOf("SEMANTIC_NEGATIVE_COLOR")!).toUpperCase()).toBe(constantOf("SEMANTIC_NEGATIVE_COLOR_DARK"));
    expect(darkTwinOf("#123456")).toBe("#123456");
    expect(readFileSync(path.resolve("src/public/lineGraph.js"), "utf8")).toContain("window.PollCard.darkTwinOf(stored)");
  });

  it("draws the Dark colours lightened to 3:1 on the Dark card, where white no longer reaches 4.5:1, so with black text, as on mediumspringgreen", () => {
    // Light colour → its Dark twin, lightened where it was under 3:1 on the Dark card (#707070); white text, once
    // listed for these, falls below 4.5:1 on them, so they take black.
    const blackInDark: Record<string, string> = {
      "#006120": "#00EB4C", "#EC0606": "#FDB9B9", "#0808FD": "#A8CEFF",
      "#B045B0": "#EDBAED", "#C75000": "#FFBB8F", "#7B7924": "#89E600"
    };
    for (const [light, dark] of Object.entries(blackInDark)) {
      const drawn = barColorsOf(light).dark;
      expect(drawn.fill.toUpperCase(), light).toBe(dark);
      expect(drawn.inkOnFill.toUpperCase(), light).toBe("#000000");
    }
    // On the mid-grey #707070 card a deep twin already stands 3:1 (black 4.24:1), so it is drawn as it is, with white text.
    const deepInDark: Record<string, string> = { "#880015": "#500010", "#1A539E": "#0A1E58", "#000000": "#000000", "#800080": "#3A0A5A" };
    for (const [light, dark] of Object.entries(deepInDark)) {
      const drawn = barColorsOf(light).dark;
      expect(drawn.fill.toUpperCase(), light).toBe(dark);
      expect(drawn.inkOnFill.toUpperCase(), light).toBe("#FFFFFF");
    }
    const teal = barColorsOf("#007A7E").dark;
    expect(teal.fill.toUpperCase()).toBe("#02F2A4");
    expect(teal.inkOnFill.toUpperCase()).toBe("#000000");
  });

  it("draws white text on No and olive in Light, both darkened for it", () => {
    for (const hex of ["#EC0606", "#7B7924"]) {
      const drawn = barColorsOf(hex).light;
      expect(drawn.fill.toUpperCase(), hex).toBe(hex);
      expect(drawn.inkOnFill.toUpperCase(), hex).toBe("#FFFFFF");
    }
    expect(constantOf("SEMANTIC_NEGATIVE_COLOR")).toBe("#EC0606");
    expect(RESULTS_PALETTE.find((c) => c.name === "olive")?.hex).toBe("#7B7924");
  });

  it("covers the base palette, Yes/No and the creator swatches", () => {
    expect(basePalette).toEqual(RESULTS_PALETTE.map((c) => c.hex.toUpperCase()));
    // The fifteen base colours, Yes, No and the grey #E0E0E0 (the creator's swatches are the base colours, Yes and No).
    expect(resultColors).toHaveLength(basePalette.length + 3);
  });

  for (const scheme of SCHEMES) {
    for (const hex of resultColors) {
      it(`${scheme}: ${hex} draws a fill ≥ 3, a track ≥ ${TRACK_CONTRAST[scheme]}, ink ≥ 7 on the track and ≥ 4.5 on the fill`, () => {
        const card = resolve("--paper-raised", scheme);
        const { fill, track, inkOnTrack, inkOnFill } = barColorsOf(hex)[scheme];
        expect(contrast(fill, card), `fill ${fill} on card ${card}`).toBeGreaterThanOrEqual(3);
        expect(contrast(track, card), `track ${track} on card ${card}`).toBeGreaterThanOrEqual(TRACK_CONTRAST[scheme]);
        expect(contrast(inkOnTrack, track), `ink ${inkOnTrack} on track ${track}`).toBeGreaterThanOrEqual(7);
        expect(contrast(inkOnFill, fill), `ink ${inkOnFill} on fill ${fill}`).toBeGreaterThanOrEqual(4.5);
      });
    }

    for (const hex of resultColors) {
      it(`${scheme}: ${hex} draws a selected ballot row of its own hue with white text at 4.5 or more`, () => {
        const { fill, selectedFill } = barColorsOf(hex)[scheme];
        expect(contrast("#FFFFFF", selectedFill), `white on ${selectedFill}`).toBeGreaterThanOrEqual(4.5);
        if (contrast("#FFFFFF", fill) >= 4.5) expect(selectedFill.toUpperCase()).toBe(fill.toUpperCase());
        const [hue, saturation] = hslOf(fill);
        if (saturation > 0.05) expect(Math.abs(hslOf(selectedFill)[0] - hue), `${fill} → ${selectedFill}`).toBeLessThanOrEqual(3);
      });
    }

    it(`${scheme}: a selected ballot row's label and mark are white`, () => {
      expect(resolve("--crowdpoll-on-selected-choice", scheme)).toBe("#FFFFFF");
    });

    it(`${scheme}: no two base palette colours, as drawn, are closer than ΔE ${MIN_PALETTE_DELTA_E}`, () => {
      const drawn = basePalette.map((hex) => ({ hex, fill: barColorsOf(hex)[scheme].fill }));
      for (const [i, a] of drawn.entries()) {
        for (const b of drawn.slice(i + 1)) {
          expect(deltaE(a.fill, b.fill), `${a.hex} (${a.fill}) and ${b.hex} (${b.fill})`).toBeGreaterThanOrEqual(MIN_PALETTE_DELTA_E);
        }
      }
    });
  }
});

describe("CrowdPoll green shades", () => {
  const PERCENTS = [5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  const serverShade = (n: number) => (brandColors as Record<string, string>)[`CROWDPOLL_GREEN_${n}_PERCENT`];

  it("defines each shade once in m3-tokens.css, as src/brandColors.ts holds it", () => {
    for (const n of PERCENTS) {
      const name = `--crowdpoll-green-${n}-percent`;
      expect(tokens.match(new RegExp(`${name}:`, "g")), name).toHaveLength(1);
      expect(resolve(name, "light"), name).toBe(serverShade(n));
      expect(resolve(name, "dark"), name).toBe(serverShade(n));
    }
    const tans = ["DARK", "MEDIUM", "LIGHT"].map((tone) => `CROWDPOLL_TAN_${tone}`);
    expect(Object.keys(brandColors).sort()).toEqual([...PERCENTS.map((n) => `CROWDPOLL_GREEN_${n}_PERCENT`), ...tans, "CROWDPOLL_RED", "CROWDPOLL_GREEN"].sort());
  });

  it("spells a shade's hex only where it is defined", () => {
    const hexes = PERCENTS.map(serverShade).map((hex) => hex!.toUpperCase());
    const sheets = readdirSync(publicDir).filter((name) => name.endsWith(".css"));
    for (const name of sheets) {
      const lines = stripComments(read(path.join(publicDir, name))).split(/\r?\n/);
      for (const line of lines) {
        if (name === "m3-tokens.css" && /^\s*--crowdpoll-green-\d+-percent:/.test(line)) continue;
        for (const hex of hexes) expect(line.toUpperCase(), `${name}: ${line.trim()}`).not.toContain(hex);
      }
    }
    expect(read(path.join(root, "src/email/templates.ts")).toUpperCase()).not.toMatch(new RegExp(hexes.join("|")));
  });

  it("defines each CrowdPoll tan once in m3-tokens.css, as src/brandColors.ts holds it, and spells its hex nowhere else", () => {
    const tans = { dark: brandColors.CROWDPOLL_TAN_DARK, medium: brandColors.CROWDPOLL_TAN_MEDIUM, light: brandColors.CROWDPOLL_TAN_LIGHT };
    expect(Object.values(tans)).toEqual(["#7A6226", "#DEB345", "#FFCD50"]);
    for (const [tone, hex] of Object.entries(tans)) {
      const name = `--crowdpoll-tan-${tone}`;
      expect(tokens.match(new RegExp(`${name}:`, "g")), name).toHaveLength(1);
      expect(resolve(name, "light"), name).toBe(hex);
      expect(resolve(name, "dark"), name).toBe(hex);
    }
    const hexes = Object.values(tans).map((hex) => hex.toUpperCase());
    for (const name of readdirSync(publicDir).filter((file) => file.endsWith(".css"))) {
      for (const line of stripComments(read(path.join(publicDir, name))).split(/\r?\n/)) {
        if (name === "m3-tokens.css" && /^\s*--crowdpoll-tan-(dark|medium|light):/.test(line)) continue;
        for (const hex of hexes) expect(line.toUpperCase(), `${name}: ${line.trim()}`).not.toContain(hex);
      }
    }
  });

  it("defines CrowdPoll red and green once, as the server holds them, and every stylesheet names them", () => {
    expect([brandColors.CROWDPOLL_RED, brandColors.CROWDPOLL_GREEN]).toEqual(["#EC0606", "#006120"]);
    for (const [name, hex] of [["--crowdpoll-red", brandColors.CROWDPOLL_RED], ["--crowdpoll-green", brandColors.CROWDPOLL_GREEN]] as const) {
      expect(tokens.match(new RegExp(`${name}:`, "g")), name).toHaveLength(1);
      expect(resolve(name, "light"), name).toBe(hex);
      expect(resolve(name, "dark"), name).toBe(hex);
    }
    expect(resolve("--md-sys-color-error", "light")).toBe(brandColors.CROWDPOLL_RED);
    for (const name of readdirSync(publicDir).filter((file) => file.endsWith(".css"))) {
      for (const line of stripComments(read(path.join(publicDir, name))).split(/\r?\n/)) {
        if (name === "m3-tokens.css" && /^\s*--crowdpoll-(red|green):/.test(line)) continue;
        expect(line, `${name}: ${line.trim()}`).not.toMatch(/(?<!=")#(EC0606|006120)\b/i);
        expect(line, `${name}: ${line.trim()}`).not.toMatch(/#(BA1A1A|B0242E|B3261E|FA706E)\b/i);
      }
    }
    expect(constantOf("SEMANTIC_NEGATIVE_COLOR")).toBe(brandColors.CROWDPOLL_RED);
    expect(constantOf("SEMANTIC_NEGATIVE_COLOR_DARK")).toBe(brandColors.CROWDPOLL_RED);
    expect(constantOf("SEMANTIC_AFFIRMATIVE_COLOR")).toBe(brandColors.CROWDPOLL_GREEN);
    for (const file of ["favicon.svg", "og-logo.svg"]) {
      const svg = read(path.join(publicDir, file));
      expect(svg, file).toContain(`fill="${brandColors.CROWDPOLL_RED}"`);
      expect(svg, file).toContain(`fill="${brandColors.CROWDPOLL_GREEN}"`);
    }
    const header = read(path.join(publicDir, "header-tab-bar-m3.css"));
    expect(header).toContain('.brand svg [fill="#EC0606" i]{ fill:var(--crowdpoll-red); }');
    expect(header).toContain('.brand svg [fill="#006120" i]{ fill:var(--crowdpoll-green); }');
  });

  it("draws the invitee chips in the tans, each label 4.5:1 from its chip in both schemes", () => {
    const sheet = read(path.join(publicDir, "admin-card-m3.css"));
    const expected = { Invited: ["--crowdpoll-tan-dark", "#FFFFFF"], Accepted: ["--crowdpoll-tan-medium", "#000000"], Voted: ["--crowdpoll-tan-light", "#000000"] };
    for (const [status, [tan, ink]] of Object.entries(expected)) {
      const rule = sheet.match(new RegExp(`\\.invitee-chip\\[data-status="${status}"\\]\\{([^}]*)\\}`))?.[1] ?? "";
      expect(rule, status).toContain(`background:var(${tan});`);
      expect(rule, status).toContain(`color:${ink};`);
      for (const scheme of SCHEMES) {
        const ratio = contrast(ink!, resolve(tan!, scheme));
        expect(ratio, `${scheme} ${status}: ${ink} on ${tan} is ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("draws the card-shell badge in primary with on-primary, its icon 3:1 or more in both schemes", () => {
    const sheet = read(path.join(publicDir, "card-shell-m3.css"));
    const rule = sheet.slice(sheet.indexOf(".card-shell-badge{"), sheet.indexOf("}", sheet.indexOf(".card-shell-badge{")));
    expect(rule).toContain("background:var(--crowdpoll-color-control);");
    expect(rule).toContain("color:var(--crowdpoll-color-on-control);");
    for (const scheme of SCHEMES) {
      const ratio = contrast(resolve("--crowdpoll-color-on-control", scheme), resolve("--crowdpoll-color-control", scheme));
      expect(ratio, `${scheme}: on-primary on primary is ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(3);
    }
  });

  it("names the site's own primary and alternate control colours --crowdpoll-color-*, not as Material 3 roles", () => {
    for (const name of readdirSync(publicDir).filter((file) => /\.(css|js|html)$/.test(file))) {
      const text = read(path.join(publicDir, name));
      expect(text, name).not.toMatch(/--md-sys-color-(on-)?primary(?![\w-])/);
      expect(text, name).not.toMatch(/--md-sys-color-(on-)?primary-container/);
      expect(text, name).not.toMatch(/--md-color-/);
      expect(text, name).not.toMatch(/--crowdpoll-color-(on-)?primary(?![\w-])/);
    }
    for (const name of ["--crowdpoll-color-control", "--crowdpoll-color-on-control", "--crowdpoll-color-alternate-control", "--crowdpoll-color-on-alternate-control"]) {
      expect(tokens.match(new RegExp(`${name}:`, "g")), name).toHaveLength(2);
    }
  });

  it("colours an inactive tab the 100% green in Light and the 50% green in Dark, 4.5:1 on its Tab Bar", () => {
    expect(resolve("--tab-text", "light")).toBe(brandColors.CROWDPOLL_GREEN_100_PERCENT);
    expect(resolve("--tab-text", "dark")).toBe(brandColors.CROWDPOLL_GREEN_50_PERCENT);
    for (const scheme of SCHEMES) {
      expect(contrast(resolve("--tab-text", scheme), resolve("--tab-bar-background", scheme)), scheme).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("paints the header with --header-paper in both schemes: no --header-background", () => {
    expect(resolve("--header-paper", "light")).toBe("#FFFFFF");
    expect(resolve("--header-paper", "dark")).toBe(resolve("--paper", "dark"));
    for (const name of readdirSync(publicDir).filter((file) => /\.(css|js|html)$/.test(file))) {
      expect(read(path.join(publicDir, name)), name).not.toContain("--header-background");
    }
  });

  it("draws the Tab Bar's Refresh button as a light control in both schemes, with no tokens of its own", () => {
    expect(tokens).not.toMatch(/--tab-refresh-(background|icon)/);
    const bar = read(path.join(publicDir, "header-tab-bar-m3.css"));
    const rule = bar.match(/\.tab-bar-wrap \.tab-refresh--icon\{[^}]*\}/)?.[0] ?? bar.match(/\.tab-refresh--icon\{[^}]*\}/)?.[0] ?? "";
    expect(rule).toContain("background:var(--crowdpoll-color-light-control);");
    expect(rule).toContain("color:var(--crowdpoll-color-on-light-control);");
  });

  it("lifts a Dark card to #707070, with the border, lift edge and result surface that go with it", () => {
    expect(resolve("--paper-raised", "dark")).toBe("#707070");
    expect(resolve("--line", "dark")).toBe("#454E46");
    expect(resolve("--card-lift-edge", "dark")).toBe("#B5D3FF");
    expect(resolve("--card-lift-edge", "light")).toBe("#455163");
    // pollCard.js derives the Dark bar fills, tracks and graph lines against the Dark card.
    expect(constantOf("RESULTS_DARK_SURFACE")).toBe(resolve("--paper-raised", "dark"));
  });

  it("names the text colour --md-sys-color-on-surface everywhere: no sheet sets or reads --ink", () => {
    for (const name of readdirSync(publicDir).filter((file) => /\.(css|js|html)$/.test(file))) {
      expect(read(path.join(publicDir, name)), name).not.toMatch(/--ink(?![\w-])/);
    }
  });

  it("draws the cookie banner black with white text in Light, white with black text in Dark, Body Large above 640px", () => {
    const header = read(path.join(publicDir, "header-tab-bar-m3.css"));
    expect([resolve("--cookie-banner-background", "light"), resolve("--on-cookie-banner", "light")]).toEqual(["#000000", "#FFFFFF"]);
    expect([resolve("--cookie-banner-background", "dark"), resolve("--on-cookie-banner", "dark")]).toEqual(["#FFFFFF", "#000000"]);
    // The banner's rule comes in two parts, its M3 shape and then its colours; read them together.
    const banner = [...header.matchAll(/\n#cookie-banner\{[^}]*\}/g)].map((m) => m[0]).join("");
    expect(banner).toContain("background:var(--cookie-banner-background);");
    expect(banner).toContain("color:var(--on-cookie-banner);");
    expect(header).toContain("#cookie-banner a{ color:var(--on-cookie-banner); }");
    expect(header).toMatch(/#cookie-banner button\{[^}]*text-decoration:underline;/);
    expect(header).toMatch(/@media \(min-width:641px\)\{\s*#cookie-banner,\s*#cookie-banner button\{\s*font-size:var\(--md-sys-typescale-body-large-size\);/);
  });

  it("draws the cookie banner's button and the snackbar's sand in the light tan, the 100% green in Dark", () => {
    const header = read(path.join(publicDir, "header-tab-bar-m3.css"));
    const snackbar = read(path.join(publicDir, "snackbar-m3.css"));
    expect(header).toMatch(/#cookie-banner button\{[^}]*color:var\(--crowdpoll-color-alternate-control\);/);
    expect(header).toContain(':root[data-theme="dark"] #cookie-banner button{ color:var(--crowdpoll-color-control); }');
    expect(snackbar).toContain(".m3-snackbar-hourglass .hourglass-part{ fill:var(--crowdpoll-color-alternate-control); }");
    expect(snackbar).toContain(':root[data-theme="dark"] .m3-snackbar-hourglass .hourglass-part{ fill:var(--crowdpoll-color-control); }');
    for (const name of readdirSync(publicDir).filter((file) => /\.(css|js|html)$/.test(file))) {
      expect(read(path.join(publicDir, name)), name).not.toContain("--md-sys-color-inverse-primary");
    }
  });

  it("draws every other admin result, and an open one, in the 30% green with black text in both schemes", () => {
    for (const scheme of SCHEMES) {
      expect(resolve("--admin-row-alternate", scheme), scheme).toBe(brandColors.CROWDPOLL_GREEN_30_PERCENT);
      expect(resolve("--on-admin-row-alternate", scheme), scheme).toBe("#000000");
    }
  });

  it("fills the tinted areas with one light control colour, its text on-light-control, and sets no surface container", () => {
    for (const name of readdirSync(publicDir).filter((file) => /\.(css|js|html)$/.test(file))) {
      expect(read(path.join(publicDir, name)), name).not.toMatch(/--md-sys-color-surface-container/);
    }
    expect(resolve("--crowdpoll-color-light-control", "light")).toBe(brandColors.CROWDPOLL_GREEN_10_PERCENT);
    expect(resolve("--crowdpoll-color-on-light-control", "light")).toBe(brandColors.CROWDPOLL_GREEN_100_PERCENT);
    expect(resolve("--crowdpoll-color-light-control", "dark")).toBe("#1C211D");
    expect(resolve("--crowdpoll-color-on-light-control", "dark")).toBe(brandColors.CROWDPOLL_GREEN_20_PERCENT);
    for (const scheme of SCHEMES) {
      const ratio = contrast(resolve("--crowdpoll-color-on-light-control", scheme), resolve("--crowdpoll-color-light-control", scheme));
      expect(ratio, `${scheme}: on-light-control on light-control is ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
    }
    // A bar's track and Dark's unselected ballot row keep their own shades: the 10% green would not stand from the card.
    expect(resolve("--track", "light")).toBe(brandColors.CROWDPOLL_GREEN_20_PERCENT);
    expect(resolve("--track", "dark")).toBe("#313631");
    expect(resolve("--choice-unselected", "dark")).toBe("#313631");
    const sheets = readdirSync(publicDir).filter((file) => file.endsWith(".css") && file !== "m3-tokens.css");
    for (const name of sheets) {
      for (const [, selector, body] of read(path.join(publicDir, name)).matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
        if (!/background:var\(--crowdpoll-color-light-control\)/.test(body!) || selector!.includes(".m3-switch")) continue;
        expect(body, name).toContain("color:var(--crowdpoll-color-on-light-control)");
      }
    }
  });

  it("sets no tertiary roles, which nothing reads", () => {
    expect(tokens).not.toMatch(/--md-sys-color-(on-)?tertiary/);
    for (const name of readdirSync(publicDir).filter((file) => /\.(css|js)$/.test(file))) {
      expect(read(path.join(publicDir, name)), name).not.toMatch(/--md-sys-color-(on-)?tertiary/);
    }
  });

  it("fills the admin page's buttons with the light tan and black text, and leaves its state controls green", () => {
    const card = read(path.join(publicDir, "admin-card-m3.css"));
    const search = read(path.join(publicDir, "admin-search-m3.css"));
    const body = (sheet: string, selector: string) => {
      const at = sheet.indexOf(`${selector}{`);
      expect(at, selector).toBeGreaterThanOrEqual(0);
      return sheet.slice(at, sheet.indexOf("}", at));
    };
    for (const [sheet, selector] of [
      [card, ".poll-admin-card :is(.m3-filled-btn, .btn-header-primary)"],
      [card, ".poll-admin-card .invitees-invite-btn"],
      [search, ".admin-search .admin-search-btn"]
    ] as const) {
      expect(body(sheet, selector), selector).toContain("background:var(--crowdpoll-tan-light);");
      expect(body(sheet, selector), selector).toContain("color:#000000;");
    }
    expect(body(card, ".poll-admin-card :is(.m3-filled-btn, .btn-header-primary):hover")).toContain("background:var(--crowdpoll-tan-light);");
    for (const scheme of SCHEMES) {
      const ratio = contrast("#000000", resolve("--crowdpoll-tan-light", scheme));
      expect(ratio, `${scheme}: black on the light tan is ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
    }
    expect(body(card, ".poll-admin-card .is-complete .wizard-step-circle")).toContain("background:var(--crowdpoll-color-control);");
    expect(body(card, ".poll-admin-card .is-incomplete .wizard-step-circle")).toContain("color:var(--crowdpoll-color-control);");
    expect(body(card, ".poll-admin-card :is(.is-complete, .is-incomplete) .wizard-step-label")).toContain("color:var(--crowdpoll-color-control);");
    expect(body(card, ".poll-admin-card .m3-switch:checked")).toContain("background:var(--crowdpoll-color-control);");
    expect(body(search, ".admin-search .admin-checkbox input:checked")).toContain("background:var(--crowdpoll-color-control);");
  });

  it("names the shades in the legacy palettes: line and track 20%, and no --moss or --moss-dark", () => {
    for (const name of ["pollCard.css", "site.css", "tabs.css", "m3-tokens.css"]) {
      expect(read(path.join(publicDir, name)), name).not.toMatch(/--moss(-dark)?[:)]/);
    }
    expect(read(path.join(publicDir, "site.css"))).toContain(".btn-header-primary:hover{ background:var(--crowdpoll-green-100-percent); }");
    // The third is the open Tab Bar group button (tweaks 142-250).
    expect(read(path.join(publicDir, "tabs.css")).match(/color:var\(--crowdpoll-green-100-percent\);/g)).toHaveLength(3);
    const site = read(path.join(publicDir, "site.css"));
    expect(site).toMatch(/\.card-shell-body :focus-visible\{\s*outline:3px solid var\(--crowdpoll-color-control\);/);
    expect(site).toMatch(/\.maximize-btn:focus-visible\{[^}]*outline:3px solid var\(--crowdpoll-color-control\);/);
    for (const name of ["pollCard.css", "site.css", "tabs.css"]) {
      const sheet = read(path.join(publicDir, name));
      expect(sheet, name).toMatch(/--line:var\(--crowdpoll-green-20-percent\);/);
      expect(sheet, name).not.toMatch(/#3D5A46|#2C4234|#D8DCD3|#DDE1D6/i);
    }
    expect(read(path.join(publicDir, "pollCard.css"))).toMatch(/--track:var\(--crowdpoll-green-20-percent\);/);
  });

  it("names the shades in the roles that use them", () => {
    expect(resolve("--crowdpoll-color-control", "light")).toBe(brandColors.CROWDPOLL_GREEN_100_PERCENT);
    expect(tokens).toContain("--crowdpoll-color-control:var(--crowdpoll-green-100-percent);");
    expect(tokens).not.toContain("--icon-button-background");
    const lightRole = (role: string) => resolve(`--md-sys-color-${role}`, "light");
    expect(resolve("--crowdpoll-color-alternate-control", "light")).toBe(brandColors.CROWDPOLL_TAN_LIGHT);
    expect(resolve("--crowdpoll-color-on-alternate-control", "light")).toBe("#000000");
    // TWEAK106: the medium and dark tan controls, the same in both schemes.
    for (const scheme of ["light", "dark"] as const) {
      expect(resolve("--crowdpoll-color-alternate-control-medium", scheme)).toBe(brandColors.CROWDPOLL_TAN_MEDIUM);
      expect(resolve("--crowdpoll-color-on-alternate-control-medium", scheme)).toBe("#000000");
      expect(resolve("--crowdpoll-color-alternate-control-dark", scheme)).toBe(brandColors.CROWDPOLL_TAN_DARK);
      expect(resolve("--crowdpoll-color-on-alternate-control-dark", scheme)).toBe("#FFFFFF");
    }
    for (const role of ["on-surface-variant"]) {
      expect(lightRole(role), role).toBe(brandColors.CROWDPOLL_GREEN_100_PERCENT);
    }
    expect(tokens).not.toContain("--md-sys-color-inverse-primary");
    expect(lightRole("on-surface")).toBe("#000000");
    expect(tokens).toContain("--md-sys-color-on-surface:#FFFFFF;");
    const darkRole = (role: string) => resolve(role, "dark");
    expect(tokens).not.toMatch(/--md-sys-color-(on-)?secondary/);
    for (const role of ["--crowdpoll-color-control"]) {
      expect(darkRole(role), role).toBe(brandColors.CROWDPOLL_GREEN_100_PERCENT);
    }
    expect(darkRole("--crowdpoll-color-alternate-control")).toBe(brandColors.CROWDPOLL_TAN_LIGHT);
    expect(darkRole("--crowdpoll-color-on-alternate-control")).toBe("#000000");
    // TWEAK113: a result bar's edge is black in Dark and not set in Light.
    expect(darkRole("--result-edge")).toBe("#000000");
    expect(() => resolve("--result-edge", "light")).toThrow();
    expect(darkRole("--md-sys-color-outline-variant")).toBe(brandColors.CROWDPOLL_GREEN_90_PERCENT);
    expect(lightRole("inverse-surface")).toBe("#000000");
  });
});
