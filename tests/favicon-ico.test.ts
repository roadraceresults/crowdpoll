import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { EMAIL_BRAND_HEIGHT, EMAIL_BRAND_WIDTH, headerSvg, topLeftAlpha } from "../devScripts/favicon-ico.js";

const emailLogo = () => readFileSync(path.resolve("src/public/email-logo.png"));

describe("The email logo", () => {
  it("is 168 × 168 px, 56 px at 3x", () => {
    const png = emailLogo();
    expect(png.readUInt32BE(16)).toBe(168);
    expect(png.readUInt32BE(20)).toBe(168);
  });

  it("has a transparent background", () => {
    expect(topLeftAlpha(emailLogo())).toBe(0);
  });

  it("refuses a PNG without an alpha channel", () => {
    const opaquePreview = readFileSync(path.resolve("src/public/og-image.png"));
    expect(() => topLeftAlpha(opaquePreview)).toThrow("The email logo is not an 8-bit RGBA PNG");
  });
});

// TWEAK191: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("The emails' brand", () => {
  const brand = () => readFileSync(path.resolve("src/public/email-brand.png"));

  it("is 702 × 120 px, 234 × 40 at 3x, on a transparent background", () => {
    expect([EMAIL_BRAND_WIDTH, EMAIL_BRAND_HEIGHT]).toEqual([234, 40]);
    const png = brand();
    expect(png.readUInt32BE(16)).toBe(702);
    expect(png.readUInt32BE(20)).toBe(120);
    expect(topLeftAlpha(png)).toBe(0);
  });

  it("is drawn from the site header's logo and wordmark", () => {
    const appJs = readFileSync(path.resolve("src/public/app.js"), "utf8");
    expect(headerSvg(appJs, "brand-logo")).toMatch(/^<svg class="brand-logo"[\s\S]*<\/svg>$/);
    expect(headerSvg(appJs, "brand-wordmark")).toContain('viewBox="0 0 1385 269"');
    expect(() => headerSvg("", "brand-logo")).toThrow('app.js has no <svg class="brand-logo">');
  });
});
