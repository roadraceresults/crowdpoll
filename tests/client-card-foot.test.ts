/**
 * TWEAK87: on every device a card's foot is one run of text, its parts (the count, You voted or the vote notice, and
 * why the poll is listed) separated by bullets, each part keeping its own colour, face and style.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { openStubbedHome, type StubbedHome } from "./helpers/single-column-page.js";

interface Card {
  applyPoll(detail: object): void;
  element: HTMLElement;
}

let home: StubbedHome | null = null;

afterEach(() => {
  home?.close();
  home = null;
});

function poll() {
  return {
    title: "Poll of 3",
    subtitle: "",
    notesPreviewHtml: "",
    choiceMode: "Single-Choice Poll",
    voteMutability: "Dynamic-Vote Poll",
    pollVisibility: "Public Poll",
    pollState: "OPEN",
    totalVoted: 0,
    myChoiceIds: [],
    choices: [1, 2, 3].map((n) => ({ id: `c${n}`, label: `Choice ${n}`, position: n - 1, pct: 0, count: 0 })),
    contentVersion: 1,
    countsVersion: 1
  };
}

async function mountCard(phoneLayout: boolean) {
  home = await openStubbedHome({ scripts: ["discardDialog.js", "pollCard.js"], phone: false, phoneLayout });
  const grid = home.document.querySelector('.tab-panel[data-panel="trending"] .card-grid')!;
  const card = (home.window as unknown as { PollCard: { mount(el: Element, pid: string, opts: object): Card } }).PollCard.mount(grid, "pid-1", {
    isSignedIn: () => true,
    choiceBounds: { minChoices: 2, maxChoices: 50, choiceLabelMax: 35 }
  });
  card.applyPoll(poll());
  await home.settle();
  return card;
}

const part = (card: Card, name: string) => card.element.querySelector<HTMLElement>(`.card-front .card-foot .${name}`)!;
const followers = (card: Card) =>
  Array.from(card.element.querySelectorAll(".card-front .card-foot .is-foot-follower")).map((el) => el.className.split(" ")[0]);

describe("the card's foot as one run of text (TWEAK87)", () => {
  for (const phoneLayout of [false, true]) {
    it(`puts a bullet before every shown part after the first${phoneLayout ? " on a phone" : ""}`, async () => {
      const card = await mountCard(phoneLayout);
      part(card, "poll-totals").textContent = "0 voters";
      const voted = part(card, "poll-vote-notice");
      voted.textContent = "Your vote was removed.";
      voted.hidden = false;
      const because = part(card, "poll-listed-because");
      because.textContent = "You opened the link";
      because.hidden = false;
      await home!.settle();
      expect(followers(card)).toEqual(["poll-vote-notice", "poll-listed-because"]);
      expect(part(card, "poll-totals").classList.contains("is-foot-follower")).toBe(false);

      voted.hidden = true;
      await home!.settle();
      expect(followers(card)).toEqual(["poll-listed-because"]);

      part(card, "poll-totals").textContent = "";
      await home!.settle();
      expect(followers(card)).toEqual([]);
    });
  }

  it("runs the parts inline with a bullet between them, on every device, with no ellipsis on a phone", () => {
    const m3 = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8").replace(/\r\n/g, "\n");
    expect(m3).toContain(".card-face .card-foot-row{ display:contents; }");
    expect(m3).toContain(".card-face .card-foot .poll-totals,\n.card-face .card-foot .poll-voted,\n.card-face .card-foot .poll-vote-notice,\n.card-face .card-foot .poll-listed-because{\n  display:inline;");
    const bullet = m3.slice(m3.indexOf(".card-face .card-foot .card-foot-item + .card-foot-item::before{")).split("}")[0]!;
    expect(bullet).toContain("content:'\\2022';");
    const phone = readFileSync(path.resolve("src/public/phone-card-m3.css"), "utf8").replace(/\r\n/g, "\n");
    const foot = phone.slice(phone.indexOf(".card-face .card-foot{ margin-top:6px; }")).split("}").slice(0, 2).join("}");
    expect(foot).not.toContain("text-overflow:ellipsis");
    expect(phone).not.toContain(".card-face .card-foot-row{ flex-wrap:nowrap;");
  });

  it("draws the same bullet between the items inside a part as between parts, with no middle dot in the text (TWEAK109)", () => {
    const css = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8").replace(/\r\n/g, "\n");
    expect(css).toContain(".card-face .card-foot .is-foot-follower::before,\n.card-face .card-foot .card-foot-item + .card-foot-item::before{");
    const js = readFileSync(path.resolve("src/public/pollCard.js"), "utf8");
    expect(js).toContain("span.className = 'card-foot-item';");
    expect(js).not.toContain("' · ' + poll.totalNotYetVoted");
    expect(js).not.toContain("marks.push('Private')");
  });
});
