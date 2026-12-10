import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { withoutTweakComments } from "./helpers/tweak-comments";

const publicDir = path.resolve("src/public");
const read = (name: string) => {
  const text = readFileSync(path.join(publicDir, name), "utf8");
  return name.endsWith(".css") ? withoutTweakComments(text) : text;
};
const PHONE_BLOCK = "@media (max-width: 640px){";
const TABLET_BLOCK = "@media (max-width: 900px){";

const home = read("single-column-m3.css");
const header = read("header-single-column-m3.css");

function blockEnd(css: string, open: number): number {
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) return i + 1;
  }
  throw new Error("unbalanced braces");
}

function split(css: string): { outside: string; inside: string } {
  const start = css.indexOf(PHONE_BLOCK);
  expect(start, "the phone block").toBeGreaterThanOrEqual(0);
  const open = css.indexOf("{", start);
  const end = blockEnd(css, open);
  let rest = css.slice(end).trim();
  while (rest.startsWith(TABLET_BLOCK)) rest = rest.slice(blockEnd(rest, rest.indexOf("{"))).trim();
  expect(rest, "only 900 px blocks may follow the phone block").toBe("");
  return { outside: css.slice(0, start), inside: css.slice(open + 1, end - 1) };
}

const flat = (css: string) => css.replace(/\s+/g, " ");

function tabletBlocks(css: string): string[] {
  const blocks: string[] = [];
  for (let start = css.indexOf(TABLET_BLOCK); start >= 0; start = css.indexOf(TABLET_BLOCK, start + 1)) {
    const open = css.indexOf("{", start);
    blocks.push(flat(css.slice(open + 1, blockEnd(css, open) - 1)));
  }
  return blocks;
}

function blockBody(css: string, marker: string): string {
  const start = css.lastIndexOf(marker);
  expect(start, marker).toBeGreaterThanOrEqual(0);
  const open = css.indexOf("{", start);
  return flat(css.slice(open + 1, blockEnd(css, open) - 1));
}

describe("the single-column sheets", () => {
  it("hold their layout rules in the phone block and outside it only hide More and style the all-tabs menu and the Search tab field, shown at every width", () => {
    const outsideHome = flat(split(home).outside).trim();
    expect(outsideHome.startsWith(".tab-more{ display:none; } #tabBar{ flex-grow:1; }")).toBe(true);
    const rest = outsideHome.slice(".tab-more{ display:none; } #tabBar{ flex-grow:1; }".length);
    const all = [...rest.matchAll(/([^{}]+)\{/g)].map((match) => match[1].trim());
    // The all-tabs button and its menu, at every width, then the Search tab field.
    const firstSearch = all.indexOf(".search-tab-form");
    // TWEAK154/TWEAK156/TWEAK157/TWEAK158: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The dropdown's
    // swipe stops under reduced motion.
    for (const selector of all.slice(0, firstSearch)) expect(selector).toMatch(/^(\.tab-menu|@media \(hover:hover\)|@media \(prefers-reduced-motion: reduce\))/);
    expect(all.slice(0, firstSearch)).toContain(".tab-menu-btn");
    expect(all.slice(0, firstSearch)).toContain(".tab-menu");
    const selectors = all.slice(firstSearch);
    expect(selectors).toEqual([
      ".search-tab-form",
      ".search-tab-form input",
      ".search-tab-form input::placeholder",
      ".search-tab-form input::-webkit-search-cancel-button"
    ]);
    // The Search tab has its own field at every width, whether or not the header shows its search box.
    expect(rest).toContain(".search-tab-form{ display:flex; align-items:center;");
    // At most 480 px wide, its border and padding included, and centred.
    expect(rest).toMatch(/\.search-tab-form\{[^}]*box-sizing:border-box;[^}]*max-width:480px;[^}]*margin:0 auto 12px;/);
    expect(home).not.toContain("no-search");
    expect(flat(split(home).inside)).not.toContain(".search-tab-form");
    expect(flat(split(header).outside).trim()).toMatch(/\.avatar-menu-create-poll-reason\{ font-weight:400; \} \.header-search-tab-btn\{ display:none; \}$/);
    expect(header).not.toContain(".avatar-menu-create-poll{ display:none; }");
  });

  it("set no marker for the poll card, which asks the phone query itself", () => {
    expect(home).not.toContain("--single-column");
    expect(header).not.toContain("--single-column");
    expect(read("pollCard.js")).not.toMatch(/isSingleColumn|singleColumnBarLayout|SINGLE_COLUMN_|--single-column/);
  });

  it("carry no token section, dark twin, literal font size or comment", () => {
    for (const css of [home, header]) {
      expect(css).not.toContain("prefers-color-scheme");
      expect(css).not.toContain("data-theme");
      expect(css).not.toContain("/*");
      expect(css).not.toMatch(/font-size:\s*[0-9.]+(px|rem|em)/);
      expect(css).not.toMatch(/--md-sys-[a-z-]+:\s*[^;{]+;(?![^{]*\})/);
    }
  });
});

describe("the cards", () => {
  const inside = flat(split(home).inside);

  it("sit in one column 16 px apart", () => {
    expect(inside).toContain(":root{ --card-gap:14px; }");
    expect(inside).toContain(".card-grid{ gap:var(--card-gap); }");
  });

  it("show the vote count at the size of the Vote button's text", () => {
    const size = "font-size:calc(var(--md-sys-typescale-label-large-size) * 0.75);";
    expect(inside).toContain(`.card-face .poll-totals, .card-flip:not(.maximized-card-flip) .card-face .poll-voted{ ${size}`);
    expect(inside).toContain(`.card-face .btn-vote, .card-flip:not(.maximized-card-flip) .card-face .live-link{ height:21px; ${size}`);
  });

  it("shrink the room the title leaves for its icons to the 24 px buttons", () => {
    expect(inside).toContain(".card-flip:not(.maximized-card-flip) .card-face .poll-title-row{ --title-icon-size:24px; }");
  });

  it("shrink the line graph's title from 900 px down, but not the card's", () => {
    const blocks: string[] = [];
    for (let start = home.indexOf(TABLET_BLOCK); start >= 0; start = home.indexOf(TABLET_BLOCK, start + 1)) {
      const open = home.indexOf("{", start);
      blocks.push(flat(home.slice(open + 1, blockEnd(home, open) - 1)));
    }
    const rule = ".line-graph .line-graph-title{ font-size:calc(clamp(18px, 1.8vw, var(--md-sys-typescale-title-large-size)) * 0.75); line-height:1.27; }";
    expect(blocks.filter((body) => body.includes(rule))).toHaveLength(1);
    expect(blocks.join("")).not.toContain(".poll-title");
    expect(inside).not.toContain(".card-face .poll-title{");
  });

  it("leave the maximized card at its own size", () => {
    const rules = inside.split("}").filter((rule) => rule.includes(".card-face") || rule.includes(".bar-scroll") || rule.includes(".results-list"));
    expect(rules.length).toBeGreaterThan(5);
    for (const rule of rules) expect(rule).toContain(":not(.maximized-card-flip)");
  });
});

describe("the tab bar", () => {
  const inside = flat(split(home).inside);
  const wide = blockBody(home, TABLET_BLOCK);

  it("holds the tab bar rules in one 900 px block, and none in the phone block", () => {
    for (const part of ["#tabBar", ".tab-bar-wrap", ".tab-menu", "--tab-label-scale", "--tab-label-tracking", "--tab-pad"]) {
      expect(inside, part).not.toContain(part);
    }
    expect(tabletBlocks(home).filter((body) => body.includes("#tabBar"))).toHaveLength(1);
    expect(wide).toContain(":root{ --tab-label-scale:0.9; }");
  });

  it("between 641 and 900 px stacks each Body Medium label on one line under a 20 px icon, in a 50 px tab, and hides More; phones keep theirs", () => {
    const above = wide.slice(wide.indexOf("@media (min-width:641px){"));
    expect(above).toContain("#tabBar .tab{ flex-direction:column; align-items:center; gap:2px; padding:0 12px; height:50px; font-size:var(--md-sys-typescale-body-medium-size); line-height:var(--md-sys-typescale-body-medium-line-height); white-space:nowrap; }");
    expect(above).toContain("#tabBar .tab .tab-icon{ width:20px; height:20px; }");
    expect(above).toContain("#tabBar .tab-more{ display:none; }");
    expect(wide).toMatch(/#tabBar \.tab\{ flex-direction:row;[^}]*font-size:var\(--md-sys-typescale-label-small-size\);/);
    expect(wide).toContain("#tabBar .tab .tab-icon{ width:16px; height:16px; }");
  });

  it("lays each tab out in a row, its 11 px label wrapped to its longest word, at least 48 px tall with a 16 px icon, behind a 32 px fade", () => {
    expect(wide).toContain(":root{ --tab-fade:32px; }");
    expect(wide).toContain("#tabBar .tab{ flex-direction:row; width:min-content; min-width:0; height:auto; min-height:48px; gap:2px; padding:0px 10px 2px 0px; white-space:normal; font-size:var(--md-sys-typescale-label-small-size); line-height:var(--md-sys-typescale-label-small-line-height); font-weight:var(--md-sys-typescale-label-small-weight); letter-spacing:var(--md-sys-typescale-label-small-tracking); text-align:left; }");
    expect(wide).not.toContain("#tabBar .tab.is-active::after{");
    expect(wide).toMatch(/#tabBar\{[^}]*margin-left:0; scroll-padding:0 var\(--tab-fade\);/);
    expect(wide).toContain("#tabBar .tab .tab-icon{ width:16px; height:16px; }");
    expect(wide).toMatch(/#tabBar \.tab-more\{[^}]*display:inline-flex;[^}]*min-height:48px; gap:2px; padding:0px 10px 2px 0px;[^}]*font-size:var\(--md-sys-typescale-label-small-size\);/);
    expect(wide).toContain("#tabBar .tab-more .tab-icon{ width:16px; height:16px; }");
    expect(wide).toMatch(/#tabBar\{[^}]*scroll-padding:0 var\(--tab-fade\);/);
    for (const part of ["mask-image", "scroll-snap", "--tab-label-tracking", "--tab-pad"]) expect(wide, part).not.toContain(part);
    expect(wide).not.toMatch(/#tabBar \.tab\{[^}]*(height:56px|font-size:calc\()/);
  });

  it("scrolls smoothly, except while dragging and for a visitor who asks for reduced motion", () => {
    expect(wide).toMatch(/#tabBar\{[^}]*scroll-behavior:smooth;/);
    expect(wide).toContain("#tabBar.is-dragging{ cursor:grabbing; scroll-behavior:auto; }");
    expect(wide).toContain("@media (prefers-reduced-motion: reduce){ #tabBar{ scroll-behavior:auto; } }");
  });

  it("draws the highlight behind the menu button, slight on hover and stronger when pressed", () => {
    expect(wide).toContain("--tab-hover-opacity:0.08; --tab-press-opacity:0.2;");
    // The button's rules apply at every width; the strengths have their 900 px values as fallbacks above it.
    const menu = flat(home);
    expect(menu).toMatch(/\.tab-menu-btn::before\{[^}]*width:32px; height:32px;[^}]*border-radius:50%;[^}]*opacity:0;/);
    expect(menu).toMatch(/@media \(hover:hover\)\{ \.tab-menu-btn:hover::before\{ opacity:var\(--tab-hover-opacity, 0\.08\); \} \}/);
    expect(menu).toContain(".tab-menu-btn:active::before{ opacity:var(--tab-press-opacity, 0.2); }");
    expect(menu).toContain(".tab-menu-btn[aria-expanded=\"true\"]::before{ opacity:var(--tab-hover-opacity, 0.08); }");
  });
});

describe("the Refresh row", () => {
  const wide = blockBody(home, TABLET_BLOCK);

  it("keeps the row under the line only for the maximized view's Back, from 900 px down", () => {
    expect(wide).toContain(":root{ --refresh-gap:0px; }");
    expect(wide).toContain(".tab-bar-wrap{ margin-bottom:0; }");
    expect(wide).toContain(".tab-bar-wrap::before{ height:0; }");
    expect(wide).toContain(".tab-bar-wrap:has(> #maximizedBack:not([hidden])){ margin-bottom:calc(40px + var(--refresh-gap)); }");
    expect(wide).toContain(".tab-bar-wrap:has(> #maximizedBack:not([hidden]))::before{ height:calc(40px + var(--refresh-gap) - var(--tab-bar-bevel-height)); }");
    expect(wide).toContain(".tab-bar-wrap .tab-refresh--icon{ position:absolute; left:var(--tab-edge); top:calc(100% + 5px); width:30px; height:30px; }");
    expect(wide).toContain(".tab-bar-wrap .tab-refresh--icon svg{ width:20px; height:20px; }");
  });

  it("sets the buttons' edge to the card column's: the container's padding, or the centred 420 px card below 640 px", () => {
    expect(wide).toContain(":root{ --tab-edge:20px; }");
    expect(wide).toContain("@media (max-width: 640px){ :root{ --tab-edge:max(14px, calc((100% - 420px) / 2)); } }");
    expect(read("pollCard.css")).toMatch(/\.card-viewport\{[^}]*max-width:420px;[^}]*margin:0 auto;/);
    const container = read("tabs.css");
    expect(container).toMatch(/\.container\{[^}]*padding:32px 20px 60px;/);
    expect(container).toMatch(/@media \(max-width:640px\)\{\s*\.container\{ padding:20px 14px 40px; \}/);
  });

  it("keeps the room on Live Results, where the menu button still sits in the row", () => {
    expect(wide).not.toContain("data-active");
  });

  it("puts the all-tabs button in the row at every width, last and flush right as a kebab, and opens its menu just under the row", () => {
    const menu = flat(home);
    expect(menu).not.toMatch(/(^|[\s}])\.tab-menu-btn[,{][^}]*display:none/);
    // Last in the row: after Refresh, which sits at the row's right above 900 px.
    expect(menu).toContain(".tab-menu-btn{ order:1; align-self:center; width:40px; height:40px; margin-right:-8px; color:var(--md-sys-color-on-surface); }");
    expect(menu).toContain(".tab-menu-btn .tab-menu-list{ display:none; }");
    expect(menu).toContain(".tab-menu-kebab-dot{ fill:var(--tab-bar-background); }");
    expect(menu).toMatch(/\.tab-menu\{[^}]*top:100%;[^}]*right:var\(--tab-edge, 0px\);/);
    expect(menu).toContain("font-size:calc(var(--md-sys-typescale-title-small-size) * var(--tab-label-scale, 1.0));");
    // The tabs take the row's spare width, so the kebab stays at the right edge when Refresh is hidden (Live Results) or absent (the other pages).
    expect(menu.startsWith(".tab-more{ display:none; } #tabBar{ flex-grow:1; }")).toBe(true);
    // The Refresh icon under the row takes the right-hand place when the Back arrow holds the left.
    expect(wide).toContain(".tab-bar-wrap:has(> #maximizedBack:not([hidden])) .tab-refresh--icon{ left:auto; right:var(--tab-edge); }");
  });

  it("puts the scroll arrows in the row, so the right one sits just left of the all-tabs button", () => {
    expect(wide).toContain(".tab-scroll-arrow:not([hidden]){ position:relative; bottom:auto; flex:0 0 auto; align-self:center; overflow:visible; }");
    const html = readFileSync(path.join(publicDir, "index.html"), "utf8");
    expect(html.indexOf('id="tabScrollRightArrow"')).toBeLessThan(html.indexOf('id="tabMenuBtn"'));
    expect(html.indexOf('id="tabScrollLeftArrow"')).toBeLessThan(html.indexOf('id="tabBar"'));
  });

  it("keeps the menu and the row's variables out of the phone block", () => {
    const phone = flat(split(home).inside);
    for (const part of [".tab-menu", "--refresh-gap", "--tab-hover-opacity", "#tabBar{ flex", ".tab-bar-wrap"]) {
      expect(phone, part).not.toContain(part);
    }
  });

  it("draws the all-tabs icon as three dots before three lines", () => {
    const html = readFileSync(path.join(publicDir, "index.html"), "utf8");
    // The list icon; the button's kebab icon, shown on phones instead, is its own svg.
    const button = html.slice(html.indexOf('id="tabMenuBtn"'), html.indexOf('id="tabMenu"'));
    const icon = button.slice(button.indexOf('<svg class="tab-menu-list"'), button.indexOf("</svg>", button.indexOf('<svg class="tab-menu-list"')));
    expect(icon.match(/<circle /g)).toHaveLength(3);
    expect(icon.match(/h18v2H9z/g)).toHaveLength(3);
    expect(icon.indexOf("<circle")).toBeLessThan(icon.indexOf("<path"));
  });
});

describe("the compact header", () => {
  const inside = flat(split(header).inside);

  it("sizes the login buttons, leaving the banner and the header's spacing to the phone layer", () => {
    expect(inside).toContain(".btn-header-ghost, .btn-header-primary{ height:24px; }");
    expect(inside).not.toMatch(/\.site-header\{|\.brand-logo/);
  });

  it("sizes the login buttons like a card's Vote button on a phone, 21 px and three quarters of its text", () => {
    expect(inside).toContain(
      ".header-actions :is(.btn-header-ghost, .btn-header-primary){ height:21px; font-size:calc(var(--md-sys-typescale-label-large-size) * 0.75); }"
    );
  });

  it("hides only the search box, which the Search icon stands for; the logo, Create Poll and the user name stay", () => {
    expect(inside).not.toContain(".brand-logo{ display:none; }");
    expect(inside).toContain(".btn-header-primary{ height:24px; } .header-search{ display:none; }");
    expect(inside).not.toMatch(/\.header-nav|#header-username/);
  });

  it("shows the menu's Create Poll item at every width, dimmed with a reason when it is disabled", () => {
    const outside = flat(split(header).outside);
    expect(inside).not.toContain(".avatar-menu-create-poll");
    expect(outside).toContain('.avatar-menu-create-poll[aria-disabled="true"]{');
    expect(outside).toContain(".avatar-menu-create-poll-reason{");
    expect(outside).toContain('.avatar-menu-create-poll[aria-disabled="true"] .avatar-menu-label{');
  });
});

// TWEAK72: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
describe("the title font in the menus (TWEAK72)", () => {
  it("sets the Tab Bar menu's group titles and the poll cards' menu items in the title font", () => {
    const sheet = (name: string) => readFileSync(path.resolve("src/public", name), "utf8");
    const title = sheet("single-column-m3.css").match(/.tab-menu-group-title{[^}]*}/)![0];
    expect(title).toContain("font-family:var(--crowdpoll-branding-title-font);");
    for (const name of ["admin-card-m3.css", "manage-card-m3.css"]) {
      expect(sheet(name), name).toContain(".actions-menu :is(a, button){ font-family:var(--crowdpoll-branding-title-font); }");
    }
  });
});

// TWEAK83: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
describe("black menu items (TWEAK83)", () => {
  const sheet = (name: string) => readFileSync(path.resolve("src/public", name), "utf8").replace(/\s+/g, " ");
  it("draws the hamburger menu's items and icons in the on-surface colour, Close in its own", () => {
    const header = sheet("header-tab-bar-m3.css");
    const items = /\.avatar-menu a, \.avatar-menu button\{([^}]*)\}/.exec(header)![1]!;
    expect(items).toContain("color:var(--md-sys-color-on-surface);");
    expect(header).toContain("color:var(--crowdpoll-color-on-light-control); cursor:pointer; }");
  });

  it("draws the kebab menu's group titles, Create Poll and current item black, the titles at the items' size", () => {
    const css = sheet("single-column-m3.css");
    const title = /\.tab-menu-group-title\{([^}]*)\}/.exec(css)![1]!;
    expect(title).toContain("color:var(--md-sys-color-on-surface);");
    expect(title).toContain("font-size:calc(var(--md-sys-typescale-title-small-size) * var(--tab-label-scale, 1.0));");
    expect(css).toContain(".tab-menu-item.is-active{ color:var(--md-sys-color-on-surface); }");
    expect(css).toMatch(/\.tab-menu-item\.is-active span::after\{[^}]*background:var\(--crowdpoll-color-control\);/);
    expect(css).toContain(".tab-menu-item.tab-menu-create-poll{ color:var(--md-sys-color-on-surface); text-decoration:none; }");
    expect(sheet("phone-m3.css")).toContain(".tab-menu-group-title{ font-size:var(--md-sys-typescale-title-small-size); }");
  });
});

// TWEAK84: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
describe("the card menu styled as the hamburger menu (TWEAK84)", () => {
  const sheet = (name: string) => readFileSync(path.resolve("src/public", name), "utf8").replace(/\s+/g, " ");
  for (const [card, phone] of [["admin-card-m3.css", "phone-admin-m3.css"], ["manage-card-m3.css", "phone-manage-m3.css"]]) {
    it(`${card} and ${phone}: a surface panel, black items at the hamburger's size, 24px icons`, () => {
      const css = sheet(card!);
      expect(css).toContain("background:var(--md-sys-color-surface); box-shadow:0 2px 6px rgba(0,0,0,.15); color:var(--md-sys-color-on-surface); }");
      expect(css).toContain("font-size:var(--crowdpoll-hamburger-item-size); line-height:var(--crowdpoll-hamburger-item-line-height);");
      expect(css).toContain(".actions-menu-icon{ width:24px; height:24px; flex:0 0 auto; }");
      expect(sheet(phone!)).toContain(".actions-menu{ min-width:280px; max-width:400px; }");
      expect(sheet(phone!)).toContain("min-height:44px; padding:10px 16px; font-size:var(--crowdpoll-hamburger-item-size);");
    });
  }
});

// TWEAK85: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
describe("one hover highlight for the three menus (TWEAK85)", () => {
  const css = readFileSync(path.resolve("src/public/header-tab-bar-m3.css"), "utf8").replace(/\s+/g, " ");
  const items = ".avatar-menu a, .avatar-menu button:not(.avatar-menu-close), .tab-menu-item, .actions-menu a, .actions-menu button";
  it("draws a rounded band inside the menu's edges, raised by a mouse on hover and by a finger while pressed", () => {
    expect(css).toContain(`:is(${items})::before{ content:''; position:absolute; inset:2px 8px; border-radius:var(--md-sys-shape-corner-small); background:currentColor; opacity:0;`);
    expect(css).toContain(`@media (hover:hover){ :is(${items}):hover:not(:disabled, [aria-disabled="true"])::before{ opacity:var(--md-sys-state-hover-state-layer-opacity); } }`);
    expect(css).toContain(`@media (hover:none){ :is(${items}):hover:not(:active)::before{ opacity:0; } }`);
    expect(css).toContain(`:is(${items}):active:not(:disabled, [aria-disabled="true"])::before{ opacity:var(--md-sys-state-pressed-state-layer-opacity); }`);
  });
});
