import { readFileSync } from "node:fs";
import path from "node:path";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startTestContext, type TestContext } from "./helpers/setup.js";
import { PRIVACY_UPDATED, TERMS_UPDATED, TERMS_VERSION } from "../src/legal/version.js";

let ctx: TestContext;

beforeAll(async () => {
  ctx = await startTestContext();
});

afterAll(async () => {
  await ctx.stop();
});

const source = (name: string) => readFileSync(path.resolve("src/public", name), "utf8");

describe("the Privacy Policy and Terms of Service pages (A1, A2)", () => {
  for (const route of ["/privacy", "/terms"]) {
    it(`serves ${route} to a guest`, async () => {
      const res = await request(ctx.app).get(route);
      expect(res.status).toBe(200);
      expect(res.headers["content-type"]).toMatch(/text\/html/);
    });

    it(`redirects ${route}.html to ${route}`, async () => {
      const res = await request(ctx.app).get(`${route}.html`);
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe(route);
    });
  }

  it("serves each page's date from version.ts, with no version line", async () => {
    for (const [route, date] of [["/privacy", PRIVACY_UPDATED], ["/terms", TERMS_UPDATED]] as const) {
      const { text } = await request(ctx.app).get(route);
      expect(text, route).toContain(`<p class="legal-version">Last Updated ${date}</p>`);
      expect(text, route).not.toContain("{{");
      expect(text, route).not.toMatch(/Version \d{4}/);
    }
  });

  it("gives the Privacy Policy its summary and anchored sections", () => {
    const html = source("privacy.html");
    expect(html).toContain("In short");
    for (const id of ["cookies", "retention", "rights", "contact"]) expect(html).toContain(`id="${id}"`);
  });

  it("says what Bot and AI Agent Detection measures, why, where, and for how long", async () => {
    const html = (await request(ctx.app).get("/privacy")).text;
    const section = /<section id="bot-check"[\s\S]*?<\/section>/.exec(html)![0].replace(/\s+/g, " ");
    expect(section).toContain('<h3 id="bot-check-title">Bot and AI Agent Detection</h3>');
    expect(section).toContain("you tick a box that checks you are not a bot or an AI agent");
    expect(section).toContain(
      "<strong>Why</strong>: to prevent bots and AI agents from creating accounts, sending login emails, and voting on polls.",
    );
    for (const measured of ["graphics", "audio", "fonts", "pointer", "typing", "connection"]) expect(section).toContain(measured);
    expect(section).toContain("at most one hour");
    expect(section).toContain("never sent to or shared with a third party");
    expect(section).toContain("sets no cookie");
  });

  it("names the check Bot and AI Agent Detection everywhere on the page", () => {
    const html = source("privacy.html");
    expect(html).not.toMatch(/bot check/i);
    expect(html.replace(/\s+/g, " ")).toContain(
      '<li>Before you log in, a quick <a href="#bot-check">check</a> on our own servers detects bots and AI agents. It sets no cookie.</li>',
    );
    expect(html).toContain("<tr><td>Bot and AI agent detection measurements</td><td>in memory, one hour at most</td></tr>");
  });

  it("describes device evidence in one section, and the summary and retention table agree with it (C4, C5)", () => {
    const html = source("privacy.html").replace(/\s+/g, " ");
    const section = /<section id="device-evidence"[\s\S]*?<\/section>/.exec(html)![0];
    expect(html.indexOf('<section id="bot-check"')).toBeLessThan(html.indexOf('<section id="device-evidence"'));
    expect(section).toContain("Device Evidence");
    for (const part of ["What it records", "Why", "Where", "Who sees it", "How long", "Cookies"]) expect(section).toContain(`<strong>${part}</strong>`);
    expect(section).toContain("never records how you voted");
    expect(section).toContain("using the open-source FingerprintJS software");
    expect(section).toContain("never sent to or shared with a third party");
    expect(section).toContain("a match alone does not mean anyone broke the rule");
    expect(section).toContain("3 months, removed once a month, so about 4 months at most");
    expect(section).toContain("setting a test cookie and removing it at once");
    expect(html).toContain('<a href="#device-evidence">fingerprint of your device and browser</a>');
    expect(html).toContain("<tr><td>Device evidence</td><td>3 months, removed once a month, so about 4 months at most; deleted at once with your account, and a vote's record is deleted with its poll</td></tr>");
    const botCheck = /<section id="bot-check"[\s\S]*?<\/section>/.exec(html)![0];
    expect(botCheck).toContain('This is separate from the <a href="#device-evidence">device evidence</a> described below.');
  });

  it("no longer promises no profiling or no tracking in the summary, and keeps the bot-check anchor (C4)", () => {
    const html = source("privacy.html").replace(/\s+/g, " ");
    expect(html).not.toMatch(/profiling/i);
    expect(html).not.toContain("<li>No tracking:");
    expect(html).toContain('id="bot-check"');
  });

  it("links the Terms to the section, and neither page ensures one vote per person (C6)", () => {
    const terms = source("terms.html").replace(/\s+/g, " ");
    expect(terms).toContain('One account per person; do not create accounts for others or share yours. To help uphold this, we record a fingerprint of your device and browser when you log in and vote, as our <a href="/privacy#device-evidence">Privacy Policy</a> explains.');
    for (const name of ["privacy.html", "terms.html"]) {
      expect(source(name).replace(/\s+/g, " "), name).not.toMatch(/(guarantee|ensure)[^.]*one (vote|account) per person/i);
    }
  });

  it("says one cookie lasts, marks the other two temporary, and states the other promises (TWEAK18)", () => {
    const html = source("privacy.html");
    expect(html).toContain("One cookie lasts: the one that keeps you logged in. Two temporary cookies exist only during login:");
    expect(html).toContain("<td><code>session_token</code></td><td>cookie</td>");
    expect(html).toContain("<td><code>signin_binding</code></td><td>temporary cookie</td>");
    expect(html).toContain("<td><code>oauth_state</code></td><td>temporary cookie</td>");
    expect(html).toContain("We send no poll update emails. If we offer them, they will go only to people who opt in.");
    expect(html).not.toContain('id="notifications"');
    expect(html).not.toContain("rely on consent");
    expect(html).toContain("We use your data, as described in section 2, to provide the services of CrowdPoll.vote and to keep them secure.");
    expect(html).toContain('<h2 id="no-advertisers">6. No advertisers, data brokers or analytics</h2>');
    expect(html).toContain("Our pages load nothing from anyone but the hosting provider listed above. Nothing follows you to other sites. We never sell your data.");
    const numbers = [...html.matchAll(/<h2 id="[^"]+">(\d+)\./g)].map((m) => Number(m[1]));
    expect(numbers).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });

  it("makes no liability cap or emailed-notice promise in the Terms (TWEAK19)", () => {
    const html = source("terms.html");
    expect(html).toContain("we are not liable for indirect or consequential losses.");
    expect(html).toContain("We may stop offering the services of CrowdPoll.");
    expect(html).toContain("The Last Updated date at the top changes when they do; you will then need to accept the new terms when you next visit.");
    expect(html).not.toContain("CAD");
    expect(html).not.toContain("30 days before");
  });

  it("versions both documents by the later of their dates", () => {
    expect(TERMS_VERSION).toBe([TERMS_UPDATED, PRIVACY_UPDATED].sort().at(-1));
  });

  it("dates the Privacy Policy after its change about invitation emails, so every account is asked to accept again", () => {
    expect(PRIVACY_UPDATED > "2026-11-06").toBe(true);
    expect(TERMS_VERSION).toBe(PRIVACY_UPDATED);
  });

  it("lands a link to #bot-check with its title below the fixed header", () => {
    expect(source("legal-m3.css")).toContain(".legal-doc section[id]{ scroll-margin-top:calc(var(--fixed-chrome-height, 0px) + 16px); }");
    expect(source("privacy.html")).toContain('<section id="bot-check"');
  });

  it("keeps the text clear of the fixed Back arrow above 640px, and puts the arrow in the page flow at 640px and below", () => {
    const css = source("legal-m3.css");
    const wide = /@media \(min-width: 640.02px\)\{([^}]*\})\s*\}/.exec(css);
    expect(wide?.[1]).toContain(".legal-doc{ box-sizing:border-box; padding-inline-start:max(0px, calc(56px - (100% - 72ch) / 2)); }");
    const narrow = /@media \(max-width: 640px\)\{([^}]*\})\s*\}/.exec(css);
    expect(narrow?.[1]).toContain(".back-arrow-bar{ position:static; max-width:none; margin:0 0 12px; padding-inline:0; }");
    expect(css.replace(wide![0], "")).not.toContain("padding-inline-start");
    expect(css).toContain(".legal-doc h2{ font-size:var(--md-sys-typescale-title-large-size); margin:32px 0 8px; scroll-margin-top:calc(var(--fixed-chrome-height, 0px) + 16px); }");
    expect(css).toContain(".legal-doc section[id]{ scroll-margin-top:calc(var(--fixed-chrome-height, 0px) + 16px); }");
  });

  it("states every retention period, with nothing left to confirm", () => {
    const html = source("privacy.html");
    expect(html).not.toContain("[TO CONFIRM");
    expect(html).toContain("<td>Database backups</td><td>7 days,");
    expect(html).toContain("<tr><td>ImprovMX</td><td>mail you send to our @crowdpoll.vote addresses</td><td>United States and Europe</td></tr>");
    expect(html).toContain("<td>Google (Gmail)</td><td>mail you send to us, forwarded by ImprovMX</td>");
  });

  it("says the Google picture is kept, where, and for how long, and leaves the avatar sentence as it was (C6)", () => {
    const html = source("privacy.html");
    expect(html).not.toContain("We keep no picture");
    expect(html).toContain("If you log in with Google, we keep a copy of the profile picture it shares, and show it to you where your avatar appears.");
    expect(html).toContain("We keep no contacts or anything else from your account there, and no picture from any other provider.");
    expect(html).toContain("at an address that cannot be guessed and that we give only to you, though anyone holding that address could load it.");
    expect(html).toContain("If you <a href=\"/profile#delete-account\">delete your account</a> it is removed within minutes, a cached copy can last up to a day, and the network may hold cached copies outside Canada.");
    expect(html).toContain("<td>Google (Sign in with Google)</td><td>the name, email address and profile picture you choose to share when you log in with it</td>");
    expect(html).toContain("<strong>Your user name and avatar</strong>: shown with your polls and, on polls that do not hide voters, with your votes.");
  });

  it("tells the browser the current terms version", async () => {
    const res = await request(ctx.app).get("/api/config");
    expect(res.body.termsVersion).toBe(TERMS_VERSION);
  });
});

describe("the FAQ and Contact Us pages", () => {
  it("are pages styled as the Terms of Service is, each with its own title", () => {
    const shell = (html: string) => html.replace(/<title>[^<]*<\/title>|<meta name="description"[^>]*>|<main class="legal-doc">[\s\S]*<\/main>/g, "");
    const terms = shell(source("terms.html"));
    for (const [name, title, h1] of [
      ["faq.html", "FAQ · CrowdPoll", "Frequently Asked Questions"],
      ["contact.html", "Contact Us · CrowdPoll™", "Contact Us"]
    ] as const) {
      const html = source(name);
      expect(shell(html), name).toBe(terms);
      expect(html).toContain(`<title>${title}</title>`);
      expect(html).toMatch(new RegExp(`<main class="legal-doc">[\\s\\S]*?<h1>${h1}</h1>`));
    }
    expect(source("faq.html")).toMatch(/<main class="legal-doc">\s*<h1>Frequently Asked Questions<\/h1>\s*<\/main>/);
  });

  it("lists the three addresses on Contact Us, each a mailto link in the mono font", () => {
    const html = source("contact.html");
    for (const [id, heading, address] of [
      ["privacy", "Privacy concerns", "privacy@crowdpoll.vote"],
      ["general", "General inquiries", "contact@crowdpoll.vote"],
      ["support", "Support", "support@crowdpoll.vote"]
    ] as const) {
      expect(html).toContain(`<h2 id="${id}">${heading}: <a class="contact-email" href="mailto:${address}">${address}</a></h2>`);
    }
    expect(source("legal-m3.css")).toContain(".legal-doc .contact-email{ font-family:var(--crowdpoll-branding-mono-font); }");
  });
});
