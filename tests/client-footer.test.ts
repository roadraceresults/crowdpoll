import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { openPage, type BrowserPage } from "./helpers/browser.js";

let ctx: TestContext;
let page: BrowserPage | null = null;

beforeAll(async () => {
  ctx = await startTestContext();
});
afterAll(async () => {
  await ctx.stop();
});
afterEach(() => {
  page?.close();
  page = null;
});

const PAGES: [string, string[]][] = [
  ["index.html", ["app.js"]],
  ["login.html", ["app.js", "cardShell.js", "codeEntry.js", "loginCard.js"]],
  ["profile.html", ["app.js", "cardShell.js", "profileCard.js"]],
  ["privacy.html", ["app.js"]]
];

describe("the site footer (C1)", () => {
  for (const [file, scripts] of PAGES) {
    // TWEAK75: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. A Contact Us link in place of the addresses.
    it(`appears once on ${file} with the legal links and Contact Us, and no addresses`, async () => {
      page = await openPage(ctx, file, { scripts });
      const footers = page.document.querySelectorAll("footer.site-footer");
      expect(footers).toHaveLength(1);
      const hrefs = [...footers[0]!.querySelectorAll("a")].map((a) => a.getAttribute("href"));
      expect(hrefs).toEqual(
        expect.arrayContaining(["/privacy", "/terms", "/privacy#cookies", "/contact"])
      );
      expect(hrefs.filter((href) => href!.startsWith("mailto:"))).toEqual([]);
      expect(footers[0]!.textContent).toContain(`© ${new Date().getFullYear()} CrowdPoll`);
    });
  }
});

describe("the footer's Delete Account link", () => {
  const item = (p: BrowserPage) => p.document.querySelector<HTMLElement>(".site-footer-delete-account")!;

  it("is hidden from a guest", async () => {
    page = await openPage(ctx, "index.html", { scripts: ["app.js"] });
    expect(item(page).hidden).toBe(true);
  });

  it("follows Cookie Use for a logged-in user and goes to the delete dialog's address", async () => {
    const { cookie } = await forgeSession(ctx, "footer-delete@example.com");
    page = await openPage(ctx, "index.html", { cookie, scripts: ["app.js"] });
    expect(item(page).hidden).toBe(false);
    expect(item(page).querySelector("a")!.getAttribute("href")).toBe("/profile#delete-account");
    expect(page.document.querySelector(".site-footer nav")!.textContent).toBe("Privacy Policy · Terms of Service · Cookie Use · Contact Us · Delete Account");
  });

  it("puts every separator dot in its own element, so the phone layout can size it", async () => {
    page = await openPage(ctx, "index.html", { scripts: ["app.js"] });
    const dots = Array.from(page.document.querySelectorAll(".site-footer .site-footer-dot"));
    expect(dots.map((dot) => dot.textContent)).toEqual(["·", "·", "·", "·"]);
    // TWEAK75: the addresses line is gone; the one paragraph left is the copyright.
    expect(Array.from(page.document.querySelectorAll(".site-footer p")).map((p) => p.textContent)).toEqual([`© ${new Date().getFullYear()} CrowdPoll™`]);
  });
});

describe("the footer's look (C1, TWEAKS07)", () => {
  it("is a primary-coloured band as wide as the header's column", () => {
    const css = readFileSync(path.resolve("src/public/footer-m3.css"), "utf8").replace(/\s+/g, " ");
    expect(css).toContain("background:var(--crowdpoll-color-control);");
    expect(css).toContain("color:var(--crowdpoll-color-on-control);");
    expect(css).toContain("width:min(calc(100% - 40px), calc(var(--max-width, 1280px) - 40px));");
    expect(css).toContain("margin:0 auto calc(16px + var(--cookie-banner-offset, 0px));");
  });

  it("is drawn above the page glows, so they never tint it, and below the page, so the header and its menus cover it", () => {
    const footer = /\.site-footer\{([^}]*)\}/.exec(readFileSync(path.resolve("src/public/footer-m3.css"), "utf8").replace(/\s+/g, " "))![1]!;
    expect(footer).toContain("position:relative;");
    expect(footer).toContain("z-index:0;");
    const tabs = readFileSync(path.resolve("src/public/tabs.css"), "utf8").replace(/\s+/g, " ");
    expect(tabs).toMatch(/\.page\{ position:relative; z-index:1;/);
    expect(tabs).toMatch(/\.page-decor\{ position:fixed; inset:0; pointer-events:none; z-index:0;/);
  });
});

describe("the cookie banner (C2)", () => {
  it("links to Cookie Use", async () => {
    page = await openPage(ctx, "index.html", { scripts: ["app.js"] });
    const link = page.document.querySelector("#cookie-banner a");
    expect(link?.getAttribute("href")).toBe("/privacy#cookies");
    expect(link?.textContent).toBe("Cookie Use");
  });
});
