import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const read = (file: string) => readFileSync(path.resolve("src/public", file), "utf8");

describe("the header's tan accents and the Tab Bar's kebab", () => {
  it("draws the default avatar white on CrowdPoll green 100 %, as valid XML", () => {
    const svg = read("avatar-default.svg");
    expect(svg).toContain('<circle cx="32" cy="32" r="32" fill="#2C6A46"/>');
    expect(svg).toContain('<circle cx="32" cy="25" r="11" fill="#ffffff"/>');
    expect(svg).toMatch(/fill="#ffffff"\/>\s*<\/svg>/);
    // A "--" inside an XML comment makes the browser refuse the whole image.
    for (const comment of svg.match(/<!--([\s\S]*?)-->/g) ?? []) expect(comment.slice(4, -3)).not.toContain("--");
  });

  it("colours the avatar menu's chevron tan dark", () => {
    expect(read("header-tab-bar-m3.css")).toMatch(/\.header-user \.avatar-btn-chevron\{\s*color:var\(--crowdpoll-tan-dark\);/);
  });

  it("gives the All tabs button a list icon and a kebab icon, the same on the home page and the other pages", () => {
    const kebab = '<svg class="tab-menu-kebab" viewBox="0 0 24 24" aria-hidden="true" focusable="false">';
    const list = '<svg class="tab-menu-list" viewBox="0 0 30 24" aria-hidden="true" focusable="false">';
    for (const file of ["index.html", "pageTabBar.js"]) {
      const source = read(file);
      expect(source, file).toContain(list);
      expect(source, file).toContain(kebab);
    }
    expect(read("single-column-m3.css")).toContain(".tab-menu-btn .tab-menu-list{ display:none; }");
  });
});
