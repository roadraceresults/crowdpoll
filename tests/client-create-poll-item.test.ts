import { afterEach, describe, expect, it } from "vitest";
import { openStubbedHome, type StubbedHome, type StubbedUser } from "./helpers/single-column-page.js";

const ADMINISTRATOR: StubbedUser = { userName: "Admin", isAdmin: true, permissions: ["View Polls", "Vote on Polls", "Create Poll"] };
const CREATOR: StubbedUser = { userName: "Creator", permissions: ["View Polls", "Create Poll"] };
const PLAIN_MEMBER: StubbedUser = { userName: "Member", permissions: ["Vote on Polls"] };
const CREATE_ONLY: StubbedUser = { userName: "Half", permissions: ["Create Poll"] };

let page: StubbedHome | null = null;

afterEach(() => {
  page?.close();
  page = null;
});

async function menuFor(user: StubbedUser | null): Promise<{ home: StubbedHome; menu: HTMLElement | null }> {
  page = await openStubbedHome({ scripts: ["app.js"], user });
  return { home: page, menu: page.document.querySelector(".avatar-menu") };
}

const labels = (menu: HTMLElement) => Array.from(menu.querySelectorAll("a")).map((link) => link.querySelector(".avatar-menu-label")!.firstChild!.textContent);
// TWEAK01: See specs\20261217-050210-CREATEPOLL-TWEAKS for details. The hamburger menu has no Create Poll item, for anyone.
describe("the avatar menu without Create Poll", () => {
  it("holds no Create Poll item or reason for an administrator, a creator, a member, a Create-only user or a guest", async () => {
    for (const user of [ADMINISTRATOR, CREATOR, PLAIN_MEMBER, CREATE_ONLY, null]) {
      const { menu } = await menuFor(user);
      expect(menu!.querySelector(".avatar-menu-create-poll, .avatar-menu-create-poll-reason, a[href*='create=1']")).toBeNull();
      expect(menu!.querySelector("svg.header-nav-wordmark")).toBeNull();
      expect(labels(menu!)).not.toContain("Create Your Own Polls");
      page!.close();
      page = null;
    }
  });

  it("goes from Search to Poll Administration for an administrator, and from Search to Edit Profile for a member", async () => {
    const admin = await menuFor(ADMINISTRATOR);
    expect(labels(admin.menu!)).toEqual(["Home", "Search", "Poll Administration", "Edit Profile", "Site Settings", "FAQ", "Contact Us", "Log out"]);
    admin.home.close();
    const member = await menuFor(PLAIN_MEMBER);
    expect(labels(member.menu!)).toEqual(["Home", "Search", "Edit Profile", "Site Settings", "FAQ", "Contact Us", "Log out"]);
    member.home.close();
    const guest = await menuFor(null);
    expect(labels(guest.menu!)).toEqual(["Home", "Search", "FAQ", "Contact Us", "Log in"]);
  });
});

describe("the header", () => {
  it("holds no Create Poll link, for a guest, a member, a creator and an administrator", async () => {
    for (const user of [null, PLAIN_MEMBER, CREATOR, ADMINISTRATOR]) {
      page = await openStubbedHome({ scripts: ["app.js"], user });
      expect(page.document.querySelector(".header-nav, .header-nav-link")).toBeNull();
      expect(page.document.querySelector("#site-header > a[href*='create=1'], #site-header > nav")).toBeNull();
      page.close();
      page = null;
    }
  });
});

describe("the avatar menu's icons", () => {
  it("gives every item an icon before its label", async () => {
    const { menu } = await menuFor(ADMINISTRATOR);
    const links = Array.from(menu!.querySelectorAll("a"));
    // TWEAK01: See specs\20261217-050210-CREATEPOLL-TWEAKS for details. One fewer: Create Poll is gone.
    expect(links).toHaveLength(8);
    for (const link of links) {
      expect(link.firstElementChild!.matches("svg.avatar-menu-icon[aria-hidden='true']")).toBe(true);
      expect(link.lastElementChild!.matches("span.avatar-menu-label")).toBe(true);
    }
    expect(links[3]!.querySelector('.avatar-menu-icon circle[fill="currentColor"]')).not.toBeNull();
    expect(links[3]!.querySelectorAll('.avatar-menu-icon [fill="var(--paper)"]')).toHaveLength(2);
    expect(menu!.querySelector('.avatar-menu-icon [fill="#8093a7"], .avatar-menu-icon [fill="#e8edf2"]')).toBeNull();
  });
});

describe("the header menu's groups and new items", () => {
  const rows = (menu: HTMLElement) =>
    Array.from(menu.children).map((el) =>
      el.classList.contains("avatar-menu-divider")
        ? "----"
        : el.classList.contains("avatar-menu-actions")
          ? "[X]"
          : el.querySelector(".avatar-menu-label")!.firstChild!.textContent
    );

  it("puts lines between the groups for an administrator", async () => {
    const { menu } = await menuFor(ADMINISTRATOR);
    // TWEAK01: See specs\20261217-050210-CREATEPOLL-TWEAKS for details. Create Poll is gone; Poll Administration keeps its own group.
    expect(rows(menu!)).toEqual(["[X]", "----", "Home", "Search", "----", "Poll Administration", "----", "Edit Profile", "Site Settings", "----", "FAQ", "Contact Us", "----", "Log out"]);
    for (const line of Array.from(menu!.querySelectorAll(".avatar-menu-divider"))) expect(line.getAttribute("role")).toBe("separator");
  });

  // TWEAK01: See specs\20261217-050210-CREATEPOLL-TWEAKS for details. No Create Poll, and no empty group where it was.
  it("gives a guest Home, Search, FAQ, Contact Us and Login, in groups", async () => {
    const { menu } = await menuFor(null);
    expect(rows(menu!)).toEqual(["[X]", "----", "Home", "Search", "----", "FAQ", "Contact Us", "----", "Log in"]);
  });

  it("gives a member who may not create polls no empty group where Create Poll was", async () => {
    const { menu } = await menuFor(PLAIN_MEMBER);
    expect(rows(menu!)).toEqual(["[X]", "----", "Home", "Search", "----", "Edit Profile", "Site Settings", "----", "FAQ", "Contact Us", "----", "Log out"]);
  });

  it("starts with a row of icons holding Close at its right, which closes the menu and returns to its button", async () => {
    const { home, menu } = await menuFor(ADMINISTRATOR);
    const row = menu!.firstElementChild as HTMLElement;
    expect(row.classList.contains("avatar-menu-actions")).toBe(true);
    expect(row.nextElementSibling!.classList.contains("avatar-menu-divider")).toBe(true);
    const close = row.querySelector<HTMLButtonElement>("button.avatar-menu-close")!;
    expect(close.getAttribute("role")).toBe("menuitem");
    expect(close.getAttribute("aria-label")).toBe("Close menu");
    expect(close.querySelector("svg[aria-hidden='true']")).not.toBeNull();
    const button = home.document.querySelector<HTMLButtonElement>(".avatar-btn")!;
    button.click();
    expect(menu!.hidden).toBe(false);
    close.click();
    expect(menu!.hidden).toBe(true);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(home.document.activeElement).toBe(button);
  });

  it("links Search, FAQ, Contact Us and Login to their pages, each with an icon", async () => {
    const { menu } = await menuFor(null);
    const href = (label: string) =>
      Array.from(menu!.querySelectorAll("a")).find((a) => a.querySelector(".avatar-menu-label")!.textContent === label)!;
    expect(href("Search").getAttribute("href")).toBe("/?tab=search");
    expect(href("FAQ").getAttribute("href")).toBe("/faq");
    expect(href("Contact Us").getAttribute("href")).toBe("/contact");
    expect(href("Log in").getAttribute("href")).toBe("/login");
    for (const label of ["Search", "FAQ", "Contact Us", "Log in"]) {
      expect(href(label).firstElementChild!.matches("svg.avatar-menu-icon[aria-hidden='true']"), label).toBe(true);
    }
  });

  it("opens a guest's menu from a three-line menu button after Log In", async () => {
    const { home, menu } = await menuFor(null);
    const actions = home.document.getElementById("header-actions")!;
    const button = actions.querySelector(".header-user--guest .avatar-btn") as HTMLButtonElement;
    expect(button.getAttribute("aria-label")).toBe("Menu");
    expect(button.getAttribute("aria-haspopup")).toBe("menu");
    expect(button.querySelector("img.avatar")).toBeNull();
    expect(button.querySelector(".avatar-btn-menu-icon")).not.toBeNull();
    expect(actions.querySelector(".btn-header-ghost")!.compareDocumentPosition(button) & 4).toBeTruthy();
    expect(menu!.hidden).toBe(true);
    button.click();
    expect(menu!.hidden).toBe(false);
    expect(button.getAttribute("aria-expanded")).toBe("true");
  });

  it("selects the Search tab in place on the home page", async () => {
    const selected: string[] = [];
    page = await openStubbedHome({
      scripts: ["app.js"],
      user: null,
      beforeScripts: (window) => {
        (window as unknown as { Tabs: { select(name: string): void } }).Tabs = { select: (name) => void selected.push(name) };
      }
    });
    const search = Array.from(page.document.querySelectorAll(".avatar-menu a")).find((a) => a.textContent === "Search")!;
    const click = new page.window.MouseEvent("click", { bubbles: true, cancelable: true });
    search.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(selected).toEqual(["search"]);
  });
});

describe("the header menu closing", () => {
  it("closes on a tap on a control that stops its click", async () => {
    const { home, menu } = await menuFor(ADMINISTRATOR);
    const stopper = home.document.createElement("button");
    stopper.addEventListener("click", (event) => event.stopPropagation());
    home.document.body.appendChild(stopper);
    (home.document.querySelector(".header-user .avatar-btn") as HTMLButtonElement).click();
    expect(menu!.hidden).toBe(false);
    stopper.click();
    expect(menu!.hidden).toBe(true);
  });

  it("lets its button's click reach the document, and stays open from it", async () => {
    const { home, menu } = await menuFor(null);
    let reached = false;
    home.document.addEventListener("click", () => void (reached = true));
    (home.document.querySelector(".header-user .avatar-btn") as HTMLButtonElement).click();
    expect(reached).toBe(true);
    expect(menu!.hidden).toBe(false);
  });
});

describe("the menu item for managing polls (TWEAK244)", () => {
  it("reads Poll Administration for an administrator and Manage Your Polls for a regular creator", async () => {
    const admin = await menuFor(ADMINISTRATOR);
    expect(labels(admin.menu!)).toContain("Poll Administration");
    expect(labels(admin.menu!)).not.toContain("Manage Your Polls");
    admin.home.close();
    const creator = await menuFor(CREATOR);
    expect(labels(creator.menu!)).toContain("Manage Your Polls");
    expect(labels(creator.menu!)).not.toContain("Poll Administration");
  });
});

describe("the tab bar's Create Poll link", () => {
  it("stands beside the tabs, between the right scroll arrow and the All tabs button, with the plus icon and the CreatePoll mark, for a creator and an administrator", async () => {
    for (const user of [CREATOR, ADMINISTRATOR]) {
      page = await openStubbedHome({ scripts: ["app.js"], user });
      const links = page.document.querySelectorAll(".tab-bar-wrap > .tab-create-poll");
      expect(links.length).toBe(1);
      const link = links[0] as HTMLAnchorElement;
      expect(page.document.querySelector("#tabBar .tab-create-poll")).toBeNull();
      expect(link.previousElementSibling!.id).toBe("tabScrollRightArrow");
      expect(link.nextElementSibling!.id).toBe("tabMenuBtn");
      expect(link.getAttribute("href")).toBe(user === ADMINISTRATOR ? "/admin?create=1" : "/manage?create=1");
      expect(link.firstElementChild!.matches("svg.tab-icon[aria-hidden='true']")).toBe(true);
      expect(link.firstElementChild!.querySelector("circle")).not.toBeNull();
      expect(link.firstElementChild!.querySelector("path")!.getAttribute("d")).toBe("M32 18v28M18 32h28");
      const mark = link.querySelector("svg.header-nav-wordmark[aria-label='Create Poll']")!;
      expect(mark.getAttribute("role")).toBe("img");
      expect(mark.querySelectorAll('path[fill="#006120"]').length).toBe(1);
      expect(mark.querySelectorAll('path[fill="#EC0606"]').length).toBe(1);
      expect(mark.querySelectorAll('path[fill="#000000"]').length).toBe(1);
      expect(mark.getAttribute("preserveAspectRatio")).toBe("none");
      expect(link.lastElementChild).toBe(mark);
      expect(link.classList.contains("tab")).toBe(false);
      page.close();
      page = null;
    }
  });
});

describe("the CreatePoll mark in the menus", () => {
  it("puts Create Poll in the kebab menu after Home, as a link with its icon and the mark", async () => {
    page = await openStubbedHome({ scripts: ["app.js", "tabBarScroll.js"], user: CREATOR });
    (page.document.getElementById("tab-home") as HTMLElement).hidden = false;
    (page.document.getElementById("tabMenuBtn") as HTMLElement).click();
    const created = page.document.querySelector("#tabMenu a.tab-menu-item.tab-menu-create-poll") as HTMLAnchorElement;
    expect(created).not.toBeNull();
    expect(created.getAttribute("role")).toBe("menuitem");
    expect(created.getAttribute("href")).toBe("/manage?create=1");
    expect((created.previousElementSibling as HTMLElement).dataset.tab).toBe("home");
    expect(created.firstElementChild!.matches("svg.tab-icon")).toBe(true);
    expect(created.querySelector("svg.header-nav-wordmark")).not.toBeNull();
  });

  it("gives an administrator's kebab item the administrator's address", async () => {
    page = await openStubbedHome({ scripts: ["app.js", "tabBarScroll.js"], user: ADMINISTRATOR });
    (page.document.getElementById("tab-home") as HTMLElement).hidden = false;
    (page.document.getElementById("tabMenuBtn") as HTMLElement).click();
    expect(page.document.querySelector("#tabMenu a.tab-menu-create-poll")!.getAttribute("href")).toBe("/admin?create=1");
  });

  it("leaves Create Poll out of the kebab menu for a user who may not create polls", async () => {
    page = await openStubbedHome({ scripts: ["app.js", "tabBarScroll.js"], user: PLAIN_MEMBER });
    (page.document.getElementById("tabMenuBtn") as HTMLElement).click();
    expect(page.document.querySelector("#tabMenu .tab-menu-create-poll")).toBeNull();
  });
});

describe("the CreatePoll mark's tooltip", () => {
  // TWEAK01: See specs\20261217-050210-CREATEPOLL-TWEAKS for details. The main menu no longer has the mark.
  it("reads Create Your Own Polls in the Tab Bar and the All tabs menu's source, and keeps the name Create Poll", async () => {
    page = await openStubbedHome({ scripts: ["app.js"], user: CREATOR });
    const marks = Array.from(page.document.querySelectorAll("svg.header-nav-wordmark"));
    expect(marks.length).toBeGreaterThanOrEqual(1);
    for (const mark of marks) {
      expect(mark.querySelector("title")!.textContent).toBe("Create Your Own Polls");
      expect(mark.getAttribute("aria-label")).toBe("Create Poll");
    }
    const glyphs = (page.window as unknown as { SiteGlyphs: { createPollMark: string } }).SiteGlyphs;
    expect(glyphs.createPollMark).toContain("<title>Create Your Own Polls</title>");
    expect(glyphs.createPollMark).not.toContain("<title>Create Poll</title>");
  });
});
