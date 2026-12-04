/**
 * Renders src/public/favicon.svg at 16, 32 and 48 px with a headless Chromium-based
 * browser and writes them, as PNG images, into src/public/favicon.ico; also writes a 168 px
 * src/public/email-logo.png for the email layout, rendered from src/public/og-logo.svg (the brand logo with its
 * speech bubble) at 56 px and 3x on a transparent background, refused when its size is wrong or its background is
 * not transparent, and the 1200 × 630 src/public/og-image.png the link previews carry, the same logo centred on white.
 * TWEAK191: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Also writes src/public/email-brand.png, the
 * site header's brand (its logo and its CrowdPoll™.vote wordmark, taken from app.js's header markup) at 234 × 40 px and
 * 3x on a transparent background, for the emails' header.
 * Rerun whenever favicon.svg, og-logo.svg or the header's brand changes; not part of `npm run build`.
 * Usage: npx tsx devScripts/favicon-ico.ts   (FAVICON_BROWSER overrides the Edge path)
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { inflateSync } from "node:zlib";

const SIZES = [16, 32, 48];
const SVG_PATH = path.resolve("src/public/favicon.svg");
const ICO_PATH = "src/public/favicon.ico";
const EMAIL_LOGO_SIZE = 56;
const EMAIL_LOGO_SCALE = 3;
const EMAIL_LOGO_PATH = "src/public/email-logo.png";
const OG_LOGO_PATH = path.resolve("src/public/og-logo.svg");
const APP_JS_PATH = path.resolve("src/public/app.js");
export const EMAIL_BRAND_WIDTH = 234;
export const EMAIL_BRAND_HEIGHT = 40;
const EMAIL_BRAND_SCALE = 3;
const EMAIL_BRAND_PATH = "src/public/email-brand.png";
const OG_IMAGE_PATH = "src/public/og-image.png";
const OG_IMAGE_WIDTH = 1200;
const OG_IMAGE_HEIGHT = 630;
const OG_IMAGE_FIGURE_HEIGHT = 480;
const OG_IMAGE_MAX_BYTES = 300_000;
const DEFAULT_BROWSER = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const ICO_HEADER_BYTES = 6;
const ICO_ENTRY_BYTES = 16;
const PNG_SIGNATURE_BYTES = 8;
const PNG_RGBA_COLOUR_TYPE = 6;
const FIRST_PIXEL_ALPHA_OFFSET = 4;

class FaviconError extends Error {}

function renderPng(browser: string, workDir: string, svgPath: string, size: number, scale = 1): Buffer {
  const pngPath = path.join(workDir, `${size}x${scale}.png`);
  try {
    execFileSync(
      browser,
      [
        "--headless",
        "--disable-gpu",
        "--hide-scrollbars",
        `--force-device-scale-factor=${scale}`,
        "--default-background-color=00000000",
        `--user-data-dir=${path.join(workDir, "profile")}`,
        `--window-size=${size},${size}`,
        `--screenshot=${pngPath}`,
        pathToFileURL(svgPath).href,
      ],
      { stdio: "ignore", timeout: 30000 }
    );
  } catch (err) {
    throw new FaviconError(`Browser failed rendering ${size} px: ${(err as Error).message}`);
  }
  if (!existsSync(pngPath)) throw new FaviconError(`No screenshot for ${size} px`);
  const png = readFileSync(pngPath);
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  if (width !== size * scale || height !== size * scale) {
    throw new FaviconError(`Rendered ${width}x${height} for size ${size} at ${scale}x`);
  }
  return png;
}

/** One `<svg class="<name>"…</svg>` of the site header's markup in app.js. */
export function headerSvg(appJs: string, name: string): string {
  const start = appJs.indexOf(`<svg class="${name}"`);
  const end = start === -1 ? -1 : appJs.indexOf("</svg>", start);
  if (end === -1) throw new FaviconError(`app.js has no <svg class="${name}">`);
  return appJs.slice(start, end + "</svg>".length);
}

/** TWEAK191: the site header's brand, its logo and wordmark as the header lays them out, screenshotted at 3x. */
function renderEmailBrand(browser: string, workDir: string): Buffer {
  const appJs = readFileSync(APP_JS_PATH, "utf8");
  const pagePath = path.join(workDir, "email-brand.html");
  const pngPath = path.join(workDir, "email-brand.png");
  writeFileSync(
    pagePath,
    `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;width:${EMAIL_BRAND_WIDTH}px;height:${EMAIL_BRAND_HEIGHT}px;background:transparent;overflow:hidden}
body{display:flex;align-items:center;gap:6px}
.brand-logo{height:40px;width:auto;display:block}
.brand-wordmark{height:36.5px;width:auto;display:block}
</style></head><body>${headerSvg(appJs, "brand-logo")}${headerSvg(appJs, "brand-wordmark")}</body></html>`
  );
  try {
    execFileSync(
      browser,
      [
        "--headless",
        "--disable-gpu",
        "--hide-scrollbars",
        `--force-device-scale-factor=${EMAIL_BRAND_SCALE}`,
        "--default-background-color=00000000",
        `--user-data-dir=${path.join(workDir, "profile")}`,
        `--window-size=${EMAIL_BRAND_WIDTH},${EMAIL_BRAND_HEIGHT}`,
        `--screenshot=${pngPath}`,
        pathToFileURL(pagePath).href,
      ],
      { stdio: "ignore", timeout: 30000 }
    );
  } catch (err) {
    throw new FaviconError(`Browser failed rendering the email brand: ${(err as Error).message}`);
  }
  if (!existsSync(pngPath)) throw new FaviconError("No screenshot for the email brand");
  const png = readFileSync(pngPath);
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  if (width !== EMAIL_BRAND_WIDTH * EMAIL_BRAND_SCALE || height !== EMAIL_BRAND_HEIGHT * EMAIL_BRAND_SCALE) {
    throw new FaviconError(`Rendered ${width}x${height} for the email brand`);
  }
  if (topLeftAlpha(png) !== 0) throw new FaviconError("The email brand's background is not transparent");
  return png;
}

/** The preview image: the brand logo (og-logo.svg) centred on a white 1200 × 630 page, screenshotted at 1x. */
function renderOgImage(browser: string, workDir: string): Buffer {
  const pagePath = path.join(workDir, "og-image.html");
  const pngPath = path.join(workDir, "og-image.png");
  writeFileSync(
    pagePath,
    `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;width:${OG_IMAGE_WIDTH}px;height:${OG_IMAGE_HEIGHT}px;background:#fff;overflow:hidden}
body{display:flex;align-items:center;justify-content:center}
img{height:${OG_IMAGE_FIGURE_HEIGHT}px;width:auto}
</style></head><body><img src="${pathToFileURL(OG_LOGO_PATH).href}" alt=""></body></html>`
  );
  try {
    execFileSync(
      browser,
      [
        "--headless",
        "--disable-gpu",
        "--hide-scrollbars",
        "--force-device-scale-factor=1",
        `--user-data-dir=${path.join(workDir, "profile")}`,
        `--window-size=${OG_IMAGE_WIDTH},${OG_IMAGE_HEIGHT}`,
        `--screenshot=${pngPath}`,
        pathToFileURL(pagePath).href,
      ],
      { stdio: "ignore", timeout: 30000 }
    );
  } catch (err) {
    throw new FaviconError(`Browser failed rendering the preview image: ${(err as Error).message}`);
  }
  if (!existsSync(pngPath)) throw new FaviconError("No screenshot for the preview image");
  const png = readFileSync(pngPath);
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  if (width !== OG_IMAGE_WIDTH || height !== OG_IMAGE_HEIGHT) {
    throw new FaviconError(`Rendered ${width}x${height} for the preview image`);
  }
  if (png.length > OG_IMAGE_MAX_BYTES) {
    throw new FaviconError(`The preview image is ${png.length} bytes; messaging apps want it under ${OG_IMAGE_MAX_BYTES}`);
  }
  return png;
}

/** Reads the PNG chunk layout described in https://www.w3.org/TR/png/#5Chunk-layout */
export function topLeftAlpha(png: Buffer): number {
  const bitDepth = png.readUInt8(24);
  const colourType = png.readUInt8(25);
  if (bitDepth !== 8 || colourType !== PNG_RGBA_COLOUR_TYPE) {
    throw new FaviconError("The email logo is not an 8-bit RGBA PNG");
  }
  const imageData: Buffer[] = [];
  for (let offset = PNG_SIGNATURE_BYTES; offset < png.length; ) {
    const length = png.readUInt32BE(offset);
    const type = png.toString("ascii", offset + 4, offset + 8);
    if (type === "IDAT") imageData.push(png.subarray(offset + 8, offset + 8 + length));
    offset += 12 + length;
  }
  const scanlines = inflateSync(Buffer.concat(imageData));
  return scanlines[FIRST_PIXEL_ALPHA_OFFSET];
}

function buildIco(pngs: Buffer[]): Buffer {
  const header = Buffer.alloc(ICO_HEADER_BYTES + ICO_ENTRY_BYTES * pngs.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  let offset = header.length;
  pngs.forEach((png, i) => {
    const entry = ICO_HEADER_BYTES + i * ICO_ENTRY_BYTES;
    header.writeUInt8(SIZES[i], entry);
    header.writeUInt8(SIZES[i], entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...pngs]);
}

function main(): void {
  const browser = process.env.FAVICON_BROWSER || DEFAULT_BROWSER;
  if (!existsSync(browser)) {
    console.error(`[favicon] Browser not found: ${browser}. Set FAVICON_BROWSER to a Chromium-based browser.`);
    process.exitCode = 1;
    return;
  }
  const workDir = mkdtempSync(path.join(tmpdir(), "favicon-"));
  try {
    const ico = buildIco(SIZES.map((size) => renderPng(browser, workDir, SVG_PATH, size)));
    writeFileSync(ICO_PATH, ico);
    console.log(`[favicon] wrote ${ICO_PATH} (${SIZES.join(", ")} px, ${ico.length} bytes)`);
    const logo = renderPng(browser, workDir, OG_LOGO_PATH, EMAIL_LOGO_SIZE, EMAIL_LOGO_SCALE);
    if (topLeftAlpha(logo) !== 0) throw new FaviconError("The email logo's background is not transparent");
    writeFileSync(EMAIL_LOGO_PATH, logo);
    console.log(`[favicon] wrote ${EMAIL_LOGO_PATH} (${EMAIL_LOGO_SIZE * EMAIL_LOGO_SCALE} px, ${logo.length} bytes)`);
    const brand = renderEmailBrand(browser, workDir);
    writeFileSync(EMAIL_BRAND_PATH, brand);
    console.log(`[favicon] wrote ${EMAIL_BRAND_PATH} (${EMAIL_BRAND_WIDTH * EMAIL_BRAND_SCALE} × ${EMAIL_BRAND_HEIGHT * EMAIL_BRAND_SCALE} px, ${brand.length} bytes)`);
    const ogImage = renderOgImage(browser, workDir);
    writeFileSync(OG_IMAGE_PATH, ogImage);
    console.log(`[favicon] wrote ${OG_IMAGE_PATH} (${OG_IMAGE_WIDTH} × ${OG_IMAGE_HEIGHT} px, ${ogImage.length} bytes)`);
  } catch (err) {
    if (!(err instanceof FaviconError)) throw err;
    console.error(`[favicon] ${err.message}`);
    process.exitCode = 1;
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
