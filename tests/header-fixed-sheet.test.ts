import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { withoutTweakComments } from "./helpers/tweak-comments";

const sheet = withoutTweakComments(readFileSync(path.resolve("src/public/header-fixed-m3.css"), "utf8"));
const flat = (css: string) => css.replace(/\s+/g, " ");

describe("the header-fixed sheet", () => {
  it("pins the header and the Tab Bar to the top of the viewport, the header above the Tab Bar so its avatar menu is never covered", () => {
    expect(flat(sheet)).toContain("#site-header, .tab-bar-wrap{ position:fixed; left:0; right:0; z-index:40;");
    expect(flat(sheet)).toContain("#site-header{ top:0; z-index:41;");
    expect(flat(sheet)).toContain(".tab-bar-wrap{ top:var(--fixed-chrome-height-header,0px);");
  });

  // TWEAK152: See specs\20261129-003702-VOTING-FACE-INSTRUCTIONS for details
  it("lifts the Tab Bar above the maximized card's Share and Follow, the back arrow and the header while its menu or a dropdown is open", () => {
    expect(sheet).toContain(".tab-bar-wrap:has(> .tab-menu:not([hidden])){ z-index:42; }");
    const lifted = (css: string) => [...css.matchAll(/z-index:(\d+)/g)].map((m) => Number(m[1]));
    const others = [
      ...lifted(readFileSync(path.resolve("src/public/back-arrow-m3.css"), "utf8")),
      ...lifted(readFileSync(path.resolve("src/public/back-to-top-m3.css"), "utf8"))
    ];
    const actions = /\.maximized-actions\{[^}]*z-index:(\d+)/.exec(readFileSync(path.resolve("src/public/phone-card-m3.css"), "utf8"));
    expect(Number(actions![1])).toBeLessThan(42);
    for (const value of others) expect(value).toBeLessThan(42);
  });

  it("keeps the header's and the Tab Bar's confined column matching .container's own", () => {
    expect(sheet).toContain("max-width:var(--max-width);");
    expect(sheet).toContain("margin:0 auto;");
    expect(sheet).toContain("padding-inline:20px;");
  });

  it("gives the header and the Tab Bar each an opaque background of its own, --paper unless retuned", () => {
    expect(sheet).toContain("#site-header{ top:0; z-index:41; background:var(--header-paper);");
    expect(sheet).toContain(".tab-bar-wrap{ top:var(--fixed-chrome-height-header,0px); background:var(--tab-bar-background);");
  });

  it("paints that background out to both edges of a window wider than the column, without clipping what hangs below", () => {
    expect(sheet).toContain("border-image:linear-gradient(var(--header-paper) 0 0) fill 0 / 0 / 0 100vw;");
    expect(sheet).toContain("border-image:linear-gradient(var(--tab-bar-background) 0 0) fill 0 / 0 / 0 100vw;");
    expect(sheet).not.toContain("clip-path");
  });

  it("draws the Tab Bar's full-width line under the header on pages without a Tab Bar, so Home keeps one line", () => {
    expect(sheet).toContain("body:not(.has-tab-bar) #site-header::after{ content:''; position:absolute; left:50%; bottom:0; width:100vw; height:1px; background:var(--header-divider); transform:translateX(-50%); }");
    expect(readFileSync(path.resolve("src/public/index.html"), "utf8")).toContain('<body class="is-guest has-tab-bar">');
  });

  it("draws the header in two sections, each with a background of its own beneath its content: the first row raised by its bevel, the Tab Bar with its line on top", () => {
    expect(flat(sheet)).toContain("#site-header::before{ content:''; position:fixed; top:0; left:0; right:0; height:var(--fixed-chrome-height-header,0px); z-index:-1; pointer-events:none; background:var(--header-row-background); }");
    // The first row's bevel: a white highlight along its top, a dark line with a light line under it along its bottom.
    const tokens = readFileSync(path.resolve("src/public/m3-tokens.css"), "utf8");
    expect(flat(tokens)).toContain("--header-row-background: var(--header-bevel-highlight) top / 100% 6px no-repeat, var(--header-bevel-shadow) bottom / 100% 8px no-repeat, var(--crowdpoll-green-40-percent);");
    expect(tokens).toContain("--header-bevel-highlight:linear-gradient(rgb(255 255 255 / 0.17) 0 1px, rgb(255 255 255 / 0.54) 1px 2px, rgb(255 255 255 / 0.89) 2px 3px, rgb(255 255 255 / 0.73) 3px 4px, rgb(255 255 255 / 0.37) 4px 5px, rgb(255 255 255 / 0.06) 5px 6px);");
    expect(tokens).toContain("--header-bevel-shadow:linear-gradient(rgb(0 0 0 / 0.13) 0 1px, rgb(0 0 0 / 0.385) 1px 2px, rgb(0 0 0 / 0.66) 2px 3px, rgb(0 0 0 / 0.78) 3px 4px, rgb(0 0 0 / 0.51) 4px 5px, rgb(0 0 0 / 0.05) 5px 6px, rgb(255 255 255 / 0.29) 6px 7px, rgb(255 255 255 / 0.08) 7px 8px);");
    expect(tokens).toContain("--tab-bar-section-background:var(--crowdpoll-green-20-percent);");
    expect(sheet).toContain("body:not(.has-tab-bar) #site-header::after{ display:none; }");
  });

  it("keeps the header's glow layer out of the header's own width, so headerFit never hides the Search field for it", () => {
    const layer = /#site-header::before{([^}]*)}/.exec(sheet)![1]!;
    expect(layer).toContain("position:fixed;");
    expect(layer).not.toContain("100vw");
    expect(layer).not.toContain("position:absolute");
    expect(sheet).toContain(".tab-bar-wrap::after{ top:0; bottom:calc(-1 * var(--tab-bar-bevel-height)); height:auto; z-index:-1; pointer-events:none; background:var(--tab-bar-bevel) bottom / 100% var(--tab-bar-bevel-height) no-repeat, var(--tab-bar-section-background); }");
  });

  it("reserves space for the fixed chrome in .container's top padding, at both breakpoints", () => {
    expect(sheet).toContain(".container{ padding-top:calc(32px + var(--fixed-chrome-height,0px)); }");
    // Above phones, under a Tab Bar: 14px between the bar's bevel and the first cards.
    expect(flat(sheet)).toContain("@media not all and (max-width: 640px){ body.has-tab-bar .tab-bar-wrap{ margin-bottom:0; } " +
      "body.has-tab-bar .container{ padding-top:calc(14px + var(--tab-bar-bevel-height) + var(--fixed-chrome-height,0px)); } }");
    expect(flat(sheet)).toContain("@media (max-width: 640px){ .container{ padding-top:calc(18px + var(--fixed-chrome-height,0px)); } }");
  });

  it("pins a background behind the Hamburger and Refresh row from 900 px down, so cards scroll under it", () => {
    expect(flat(sheet)).toContain("@media (max-width: 900px){ .tab-bar-wrap::before{ content:''; position:absolute; left:0; right:0; top:calc(100% + var(--tab-bar-bevel-height)); height:calc(40px + var(--refresh-gap) - var(--tab-bar-bevel-height)); background:var(--tab-bar-section-background), var(--tab-bar-background); } }");
  });

  it("carries no token section, dark twin, literal font size or comment", () => {
    expect(sheet).not.toContain("prefers-color-scheme");
    expect(sheet).not.toContain("data-theme");
    expect(sheet).not.toContain("/*");
    expect(sheet).not.toMatch(/font-size:\s*[0-9.]+(px|rem|em)/);
    expect(sheet).not.toMatch(/--md-sys-[a-z-]+:\s*[^;{]+;(?![^{]*\})/);
  });
});

// TWEAK82: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
describe("the hamburger menu's items (TWEAK82)", () => {
  it("are the phone's 18px at every width, not scaled down by the Tab Bar's label scale", () => {
    const tokens = readFileSync(path.resolve("src/public/m3-tokens.css"), "utf8");
    expect(tokens).toContain("--crowdpoll-hamburger-item-size:18px;");
    expect(tokens).toContain("--crowdpoll-hamburger-item-line-height:25px;");
    const header = flat(readFileSync(path.resolve("src/public/header-tab-bar-m3.css"), "utf8"));
    const items = /\.avatar-menu a, \.avatar-menu button\{([^}]*)\}/.exec(header)![1]!;
    expect(items).toContain("font-size:var(--crowdpoll-hamburger-item-size);");
    expect(items).toContain("line-height:var(--crowdpoll-hamburger-item-line-height);");
    expect(items).not.toContain("--tab-label-scale");
    expect(/(?:^|\} )\.avatar-menu\{([^}]*)\}/.exec(header)![1]!).toContain("min-width:280px; max-width:280px;");
  });
});
