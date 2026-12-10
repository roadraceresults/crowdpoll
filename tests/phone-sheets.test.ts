/**
 * The phone layout's sheets (contracts/phone-layout.md): one `@media (max-width: 640px)` block each,
 * sized from the tokens, coloured from the tokens, and the phone type scale beside the tokens.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { withoutTweakComments } from "./helpers/tweak-comments";

const publicDir = path.resolve("src/public");
const read = (name: string) => {
  const text = readFileSync(path.join(publicDir, name), "utf8");
  return name.endsWith(".css") ? withoutTweakComments(text) : text;
};
const PHONE_QUERY = "(max-width: 640px)";
// TWEAK88: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The small phones' query, allowed in phone-m3.css only.
const SMALL_PHONE_QUERY = "(max-width: 480px)";
// TWEAK200: manage.html's copy of the admin sheet is a phone sheet too.
const PHONE_SHEETS = ["phone-m3.css", "phone-card-m3.css", "phone-admin-m3.css", "phone-manage-m3.css"];

const PHONE_SCALE: Record<string, [number, number]> = {
  "headline-small": [30, 40],
  "title-large": [25, 35],
  "title-medium": [20, 30],
  "title-small": [18, 25],
  "body-large": [20, 30],
  "body-medium": [18, 25],
  "body-small": [15, 20],
  "label-large": [18, 25],
  "label-medium": [15, 20],
  "label-small": [15, 18]
};

function blockAt(css: string, open: number): string {
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) return css.slice(open, i + 1);
  }
  throw new Error("unbalanced braces");
}

/** The declarations of every rule in the sheet whose selector list names `selector` exactly, comments left out. */
function declarationsOf(css: string, selector: string): string {
  const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  return rules
    .filter(([, selectors]) => selectors!.split(",").some((one) => one.trim() === selector))
    .map(([, , body]) => body)
    .join(";")
    .replace(/\s+/g, "");
}

describe("the phone type scale", () => {
  it("redefines every typescale role under the phone query, beside the tokens (contract P2)", () => {
    const tokens = read("m3-tokens.css");
    const blocks = tokens.split(`@media ${PHONE_QUERY}`);
    expect(blocks).toHaveLength(2);
    const block = blockAt(blocks[1]!, blocks[1]!.indexOf("{")).replace(/\s+/g, "");
    expect(block.startsWith("{:root{")).toBe(true);
    for (const [role, [size, line]] of Object.entries(PHONE_SCALE)) {
      expect(block, role).toContain(`--md-sys-typescale-${role}-size:${size}px;`);
      expect(block, role).toContain(`--md-sys-typescale-${role}-line-height:${line}px;`);
    }
    expect(tokens).toContain("--md-sys-typescale-title-large-size:20px;");
  });
});

describe("the phone sheets", () => {
  for (const name of PHONE_SHEETS) {
    it(`${name} is one phone-query block holding only tokens`, () => {
      const css = read(name);
      expect(css.trimStart().startsWith(`@media ${PHONE_QUERY}{`)).toBe(true);
      // TWEAK88: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. phone-m3.css alone may end with one small-phone block (TWEAK59, TWEAK67–TWEAK69, TWEAK76).
      const body = css.trim();
      const rest = body.slice(body.indexOf("{") + blockAt(body, body.indexOf("{")).length).trim();
      if (name === "phone-m3.css" && rest) {
        expect(rest.startsWith(`@media ${SMALL_PHONE_QUERY}{`)).toBe(true);
        expect(blockAt(rest, rest.indexOf("{")).length).toBe(rest.length - rest.indexOf("{"));
      } else expect(rest).toBe("");
      expect(css).not.toContain("/*");
      expect(css).not.toMatch(/font-size:\s*[\d.]+(px|rem|em)/);
      expect(css).not.toMatch(/font:\s*[^;]*\d(px|rem|em)/);
      expect(css).not.toMatch(/(^|[{;\s])--md-sys-[a-z-]+:/);
      expect(css).not.toContain("prefers-color-scheme");
      expect(css).not.toContain("data-theme");
      expect(css).not.toMatch(/#[0-9A-Fa-f]{3,8}\b/);
      expect(css).not.toMatch(/\b(rgba?|hsla?)\(/);
      // Type is scaled up only, except the phone header's user name (Label Medium × 0.9) and its nav links
      // (Label Small × 0.7 on a × 0.9 line), set by hand; any other scale below 1 is a mistake.
      const shrunk = [...css.matchAll(/var\(--md-sys-typescale-([a-z-]+)\)\s*\*\s*([\d.]+)/g)]
        .filter(([, , factor]) => Number(factor) < 1).map(([, role, factor]) => `${role} × ${Number(factor)}`);
      expect(shrunk).toEqual(name === "phone-m3.css" ? ["label-medium-size × 0.9", "label-small-size × 0.7", "label-small-size × 0.9"] : []);
    });
  }

  it("keeps the page at least 480px wide (contract P1)", () => {
    expect(declarationsOf(read("phone-m3.css"), ".page")).toContain("min-width:480px");
  });

  it("uses the query the scripts ask about", () => {
    expect(read("pollCard.js")).toContain(`const PHONE_LAYOUT_QUERY = '${PHONE_QUERY}';`);
  });

  it("links the frame sheet last on every page, and the card and admin sheets after it on theirs", () => {
    const pages = readdirSync(publicDir).filter((name) => name.endsWith(".html"));
    expect(pages.length).toBeGreaterThanOrEqual(12);
    for (const page of pages) {
      const sheets = [...read(page).matchAll(/<link rel="stylesheet" href="\/([^"/]+)">/g)].map((m) => m[1]);
      const expected = page === "index.html" ? ["phone-m3.css", "phone-card-m3.css"] : page === "admin.html" ? ["phone-m3.css", "phone-admin-m3.css"]
        : page === "manage.html" ? ["phone-m3.css", "phone-manage-m3.css"] : ["phone-m3.css"]; // TWEAK200
      expect(sheets.slice(-expected.length), page).toEqual(expected);
    }
  });
});

// TWEAK278: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("the administrators' head on a phone (TWEAK278)", () => {
  it("fits the toolbar to the back arrow and pulls the tabs up, keeping each tab 48px", () => {
    const css = read("phone-admin-m3.css");
    expect(declarationsOf(css, ".admin-toolbar")).toBe("gap:16px;min-height:30px;margin-top:4px;margin-bottom:0;");
    expect(declarationsOf(css, ".admin-tab-bar")).toContain("margin:-6px010px;");
    expect(declarationsOf(css, ".admin-tab-bar .tab")).toContain("min-height:48px;");
    // TWEAK54: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. /manage's head the same.
    const manage = read("phone-manage-m3.css");
    expect(declarationsOf(manage, ".admin-toolbar")).toBe("gap:16px;min-height:30px;margin-top:4px;margin-bottom:0;");
    expect(declarationsOf(manage, ".admin-tab-bar")).toContain("margin:-6px010px;");
    expect(declarationsOf(manage, ".admin-tab-bar .tab")).toContain("min-height:48px;");
  });
});

describe("touch targets in the phone layout (contract P3)", () => {
  /** A 48px control whose transparent ::after reaches 8px past each edge. */
  const HALOED: Record<string, string[]> = {
    "phone-m3.css": [
      ".header-actions .btn-header-ghost",
      ".header-actions .btn-header-primary",
      "#cookie-banner button",
      ".card-shell-face .btn-vote",
      ".card-shell-face .card-shell-close"
    ],
    "phone-card-m3.css": [
      ".card-face .btn-vote",
      ".card-face .live-link",
      ".card-face .icon-btn",
      ".card-face .poll-title-row .bookmark-btn",
      ".card-face .poll-title-row .maximize-btn",
      ".vote-bar .icon-btn",
      ".vote-bar .vote-bar-submit"
    ]
  };
  /** A control that is itself at least 64px tall across its container. */
  const ROWS: Record<string, string[]> = {
    "phone-m3.css": [".card-shell-body label.checkbox", ".card-shell-body .settings-group label"],
  };

  for (const [sheet, selectors] of Object.entries(HALOED)) {
    for (const selector of selectors) {
      it(`${sheet}: ${selector} reaches a 48px target with its halo`, () => {
        const css = read(sheet);
        expect(declarationsOf(css, `${selector}::after`)).toContain("position:absolute;inset:-8px");
        // The drawn control may be shorter (the header's 34px buttons, the card's 40px ones); its 8px halo on each
        // side makes up the 48px target.
        const height = Number(/(?:^|;)height:(\d+)px/.exec(declarationsOf(css, selector))?.[1]);
        expect(height + 16).toBeGreaterThanOrEqual(48);
      });
    }
  }

  // TWEAK276: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  // TWEAK277: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. 30px, not TWEAK276's 24px.
  it("phone-m3.css: .back-arrow is 30px with an 18px arrow, and keeps its 8px halo (TWEAK276, TWEAK277)", () => {
    const css = read("phone-m3.css");
    expect(declarationsOf(css, ".back-arrow")).toBe("width:30px;height:30px;overflow:visible;");
    expect(declarationsOf(css, ".back-arrow svg")).toBe("width:18px;height:18px;");
    expect(css).toMatch(/\.back-arrow::after,[^{]*\{ content:''; position:absolute; inset:-8px; \}/);
  });

  for (const [sheet, selectors] of Object.entries(ROWS)) {
    for (const selector of selectors) {
      it(`${sheet}: ${selector} is a 64px row`, () => {
        expect(declarationsOf(read(sheet), selector)).toContain("min-height:64px");
      });
    }
  }

  it("phone-m3.css: keeps the Tab Bar to one row: 13px labels, a fixed kebab, no More, no Refresh, each control a 48px target", () => {
    const css = read("phone-m3.css");
    const tab = declarationsOf(css, "#tabBar .tab");
    expect(tab).toContain("min-height:50px");
    expect(tab).toContain("padding:010px;");
    expect(tab).toContain("font-size:calc(var(--md-sys-typescale-label-small-size)-2px);");
    expect(tab).toContain("line-height:calc(var(--md-sys-typescale-label-small-line-height)-3px);");
    // A 32px circle with a 4px pulse, whose ::after reaches 16px outward and 9px above and below.
    expect(declarationsOf(css, ".tab-scroll-arrow:not([hidden])")).toContain("height:32px;min-height:0;align-self:center;");
    expect(declarationsOf(css, ".tab-scroll-arrow.is-idle")).toBe("animation-name:tab-arrow-pulse-small;");
    expect(css).toContain("70%{ box-shadow:0 0 0 4px");
    expect(declarationsOf(css, ".tab-scroll-arrow::after")).toContain("inset:-9px0;");
    expect(declarationsOf(css, ".tab-scroll-arrow--left::after")).toBe("left:-16px;");
    expect(declarationsOf(css, ".tab-scroll-arrow--right::after")).toBe("right:-16px;");
    // The kebab sits in the bar's row, after the right arrow, and opens the menu just under the bar.
    const kebab = declarationsOf(css, ".tab-bar-wrap .tab-menu-btn");
    expect(kebab).toContain("position:relative;right:auto;top:auto;align-self:center;width:40px;height:40px;");
    expect(declarationsOf(css, ".tab-bar-wrap .tab-menu-btn .tab-menu-list")).toBe("display:none;");
    expect(declarationsOf(css, ".tab-bar-wrap .tab-menu-btn .tab-menu-kebab")).toBe("display:block;");
    expect(declarationsOf(css, ".tab-menu")).toContain("top:100%;");
    for (const [selector, size] of [[".tab-bar-wrap .tab-menu-btn", 40], [".tab-bar-wrap .maximized-back", 36]] as const) {
      expect(declarationsOf(css, `${selector}::after`), selector).toContain("position:absolute;inset:-8px");
      expect(declarationsOf(css, selector), selector).toContain(`width:${size}px;height:${size}px;`);
    }
    // No row under the bar, except for the maximized Back.
    expect(declarationsOf(css, ".tab-bar-wrap")).toContain("margin-bottom:0;");
    expect(declarationsOf(css, ".tab-bar-wrap:has(> #maximizedBack:not([hidden]))")).toBe("margin-bottom:calc(40px+var(--refresh-gap));");
    expect(declarationsOf(css, ".tab-bar-wrap .tab-refresh--icon")).toContain("display:none;");
    expect(declarationsOf(css, "#tabBar .tab-more")).toContain("display:none;");
  });

  it("phone-card-m3.css: the Poll Tab Menu in its own tokens, which start at the main tab bar's colours in both schemes (TWEAK131)", () => {
    const css = read("phone-card-m3.css");
    const tokens = read("m3-tokens.css");
    expect(declarationsOf(css, ".extras-tabs")).toContain("background:var(--crowdpoll-poll-tab-background);");
    expect(declarationsOf(css, ".extras-tab")).toContain("color:var(--crowdpoll-poll-tab-text);");
    expect(declarationsOf(css, ".extras-tab .tab-icon")).toContain("color:var(--crowdpoll-poll-tab-icon);");
    expect(declarationsOf(css, ".extras-tab.is-active")).toBe("color:var(--crowdpoll-poll-tab-active-text);");
    expect(declarationsOf(css, ".extras-tab.is-active .tab-icon")).toBe("color:var(--crowdpoll-poll-tab-active-icon);");
    expect(declarationsOf(css, ".extras-tab.is-active::after")).toContain("background:var(--crowdpoll-poll-tab-active-indicator);");
    expect(declarationsOf(css, '.extras-tab[aria-disabled="true"]')).toContain("color:var(--crowdpoll-poll-tab-disabled-text);");
    expect(declarationsOf(css, '.extras-tab[aria-disabled="true"] .tab-icon')).toBe("color:var(--crowdpoll-poll-tab-disabled-icon);");
    for (const [token, value] of [
      ["background", "var(--tab-bar-background)"],
      ["text", "var(--tab-text)"],
      ["icon", "var(--tab-text)"],
      ["active-text", "var(--tab-active-text)"],
      ["active-icon", "var(--tab-active-text)"],
      ["active-indicator", "var(--tab-indicator)"],
      ["disabled-text", "color-mix(in srgb, var(--md-sys-color-on-surface) 38%, transparent)"],
      ["disabled-icon", "color-mix(in srgb, var(--md-sys-color-on-surface) 38%, transparent)"]
    ]) {
      expect(tokens.split(`--crowdpoll-poll-tab-${token}:${value};`), token).toHaveLength(3);
    }
  });

  it("pollCard-m3.css: the notes in a card's notes colours (TWEAK22: no maximized notes panel)", () => {
    const css = read("pollCard-m3.css");
    expect(declarationsOf(css, ".card-face .poll-notes")).toContain("background:var(--poll-notes-background);");
    expect(declarationsOf(css, ".card-face .poll-notes")).toContain("color:var(--md-sys-color-on-surface);");
    expect(css).not.toContain(".maximized-notes");
  });

  it("phone-m3.css: fits the header on one row, 8px edges, 10px gaps, 24px logo and avatar, Search beside Create Poll, the user name on up to two right-aligned lines in the spare width, each control a 64px-tall target", () => {
    const css = read("phone-m3.css");
    expect(declarationsOf(css, "#site-header")).toContain("padding-inline:8px");
    expect(declarationsOf(css, ".site-header")).toContain("gap:10px;");
    expect(declarationsOf(css, ".brand-logo")).toBe("width:24px;height:auto;");
    expect(declarationsOf(css, ".brand-wordmark")).toBe("height:26px;width:auto;");
    expect(declarationsOf(css, ".header-search-tab-btn")).toContain("width:var(--header-search-icon-size);padding:0;");
    expect(declarationsOf(css, ".header-search-tab-btn .search-icon")).toBe("box-sizing:border-box;width:var(--header-search-icon-size);height:var(--header-search-icon-size);padding:calc((var(--header-search-icon-size)-var(--header-search-icon-glyph-size))/2);border-radius:50%;background:var(--header-search-icon-background);color:var(--header-search-icon-color);");
    expect(declarationsOf(css, ".site-header > .header-search-tab-btn")).toBe("margin-left:auto;");
    expect(declarationsOf(css, ".header-search-tab-btn + .header-nav")).toBe("margin-left:0;");
    expect(declarationsOf(css, ".header-user .avatar-btn .avatar")).toBe("width:24px;height:24px;");
    expect(declarationsOf(css, ".header-user .avatar-btn-chevron")).toBe("display:none;");
    expect(declarationsOf(css, ".header-user .avatar-btn-menu-icon")).toBe("display:block;width:20px;height:20px;color:var(--header-text);");
    expect(css).toContain(".header-user .avatar-btn{ gap:2px; }");
    expect(css).toContain(".tab-menu-action{ width:36px; height:36px; }");
    expect(css).toContain(".tab-menu-action svg{ width:22px; height:22px; }");
    expect(css).toContain(".avatar-menu .avatar-menu-close{ width:36px; height:36px; min-height:0; }");
    expect(css.replace(/\s+/g, " ")).toContain(".header-actions .btn-header-primary{ position:relative; height:34px; padding:0 22px;");
    expect(declarationsOf(css, ".site-header > .header-actions")).toBe("flex-shrink:1;min-width:0;");
    // A member's name takes the row's spare width, 5px after Create Poll, so Search and Create Poll stay beside the wordmark.
    expect(declarationsOf(css, ".site-header > .header-actions:has(#header-username)")).toBe("flex-grow:1;justify-content:flex-end;margin-left:-5px;");
    expect(declarationsOf(css, ".site-header > .header-actions:has(#header-username) > .header-user")).toBe("flex-grow:1;");
    expect(declarationsOf(css, ".header-nav-icon")).toContain("width:22px;height:22px;");
    // The user name: 2px from the avatar, at most two right-aligned lines of 13.5px on 15px, then an ellipsis.
    expect(declarationsOf(css, ".header-user")).toBe("gap:2px;min-width:0;");
    expect(declarationsOf(css, "#header-username")).toBe(
      "flex-grow:1;min-width:0;max-width:none;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;text-align:right;padding-right:5px;line-clamp:2;" +
        "overflow:hidden;white-space:normal;overflow-wrap:anywhere;" +
        "font-size:calc(var(--md-sys-typescale-label-medium-size)*0.9);line-height:calc(var(--md-sys-typescale-label-medium-size)*1.0);",
    );
    expect(declarationsOf(read("header-tab-bar-m3.css"), "#header-username")).toBe("font-family:var(--crowdpoll-user-name-font);letter-spacing:-0.04em;");
    expect(read("m3-tokens.css")).toContain("--crowdpoll-user-name-font:var(--crowdpoll-branding-labels-font);");
    // "Create" over "Poll": Label Small x 0.7 (10.5px) on two 13.5px lines, 27px tall.
    expect(declarationsOf(css, ".header-nav-link")).toContain("width:min-content;height:48px;padding:0;margin:0;white-space:normal;");
    expect(declarationsOf(css, ".header-nav-link")).toContain("font-size:calc(var(--md-sys-typescale-label-small-size)*0.7);line-height:calc(var(--md-sys-typescale-label-small-size)*0.9);");
    for (const selector of [".header-search-tab-btn", ".header-nav-link", ".header-user .avatar-btn"]) {
      expect(declarationsOf(css, `${selector}::after`), selector).toContain("position:absolute;inset:-8px-5px;");
      expect(declarationsOf(css, selector), selector).toContain("height:48px");
    }
  });

  for (const selector of [".avatar-menu a", ".avatar-menu button", ".tab-menu-item"]) {
    it(`phone-m3.css: ${selector} is a row of at least 36px`, () => {
      const declarations = declarationsOf(read("phone-m3.css"), selector);
      expect(declarations).toContain("min-height:36px");
      expect(declarations).not.toContain("min-height:64px");
    });
  }

  for (const selector of [".card-face .more-row", ".card-face .show-all-row"]) {
    it(`phone-card-m3.css: ${selector} is a 48px tap target drawing a 32px Log In shaped button, as wide as its label (TWEAK108)`, () => {
      const css = read("phone-card-m3.css");
      expect(declarationsOf(css, selector)).toContain("min-height:48px");
      expect(declarationsOf(css, selector)).toContain("width:auto");
      expect(declarationsOf(css, selector + "::before")).toContain("inset:8px0");
      expect(declarationsOf(css, selector + "::before")).toContain("border-radius:var(--md-sys-shape-corner-full)");
      // TWEAK110: the drawn button is the control green under a label in its on-colour.
      expect(declarationsOf(css, selector + "::before")).toContain("background:var(--crowdpoll-color-control)");
      expect(declarationsOf(css, selector + "::before")).toContain("z-index:-1");
      expect(declarationsOf(css, selector)).toContain("color:var(--crowdpoll-color-on-control)");
      expect(declarationsOf(css, selector)).toContain("isolation:isolate");
      // TWEAK116: the foot row of both lists; TWEAK119: the drawn button's bottom on the row's bottom, 4px above the foot.
      expect(css).toContain(".card-face :is(.results-list, .voting-list) > .more-item{ flex:0 0 auto; margin-block:-4px -8px; display:flex; justify-content:flex-end; }");
      expect(css).toContain(".card-front .bar-scroll-wrap:has(.more-item:not(.is-top-row)){ margin-bottom:4px; }");
      // TWEAK126: on a maximized card Add your own choice sits above the first bar, at the right.
      expect(css).toContain(".card-face :is(.results-list, .voting-list) > .more-item.is-top-row{ margin-block:-8px -4px; }");
      expect(css).toContain(".card-face .more-item.is-top-row > .add-own-btn{ margin-right:0; }");
      // TWEAK119: the label sits 1px higher, so it looks centred in the drawn button.
      expect(declarationsOf(css, selector)).toContain("padding:024px2px");
    });
  }

  it("makes a card-shell text field 64px tall", () => {
    expect(read("phone-m3.css")).toMatch(/\.card-shell-body input:is\(\[type="text"\], \[type="email"\]\)[^{]*\{[^}]*min-height:64px/);
  });

  // TWEAK198: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("draws maximized vote rows 44px tall from the script (TWEAK198), a touch target's least height", () => {
    expect(read("pollCard.js")).toContain("const PHONE_VOTE_ROW_HEIGHT = 44;");
  });

  it("gives the admin sheet halos and 64px rows", () => {
    const css = read("phone-admin-m3.css").replace(/\s+/g, "");
    expect(css).toContain("position:absolute;inset:-8px");
    expect(css).toContain("min-height:64px");
  });

  it("keeps each admin search operator beside its value, two fields per line", () => {
    expect(read("admin-search-m3.css")).toMatch(/\.admin-search \.admin-field-pair\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1fr\) minmax\(0, 1fr\)/);
    expect(declarationsOf(read("phone-admin-m3.css"), ".admin-search .admin-field-pair")).toBe("gap:16px;");
  });

  // TWEAK310: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("sets the typed title and subtitle's letter spacing to -0.7px on every device, on /manage and /admin, and nothing else (TWEAK310, TWEAK313, TWEAK314)", () => {
    for (const sheet of ["phone-admin-m3.css", "phone-manage-m3.css"]) {
      const css = read(sheet);
      expect(declarationsOf(css, '.poll-admin-card textarea[id^="pollTitle-"]'), sheet).toContain("letter-spacing:-0.7px;"); // TWEAK319
      expect(declarationsOf(css, '.poll-admin-card textarea[id^="pollSubtitle-"]'), sheet).toContain("letter-spacing:-0.7px;"); // TWEAK319
      expect(declarationsOf(css, ".poll-admin-card .m3-field-input"), sheet).not.toContain("letter-spacing");
      expect(declarationsOf(css, ".poll-admin-card .m3-field-label"), sheet).not.toContain("letter-spacing");
    }
    for (const sheet of ["manage-card-m3.css", "admin-card-m3.css"]) { // TWEAK314: and off a phone
      const css = read(sheet);
      expect(declarationsOf(css, '.poll-admin-card textarea[id^="pollTitle-"]'), sheet).toBe("letter-spacing:-0.7px;;font-size:calc(var(--md-sys-typescale-label-small-size)*1.25);"); // TWEAK319
      expect(declarationsOf(css, '.poll-admin-card textarea[id^="pollSubtitle-"]'), sheet).toBe("letter-spacing:-0.7px;;font-size:calc(var(--md-sys-typescale-label-small-size)*1.25);");
    }
    // TWEAK316, TWEAK318: 1.25 times the labels' token, on every device; no phone sheet sizes the two fields.
    for (const sheet of ["manage-card-m3.css", "admin-card-m3.css"]) {
      expect(declarationsOf(read(sheet), ".poll-admin-card .m3-field-label"), sheet).toContain("font-size:var(--md-sys-typescale-label-small-size);");
    }
    for (const sheet of ["phone-admin-m3.css", "phone-manage-m3.css"]) {
      expect(declarationsOf(read(sheet), '.poll-admin-card textarea[id^="pollTitle-"]'), sheet).not.toContain("font-size");
    }
    for (const card of ["manageCard.js", "adminCard.js"]) {
      const js = read(card);
      expect(js, card).toContain('m3TextField("Title", "pollTitle-" + current.pid');
      expect(js, card).toContain('m3TextField("Subtitle", "pollSubtitle-" + current.pid');
    }
  });

  // TWEAK345: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("centres a keyword chip's label on its letters (TWEAK345)", () => {
    for (const sheet of ["manage-card-m3.css", "admin-card-m3.css"]) {
      expect(read(sheet).replace(/\s+/g, ""), sheet)
        .toContain(".poll-admin-card.m3-chip-text{line-height:1;text-box:trim-bothcapalphabetic;}");
    }
  });

  // TWEAK342: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("puts every help dialog on --paper (TWEAK342)", () => {
    for (const sheet of ["manage-card-m3.css", "admin-card-m3.css"]) {
      expect(declarationsOf(read(sheet), ".modal.modal--info"), sheet).toBe("background:var(--paper);");
    }
  });

  // TWEAK341: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("keeps the selected radio's row highlighted with the focus state layer (TWEAK341)", () => {
    for (const sheet of ["manage-card-m3.css", "admin-card-m3.css"]) {
      expect(declarationsOf(read(sheet), ".poll-admin-card .m3-radio-item:has(> .m3-radio:checked)::before"), sheet)
        .toBe("opacity:var(--md-sys-state-focus-state-layer-opacity);");
    }
  });

  // TWEAK337: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("sets the Choices help's example lists side by side in rounded outlined boxes (TWEAK337)", () => {
    for (const sheet of ["manage-card-m3.css", "admin-card-m3.css"]) {
      const css = read(sheet);
      expect(declarationsOf(css, ".modal--info .modal-text .modal-info-examples"), sheet).toContain("display:flex;flex-wrap:wrap;");
      expect(declarationsOf(css, ".modal--info .modal-text .modal-info-example"), sheet)
        .toContain("border:1pxsolidvar(--md-sys-color-on-surface);border-radius:var(--md-sys-shape-corner-medium);");
    }
  });

  // TWEAK334: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("fills the help icon's disc with the control colour and its ? with the on-control colour (TWEAK334)", () => {
    for (const sheet of ["manage-card-m3.css", "admin-card-m3.css"]) {
      const css = read(sheet);
      expect(declarationsOf(css, ".poll-admin-card .wizard-info .wizard-info-disc"), sheet).toBe("fill:var(--crowdpoll-color-control);");
      expect(declarationsOf(css, ".poll-admin-card .wizard-info .wizard-info-mark"), sheet).toBe("fill:var(--crowdpoll-color-on-control);");
    }
  });

  // TWEAK330: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("colours the wizard's Prev and Next with the control colours, a blocked Next excepted (TWEAK330)", () => {
    const selector = '.poll-admin-card :is(.wizard-prev, .wizard-next):not(:disabled, [aria-disabled="true"])';
    for (const sheet of ["manage-card-m3.css", "admin-card-m3.css"]) {
      const css = read(sheet).replace(/\s+/g, "");
      expect(css, sheet).toContain(
        selector.replace(/\s+/g, "") + "," + selector.replace(/\s+/g, "") + ":hover{"
        + "background:var(--crowdpoll-color-control);color:var(--crowdpoll-color-on-control);}");
    }
  });

  // TWEAK329: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("styles the Yes / No groups that replaced the switches: a rule above, the name in the switch label's type (TWEAK329)", () => {
    for (const sheet of ["manage-card-m3.css", "admin-card-m3.css"]) {
      const css = read(sheet);
      expect(declarationsOf(css, ".poll-admin-card .m3-yesno"), sheet)
        .toBe("display:flex;flex-direction:column;gap:4px;padding-top:8px;border-top:1pxsolidvar(--md-sys-color-outline-variant);");
      expect(declarationsOf(css, ".poll-admin-card .m3-yesno-label"), sheet).toContain("font-size:var(--md-sys-typescale-body-medium-size);");
    }
    for (const card of ["manageCard.js", "adminCard.js"]) {
      const js = read(card);
      expect(js, card).not.toContain('setAttribute("role", "switch")');
      expect(js, card).toContain("function yesNoGroup(");
    }
  });

  // TWEAK326: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("sets the card's text buttons at 70% of their height off a phone, not the Copy poll link (TWEAK326)", () => {
    for (const sheet of ["manage-card-m3.css", "admin-card-m3.css"]) {
      const css = read(sheet).replace(/\s+/g, "");
      // TWEAK88: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The off-phone block that holds the rule, not the sheet's last one; Go Live (TWEAK17) is left out as the Copy poll link is.
      const start = css.lastIndexOf("@medianotalland(max-width:640px){", css.indexOf("{height:calc(40px*0.7);}"));
      const block = blockAt(css, css.indexOf("{", start));
      expect(block, sheet).toContain(".poll-admin-card:is(.m3-filled-btn,.m3-tonal-btn,.btn-header-primary,.btn-header-ghost):not(.wizard-summary-copy-link,.card-publish-btn){height:calc(40px*0.7);}");
      expect(block, sheet).toContain(".poll-admin-card:is(.admin-state-btn,.admin-rescreen-btn){height:calc(32px*0.7);}");
      expect(block, sheet).toContain(".poll-admin-card:is(.notes-editor-actions button,.notes-editor-mark,.invitees-invite-btn,.invitee-confirm button){min-height:calc(40px*0.7);}".replace(/\s+/g, ""));
      expect(block, sheet).not.toContain("admin-create-btn");
    }
  });

  // TWEAK324: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("puts Step 2's fields 6px apart, the Keywords chips beside their label in its font size, and the Voting Notes at line-height 1.2 (TWEAK324)", () => {
    for (const sheet of ["manage-card-m3.css", "admin-card-m3.css"]) {
      const css = read(sheet);
      expect(declarationsOf(css, ".poll-admin-card .wizard-fields:has(> .m3-field--inline)"), sheet).toBe("gap:6px;");
      expect(declarationsOf(css, ".poll-admin-card .m3-field--inline .m3-chip-row"), sheet).toBe("flex:1;min-width:0;");
      expect(declarationsOf(css, ".poll-admin-card .m3-chip"), sheet)
        .toContain("font-family:var(--crowdpoll-branding-labels-font);font-size:calc(var(--md-sys-typescale-label-small-size)*1.25);"); // TWEAK327
      expect(declarationsOf(css, ".poll-admin-card .m3-field-label"), sheet).toContain("font-size:var(--md-sys-typescale-label-small-size);");
      // TWEAK52: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. TWEAK324's 1.2 removed: the Voting Notes take the Custom Email Message's lines.
      expect(css.replace(/\s+/g, ""), sheet).not.toContain(".poll-admin-card.m3-field--poll-notes:is(.wizard-notes-preview,.notes-editor-text){line-height:1.2;}");
    }
    expect(read("adminCard.js")).toContain('field.wrap.classList.add("m3-field--chips", "m3-field--inline");');
  });

  // TWEAK323: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("puts Step 2's fields 12px apart off a phone, as on a phone, and shortens the Keywords help (TWEAK323)", () => {
    for (const page of ["manage.css", "admin.css"]) expect(read(page), page).toContain(".wizard-fields { display: flex; flex-direction: column; gap: 24px; }");
    for (const sheet of ["manage-card-m3.css", "admin-card-m3.css"]) {
      expect(declarationsOf(read(sheet), ".poll-admin-card .wizard-fields:has(> .m3-field--inline)"), sheet).toBe("gap:6px;"); // TWEAK324
    }
    for (const sheet of ["phone-manage-m3.css", "phone-admin-m3.css"]) {
      expect(declarationsOf(read(sheet), ".poll-admin-card .wizard-fields"), sheet).toBe("gap:12px;");
    }
    const admin = read("adminCard.js");
    expect(admin).toContain('"Keywords are used by Search.\\nComma separates keywords (keyword1, keyword 2)."');
    expect(admin).not.toContain("Can include letters, numbers and spaces.");
  });

  // TWEAK321: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("sets the Title and Subtitle on their labels' line, out to the Step panel's right border (TWEAK321)", () => {
    for (const sheet of ["manage-card-m3.css", "admin-card-m3.css"]) {
      const css = read(sheet);
      expect(declarationsOf(css, ".poll-admin-card .m3-field--inline .m3-field-box"), sheet).toBe("flex-direction:row;align-items:baseline;gap:8px;margin-right:-14px;");
      expect(declarationsOf(css, ".poll-admin-card .m3-field--inline .m3-field-input"), sheet).toBe("flex:1;min-width:0;");
    }
    for (const page of ["manage.css", "admin.css"]) expect(read(page), page).toContain(".wizard-panel { padding: 14px 14px 12px;");
    for (const sheet of ["phone-manage-m3.css", "phone-admin-m3.css"]) {
      const css = read(sheet);
      expect(declarationsOf(css, ".poll-admin-card .m3-field--inline .m3-field-box"), sheet).toBe("margin-right:-16px;");
      expect(declarationsOf(css, ".poll-admin-card .wizard-panel"), sheet).toContain("padding:12px16px;");
    }
  });

  // TWEAK320: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("lets the card's panels and Step panel reach the card's sides off a phone too, as on a phone (TWEAK320)", () => {
    for (const page of ["manage.css", "admin.css"]) {
      expect(read(page), page).toMatch(/\.poll-admin-card,\s*\.admin-search \{[^}]*padding: 16px 18px;/);
    }
    for (const sheet of ["manage-card-m3.css", "admin-card-m3.css"]) {
      const css = read(sheet);
      expect(declarationsOf(css, ".poll-admin-card .card-readonly"), sheet).toBe("margin-inline:-18px;");
      expect(declarationsOf(css, ".poll-admin-card .wizard-panel"), sheet).toContain("margin-inline:-18px;");
    }
    for (const sheet of ["phone-manage-m3.css", "phone-admin-m3.css"]) {
      const css = read(sheet);
      expect(declarationsOf(css, ".poll-admin-card .card-readonly"), sheet).toContain("margin-inline:-20px;");
      expect(declarationsOf(css, ".poll-admin-card .wizard-panel"), sheet).toContain("margin-inline:-20px;");
    }
  });

  // TWEAK251: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The head's bevel replaces the tabs' line.
  it("draws no line of its own under the admin tab bar", () => {
    for (const sheet of ["phone-admin-m3.css", "phone-manage-m3.css"]) {
      expect(declarationsOf(read(sheet), ".admin-tab-bar"), sheet).not.toContain("border-bottom");
    }
  });

  it("draws the admin search toggle as a control bar on top of the search form", () => {
    const base = read("admin-search-m3.css");
    expect(base).toMatch(/\.admin-search-toggle\{[^}]*color:var\(--crowdpoll-color-control\);/);
    expect(base).toContain(".admin-search[data-collapsed]{ display:none; }");
    const phone = read("phone-admin-m3.css");
    const bar = declarationsOf(phone, ".admin-search-toggle");
    for (const declaration of [
      "width:100%",
      "min-height:48px",
      "justify-content:flex-end",
      "border:1pxsolidvar(--crowdpoll-color-control)",
      "border-radius:20px20px00",
      "background:var(--crowdpoll-color-alternate-control)"
    ]) {
      expect(bar, declaration).toContain(declaration);
    }
    expect(bar).not.toMatch(/(^|;)color:/);
    expect(declarationsOf(phone, ".admin-search-toggle::before")).toContain("border-radius:inherit");
    expect(declarationsOf(phone, ".admin-search-toggle-row")).toBe("width:100%;margin:0;");
    expect(declarationsOf(phone, ".admin-search-toggle-row + .admin-search")).toContain("border-top:0;border-top-left-radius:0;border-top-right-radius:0;");
  });

  it("outlines the search form in the control bar's color, so the two read as one card", () => {
    const phone = read("phone-admin-m3.css");
    expect(declarationsOf(phone, ".admin-search-toggle")).toContain("border:1pxsolidvar(--crowdpoll-color-control)");
    expect(phone).toMatch(/\.admin-search-toggle-row \+ \.admin-search\{\s*border-color:var\(--crowdpoll-color-control\);\s*border-top:0;/);
    expect(read("admin.css")).toMatch(/\.poll-admin-card,\s*\.admin-search\s*\{[^}]*border:\s*1px solid var\(--line\)/);
  });

  it("rounds the collapsed control bar on every corner and keeps it clear of the results", () => {
    const phone = read("phone-admin-m3.css");
    expect(declarationsOf(phone, '.admin-search-toggle[aria-expanded="false"]')).toBe("border-radius:20px;");
    expect(declarationsOf(phone, '.admin-search-toggle-row:has(.admin-search-toggle[aria-expanded="false"])')).toBe("margin-bottom:16px;");
  });

  // TWEAK214: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("keeps the admin card's notes summary to one line ending in an ellipsis, on every screen (TWEAK214)", () => {
    for (const card of ["admin-card-m3.css", "manage-card-m3.css"]) {
      expect(declarationsOf(read(card), ".poll-admin-card .wizard-summary-notes")).toBe("overflow:hidden;white-space:nowrap;text-overflow:ellipsis;");
    }
    for (const phone of ["phone-admin-m3.css", "phone-manage-m3.css"]) {
      expect(declarationsOf(read(phone), ".poll-admin-card .wizard-summary-notes")).toBe("");
    }
  });

  it("narrows the gap between the rows of the admin search form to 9px and keeps the gap inside a row", () => {
    const phone = read("phone-admin-m3.css");
    expect(read("admin-search-m3.css")).toMatch(/\.admin-search\{\s*display:flex;\s*flex-direction:column;\s*gap:16px;/);
    expect(declarationsOf(phone, ".admin-search")).toContain("gap:9px;");
    expect(declarationsOf(phone, ".admin-search .admin-field-pair")).toBe("gap:16px;");
    expect(declarationsOf(phone, ".admin-search .admin-search-actions")).toContain("gap:16px;");
  });

  it("draws each radio group of the admin search form 4px closer to the row below it", () => {
    const phone = read("phone-admin-m3.css");
    expect(declarationsOf(phone, ".admin-search .admin-radio-group")).toContain("margin-bottom:-4px;");
    expect(declarationsOf(phone, ".admin-search .admin-checkbox-row")).not.toContain("margin");
  });

  it("gives each admin search row whose label floats on its border 2px more room above, the label keeping its solid background", () => {
    const phone = read("phone-admin-m3.css");
    expect(declarationsOf(phone, ".admin-search > .m3-outlined:has(> select)")).toBe("margin-top:2px;");
    expect(declarationsOf(phone, ".admin-search > .admin-field-pair")).toBe("margin-top:2px;");
    expect(phone).not.toContain("linear-gradient");
    expect(declarationsOf(read("admin-search-m3.css"), ".admin-search .m3-outlined label")).toContain("background:var(--paper-raised);");
  });

  it("sets the admin card's summary sentences in the small body size, on lines that still clear a link's padding", () => {
    const phone = read("phone-admin-m3.css");
    expect(read("admin-card-m3.css")).toMatch(/\.poll-admin-card \.wizard-summary-text\{\s*font-size:var\(--md-sys-typescale-body-medium-size\);/);
    expect(declarationsOf(phone, ".poll-admin-card .wizard-summary-text")).toBe(
      "margin-top:4px;font-size:var(--md-sys-typescale-body-small-size);line-height:24px;",
    );
    expect(declarationsOf(phone, ".poll-admin-card .wizard-summary-link")).toBe("padding-block:3px;");
    expect(declarationsOf(phone, ".poll-admin-card .wizard-summary .poll-subtitle")).toBe("");
  });

  it("leaves the Banned Voter Count line off the admin card", () => {
    expect(declarationsOf(read("phone-admin-m3.css"), ".poll-admin-card .card-banned-count")).toBe("display:none;");
    expect(read("adminCard.js")).toContain('readOnlyField("Banned Voter Count", String(current.bannedVoterCount ?? 0), "card-banned-count")');
  });

  it("sets every typed field of the wizard at 16px on 18px lines, on both pages, the Choices text area at least four lines tall", () => {
    const phone = read("phone-admin-m3.css");
    // TWEAK279: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
    // TWEAK48: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. 16px lines, set by hand on /admin, on /manage too.
    // TWEAK55: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. 18px lines, set by hand on both pages since TWEAK48.
    const typed = "font-size:max(16px,var(--md-sys-typescale-body-medium-size));line-height:18px;";
    for (const sheet of [phone, read("phone-manage-m3.css")]) {
      for (const selector of [".m3-field-input", ".wizard-notes-preview", ".notes-editor-text", ".m3-datetime"]) {
        expect(declarationsOf(sheet, `.poll-admin-card ${selector}`), selector).toContain(typed);
      }
    }
    expect(declarationsOf(phone, ".poll-admin-card .m3-field-input")).toContain("min-height:48px;padding-block:12px;");
    expect(declarationsOf(phone, ".poll-admin-card .m3-field--choices .m3-field-input")).toBe("min-height:calc(4*24px+24px);");
    expect(declarationsOf(phone, ".poll-admin-card .invitees-input")).toContain("font-size:var(--md-sys-typescale-body-large-size);");
  });

  it("draws the wizard's fields and rows 48px tall and its parts closer together, the buttons keeping their halo", () => {
    const phone = read("phone-admin-m3.css");
    for (const selector of [".m3-radio-item", ".m3-switch-row", ".m3-field-input", ".m3-datetime", ".wizard-color-row"]) {
      expect(declarationsOf(phone, `.poll-admin-card ${selector}`), selector).toContain("min-height:48px;");
    }
    // TWEAK280: the notes preview is one line tall, its halo keeping the 48px target.
    expect(declarationsOf(phone, ".poll-admin-card .wizard-notes-preview")).toContain("min-height:24px;");
    expect(declarationsOf(phone, ".poll-admin-card .m3-field--notes .wizard-notes-preview::after")).toBe('content:"";position:absolute;inset:-12px0;');
    // TWEAK286: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
    for (const sheet of [phone, read("phone-manage-m3.css")]) {
      expect(declarationsOf(sheet, ".poll-admin-card .m3-field--support-above .wizard-notes-preview")).toBe("padding-block:8px;");
      expect(declarationsOf(sheet, ".poll-admin-card .m3-field--support-above .wizard-notes-preview::after")).toBe("inset:-4px0;");
      // TWEAK289, TWEAK290 removed by TWEAK50: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The Custom Email Message has no phone rule of its own.
      expect(declarationsOf(sheet, ".poll-admin-card .m3-field--email-message .wizard-notes-preview")).toBe("");
      for (const part of [".wizard-notes-preview", ".notes-editor-text"]) {
        expect(declarationsOf(sheet, `.poll-admin-card .m3-field--notes ${part}`)).toBe("font-family:var(--crowdpoll-branding-labels-font);");
      }
    }
    // TWEAK53: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. /manage's text area is gone, and its phone rule with it.
    expect(declarationsOf(read("phone-manage-m3.css"), ".poll-admin-card .m3-field--link-preview .m3-field-input")).toBe("");
    // TWEAK283: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The keyword chips 24px tall, the remove button's halo 48px; the Title and Subtitle 36px.
    for (const sheet of [phone, read("phone-manage-m3.css")]) {
      expect(declarationsOf(sheet, ".poll-admin-card .m3-chip-input")).toContain("height:24px;");
      expect(declarationsOf(sheet, ".poll-admin-card .m3-chip")).toContain("height:24px;");
      expect(declarationsOf(sheet, ".poll-admin-card .m3-chip-remove")).toContain("width:24px;height:24px;");
      expect(declarationsOf(sheet, ".poll-admin-card .m3-chip-remove::after")).toContain("inset:-12px;");
      for (const field of ["pollTitle-", "pollSubtitle-"]) expect(declarationsOf(sheet, `.poll-admin-card textarea[id^="${field}"]`)).toContain("min-height:36px;padding-block:6px;");
    }
    expect(declarationsOf(phone, ".poll-admin-card .wizard-step-circle")).toBe("width:40px;height:40px;");
    expect(declarationsOf(phone, ".poll-admin-card .wizard-step-btn")).toBe("grid-template-rows:20px40px;");
    expect(declarationsOf(phone, ".poll-admin-card .wizard-steps::before")).toBe("top:40px;");
    expect(declarationsOf(phone, ".poll-admin-card--new")).toBe("gap:12px;");
    // TWEAK285: the Step panel reaches the card's sides.
    expect(declarationsOf(phone, ".poll-admin-card .wizard-panel")).toBe("gap:12px;padding:12px16px;margin-inline:-20px;");
    expect(declarationsOf(read("phone-manage-m3.css"), ".poll-admin-card .wizard-panel")).toBe("gap:12px;padding:12px16px;margin-inline:-20px;");
    expect(declarationsOf(phone, ".poll-admin-card .wizard-fields")).toBe("gap:12px;");
    expect(phone).toContain(".poll-admin-card :is(.m3-filled-btn, .m3-tonal-btn, .btn-header-primary, .btn-header-ghost){ height:24px; overflow:visible; }");
  });

  // TWEAK272: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("draws the poll management text buttons 24px tall on a phone, keeping their halo, and the icon buttons 48px (TWEAK272)", () => {
    for (const sheet of ["phone-admin-m3.css", "phone-manage-m3.css"]) {
      const phone = read(sheet);
      expect(declarationsOf(phone, ".admin-toolbar .admin-create-btn"), sheet).toContain("height:24px;");
      expect(phone, sheet).toContain(".poll-admin-card :is(.admin-state-btn, .admin-rescreen-btn){ height:24px; padding:0 20px; overflow:visible; }");
      expect(phone, sheet).toContain(".poll-admin-card :is(.m3-filled-btn, .m3-tonal-btn, .btn-header-primary, .btn-header-ghost){ height:24px; overflow:visible; }");
      expect(phone, sheet).toContain(".poll-admin-card .notes-editor-actions button{ min-height:24px; }");
      expect(declarationsOf(phone, ".poll-admin-card .invitees-invite-btn"), sheet).toContain("min-height:24px;");
      expect(declarationsOf(phone, ".poll-admin-card .invitee-confirm button"), sheet).toContain("min-height:24px;");
      expect(phone, sheet).toContain(".modal .modal-ok{ height:24px; min-width:64px; padding:0 20px; overflow:visible; }");
      expect(phone, sheet).toContain("content:''; position:absolute; inset:-8px; }");
      expect(declarationsOf(phone, ".poll-admin-card .invitees-page-btn"), sheet).toContain("height:48px;");
      expect(phone, sheet).toContain(".poll-admin-card .actions-menu-trigger{ width:48px; height:48px; overflow:visible; }");
    }
  });

  // TWEAK284: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  for (const sheet of ["phone-admin-m3.css", "phone-manage-m3.css"]) it(`${sheet} halves the card head icons' side padding and lets the panels reach the card's sides (TWEAK284)`, () => {
    const phone = read(sheet);
    // TWEAK288: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. 36px: the side padding 75% of TWEAK284's, rounded.
    // TWEAK292: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. 32px (2px each side), 8px apart; 10px above the head, 8px under its top row.
    for (const icon of [".admin-icon-btn", ".actions-menu-trigger"]) expect(declarationsOf(phone, `.poll-admin-card .card-readonly-header .card-actions ${icon}`)).toBe("width:32px;");
    expect(declarationsOf(phone, ".poll-admin-card .card-readonly-header .card-actions")).toContain("gap:8px;");
    expect(declarationsOf(phone, ".poll-admin-card:has(> .card-readonly-header)")).toBe("padding-top:10px;");
    expect(declarationsOf(phone, ".poll-admin-card .card-readonly-header")).toContain("row-gap:8px;");
    expect(declarationsOf(phone, ".poll-admin-card .card-publish-step-link")).toContain("text-underline-offset:3px;"); // TWEAK07 adds its size
    expect(declarationsOf(phone, ".poll-admin-card .card-readonly")).toBe("gap:16px;margin-inline:-20px;");
    expect(declarationsOf(read("phone-m3.css"), ".poll-admin-card")).toContain("padding:20px;");
  });

  it("sets every label-medium text of the admin poll card in the small label size", () => {
    const base = read("admin-card-m3.css");
    const phone = read("phone-admin-m3.css");
    const sized = [...base.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, , body]) => body!.includes("font-size:var(--md-sys-typescale-label-medium-size)"))
      .map(([, selectors]) => selectors!.replace(/\/\*[\s\S]*?\*\//g, "").trim())
      .filter((selectors) => selectors.startsWith(".poll-admin-card")); // the info dialog's example is not on the card
    expect(sized).toEqual([
      ".poll-admin-card .card-field-label",
      ".poll-admin-card .is-current .wizard-step-label",
      ".poll-admin-card .invitees-field-label",
      ".poll-admin-card .invitee-chip",
      ".poll-admin-card .not-your-poll-chip"
    ]);
    for (const selector of sized) {
      const size = "label-small"; // TWEAK245: Copy poll link takes the summary's font instead
      expect(declarationsOf(phone, selector), selector).toContain(`font-size:var(--md-sys-typescale-${size}-size)`);
    }
    expect(phone).not.toContain("label-medium");
  });

  it("draws the separator dot before a result's first fact too, so wrapped facts line up", () => {
    const base = read("admin-search-m3.css");
    const separator = /\.admin-result-facts > span:not\(:first-child\)::before\{([^}]*)\}/.exec(base)![1]!.replace(/\s+/g, "");
    expect(separator).toContain("width:6px;height:6px;margin:010px;");
    expect(declarationsOf(read("phone-admin-m3.css"), ".admin-result-facts > span:first-child::before")).toBe(separator);
  });

  it("keeps each admin search radio group in one row of three, its labels wrapping", () => {
    expect(read("admin-search-m3.css")).toMatch(/\.admin-search \.admin-radio-group\s*\{[^}]*grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\)/);
    const phone = read("phone-admin-m3.css");
    expect(declarationsOf(phone, ".admin-search .admin-radio-group")).not.toContain("grid-template-columns");
    expect(declarationsOf(phone, ".admin-search .admin-radio span")).toBe("min-width:0;overflow-wrap:anywhere;");
  });

  it("sets the Reset control's text on three right-aligned lines 15px apart, with a 28px X after it", () => {
    const base = read("admin-search-m3.css");
    expect(base).toMatch(/\.admin-search \.admin-search-clear\{\s*display:inline-flex;\s*align-items:center;\s*gap:8px;\s*\}/);
    expect(base).toMatch(/\.admin-search \.admin-search-clear svg\{\s*flex:0 0 auto;\s*width:24px;\s*height:24px;\s*\}/);
    const phone = read("phone-admin-m3.css");
    expect(declarationsOf(phone, ".admin-search .admin-search-clear-text")).toBe("width:min-content;line-height:15px;text-align:right;");
    expect(declarationsOf(phone, ".admin-search .admin-search-clear svg")).toBe("width:28px;height:28px;");
    const html = read("admin.html");
    expect(html.match(/<span class="admin-search-clear-text">Reset query fields<\/span>/g)).toHaveLength(2);
    expect(html.match(/id="adminSearchClear"/g)).toHaveLength(1);
  });

  it("draws the Reset control's X on a solid circle of the control's color", () => {
    expect(read("admin.html").match(/<circle cx="12" cy="12" r="11" fill="currentColor" stroke="none"\/><path d="M8\.5 8\.5l7 7M15\.5 8\.5l-7 7"\/><\/svg>\s*<\/button>/g)).toHaveLength(2);
    const base = read("admin-search-m3.css");
    expect(base).toContain(".admin-search .admin-search-clear svg path{ stroke:var(--crowdpoll-color-on-control); }");
    expect(base).toMatch(/\.admin-search \.admin-search-clear\{\s*padding:0 12px;\s*background:transparent;\s*color:var\(--crowdpoll-color-control\);/);
  });

  it("puts the admin search's two checkboxes side by side, their labels wrapping", () => {
    const phone = read("phone-admin-m3.css");
    expect(declarationsOf(phone, ".admin-search .admin-checkbox-row")).toContain("grid-template-columns:repeat(2,minmax(0,1fr))");
    expect(declarationsOf(phone, ".admin-search .admin-checkbox span")).toBe("min-width:0;overflow-wrap:anywhere;");
  });

  it("keeps an admin search result a 64px row at every width and draws its chevron at the phone icon size", () => {
    expect(declarationsOf(read("admin-search-m3.css"), ".admin-result-row")).toContain("min-height:64px");
    const phone = read("phone-admin-m3.css");
    expect(declarationsOf(phone, ".admin-result-row")).toContain("gap:16px");
    expect(declarationsOf(phone, ".admin-result-chevron")).toBe("width:28px;height:28px;");
  });

  it("sets the admin search's text, but not its typed fields, in the small label size", () => {
    const phone = read("phone-admin-m3.css");
    for (const selector of [
      ".admin-search-notice",
      ".admin-search-toggle",
      ".admin-search .m3-outlined label",
      ".admin-search .admin-radio",
      ".admin-search .admin-checkbox",
      ".admin-search .admin-search-btn",
      ".admin-search .admin-search-clear",
      ".admin-result-row"
    ]) {
      const declarations = declarationsOf(phone, selector);
      expect(declarations, selector).toContain("font-size:var(--md-sys-typescale-label-small-size)");
      expect(declarations, selector).toContain("line-height:var(--md-sys-typescale-label-small-line-height)");
      expect(declarations.match(/font-size:/g), selector).toHaveLength(1);
    }
    // TWEAK88: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The list's title and subtitle are sized on every device by admin-search-m3.css (TWEAK45).
    for (const selector of [".admin-result-title", ".admin-result-subtitle"]) expect(declarationsOf(phone, selector), selector).not.toContain("font-size");
    expect(phone).toMatch(/\.admin-search \.m3-outlined :is\(input, select\)\{ height:\d+px; \}/);
    expect(phone).not.toMatch(/:is\(input, select\)[^{]*\{[^}]*font-size/);
  });

  it("keeps every typed admin search field at 16px or more, so iOS Safari does not zoom on focus", () => {
    expect(read("admin-search-m3.css")).toMatch(/\.admin-search \.m3-outlined :is\(input, select\)\s*\{[^}]*font-size:\s*var\(--md-sys-typescale-body-large-size\)/);
    const sizes = [...read("m3-tokens.css").matchAll(/--md-sys-typescale-body-large-size:\s*(\d+)px/g)].map((match) => Number(match[1]));
    expect(sizes).toEqual([16, 20]);
    const form = /<form[^>]*class="admin-search"[\s\S]*?<\/form>/.exec(read("admin.html"))![0];
    const typed = [...form.matchAll(/<(?:select|textarea|input(?![^>]*type="(?:radio|checkbox)"))\b/g)].length;
    const outlined = [...form.matchAll(/<div class="m3-outlined">\s*<(?:input|select)\b/g)].length;
    expect(typed).toBeGreaterThan(0);
    expect(outlined).toBe(typed);
  });
});

describe("the extras tab bar and the Submit bar", () => {
  it("shows them in the phone layout only", () => {
    const base = read("tabs.css").replace(/\s+/g, " ");
    expect(base).toContain(".extras-tabs, .maximized-actions, .vote-bar{ display:none; }");
    const phone = read("phone-card-m3.css");
    expect(declarationsOf(phone, ".extras-tabs")).toContain("display:flex");
    expect(declarationsOf(phone, ".vote-bar")).toContain("display:flex");
    expect(declarationsOf(phone, ".vote-bar")).toContain("bottom:var(--cookie-banner-offset,0px)");
    expect(phone).not.toContain("extras-header");
  });

  it("shows only the section whose tab is selected, alone in the card's place, under a menu that stays under the header (TWEAK131)", () => {
    const phone = read("phone-card-m3.css");
    for (const extra of ["voters", "graph"]) { // TWEAK22: no Articles tab
      expect(declarationsOf(phone, `.maximized-space-right:not([data-shown="${extra}"]) > .maximized-${extra}`), extra).toContain("display:none");
    }
    // TWEAK139/TWEAK140: on another tab the card shows its head (title and menu) and, in its body, the section.
    expect(phone).toContain('.maximized-card-grid:is([data-shown="graph"], [data-shown="voters"]) .maximized-card-flip .card-front > :not(.poll-title-wrap, .maximized-space-right),');
    expect(phone).toContain('.maximized-card-grid:is([data-shown="results"], [data-shown="vote"]) .maximized-space-right{ display:none; }');
    expect(phone).toContain(".maximized-card-flip .card-front > .maximized-space-right{ margin-top:0; }");
    expect(phone).not.toContain("border-bottom-left-radius:0; border-bottom-right-radius:0;");
    // TWEAK133/TWEAK139: the Share and Follow row on the back arrow's row;
    // TWEAK172: centred on the Search field's line, 8px under the Tab Bar's bevel, and out of the flow.
    const row = declarationsOf(phone, ".maximized-actions");
    expect(row).toContain("position:sticky");
    expect(row).toContain("top:calc(var(--fixed-chrome-height-tabs,0px)+var(--tab-bar-bevel-height)+8px+15px-25px)");
    expect(row).toContain("height:50px");
    expect(row).toContain("margin:-52px-8px2px54px");
    expect(row).toContain("z-index:40");
    expect(row).toContain("justify-content:flex-end");
    const button = declarationsOf(phone, ".maximized-actions > button");
    expect(button).toContain("color:var(--crowdpoll-color-control)");
    expect(button).toContain("background:transparent");
    // TWEAK179: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The pencil goes with Share and Follow.
    expect(phone).toContain(".maximized-card-viewport .maximized-card-flip .card-face .poll-title-row :is(.share-btn, .bookmark-btn, .edit-poll-link){ display:none; }");
    // TWEAK139: the menu in the card's head, square at the bottom over a rule.
    const menu = declarationsOf(phone, ".extras-tabs");
    expect(menu).not.toContain("position:sticky");
    expect(phone).toContain(".maximized-card-flip .card-face .poll-title-wrap:has(> .extras-tabs){ padding-bottom:0; border-bottom:2px solid var(--md-sys-color-on-surface); }");
    expect(menu).toContain("border-radius:var(--md-sys-shape-corner-small)var(--md-sys-shape-corner-small)00");
    expect(declarationsOf(read("phone-m3.css"), ".back-arrow-bar")).toContain("padding-inline:16px");
    // TWEAK276, TWEAK277: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
    expect(declarationsOf(read("phone-m3.css"), ".back-arrow")).toContain("width:30px;height:30px");
    // TWEAK149: a maximized card's bar labels are the grid's size (TWEAK133's smaller size is gone).
    // TWEAK88: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The bar labels at 1.2 x label-large.
    expect(read("phone-card-m3.css")).toContain(".card-face .result-row.is-phone{ --bar-font-size:calc(var(--md-sys-typescale-label-large-size) * 1.2); }");
    expect(read("phone-card-m3.css")).not.toMatch(/\.maximized-card-flip [^{]*\.result-row\.is-phone\{[^}]*--bar-font-size/);
  });

  it("styles the Poll Tab Menu's items as the Home tab bar's on a phone: the icon with the wrapped label beside it (TWEAK131)", () => {
    const phone = read("phone-card-m3.css");
    const homePhone = read("phone-m3.css");
    const tab = declarationsOf(phone, ".extras-tab");
    const home = declarationsOf(homePhone, "#tabBar .tab");
    for (const declaration of [
      "min-height:50px",
      "font-size:calc(var(--md-sys-typescale-label-small-size)-2px)",
      "line-height:calc(var(--md-sys-typescale-label-small-line-height)-3px)",
      "letter-spacing:-0.02em"
    ]) {
      expect(home, declaration).toContain(declaration);
      expect(tab, declaration).toContain(declaration);
    }
    expect(tab).toContain("flex-direction:row");
    for (const declaration of ["left:0", "right:0", "bottom:0", "height:5px", "border-radius:5px5px00"]) {
      expect(declarationsOf(phone, ".extras-tab.is-active::after"), declaration).toContain(declaration);
    }
  });

  it("draws the Poll Tab Menu's icons at the Home tab bar's size (TWEAK131)", () => {
    const icon = declarationsOf(read("phone-card-m3.css"), ".extras-tab .tab-icon");
    const homeIcon = declarationsOf(read("phone-m3.css"), "#tabBar .tab .tab-icon");
    for (const side of ["width", "height"]) {
      expect(homeIcon).toContain(`${side}:20px`);
      expect(icon).toContain(`${side}:20px`);
    }
  });

  it("sizes the bar labels from the label-large token", () => {
    // TWEAK138: a phone bar's size goes on the row; pollCard-m3.css applies the bar tokens' size scale to it.
    // TWEAK88: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The bar labels at 1.2 x label-large; the ballot's labels stay 1.25 x.
    expect(declarationsOf(read("phone-card-m3.css"), ".card-face .result-row.is-phone")).toContain("--bar-font-size:calc(var(--md-sys-typescale-label-large-size)*1.2)");
    expect(declarationsOf(read("phone-card-m3.css"), ".card-face .vote-row.is-phone > .vote-label")).toContain("font-size:calc(var(--md-sys-typescale-label-large-size)*1.25)");
  });

  // TWEAK171: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. TWEAK198: no tap borders since.
  it("rounds a phone voting row with the same 8px corners as on other devices, with no transparent tap borders", () => {
    const row = declarationsOf(read("phone-card-m3.css"), ".card-face .vote-row.is-phone");
    expect(row).toContain("border-radius:8px");
    expect(row).not.toContain("border-block");
    expect(row).not.toContain("background-clip");
    expect(declarationsOf(read("phone-card-m3.css"), ".card-face .vote-row.is-phone::before")).toContain("border-radius:8px");
    expect(declarationsOf(read("pollCard.css"), ".vote-row")).toContain("border-radius:8px");
  });

  it("lets the maximized card be as tall as the side showing", () => {
    expect(declarationsOf(read("phone-card-m3.css"), ".maximized-card-flip:not(.is-flipped) .card-back")).toContain("position:absolute");
    expect(declarationsOf(read("phone-card-m3.css"), ".maximized-card-flip.is-flipped .card-front")).toContain("position:absolute");
  });
});

describe("the footer in the phone layout", () => {
  const css = read("phone-m3.css");

  it("sets its text 4px larger than the small text", () => {
    expect(declarationsOf(css, ".site-footer")).toContain("font-size:calc(var(--md-sys-typescale-body-small-size)+4px)");
  });

  it("keeps its links in the text, on lines 1.5 times the small text's line height", () => {
    expect(declarationsOf(css, ".site-footer")).toContain("line-height:calc(var(--md-sys-typescale-body-small-line-height)*1.5)");
    expect(declarationsOf(css, ".site-footer a")).toBe("padding-block:6px;");
  });

  it("draws the separator dots at three times the small text's size without making the line taller", () => {
    const dot = declarationsOf(css, ".site-footer-dot");
    expect(dot).toContain("font-size:calc(var(--md-sys-typescale-body-small-size)*3)");
    expect(dot).toContain("line-height:0");
  });
});

describe("the phone boundary", () => {
  it("is 640px in every sheet and script, with no older boundary left", () => {
    for (const name of readdirSync(publicDir).filter((file) => /\.(css|js)$/.test(file))) {
      // A boundary is a media condition, in parentheses in a sheet's query or a script's matchMedia;
      // a declaration such as the Search tab field's max-width:480px is a width, not a boundary.
      // TWEAK88: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. phone-m3.css's small-phone block is the one 480px query allowed.
      const text = name === "phone-m3.css" ? read(name).replace(`@media ${SMALL_PHONE_QUERY}{`, "") : read(name);
      expect(text, name).not.toMatch(/639\.98px|\(\s*max-width:\s*480px|\(\s*min-width:\s*640px/);
    }
  });
});

describe("the thresholds under 480px", () => {
  it("are gone from every sheet (contract P1)", () => {
    for (const name of readdirSync(publicDir).filter((file) => file.endsWith(".css"))) {
      expect(read(name), name).not.toMatch(/max-width:\s*(479\.98|359\.98|319\.98)px/);
    }
    expect(read("admin.css")).not.toContain("292px");
  });
});

describe("a phone card's height in the grid", () => {
  it("is the face shown, so the results side has no gap above its actions when the ballot is taller", () => {
    expect(read("phone-card-m3.css")).toContain(
      "  .card-flip:not(.maximized-card-flip):not(.is-flipped) .card-back,\n" +
      "  .card-flip:not(.maximized-card-flip).is-flipped .card-front{ position:absolute; inset:0 0 auto 0; height:auto; }"
    );
  });
});

describe("the maximized card's height", () => {
  it("is the face shown at every width, not the right column's or the taller face's", () => {
    const css = read("pollCard-m3.css");
    expect(css).toContain(".maximized-card-viewport{ align-self:flex-start; }");
    expect(css).toContain(".maximized-card-flip:not(.is-flipped) .card-back,\n" +
      ".maximized-card-flip.is-flipped .card-front{ position:absolute; inset:0 0 auto 0; height:auto; }");
    // Outside any media query, so it holds above the phone width too.
    const before = css.slice(0, css.indexOf(".maximized-card-viewport{ align-self:flex-start; }")).replace(/\/\*[\s\S]*?\*\//g, "");
    expect(before.split("{").length - before.split("}").length).toBe(0);
  });
});

describe("the card shell's close link", () => {
  // Its tap halo is absolutely positioned; on a card whose X sits in the title row (Profile), an
  // unpositioned link let the halo size itself against the card, so a tap on any field went Home.
  it("keeps its halo around the link wherever the link sits", () => {
    const phone = read("phone-m3.css");
    expect(phone).toContain(".card-shell-face .card-shell-close::after{ content:''; position:absolute; inset:-8px; }");
    expect(phone).toContain(".card-shell-title-row .card-shell-close{ position:relative; }");
    expect(read("card-shell-m3.css")).not.toContain(".card-shell-top-row");
  });
});

describe("scripts older iPhones can parse", () => {
  // Safari supports regex lookbehind only from 16.4; on iOS 16.3 one in a script is a
  // SyntaxError that stops the whole file, so a lookbehind in pollCard.js left every tab empty.
  it("uses no regex lookbehind in a browser script", () => {
    for (const name of readdirSync(publicDir).filter((file) => file.endsWith(".js"))) {
      expect(read(name), name).not.toMatch(/\(\?<[=!]/);
    }
  });
});

describe("the two faces of a card", () => {
  it("lifts each face off the flip plane, so the face shown is nearer the viewer", () => {
    const css = read("pollCard.css");
    expect(css).toMatch(/\.card-front\{\s*z-index:2;\s*transform:translateZ\(1px\);\s*\}/);
    expect(css).toMatch(/\.card-back\{\s*z-index:1;\s*transform:rotateY\(180deg\) translateZ\(1px\);\s*\}/);
  });

  it("lets only the face shown take taps", () => {
    expect(read("pollCard.css")).toContain(".card-flip.is-flipped .card-front,\n.card-flip:not(.is-flipped) .card-back{ pointer-events:none; }");
  });
});

describe("the flip-back button and the Submit bar", () => {
  const flipBack = '<path fill-rule="evenodd" d="M12 11H712V528H12Z M73 70V466H648V70Z"/>';

  it("draws Back to results as the flip-to-front icon, a page with an arrow round to its front, on the card and on the Submit bar", () => {
    expect(read("pollCard.js")).toContain(flipBack);
    expect(read("index.html")).toContain(flipBack);
    // The arrow's gaps are painted in the button's colour: a mask's id would repeat on every card.
    expect(read("pollCard.js")).toContain('style="fill:var(--crowdpoll-color-control);stroke:var(--crowdpoll-color-control)"');
    expect(read("pollCard.js")).not.toContain('<rect x="5" y="1.5" width="14" height="12" rx="2"/>');
    expect(read("pollCard.js")).not.toContain('<path d="M11 18l-6-6 6-6"/>');
  });

  it("centres the page, not the page and its arrow, in every flip-back icon; the flip-to-ballot icon is its mirror image", () => {
    const centred = '<svg viewBox="-234.5 -218 1193 1193"';
    expect(read("pollCard.js").split(centred).length - 1).toBe(2);
    expect(read("index.html").split(centred).length - 1).toBe(1);
    expect(read("pollCard.js") + read("index.html")).not.toContain('viewBox="-143 -218 1193 1193"');
    // On a phone the card's flip-back glyph fills its 48px button, as the vote bar's does.
    expect(read("phone-card-m3.css")).toMatch(/\.card-face \.back-btn svg,\s*\.card-flip:not\(\.maximized-card-flip\) \.card-face \.back-btn svg\{ width:48px; height:48px; \}/);
    const ballot = read("flip-to-ballot.svg");
    expect(ballot).toContain('viewBox="-234.5 -218 1193 1193"');
    expect(ballot).toContain('<g transform="matrix(-1 0 0 1 724 0)">' + flipBack);
  });

  it("fills it and the top flip-back button like an enabled Cast button, a size up on the card, its glyph filling the button", () => {
    const card = /\.card-face \.back-btn,\s*\.card-face \.top-back-btn\{([^}]*)\}/.exec(read("pollCard-m3.css"))![1]!;
    expect(card).toContain("background:var(--crowdpoll-color-control);");
    expect(card).toContain("color:var(--crowdpoll-color-on-control);");
    expect(card).toContain("width:40px;");
    expect(read("pollCard-m3.css")).toContain(".card-face .back-btn svg,\n.card-face .top-back-btn svg{ width:40px; height:40px; }");
    expect(read("phone-card-m3.css")).toContain(".vote-bar .vote-bar-back svg{ width:48px; height:48px; }");
    const bar = /\.vote-bar \.vote-bar-back\{([^}]*)\}/.exec(read("phone-card-m3.css"))![1]!;
    expect(bar).toContain("background:var(--crowdpoll-color-control);");
    expect(bar).toContain("color:var(--crowdpoll-color-on-control);");
  });

  it("puts the count against Submit, and keeps the card's own flip button and Submit while the bar shows", () => {
    const css = read("phone-card-m3.css");
    expect(/\.vote-bar-count\{([^}]*)\}/.exec(css)![1]).toContain("text-align:right;");
    expect(css).toContain(":root.vote-bar-shown .back-to-top-fab{ display:none; }");
    // The card's footer keeps flip on the left and Submit on the right, as at every other width.
    expect(css).not.toContain(".card-back .back-btn");
    expect(css).not.toContain(".card-back .submit-vote-btn");
    expect(/\.card-back \.actions\{([^}]*)\}/.exec(read("pollCard.css"))![1]).toContain("justify-content:space-between;");
  });
});

describe("the card title beside the icons in the phone layout", () => {
  it("keeps the icons' corner clear for one title line only, so lines 2 and 3 run under the icons", () => {
    const phone = declarationsOf(read("phone-card-m3.css"), ".card-face .poll-title-row .poll-title::before");
    expect(phone).toContain("width:48px");
    expect(phone).not.toMatch(/(^|;)height:/);
    const shared = declarationsOf(read("pollCard-m3.css"), ".card-face .poll-title-row .poll-title::before");
    expect(shared).toContain("height:1lh");
  });

  it("keeps Maximize in the title's corner and sets Share and Follow, 48px targets, at the end of the subtitle's line", () => {
    const css = read("phone-card-m3.css").replace(/\s+/g, " ");
    expect(css).toContain(".card-face .poll-title-wrap .poll-title-row .bookmark-btn, .card-face .poll-title-wrap .poll-title-row .share-btn{ top:calc(100% + 2px + (var(--subtitle-line) - 48px) / 2); right:-8px; }");
    expect(css).toContain(".card-face .poll-title-row:is(.has-share, .has-bookmark){ min-height:40px; }");
    // TWEAK81: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. Half the space between the icons: a 46px step.
    expect(css).toContain(".card-face .poll-title-row.has-bookmark .share-btn{ right:38px; }");
    expect(css).toContain(".card-face .poll-title-row:is(.has-share, .has-bookmark) + .poll-subtitle{ padding-right:48px; }");
    expect(css).toContain(".card-face .poll-title-row.has-share.has-bookmark + .poll-subtitle{ padding-right:94px; }");
    expect(css).toContain(".card-face .poll-title-row:is(.has-share, .has-bookmark) + .poll-subtitle:empty{ display:block; }");
    expect(css).not.toMatch(/\.has-(bookmark|share)[^{]*\.poll-title::before/);
  });
});

// TWEAK173: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("the maximized view outside the phone layout (TWEAK173)", () => {
  // The rules after the TWEAK173 comment, up to the next @media query of the given width.
  const block = (css: string, query: string) => {
    const start = css.indexOf(`@media ${query}{`, css.indexOf("/* TWEAK173:"));
    expect(start, query).toBeGreaterThan(-1);
    const end = css.indexOf("@media", start + 1);
    return css.slice(start, end < 0 ? undefined : end);
  };

  it("puts the Search field 4px under the Tab Bar's bevel, the back arrow centred on it and the card 12px under it", () => {
    const css = read("pollCard-m3.css");
    const wide = block(css, "not all and (max-width:640px)");
    expect(wide).toContain(".tab-bar-wrap:has(> #maximizedBack:not([hidden])) ~ .all-markets .search-tab-form{ margin-top:calc(var(--fixed-chrome-height-tabs, 0px) + 4px - var(--fixed-chrome-height, 0px) - 14px); }");
    expect(wide).toContain(".maximized-card-grid{ margin-top:calc(var(--fixed-chrome-height-tabs, 0px) + 4px + 40px + 12px - var(--fixed-chrome-height, 0px) - 14px); padding-top:0; }");
    expect(wide).toContain(".search-tab-form ~ .maximized-card-grid{ margin-top:0; }");
    expect(wide).toContain(".tab-bar-wrap .maximized-back-bar .maximized-back{ position:relative; top:calc(var(--tab-bar-bevel-height) + 4px + 20px - 18px - 2px); }");
    const widest = block(css, "not all and (max-width:900px)");
    expect(widest).toContain(".tab-bar-wrap .maximized-back-bar{ top:calc(var(--fixed-chrome-height-tabs, 0px) + var(--tab-bar-bevel-height) + 4px); }");
    expect(widest).toContain(".tab-bar-wrap .maximized-back-bar .maximized-back{ top:0; }");
    // The measures the sums rest on: the content's top, the field's height and margin, the arrows' sizes and padding.
    expect(read("header-fixed-m3.css")).toContain("body.has-tab-bar .container{ padding-top:calc(14px + var(--tab-bar-bevel-height) + var(--fixed-chrome-height,0px)); }");
    expect(read("single-column-m3.css")).toMatch(/\.search-tab-form\{[^}]*height:40px;[^}]*margin:0 auto 12px;/);
    expect(read("single-column-m3.css")).toContain(".tab-bar-wrap .maximized-back-bar{ position:absolute; left:var(--tab-edge); right:auto; top:100%; max-width:none; margin:0; padding:2px 0; }");
    expect(read("single-column-m3.css")).toContain(".tab-bar-wrap .maximized-back{ width:36px; height:36px; }");
    expect(read("back-arrow-m3.css")).toMatch(/\.back-arrow\{[^}]*width:40px;\s*height:40px;/);
  });
});

describe("the maximized view on a phone (TWEAK95)", () => {
  // TWEAK172: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("puts the back arrow, the Search field and Share and Follow on one line under the Tab Bar, the card 12px under it", () => {
    // The 36px arrow centred on the 30px line whose top is 8px under the Tab Bar's bevel.
    expect(declarationsOf(read("phone-m3.css"), ".tab-bar-wrap .maximized-back-bar .maximized-back")).toBe("position:relative;top:calc(var(--tab-bar-bevel-height)+8px+15px-18px);");
    expect(declarationsOf(read("phone-card-m3.css"), ".maximized-card-grid")).toBe("display:block;margin-top:calc(var(--fixed-chrome-height-tabs,0px)+var(--tab-bar-bevel-height)+8px+30px+12px-var(--fixed-chrome-height,0px)-18px);padding-top:0;");
    // On Search the field is the line, and the card follows it by the field's own 12px margin.
    expect(declarationsOf(read("phone-card-m3.css"), ".search-tab-form ~ .maximized-card-grid")).toBe("margin-top:0;");
    expect(read("phone-m3.css")).not.toContain("~ .all-markets .search-tab-form");
    expect(read("single-column-m3.css")).toMatch(/\.search-tab-form\{[^}]*margin:0 auto 12px;/);
  });
});

// TWEAK196: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("the phone ballot's grid row height and label size, apart from the maximized view's (TWEAK196)", () => {
  it("has a grid row height beside the maximized one, chosen by isMaximized", () => {
    const js = readFileSync(path.resolve("src/public/pollCard.js"), "utf8");
    expect(js).toMatch(/const PHONE_VOTE_ROW_HEIGHT = \d+;/);
    expect(js).toMatch(/const PHONE_GRID_VOTE_ROW_HEIGHT = \d+;/);
    // TWEAK198: the rows stand apart by the bar spacing, as the results bars do.
    expect(js).toContain("return { barHeight: maximized ? PHONE_VOTE_ROW_HEIGHT : PHONE_GRID_VOTE_ROW_HEIGHT, gap: barToken(BAR_SPACING_TOKEN, BAR_SPACING_FALLBACK, 0), phone: true };");
    expect(js).toContain("return isPhoneLayout() ? phoneVoteLayout(isMaximized) : layoutFor(count, wrap, reserve);");
  });

  it("has a grid label size beside the maximized one", () => {
    const css = readFileSync(path.resolve("src/public/phone-card-m3.css"), "utf8").replace(/\r\n/g, "\n");
    expect(css).toMatch(/\.card-flip:not\(\.maximized-card-flip\) \.card-face \.vote-row\.is-phone > \.vote-label\{\n {4}font-size:calc\(var\(--md-sys-typescale-label-large-size\) \* [\d.]+\);\n {2}\}/);
  });
});

// TWEAK205: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("the Manage Your Polls list on a phone (TWEAK205)", () => {
  for (const sheet of ["phone-admin-m3.css", "phone-manage-m3.css"]) {
    it(`${sheet} runs the list from edge to edge and the opened card across its row`, () => {
      const css = read(sheet);
      const list = declarationsOf(css, ".admin-card-list:has(> .admin-result)");
      expect(list).toContain("margin-inline:-14px");
      expect(list).toContain("width:auto");
      expect(list).toContain("border-inline:0");
      expect(list).toContain("border-radius:0");
      // declarationsOf splits selectors at commas, so this one is matched as written.
      expect(css).toContain(".admin-result:is(:first-child, :last-child){ border-radius:0; }");
      expect(declarationsOf(css, ".admin-result-panel")).toContain("padding-inline:0");
      // The 14px the list reaches out by is the phone page's side padding.
      expect(declarationsOf(read("phone-m3.css"), ".container")).toContain("padding-inline:14px");
    });
  }
});

// TWEAK281, TWEAK282: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("a message's help under its label on every device (TWEAK281, TWEAK282)", () => {
  for (const card of ["admin-card-m3.css", "manage-card-m3.css"]) it(`${card} sets it like the help below a field, the counter at the right`, () => {
    const css = read(card);
    expect(declarationsOf(css, ".poll-admin-card .m3-field--support-above .m3-field-box > .m3-field-support")).toBe(
      "margin:004px;font-family:var(--crowdpoll-branding-labels-font);font-size:var(--md-sys-typescale-body-small-size);line-height:calc(var(--md-sys-typescale-body-small-line-height)*.8);letter-spacing:calc(var(--md-sys-typescale-body-small-tracking)*.6);color:var(--md-sys-color-on-surface);font-style:italic;"); // TWEAK88: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. In italics.
    expect(declarationsOf(css, ".poll-admin-card .m3-field--support-above .m3-field-below")).toBe("justify-content:flex-end;");
  });
  for (const phone of ["phone-admin-m3.css", "phone-manage-m3.css"]) it(`${phone} leaves it to the card sheet`, () => {
    expect(read(phone)).not.toContain(".m3-field-box > .m3-field-support");
  });
});

// TWEAK210: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("the message editor's bar, toolbar and text (TWEAK210)", () => {
  for (const [card, phone] of [["admin-card-m3.css", "phone-admin-m3.css"], ["manage-card-m3.css", "phone-manage-m3.css"]]) {
    it(`${card} and ${phone} halve the bar's and toolbar's padding, set the heading in the labels font and start one line tall (TWEAK280)`, () => {
      const desk = read(card);
      expect(declarationsOf(desk, ".poll-admin-card .notes-editor-bar")).toContain("padding:2px4px2px12px");
      expect(declarationsOf(desk, ".poll-admin-card .notes-editor-toolbar")).toContain("padding:2px8px");
      expect(declarationsOf(desk, ".poll-admin-card .notes-editor-heading")).toContain("font-family:var(--crowdpoll-branding-labels-font)");
      expect(declarationsOf(desk, ".poll-admin-card .notes-editor-text")).toContain("min-height:var(--md-sys-typescale-body-large-line-height)");
      expect(declarationsOf(desk, ".poll-admin-card .wizard-notes-preview")).toContain("min-height:var(--md-sys-typescale-body-large-line-height)");
      expect(desk).not.toContain(".wizard-notes-edit");
      const small = read(phone);
      expect(declarationsOf(small, ".poll-admin-card .notes-editor-bar")).toContain("padding:4px8px4px16px");
      expect(declarationsOf(small, ".poll-admin-card .notes-editor-toolbar")).toContain("padding:4px8px");
      expect(declarationsOf(small, ".poll-admin-card .notes-editor-text")).toContain("min-height:24px");
      expect(small).not.toContain(".wizard-notes-edit");
    });
  }
});

// TWEAK07: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
describe("the next step's link drawn as the Summary's links (TWEAK07)", () => {
  for (const [card, phone] of [["admin-card-m3.css", "phone-admin-m3.css"], ["manage-card-m3.css", "phone-manage-m3.css"]]) {
    it(`${card} and ${phone}`, () => {
      const link = declarationsOf(read(card), ".poll-admin-card .card-publish-step-link");
      for (const d of ["color:var(--md-sys-color-on-surface)", "text-decoration:underline", "text-decoration-color:var(--crowdpoll-color-control)",
        "text-decoration-thickness:2px", "text-underline-offset:3px"]) expect(link, d).toContain(d);
      for (const state of [":hover", ":focus-visible"]) expect(declarationsOf(read(card), ".poll-admin-card .card-publish-step-link" + state), state).toContain("color:var(--crowdpoll-color-control)");
      expect(read(phone)).toContain(".poll-admin-card .card-publish-step-link{ font-size:var(--md-sys-typescale-body-small-size); line-height:18px; }");
    });
  }
});

// TWEAK211: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
// TWEAK46: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The Voting Notes line is no longer excepted.
describe("the next step and the summary's sentences in the labels font (TWEAK211, TWEAK46)", () => {
  for (const card of ["admin-card-m3.css", "manage-card-m3.css"]) {
    it(`${card} sets them, the Voting Notes line included, in crowdpoll-branding-labels-font`, () => {
      const css = read(card);
      expect(css).not.toContain(":not(.wizard-summary-notes)");
      for (const selector of [".poll-admin-card .card-publish-step-text", ".poll-admin-card .wizard-summary-text"]) {
        expect(declarationsOf(css, selector), selector).toContain("font-family:var(--crowdpoll-branding-labels-font)");
      }
    });
  }
});

// TWEAK238: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
// TWEAK54: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. TWEAK238's three-quarter help lines and 18px summary lines removed: /manage as /admin.
describe("the regular users' help text on a phone (TWEAK238, TWEAK54)", () => {
  it("sets the help and summary lines as /admin does", () => {
    const phone = readFileSync(path.resolve("src/public/phone-manage-m3.css"), "utf8");
    expect(declarationsOf(phone, ".poll-admin-card .wizard-summary-text")).toBe(
      "margin-top:4px;font-size:var(--md-sys-typescale-body-small-size);line-height:24px;",
    );
    expect(phone).not.toContain("calc(0.75 * var(--md-sys-typescale-body-medium-line-height))");
    expect(phone).not.toContain("calc(0.75 * var(--md-sys-typescale-body-small-line-height))");
    // TWEAK281, TWEAK282: the Link Preview Message's help takes its size from the card sheet (tested above).
    expect(declarationsOf(readFileSync(path.resolve("src/public/phone-admin-m3.css"), "utf8"), ".poll-admin-card .wizard-summary-text")).toContain("line-height:24px;");
  });
});

// TWEAK239: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("the regular users' Create New Poll and Copy poll link (TWEAK239)", () => {
  it("rounds Create New Poll on a phone, and sets Copy poll link in the summary's font in the sharing sentence's line", () => {
    const phone = readFileSync(path.resolve("src/public/phone-manage-m3.css"), "utf8");
    expect(declarationsOf(phone, ".admin-toolbar .admin-create-btn")).toContain("border-radius:var(--md-sys-shape-corner-full);");
    // TWEAK240: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. More specific than the buttons'
    // 48px height rule later in the sheet, which an equally specific rule lost to.
    const copy = declarationsOf(phone, ".poll-admin-card .wizard-summary .wizard-summary-copy-link");
    expect(declarationsOf(phone, ".poll-admin-card .wizard-summary-copy-link")).toBe("");
    // TWEAK245: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The summary's font, on both phone sheets.
    expect(copy).toContain("display:inline-block;");
    expect(copy).toContain("height:auto;");
    expect(copy).toContain("font:inherit;");
    expect(copy).toContain("margin:0004px;");
    expect(copy).not.toContain("margin-top:6px;"); // TWEAK288 removed by TWEAK54: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
    const adminPhone = readFileSync(path.resolve("src/public/phone-admin-m3.css"), "utf8");
    // TWEAK54: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The same on both pages now that /manage's summary lines are 24px too.
    expect(declarationsOf(adminPhone, ".poll-admin-card .wizard-summary .wizard-summary-copy-link")).toBe(copy);
    expect(declarationsOf(adminPhone, ".poll-admin-card .wizard-summary-copy-link")).toBe("");
    const card = declarationsOf(readFileSync(path.resolve("src/public/manage-card-m3.css"), "utf8"), ".poll-admin-card .wizard-summary-copy-link");
    expect(card).toContain("display:inline-block;");
    expect(card).toContain("margin:0004px;");
    expect(card).not.toContain("margin:4px00auto;");
  });

  it("puts Copy poll link straight after the sharing sentence, before the link preview sentence", () => {
    const js = readFileSync(path.resolve("src/public/manageCard.js"), "utf8");
    // TWEAK301: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The sentence's new wording.
    const sharing = js.indexOf('" can vote in and view your poll.");', js.indexOf('part("Anyone you send the link to"'));
    const copy = js.indexOf('who1.append(" ", copyLinkButton());', sharing);
    const preview = js.indexOf('el("span", "wizard-summary-link-preview-message")', sharing);
    expect(sharing).toBeGreaterThan(-1);
    expect(copy).toBeGreaterThan(sharing);
    expect(preview).toBeGreaterThan(copy);
  });
});

describe("Step 1 answers as bordered sections (TWEAK349)", () => {
  for (const sheet of ["manage-card-m3.css", "admin-card-m3.css"]) {
    it(sheet, () => {
      const css = read(sheet);
      const section = declarationsOf(css, ".poll-admin-card .wizard-who-section");
      expect(section).toContain("border:1pxsolidvar(--md-sys-color-on-surface)");
      expect(section).toContain("border-radius:var(--md-sys-shape-corner-medium)");
      const voters = declarationsOf(css, ".poll-admin-card .wizard-who-section > .m3-yesno--voters");
      expect(voters).toContain("border-top:none");
      expect(voters).toContain("margin-inline-start:40px");
      expect(css).not.toContain(".wizard-who-divider");
      // TWEAK350: compact anonymity rows.
      expect(declarationsOf(css, ".poll-admin-card .wizard-who-section > .m3-yesno--voters .m3-radio-item"))
        .toBe("min-height:32px;padding-top:2px;padding-bottom:2px;align-items:center;");
      expect(declarationsOf(css, ".poll-admin-card .wizard-who-section > .m3-yesno--voters .m3-radio-list")).toBe("gap:0;");
      // TWEAK351: the two message fields are indented as the anonymity setting is.
      for (const field of [".m3-field--link-preview", ".m3-field--email-message"]) {
        expect(declarationsOf(css, ".poll-admin-card .wizard-who-section > " + field)).toBe("margin-inline-start:40px;");
      }
    });
  }
});

describe("Yes / No rows without a minimum height (TWEAK352)", () => {
  for (const sheet of ["manage-card-m3.css", "admin-card-m3.css"]) {
    it(sheet, () => {
      // The row is its text plus equal padding; the phone sheets' 48px minimum is outranked by this rule.
      expect(declarationsOf(read(sheet), ".poll-admin-card .m3-yesno .m3-radio-item")).toBe("min-height:0;");
    });
  }
});

describe("Help icons one icon width further right (TWEAK353)", () => {
  for (const sheet of ["manage-card-m3.css", "admin-card-m3.css"]) {
    it(sheet, () => {
      const css = read(sheet);
      expect(declarationsOf(css, ".poll-admin-card .wizard-info")).toContain("margin-inline-start:24px");
      // declarationsOf splits selectors at commas, so this one is matched as written.
      expect(css).toContain(".poll-admin-card :is(.wizard-question, .wizard-tz) .wizard-info{ margin-left:28px; }");
    });
  }
});

// TWEAK55: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
describe("the Choices preview's lines on a phone (TWEAK55)", () => {
  it("sets them 20px apart on both pages, a little more than the typed fields' 18px", () => {
    for (const sheet of ["phone-admin-m3.css", "phone-manage-m3.css"]) {
      expect(declarationsOf(read(sheet), ".poll-admin-card .wizard-choices-preview"), sheet).toContain("min-height:48px;line-height:20px;");
    }
  });
});

// TWEAK58: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
describe("the header's CreatePoll mark (TWEAK58)", () => {
  it("is half the wordmark's height: 18.25px wider than a phone, 13px on one", () => {
    const header = readFileSync(path.resolve("src/public/header-tab-bar-m3.css"), "utf8");
    expect(declarationsOf(header, ".header-nav-wordmark")).toContain("display:block;flex:00auto;width:auto;height:21.9px;"); // TWEAK76
    expect(header).toContain('.header-nav-wordmark [fill="#EC0606" i]{ fill:var(--crowdpoll-red); }');
    expect(header).toContain('.header-nav-wordmark [fill="#006120" i]{ fill:var(--crowdpoll-green); }');
    expect(declarationsOf(read("phone-m3.css"), ".header-nav-wordmark")).toContain("height:15.6px;"); // TWEAK76
  });
});

// TWEAK59: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
describe("the header on a phone of 480px or less (TWEAK59)", () => {
  it("moves the brand 2px left, closes its gap and the Create Poll icon's by 2px, and narrows the CreatePoll mark to 95%", () => {
    const css = read("phone-m3.css");
    const start = css.indexOf("@media (max-width: 480px){");
    expect(start).toBeGreaterThan(-1);
    const inside = css.slice(start, css.indexOf("\n}\n", start));
    expect(inside).toContain(".brand{ margin-left:-2px; gap:3px; }");
    expect(inside).toContain(".header-nav-icon{ margin-right:2px; }");
    // TWEAK62: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. 20% larger than TWEAK59, the same proportions (TWEAK61 undone).
    expect(inside).toContain(".header-nav-wordmark{ width:84.19px; height:18.72px; }"); // TWEAK76
    expect(readFileSync(path.resolve("src/public/header-tab-bar-m3.css"), "utf8")).toContain(
      ':root[data-theme="dark"] .header-nav-wordmark [fill="#000000" i]{ fill:var(--md-sys-color-on-surface); }',
    );
  });
});

// TWEAK63: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
describe("the CreatePoll mark's underline (TWEAK63)", () => {
  it("is a 2px --crowdpoll-red line 2px below the words of the mark, not its TM, on every screen", () => {
    const header = readFileSync(path.resolve("src/public/header-tab-bar-m3.css"), "utf8");
    expect(header).toContain(".header-nav-wordmark{ box-sizing:content-box; padding-bottom:4px; background:linear-gradient(var(--crowdpoll-red) 0 0) left bottom / 88.35% 2px no-repeat; }"); // TWEAK64: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. Under the words, not the TM.
  });
});

// TWEAK67: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
describe("the main tab bar on a phone of 480px or less (TWEAK67)", () => {
  it("halves the bar's left padding and takes 2px off each side of every item", () => {
    const css = read("phone-m3.css");
    const start = css.indexOf("@media (max-width: 480px){");
    const inside = css.slice(start, css.indexOf("\n}\n", start));
    expect(inside).toContain(".tab-bar-wrap{ padding-left:8px; }");
    expect(inside).toContain("#tabBar :is(.tab, .tab-group-btn, .tab-more){ padding-left:8px; padding-right:8px; }");
    expect(declarationsOf(css, ".tab-bar-wrap")).toContain("padding-inline:16px;");
  });
});

// TWEAK68: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
describe("Create Poll in the tab bar on a phone of 480px or less (TWEAK68)", () => {
  it("shows the tab bar's link there only, with a 20px icon, and hides the header's on pages with a tab bar", () => {
    const css = read("phone-m3.css");
    const start = css.indexOf("@media (max-width: 480px){");
    const inside = css.slice(start, css.indexOf("\n}\n", start));
    expect(inside).toContain(".has-tab-bar .site-header .header-nav{ display:none; }");
    expect(inside).toContain("#tabBar .tab-create-poll{ display:inline-flex;");
    expect(inside).toContain("#tabBar .tab-create-poll .tab-icon{ width:20px; height:20px; }");
    expect(readFileSync(path.resolve("src/public/header-tab-bar-m3.css"), "utf8")).toContain(".tab-create-poll{ display:none; }");
  });
});

// TWEAK69: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
describe("the tab bar on a phone of 480px or less (TWEAK69)", () => {
  it("shows Home's icon alone and sets each item's icon 2px closer to its words", () => {
    const css = read("phone-m3.css");
    const start = css.indexOf("@media (max-width: 480px){");
    const inside = css.slice(start, css.indexOf("\n}\n", start));
    expect(inside).toContain('#tabBar .tab[data-tab="home"] .tab-label{ position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%);');
    expect(inside).toContain("#tabBar :is(.tab, .tab-group-btn, .tab-more, .tab-create-poll){ gap:4px; }");
    expect(readFileSync(path.resolve("src/public/index.html"), "utf8")).toContain('<span class="tab-label">Home</span>');
  });
});
