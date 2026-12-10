/**
 * TWEAK87: on a maximized card the foot was one run of text, its parts separated by bullets; TWEAK186: it now has the
 * grid's two columns, as below.
 * TWEAK168: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. On the grid it is two columns: Add your own
 * choice, the count with Your poll and not yet voted under it; Show all, then the descriptors one a line.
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

function poll(overrides: object = {}) {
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
    countsVersion: 1,
    ...overrides
  };
}

async function mountCard(phoneLayout: boolean, overrides: object = {}) {
  home = await openStubbedHome({ scripts: ["discardDialog.js", "pollCard.js"], phone: false, phoneLayout });
  const grid = home.document.querySelector('.tab-panel[data-panel="trending"] .card-grid')!;
  const card = (home.window as unknown as { PollCard: { mount(el: Element, pid: string, opts: object): Card } }).PollCard.mount(grid, "pid-1", {
    isSignedIn: () => true,
    choiceBounds: { minChoices: 2, maxChoices: 50, choiceLabelMax: 35 }
  });
  card.applyPoll(poll(overrides));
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
      because.textContent = "You were sent the link to this poll";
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

  it("lays a maximized card's foot out in the grid's two columns (TWEAK186), with no ellipsis on a phone", () => {
    const m3 = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8").replace(/\r\n/g, "\n");
    expect(m3).not.toContain("display:contents");
    expect(m3).not.toContain(".is-foot-follower::before");
    expect(m3).toContain(".card-flip .card-face .card-foot{\n  --foot-line:var(--md-sys-typescale-body-small-line-height);");
    expect(m3).toContain(".card-flip .card-face :is(.card-foot-start, .card-foot-end){\n  display:flex;\n  flex-direction:column;");
    expect(m3).toContain(".card-flip .card-face .card-foot-end .card-foot-item{ display:block; }");
    expect(m3).toContain(".card-flip .card-face .card-foot-end :is(.card-foot-item, .poll-vote-notice)::before{");
    const bullet = m3.slice(m3.indexOf(".card-face .card-foot .card-foot-item + .card-foot-item::before{")).split("}")[0]!;
    expect(bullet).toContain("content:'\\2022';");
    const phone = readFileSync(path.resolve("src/public/phone-card-m3.css"), "utf8").replace(/\r\n/g, "\n");
    const foot = phone.slice(phone.indexOf(".card-face .card-foot{ margin-top:6px; }")).split("}").slice(0, 2).join("}");
    expect(foot).not.toContain("text-overflow:ellipsis");
    expect(phone).not.toContain(".card-face .card-foot-row{ flex-wrap:nowrap;");
  });

  it("draws the same bullet between the items inside a part as between parts, with no middle dot in the text (TWEAK109)", () => {
    const css = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8").replace(/\r\n/g, "\n");
    expect(css).toContain(".card-face .card-foot .card-foot-item + .card-foot-item::before{");
    const js = readFileSync(path.resolve("src/public/pollCard.js"), "utf8");
    expect(js).toContain("span.className = share ? 'card-foot-item card-foot-link card-foot-share' : link ? 'card-foot-item card-foot-link' : 'card-foot-item';");
    expect(js).not.toContain("' · ' + poll.totalNotYetVoted");
    expect(js).not.toContain("marks.push('Private')");
  });
});

describe("the grid card's foot in two columns (TWEAK168)", () => {
  const foot = (card: Card) => card.element.querySelector<HTMLElement>(".card-front .card-foot")!;
  const items = (el: Element) => Array.from(el.querySelectorAll(".card-foot-item")).map((item) => item.textContent);

  it("puts the count, Your poll and not yet voted in the left column, You voted and the descriptors in the right", async () => {
    const card = await mountCard(false, { listedBecause: ["created", "voted", "invited", "bookmarked"], totalNotYetVoted: 3 });
    const start = foot(card).querySelector(".card-foot-start")!;
    const end = foot(card).querySelector(".card-foot-end")!;
    expect(items(start.querySelector(".poll-totals")!)).toEqual(["0 votes", "Your poll"]);
    const notYet = start.querySelector<HTMLElement>(".poll-not-yet-voted")!;
    expect(notYet.hidden).toBe(false);
    expect(notYet.textContent).toBe("3 not yet voted");
    expect(items(end.querySelector(".poll-voted")!)).toEqual(["You voted"]);
    expect(items(end.querySelector(".poll-listed-because")!)).toEqual(["You have been invited", "Following this poll"]);
    expect(Array.from(end.children).map((el) => el.className.split(" ")[0])).toEqual(["poll-voted", "poll-vote-notice", "poll-listed-because"]);
  });

  it("hides the not yet voted line when everyone has voted, and has no buttons when there is nothing to add or show", async () => {
    const card = await mountCard(false);
    expect(foot(card).querySelector<HTMLElement>(".poll-not-yet-voted")!.hidden).toBe(true);
    expect(foot(card).classList.contains("has-add-own")).toBe(false);
    expect(foot(card).classList.contains("has-show-all")).toBe(false);
    expect(foot(card).querySelector("button")).toBeNull();
  });

  for (const phoneLayout of [false, true]) {
    it(`leaves an Initialized poll's foot empty, with no count (TWEAK236)${phoneLayout ? " on a phone" : ""}`, async () => {
      const card = await mountCard(phoneLayout, { pollState: "INITIALIZED", listedBecause: ["invited"] });
      expect(foot(card).classList.contains("is-initialized")).toBe(true);
      const message = foot(card).querySelector<HTMLElement>(".poll-initialized-message")!;
      expect(message.hidden).toBe(true);
      expect(message.textContent).toBe("");
      expect(card.element.querySelector<HTMLElement>(".card-front .actions .poll-state-message")!.hidden).toBe(true);
      expect(foot(card).querySelector(".more-row, .add-own-btn")).toBeNull();
    });
  }

  it("lays the columns out in the sheet, a column's first line centred on the other's button, Initialized alone", () => {
    const m3 = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8").replace(/\r\n/g, "\n");
    const grid = m3.slice(m3.indexOf(".card-flip .card-face .card-foot{")).split("}")[0]!;
    expect(grid).toContain("display:grid;");
    expect(grid).toContain("grid-template-columns:minmax(0, 1fr) minmax(0, auto);");
    expect(m3).toContain("padding-top:calc((var(--foot-button-height) - var(--foot-line)) / 2);");
    expect(m3).toContain(".card-flip .card-face .card-foot-end :is(.card-foot-item, .poll-vote-notice)::before{");
    expect(m3).toContain(".card-face .card-foot.is-initialized .card-foot-start > :not(.poll-initialized-message),\n.card-face .card-foot.is-initialized .card-foot-end{ display:none; }");
    const phone = readFileSync(path.resolve("src/public/phone-card-m3.css"), "utf8");
    expect(phone).toContain(".card-flip:not(.maximized-card-flip) .card-face .card-foot :is(.add-own-btn, .more-row){ margin:-8px 0 -4px; }");
  });
});

// TWEAK178: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("the reasons a poll is listed (TWEAK178)", () => {
  const because = (card: Card) => card.element.querySelector<HTMLElement>(".card-front .card-foot .poll-listed-because")!;

  it("words them anew, puts the Follow button's eye before Following this poll and leaves Trending out", async () => {
    const card = await mountCard(false, { listedBecause: ["invited", "linked", "bookmarked", "trending"] });
    const items = Array.from(because(card).querySelectorAll(".card-foot-item"));
    expect(items.map((item) => item.textContent)).toEqual(["You have been invited", "You opened the Link to this poll", "Following this poll"]);
    // TWEAK181: invited has its icon too; the link has none, and so the ordinary bullet.
    expect(items.map((item) => item.querySelector("use")?.getAttribute("href") ?? null)).toEqual(["#foot-invited", null, "#watching-eye-on"]);
    const eye = items[2]!.firstElementChild!;
    expect(eye.tagName.toLowerCase()).toBe("svg");
    expect(eye.getAttribute("class")).toBe("card-foot-icon");
    expect(eye.getAttribute("aria-hidden")).toBe("true");
    expect(eye.querySelector("use")!.getAttribute("href")).toBe("#watching-eye-on");
  });

  it("shows no reason for a poll listed only as trending", async () => {
    const card = await mountCard(false, { listedBecause: ["trending"] });
    expect(because(card).hidden).toBe(true);
    expect(because(card).textContent).toBe("");
  });

  it("says the queued vote is cast ASAP, and sizes the eye to its text", () => {
    expect(readFileSync(path.resolve("src/public/voteClient.js"), "utf8")).toContain('const QUEUED_NOTICE = "Your vote will be cast ASAP.";');
    expect(readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8")).toContain(".card-face .card-foot .card-foot-icon{ display:inline-block; width:1.25em; height:1.25em; margin-right:0.25em; vertical-align:-0.3em; }");
  });
});

// TWEAK179: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("editing your own poll from its card (TWEAK179)", () => {
  const editHref = (pid: string) => "/admin?PID=" + encodeURIComponent(pid) + "&edit=1";
  function maySignIn(card: Card, may: boolean) {
    const win = card.element.ownerDocument.defaultView as unknown as { Session?: { canCreatePolls?: () => boolean; getSession?: () => unknown } };
    win.Session = Object.assign(win.Session ?? {}, { canCreatePolls: () => may, getSession: () => null });
  }

  it("puts the pencil before Share and makes Your poll a link, both to Poll Administration editing the poll", async () => {
    const card = await mountCard(false);
    maySignIn(card, true);
    card.applyPoll(poll({ ownPoll: true, listedBecause: ["created"] }));
    for (const face of [".card-front", ".card-back"]) {
      const row = card.element.querySelector(face + " .poll-title-row")!;
      const link = row.querySelector<HTMLAnchorElement>(".edit-poll-link")!;
      expect(link.hidden).toBe(false);
      expect(link.getAttribute("href")).toBe(editHref(card.pid));
      // The pencil, the Voting Instructions button, then Share.
      expect(link.nextElementSibling!.classList.contains("instruction-help-btn")).toBe(true);
      expect(link.nextElementSibling!.nextElementSibling!.classList.contains("share-btn")).toBe(true);
      // TWEAK77: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. An outline pencil, as Share's, with no disc.
      const icon = link.querySelector("svg.edit-poll-icon")!;
      expect(icon.querySelector("use")).toBeNull();
      // TWEAK78: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. A thin outline ring around it, not a filled disc.
      const ring = icon.querySelector("circle.edit-poll-ring")!;
      // TWEAK79: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. As wide as Share's drawing.
      // TWEAK80: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. A tenth larger, to look as big as Share.
      expect(ring.getAttribute("r")).toBe("10.25");
      expect(ring.getAttribute("fill")).toBeNull();
      expect(icon.getAttribute("fill")).toBe("none");
      expect(icon.getAttribute("stroke")).toBe("currentColor");
      expect(icon.getAttribute("stroke-width")).toBe(link.nextElementSibling!.nextElementSibling!.querySelector("svg")!.getAttribute("stroke-width"));
      expect(row.classList.contains("has-edit")).toBe(true);
    }
    const yours = card.element.querySelector<HTMLAnchorElement>(".card-front .poll-totals a.card-foot-link")!;
    expect(yours.getAttribute("href")).toBe(editHref(card.pid));
    expect(yours.textContent).toBe("Your poll");
    expect(yours.querySelector(".card-foot-icon use")!.getAttribute("href")).toBe("#edit-poll-pencil");
    expect(yours.querySelector(".card-foot-link-text")!.textContent).toBe("Your poll");
  });

  it("offers neither to an account that may not use Poll Administration, nor on another's poll", async () => {
    const card = await mountCard(false);
    maySignIn(card, false);
    card.applyPoll(poll({ ownPoll: true, listedBecause: ["created"] }));
    expect(card.element.querySelector<HTMLElement>(".card-front .edit-poll-link")!.hidden).toBe(true);
    expect(card.element.querySelector(".card-front .poll-totals a")).toBeNull();
    expect(card.element.querySelector(".card-front .poll-totals")!.textContent).toContain("Your poll");
    maySignIn(card, true);
    card.applyPoll(poll({ ownPoll: false, listedBecause: ["invited"] }));
    expect(card.element.querySelector<HTMLElement>(".card-front .edit-poll-link")!.hidden).toBe(true);
    expect(card.element.querySelector(".card-front .poll-title-row")!.classList.contains("has-edit")).toBe(false);
  });

  it("draws the pencil from the page's sprite, and places it a step inside Share and Follow", () => {
    const index = readFileSync(path.resolve("src/public/index.html"), "utf8");
    // TWEAK182: no mask; the pencil is a hole of one even-odd path.
    expect(index).toContain('<symbol id="edit-poll-pencil" viewBox="0 0 24 24">\n    <path fill="currentColor" fill-rule="evenodd" d="M12 0a12 12 0 1 0 0 24a12 12 0 1 0 0-24zM6 18l.8-3.4 7.3-7.3 2.6 2.6-7.3 7.3zM15.2 6.2l1.3-1.3 2.6 2.6-1.3 1.3z"/>');
    expect(index).not.toContain("edit-poll-cutout");
    expect(readFileSync(path.resolve("src/public/pageTabBar.js"), "utf8")).toContain('d="M6 18l.8-3.4 7.3-7.3 2.6 2.6-7.3 7.3zM15.2 6.2l1.3-1.3 2.6 2.6-1.3 1.3z"');
    expect(index).toMatch(/<div class="maximized-actions">\s*<!--[^>]*-->\s*<a class="maximized-edit"/);
    const m3 = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8");
    expect(m3).toContain(".card-face .poll-title-row:is(.has-share, .has-bookmark) .edit-poll-link{ right:calc(var(--title-icon-size) - 4px); }");
    expect(m3).toContain(".card-face .poll-title-row.has-share.has-bookmark .edit-poll-link{ right:calc(2 * (var(--title-icon-size) - 4px)); }");
    expect(m3).toContain(".card-face .card-foot .card-foot-link-text{ text-decoration:underline; }");
    const phone = readFileSync(path.resolve("src/public/phone-card-m3.css"), "utf8");
    // TWEAK81: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. Half the space between the icons on a phone.
    expect(phone).toContain(".card-face .poll-title-wrap .poll-title-row.has-share.has-bookmark .edit-poll-link{ right:84px; }");
    // TWEAK79: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. Level with Share and Follow on a phone: no margin, as theirs.
    expect(phone).toContain(".card-face .poll-title-wrap .poll-title-row .edit-poll-link{ top:calc(100% + 2px + (var(--subtitle-line) - 48px) / 2); right:-8px; width:48px; height:48px; margin:0; }");
    expect(phone).toContain(".maximized-card-viewport .maximized-card-flip .card-face .poll-title-row :is(.share-btn, .bookmark-btn, .edit-poll-link){ display:none; }");
  });
});

// TWEAK180: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("the eye as Following this poll's bullet (TWEAK180)", () => {
  const because = (card: Card) => card.element.querySelector<HTMLElement>(".card-front .card-foot .poll-listed-because")!;

  it("marks the item whose eye stands in for its bullet, and its part when it leads it", async () => {
    // TWEAK181: since then You have been invited has its icon for a bullet too; Trending has none and is not shown.
    const card = await mountCard(false, { listedBecause: ["invited", "bookmarked"] });
    const items = Array.from(because(card).querySelectorAll(".card-foot-item"));
    expect(items.map((item) => item.classList.contains("has-icon-bullet"))).toEqual([true, true]);
    expect(because(card).classList.contains("starts-with-icon-bullet")).toBe(true);
    card.applyPoll(poll({ listedBecause: [] }));
    expect(because(card).classList.contains("starts-with-icon-bullet")).toBe(false);
    card.applyPoll(poll({ listedBecause: ["bookmarked"] }));
    expect(because(card).classList.contains("starts-with-icon-bullet")).toBe(true);
  });

  it("draws no bullet before that item, on the grid or maximized, nor before its part", () => {
    const css = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8").replace(/\r\n/g, "\n");
    // TWEAK186: the maximized foot has the grid's columns, so the item's own rule serves both.
    expect(css).toContain(".card-flip .card-face .card-foot :is(.card-foot-start, .card-foot-end) .card-foot-item.has-icon-bullet::before{ content:none; }");
  });
});

// TWEAK181/TWEAK182: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("icons for bullets before the reasons (TWEAK181, TWEAK182)", () => {
  const items = (card: Card, part: string) => Array.from(card.element.querySelectorAll(`.card-front .card-foot .${part} .card-foot-item`));

  it("puts the ballot before You voted and the envelope before invited, each its bullet, and no icon before the link", async () => {
    const card = await mountCard(false, { listedBecause: ["voted", "invited", "linked"] });
    const voted = items(card, "poll-voted")[0]!;
    expect(voted.textContent).toBe("You voted");
    expect(voted.classList.contains("has-icon-bullet")).toBe(true);
    expect(voted.querySelector("use")!.getAttribute("href")).toBe("#foot-ballot");
    expect(card.element.querySelector(".card-front .poll-voted")!.classList.contains("starts-with-icon-bullet")).toBe(true);
    const reasons = items(card, "poll-listed-because");
    expect(reasons.map((item) => item.textContent)).toEqual(["You have been invited", "You opened the Link to this poll"]);
    expect(reasons.map((item) => item.classList.contains("has-icon-bullet"))).toEqual([true, false]);
    expect(reasons.map((item) => item.querySelector("use")?.getAttribute("href") ?? null)).toEqual(["#foot-invited", null]);
  });

  it("draws the icons from the page's sprite, the ballot and Share as the Vote tab and the card draw them", () => {
    const index = readFileSync(path.resolve("src/public/index.html"), "utf8").replace(/\r\n/g, "\n");
    for (const id of ["foot-invited", "foot-ballot"]) expect(index.match(new RegExp(`id="${id}"`, "g"))!.length, id).toBe(1);
    expect(index).not.toContain('id="foot-share"');
    expect(index).toContain('<symbol id="foot-ballot" viewBox="0 0 24 24">\n    <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13h18v8H3z"/><path d="M7 13V3h10v10"/><path d="m9.5 8 2 2 3.5-3.5"/></g>');
    expect(index).toContain('data-extra="vote"');
    expect(index).toContain('<path d="M3 13h18v8H3z"/><path d="M7 13V3h10v10"/><path d="m9.5 8 2 2 3.5-3.5"/></svg>');
    const share = '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>';
    expect(readFileSync(path.resolve("src/public/pollCard.js"), "utf8")).toContain(share);
  });
});

// TWEAK183: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("Your poll on the Your Polls tab (TWEAK183)", () => {
  it("is in the pollCard.js footer on Your Polls too, which lists no other reason", () => {
    const js = readFileSync(path.resolve("src/public/pollCard.js"), "utf8");
    expect(js).toContain("const reasons = opts.tab === 'your-polls' || !Array.isArray(poll.listedBecause) ? [] : poll.listedBecause;");
    expect(js).toContain("if (reasons.indexOf('created') !== -1 || opts.tab === 'your-polls'){");
  });
});

// TWEAK185: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("Your poll at the right of the first column (TWEAK185)", () => {
  it("sizes the grid's first column to its widest line and puts Your poll at its right end", () => {
    const css = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8").replace(/\r\n/g, "\n");
    // TWEAK186: maximized too.
    expect(css).toContain(`.card-flip .card-face .card-foot-start{ justify-self:start; align-items:stretch; }
.card-flip .card-face .card-foot-start > .add-own-btn{ align-self:flex-start; }
.card-flip .card-face .card-foot:not(.is-initialized) .poll-totals:not(:empty){ display:flex; flex-wrap:wrap; }
.card-flip .card-face .card-foot .poll-totals > .card-foot-item + .card-foot-item{ margin-left:auto; }`);
    // After the Initialized rule, so an Initialized foot still hides the count.
    expect(css.indexOf(".card-face .card-foot.is-initialized .card-foot-end{ display:none; }")).toBeLessThan(css.indexOf("TWEAK185:"));
  });
});

// TWEAK187: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("the envelope before You have been invited (TWEAK187)", () => {
  it("is just an envelope, without Share's mark", () => {
    const index = readFileSync(path.resolve("src/public/index.html"), "utf8").replace(/\r\n/g, "\n");
    const symbol = index.slice(index.indexOf('<symbol id="foot-invited"')).split("</symbol>")[0]!;
    expect(symbol).toContain('<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m2 7 10 7 10-7"/>');
    expect(symbol).not.toContain("<circle");
  });
});

// TWEAK188: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("You were sent the link opens Share (TWEAK188)", () => {
  const linked = (card: Card) => card.element.querySelector<HTMLElement>(".card-front .poll-listed-because .card-foot-item")!;

  it("is a button, like a link, that shares the poll as the header's Share does", async () => {
    const card = await mountCard(false, { listedBecause: ["linked"] });
    const win = card.element.ownerDocument.defaultView as unknown as { SharePoll: { share: (pid: string, title: string) => void } };
    const shared: string[] = [];
    win.SharePoll = { share: (pid) => { shared.push(pid); } };
    const item = linked(card);
    expect(item.tagName).toBe("BUTTON");
    expect(item.classList.contains("card-foot-share")).toBe(true);
    // TWEAK189: only "Link" is underlined.
    expect(item.textContent).toBe("You opened the Link to this poll");
    expect(item.querySelector(".card-foot-link-text")!.textContent).toBe("Link");
    expect(item.querySelector("svg")).toBeNull();
    item.click();
    expect(shared).toEqual([card.pid]);
  });

  it("stays plain words while the poll cannot be shared", async () => {
    const card = await mountCard(false, { listedBecause: ["linked"], pollState: "EDITING" });
    expect(linked(card).tagName).toBe("SPAN");
    expect(card.element.querySelector(".card-front .poll-listed-because .card-foot-share")).toBeNull();
  });

  it("looks like the footer's link", () => {
    const css = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8");
    expect(css).toContain(".card-face .card-foot button.card-foot-share{ margin:0; padding:0; border:0; background:none; font:inherit; color:inherit; text-align:left; cursor:pointer; }");
  });
});

// TWEAK189: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("only Link underlined in You were sent the Link (TWEAK189)", () => {
  it("underlines Link alone while it opens Share, and keeps the capital in plain words", async () => {
    const card = await mountCard(false, { listedBecause: ["linked"] });
    const item = card.element.querySelector<HTMLElement>(".card-front .poll-listed-because .card-foot-share")!;
    expect(Array.from(item.childNodes).map((node) => node.textContent)).toEqual(["You opened the ", "Link", " to this poll"]);
    expect(item.querySelectorAll(".card-foot-link-text")).toHaveLength(1);
    card.applyPoll(poll({ listedBecause: ["linked"], pollState: "EDITING" }));
    const plain = card.element.querySelector<HTMLElement>(".card-front .poll-listed-because .card-foot-item")!;
    expect(plain.textContent).toBe("You opened the Link to this poll");
    expect(plain.querySelector(".card-foot-link-text")).toBeNull();
  });
});

// TWEAK190: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("the pencils level with their neighbours, and no bullet before Your poll's (TWEAK190)", () => {
  it("gives the title row's pencil the margin Share and Follow have", () => {
    const css = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8").replace(/\r\n/g, "\n");
    expect(css).toContain(".card-face .bookmark-btn,\n.card-face .share-btn,\n.card-face .maximize-btn,\n.card-face .poll-title-row .edit-poll-link{ margin:-6px -6px 0 0; }");
  });

  it("lets the pencil stand in for the bullet before Your poll", async () => {
    const card = await mountCard(false);
    const win = card.element.ownerDocument.defaultView as unknown as { Session?: { canCreatePolls?: () => boolean; getSession?: () => unknown } };
    win.Session = Object.assign(win.Session ?? {}, { canCreatePolls: () => true, getSession: () => null });
    card.applyPoll(poll({ ownPoll: true, listedBecause: ["created"] }));
    const yours = card.element.querySelector<HTMLElement>(".card-front .poll-totals .card-foot-link")!;
    expect(yours.classList.contains("has-icon-bullet")).toBe(true);
  });
});

// TWEAK217: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("Your poll at the right of the first column without Add your own choice (TWEAK217)", () => {
  it("stretches the first column over its track when the foot has no Add your own choice button", () => {
    const css = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8").replace(/\r\n/g, "\n");
    expect(css).toContain(".card-flip .card-face .card-foot:not(.has-add-own) .card-foot-start{ justify-self:stretch; }");
    // After TWEAK185's justify-self:start, which it overrides.
    expect(css.indexOf(".card-flip .card-face .card-foot:not(.has-add-own) .card-foot-start{ justify-self:stretch; }")).toBeGreaterThan(css.indexOf(".card-flip .card-face .card-foot-start{ justify-self:start;"));
  });
});

// TWEAK236: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("an Initialized poll's Voting Instructions (TWEAK236)", () => {
  async function mountOwn(overrides: object = {}) {
    home = await openStubbedHome({ scripts: ["discardDialog.js", "pollCard.js"], phone: false, phoneLayout: false });
    (home.window as unknown as { Session: object }).Session = { canCreatePolls: () => true, getSession: () => null, subscribe: () => () => {} };
    const grid = home.document.querySelector('.tab-panel[data-panel="trending"] .card-grid')!;
    const card = (home.window as unknown as { PollCard: { mount(el: Element, pid: string, opts: object): Card } }).PollCard.mount(grid, "pid-1", {
      isSignedIn: () => true,
      tab: "your-polls",
      choiceBounds: { minChoices: 2, maxChoices: 50, choiceLabelMax: 35 }
    });
    card.applyPoll(poll({ pollState: "INITIALIZED", pollVisibility: "Private Poll", pollSharingMode: "Anyone With The Link", ownPoll: true, ...overrides }));
    await home.settle();
    return card;
  }

  it("says first that it is not published, on a line of its own that leads to the pencil's page", async () => {
    const card = await mountOwn();
    // The card's own box holds the standing sentence only; the floating panel has every sentence.
    const standing = Array.from(card.element.querySelectorAll<HTMLElement>(".card-front .voting-instruction .voting-instruction-line"));
    expect(standing.map((line) => line.textContent)).toEqual(['Your Poll can not receive votes. It needs to "Go Live". Click here to finish setting up your poll.']);
    expect(standing[0]!.classList.contains("is-unpublished")).toBe(true);
    expect(standing[0]!.getAttribute("role")).toBe("link");
    expect(Array.from(standing[0]!.querySelectorAll(".voting-instruction-link-words")).map((el) => el.textContent)).toEqual(["Click here"]);
    expect(card.element.querySelector(".card-front .voting-instruction .voting-instruction-more:not([hidden])")).toBeNull();
    expect(card.element.querySelector<HTMLElement>(".card-front .voting-instruction")!.hidden).toBe(false);
    const lines = Array.from(card.element.querySelectorAll<HTMLElement>(".voting-instruction-float:not([hidden]) .voting-instruction-line"));
    expect(lines[0]!.textContent).toBe('Your Poll can not receive votes. It needs to "Go Live". Click here to finish setting up your poll.');
    // TWEAK237: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
    expect(Array.from(lines[0]!.querySelectorAll(".voting-instruction-link-words")).map((el) => el.textContent)).toEqual(["Click here"]);
    expect(lines[1]!.querySelector(".voting-instruction-link-words")).toBeNull();
    expect(lines[0]!.classList.contains("is-unpublished")).toBe(true);
    expect(lines[0]!.getAttribute("role")).toBe("link");
    expect(lines[1]!.textContent).toBe("This is a Private Poll: only those who have been sent the link may vote in or view this poll.");
    expect(lines[1]!.classList.contains("is-unpublished")).toBe(false);
  });

  it("opens its floating panel on its own, as one link, which its X closes", async () => {
    const card = await mountOwn();
    const float = card.element.querySelector<HTMLElement>(".voting-instruction-float")!;
    expect(float.hidden).toBe(false);
    expect(float.classList.contains("is-unpublished")).toBe(true);
    const pencil = card.element.querySelector<HTMLAnchorElement>(".card-front .edit-poll-link")!;
    let followed = 0;
    pencil.addEventListener("click", (event) => { followed++; event.preventDefault(); });
    float.querySelector<HTMLElement>(".voting-instruction-float-text")!.click();
    expect(followed).toBe(1);
    float.querySelector<HTMLElement>(".voting-instruction-float-close")!.click();
    expect(float.hidden).toBe(true);
  });

  it("puts the unpublished line on its own line in the sheet", () => {
    const m3 = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8");
    expect(m3).toContain(".card-face .voting-instruction-line.is-unpublished + .voting-instruction-line::before,");
    expect(m3).toContain("content:'\\A'; white-space:pre; }");
    expect(m3).toContain(".voting-instruction-link-words{ text-decoration:underline; }");
  });
});

describe("the grid foot's two buttons outside the phone layout", () => {
  it("take the narrower poll-label face and stay inside their columns, so Add your own choice does not run under Show all", () => {
    const css = readFileSync("src/public/pollCard-m3.css", "utf8");
    expect(css).toContain(
      ".card-flip:not(.maximized-card-flip) .card-face .card-foot :is(.add-own-btn, .more-row){ font-family:var(--crowdpoll-branding-poll-labels-font); max-width:100%; }"
    );
  });
});

describe("a grid foot with both buttons, outside the phone layout", () => {
  it("puts the buttons on a line of their own, Add your own choice at the left and Show all at the right, apart from the text's columns", () => {
    const css = readFileSync("src/public/pollCard-m3.css", "utf8");
    const wide = css.slice(css.indexOf("@media not all and (max-width: 640px){"));
    const both = ".card-flip:not(.maximized-card-flip) .card-face .card-foot.has-add-own.has-show-all";
    expect(wide).toContain(`${both}{ position:relative; padding-top:calc(var(--foot-button-height) + 4px); }`);
    expect(wide).toContain(`${both} :is(.add-own-btn, .more-row){ position:absolute; top:0; margin:0; }`);
    expect(wide).toContain(`${both} .add-own-btn{ left:0; }`);
    expect(wide).toContain(`${both} .more-row{ right:0; }`);
  });
});
