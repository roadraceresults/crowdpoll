import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { openStubbedHome, pointerEvent, type StubbedHome, type StubbedHomeOptions } from "./helpers/single-column-page.js";

const LAYOUT = { tabWidth: 100, barWidth: 300 };
// Seven tabs show: the page starts with Live Results hidden (ENV_LIVE_RESULTS off), and this page runs no tabs.js.
const SHOWN_TABS = 7;
const LAST_POSITION = SHOWN_TABS * LAYOUT.tabWidth - LAYOUT.barWidth;

let page: StubbedHome | null = null;

afterEach(() => {
  page?.close();
  page = null;
});

async function open(options: Partial<StubbedHomeOptions> = {}): Promise<StubbedHome> {
  page = await openStubbedHome({ scripts: ["tabBarScroll.js"], tabBarLayout: LAYOUT, ...options });
  return page;
}

const byId = (home: StubbedHome, id: string) => home.document.getElementById(id) as HTMLElement;

describe("the tab bar's arrows", () => {
  it("has both scroll arrows in the page, hidden, and the script still runs without the arrow script", async () => {
    const html = readFileSync(path.resolve("src/public/index.html"), "utf8");
    for (const part of ["tabScrollBefore", "tabScrollAfter"]) expect(html, part).not.toContain(part);
    for (const id of ["tabScrollLeftArrow", "tabScrollRightArrow"]) {
      expect(html, id).toMatch(new RegExp(`id="${id}"[^>]*\\shidden>`));
    }
    const home = await open();
    byId(home, "tabMenuBtn").click();
    expect(byId(home, "tabMenu").hidden).toBe(false);
  });

  it("gives the menu button and the menu accessible names", async () => {
    const home = await open();
    for (const id of ["tabMenuBtn", "tabMenu"]) {
      expect(byId(home, id).getAttribute("aria-label"), id).toBeTruthy();
    }
  });
});

describe("dragging the tab bar with a mouse", () => {
  function listenToTabClicks(home: StubbedHome): { count: number } {
    const clicks = { count: 0 };
    byId(home, "tab-trending").addEventListener("click", () => {
      clicks.count += 1;
    });
    return clicks;
  }

  it("lets a movement under the threshold through as a click on the tab", async () => {
    const home = await open();
    const clicks = listenToTabClicks(home);
    const tab = byId(home, "tab-trending");
    tab.dispatchEvent(pointerEvent(home.window, "pointerdown", { clientX: 200 }));
    home.window.dispatchEvent(pointerEvent(home.window, "pointermove", { clientX: 197 }));
    home.window.dispatchEvent(pointerEvent(home.window, "pointerup", { clientX: 197 }));
    tab.dispatchEvent(new home.window.MouseEvent("click", { bubbles: true, cancelable: true }));
    expect(clicks.count).toBe(1);
    expect(home.tabBarScroll()).toBe(0);
  });

  it("moves the bar with the pointer and does not select the tab it ends on", async () => {
    const home = await open();
    const clicks = listenToTabClicks(home);
    const tab = byId(home, "tab-trending");
    tab.dispatchEvent(pointerEvent(home.window, "pointerdown", { clientX: 200 }));
    home.window.dispatchEvent(pointerEvent(home.window, "pointermove", { clientX: 150 }));
    home.window.dispatchEvent(pointerEvent(home.window, "pointermove", { clientX: 120 }));
    expect(home.tabBarScroll()).toBe(80);
    home.window.dispatchEvent(pointerEvent(home.window, "pointerup", { clientX: 120 }));
    tab.dispatchEvent(new home.window.MouseEvent("click", { bubbles: true, cancelable: true }));
    expect(clicks.count).toBe(0);
  });

  it("moves the bar for a pen too", async () => {
    const home = await open();
    const clicks = listenToTabClicks(home);
    const tab = byId(home, "tab-trending");
    tab.dispatchEvent(pointerEvent(home.window, "pointerdown", { clientX: 200, pointerType: "pen" }));
    home.window.dispatchEvent(pointerEvent(home.window, "pointermove", { clientX: 150, pointerType: "pen" }));
    home.window.dispatchEvent(pointerEvent(home.window, "pointermove", { clientX: 120, pointerType: "pen" }));
    expect(home.tabBarScroll()).toBe(80);
    home.window.dispatchEvent(pointerEvent(home.window, "pointerup", { clientX: 120, pointerType: "pen" }));
    tab.dispatchEvent(new home.window.MouseEvent("click", { bubbles: true, cancelable: true }));
    expect(clicks.count).toBe(0);
  });

  it("ignores touch pointers, which scroll the bar themselves", async () => {
    const home = await open();
    const tab = byId(home, "tab-trending");
    tab.dispatchEvent(pointerEvent(home.window, "pointerdown", { clientX: 200, pointerType: "touch" }));
    home.window.dispatchEvent(pointerEvent(home.window, "pointermove", { clientX: 100, pointerType: "touch" }));
    expect(home.tabBarScroll()).toBe(0);
  });
});

describe("the mouse wheel", () => {
  function wheel(home: StubbedHome, deltaY: number, deltaX = 0): boolean {
    const event = new home.window.WheelEvent("wheel", { deltaY, deltaX, bubbles: true, cancelable: true });
    byId(home, "tabBar").dispatchEvent(event);
    return event.defaultPrevented;
  }

  const atRest = (home: StubbedHome) => byId(home, "tabBar").dispatchEvent(new home.window.Event("scrollend"));

  it("scrolls the row sideways from the start, and lets the page scroll when the row cannot move back", async () => {
    const home = await open();
    expect(wheel(home, 40)).toBe(true);
    expect(home.tabBarScroll()).toBe(40);
    expect(wheel(home, -40)).toBe(true);
    expect(home.tabBarScroll()).toBe(0);
    expect(wheel(home, -40)).toBe(false);
    expect(home.tabBarScroll()).toBe(0);
  });

  it("adds each tick to the last tick's target while the row is still gliding, and starts afresh once it has come to rest", async () => {
    const home = await open();
    wheel(home, 40);
    home.setTabBarScroll(10);
    expect(wheel(home, 40)).toBe(true);
    expect(home.tabBarScroll()).toBe(80);
    atRest(home);
    home.setTabBarScroll(80);
    expect(wheel(home, 40)).toBe(true);
    expect(home.tabBarScroll()).toBe(120);
  });

  it("lets the page scroll at the end of the row, and still moves the row back", async () => {
    const home = await open();
    home.setTabBarScroll(LAST_POSITION);
    expect(wheel(home, 40)).toBe(false);
    expect(home.tabBarScroll()).toBe(LAST_POSITION);
    expect(wheel(home, -40)).toBe(true);
    expect(home.tabBarScroll()).toBe(LAST_POSITION - 40);
  });

  it("leaves a horizontal wheel or trackpad swipe to the browser", async () => {
    const home = await open();
    expect(wheel(home, 0, 40)).toBe(false);
    expect(home.tabBarScroll()).toBe(0);
  });

  it("does nothing above 900 px, where the desktop bar is unchanged", async () => {
    const home = await open();
    home.setPhone(false);
    expect(wheel(home, 40)).toBe(false);
    expect(home.tabBarScroll()).toBe(0);
  });
});

describe("the all-tabs menu", () => {
  it("lists every tab with the current one marked", async () => {
    const home = await open();
    byId(home, "tabMenuBtn").click();
    const items = Array.from(home.document.querySelectorAll<HTMLElement>("#tabMenu .tab-menu-item"));
    expect(items).toHaveLength(SHOWN_TABS);
    expect(items.map((item) => item.dataset.tab)).not.toContain("live");
    expect(items.filter((item) => item.classList.contains("is-active")).map((item) => item.dataset.tab)).toEqual(["trending"]);
    expect(byId(home, "tabMenuBtn").getAttribute("aria-expanded")).toBe("true");
    expect(byId(home, "tabMenu").hidden).toBe(false);
  });

  // TWEAK69: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. A guest's Your Polls items are not greyed in the menus.
  it("copies a guest's greyed tabs ungreyed and hands a choice to the real tab, which alone scrolls into view", async () => {
    const home = await open();
    byId(home, "tab-your-polls").setAttribute("aria-disabled", "true");
    const chosen: string[] = [];
    const scrolled: string[] = [];
    for (const tab of Array.from(home.document.querySelectorAll<HTMLElement>("#tabBar .tab"))) {
      tab.addEventListener("click", () => chosen.push(tab.dataset.tab as string));
      tab.scrollIntoView = () => scrolled.push(tab.dataset.tab as string);
    }
    byId(home, "tabMenuBtn").click();
    const greyed = home.document.querySelector('#tabMenu .tab-menu-item[data-tab="your-polls"]') as HTMLElement;
    expect(greyed.hasAttribute("aria-disabled")).toBe(false);
    greyed.click();
    expect(chosen).toEqual(["your-polls"]);
    expect(byId(home, "tabMenu").hidden).toBe(true);

    byId(home, "tabMenuBtn").click();
    (home.document.querySelector('#tabMenu .tab-menu-item[data-tab="newest"]') as HTMLElement).click();
    expect(chosen).toEqual(["your-polls", "newest"]);
    expect(scrolled).toEqual([]);
  });

  it("moves with the arrow keys and closes on Escape, returning focus to the button", async () => {
    const home = await open();
    byId(home, "tabMenuBtn").click();
    const items = Array.from(home.document.querySelectorAll<HTMLElement>("#tabMenu .tab-menu-item"));
    // Trending, after the four tabs under Your Polls (TWEAK151).
    expect(home.document.activeElement).toBe(items[4]);
    items[4].dispatchEvent(new home.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
    expect(home.document.activeElement).toBe(items[5]);
    // Home goes to the Refresh icon above the tabs, the menu's first item.
    const refresh = home.document.querySelector<HTMLElement>("#tabMenu .tab-menu-action")!;
    items[5].dispatchEvent(new home.window.KeyboardEvent("keydown", { key: "Home", bubbles: true, cancelable: true }));
    expect(home.document.activeElement).toBe(refresh);
    // TWEAK161: then Close, at the row's right.
    const close = home.document.querySelector<HTMLElement>('#tabMenu .tab-menu-action[data-action="close"]')!;
    refresh.dispatchEvent(new home.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
    expect(home.document.activeElement).toBe(close);
    close.dispatchEvent(new home.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
    expect(home.document.activeElement).toBe(items[0]);
    refresh.dispatchEvent(new home.window.KeyboardEvent("keydown", { key: "Home", bubbles: true, cancelable: true }));
    refresh.dispatchEvent(new home.window.KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true }));
    expect(home.document.activeElement).toBe(items[SHOWN_TABS - 1]);

    home.document.dispatchEvent(new home.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(byId(home, "tabMenu").hidden).toBe(true);
    expect(home.document.activeElement).toBe(byId(home, "tabMenuBtn"));
  });

  it("starts with a row holding a Refresh icon, then the Tab Bar's sections, each group under its title (TWEAK151)", async () => {
    const home = await open();
    byId(home, "tabMenuBtn").click();
    const menu = byId(home, "tabMenu");
    const kinds = Array.from(menu.children).map((child) =>
      child.classList.contains("tab-menu-divider")
        ? "|"
        : child.classList.contains("tab-menu-actions")
          ? "actions"
          : child.classList.contains("tab-menu-group-title")
            ? `title:${child.textContent}`
            : (child as HTMLElement).dataset.tab
    );
    // Home is hidden on this page and Live Results is off.
    expect(kinds).toEqual([
      "actions", "|",
      "title:Your Polls", "your-votes", "your-polls", "shared-with-you", "watching", "|",
      "title:Popular", "trending", "newest", "|",
      "search"
    ]);
    for (const title of Array.from(menu.querySelectorAll(".tab-menu-group-title"))) {
      expect(title.querySelector("svg, .tab-icon")).toBeNull();
      expect(title.getAttribute("role")).toBe("presentation");
    }
    const nested = Array.from(menu.querySelectorAll<HTMLElement>(".tab-menu-item--nested")).map((item) => item.dataset.tab);
    expect(nested).toEqual(["your-votes", "your-polls", "shared-with-you", "watching", "trending", "newest"]);
    expect(menu.querySelector('.tab-menu-item[data-tab="search"]')!.classList.contains("tab-menu-item--nested")).toBe(false);
    for (const line of Array.from(menu.querySelectorAll(".tab-menu-divider"))) expect(line.getAttribute("role")).toBe("separator");
    const refresh = menu.querySelector<HTMLElement>(".tab-menu-actions .tab-menu-action")!;
    expect(refresh.getAttribute("role")).toBe("menuitem");
    expect(refresh.getAttribute("aria-label")).toBe("Refresh");
    expect(refresh.querySelector("svg")).not.toBeNull();
    // TWEAK161: See specs\20261129-003702-VOTING-FACE-INSTRUCTIONS for details
    const buttons = Array.from(menu.querySelectorAll<HTMLElement>(".tab-menu-actions .tab-menu-action")).map((b) => b.dataset.action);
    expect(buttons).toEqual(["refresh", "close"]);
    const close = menu.querySelector<HTMLElement>('.tab-menu-action[data-action="close"]')!;
    expect(close.getAttribute("role")).toBe("menuitem");
    expect(close.getAttribute("aria-label")).toBe("Close menu");
    expect(close.querySelector("svg")).not.toBeNull();
  });

  it("closes from its Close icon and returns to the button that opened it (TWEAK161)", async () => {
    const home = await open();
    let pressed = 0;
    byId(home, "refreshBtn").addEventListener("click", () => pressed++);
    byId(home, "tabMenuBtn").click();
    home.document.querySelector<HTMLElement>('#tabMenu .tab-menu-action[data-action="close"]')!.click();
    expect(byId(home, "tabMenu").hidden).toBe(true);
    expect(byId(home, "tabMenuBtn").getAttribute("aria-expanded")).toBe("false");
    expect(home.document.activeElement).toBe(byId(home, "tabMenuBtn"));
    expect(pressed).toBe(0);
  });

  it("presses the Tab Bar's Refresh from its icon, and shows it unavailable while that one is", async () => {
    const home = await open();
    const bar = byId(home, "refreshBtn");
    let pressed = 0;
    bar.addEventListener("click", () => pressed++);
    bar.removeAttribute("aria-disabled");
    byId(home, "tabMenuBtn").click();
    home.document.querySelector<HTMLElement>("#tabMenu .tab-menu-action")!.click();
    expect(pressed).toBe(1);
    expect(byId(home, "tabMenu").hidden).toBe(true);

    bar.setAttribute("aria-disabled", "true");
    byId(home, "tabMenuBtn").click();
    const refresh = home.document.querySelector<HTMLElement>("#tabMenu .tab-menu-action")!;
    expect(refresh.getAttribute("aria-disabled")).toBe("true");
    refresh.click();
    expect(pressed).toBe(1);
    expect(byId(home, "tabMenu").hidden).toBe(false);
  });

  it("closes on a tap outside", async () => {
    const home = await open();
    byId(home, "tabMenuBtn").click();
    home.document.body.click();
    expect(byId(home, "tabMenu").hidden).toBe(true);
    expect(byId(home, "tabMenuBtn").getAttribute("aria-expanded")).toBe("false");
  });
  it("closes on a tap on a control that stops its click, such as the header's menu button", async () => {
    const home = await open();
    const stopper = home.document.createElement("button");
    stopper.addEventListener("click", (event) => event.stopPropagation());
    home.document.body.appendChild(stopper);
    byId(home, "tabMenuBtn").click();
    stopper.click();
    expect(byId(home, "tabMenu").hidden).toBe(true);
  });

  it("and the header's menu close each other", async () => {
    const home = await open({ scripts: ["app.js", "tabBarScroll.js"] });
    const headerButton = home.document.querySelector(".header-user .avatar-btn") as HTMLButtonElement;
    const headerMenu = home.document.querySelector(".avatar-menu") as HTMLElement;
    byId(home, "tabMenuBtn").click();
    headerButton.click();
    expect(byId(home, "tabMenu").hidden).toBe(true);
    expect(headerMenu.hidden).toBe(false);
    byId(home, "tabMenuBtn").click();
    expect(headerMenu.hidden).toBe(true);
    expect(byId(home, "tabMenu").hidden).toBe(false);
  });
});

describe("the More item", () => {
  it("ends the row after Search, and is neither a tab nor a menu item", async () => {
    const home = await open();
    const more = byId(home, "tabMoreBtn");
    expect(byId(home, "tabBar").lastElementChild).toBe(more);
    expect(more.previousElementSibling).toBe(byId(home, "tab-search"));
    expect(more.classList.contains("tab")).toBe(false);
    expect(more.getAttribute("role")).toBeNull();
    expect(more.getAttribute("aria-label")).toBe("More");
    expect(more.textContent?.trim()).toBe("More");
    more.click();
    const items = Array.from(home.document.querySelectorAll<HTMLElement>("#tabMenu .tab-menu-item"));
    expect(items).toHaveLength(SHOWN_TABS);
    expect(items.map((item) => item.dataset.tab)).not.toContain(undefined);
  });

  it("opens and closes the all-tabs menu, which the All tabs button still opens", async () => {
    const home = await open();
    const more = byId(home, "tabMoreBtn");
    more.click();
    expect(byId(home, "tabMenu").hidden).toBe(false);
    expect(more.getAttribute("aria-expanded")).toBe("true");
    expect(byId(home, "tabMenuBtn").getAttribute("aria-expanded")).toBe("false");
    more.click();
    expect(byId(home, "tabMenu").hidden).toBe(true);
    expect(more.getAttribute("aria-expanded")).toBe("false");

    byId(home, "tabMenuBtn").click();
    expect(byId(home, "tabMenu").hidden).toBe(false);
    expect(byId(home, "tabMenuBtn").getAttribute("aria-expanded")).toBe("true");
    expect(more.getAttribute("aria-expanded")).toBe("false");
  });

  it("returns focus to More on Escape and after a choice", async () => {
    const home = await open();
    const more = byId(home, "tabMoreBtn");
    more.click();
    home.document.dispatchEvent(new home.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(byId(home, "tabMenu").hidden).toBe(true);
    expect(home.document.activeElement).toBe(more);

    more.click();
    (home.document.querySelector('#tabMenu .tab-menu-item[data-tab="newest"]') as HTMLElement).click();
    expect(byId(home, "tabMenu").hidden).toBe(true);
    expect(home.document.activeElement).toBe(more);
  });
});

// TWEAK151: See specs\20261129-003702-VOTING-FACE-INSTRUCTIONS for details
describe("the Tab Bar's dropdowns", () => {
  const group = (home: StubbedHome, name: string) => home.document.querySelector(`#tabBar .tab-group[data-group="${name}"]`) as HTMLElement;
  const groupButton = (home: StubbedHome, name: string) => byId(home, `tabGroup-${name}`);
  const dropdown = (home: StubbedHome) => byId(home, "tabGroupMenu");
  const dropdownTabs = (home: StubbedHome) => Array.from(dropdown(home).querySelectorAll<HTMLElement>(".tab-menu-item")).map((item) => item.dataset.tab);
  const key = (home: StubbedHome, target: EventTarget, name: string) =>
    target.dispatchEvent(new home.window.KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));

  it("puts Home, Your Polls, Popular and Search in the bar, each group holding its tabs", async () => {
    const home = await open();
    const bar = byId(home, "tabBar");
    const row = Array.from(bar.children).map((child) => (child as HTMLElement).dataset.tab ?? (child as HTMLElement).dataset.group ?? child.id);
    expect(row).toEqual(["home", "yours", "popular", "search", "tabMoreBtn"]);
    expect(Array.from(group(home, "yours").querySelectorAll<HTMLElement>(".tab")).map((tab) => tab.dataset.tab)).toEqual(["your-votes", "your-polls", "shared-with-you", "watching", "live"]);
    expect(Array.from(group(home, "popular").querySelectorAll<HTMLElement>(".tab")).map((tab) => tab.dataset.tab)).toEqual(["trending", "newest"]);
    for (const [name, label] of [["yours", "Your Polls"], ["popular", "Popular"]] as const) {
      const button = groupButton(home, name);
      expect(button.textContent!.trim(), name).toBe(label);
      expect(button.getAttribute("aria-haspopup"), name).toBe("menu");
      expect(button.getAttribute("aria-expanded"), name).toBe("false");
      expect(button.getAttribute("aria-controls"), name).toBe("tabGroupMenu");
      expect(button.querySelector(".tab-icon"), name).not.toBeNull();
      expect(button.querySelector(".tab-chevron"), name).not.toBeNull();
      expect(button.classList.contains("tab"), name).toBe(false);
    }
    expect(groupButton(home, "popular").classList.contains("is-active")).toBe(true);
    expect(groupButton(home, "yours").classList.contains("is-active")).toBe(false);
  });

  // TWEAK159: See specs\20261129-003702-VOTING-FACE-INSTRUCTIONS for details
  it("opens a group's dropdown on a click, not while a mouse is over it, and closes it on another click", async () => {
    const home = await open();
    group(home, "popular").dispatchEvent(pointerEvent(home.window, "pointerenter"));
    expect(dropdown(home).hidden).toBe(true);
    expect(groupButton(home, "popular").getAttribute("aria-expanded")).toBe("false");

    groupButton(home, "popular").click();
    expect(dropdown(home).hidden).toBe(false);
    expect(dropdown(home).classList.contains("is-open")).toBe(true);
    expect(dropdown(home).getAttribute("role")).toBe("menu");
    expect(dropdown(home).getAttribute("aria-labelledby")).toBe("tabGroup-popular");
    expect(groupButton(home, "popular").getAttribute("aria-expanded")).toBe("true");
    expect(dropdownTabs(home)).toEqual(["trending", "newest"]);
    expect(dropdown(home).querySelector(".tab-menu-item.is-active")!.getAttribute("data-tab")).toBe("trending");

    // Moving the mouse away leaves it open.
    group(home, "popular").dispatchEvent(pointerEvent(home.window, "pointerleave"));
    dropdown(home).dispatchEvent(pointerEvent(home.window, "pointerleave"));
    await home.settle(300);
    expect(dropdown(home).classList.contains("is-open")).toBe(true);

    groupButton(home, "popular").click();
    expect(groupButton(home, "popular").getAttribute("aria-expanded")).toBe("false");
    expect(dropdown(home).classList.contains("is-open")).toBe(false);
    await home.settle(200);
    expect(dropdown(home).hidden).toBe(true);
  });

  it("toggles on a tap as on a click, and closes on a tap outside", async () => {
    const home = await open();
    group(home, "yours").dispatchEvent(pointerEvent(home.window, "pointerenter", { pointerType: "touch" }));
    expect(dropdown(home).hidden).toBe(true);
    groupButton(home, "yours").click();
    expect(dropdown(home).hidden).toBe(false);
    expect(dropdownTabs(home)).toEqual(["your-votes", "your-polls", "shared-with-you", "watching"]);
    groupButton(home, "yours").click();
    expect(groupButton(home, "yours").getAttribute("aria-expanded")).toBe("false");
    groupButton(home, "yours").click();
    home.document.body.click();
    expect(groupButton(home, "yours").getAttribute("aria-expanded")).toBe("false");
  });

  it("hands a choice to the real tab and closes, a guest's tabs not greyed (TWEAK69)", async () => {
    const home = await open();
    byId(home, "tab-your-polls").setAttribute("aria-disabled", "true");
    byId(home, "tab-your-polls").title = "Log in to use this tab";
    const chosen: string[] = [];
    for (const tab of Array.from(home.document.querySelectorAll<HTMLElement>("#tabBar .tab"))) tab.addEventListener("click", () => chosen.push(tab.dataset.tab as string));
    groupButton(home, "yours").click();
    const greyed = dropdown(home).querySelector('.tab-menu-item[data-tab="your-polls"]') as HTMLElement;
    expect(greyed.hasAttribute("aria-disabled")).toBe(false);
    expect(greyed.title).toBe("Log in to use this tab");
    expect(greyed.textContent).toBe("Polls You Created");
    groupButton(home, "popular").click();
    expect(groupButton(home, "yours").getAttribute("aria-expanded")).toBe("false");
    (dropdown(home).querySelector('.tab-menu-item[data-tab="newest"]') as HTMLElement).click();
    expect(chosen).toEqual(["newest"]);
    expect(groupButton(home, "popular").getAttribute("aria-expanded")).toBe("false");
    expect(home.document.activeElement).toBe(groupButton(home, "popular"));
  });

  it("opens with Arrow Down on the current tab, moves with the arrow keys, and closes on Escape", async () => {
    const home = await open();
    const button = groupButton(home, "popular");
    button.focus();
    key(home, button, "ArrowDown");
    const items = Array.from(dropdown(home).querySelectorAll<HTMLElement>(".tab-menu-item"));
    expect(home.document.activeElement).toBe(items[0]);
    key(home, items[0], "ArrowDown");
    expect(home.document.activeElement).toBe(items[1]);
    key(home, items[1], "ArrowDown");
    expect(home.document.activeElement).toBe(items[0]);
    key(home, home.document, "Escape");
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(home.document.activeElement).toBe(button);
  });

  it("closes when the all-tabs menu opens, and the all-tabs menu closes when a dropdown opens", async () => {
    const home = await open();
    groupButton(home, "popular").click();
    byId(home, "tabMenuBtn").click();
    expect(groupButton(home, "popular").getAttribute("aria-expanded")).toBe("false");
    expect(byId(home, "tabMenu").hidden).toBe(false);
    groupButton(home, "yours").click();
    expect(byId(home, "tabMenu").hidden).toBe(true);
    expect(groupButton(home, "yours").getAttribute("aria-expanded")).toBe("true");
  });

  // TWEAK154/TWEAK156/TWEAK157: See specs\20261129-003702-VOTING-FACE-INSTRUCTIONS for details
  // TWEAK88: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The Tab Bar's dropdowns close at once too.
  it("keeps each menu's opening and closing time in a token: 800 ms to open, every menu closing at once", () => {
    const tokens = readFileSync(path.resolve("src/public/m3-tokens.css"), "utf8");
    for (const [name, value] of [
      ["--crowdpoll-hamburger-menu-open-duration", "800ms"],
      ["--crowdpoll-hamburger-menu-close-duration", "0ms"],
      ["--crowdpoll-kebab-menu-open-duration", "800ms"],
      ["--crowdpoll-kebab-menu-close-duration", "0ms"],
      ["--crowdpoll-tab-bar-menu-open-duration", "800ms"],
      ["--crowdpoll-tab-bar-menu-close-duration", "0ms"]
    ]) {
      expect(tokens.match(new RegExp(`${name}:`, "g")), name).toHaveLength(1);
      expect(tokens, name).toContain(`${name}:${value};`);
    }
  });

  // TWEAK158: a swipe down, uncovering the opaque dropdown from its top edge, and back up; a fade with reduced motion.
  it("swipes the dropdown down and up and turns the chevron in the Tab Bar menu times, only fading it with reduced motion", () => {
    const css = readFileSync(path.resolve("src/public/single-column-m3.css"), "utf8");
    const closed = /\.tab-menu\.tab-group-menu\{[^}]*\}/.exec(css)![0];
    expect(closed).toContain("clip-path:inset(-4px -16px 100% -16px);");
    expect(closed).toContain("transition:clip-path var(--crowdpoll-tab-bar-menu-close-duration, 150ms)");
    expect(closed).not.toMatch(/opacity:0|translateY|scaleY/);
    expect(css).toMatch(/\.tab-menu\.tab-group-menu\.is-open\{[^}]*clip-path:inset\(-4px -16px -16px -16px\);[^}]*transition:clip-path var\(--crowdpoll-tab-bar-menu-open-duration, 800ms\) var\(--md-sys-motion-easing-emphasized-decelerate\)/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\{\s*\.tab-menu\.tab-group-menu\{ clip-path:none; opacity:0; \}\s*\.tab-menu\.tab-group-menu\.is-open\{ clip-path:none; opacity:1; \}/);
    expect(css).toMatch(/\.tab-menu-group-title\{[^}]*font-family:var\(--crowdpoll-branding-title-font\)/);
    const tabsCss = readFileSync(path.resolve("src/public/tabs.css"), "utf8");
    expect(tabsCss).toMatch(/\.tab-chevron\{[^}]*transition:transform var\(--crowdpoll-tab-bar-menu-close-duration, 150ms\)/);
    expect(tabsCss).toContain('.tab-group-btn[aria-expanded="true"] .tab-chevron{ transform:rotate(180deg); transition:transform var(--crowdpoll-tab-bar-menu-open-duration, 800ms)');
    expect(tabsCss).toMatch(/prefers-reduced-motion: reduce\)\{\s*\.tab-chevron,\s*\.tab-group-btn\[aria-expanded="true"\] \.tab-chevron\{ transition:none; \}/);
    expect(tabsCss).toContain("#tabBar .tab-group > .tab{ display:none; }");
  });

  it("opens and closes the hamburger and All tabs menus in their own times, only fading with reduced motion", () => {
    const css = readFileSync(path.resolve("src/public/header-tab-bar-m3.css"), "utf8");
    expect(css).toMatch(/\.avatar-menu:not\(\[hidden\]\),\s*\.tab-menu:not\(\.tab-group-menu\):not\(\[hidden\]\)\{[^}]*animation:m3-menu-open var\(--crowdpoll-kebab-menu-open-duration, 800ms\) var\(--md-sys-motion-easing-emphasized-decelerate\);/);
    expect(css).toContain(".avatar-menu:not([hidden]){ animation-duration:var(--crowdpoll-hamburger-menu-open-duration, 800ms); }");
    expect(css).toMatch(/\.avatar-menu\.is-closing:not\(\[hidden\]\),\s*\.tab-menu\.is-closing:not\(\.tab-group-menu\):not\(\[hidden\]\)\{[^}]*animation:m3-menu-close var\(--crowdpoll-kebab-menu-close-duration, 0ms\)[^;]*forwards;/);
    expect(css).toContain(".avatar-menu.is-closing:not([hidden]){ animation-duration:var(--crowdpoll-hamburger-menu-close-duration, 0ms); }");
    // TWEAK158: swipes, not fades.
    expect(css).toMatch(/@keyframes m3-menu-open\{\s*from\{ clip-path:inset\(-4px -16px 100% -16px\); \}\s*to\{ clip-path:inset\(-4px -16px -16px -16px\); \}/);
    expect(css).toMatch(/@keyframes m3-menu-close\{\s*from\{ clip-path:inset\(-4px -16px -16px -16px\); \}\s*to\{ clip-path:inset\(-4px -16px 100% -16px\); \}/);
    expect(css).toMatch(/prefers-reduced-motion: reduce\)\{\s*\.avatar-menu:not\(\[hidden\]\),\s*\.tab-menu:not\(\.tab-group-menu\):not\(\[hidden\]\)\{ animation-name:m3-menu-fade-in; \}\s*\.avatar-menu\.is-closing:not\(\[hidden\]\),\s*\.tab-menu\.is-closing:not\(\.tab-group-menu\):not\(\[hidden\]\)\{ animation-name:m3-menu-fade-out; \}/);
  });

  it("waits for the All tabs menu's closing time before hiding it, and closes it at once when the time is 0", async () => {
    const home = await open();
    home.document.documentElement.style.setProperty("--crowdpoll-kebab-menu-close-duration", "120ms");
    byId(home, "tabMenuBtn").click();
    byId(home, "tabMenuBtn").click();
    expect(byId(home, "tabMenuBtn").getAttribute("aria-expanded")).toBe("false");
    expect(byId(home, "tabMenu").hidden).toBe(false);
    expect(byId(home, "tabMenu").classList.contains("is-closing")).toBe(true);
    // Pressed again while it fades, it opens again rather than closing twice.
    byId(home, "tabMenuBtn").click();
    expect(byId(home, "tabMenu").classList.contains("is-closing")).toBe(false);
    byId(home, "tabMenuBtn").click();
    await home.settle(200);
    expect(byId(home, "tabMenu").hidden).toBe(true);
    expect(byId(home, "tabMenu").classList.contains("is-closing")).toBe(false);

    home.document.documentElement.style.setProperty("--crowdpoll-kebab-menu-close-duration", "0ms");
    byId(home, "tabMenuBtn").click();
    byId(home, "tabMenuBtn").click();
    expect(byId(home, "tabMenu").hidden).toBe(true);
  });
});
