/** The snackbar's action buttons (`SharePoll.snackbar(message, { actions, duration })`) and the message a vote shows. */
import { afterEach, describe, expect, it } from "vitest";
import { openStubbedHome, type StubbedHome } from "./helpers/single-column-page.js";
import { installClock, type PageClock } from "./helpers/page-clock.js";
import { detail, mountCard, type MountedCard } from "./helpers/mounted-card.js";

interface Action {
  label: string;
  onPress(): void;
}

interface SharePoll {
  snackbar(message: string, options?: { actions?: Action[]; duration?: number; anchor?: () => Element | null }): void;
  dismiss(root: Element): void;
}

/** Gives an element a place on the page, which the test page does not lay out. */
function placeAt(element: Element, left: number, top: number, width: number, height: number): void {
  element.getBoundingClientRect = () => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) });
}

let home: StubbedHome | null = null;

afterEach(() => {
  home?.close();
  home = null;
});

async function open() {
  let clock!: PageClock;
  home = await openStubbedHome({
    scripts: ["sharePoll.js"],
    phone: false,
    beforeScripts: (window) => {
      clock = installClock(window);
    }
  });
  const document = home.document;
  return {
    clock,
    show: (home.window as unknown as { SharePoll: SharePoll }).SharePoll.snackbar,
    dismiss: (home.window as unknown as { SharePoll: SharePoll }).SharePoll.dismiss,
    bar: () => document.querySelector<HTMLElement>(".m3-snackbar")!,
    shown: () => document.querySelector(".m3-snackbar")!.classList.contains("is-shown"),
    text: () => document.querySelector(".m3-snackbar > .m3-snackbar-text")!.textContent,
    buttons: () => Array.from(document.querySelectorAll<HTMLButtonElement>(".m3-snackbar > button.m3-snackbar-action"))
  };
}

describe("the snackbar", () => {
  it("shows a plain message for 3 seconds, with no button", async () => {
    const page = await open();
    page.show("Link copied");
    expect(page.text()).toBe("Link copied");
    expect(page.bar().textContent).toBe("Link copied");
    expect(page.bar().getAttribute("role")).toBe("status");
    expect(page.buttons()).toEqual([]);
    await page.clock.advance(2999);
    expect(page.shown()).toBe(true);
    await page.clock.advance(1);
    expect(page.shown()).toBe(false);
  });

  it("adds one button per action, in order, and stays 6 seconds", async () => {
    const page = await open();
    page.show("Saved", { actions: [{ label: "Undo", onPress: () => {} }, { label: "Keep voting", onPress: () => {} }] });
    expect(page.text()).toBe("Saved");
    expect(page.buttons().map((button) => [button.type, button.textContent])).toEqual([["button", "Undo"], ["button", "Keep voting"]]);
    expect(page.bar().getAttribute("role")).toBe("status");
    await page.clock.advance(5999);
    expect(page.shown()).toBe(true);
    await page.clock.advance(1);
    expect(page.shown()).toBe(false);
  });

  it("stays for the duration it is given", async () => {
    const page = await open();
    page.show("Saved", { duration: 6000 });
    await page.clock.advance(5999);
    expect(page.shown()).toBe(true);
    await page.clock.advance(1);
    expect(page.shown()).toBe(false);
  });

  it("calls the pressed action once and hides", async () => {
    const page = await open();
    const pressed: string[] = [];
    page.show("Saved", { actions: [{ label: "Undo", onPress: () => pressed.push("undo") }] });
    page.buttons()[0]!.click();
    expect(pressed).toEqual(["undo"]);
    expect(page.shown()).toBe(false);
  });

  it("replaces the text, the actions and the timer on a second call", async () => {
    const page = await open();
    page.show("First", { actions: [{ label: "Undo", onPress: () => {} }] });
    await page.clock.advance(5000);
    page.show("Second");
    expect(page.text()).toBe("Second");
    expect(page.buttons()).toEqual([]);
    expect(page.bar().querySelectorAll(".m3-snackbar-text")).toHaveLength(1);
    await page.clock.advance(2999);
    expect(page.shown()).toBe(true);
    await page.clock.advance(1);
    expect(page.shown()).toBe(false);
  });
});

describe("a snackbar given an anchor", () => {
  it("sits just under the anchor at its width, and goes back to the bottom of the window for the next plain message", async () => {
    const page = await open();
    const target = home!.document.createElement("div");
    home!.document.body.appendChild(target);
    placeAt(target, 40, 100, 300, 32);
    page.show("Saved", { anchor: () => target });
    expect(page.shown()).toBe(true);
    expect(page.bar().classList.contains("m3-snackbar--anchored")).toBe(true);
    expect([page.bar().style.left, page.bar().style.top, page.bar().style.width]).toEqual(["40px", "136px", "300px"]);
    // It follows the anchor once the page has settled.
    placeAt(target, 40, 200, 300, 32);
    await page.clock.advance(250);
    expect(page.bar().style.top).toBe("236px");
    page.show("Link copied");
    expect(page.bar().classList.contains("m3-snackbar--anchored")).toBe(false);
    expect([page.bar().style.left, page.bar().style.top, page.bar().style.width]).toEqual(["", "", ""]);
  });

  it("is an ordinary snackbar when the anchor is not on the page", async () => {
    const page = await open();
    page.show("Saved", { anchor: () => null });
    expect(page.shown()).toBe(true);
    expect(page.bar().classList.contains("m3-snackbar--anchored")).toBe(false);
  });

  it("is hidden when the element holding its anchor goes away, and only then", async () => {
    const page = await open();
    const holder = home!.document.createElement("div");
    const other = home!.document.createElement("div");
    const target = home!.document.createElement("div");
    holder.appendChild(target);
    home!.document.body.append(holder, other);
    page.show("Saved", { anchor: () => target });
    page.dismiss(other);
    expect(page.shown()).toBe(true);
    page.dismiss(holder);
    expect(page.shown()).toBe(false);
  });
});

describe("the message a vote shows", () => {
  let view: MountedCard | null = null;

  afterEach(() => {
    view?.home.close();
    view = null;
  });

  const bar = (id: string) => view!.resultRows().find((row) => row.dataset.choiceId === id)!;
  const labels = () => view!.snackbar().actions.map((button) => button.textContent);

  it("names the choice after a tap vote, and offers Undo", async () => {
    view = await mountCard(detail(4));
    await view.click(bar("c2"));
    expect(view.snackbar().text).toBe('You voted for "Choice 2"');
    expect(labels()).toEqual(["Undo"]);
    // It stays 6 seconds.
    await view.clock.advance(5999);
    expect(view.snackbar().text).toBe('You voted for "Choice 2"');
    await view.clock.advance(1);
    expect(view.snackbar().text).toBeNull();
  });

  it("says the vote was removed after a tap on the voter's own choice, and offers Undo", async () => {
    view = await mountCard(detail(4, { myChoiceIds: ["c3"] }));
    await view.click(bar("c3"));
    expect(view.vote.calls).toEqual([[]]);
    expect(view.snackbar().text).toBe("Your vote was removed.");
    expect(labels()).toEqual(["Undo"]);
  });

  it("takes a first vote back on Undo: nothing is left voted, and the message offers nothing more", async () => {
    view = await mountCard(detail(4));
    await view.click(bar("c1"));
    await view.click(view.snackbar().actions[0]!);
    expect(view.vote.calls).toEqual([["c1"], []]);
    expect(view.snackbar().text).toBe("Your vote was removed.");
    expect(labels()).toEqual([]);
    expect(view.mineLabels()).toEqual([]);
  });

  it("puts the earlier choice back on Undo after a change", async () => {
    view = await mountCard(detail(4, { myChoiceIds: ["c1"] }));
    await view.click(bar("c2"));
    expect(view.snackbar().text).toBe('You voted for "Choice 2"');
    await view.click(view.snackbar().actions[0]!);
    expect(view.vote.calls).toEqual([["c2"], ["c1"]]);
    expect(view.snackbar().text).toBe("Your vote was restored.");
    expect(labels()).toEqual([]);
    expect(view.mineLabels()).toEqual(["Choice 1"]);
  });

  it("adds the page's own actions after Undo", async () => {
    const pressed: string[] = [];
    view = await mountCard(detail(4), { cardOpts: { voteMessageActions: (pid: string) => [{ label: "Keep voting", onPress: () => pressed.push(pid) }] } });
    await view.click(bar("c1"));
    expect(labels()).toEqual(["Undo", "Keep voting"]);
    await view.click(view.snackbar().actions[1]!);
    expect(pressed).toEqual(["pid-1"]);
    expect(view.snackbar().text).toBeNull();
  });

  it("shows no message for a refused vote", async () => {
    view = await mountCard(detail(4));
    view.vote.result = { ok: false, status: 409, error: "This poll is closed." };
    await view.click(bar("c1"));
    expect(view.snackbar().text).toBeNull();
  });

  const message = () => view!.home.document.querySelector<HTMLElement>(".m3-snackbar")!;

  it("sits right under the bar that was voted for, and under the same bar when that vote is removed", async () => {
    view = await mountCard(detail(4));
    view.resultRows().forEach((row, index) => placeAt(row, 20, 100 + index * 40, 320, 32));
    const at = (id: string) => view!.resultRows().findIndex((row) => row.dataset.choiceId === id);
    await view.click(bar("c2"));
    view.resultRows().forEach((row, index) => placeAt(row, 20, 100 + index * 40, 320, 32));
    await view.clock.advance(250);
    expect(message().classList.contains("m3-snackbar--anchored")).toBe(true);
    expect([message().style.left, message().style.top, message().style.width]).toEqual(["20px", `${100 + at("c2") * 40 + 32 + 4}px`, "320px"]);
    await view.click(bar("c2"));
    view.resultRows().forEach((row, index) => placeAt(row, 20, 100 + index * 40, 320, 32));
    await view.clock.advance(250);
    expect(view.snackbar().text).toBe("Your vote was removed.");
    expect(message().style.top).toBe(`${100 + at("c2") * 40 + 32 + 4}px`);
  });

  it("sits under the lowest of the voter's choices after a ballot with several", async () => {
    view = await mountCard(detail(4, { choiceMode: "Multiple-Choice Poll" }));
    await view.click(bar("c1"));
    await view.click(view.voteRows()[2]!);
    await view.click(view.submit());
    view.resultRows().forEach((row, index) => placeAt(row, 20, 100 + index * 40, 320, 32));
    await view.clock.advance(250);
    const mine = view.resultRows().map((row, index) => (["c1", "c3"].includes(row.dataset.choiceId!) ? index : -1));
    expect(message().style.top).toBe(`${100 + Math.max(...mine) * 40 + 32 + 4}px`);
  });

  it("goes with its card when the card is taken off the page", async () => {
    view = await mountCard(detail(4));
    await view.click(bar("c2"));
    expect(view.snackbar().text).toBe('You voted for "Choice 2"');
    (view.card as unknown as { unmount(): void }).unmount();
    expect(view.snackbar().text).toBeNull();
  });
});
