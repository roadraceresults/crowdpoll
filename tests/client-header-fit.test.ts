import { afterEach, describe, expect, it } from "vitest";
import { modelHeaderWidth, openStubbedHome, type HeaderModel, type StubbedHome, type StubbedHomeOptions, type StubbedUser } from "./helpers/single-column-page.js";

const MEMBER: StubbedUser = { userName: "Member", permissions: ["View Polls", "Vote on Polls", "Create Poll"] };
const PLAIN_MEMBER: StubbedUser = { userName: "Member", permissions: ["View Polls", "Vote on Polls"] };

let page: StubbedHome | null = null;
let model: HeaderModel;

afterEach(() => {
  page?.close();
  page = null;
});

async function open(clientWidth: number, options: Partial<StubbedHomeOptions> = {}): Promise<StubbedHome> {
  const { beforeScripts, ...rest } = options;
  page = await openStubbedHome({
    scripts: ["app.js", "headerFit.js"],
    phone: false,
    ...rest,
    beforeScripts: (window) => {
      model = modelHeaderWidth(window, clientWidth);
      beforeScripts?.(window);
    }
  });
  return page;
}

const fit = (home: StubbedHome) => home.document.documentElement.getAttribute("data-header-fit");

async function resizeTo(home: StubbedHome, width: number) {
  model.setClientWidth(width);
  home.window.dispatchEvent(new home.window.Event("resize"));
  await home.settle(30);
}

async function signInAs(home: StubbedHome, user: StubbedUser | null) {
  home.setUser(user);
  await (home.window as unknown as { Session: { refresh(): Promise<boolean> } }).Session.refresh();
  await home.settle(30);
}

describe("one row", () => {
  it("sets nothing when everything fits", async () => {
    const home = await open(1400);
    expect(fit(home)).toBeNull();
    await signInAs(home, MEMBER);
    expect(fit(home)).toBeNull();
  });

  it("does nothing, and does not throw, on a page without the header", async () => {
    const home = await open(100, {
      beforeScripts: (window) => {
        window.document.getElementById("site-header")?.remove();
      }
    });
    expect(fit(home)).toBeNull();
  });

  it("sets nothing at a phone width, whatever the measurements say", async () => {
    const home = await open(100, { phone: true });
    expect(fit(home)).toBeNull();
  });
});

// A creator's row in the model: 849 px in full, 689 with the search icon, 609 with the label wrapped, 493 without the name.
describe("the search box", () => {
  it("is the first to narrow, to its icon, and the avatar and its menu stay", async () => {
    const home = await open(800, { user: MEMBER });
    expect(fit(home)).toBe("search-icon");
    expect(home.document.querySelector("#siteSearch .search-icon-btn")).not.toBeNull();
    expect(home.document.querySelector(".avatar-btn")).not.toBeNull();
    expect(home.document.querySelector(".avatar-menu")).not.toBeNull();
  });

  it("comes back when the window is wide enough", async () => {
    const home = await open(800, { user: MEMBER });
    await resizeTo(home, 900);
    expect(fit(home)).toBeNull();
  });

  it("opens the Search tab when its icon is clicked", async () => {
    const home = await open(800, { user: MEMBER });
    let opened = 0;
    home.document.getElementById("tab-search")!.addEventListener("click", () => opened++);
    const form = home.document.getElementById("siteSearch") as HTMLFormElement;
    form.dispatchEvent(new home.window.Event("submit", { bubbles: true, cancelable: true }));
    expect(opened).toBe(1);
  });

  it("hands its terms to the Search tab field, and takes them back", async () => {
    const home = await open(1400, { user: MEMBER });
    const inputs: string[] = [];
    home.document.addEventListener("input", (event) => inputs.push((event.target as HTMLElement).id));
    const site = (home.window as unknown as { SiteSearch: { value(): string; set(value: string): void } }).SiteSearch;
    const field = home.document.getElementById("searchTabBox") as HTMLInputElement;

    site.set("senate");
    await resizeTo(home, 800);
    expect(fit(home)).toBe("search-icon");
    expect(field.value).toBe("senate");
    expect(inputs).toContain("searchTabBox");

    field.value = "house";
    field.dispatchEvent(new home.window.Event("input", { bubbles: true }));
    expect(site.value()).toBe("house");

    await resizeTo(home, 1400);
    expect(fit(home)).toBeNull();
    expect(site.value()).toBe("house");
  });

  it("leaves the Search tab field alone when the header box holds no terms", async () => {
    const home = await open(1400, { user: MEMBER });
    const field = home.document.getElementById("searchTabBox") as HTMLInputElement;
    field.value = "kept";
    await resizeTo(home, 800);
    expect(field.value).toBe("kept");
  });
});

describe("the user name, then the Create Poll label", () => {
  it("wraps the label once the name can shrink no further", async () => {
    const home = await open(650, { user: MEMBER });
    expect(fit(home)).toBe("search-icon wrap-create");
  });

  it("hides the name last", async () => {
    const home = await open(550, { user: MEMBER });
    expect(fit(home)).toBe("search-icon wrap-create no-name");
    expect(home.document.querySelector(".avatar-btn")).not.toBeNull();
  });

  function nameWidths(home: StubbedHome, clientWidth: number, scrollWidth: number) {
    const name = home.document.getElementById("header-username")!;
    Object.defineProperty(name, "clientWidth", { configurable: true, get: () => clientWidth });
    Object.defineProperty(name, "scrollWidth", { configurable: true, get: () => scrollWidth });
  }

  it("counts a name cut short below 200 px as not fitting", async () => {
    const home = await open(1400, { user: MEMBER });
    nameWidths(home, 150, 260);
    await resizeTo(home, 1400);
    expect(fit(home)).toBe("search-icon wrap-create no-name");
  });

  it("lets a name be cut short at 200 px or wider", async () => {
    const home = await open(1400, { user: MEMBER });
    nameWidths(home, 220, 260);
    await resizeTo(home, 1400);
    expect(fit(home)).toBeNull();
  });
});

describe("the logo, and a Create Poll link that is only there for a creator", () => {
  it("is never given up: a guest's row keeps the search icon, however narrow", async () => {
    const home = await open(650);
    expect(fit(home)).toBe("search-icon");
    await resizeTo(home, 600);
    expect(fit(home)).toBe("search-icon");
    expect(home.document.querySelector(".brand-logo") !== null).toBe(true);
  });

  it("draws the brand mark, not the placeholder: a bubble holding a green figure in front of a red one", async () => {
    const home = await open(1400);
    const logo = home.document.querySelector(".brand-logo")!;
    expect(logo.querySelector("text")).toBeNull();
    expect(logo.querySelector('g[mask="url(#brand-logo-front)"][fill="#EC0606"]')!.children.length).toBe(2);
    expect(logo.querySelectorAll('[fill="#006120"]').length).toBe(2);
    expect(logo.querySelectorAll('[fill="#FFFFFF"]').length).toBe(1);
    expect(logo.querySelector('[stroke="#000000"]') !== null).toBe(true);
  });

  it("puts the speech bubble's tail on the right, pointing toward the content", async () => {
    const home = await open(1400);
    const outline = home.document.querySelector('.brand-logo path[stroke="#000000"]')!.getAttribute("d")!;
    expect(outline).toContain("H78 L100 116 L96 96");
    expect(outline).not.toContain("L20 116");
  });

  it("keeps the link for a user who may create polls", async () => {
    const home = await open(500, { user: MEMBER });
    expect(home.document.querySelector(".header-nav-link") !== null).toBe(true);
    expect(fit(home)).toBe("search-icon wrap-create no-name");
  });

  it("has no link for a user without permission, and fits once the search box is an icon and the name is gone", async () => {
    const home = await open(500, { user: PLAIN_MEMBER });
    expect(home.document.querySelector(".header-nav-link")).toBeNull();
    expect(fit(home)).toBe("search-icon wrap-create no-name");
  });
});

describe("re-measuring", () => {
  it("follows a resize, and gives the hidden parts back in reverse order", async () => {
    const home = await open(600);
    expect(fit(home)).toBe("search-icon");
    await resizeTo(home, 680);
    expect(fit(home)).toBe("search-icon");
    // The guest header (logo, wordmark, search, menu button, Log in) needs 733px in the model.
    await resizeTo(home, 740);
    expect(fit(home)).toBeNull();
  });

  it("measures the new header after a login or a sign-out", async () => {
    const home = await open(740);
    expect(fit(home)).toBeNull();
    await signInAs(home, MEMBER);
    expect(fit(home)).toBe("search-icon");
    await signInAs(home, null);
    expect(fit(home)).toBeNull();
  });

  it("measures again when the fonts have loaded", async () => {
    let release: () => void = () => {};
    const ready = new Promise<void>((resolve) => {
      release = resolve;
    });
    const home = await open(1400, {
      beforeScripts: (window) => {
        Object.defineProperty(window.document, "fonts", { value: { ready }, configurable: true });
      }
    });
    model.setClientWidth(650);
    await home.settle(30);
    expect(fit(home)).toBeNull();
    release();
    await home.settle(30);
    expect(fit(home)).toBe("search-icon");
  });

  it("removes its mark when the window becomes a phone, and restores it when it becomes wide", async () => {
    const home = await open(650);
    expect(fit(home)).toBe("search-icon");
    home.setPhone(true);
    await home.settle(30);
    expect(fit(home)).toBeNull();
    home.setPhone(false);
    await home.settle(30);
    expect(fit(home)).toBe("search-icon");
  });

  it("measures again when the header or one of its children changes size", async () => {
    const observers: Array<{ callback: () => void; targets: Set<Element> }> = [];
    const home = await open(1400, {
      user: MEMBER,
      beforeScripts: (window) => {
        (window as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
          readonly entry = { callback: () => {}, targets: new Set<Element>() };
          constructor(callback: () => void) {
            this.entry.callback = callback;
            observers.push(this.entry);
          }
          observe(target: Element) {
            this.entry.targets.add(target);
          }
          disconnect() {
            this.entry.targets.clear();
          }
        };
      }
    });
    const header = home.document.getElementById("site-header") as HTMLElement;
    const watching = observers.find((entry) => entry.targets.has(header));
    expect(watching !== undefined).toBe(true);
    for (const child of Array.from(header.children)) expect(watching?.targets.has(child)).toBe(true);

    model.setClientWidth(700);
    watching?.callback();
    await home.settle(30);
    expect(fit(home)).toBe("search-icon");
  });

  it("evaluates once for several triggers in the same frame", async () => {
    const home = await open(1400);
    let frames = 0;
    const original = home.window.requestAnimationFrame.bind(home.window);
    home.window.requestAnimationFrame = ((callback: FrameRequestCallback) => {
      frames += 1;
      return original(callback);
    }) as typeof home.window.requestAnimationFrame;
    for (let i = 0; i < 3; i++) home.window.dispatchEvent(new home.window.Event("resize"));
    expect(frames).toBe(1);
  });
});

describe("the user name on phones", () => {
  // The name's lines as the browser lays them out: two shown, a third cut off by the two-line clamp.
  function layOutName(home: StubbedHome, clientWidth: number) {
    const name = home.document.getElementById("header-username")!;
    Object.defineProperty(name, "clientWidth", { configurable: true, get: () => clientWidth });
    name.getBoundingClientRect = () => ({ bottom: 40 }) as DOMRect;
    home.document.createRange = () => ({
      selectNodeContents: () => {},
      getClientRects: () => [{ width: 60, bottom: 20 }, { width: 80, bottom: 40 }, { width: 200, bottom: 60 }]
    }) as unknown as Range;
    return name;
  }

  it("narrows the name's box to its widest shown line, so the room left over goes beside the logo", async () => {
    const home = await open(400, { phone: true, user: MEMBER });
    const name = layOutName(home, 120);
    await resizeTo(home, 400);
    expect(name.style.width).toBe("80px");
  });

  it("leaves the box alone when its widest line fills it", async () => {
    const home = await open(400, { phone: true, user: MEMBER });
    const name = layOutName(home, 80);
    await resizeTo(home, 400);
    expect(name.style.width).toBe("");
  });

  it("leaves the box alone off phones", async () => {
    const home = await open(1400, { user: MEMBER });
    const name = layOutName(home, 120);
    await resizeTo(home, 1400);
    expect(name.style.width).toBe("");
  });
});
