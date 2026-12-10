/**
 * The Material 3 assets each page ships: the token sheet first, the page's own
 * production sheets unchanged, then its M3 layers in one canonical order, and
 * the ripple script ahead of the page's scripts. The lists below are the whole
 * allowlist, so any other change to a page's sheets or scripts fails here.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const publicDir = path.resolve("src/public");

const LAYER_ORDER = [
  "tooltip-m3.css",
  "header-tab-bar-m3.css",
  "header-single-column-m3.css",
  "header-single-row-m3.css",
  "header-fixed-m3.css",
  "back-to-top-m3.css",
  "back-arrow-m3.css",
  "tabs-modal-m3.css",
  "add-own-m3.css",
  "live-idle-prompt-m3.css",
  "empty-tab-line-m3.css",
  "discard-dialog-m3.css",
  "pollCard-m3.css",
  "card-shell-m3.css",
  "human-check-m3.css",
  "code-entry-m3.css",
  "profile-editor-m3.css",
  "site-settings-m3.css",
  "admin-card-m3.css",
  "admin-search-m3.css",
  "manage-card-m3.css",
  "manage-search-m3.css",
  "single-column-m3.css",
  "tab-bar-scroll-arrows-m3.css",
  "snackbar-m3.css",
  "voting-deck-m3.css",
  "card-dialog-m3.css",
  "legal-m3.css",
  "footer-m3.css",
  "line-graph-m3.css",
  "who-voted-m3.css",
  "phone-m3.css",
  "phone-card-m3.css",
  "phone-admin-m3.css",
  "phone-manage-m3.css"
];

interface PageAssets {
  sheets: string[];
  scripts: string[];
  layers: string[];
}

const PAGES: Record<string, PageAssets> = {
  "index.html": {
    sheets: ["tabs.css", "pollCard.css", "site.css"],
    scripts: ["app.js", "headerFit.js", "fixedChrome.js", "sharePoll.js", "discardDialog.js", "pollCard.js", "deviceEvidence.js", "voteClient.js", "deltaClient.js", "lineGraph.js", "whoVoted.js", "votingDeck.js", "tabs.js", "trending.js", "newest.js", "searchTab.js", "liveResults.js", "tabBarScroll.js", "tabBarScrollArrows.js", "backToTopFab.js"],
    layers: ["tooltip-m3.css", "header-tab-bar-m3.css", "header-single-column-m3.css", "header-single-row-m3.css", "header-fixed-m3.css", "back-to-top-m3.css", "back-arrow-m3.css", "tabs-modal-m3.css", "add-own-m3.css", "live-idle-prompt-m3.css", "empty-tab-line-m3.css", "discard-dialog-m3.css", "pollCard-m3.css", "single-column-m3.css", "tab-bar-scroll-arrows-m3.css", "snackbar-m3.css", "voting-deck-m3.css", "footer-m3.css", "line-graph-m3.css", "who-voted-m3.css", "phone-m3.css", "phone-card-m3.css"]
  },
  "profile.html": {
    sheets: ["tabs.css", "pollCard.css", "site.css"],
    scripts: ["app.js", "pageTabBar.js", "headerFit.js", "fixedChrome.js", "backArrow.js", "deviceEvidence.js", "cardShell.js", "profileCard.js", "tabBarScroll.js", "tabBarScrollArrows.js", "backToTopFab.js"],
    layers: ["tooltip-m3.css", "header-tab-bar-m3.css", "header-single-column-m3.css", "header-single-row-m3.css", "header-fixed-m3.css", "back-to-top-m3.css", "card-shell-m3.css", "profile-editor-m3.css", "single-column-m3.css", "tab-bar-scroll-arrows-m3.css", "footer-m3.css", "phone-m3.css"]
  },
  "settings.html": {
    sheets: ["tabs.css", "pollCard.css", "site.css"],
    scripts: ["app.js", "pageTabBar.js", "headerFit.js", "fixedChrome.js", "deviceEvidence.js", "cardShell.js", "settingsCard.js", "tabBarScroll.js", "tabBarScrollArrows.js", "backToTopFab.js"],
    layers: ["tooltip-m3.css", "header-tab-bar-m3.css", "header-single-column-m3.css", "header-single-row-m3.css", "header-fixed-m3.css", "back-to-top-m3.css", "card-shell-m3.css", "profile-editor-m3.css", "site-settings-m3.css", "single-column-m3.css", "tab-bar-scroll-arrows-m3.css", "footer-m3.css", "phone-m3.css"]
  },
  "login.html": {
    sheets: ["tabs.css", "pollCard.css", "site.css"],
    scripts: ["app.js", "headerFit.js", "fixedChrome.js", "cardShell.js", "humanCheck.js", "codeEntry.js", "loginCard.js", "backToTopFab.js"],
    layers: ["tooltip-m3.css", "header-tab-bar-m3.css", "header-single-column-m3.css", "header-single-row-m3.css", "header-fixed-m3.css", "back-to-top-m3.css", "card-shell-m3.css", "human-check-m3.css", "code-entry-m3.css", "footer-m3.css", "phone-m3.css"]
  },
  "create-account.html": {
    sheets: ["tabs.css", "pollCard.css", "site.css"],
    scripts: ["app.js", "headerFit.js", "fixedChrome.js", "cardShell.js", "humanCheck.js", "codeEntry.js", "createAccountCard.js", "backToTopFab.js"],
    layers: ["tooltip-m3.css", "header-tab-bar-m3.css", "header-single-column-m3.css", "header-single-row-m3.css", "header-fixed-m3.css", "back-to-top-m3.css", "card-shell-m3.css", "human-check-m3.css", "code-entry-m3.css", "footer-m3.css", "phone-m3.css"]
  },
  "confirm-signin.html": {
    sheets: ["tabs.css", "pollCard.css", "site.css"],
    scripts: ["app.js", "headerFit.js", "fixedChrome.js", "cardShell.js", "confirmSigninCard.js", "backToTopFab.js"],
    layers: ["tooltip-m3.css", "header-tab-bar-m3.css", "header-single-column-m3.css", "header-single-row-m3.css", "header-fixed-m3.css", "back-to-top-m3.css", "card-shell-m3.css", "footer-m3.css", "phone-m3.css"]
  },
  "invite.html": {
    sheets: ["tabs.css", "pollCard.css", "site.css"],
    scripts: ["app.js", "headerFit.js", "fixedChrome.js", "cardShell.js", "humanCheck.js", "inviteCard.js", "backToTopFab.js"],
    layers: ["tooltip-m3.css", "header-tab-bar-m3.css", "header-single-column-m3.css", "header-single-row-m3.css", "header-fixed-m3.css", "back-to-top-m3.css", "card-shell-m3.css", "human-check-m3.css", "footer-m3.css", "phone-m3.css"]
  },
  "not-authorized.html": {
    sheets: ["tabs.css", "pollCard.css", "site.css"],
    scripts: ["app.js", "headerFit.js", "fixedChrome.js", "cardShell.js", "notAuthorizedCard.js", "backToTopFab.js"],
    layers: ["tooltip-m3.css", "header-tab-bar-m3.css", "header-single-column-m3.css", "header-single-row-m3.css", "header-fixed-m3.css", "back-to-top-m3.css", "card-shell-m3.css", "footer-m3.css", "phone-m3.css"]
  },
  "privacy.html": {
    sheets: ["tabs.css", "pollCard.css", "site.css"],
    scripts: ["app.js", "headerFit.js", "fixedChrome.js", "backArrow.js", "backToTopFab.js"],
    layers: ["tooltip-m3.css", "header-tab-bar-m3.css", "header-single-column-m3.css", "header-single-row-m3.css", "header-fixed-m3.css", "back-to-top-m3.css", "back-arrow-m3.css", "legal-m3.css", "footer-m3.css", "phone-m3.css"]
  },
  "terms.html": {
    sheets: ["tabs.css", "pollCard.css", "site.css"],
    scripts: ["app.js", "headerFit.js", "fixedChrome.js", "backArrow.js", "backToTopFab.js"],
    layers: ["tooltip-m3.css", "header-tab-bar-m3.css", "header-single-column-m3.css", "header-single-row-m3.css", "header-fixed-m3.css", "back-to-top-m3.css", "back-arrow-m3.css", "legal-m3.css", "footer-m3.css", "phone-m3.css"]
  },
  "faq.html": {
    sheets: ["tabs.css", "pollCard.css", "site.css"],
    scripts: ["app.js", "headerFit.js", "fixedChrome.js", "backArrow.js", "backToTopFab.js"],
    layers: ["tooltip-m3.css", "header-tab-bar-m3.css", "header-single-column-m3.css", "header-single-row-m3.css", "header-fixed-m3.css", "back-to-top-m3.css", "back-arrow-m3.css", "legal-m3.css", "footer-m3.css", "phone-m3.css"]
  },
  "contact.html": {
    sheets: ["tabs.css", "pollCard.css", "site.css"],
    scripts: ["app.js", "headerFit.js", "fixedChrome.js", "backArrow.js", "backToTopFab.js"],
    layers: ["tooltip-m3.css", "header-tab-bar-m3.css", "header-single-column-m3.css", "header-single-row-m3.css", "header-fixed-m3.css", "back-to-top-m3.css", "back-arrow-m3.css", "legal-m3.css", "footer-m3.css", "phone-m3.css"]
  },
  "accept-terms.html": {
    sheets: ["tabs.css", "pollCard.css", "site.css"],
    scripts: ["app.js", "headerFit.js", "fixedChrome.js", "cardShell.js", "acceptTermsCard.js", "backToTopFab.js"],
    layers: ["tooltip-m3.css", "header-tab-bar-m3.css", "header-single-column-m3.css", "header-single-row-m3.css", "header-fixed-m3.css", "back-to-top-m3.css", "card-shell-m3.css", "footer-m3.css", "phone-m3.css"]
  },
  "admin.html": {
    sheets: ["styles.css", "tabs.css", "pollCard.css", "admin.css", "site.css"],
    scripts: ["app.js", "pageTabBar.js", "headerFit.js", "fixedChrome.js", "backArrow.js", "notesEditor.js", "deviceEvidence.js", "sharePoll.js", "discardDialog.js", "cardDialog.js", "adminCard.js", "adminList.js", "tabBarScroll.js", "tabBarScrollArrows.js", "backToTopFab.js"],
    layers: ["tooltip-m3.css", "header-tab-bar-m3.css", "header-single-column-m3.css", "header-single-row-m3.css", "header-fixed-m3.css", "back-to-top-m3.css", "back-arrow-m3.css", "tabs-modal-m3.css", "discard-dialog-m3.css", "admin-card-m3.css", "admin-search-m3.css", "single-column-m3.css", "tab-bar-scroll-arrows-m3.css", "snackbar-m3.css", "card-dialog-m3.css", "footer-m3.css", "phone-m3.css", "phone-admin-m3.css"]
  },
  // TWEAK200: the regular users' copy of admin.html, with its own copies of its scripts and sheets.
  "manage.html": {
    sheets: ["styles.css", "tabs.css", "pollCard.css", "manage.css", "site.css"],
    scripts: ["app.js", "pageTabBar.js", "headerFit.js", "fixedChrome.js", "backArrow.js", "notesEditor.js", "deviceEvidence.js", "sharePoll.js", "discardDialog.js", "cardDialog.js", "manageCard.js", "manageList.js", "tabBarScroll.js", "tabBarScrollArrows.js", "backToTopFab.js"],
    layers: ["tooltip-m3.css", "header-tab-bar-m3.css", "header-single-column-m3.css", "header-single-row-m3.css", "header-fixed-m3.css", "back-to-top-m3.css", "back-arrow-m3.css", "tabs-modal-m3.css", "discard-dialog-m3.css", "manage-card-m3.css", "manage-search-m3.css", "single-column-m3.css", "tab-bar-scroll-arrows-m3.css", "snackbar-m3.css", "card-dialog-m3.css", "footer-m3.css", "phone-m3.css", "phone-manage-m3.css"]
  }
};

function read(name: string): string {
  return readFileSync(path.join(publicDir, name), "utf8");
}

function localSheets(html: string): string[] {
  return [...html.matchAll(/<link rel="stylesheet" href="\/([^"/]+)">/g)].map((m) => m[1]);
}

function scripts(html: string): string[] {
  return [...html.matchAll(/<script src="\/([^"]+)" defer><\/script>/g)].map((m) => m[1]);
}

function blockEnd(css: string, open: number): number {
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) return i + 1;
  }
  throw new Error("unbalanced braces");
}

const normalise = (rule: string) => rule.replace(/\s+/g, " ").trim();

/** Top-level rules forced dark by `:root[data-theme="dark"]`. */
function forcedDarkRules(css: string): string[] {
  return [...css.matchAll(/^:root\[data-theme="dark"\][^{]*\{/gm)].map((m) =>
    normalise(css.slice(m.index!, blockEnd(css, css.indexOf("{", m.index!))))
  );
}

function expectedSheets(page: PageAssets): string[] {
  return ["m3-tokens.css", ...page.sheets, ...LAYER_ORDER.filter((layer) => page.layers.includes(layer))];
}

function expectedScripts(page: PageAssets): string[] {
  const tooltip = page.layers.includes("tooltip-m3.css") ? ["tooltip-m3.js"] : [];
  return ["m3-ripple.js", ...tooltip, ...page.scripts];
}

describe("Material 3 page assets", () => {
  for (const [file, page] of Object.entries(PAGES)) {
    it(`${file} loads exactly its allowed sheets and scripts, in order`, () => {
      const html = read(file);
      expect(localSheets(html)).toEqual(expectedSheets(page));
      expect(scripts(html)).toEqual(expectedScripts(page));
    });

    it(`${file} loads its fonts from CrowdPoll, first`, () => {
      const html = read(file);
      expect(html.match(/<link rel="stylesheet" href="\/fonts\/fonts\.css">/g)).toHaveLength(1);
      expect(html.indexOf('href="/fonts/fonts.css"')).toBeLessThan(html.indexOf('href="/m3-tokens.css"'));
      expect(html).not.toMatch(/fonts\.(googleapis|gstatic)\.com/);
    });

    it(`${file} applies the color scheme before any stylesheet`, () => {
      const html = read(file);
      const tag = '<script src="/colorScheme.js"></script>';
      expect(html.split(tag)).toHaveLength(2);
      expect(html.indexOf(tag)).toBeLessThan(html.indexOf('<link rel="stylesheet"'));
      expect(html.indexOf("<script")).toBe(html.indexOf(tag));
    });
  }

  it("never follows the device's colour scheme: Dark comes only from the user's choice", () => {
    const sheets = readdirSync(publicDir).filter((name) => name.endsWith(".css"));
    let darkSheets = 0;
    for (const name of sheets) {
      if (forcedDarkRules(read(name)).length > 0) darkSheets++;
      expect(read(name), name).not.toContain("prefers-color-scheme");
    }
    expect(darkSheets).toBeGreaterThanOrEqual(4);
  });

  it("pins no page to a scheme: the admin pages follow the user's choice too", () => {
    for (const file of Object.keys(PAGES)) expect(read(file).includes("data-theme"), file).toBe(false);
  });

  it("defines the shared ripple registry", () => {
    expect(read("m3-ripple.js")).toContain("window.M3Ripple = { add }");
  });

  it("holds the ripple rules with the tokens", () => {
    const tokens = read("m3-tokens.css");
    expect(tokens).toContain(".m3-ripple{");
    expect(tokens).toContain("@keyframes m3-ripple");
    expect(tokens).toContain(".m3-ripple-host{");
  });

  it("draws the page background's two glows from tokens, colour and strength set per scheme", () => {
    const tokens = read("m3-tokens.css");
    const scheme = (selector: string) => {
      const start = tokens.indexOf(`${selector}{`);
      return tokens.slice(start, tokens.indexOf("}", start));
    };
    const last = (block: string, name: string) => [...block.matchAll(new RegExp(`(?<![\\w-])${name}:([^;]+);`, "g"))].pop()?.[1];
    for (const selector of [':root:not([data-theme="dark"])', ':root[data-theme="dark"]']) {
      for (const glow of [1, 2, 3, 4]) {
        expect(last(scheme(selector), `--page-glow-${glow}-color`), `${selector} glow ${glow}`).toMatch(/^var\(--crowdpoll-[a-z0-9-]+\)$/);
        expect(last(scheme(selector), `--page-glow-${glow}-strength`), `${selector} glow ${glow}`).toMatch(/^\d+%$/);
      }
    }
    for (const declaration of ["--page-glow-1-at:0% 45%;", "--page-glow-1-size:100% 60%;", "--page-glow-2-at:100% 45%;", "--page-glow-2-size:30% 60%;",
      "--page-glow-3-at:100% 100%;", "--page-glow-3-size:50% 30%;", "--page-glow-4-at:0% 100%;", "--page-glow-4-size:50% 30%;"]) {
      expect(tokens).toContain(declaration);
    }
    expect(tokens).not.toMatch(/--page-glow-\d-color:#/);
    // TWEAK248: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The glows live in one token, which .page-decor paints.
    expect(tokens.match(/:root \.page-decor\{([^}]*)\}/)![1]).toContain("background:var(--page-decor-background);");
    const decor = tokens.match(/--page-decor-background:([^;]*);/)![1];
    for (const glow of [1, 2, 3, 4]) {
      expect(decor).toContain(
        `radial-gradient(var(--page-glow-${glow}-size) at var(--page-glow-${glow}-at), color-mix(in srgb, var(--page-glow-${glow}-color) var(--page-glow-${glow}-strength), transparent), transparent 100%)`
      );
    }
  });

  it("sets the header's and the Tab Bar's colours per scheme, starting from the roles they used before", () => {
    const tokens = read("m3-tokens.css");
    const scheme = (selector: string) => {
      const start = tokens.indexOf(`${selector}{`);
      return tokens.slice(start, tokens.indexOf("\n}", start));
    };
    const last = (block: string, name: string) => [...block.matchAll(new RegExp(`(?<![\\w-])${name}:([^;]+);`, "g"))].pop()?.[1];
    const common = {
      "--header-text": "var(--md-sys-color-on-surface)",
      "--header-link": "var(--crowdpoll-color-control)",
      "--header-button": "var(--crowdpoll-color-control)",
      "--on-header-button": "var(--crowdpoll-color-on-control)",
      "--search-field-background": "var(--crowdpoll-color-light-control)",
      "--tab-bar-background": "var(--header-paper)"
    };
    const perScheme: Array<[string, Record<string, string>]> = [
      [':root:not([data-theme="dark"])', { ...common, "--header-paper": "#ffffff", "--header-divider": "var(--header-paper-raised)",
        "--tab-bar-divider": "var(--header-paper-raised)", "--tab-text": "var(--crowdpoll-green-100-percent)",
        "--tab-active-text": "var(--header-paper-raised)", "--tab-indicator": "var(--header-paper-raised)" }],
      [':root[data-theme="dark"]', { ...common, "--header-paper": "var(--paper)", "--header-divider": "var(--md-sys-color-outline-variant)",
        "--tab-bar-divider": "#ffffff", "--tab-text": "var(--crowdpoll-green-50-percent)",
        "--tab-active-text": "#ffffff", "--tab-indicator": "#ffffff" }]
    ];
    for (const [selector, levers] of perScheme) {
      for (const [name, value] of Object.entries(levers)) {
        expect(last(scheme(selector), name), `${selector} ${name}`).toBe(value);
      }
    }
    const bar = read("header-tab-bar-m3.css");
    for (const use of [
      "background:var(--tab-bar-divider);",
      "color:var(--tab-text);",
      "color:var(--tab-active-text);",
      "background:var(--tab-indicator);",
      '.tab-bar .tab-icon [fill="#e8edf2" i]{ fill:var(--tab-bar-background); }',
      "background:var(--crowdpoll-color-light-control);   /* a light control, in both schemes */",
      "color:var(--crowdpoll-color-on-light-control);",
      "background:var(--search-field-background);",
      ".search-icon-btn{ color:var(--header-text); }",
      "color:var(--header-link);",
      "background:var(--header-button);",
      "color:var(--on-header-button);"
    ]) {
      expect(bar, use).toContain(use);
    }
    expect(read("single-column-m3.css")).toMatch(/\.tab-menu-btn\{[^}]*color:var\(--tab-text\);/);
  });

  it("draws secondary text, the Tab Bar's other tabs and the More tab and its menu in on-surface", () => {
    const rules: Array<[string, string]> = [
      ["pollCard-m3.css", ".card-face .poll-state-message{"],
      ["card-shell-m3.css", ".card-shell-face .card-shell-status{"],
      ["card-shell-m3.css", ".card-shell-body .oauth-sharing{"],
      ["card-shell-m3.css", ".card-shell-body .oauth-divider{"],
      ["card-shell-m3.css", ".card-shell-signin .card-shell-foot{"],
      ["line-graph-m3.css", ".line-graph-subtitle{"],
      ["line-graph-m3.css", ".line-graph-note{"],
      ["line-graph-m3.css", ".line-graph-legend-pct{"],
      ["line-graph-m3.css", ".line-graph-total{"],
      ["line-graph-m3.css", ".line-graph-svg text{"],
      ["empty-tab-line-m3.css", ".tab-empty{"],
      ["admin-search-m3.css", ".admin-result-row{"],
      ["single-column-m3.css", "#tabBar .tab-more{"],
      ["single-column-m3.css", ".tab-menu-item{"],
    ];
    const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    for (const [file, selector] of rules) {
      const onSurface = new RegExp("(^|\\n)\\s*" + escape(selector) + "[^}]*(color|fill):var\\(--md-sys-color-on-surface\\);");
      expect(read(file), selector).toMatch(onSurface);
    }
  });

  it("borders the header's Search field and the Search tab's field as a poll card is bordered", () => {
    expect(read("pollCard.css")).toMatch(/\.card-face\{[^}]*border:1px solid var\(--line\);/);
    expect(read("header-tab-bar-m3.css")).toMatch(/\.header-search,\s*\.header-search:focus-within\{[^}]*border:1px solid var\(--line\);/);
    expect(read("single-column-m3.css")).toMatch(/\.search-tab-form\{[^}]*border:1px solid var\(--line\);/);
  });

  it("fills the header's Search field and the Search tab's field from one token, in both schemes", () => {
    expect(read("header-tab-bar-m3.css")).toMatch(/\.header-search,\s*\.header-search:focus-within\{[^}]*background:var\(--search-field-background\);/);
    expect(read("single-column-m3.css")).toMatch(/\.search-tab-form\{[^}]*background:var\(--search-field-background\);/);
    expect(read("m3-tokens.css").match(/--search-field-background:/g)).toHaveLength(2);
    expect(read("m3-tokens.css")).not.toContain("--header-search-background");
  });

  it("fills the filled icon buttons (Refresh, back arrow, phone vote bar) as light controls, with no token of their own", () => {
    const tokens = read("m3-tokens.css");
    const block = (selector: string) => {
      const from = tokens.indexOf(`${selector}{`);
      return tokens.slice(from, tokens.indexOf("\n}", from));
    };
    expect(block(':root:not([data-theme="dark"])')).not.toContain("--icon-button-background");
    expect(block(':root[data-theme="dark"]')).not.toContain("--icon-button-background");
    expect(read("back-arrow-m3.css")).toMatch(/\.back-arrow\{[^}]*background:var\(--crowdpoll-color-light-control\);\s*color:var\(--crowdpoll-color-on-light-control\);/);
    expect(read("phone-card-m3.css")).toMatch(/\.vote-bar \.icon-btn\{[^}]*background:var\(--crowdpoll-color-light-control\);\s*color:var\(--crowdpoll-color-on-light-control\);/);
    // The M3 container role is its own token: chips, tonal buttons and pressed segments keep it.
    expect(tokens).toContain("--crowdpoll-color-alternate-control:var(--crowdpoll-tan-light);");
  });

  it("rounds the Search tab's field fully, as the header's Search field is, with the same padding around its magnifier", () => {
    const tab = /\.search-tab-form\{([^}]*)\}/.exec(read("single-column-m3.css"))![1]!;
    const header = /\.header-search,\s*\.header-search:focus-within\{([^}]*)\}/.exec(read("header-tab-bar-m3.css"))![1]!;
    for (const declaration of ["border-radius:var(--md-sys-shape-corner-full);", "padding:0 16px 0 8px;", "gap:4px;"]) {
      expect(tab, declaration).toContain(declaration);
      expect(header, declaration).toContain(declaration);
    }
    expect(read("phone-m3.css")).toMatch(/\.search-tab-form \.search-icon-btn,\s*\.search-tab-form \.header-search-clear\{ width:48px; height:48px; \}/);
  });

  // TWEAK169: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("makes the phone's Search tab field half the page wide, 30px high, centred and 8px under the Tab Bar", () => {
    const phone = read("phone-m3.css");
    const field = /\n\s*\.search-tab-form\{([^}]*)\}/.exec(phone)![1]!;
    expect(field).toContain("width:calc((100% + 28px) / 2);");
    expect(field).toContain("max-width:none;");
    expect(field).toContain("height:30px;");
    expect(field).toContain("margin-top:calc(var(--fixed-chrome-height-tabs, 0px) + var(--tab-bar-bevel-height) + 8px - var(--fixed-chrome-height, 0px) - 18px);");
    expect(field).not.toContain("margin:");
    // TWEAK172: a maximized card follows the field 12px under it, so the field keeps its own bottom margin.
    expect(phone).not.toContain("~ .all-markets .search-tab-form");
    expect(read("header-fixed-m3.css")).toContain(".container{ padding-top:calc(18px + var(--fixed-chrome-height,0px)); }");
  });

  // TWEAK170: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("sets every Search field in the labels font: the header's, the Search tab's and the admin page's", () => {
    const tab = /\.search-tab-form input\{([^}]*)\}/.exec(read("single-column-m3.css"))![1]!;
    expect(tab).toMatch(/font:inherit;[^}]*font-family:var\(--crowdpoll-branding-labels-font\);/);
    expect(read("header-tab-bar-m3.css")).toMatch(/\.header-search input,[^{]*\{\s*font-family:var\(--crowdpoll-branding-labels-font\);/);
    expect(read("admin-search-m3.css")).toMatch(/\.admin-search :is\(button, input, select\)\{\s*font-family:var\(--crowdpoll-branding-labels-font\);/);
    for (const sheet of ["phone-m3.css", "phone-admin-m3.css"]) {
      expect(read(sheet)).not.toMatch(/search[^{]*input[^{]*\{[^}]*font-family/);
    }
  });

  it("paints the header's two horizontal glows across the header and the Tab Bar from tokens, colour and strength set per scheme", () => {
    const tokens = read("m3-tokens.css");
    const scheme = (selector: string) => {
      const start = tokens.indexOf(`${selector}{`);
      return tokens.slice(start, tokens.indexOf("}", start));
    };
    for (const selector of [':root:not([data-theme="dark"])', ':root[data-theme="dark"]']) {
      for (const name of ["left-color", "left-strength", "right-color", "right-strength"]) {
        expect(scheme(selector), `${selector} --header-glow-${name}`).toMatch(new RegExp(`--header-glow-${name}:[^;]+;`));
      }
    }
    for (const name of ["left-at", "left-size", "right-at", "right-size"]) {
      expect(tokens, `--header-glow-${name}`).toMatch(new RegExp(`--header-glow-${name}:[^;]+;`));
    }
    const sheet = read("header-fixed-m3.css");
    const layer = sheet.slice(sheet.indexOf("#site-header::before{"), sheet.indexOf("}", sheet.indexOf("#site-header::before{")));
    expect(layer).toContain("position:fixed;");
    expect(layer).toContain("z-index:-1;");
    expect(layer).toContain("pointer-events:none;");
    expect(layer).toContain("background:var(--header-row-background);");
    expect(sheet).toMatch(/\.tab-bar-wrap::after\{[^}]*z-index:-1;[^}]*var\(--tab-bar-section-background\)/);
    expect(sheet).toMatch(/\.tab-bar-wrap::before\{[^}]*background:var\(--tab-bar-section-background\), var\(--tab-bar-background\);/);
    expect(tokens).toContain("--tab-bar-section-background:var(--crowdpoll-green-20-percent);");
    for (const side of [["left", "right"], ["right", "left"]]) {
      const [glow, toward] = side;
      expect(tokens).toContain(
        `linear-gradient(to ${toward}, color-mix(in srgb, var(--header-glow-${glow}-color) var(--header-glow-${glow}-strength), transparent) var(--header-glow-${glow}-at), transparent calc(var(--header-glow-${glow}-at) + var(--header-glow-${glow}-size)))`
      );
    }
  });

  it("declares the type roles the admin cards read", () => {
    const tokens = read("m3-tokens.css");
    for (const role of ["title-medium", "label-medium", "label-small"]) {
      for (const property of ["size", "line-height", "weight", "tracking"]) {
        expect(tokens, `${role}-${property}`).toContain(`--md-sys-typescale-${role}-${property}:`);
      }
    }
    expect(read("admin-card-m3.css")).not.toContain("--md-sys-typescale-title-medium-size:");
  });

  it("draws the chosen radio button's dot: no doubled pseudo-selector drops the rule", () => {
    const css = read("admin-card-m3.css");
    expect(css).not.toMatch(/::(before|after)::|::(before|after):|:checked:checked|:focus-visible:focus-visible/);
    expect(css).toContain(".poll-admin-card .m3-radio::before{");
    expect(css).toContain(".poll-admin-card .m3-radio:checked::before{ transform:scale(1); }");
  });

  it("rules the Settings Summary under the Public/Private paragraph as it is ruled above it", () => {
    const css = read("admin-card-m3.css");
    const selector = ".poll-admin-card .wizard-summary-who + .wizard-summary-text:not(.wizard-summary-invitation-message),\n" +
      ".poll-admin-card .wizard-summary-invitation-message + .wizard-summary-text{";
    const start = css.indexOf(selector);
    expect(start).toBeGreaterThan(-1);
    const body = css.slice(start + selector.length, css.indexOf("}", start));
    for (const declaration of ["margin-top:8px;", "padding-top:8px;", "border-top:1px solid var(--md-sys-color-outline-variant);"]) {
      expect(body).toContain(declaration);
    }
  });

  // TWEAK245: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("draws the Settings Summary's Copy poll link in the summary's own font, in the sharing sentence's line (TWEAK245)", () => {
    for (const sheet of ["admin-card-m3.css", "manage-card-m3.css"]) {
      const css = read(sheet);
      const rule = /\.poll-admin-card \.wizard-summary-copy-link\{([^}]*)\}/.exec(css);
      expect(rule, sheet).not.toBeNull();
      const body = rule![1];
      expect(body).toContain("display:inline-block;");
      expect(body).toContain("height:auto;");
      expect(body).toContain("padding:1px 8px;");
      expect(body).toContain("margin:0 0 0 4px;");
      expect(body).toContain("font:inherit;");
      expect(body).toContain("line-height:1.2;");
      // Outlined like the state buttons (Open, Close, Archive).
      expect(body).toContain("border:1px solid var(--md-sys-color-outline);");
      expect(body).not.toContain("label-medium");
    }
  });

  it("lifts the snackbar above the cookie banner, in its own sheet", () => {
    expect(read("snackbar-m3.css")).toContain("bottom:calc(16px + var(--cookie-banner-offset, 0px));");
    expect(read("snackbar-m3.css")).toMatch(/\.m3-snackbar--top\{\s*top:16px;\s*bottom:auto;/);
    expect(read("admin-card-m3.css")).not.toContain(".m3-snackbar");
  });

  it("sizes, colours and drains the timed snackbar's hourglass by the notice's own timer", () => {
    const css = read("snackbar-m3.css");
    expect(css).toMatch(/\.m3-snackbar--timed\{[^}]*padding-block:8px;/);
    expect(css).toMatch(/\.m3-snackbar-text\{[^}]*flex:1 1 auto;[^}]*min-width:0;[^}]*overflow-wrap:anywhere;/);
    expect(css).toMatch(/\.m3-snackbar-hourglass\{[^}]*flex:none;[^}]*width:22px;[^}]*height:32px;[^}]*margin-inline-start:12px;/);
    expect(css).toMatch(/\.hourglass-frame\{[^}]*stroke:var\(--md-sys-color-inverse-on-surface\);/);
    expect(css).toMatch(/\.hourglass-part\{[^}]*fill:var\(--crowdpoll-color-alternate-control\);/);
    const timed = css.match(/\.m3-snackbar--timed \.hourglass-part\{[^}]*\}/)?.[0] ?? "";
    expect(timed).toContain("transform-box:fill-box;");
    expect(timed).toContain("animation-duration:var(--m3-snackbar-timer);");
    expect(timed).toContain("animation-timing-function:linear;");
    expect(timed).toContain("animation-fill-mode:forwards;");
    const selectors = css.replace(/\/\*[\s\S]*?\*\//g, "").match(/[^{}]+(?=\{)/g) ?? [];
    expect(selectors.filter((s) => s.includes("is-shown") && s.includes("hourglass"))).toEqual([]);
    const reducedMotion = css.match(/@media \(prefers-reduced-motion: reduce\)\{[\s\S]*?\n\}/)?.[0] ?? "";
    expect(reducedMotion).toContain(".m3-snackbar--timed .hourglass-part{ animation:none; }");
  });

  it("sets a poll card's title in Oswald 450 and its subtitle in Oswald 250 at -0.04em, from the committed font", () => {
    const tokens = read("m3-tokens.css");
    expect(tokens).toContain("--crowdpoll-card-title-font:var(--crowdpoll-branding-title-font);");
    expect(tokens).toMatch(/--crowdpoll-card-title-weight:\d+;/);
    expect(tokens).toContain("--crowdpoll-card-subtitle-font:var(--crowdpoll-branding-title-font);");
    expect(tokens).toContain("--crowdpoll-card-subtitle-weight:250;");
    expect(tokens).toMatch(/--crowdpoll-card-subtitle-tracking:-?[\d.]+em;/);
    expect(tokens).toMatch(/--crowdpoll-card-title-tracking:-?[\d.]+em;/);
    const card = read("pollCard-m3.css");
    expect(card).toMatch(/\.card-viewport:not\(\.card-shell-viewport\) \.card-face \.poll-title\{\s*font-family:var\(--crowdpoll-card-title-font\);\s*font-weight:var\(--crowdpoll-card-title-weight\);\s*letter-spacing:var\(--crowdpoll-card-title-tracking\);\s*\}/);
    expect(card).toMatch(/\.card-viewport:not\(\.card-shell-viewport\) \.card-face \.poll-subtitle\{\s*font-family:var\(--crowdpoll-card-subtitle-font\);\s*font-weight:var\(--crowdpoll-card-subtitle-weight\);\s*letter-spacing:var\(--crowdpoll-card-subtitle-tracking\);\s*color:var\(--md-sys-color-on-surface\);\s*\}/);
    const fonts = read("fonts/fonts.css");
    expect(fonts).toContain('src: url("/fonts/oswald-latin.woff2")');
    expect(fonts).toContain('src: url("/fonts/oswald-latin-ext.woff2")');
  });

  it("sets the site's sans in Oswald, the card titles' face, keeping Roboto only for Google's sign-in button", () => {
    const tokens = read("m3-tokens.css");
    expect(tokens).toContain("--md-sys-typescale-font:var(--crowdpoll-branding-title-font);");
    expect(read("fonts/fonts.css")).not.toMatch(/Barlow|barlow-condensed/);
    expect(tokens).toContain("--crowdpoll-google-button-font:'Roboto', system-ui, -apple-system, \"Segoe UI\", sans-serif;");
    expect(read("card-shell-m3.css")).toContain(".card-shell-body .oauth-google{ background:#FFFFFF; border-color:#747775; color:#1F1F1F; font-family:var(--crowdpoll-google-button-font); }");
    const fonts = read("fonts/fonts.css");
    expect(fonts).toContain('src: url("/fonts/roboto-latin.woff2")');
  });

  it("names the font stacks once, as the branding fonts, and builds the other font tokens from them", () => {
    const tokens = read("m3-tokens.css");
    expect(tokens).toContain("--crowdpoll-branding-title-font:'Oswald', system-ui, -apple-system, \"Segoe UI\", sans-serif;");
    expect(tokens).toContain("--crowdpoll-branding-labels-font:'Carlito', Calibri, system-ui, -apple-system, \"Segoe UI\", sans-serif;");
    expect(tokens).toContain("--crowdpoll-branding-poll-labels-font:'Economica', \"Arial Narrow\", system-ui, -apple-system, \"Segoe UI\", sans-serif;");
    expect(tokens).toContain("--crowdpoll-branding-article-font:'Source Serif 4', Georgia, serif;");
    expect(tokens).toContain("--crowdpoll-branding-mono-font:'Roboto Mono', ui-monospace, Consolas, monospace;");
    expect(tokens).toContain("--md-sys-typescale-font:var(--crowdpoll-branding-title-font);");
    expect(tokens).toContain("--crowdpoll-card-title-font:var(--crowdpoll-branding-title-font);");
    expect(tokens).toContain("--crowdpoll-card-subtitle-font:var(--crowdpoll-branding-title-font);");
    expect(tokens).toContain("--crowdpoll-user-name-font:var(--crowdpoll-branding-labels-font);");
    expect(tokens).toContain("--crowdpoll-notes-font:var(--crowdpoll-branding-article-font);");
    // Google's sign-in button keeps a stack of its own, whatever the branding fonts are set to.
    expect(tokens).toContain("--crowdpoll-google-button-font:'Roboto', system-ui, -apple-system, \"Segoe UI\", sans-serif;");
    const fonts = read("fonts/fonts.css");
    for (const family of ["Oswald", "Roboto", "Source Serif 4", "Roboto Mono", "Carlito", "Economica"]) expect(fonts).toContain(`font-family: '${family}';`);
    // Carlito and Economica come in 400 and 700 only, each in its latin and latin-ext files.
    for (const face of ["carlito", "economica"]) for (const weight of ["400", "700"]) for (const subset of ["latin", "latin-ext"]) {
      expect(fonts).toContain(`src: url("/fonts/${face}-${weight}-${subset}.woff2")`);
      expect(existsSync(path.resolve(`src/public/fonts/${face}-${weight}-${subset}.woff2`)), `${face}-${weight}-${subset}`).toBe(true);
    }
    expect(fonts).toContain('src: url("/fonts/roboto-mono-latin.woff2")');
    expect(fonts).toContain('src: url("/fonts/roboto-mono-latin-ext.woff2")');
    // The legal pages' code is the one text in the mono font so far.
    expect(read("legal-m3.css")).toContain(".legal-doc code{ font-family:var(--crowdpoll-branding-mono-font); }");
  });

  it("sets each text in one of the branding fonts, and names a family only in the tokens and the Google button's stack", () => {
    const title = "font-family:var(--crowdpoll-branding-title-font);";
    const labels = "font-family:var(--crowdpoll-branding-labels-font);";
    const pollLabels = "font-family:var(--crowdpoll-branding-poll-labels-font);";
    const flatSheet = (name: string) => read(name).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ");
    const header = flatSheet("header-tab-bar-m3.css");
    expect(header).toContain(".site-header, .tab-bar-wrap, .tab-notice, .header-nav-link, .header-user{ " + title + " }");
    expect(header).toContain("#cookie-banner, .header-search input, .btn-header-ghost, .btn-header-primary, .search-kbd{ " + labels + " }");
    const card = flatSheet("pollCard-m3.css");
    expect(card).toContain(".card-face .vote-label{ " + pollLabels);
    // TWEAK138: a bar's label and percentage take their family from the bar tokens, which name the poll-labels font.
    expect(card).toContain(".card-face .result-label{ font-family:var(--crowdpoll-bar-label-font);");
    expect(card).toContain(".card-face .result-pct{ font-family:var(--crowdpoll-bar-pct-font);");
    expect(card).toContain(".card-face .vote-label{ " + title + " color:var(--md-sys-color-on-surface); }");
    expect(card).toContain(".card-face .poll-state-message{ " + labels);
    expect(card).toContain(".card-face .poll-totals, .card-face .poll-not-yet-voted{ " + title + " }");
    // The page default is the title font; the footer and the legal pages take the labels font.
    expect(flatSheet("pollCard.css")).toContain("html,body{ margin:0; padding:0;");
    expect(flatSheet("pollCard.css")).toMatch(/html,body\{[^}]*font-family:var\(--crowdpoll-branding-title-font\);/);
    expect(flatSheet("footer-m3.css")).toMatch(/\.site-footer\{[^}]*font-family:var\(--crowdpoll-branding-labels-font\);/);
    expect(flatSheet("legal-m3.css")).toMatch(/\.legal-doc\{[^}]*font-family:var\(--crowdpoll-branding-labels-font\);/);
    // No sheet names a family or the M3 type face itself: only the tokens and the Google button's stack do.
    const sheets = readdirSync(path.resolve("src/public")).filter((f) => f.endsWith(".css") && f !== "m3-tokens.css");
    for (const sheet of sheets) {
      const css = read(sheet).replace(/\/\*[\s\S]*?\*\//g, "");
      expect(css, sheet).not.toMatch(/'(Oswald|Roboto|Source Serif 4|Roboto Mono|Carlito|Economica)'/);
      expect(css, sheet).not.toContain("var(--md-sys-typescale-font)");
    }
  });

  it("paints a poll card's title section, from the card's top edge to its divider, with --card-head-background", () => {
    const tokens = read("m3-tokens.css");
    expect(tokens.match(/--card-head-background:var\(--crowdpoll-tan-light\);/g)).toHaveLength(2);
    const flatSheet = (name: string) => read(name).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ");
    expect(flatSheet("pollCard-m3.css")).toContain(".card-viewport:not(.card-shell-viewport) .card-face .poll-title-wrap{ margin:-18px -20px 10px; padding:12px 20px 8px; border-bottom:2px solid var(--line); border-radius:19px 19px 0 0; background:var(--card-head-background); }");
    expect(flatSheet("phone-card-m3.css")).toContain(".card-viewport:not(.card-shell-viewport) .card-face .poll-title-wrap{ margin:-20px -18px 12px; padding:12px 18px 8px; }");
    expect(read("pollCard.css")).not.toContain("--card-head-background");
    // Its own text and icon colours: as the card's in Light, black and green 100 % in Dark; a Follow that is on keeps the control green.
    const light = tokens.slice(0, tokens.indexOf(':root[data-theme="dark"]'));
    const dark = tokens.slice(tokens.indexOf(':root[data-theme="dark"]'));
    expect(light).toContain("--card-head-text:var(--md-sys-color-on-surface);");
    expect(light).toContain("--card-head-icon:var(--md-sys-color-on-surface-variant);");
    expect(dark).toContain("--card-head-text:#000000;");
    expect(dark).toContain("--card-head-icon:var(--crowdpoll-green-100-percent);");
    const card = read("pollCard-m3.css");
    expect(card).toContain(".card-viewport:not(.card-shell-viewport) .card-face .poll-title-wrap :is(.poll-title, .poll-subtitle){ color:var(--card-head-text); }");
    expect(card).toContain('.card-viewport:not(.card-shell-viewport) .card-face .poll-title-wrap :is(.share-btn, .maximize-btn, .bookmark-btn:not([aria-pressed="true"])){ color:var(--card-head-icon); }');
    // TWEAK88: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. Above phones the title's lines are 1.2 times its type, whatever size the clamp gives it.
    expect(card.match(/\.card-face \.poll-title\{[^}]*\}/)![0]).toContain("line-height:1.2;");
    expect(card).toMatch(/@media not all and \(max-width: 640px\)\{\s*\.card-face \.poll-title-row \.poll-title::before\{ height:max\(1lh, calc\(var\(--title-icon-size\) - 5px\)\); \}/);
  });

  it("holds the menu font tokens on Roboto, a committed font", () => {
    const tokens = read("m3-tokens.css");
    expect(tokens).toContain("--crowdpoll-menu-font:'Roboto', sans-serif;");
    expect(tokens).toMatch(/--crowdpoll-menu-weight:\d+;/);
    expect(tokens).toMatch(/--crowdpoll-menu-tracking:-?[\d.]*(em)?;/);
    expect(read("fonts/fonts.css")).toContain('src: url("/fonts/roboto-latin.woff2")');
  });

  it("uses Roboto, not Inter, as the legacy sheets' sans, and no longer ships Inter", () => {
    for (const sheet of ["site.css", "pollCard.css", "tabs.css", "m3-tokens.css", "fonts/fonts.css"]) {
      expect(read(sheet), sheet).not.toMatch(/'Inter'/);
    }
    expect(read("site.css")).toContain("font-family:var(--crowdpoll-branding-labels-font);");
    expect(read("tabs.css")).toContain("font-family:var(--crowdpoll-branding-labels-font);");
  });

  it("sets the sign-in cards' title in Oswald, and no longer ships Fraunces", () => {
    for (const sheet of ["site.css", "pollCard.css", "tabs.css", "m3-tokens.css", "fonts/fonts.css"]) {
      expect(read(sheet), sheet).not.toMatch(/Fraunces/);
    }
    expect(read("pollCard.css")).toMatch(/\.poll-title\{\s*font-family:var\(--crowdpoll-branding-title-font\);/);
    expect(read("pollCard.css")).toMatch(/\.live-results-title\{\s*font-family:var\(--crowdpoll-branding-labels-font\);/);
  });

  it("sets a poll's notes in Source Serif 4, from the committed font, and keeps read more in the sans", () => {
    const tokens = read("m3-tokens.css");
    expect(tokens).toContain("--crowdpoll-notes-font:var(--crowdpoll-branding-article-font);");
    expect(tokens).toMatch(/--crowdpoll-notes-weight:\d+;/);
    expect(tokens).toMatch(/--crowdpoll-notes-tracking:-?[\d.]+em;/);
    expect(tokens).toContain("--crowdpoll-notes-size:13px;");
    expect(tokens).toContain("--crowdpoll-notes-large-size:15px;");
    const phone = tokens.slice(tokens.indexOf("@media (max-width: 640px)"));
    expect(phone).toContain("--crowdpoll-notes-size:16px;");
    expect(phone).toContain("--crowdpoll-notes-large-size:18px;");
    const card = read("pollCard-m3.css");
    // TWEAK22: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The Voting Notes panel's body replaces the maximized notes panel.
    for (const rule of [card.match(/\.card-face \.poll-notes\{[^}]*\}/)![0], card.match(/\.poll-notes-float \.poll-notes-float-body\{[^}]*\}/)![0]]) {
      expect(rule).toContain("font-family:var(--crowdpoll-notes-font);");
      expect(rule).toContain("letter-spacing:var(--crowdpoll-notes-tracking);");
    }
    expect(card.match(/\.card-face \.poll-notes\{[^}]*\}/)![0]).toContain("font-size:var(--crowdpoll-notes-size);");
    expect(card).not.toContain(".maximized-notes");
    expect(card.match(/\.card-face \.poll-notes-more\{[^}]*\}/)![0]).toContain("font-family:var(--crowdpoll-branding-labels-font);");
    // The notes and Voting Instruction boxes space their lines by two card tokens, the poll grid's and the maximized card's.
    expect(tokens).toMatch(/--crowdpoll-notes-poll-grid-line-height:[\d.]+;/);
    expect(tokens).toMatch(/--crowdpoll-notes-maximized-line-height:[\d.]+;/);
    expect(card.match(/\.card-face \.poll-notes\{[^}]*\}/)![0]).toContain("--notes-line:calc(var(--crowdpoll-notes-poll-grid-line-height) * 1em);");
    // TWEAK22: the maximized card keeps its own notes box (TWEAK118 hid it for the .maximized-notes panel).
    expect(card).not.toContain(".maximized-card-viewport .poll-notes{ display:none; }");
    expect(card).not.toContain(".maximized-card-viewport .card-face .poll-notes{ --notes-line");
    expect(card.match(/\.poll-notes-float \.poll-notes-float-body\{[^}]*\}/)![0]).toContain("line-height:calc(var(--crowdpoll-notes-maximized-line-height) * 1em);");
    // TWEAK71: the Voting Instruction has its own two tokens, following the notes' by default.
    expect(tokens).toContain("--crowdpoll-voting-instruction-poll-grid-line-height:var(--crowdpoll-notes-poll-grid-line-height);");
    // TWEAK117: set apart on the maximized card, with no factor hidden in the rules.
    expect(tokens).toContain("--crowdpoll-voting-instruction-maximized-line-height:1.5;");
    const lineHeights = card.match(/line-height\)\s*\*\s*[\d.]+em/g) ?? [];
    expect(lineHeights.length).toBeGreaterThan(0);
    for (const use of lineHeights) expect(use, use).toMatch(/\* 1em$/);
    expect(card.match(/\.card-face \.voting-instruction\{[^}]*\}/)![0]).toContain("--notes-line:calc(var(--crowdpoll-voting-instruction-poll-grid-line-height) * 1em);");
    expect(card).toContain(".maximized-card-viewport .card-face .voting-instruction{ --notes-line:calc(var(--crowdpoll-voting-instruction-maximized-line-height) * 1em); }");
    // TWEAK81/TWEAK82: the Voting Instruction is set in the labels' face, on the card and in the maximized panel alike.
    expect(tokens).toContain("--crowdpoll-voting-instruction-font:var(--crowdpoll-branding-labels-font);");
    for (const rule of [card.match(/\.card-face \.voting-instruction\{[^}]*\}/)![0], card.match(/\.maximized-instruction\{[^}]*\}/)![0]]) {
      expect(rule).toContain("font-family:var(--crowdpoll-voting-instruction-font);");
      expect(rule).toContain("font-weight:var(--crowdpoll-voting-instruction-weight);");
      expect(rule).toContain("letter-spacing:var(--crowdpoll-voting-instruction-tracking);");
      expect(rule).not.toContain("--crowdpoll-notes-font");
    }
    for (const box of ["poll-notes", "voting-instruction"]) {
      expect(card.match(new RegExp("\\.card-face \\." + box + "\\{[^}]*\\}"))![0]).toContain("line-height:var(--notes-line);");
      expect(card.match(new RegExp("\\." + box + "-text\\.is-clipped::before\\{[^}]*\\}"))![0]).toContain("height:calc(100% - var(--notes-line));");
    }
    const fonts = read("fonts/fonts.css");
    expect(fonts).toContain('src: url("/fonts/source-serif-4-latin.woff2")');
    expect(fonts).toContain('src: url("/fonts/source-serif-4-latin-ext.woff2")');
  });

  it("scales the card title between 18px and Title Large's 20px", () => {
    expect(read("pollCard-m3.css")).toContain("font-size:clamp(18px, 1.8vw, var(--md-sys-typescale-title-large-size));");
    expect(read("m3-tokens.css")).toContain("--md-sys-typescale-title-large-size:20px;");
  });

  // LOGIN-VERIFICATION-CODE C19.
  it("holds only M3 tokens in the code entry sheet", () => {
    const css = read("code-entry-m3.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).not.toMatch(/#[0-9A-Fa-f]{3,8}\b/);
    expect(css).not.toMatch(/\b(rgba?|hsla?)\(/);
    for (const [, value] of css.matchAll(/font-size:\s*([^;}]+)/g)) expect(value!.trim()).toMatch(/^var\(--md-sys-typescale-/);
  });

  it("holds only M3 tokens in the line graph sheet", () => {
    const css = read("line-graph-m3.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).not.toMatch(/#[0-9A-Fa-f]{3,8}\b/);
    expect(css).not.toMatch(/\b(rgba?|hsla?)\(/);
    for (const [, value] of css.matchAll(/font-size:\s*([^;}]+)/g)) expect(value!.trim()).toMatch(/^var\(--md-sys-typescale-/);
    expect(css).not.toMatch(/\b(transition|animation)\s*:/);
    const line = css.match(/\.line-graph-line\{[^}]*\}/)![0].replace(/\s+/g, "");
    expect(line).toContain("stroke-linejoin:round;");
    expect(line).toContain("stroke-linecap:round;");
  });

  it("lays the line graph legend out as a table of 18px rows under a tight title block", () => {
    const css = read("line-graph-m3.css").replace(/\s+/g, "");
    expect(css.match(/\.line-graph\{[^}]*\}/)![0]).toContain("gap:4px;");
    expect(css.match(/\.line-graph-subtitle\{[^}]*\}/)![0]).toContain("margin:-4px00;");
    expect(css.match(/\.line-graph-plot\{[^}]*\}/)![0]).toContain("margin-top:8px;");
    const controls = css.match(/\.line-graph-controls\{[^}]*\}/)![0];
    expect(controls).toContain("margin-top:8px;");
    expect(controls).toContain("display:flex;");
    expect(css.match(/\.line-graph-show-all\{[^}]*\}/)![0]).toContain("margin:0;");
    expect(css.match(/\.line-graph-controls-start\{[^}]*\}/)![0]).toContain("flex:110;");
    expect(css.match(/\.line-graph-controls::after\{[^}]*\}/)![0]).toContain("flex:110;");
    const legend = css.match(/\.line-graph-legend\{[^}]*\}/)![0];
    expect(legend).toContain("display:grid;");
    expect(legend).toContain("grid-auto-flow:column;");
    expect(legend).toContain("grid-template-rows:repeat(var(--line-graph-legend-rows,1),auto);");
    expect(legend).toContain("grid-auto-columns:minmax(0,max-content);");
    expect(legend).toContain("column-gap:4px;");
    expect(css.match(/\.line-graph-legend\.is-measuring\{[^}]*\}/)![0]).toContain("grid-auto-columns:max-content;");
    const entry = css.match(/\.line-graph-legend-entry\{[^}]*\}/)![0];
    expect(entry).toContain("min-height:18px;");
    expect(entry).toContain("padding:0px2px;");
  });

  it("sets the line graph legend in the axis labels' size and outlines the show-all button", () => {
    const css = read("line-graph-m3.css").replace(/\s+/g, "");
    const legend = css.match(/\.line-graph-legend\{[^}]*\}/)![0];
    const axis = css.match(/\.line-graph-svgtext\{[^}]*\}/)![0];
    expect(legend).toContain("font-size:var(--md-sys-typescale-label-small-size);");
    expect(axis).toContain("font-size:var(--md-sys-typescale-label-small-size);");
    const showAll = css.match(/\.line-graph-show-all\{[^}]*\}/)![0];
    expect(showAll).toContain("border:1pxsolidvar(--md-sys-color-outline);");
    expect(showAll).toContain("font-size:var(--md-sys-typescale-label-small-size);");
    expect(showAll).toContain("height:24px;");
    expect(css.match(/\.line-graph-subtitle\{[^}]*\}/)![0]).toContain("font-size:var(--md-sys-typescale-label-small-size);");
  });

  it("sizes the line graph scale buttons as the show-all button and the legend dots at 9px", () => {
    const css = read("line-graph-m3.css").replace(/\s+/g, "");
    const segment = css.match(/\.line-graph-segment\{[^}]*\}/)![0];
    expect(segment).toContain("height:24px;");
    expect(segment).toContain("padding:012px;");
    expect(segment).toContain("font-size:var(--md-sys-typescale-label-small-size);");
    const dot = css.match(/\.line-graph-dot\{[^}]*\}/)![0];
    expect(dot).toContain("width:9px;");
    expect(dot).toContain("height:9px;");
  });

  it("sets the line graph title as the maximized card's title", () => {
    const css = read("line-graph-m3.css").replace(/\s+/g, "");
    const title = css.match(/\.line-graph-title\{[^}]*\}/)![0];
    expect(title).toContain("font-size:var(--md-sys-typescale-title-large-size);");
    expect(title).toContain("line-height:var(--md-sys-typescale-title-large-line-height);");
    expect(title).toContain("font-weight:var(--md-sys-typescale-title-large-weight);");
    expect(title).toContain("overflow-wrap:anywhere;");
  });

  it("lets a maximized card be only as tall as its bars need", () => {
    expect(read("pollCard-m3.css")).toContain(".maximized-card-flip{ min-height:0; }");
  });

  it("stacks the right column beside a maximized card as bordered panels, one per item, outside the phone layout", () => {
    const css = read("pollCard-m3.css");
    const rule = css.match(/\.maximized-space-right, \.maximized-space-below\{[^}]*\}/)![0];
    expect(rule).not.toContain("border:");
    expect(rule).toContain("gap:16px;");
    expect(rule).toContain("align-self:stretch;");
    const wide = css.slice(css.indexOf("@media not all and (max-width:640px){"));
    const panel = wide.match(/:is\(\.maximized-space-right, \.maximized-space-below\) > :is\(\.maximized-instruction, \.maximized-voters, \.maximized-graph\)\{[^}]*\}/)![0];
    expect(panel).toContain("border:1px solid var(--md-sys-color-outline-variant);");
    expect(panel).toContain("background:var(--paper-raised);");
    expect(wide).toContain(":is(.maximized-space-right, .maximized-space-below) > .maximized-graph:empty{ display:none; }");
  });

  it("pulses the Maximize button and shows its label while a pointer is over a grid card", () => {
    const css = read("pollCard-m3.css").replace(/\s+/g, " ");
    expect(css).toContain(".maximize-hint{ display:none; }");
    const hover = css.slice(css.indexOf("@media (hover:hover){"));
    expect(hover).toContain(".card-flip:not(.maximized-card-flip) .card-face:hover .maximize-btn{ color:var(--crowdpoll-color-control); animation:maximize-pulse 1.8s ease-out infinite; }");
    // TWEAK233: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Left of the button, centred, no arrow.
    expect(hover).toContain(".card-flip:not(.maximized-card-flip) .card-face:hover .maximize-hint{ display:block; position:absolute; top:calc(var(--title-icon-size) / 2); translate:0 -50%; right:calc(var(--title-icon-size) + 4px);");
    expect(css).not.toContain(".maximize-hint::after");
    expect(hover).toContain(".card-flip:not(.maximized-card-flip) .card-face .maximize-btn:hover + .maximize-hint{ display:none; }");
    expect(css).toContain("@keyframes maximize-pulse{");
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\{ \.card-flip:not\(\.maximized-card-flip\) \.card-face:hover \.maximize-btn\{ animation:none; box-shadow:/);
  });

  it("pulses every grid card's Maximize button on a touch phone until the first maximize on the page", () => {
    const css = read("pollCard-m3.css").replace(/\s+/g, " ");
    const selector = ":root:not(.maximize-hint-dismissed) .card-flip:not(.maximized-card-flip) .card-face .maximize-btn";
    expect(css).toContain(`@media (max-width: 640px) and (hover: none){ ${selector}{ color:var(--crowdpoll-color-control); animation:maximize-pulse 1.8s ease-out infinite; } }`);
    expect(css).toContain(`@media (max-width: 640px) and (hover: none) and (prefers-reduced-motion: reduce){ ${selector}{ animation:none; box-shadow:`);
  });

  it("draws Title Large semi-bold, at a weight every page loads", () => {
    expect(read("m3-tokens.css")).toContain("--md-sys-typescale-title-large-weight:600;");
    expect(read("pollCard-m3.css")).toContain("font-weight:var(--md-sys-typescale-title-large-weight);");
  });

  it("keeps Maximize beside the card title's first line, and sets Share and Follow at the end of the subtitle's line", () => {
    const css = read("pollCard-m3.css").replace(/\s+/g, " ");
    expect(css).toContain(".card-face .poll-title-row{ --title-icon-size:32px; display:block; position:relative; }");
    // TWEAK179: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The pencil sits with them.
    expect(css).toContain(".card-face .poll-title-row .bookmark-btn, .card-face .poll-title-row .share-btn, .card-face .poll-title-row .edit-poll-link, .card-face .poll-title-row .maximize-btn{ position:absolute; top:0;");
    expect(css).toContain(".card-face .poll-title-row .maximize-btn{ right:0; }");
    // Share and Follow hang below the title row, centred on the subtitle's line, Follow outermost.
    // Set on the section, so the subtitle beside the row reads it too.
    expect(css).toContain(".card-face .poll-title-wrap{ --subtitle-line:var(--md-sys-typescale-body-medium-line-height); }");
    expect(css).toContain(".card-face .poll-title-row .bookmark-btn, .card-face .poll-title-row .share-btn{ top:calc(100% + 4px + (var(--subtitle-line) - var(--title-icon-size)) / 2 + 6px); right:0; }");
    // A one-line title is shorter than Maximize: the row keeps Maximize's height, so Follow never meets it.
    expect(css).toContain(".card-face .poll-title-row:is(.has-share, .has-bookmark){ min-height:var(--title-icon-size); }");
    expect(css).toContain(".card-face .poll-title-row.has-bookmark .share-btn{ right:calc(var(--title-icon-size) - 4px); }");
    // The subtitle keeps their width clear, and its line even when empty; the class is the card's, not :has() (Chromium 105).
    expect(css).toContain(".card-face .poll-title-row:is(.has-share, .has-bookmark) + .poll-subtitle{ min-height:var(--subtitle-line); padding-right:calc(var(--title-icon-size) + 2px); }");
    expect(css).toContain(".card-face .poll-title-row.has-share.has-bookmark + .poll-subtitle{ padding-right:calc(2 * var(--title-icon-size) + 4px); }");
    // The title's first line keeps room for Maximize alone; 1lh (Chromium 109) follows a fallback of one title line.
    expect(css).toContain(".card-face .poll-title-row .poll-title::before{ content:''; float:right; width:calc(var(--title-icon-size) + 2px); height:1.27em;");
    expect(css).toContain("height:1lh; }");
    expect(css).not.toMatch(/\.has-(bookmark|share)[^{]*\.poll-title::before/);
  });

  it("sizes the Poll Bars' labels about 25 % larger than they were (13 to 16 px, 7 to 9 px, phones Label Large × 1.25)", () => {
    const js = read("pollCard.js");
    expect(js).toContain("const RESULTS_FONT_MIN = 9;");
    expect(js).toContain("const RESULTS_FONT_MAX = 16;");
  });

  // TWEAK138: the bar text's font, weight, spacing and size scale are tokens, set for Light and again for Dark.
  it("draws a bar's label and percentage from their own tokens, set in both schemes", () => {
    const tokens = read("m3-tokens.css").replace(/\/\*[\s\S]*?\*\//g, "");
    const dark = tokens.slice(tokens.indexOf(':root[data-theme="dark"]{')).split("}")[0]!;
    const light = tokens.slice(tokens.indexOf("--md-sys-typescale-label-large-tracking:0.1px;")).split("}")[0]!;
    const values: [string, string][] = [["font", "var(--crowdpoll-branding-poll-labels-font)"], ["weight", "var(--md-sys-typescale-label-large-weight)"], ["tracking", "var(--md-sys-typescale-label-large-tracking)"], ["size-scale", "1"]];
    // The type scale's defaults; tweaks 142-250 override them in both scheme blocks: twice the label-large weight
    // and tracking, at the label-large size.
    const lightScheme = tokens.slice(tokens.indexOf(':root:not([data-theme="dark"]){')).split("}")[0]!;
    const schemeValues: [string, RegExp][] = [
      ["font", /:var\(--crowdpoll-branding-poll-labels-font\);/],
      ["weight", /:calc\(var\(--md-sys-typescale-label-large-weight\)\*2\.0\);/],
      ["tracking", /:calc\( ?var\(--md-sys-typescale-label-large-tracking\) \* 2\);/],
      ["size-scale", /:1(\.0)?;/],
    ];
    for (const part of ["label", "pct"]) {
      for (const [prop, value] of values) {
        expect(light, `light ${part} ${prop}`).toContain(`--crowdpoll-bar-${part}-${prop}:${value};`);
      }
      for (const [name, block] of [["light", lightScheme], ["dark", dark]] as const) {
        for (const [prop, value] of schemeValues) {
          expect(block, `${name} ${part} ${prop}`).toMatch(new RegExp(`--crowdpoll-bar-${part}-${prop}${value.source}`));
        }
      }
    }
    const card = read("pollCard-m3.css").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ");
    for (const part of ["label", "pct"]) {
      const rule = card.slice(card.indexOf(`.card-face .result-${part}{`)).split("}")[0]!;
      expect(rule).toContain(`font-weight:var(--crowdpoll-bar-${part}-weight);`);
      expect(rule).toContain(`letter-spacing:var(--crowdpoll-bar-${part}-tracking);`);
      expect(rule).toContain(`font-size:calc(var(--bar-font-size, var(--md-sys-typescale-label-large-size)) * var(--crowdpoll-bar-${part}-size-scale));`);
    }
    const js = read("pollCard.js");
    expect(js).toContain("row.style.setProperty('--bar-font-size', fontSize + 'px');");
    expect(js).not.toContain("if (!phone) pct.style.fontSize = fontSize + 'px';");
  });

  it("sets the poll editor's support and help text in the labels font and the text colour", () => {
    const css = read("admin-card-m3.css");
    expect(css).toContain(".poll-admin-card :is(.m3-field-below, .m3-radio-support, .m3-switch-support, .wizard-note, .wizard-tz, .wizard-copy-note, .wizard-added-by, .wizard-locked, .wizard-review-note){\n  font-family:var(--crowdpoll-branding-labels-font);\n  color:var(--md-sys-color-on-surface);\n}");
    // After the earlier variant colour, and no later rule recolours these lines (tweaks 279-355 added rules after it);
    // errors and disabled rows are more specific.
    const helpRule = ".poll-admin-card :is(.m3-field-below, .m3-radio-support, .m3-switch-support, .wizard-note, .wizard-tz, .wizard-copy-note, .wizard-added-by, .wizard-locked, .wizard-review-note){";
    const later = css.slice(css.indexOf(helpRule) + helpRule.length).replace(/\/\*[\s\S]*?\*\//g, "");
    const helpClasses = ["m3-field-below", "m3-radio-support", "m3-switch-support", "wizard-note", "wizard-tz", "wizard-copy-note", "wizard-added-by", "wizard-locked", "wizard-review-note"];
    const recoloured = [...later.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, selectors, body]) => /(^|[;\s])color:/.test(body!) && helpClasses.some((name) => new RegExp(`\\.${name}(?![\\w-])`).test(selectors!)))
      .map(([, selectors]) => selectors!.trim());
    expect(recoloured).toEqual([]);
    expect(css).toContain(".poll-admin-card .m3-field.is-error .m3-field-support,");
  });

  it("draws the Tab Bar's bevel below the open tab's indicator", () => {
    const sheet = read("header-fixed-m3.css");
    expect(sheet).toContain(".tab-bar-wrap::after{ top:0; bottom:calc(-1 * var(--tab-bar-bevel-height)); height:auto;");
    // The strip under the Tab Bar on narrow screens starts below the bevel, so it does not cover it.
    expect(sheet).toContain("top:calc(100% + var(--tab-bar-bevel-height));");
  });

  it("draws the header's folded search like the default avatar: white on green 100 %, 32 px, in both schemes", () => {
    const tokens = read("m3-tokens.css");
    expect(tokens).toContain("--header-search-icon-size:32px;");
    expect(tokens).toContain("--header-search-icon-glyph-size:20px;");
    expect(tokens).toContain("--header-search-icon-background:var(--crowdpoll-green-100-percent);");
    expect(tokens).toContain("--header-search-icon-color:#FFFFFF;");
    // The Dark block alone (the phone sizes come after it, in their own :root).
    expect(tokens.slice(tokens.indexOf(':root[data-theme="dark"]')).split(/\r?\n\}/)[0]).not.toContain("--header-search-icon-");
    expect(read("avatar-default.svg")).toContain('<circle cx="32" cy="32" r="32" fill="#2C6A46"/>');
    // On phones, the size of the header avatar there (22 px).
    expect(tokens).toMatch(/@media \(max-width: 640px\)\{\s*:root\{[^}]*--header-search-icon-size:22px;\s*--header-search-icon-glyph-size:14px;/);
  });

  it("sets a Profile current value's label the same size as a new value's", () => {
    const rule = /\.card-shell-body \.card-shell-group:has\(\.profile-current\) > label\{([^}]*)\}/.exec(read("profile-editor-m3.css"))![1]!;
    expect(rule).not.toMatch(/font-size|line-height|font-weight|letter-spacing/);
  });

  it("draws a 6 px bevel along the bottom of the Tab Bar row, a dark line fading down", () => {
    const tokens = read("m3-tokens.css");
    expect(tokens).toContain("--tab-bar-bevel:linear-gradient(rgb(0 0 0 / 0.76) 0 1px, rgb(0 0 0 / 0.72) 1px 2px, rgb(0 0 0 / 0.48) 2px 3px, rgb(0 0 0 / 0.16) 3px 4px, rgb(0 0 0 / 0.06) 4px 5px, rgb(0 0 0 / 0.08) 5px 6px);");
    expect(tokens).toContain("--tab-bar-bevel-height:6px;");
    expect(read("header-fixed-m3.css")).toMatch(/\.tab-bar-wrap::after\{[^}]*background:var\(--tab-bar-bevel\) bottom \/ 100% var\(--tab-bar-bevel-height\) no-repeat, var\(--tab-bar-section-background\);/);
  });

  it("fills every filled button white on green 100 % in both schemes", () => {
    const tokens = read("m3-tokens.css");
    expect(tokens).toContain("--crowdpoll-filled-button:var(--crowdpoll-green-100-percent);");
    expect(tokens).toContain("--crowdpoll-on-filled-button:#FFFFFF;");
    // Set once in :root, so Dark draws them the same.
    expect(tokens.slice(tokens.indexOf(':root[data-theme="dark"]'))).not.toContain("--crowdpoll-filled-button:");
    expect(read("pollCard.css")).toContain("background:var(--crowdpoll-filled-button); color:var(--crowdpoll-on-filled-button);");
    expect(read("pollCard-m3.css")).toMatch(/\.card-face \.btn-vote\{[^}]*background:var\(--crowdpoll-filled-button\);\s*color:var\(--crowdpoll-on-filled-button\);/);
    expect(read("card-shell-m3.css")).toContain(".card-shell-face .card-shell-action .btn-primary{ background:var(--crowdpoll-filled-button); color:var(--crowdpoll-on-filled-button); }");
  });

  it("draws titles and subtitles in the title font black in Light and white in Dark", () => {
    const shell = read("card-shell-m3.css");
    expect(shell).toContain(".card-viewport.card-shell-viewport .card-shell-face :is(.poll-title, .poll-subtitle){ color:var(--md-sys-color-on-surface); }");
    expect(shell).toContain("#card-root:is(.profile-page, .settings-page) .card-shell-body :is(.card-shell-group > label, .settings-group-label){ color:var(--md-sys-color-on-surface); }");
    expect(read("pollCard-m3.css")).toMatch(/\n\.card-face \.poll-subtitle\{[^}]*color:var\(--md-sys-color-on-surface\);/);
    expect(read("admin-card-m3.css")).toMatch(/\.poll-admin-card \.wizard-summary \.poll-subtitle\{[^}]*color:var\(--md-sys-color-on-surface\);/);
  });

  it("sets the Profile and Site Settings cards' title a size up, their labels in the title font, and their icon centred in the title row", () => {
    const shell = read("card-shell-m3.css").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ");
    expect(shell).toContain(":is(.profile-page, .settings-page) .card-shell-face .poll-title{ font-size:var(--md-sys-typescale-headline-small-size); line-height:var(--md-sys-typescale-headline-small-line-height); }");
    expect(shell).toContain(":is(.profile-page, .settings-page) .card-shell-body :is(.card-shell-group > label, .settings-group-label){ font-family:var(--crowdpoll-branding-title-font); }");
    // The 48px icon is centred on the title row (32px, 48px on phones), and lets clicks through to the close control.
    expect(shell).toContain(":is(.profile-page, .settings-page) .card-shell-subtitle{ --card-shell-title-row-height:32px; margin-top:calc((var(--card-shell-title-row-height) - 48px) / 2 - var(--card-shell-title-row-height)); pointer-events:none; }");
    expect(shell).toContain(":is(.profile-page, .settings-page) .card-shell-subtitle .profile-avatar-wrap{ justify-content:center; }");
    expect(read("phone-m3.css")).toContain(":is(.profile-page, .settings-page) .card-shell-subtitle{ --card-shell-title-row-height:48px; }");
    // The login cards keep Title Large and their labels' font.
    expect(read("profile.html")).toContain('<main id="card-root" class="profile-page">');
    expect(read("settings.html")).toContain('<main id="card-root" class="settings-page">');
  });

  it("gives a poll card its own control colour, green 20 % in Dark (3:1 on the #707070 card), and keeps the head's icon colour in its title section", () => {
    const tokens = read("m3-tokens.css");
    const light = tokens.slice(0, tokens.indexOf(':root[data-theme="dark"]'));
    const dark = tokens.slice(tokens.indexOf(':root[data-theme="dark"]'));
    expect(light).toContain("--crowdpoll-color-control-on-card:var(--crowdpoll-color-control);");
    expect(light).toContain("--crowdpoll-color-on-control-on-card:var(--crowdpoll-color-on-control);");
    expect(dark).toContain("--crowdpoll-color-control-on-card:var(--crowdpoll-green-20-percent);");
    expect(dark).toContain("--crowdpoll-color-on-control-on-card:#00391E;");
    const card = read("pollCard-m3.css");
    expect(card).toContain(".card-face{ --crowdpoll-color-control:var(--crowdpoll-color-control-on-card); --crowdpoll-color-on-control:var(--crowdpoll-color-on-control-on-card); }");
    expect(card).toContain(".card-viewport:not(.card-shell-viewport) .card-face .poll-title-wrap{ --crowdpoll-color-control:var(--card-head-icon); }");
  });

  it("closes the card's title section with a 2px rule from edge to edge, matching the face's side padding", () => {
    const css = read("pollCard-m3.css").replace(/\s+/g, " ");
    expect(css).toContain(".card-viewport:not(.card-shell-viewport) .card-face .poll-title-wrap{ margin:-18px -20px 10px; padding:12px 20px 8px; border-bottom:2px solid var(--line);");
    const face = /\.card-face\s*\{([^}]*)\}/.exec(read("pollCard.css"))![1]!;
    expect(face).toMatch(/padding:\s*18px 22px 16px;/);
    expect(read("phone-card-m3.css").replace(/\s+/g, " ")).toContain(".card-viewport:not(.card-shell-viewport) .card-face .poll-title-wrap{ margin:-20px -18px 12px; padding:12px 18px 8px; }");
  });

  it("narrows a poll card face's side padding by 2px and its title section's top padding by 6px, at every width", () => {
    const card = read("pollCard-m3.css").replace(/\s+/g, " ");
    expect(card).toContain(".card-viewport:not(.card-shell-viewport) .card-face{ padding-left:20px; padding-right:20px; padding-bottom:12px; }");
    const phone = read("phone-card-m3.css").replace(/\s+/g, " ");
    expect(phone).toContain(".card-viewport:not(.card-shell-viewport) .card-face{ padding-left:18px; padding-right:18px; padding-bottom:18px; }");
    // The phone rule outranks phone-m3.css's shared 20px for every card-like surface.
    expect(read("phone-m3.css").replace(/\s+/g, " ")).toContain(".admin-search{ padding:20px; border-radius:20px; }");
  });

  it("shows the descenders of a phone poll card's clamped title without changing its line height", () => {
    const phone = read("phone-card-m3.css").replace(/\s+/g, " ");
    expect(phone).toContain(".card-flip .card-face .poll-title{ font-size:var(--md-sys-typescale-title-large-size); line-height:1.0; }");
    // The clip reaches 0.14em lower (Oswald's g, j, p, q, y), and the negative margin keeps the layout as it was.
    expect(phone).toContain("line-clamp:3; overflow:hidden; padding-bottom:0.14em; margin-bottom:-0.14em; }");
  });

  it("shows a three-line menu icon in place of the avatar button's chevron at every width, 24px outside the phone layout", () => {
    const app = read("app.js");
    expect(app).toContain('<svg class="avatar-btn-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M4 6h16M4 12h16M4 18h16"/></svg>');
    const css = read("header-tab-bar-m3.css");
    expect(css).toContain(".header-user .avatar-btn-chevron{ display:none; }");
    expect(css).toContain(".header-user .avatar-btn-menu-icon{ display:block; width:24px; height:24px; color:var(--header-text); }");
    expect(css).not.toContain(".header-user .avatar-btn-menu-icon{ display:none; }");
  });

  it("gives a guest the three-line menu icon alone at every width, and the menu lines between its groups", () => {
    const css = read("header-tab-bar-m3.css");
    expect(css).toContain(".header-user--guest .avatar-btn-chevron{ display:none; }");
    expect(css).toContain(".header-user--guest .avatar-btn-menu-icon{ display:block; width:24px; height:24px; color:var(--header-text); }");
    expect(css).toContain(".avatar-menu-divider{ height:1px; margin:4px 16px; background:var(--line); }");
  });

  it("keeps the poll-card title hover off the card-shell pages", () => {
    const selectors = read("site.css").match(/\.card-viewport:not\(\.maximized-card-viewport\)[^,{]*/g) ?? [];
    expect(selectors.length).toBeGreaterThan(0);
    for (const selector of selectors) expect(selector).toContain(":not(.card-shell-viewport)");
  });

  it("has no Tab Bar on the eleven pages other than the home page, so the fixed-chrome sheet's .tab-bar-wrap rule never applies there", () => {
    for (const file of Object.keys(PAGES)) {
      if (file === "index.html") continue;
      expect(read(file), file).not.toContain("tab-bar-wrap");
    }
  });
});

describe("the Tab Bar menu's icon row and lines", () => {
  it("draws the Refresh icon in the light control colours and the lines in --line", () => {
    const css = read("single-column-m3.css");
    expect(css).toContain(".tab-menu-actions{ display:flex; justify-content:flex-start;");
    // TWEAK161: See specs\20261129-003702-VOTING-FACE-INSTRUCTIONS for details
    expect(css).toContain('.tab-menu-action[data-action="close"]{ margin-left:auto; }');
    const header = read("header-tab-bar-m3.css");
    expect(header).toContain(".avatar-menu-actions{ display:flex; justify-content:flex-end;");
    expect(header).toMatch(/\.avatar-menu \.avatar-menu-close\{[^}]*width:30px; height:30px;[^}]*background:var\(--crowdpoll-color-light-control\); color:var\(--crowdpoll-color-on-light-control\);/);
    expect(css).toContain("background:var(--crowdpoll-color-light-control); color:var(--crowdpoll-color-on-light-control);");
    expect(css).toContain(".tab-menu-action svg{ width:18px; height:18px; }");
    expect(css).toContain(".tab-menu-divider{ height:1px; margin:4px 16px; background:var(--line); }");
  });
});

describe("the read more buttons' letter spacing", () => {
  // TWEAK88: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. Minus the label-medium tracking, no longer three quarters of it.
  it("is minus the label-medium tracking on the notes and the voting instruction", () => {
    const css = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8");
    for (const cls of ["poll-notes-more", "voting-instruction-more"]) {
      const start = css.indexOf(`.card-face .${cls}{\n  position:absolute;`);
      expect(start, cls).toBeGreaterThan(-1);
      const rule = css.slice(start, css.indexOf("}", start));
      expect(rule, cls).toContain("letter-spacing:calc(var(--md-sys-typescale-label-medium-tracking) * -1.0);");
    }
  });
});

// TWEAK165: See specs\20261129-003702-VOTING-FACE-INSTRUCTIONS for details
describe("a grid card's height above phones", () => {
  it("is 400px, while phones and the maximized card keep no minimum", () => {
    expect(read("pollCard.css")).toMatch(/\.card-flip\{[^}]*min-height:400px;/);
    expect(read("pollCard-m3.css")).toContain(".card-flip{ min-height:400px; }");
    expect(read("pollCard-m3.css")).toContain(".maximized-card-flip{ min-height:0; }");
    expect(read("single-column-m3.css")).toContain(".card-flip:not(.maximized-card-flip){ min-height:0; }");
    for (const file of ["pollCard.css", "pollCard-m3.css"]) expect(read(file), file).not.toMatch(/min-height:450px/);
  });
});

// TWEAK21: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
describe("every Close X (TWEAK21)", () => {
  const RING = "box-sizing:border-box; border:1px solid var(--crowdpoll-green-100-percent);";
  const read = (sheet: string) => readFileSync(path.join(publicDir, sheet), "utf8");

  it("has a 1px --crowdpoll-green-100-percent ring, after each control's own border:0", () => {
    for (const [sheet, selector, own] of [
      ["admin-card-m3.css", ".poll-admin-card .card-close{ ", ".poll-admin-card .card-close{ display:inline-flex;"],
      ["manage-card-m3.css", ".poll-admin-card .card-close{ ", ".poll-admin-card .card-close{ display:inline-flex;"],
      ["header-tab-bar-m3.css", ".avatar-menu .avatar-menu-close,\n.tab-notice-close{ ", ".tab-notice-close{\n"],
      ["single-column-m3.css", ".tab-menu-action[data-action=\"close\"]{ " + RING, ".tab-menu-action{ display:inline-flex;"],
      ["pollCard-m3.css", ".maximized-card-close,\n.card-face .voting-instruction-close,\n.voting-instruction-float-close{ ", ".maximized-card-close{\n"],
      ["card-shell-m3.css", ".card-shell-face .card-shell-close{ ", null]
    ] as const) {
      const css = read(sheet);
      const at = css.lastIndexOf(selector); // TWEAK88: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The ring's rule is the selector's last.
      expect(at, `${sheet}: ${selector}`).toBeGreaterThanOrEqual(0);
      expect(css.slice(at, css.indexOf("}", at)), sheet).toContain(RING);
      if (own) expect(css.indexOf(own), `${sheet}: the ring comes after ${own}`).toBeLessThan(at);
    }
  });

  it("makes the card pages' X (Log in and the others) a circle, not the production rounded square", () => {
    const css = read("card-shell-m3.css");
    const rule = css.slice(css.indexOf(".card-shell-face .card-shell-close{ "));
    expect(rule.slice(0, rule.indexOf("}"))).toContain("border-radius:var(--md-sys-shape-corner-full);");
  });
});

// TWEAK29: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
describe("the poll state buttons styled like Invite (TWEAK29)", () => {
  it("draws Start voting, End voting, Hide and Un-Hide in tan-light with black text, after the outlined rules", () => {
    for (const sheet of ["admin-card-m3.css", "manage-card-m3.css"]) {
      const css = readFileSync(path.join(publicDir, sheet), "utf8");
      const invite = css.indexOf(".poll-admin-card .invitees-invite-btn{");
      expect(css.slice(invite, css.indexOf("}", invite)), sheet).toContain("background:var(--crowdpoll-tan-light);");
      const rule = ".poll-admin-card .admin-state-btn:is(:disabled, [aria-disabled=" + String.fromCharCode(34) + "true" + String.fromCharCode(34) + "]){ border:0; background:var(--crowdpoll-tan-light); color:#000000; }";
      const at = css.indexOf(rule);
      expect(at, sheet).toBeGreaterThan(css.indexOf(".poll-admin-card .admin-state-btn:hover:not(:disabled){ background:transparent; }"));
      expect(at, sheet).toBeGreaterThan(css.indexOf(".poll-admin-card :is(.btn-header-ghost, .admin-state-btn, .admin-rescreen-btn):is(:disabled"));
      expect(css.slice(at - 120, at), sheet).toContain(".poll-admin-card .admin-state-btn:hover:not(:disabled)," + "\n");
      expect(css, sheet).toContain(".poll-admin-card .admin-state-btn:is(:disabled, [aria-disabled=" + String.fromCharCode(34) + "true" + String.fromCharCode(34) + "]){ opacity:0.38; cursor:default; }");
    }
  });
});

// TWEAK40: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
describe("the editors' Done bar in the phone card dialog (TWEAK40)", () => {
  it("sticks to the dialog's top, not a header height below it", () => {
    const dialog = readFileSync(path.join(publicDir, "card-dialog-m3.css"), "utf8");
    expect(dialog).toContain(".card-dialog .poll-admin-card .notes-editor-bar{ top:0; }");
    for (const sheet of ["admin-card-m3.css", "manage-card-m3.css"]) {
      const css = readFileSync(path.join(publicDir, sheet), "utf8");
      const at = css.indexOf(".poll-admin-card .notes-editor-bar{");
      expect(css.slice(at, css.indexOf("}", at)), sheet).toContain("top:var(--fixed-chrome-height,0px);");
    }
  });
});

// TWEAK41: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
describe("the Choices editor's second Done row (TWEAK41)", () => {
  it("is hidden off a phone and a flex row on one", () => {
    for (const sheet of ["admin-card-m3.css", "manage-card-m3.css"]) {
      expect(readFileSync(path.join(publicDir, sheet), "utf8"), sheet).toContain(".poll-admin-card .choices-done-row{ display:none; }");
    }
    for (const sheet of ["phone-admin-m3.css", "phone-manage-m3.css"]) {
      const css = readFileSync(path.join(publicDir, sheet), "utf8");
      expect(css.startsWith("@media (max-width: 640px){"), sheet).toBe(true);
      expect(css, sheet).toContain(".poll-admin-card .choices-done-row{ display:flex; justify-content:flex-end; padding:4px 8px 4px 16px; }");
    }
  });
});

// TWEAK43: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
describe("the Choices editor's second Done row, tinted (TWEAK43)", () => {
  it("takes the top bar's background and text colour on a phone", () => {
    for (const [phone, card] of [["phone-admin-m3.css", "admin-card-m3.css"], ["phone-manage-m3.css", "manage-card-m3.css"]]) {
      const css = readFileSync(path.join(publicDir, phone), "utf8");
      expect(css, phone).toContain(".poll-admin-card .choices-done-row{ background:var(--crowdpoll-color-light-control); color:var(--crowdpoll-color-on-light-control); border-radius:0 0 var(--md-sys-shape-corner-small) var(--md-sys-shape-corner-small); }");
      const top = readFileSync(path.join(publicDir, card), "utf8");
      const at = top.indexOf(".poll-admin-card .notes-editor-bar{");
      const bar = top.slice(at, top.indexOf("}", at));
      expect(bar, card).toContain("background:var(--crowdpoll-color-light-control);");
      expect(bar, card).toContain("color:var(--crowdpoll-color-on-light-control);");
    }
  });
});

// TWEAK44: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
describe("the poll list's title and subtitle (TWEAK44)", () => {
  it("take the card subtitle's font, weight and tracking, after the list's own weights", () => {
    for (const sheet of ["admin-search-m3.css", "manage-search-m3.css"]) {
      const css = readFileSync(path.join(publicDir, sheet), "utf8");
      const rule = ".admin-result-title,\n.admin-result-subtitle{\n  font-family:var(--crowdpoll-card-subtitle-font);\n  font-weight:var(--crowdpoll-card-subtitle-weight);\n  letter-spacing:var(--crowdpoll-card-subtitle-tracking);\n}\n";
      const at = css.indexOf(rule);
      expect(at, sheet).toBeGreaterThan(css.indexOf(".admin-result-subtitle{ font-weight:var(--md-sys-typescale-body-large-weight); }"));
      expect(at, sheet).toBeGreaterThan(css.indexOf("font-weight:var(--md-sys-typescale-title-medium-weight);"));
    }
    const tokens = readFileSync(path.join(publicDir, "m3-tokens.css"), "utf8");
    for (const name of ["--crowdpoll-card-subtitle-font:", "--crowdpoll-card-subtitle-weight:", "--crowdpoll-card-subtitle-tracking:"]) expect(tokens).toContain(name);
  });
});

// TWEAK45: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
describe("the poll list's title and subtitle sizes (TWEAK45)", () => {
  it("sizes the title label-large at 400 and the subtitle body-small at 300, on every device", () => {
    for (const sheet of ["admin-search-m3.css", "manage-search-m3.css"]) {
      const css = readFileSync(path.join(publicDir, sheet), "utf8");
      const after44 = css.indexOf("TWEAK44: See specs");
      const title = css.indexOf(".admin-result-title{\n  font-size:var(--md-sys-typescale-label-large-size);");
      const subtitle = css.indexOf(".admin-result-subtitle{\n  font-size:var(--md-sys-typescale-body-small-size);");
      expect(title, sheet).toBeGreaterThan(after44);
      expect(subtitle, sheet).toBeGreaterThan(title);
      expect(css.slice(title, css.indexOf("}", title)), sheet).toContain("font-weight:400;");
      expect(css.slice(subtitle, css.indexOf("}", subtitle)), sheet).toContain("font-weight:300;");
    }
    for (const sheet of ["phone-admin-m3.css", "phone-manage-m3.css"]) {
      const css = readFileSync(path.join(publicDir, sheet), "utf8");
      expect(css, sheet).not.toMatch(/\.admin-result-(?:title|subtitle)\s*[,{][^}]*font-size/);
    }
  });
});

// TWEAK47: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
// TWEAK52: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The Voting Notes in the same rules.
describe("the three message fields wider than a phone, and their line on every device (TWEAK47-TWEAK50, TWEAK52)", () => {
  for (const card of ["admin-card-m3.css", "manage-card-m3.css"]) {
    it(`${card} sets it in the phone's type with a line above it, off phones only`, () => {
      const css = readFileSync(path.resolve("src/public", card), "utf8");
      const at = css.indexOf("TWEAK47");
      expect(at).toBeGreaterThan(-1);
      const block = css.slice(at);
      expect(block).toContain("@media not all and (max-width: 640px){");
      // TWEAK50: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. Both message fields.
      expect(block).toContain(".poll-admin-card :is(.m3-field--link-preview, .m3-field--email-message, .m3-field--poll-notes) :is(.wizard-notes-preview, .notes-editor-text){");
      expect(block).toContain(".poll-admin-card :is(.m3-field--link-preview, .m3-field--email-message, .m3-field--poll-notes) .wizard-notes-preview{\n    min-height:24px;\n    padding-block:8px;\n  }");
      expect(block).toContain("font-family:var(--crowdpoll-branding-labels-font);");
      // TWEAK48: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The size and line set by hand on /admin, on both pages.
      expect(block).toContain("font-size:max(14px, var(--md-sys-typescale-body-small-size));");
      expect(block).toContain("line-height:16px;");
      // TWEAK49: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The line above is outside the media query, so phones draw it too.
      const media = block.slice(block.indexOf("@media"), block.indexOf("\n}\n", block.indexOf("@media")) + 3);
      expect(media).not.toContain("box-shadow");
      expect(block).toContain(".poll-admin-card :is(.m3-field--link-preview, .m3-field--email-message, .m3-field--poll-notes) .wizard-notes-preview{ box-shadow:inset 0 1px 0 var(--md-sys-color-on-surface); }");
    });
  }
});

// TWEAK51: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
// TWEAK53: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. /manage's text area is now the rich field, so TWEAK51's rules for it are gone.
describe("/manage's Link Preview Message is the rich field, with no text-area rules (TWEAK51, TWEAK53)", () => {
  it("keeps no TWEAK51 rule in manage-card-m3.css", () => {
    const css = readFileSync(path.resolve("src/public/manage-card-m3.css"), "utf8");
    expect(css).not.toContain("TWEAK51");
    expect(css).not.toContain(".m3-field--link-preview .m3-field-input");
  });
});
