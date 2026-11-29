/**
 * Site Settings FR-011a: the M3 colour roles meet WCAG 2.2 AA contrast in both schemes, so every page built
 * from them does too. Reads the top-level `:root` blocks of m3-tokens.css, with `:root:not([data-theme="dark"])` for
 * Light and `:root[data-theme="dark"]` for Dark, and follows each role's var() chain to its colour.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(path.resolve("src/public/m3-tokens.css"), "utf8");

// The custom properties of the top-level blocks whose selector is one of `selectors`, later blocks winning.
function properties(selectors: string[]): Record<string, string> {
  const flat = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const props: Record<string, string> = {};
  let depth = 0;
  let start = 0;
  for (let i = 0; i < flat.length; i++) {
    if (flat[i] === "{") {
      if (depth === 0) {
        const selector = flat.slice(start, i).trim();
        const end = flat.indexOf("}", i);
        if (selectors.includes(selector)) {
          for (const [, name, value] of flat.slice(i + 1, end).matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) props[name!] = value!.trim();
        }
      }
      depth++;
    } else if (flat[i] === "}") {
      depth--;
      if (depth === 0) start = i + 1;
    }
  }
  return props;
}

// The colour roles of a scheme, each var() chain followed to its colour.
function block(scheme: "light" | "dark"): Record<string, string> {
  const props = properties([":root", scheme === "light" ? ':root:not([data-theme="dark"])' : ':root[data-theme="dark"]']);
  const resolve = (value: string, depth = 0): string | undefined => {
    const ref = /^var\((--[\w-]+)\)$/.exec(value);
    if (!ref) return /^#[0-9A-Fa-f]{6}$/.test(value) ? value : undefined;
    const next = props[ref[1]!];
    return next === undefined || depth > 20 ? undefined : resolve(next, depth + 1);
  };
  const roles: Record<string, string> = {};
  for (const [name, value] of Object.entries(props)) {
    const role = /^--md-sys-color-([a-z-]+)$/.exec(name);
    const hex = role && resolve(value);
    if (role && hex) roles[role[1]!] = hex;
  }
  return roles;
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

const TEXT_PAIRS: [string, string][] = [
  ["on-surface", "surface"],
  ["on-surface-variant", "surface"],
  ["on-error", "error"],
  ["error", "surface"],
  ["inverse-on-surface", "inverse-surface"]
];

const NON_TEXT_PAIRS: [string, string][] = [
  ["outline", "surface"]
];

describe.each([
  ["Light", "light"],
  ["Dark", "dark"]
] as const)("%s colour roles (FR-011a)", (_scheme, scheme) => {
  const roles = block(scheme);

  it.each(TEXT_PAIRS)("%s on %s reaches 4.5:1", (fg, bg) => {
    expect(roles[fg], fg).toBeDefined();
    expect(roles[bg], bg).toBeDefined();
    expect(contrast(roles[fg]!, roles[bg]!)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(NON_TEXT_PAIRS)("%s on %s reaches 3:1", (fg, bg) => {
    expect(contrast(roles[fg]!, roles[bg]!)).toBeGreaterThanOrEqual(3);
  });
});
