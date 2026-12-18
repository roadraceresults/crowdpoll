import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import type { RequestHandler } from "express";
import express from "express";
import type { AppConfig } from "../config.js";
import { PRIVACY_UPDATED, TERMS_UPDATED } from "../legal/version.js";

export const IMMUTABLE_CACHE = "public, max-age=31536000, immutable";

/**
 * Serves the HTML pages with their asset references rewritten to the fingerprinted
 * copies (from the CDN when Spaces is configured, from this instance otherwise), the
 * legal pages' dates from version.ts, and with a validator, so a reload costs nothing when nothing changed.
 */
/** The build's asset manifest (reference → fingerprinted path); empty when the site runs unbuilt. */
export function readAssetManifest(publicDir: string): Record<string, string> {
  const manifestPath = path.join(publicDir, "asset-manifest.json");
  return existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : {};
}

function assetsBase(config: Pick<AppConfig, "spaces">): string {
  return config.spaces ? `${config.spaces.cdnUrl.replace(/\/$/, "")}/assets` : "/assets";
}

/** The address a page uses for an asset: its fingerprinted copy when the build made one. */
export function createAssetUrl(manifest: Record<string, string>, config: Pick<AppConfig, "spaces">): (reference: string) => string {
  const cdn = assetsBase(config);
  return (reference) => {
    const fingerprinted = manifest[reference];
    return fingerprinted ? `${cdn}/${fingerprinted}` : reference;
  };
}

export function createAssetServing(publicDir: string, config: Pick<AppConfig, "spaces"> & Partial<Pick<AppConfig, "publicOrigin">>) {
  const manifest = readAssetManifest(publicDir);
  const cdn = assetsBase(config);
  const pages = new Map<string, { html: string; etag: string; mtimeMs: number }>();
  const assetUrl = createAssetUrl(manifest, config);

  /** The page with its asset references rewritten; a canonical path adds the page's canonical link. */
  function render(name: string, canonicalPath?: string): { html: string; etag: string } {
    const key = canonicalPath === undefined ? name : `${name} ${canonicalPath}`;
    const file = path.join(publicDir, name);
    const mtimeMs = statSync(file).mtimeMs;
    const cached = pages.get(key);
    if (cached && cached.mtimeMs === mtimeMs) return cached;
    const raw = readFileSync(file, "utf8")
      .replace("{{PRIVACY_UPDATED}}", PRIVACY_UPDATED)
      .replace("{{TERMS_UPDATED}}", TERMS_UPDATED);
    const canonical = canonicalPath !== undefined && config.publicOrigin ? `  <link rel="canonical" href="${config.publicOrigin}${canonicalPath}">\n` : "";
    const html = raw.replace(/<\/head>/, `${canonical}</head>`).replace(/(href|src)="(\/[\w.-]+\.(?:js|css|svg|png|jpg|ico|woff2))"/g, (_m, attr, ref) => `${attr}="${assetUrl(ref)}"`);
    const rendered = { html, etag: `"${createHash("sha256").update(html).digest("hex").slice(0, 32)}"`, mtimeMs };
    pages.set(key, rendered);
    return rendered;
  }

  const sendPage = (name: string, status = 200, cacheControl = "no-cache", canonicalPath?: string): RequestHandler => (req, res) => {
    const { html, etag } = render(name, canonicalPath);
    res.setHeader("ETag", etag);
    res.setHeader("Cache-Control", cacheControl);
    if (status === 200 && req.headers["if-none-match"] === etag) {
      res.status(304).end();
      return;
    }
    res.status(status).type("html").send(html);
  };

  const fingerprinted: RequestHandler = express.static(path.join(publicDir, "assets"), {
    index: false,
    immutable: true,
    maxAge: "365d",
    setHeaders: (res) => res.setHeader("Cache-Control", IMMUTABLE_CACHE)
  });

  return { sendPage, pageHtml: (name: string) => render(name).html, fingerprinted, assetUrl, assetsBaseUrl: config.spaces ? cdn : "", manifest };
}
