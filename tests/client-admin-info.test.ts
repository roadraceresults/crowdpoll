/**
 * POLL-ADMIN-IMPROVEMENTS U11 and U12: the info icons that replace the "What does this mean?" blocks, and the dialog
 * they open.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { makePoll, polls, voteHistory } from "./helpers/poll-fixtures.js";
import { openPage, type BrowserPage } from "./helpers/browser.js";
import type { Poll } from "../src/polls/store.js";

const ADMIN = "admin-info-icons@example.com";
let ctx: TestContext;
let cookie = "";
let page: BrowserPage | null = null;

beforeAll(async () => {
  ctx = await startTestContext({ ENV_ADMINS: ADMIN, ENV_POLL_ADMIN_PAGE_REFRESH_INTERVAL: "60000" });
  cookie = (await forgeSession(ctx, ADMIN)).cookie;
});
afterAll(async () => {
  page?.close();
  await ctx.stop();
});
beforeEach(async () => {
  page?.close();
  page = null;
  await polls(ctx).deleteMany({});
  await voteHistory(ctx).deleteMany({});
});

const PRIVATE = { pollVisibility: "Private Poll", pollSharingMode: "Anyone With The Link" } as const;

// TWEAK347: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Every help as lines, one paragraph each,
// in the wording now in the cards (some of it edited by the developer since the tests were written).
const WHO_HELP: Record<string, string[]> = {
  "Anyone you send the link to": [
    "Only people you send the link to will be able to vote in and view your poll.",
    "It will be listed only in the \"Private Polls Shared With You\" page for the people you share it with."
  ],
  "Only people you invite": [
    "An invitation email will be sent to the email addresses you enter, after the poll is Live.",
    "Nobody else will be able to vote in or view your poll.",
    "It will be listed only in the \"Private Polls Shared With You\" page.",
    "Nobody else will be able to vote in or view your poll."
  ],
  "Everyone on CrowdPoll": [
    "Anybody will be able to Search for your poll.",
    "Anybody will be able to view the results of your poll.",
    "Anybody will be able to vote in your poll."
  ]
};
const VOTERS_HELP = [
  "No: votes are anonymous.",
  "Voters can see how many votes each choice has received, but not who cast them.",
  "Yes: a list of the voters and which choice(s) they voted for, will be available on the Poll Details page."
];
const NOTES_HELP = [
  "You can give the voters guidance beyond just the basic site-wide instructions on how to cast a vote.",
  "Such as, why the poll was created or how the results will be used.",
  "You could also provide background information or where to find more details related to the topic.",
  "The Voting Notes appear on the Poll Details view."
];
const ORDER_BLOCKS = [
  ["modal-info-heading", "Results order"],
  ["", "The choices are displayed with the choices receiving the most votes at the top of the Poll card and the choices with the least votes at the bottom."],
  ["", "This order makes it clear which choices have the most votes by the order, as well as by the size of the bar. "],
  ["", "This is the default order."],
  ["", "Here are some examples of Results Order: "],
  ["modal-info-heading", "Order entered in Choices"], // TWEAK30: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
  ["", "The choices are displayed in the order you entered them."],
  ["", "This order makes sense when the Choices have a logical order, such as consecutive dates, or a sequence of numbers."],
  ["", "The size of the bar and the percentage label indicates which choices have the most votes."],
  ["", "Here are some examples of Order entered in Choices: "]
];
// TWEAK337: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The example lists, after each "Here are some examples".
const ORDER_EXAMPLES = [
  [["Netflix", "Amazon Prime Video", "Disney+", "Paramount+", "HBO Max", "Apple TV+"],
   ["U.S. Football", "Basketball", "Hockey", "Football/Soccer", "Rugby", "Golf", "Tennis"]],
  [["2020", "2021", "2022", "2023", "2024", "2025", "2026"],
   ["5 Stars", "4 Stars", "3 Stars", "2 Stars", "1 Star"],
   ["< $50,000", "$50,000-$100,000", "$100,000-$200,000", "$200,000-$500,000", "$500,000-$1,000,000", "> $1,000,000"]]
];
const ADD_CHOICES_HELP = [
  "No: only you set the choices. (the default)",
  "Yes: anyone who may vote on your poll can add a choice until voting ends, up to the most choices a poll may have.",
  "This is only available for Private polls."
];
const HOW_LABELS = ["One choice", "One or more choices", "Yes, as often as they like until voting ends", "No, their first vote is final"];
const HOW_HELP: Record<string, string[]> = { // TWEAK348: "select", never "pick".
  "How many choices may each voter select?": [
    "One choice: each voter may select exactly one of the choices.",
    "One or more choices: each voter may select one or more of the choices."
  ],
  "Can voters change their vote?": [
    "Yes: each voter may change their vote as often as they like until voting ends. Only their latest vote counts.",
    "No: a voter's first vote is final. A voter's first vote counts, and cannot be changed."
  ]
};
const WHEN_HELP: [string, string[]][] = [
  ["Poll starts immediately", ['Voting starts after "Go Live".', "On a public poll it starts once the poll has been reviewed."]],
  ["Poll starts on", ["Your poll waits until this date and time, then voting starts.", "Until then, anyone who opens it sees that voting has not started yet."]],
  ["Poll has no end date", ["Voting continues until you end it from its card."]],
  ["Poll ends on", ["Voting ends at this date and time.", "The results stay available after it ends."]],
  ["Time zone", ["Dates and times are in your time zone.", "Voters see them in their own."]]
];

async function open(): Promise<BrowserPage> {
  const p = await openPage(ctx, "admin.html", {
    cookie,
    url: "http://localhost/admin",
    scripts: ["m3-ripple.js", "app.js", "notesEditor.js", "discardDialog.js", "adminCard.js", "adminList.js"]
  });
  p.window.HTMLElement.prototype.scrollIntoView = () => {};
  page = p;
  return p;
}

const wizardCard = (p: BrowserPage) => p.document.querySelector<HTMLElement>(".poll-admin-card--new")!;
const heading = (p: BrowserPage) => wizardCard(p).querySelector(".wizard-panel-heading")!.textContent;
const icons = (p: BrowserPage) => Array.from(wizardCard(p).querySelectorAll<HTMLButtonElement>("button.wizard-info"));
const icon = (p: BrowserPage, label: string) => icons(p).find((b) => b.getAttribute("aria-label") === "Help: " + label);
const dialogs = (p: BrowserPage) => Array.from(p.document.querySelectorAll<HTMLElement>(".modal-backdrop > .modal[role=\"dialog\"]"));
const checkedState = (p: BrowserPage) => Array.from(wizardCard(p).querySelectorAll<HTMLInputElement>("input")).map((i) => i.checked);
const blocks = (p: BrowserPage) =>
  Array.from(dialogs(p)[0]!.querySelectorAll<HTMLElement>(".modal-text > p")).map((el) => [el.className, el.textContent]);

/** Seeds one published poll (its only row opens by itself), opens the wizard and goes to step `n`. */
async function step(n: number, overrides: Partial<Poll> = {}, voted = false): Promise<BrowserPage> {
  const poll = makePoll({ title: "Info poll", pollState: "OPEN", ...overrides });
  await polls(ctx).insertOne(poll);
  if (voted) await voteHistory(ctx).insertOne({ pid: poll._id, emailAddress: "v@example.com", userName: "v", choiceIds: ["c1"], votedAt: new Date() });
  const p = await open();
  await p.settle(100);
  p.document.querySelector<HTMLElement>("#pollList .poll-admin-card .card-readonly .wizard-summary-link")!.click();
  await p.settle(150);
  await goTo(p, n);
  return p;
}

async function goTo(p: BrowserPage, n: number) {
  wizardCard(p).querySelectorAll<HTMLElement>(".wizard-step")[n - 1]!.querySelector<HTMLButtonElement>("button")!.click();
  await p.settle(50);
  expect(heading(p)).toMatch(new RegExp(`^Step ${n} `));
}

async function press(p: BrowserPage, label: string) {
  icon(p, label)!.click();
  await p.settle();
}

function isDirty(p: BrowserPage): Promise<boolean> {
  const cancel = Array.from(wizardCard(p).querySelectorAll<HTMLButtonElement>(".wizard-footer button")).find((b) => b.textContent === "Cancel")!;
  cancel.click();
  return p.settle().then(() => {
    const asked = p.document.querySelector<HTMLElement>('.modal[role="alertdialog"]');
    if (asked) asked.querySelector<HTMLButtonElement>(".modal-keep")!.click();
    return asked !== null;
  });
}

describe("U11: the icons", () => {
  it("leaves no What does this mean? on any step", async () => {
    const p = await step(1, PRIVATE);
    for (const n of [1, 2, 3, 4, 5, 6]) {
      await goTo(p, n);
      expect(wizardCard(p).querySelector("details.wizard-help"), `step ${n}`).toBeNull();
      expect(wizardCard(p).textContent, `step ${n}`).not.toContain("What does this mean?");
    }
  });

  const TABLE: [number, string[]][] = [
    // TWEAK349: the voters setting sits in the chosen answer's own section, under "Anyone you send the link to".
    [1, ["Anyone you send the link to", "Users can see who voted for what", "Only people you invite", "Everyone on CrowdPoll"]],
    [2, ["Voting Notes"]], // TWEAK279
    // TWEAK343: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. One icon after each radio's label, none on the headings.
    [3, ["Results order", "Order entered above", "Voters may add choices: Yes", "Voters may add choices: No"]],
    [5, ["One choice", "One or more choices", "Yes, as often as they like until voting ends", "No, their first vote is final"]],
    [6, ["When does voting start?", "When does voting end?", "Time zone"]]
  ];

  it("puts one icon, outside any label, beside each label of a private poll's steps", async () => {
    const p = await step(1, PRIVATE);
    for (const [n, labels] of TABLE) {
      await goTo(p, n);
      expect(icons(p).map((b) => b.getAttribute("aria-label")), `step ${n}`).toEqual(labels.map((l) => "Help: " + l));
      for (const button of icons(p)) {
        expect(button.closest("label"), button.getAttribute("aria-label")!).toBeNull();
        expect(button.type).toBe("button");
        // TWEAK334: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. A filled "?" titled Help.
        expect(button.title).toBe("Help");
        expect(button.querySelector("svg circle.wizard-info-disc")).not.toBeNull();
        expect(button.querySelector("svg path.wizard-info-mark")).not.toBeNull();
      }
    }
  });

  it("leaves out the two private-only icons on a public poll", async () => {
    const p = await step(1);
    expect(icon(p, "Users can see who voted for what")).toBeUndefined();
    expect(icon(p, "Everyone on CrowdPoll")).toBeDefined();
    await goTo(p, 3);
    expect(icon(p, "Voters may add choices")).toBeUndefined();
  });

  it("changes no control and leaves the wizard unchanged when pressed", async () => {
    const p = await step(5, PRIVATE);
    const before = checkedState(p);
    await press(p, "One or more choices");
    dialogs(p)[0]!.querySelector<HTMLButtonElement>("button")!.click();
    await p.settle();
    expect(checkedState(p)).toEqual(before);
    expect(await isDirty(p)).toBe(false);
  });

  it("still switches a row's control from its label and its support line", async () => {
    const p = await step(5, PRIVATE);
    const radio = (value: string) => wizardCard(p).querySelector<HTMLInputElement>(`input[name^="mutable-"][value="${value}"]`)!;
    const [from, to] = radio("change").checked ? ["change", "final"] : ["final", "change"];
    radio(to).closest(".m3-radio-item")!.querySelector<HTMLElement>(".m3-radio-label")!.click();
    await p.settle();
    expect(radio(to).checked).toBe(true);
    radio(from).closest(".m3-radio-item")!.querySelector<HTMLElement>(".m3-radio-support")!.click();
    await p.settle();
    expect(radio(from).checked).toBe(true);
  });

  it("keeps the icon of a locked row usable", async () => {
    const p = await step(1, {}, true);
    const publicRow = wizardCard(p).querySelector('input[value="public"]')!.closest(".m3-radio-item")!;
    expect(publicRow.classList.contains("is-disabled")).toBe(true);
    const button = publicRow.querySelector<HTMLButtonElement>("button.wizard-info")!;
    expect(button.disabled).toBe(false);
    button.click();
    await p.settle();
    expect(dialogs(p).length).toBe(1);
  });
});

describe("U12: the dialog", () => {
  // TWEAK347: a heading, then one paragraph per line.
  const whoBlocks = (entries: [string, string[]][]) =>
    entries.flatMap(([title, lines]) => [["modal-info-heading", title], ...lines.map((text) => ["", text])]);

  it("gives every Who icon one dialog, the voters entry included on a private poll", async () => {
    const p = await step(1, PRIVATE);
    const entries: [string, string[]][] = [...Object.entries(WHO_HELP), ["Users can see who voted for what", VOTERS_HELP]];
    for (const [label] of entries) {
      await press(p, label);
      const box = dialogs(p)[0]!;
      expect(box.getAttribute("aria-modal")).toBe("true");
      expect(box.querySelector(".modal-headline")!.textContent).toBe("Who can vote");
      expect(blocks(p)).toEqual(whoBlocks(entries));
      box.querySelector<HTMLButtonElement>("button")!.click();
      await p.settle();
    }
  });

  it("leaves the voters entry out of a public poll's Who dialog", async () => {
    const p = await step(1);
    for (const label of Object.keys(WHO_HELP)) {
      await press(p, label);
      expect(dialogs(p)[0]!.querySelector(".modal-headline")!.textContent).toBe("Who can vote");
      expect(blocks(p)).toEqual(whoBlocks(Object.entries(WHO_HELP)));
      dialogs(p)[0]!.querySelector<HTMLButtonElement>("button")!.click();
      await p.settle();
    }
  });

  const escape = async (p: BrowserPage) => {
    p.document.dispatchEvent(new p.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await p.settle();
  };
  const orderBlocks = ORDER_BLOCKS;

  it("shows the Notes text", async () => {
    const p = await step(2, PRIVATE);
    await press(p, "Voting Notes");
    expect(dialogs(p)[0]!.querySelector(".modal-headline")!.textContent).toBe("Voting Notes");
    expect(blocks(p)).toEqual(NOTES_HELP.map((text) => ["", text])); // TWEAK347
  });

  it("gives every Choices icon one dialog, the add-choices entry included on a private poll", async () => {
    const p = await step(3, PRIVATE);
    for (const label of ["Results order", "Order entered above", "Voters may add choices: Yes", "Voters may add choices: No"]) { // TWEAK343
      await press(p, label);
      expect(dialogs(p)[0]!.querySelector(".modal-headline")!.textContent).toBe("Choices");
      expect(blocks(p)).toEqual([...orderBlocks, ["modal-info-heading", "Voters may add choices"], ...ADD_CHOICES_HELP.map((t) => ["", t])]); // TWEAK337
      await escape(p);
    }
  });

  it("leaves the add-choices entry out of a public poll's Choices dialog", async () => {
    const p = await step(3);
    await press(p, "Results order"); // TWEAK343
    expect(dialogs(p)[0]!.querySelector(".modal-headline")!.textContent).toBe("What order are the Choices displayed on the Poll Card?"); // TWEAK333, TWEAK340
    expect(blocks(p)).toEqual(orderBlocks);
    // TWEAK337: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
    const rows = Array.from(dialogs(p)[0]!.querySelectorAll<HTMLElement>(".modal-text > .modal-info-examples"));
    expect(rows.map((row) => Array.from(row.querySelectorAll("ul.modal-info-example"))
      .map((ul) => Array.from(ul.querySelectorAll("li")).map((li) => li.textContent)))).toEqual(ORDER_EXAMPLES);
    expect(rows[0]!.previousElementSibling!.textContent).toBe("Here are some examples of Results Order: "); // TWEAK347
    expect(rows[1]!.previousElementSibling!.textContent).toBe("Here are some examples of Order entered in Choices: ");
  });

  it("says select, never pick, in Step 5 and its help (TWEAK348)", async () => {
    const p = await step(5, PRIVATE);
    const body = wizardCard(p).textContent!;
    expect(body).toContain("How many choices can each voter select?");
    expect(body).toContain("Voters select a single choice.");
    expect(body).not.toMatch(/\bpicks?\b/i);
    await press(p, "One choice");
    expect(dialogs(p)[0]!.textContent).not.toMatch(/\bpicks?\b/i);
    await escape(p);
  });

  it("gives every How icon one dialog of the two questions' help", async () => {
    const p = await step(5, PRIVATE);
    for (const label of HOW_LABELS) {
      await press(p, label);
      expect(dialogs(p)[0]!.querySelector(".modal-headline")!.textContent).toBe("How to vote");
      expect(blocks(p)).toEqual(whoBlocks(Object.entries(HOW_HELP)));
      await escape(p);
    }
  });

  it("gives the three When icons one dialog of five entries", async () => {
    const p = await step(6);
    for (const label of ["When does voting start?", "When does voting end?", "Time zone"]) {
      await press(p, label);
      expect(dialogs(p)[0]!.querySelector(".modal-headline")!.textContent).toBe("When to vote");
      expect(blocks(p)).toEqual(whoBlocks(WHEN_HELP)); // TWEAK347
      p.document.dispatchEvent(new p.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      await p.settle();
    }
  });

  it("has one Close button with the focus, keeps the focus there, and closes by Close, Escape or the backdrop", async () => {
    const p = await step(5);
    const opener = icon(p, "One choice")!;
    for (const how of ["close", "escape", "backdrop"]) {
      opener.focus();
      opener.click();
      await p.settle();
      expect(dialogs(p).length).toBe(1);
      const buttons = Array.from(dialogs(p)[0]!.querySelectorAll("button"));
      expect(buttons.map((b) => b.textContent)).toEqual(["Close"]);
      expect(p.document.activeElement).toBe(buttons[0]);
      for (const shiftKey of [false, true]) {
        p.document.dispatchEvent(new p.window.KeyboardEvent("keydown", { key: "Tab", shiftKey, bubbles: true }));
        expect(p.document.activeElement).toBe(buttons[0]);
      }
      opener.click();
      await p.settle();
      expect(dialogs(p).length).toBe(1);

      if (how === "close") buttons[0]!.click();
      if (how === "escape") p.document.dispatchEvent(new p.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      if (how === "backdrop") p.document.querySelector<HTMLElement>(".modal-backdrop")!.click();
      await p.settle();
      expect(dialogs(p).length, how).toBe(0);
      expect(p.document.activeElement, how).toBe(opener);
    }
    expect(await isDirty(p)).toBe(false);
  });

  it("sets its text as text", async () => {
    const p = await open();
    await p.settle(100);
    (p.window as unknown as { AdminCard: { showInfo(title: string, blocks: { heading?: string; text: string }[]): void } }).AdminCard.showInfo(
      "<b>Title</b>",
      [{ heading: "<i>h</i>", text: "<b>bold</b>" }]
    );
    await p.settle();
    const box = dialogs(p)[0]!;
    expect(box.querySelector(".modal-headline")!.textContent).toBe("<b>Title</b>");
    expect(box.querySelector("b, i")).toBeNull();
    expect(blocks(p)).toEqual([["modal-info-heading", "<i>h</i>"], ["", "<b>bold</b>"]]);
  });
});

describe("U14: wording", () => {
  const COLORS_HELP = "Optional. Leave a choice on Automatic and an appropriate color is automatically assigned.";
  const LINE_GRAPH_ON = "Yes: the line graph is shown on the Poll Details view."; // TWEAK329; TWEAK08: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.

  it("says how Automatic colors are assigned when the colors are set by hand", async () => {
    const p = await step(4, { choices: [{ id: "c1", label: "Red", position: 0, color: "#ec0606" }] });
    expect(wizardCard(p).querySelector(".wizard-colors-help")!.textContent).toBe(COLORS_HELP);
  });

  it("says where the line graph is drawn, to an administrator with the line graph on", async () => {
    const p = await step(4, { lineGraphEnabled: true });
    // TWEAK329: the switch is a Yes / No radio pair; the checked radio's line says it.
    const group = wizardCard(p).querySelector<HTMLElement>(".m3-yesno--line-graph")!;
    expect(group.querySelector(".m3-yesno-label")!.textContent).toBe("Show the line graph");
    expect(group.querySelector("input:checked")!.closest(".m3-radio-item")!.querySelector(".m3-radio-label")!.textContent).toBe(LINE_GRAPH_ON);
  });

  it("leaves neither replaced sentence in any file of src/public", () => {
    const dir = path.join(process.cwd(), "src", "public");
    for (const name of readdirSync(dir, { recursive: true }) as string[]) {
      const file = path.join(dir, name);
      if (!statSync(file).isFile() || !/\.(js|html|css)$/.test(name)) continue;
      const text = readFileSync(file, "utf8");
      expect(text, name).not.toContain("Leave a choice on Automatic to color it for you.");
      expect(text, name).not.toContain("drawn beside the poll when it is maximized.");
    }
  });
});

// TWEAK09: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The developer's heading style, on both cards' sheets.
describe("the info dialog's headings (TWEAK09)", () => {
  it("are Title Medium at weight 900 in on-surface on the admin and the manage card", () => {
    for (const sheet of ["admin-card-m3.css", "manage-card-m3.css"]) {
      const css = readFileSync(path.join(process.cwd(), "src/public", sheet), "utf8");
      const rule = css.match(/\n\.modal--info \.modal-text \.modal-info-heading\{([^}]*)\}/)![1];
      for (const d of ["margin-bottom:2px;", "color:var(--md-sys-color-on-surface);", "font-size:var(--md-sys-typescale-title-medium-size);",
        "font-weight:900;", "line-height:var(--md-sys-typescale-title-medium-line-height);", "letter-spacing:var(--md-sys-typescale-title-medium-tracking);"]) {
        expect(rule, `${sheet}: ${d}`).toContain(d);
      }
    }
  });
});
