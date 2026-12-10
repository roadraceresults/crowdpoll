/**
 * Shipped client assets: the markup and rules that presentation work depends
 * on, guarded automatically because they are the specific edits a future
 * change is most likely to undo.
 *
 * Named for 008-POLL-CARD-BACK-SIDE VM-002 (contracts/ui-contracts.md C5),
 * which is where it started -- that fix is a presentation change, so its
 * geometry is verified manually via quickstart.md. It has since grown to cover
 * any served asset whose content is load-bearing: 013 adds the session
 * transport identifiers in app.js and the stylesheet migration.
 *
 * Assets come from express.static (src/server.ts), so they are fetched over
 * HTTP here rather than read off disk, which also proves they are actually
 * being served.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { startTestContext, type TestContext } from "./helpers/setup.js";
import { POLL_VISIBILITIES } from "../src/polls/store.js";

let ctx: TestContext;

beforeAll(async () => {
  ctx = await startTestContext();
});
afterAll(async () => {
  await ctx.stop();
});

/**
 * 013 FR-012/FR-016: the cross-window transport is two identifiers — a channel
 * name and a fallback key. Renaming either silently stops windows from hearing
 * one another, with nothing else failing, so they are pinned here.
 */
describe("app.js session transport (013 FR-012/FR-016)", () => {
  it("serves the auth-state channel name and the fallback key", async () => {
    const res = await request(ctx.app).get("/app.js");
    expect(res.status).toBe(200);
    expect(res.text).toContain("auth-state");
    expect(res.text).toContain("authStateChangedAt");
  });

  it("carries no timer for session refresh (FR-011)", async () => {
    const res = await request(ctx.app).get("/app.js");
    // Re-checks are event-driven: load, visibilitychange, persisted pageshow,
    // and the page's own PATCH. A polling interval would be a regression.
    expect(res.text).toContain("visibilitychange");
    expect(res.text).toContain("pageshow");
  });
});

/**
 * 013 D2 / research R3: the three card pages stop loading styles.css and take
 * index.html's stylesheet set. Nothing element-level moves into site.css --
 * site.css:339 records that failing once already, when a `button` rule crushed
 * the card's .icon-btn svg -- so the promoted rules are scoped to the shell.
 */
describe("013 stylesheet migration (D2, research R3)", () => {
  it("site.css carries the promoted .error rule", async () => {
    const res = await request(ctx.app).get("/site.css");
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/\.error\s*\{\s*color/);
  });

  it("styles.css no longer carries main.narrow", async () => {
    const res = await request(ctx.app).get("/styles.css");
    expect(res.status).toBe(200);
    // Used by exactly the three pages this feature rebuilds and by nothing
    // else, so after the rebuild it matches nothing anywhere in the app.
    expect(res.text).not.toContain("main.narrow");
  });

  it("the three card pages no longer link styles.css", async () => {
    // /profile redirects a guest that carries no verification result, which is
    // the guard working; the result form is how a guest legitimately reaches it.
    for (const page of ["/login", "/create-account", "/profile?changed=1"]) {
      const res = await request(ctx.app).get(page);
      expect(res.status).toBe(200);
      expect(res.text).not.toContain("/styles.css");
      expect(res.text).toContain("/pollCard.css");
      expect(res.text).toContain("/site.css");
    }
  });

  it("the promoted field rules are scoped to the shell, not bare element selectors", async () => {
    const res = await request(ctx.app).get("/site.css");
    expect(res.text).toContain(".card-shell-body form");
    expect(res.text).toContain(".card-shell-body label");
    // A bare `button {` rule in site.css is the regression this guards.
    expect(res.text).not.toMatch(/^button\s*\{/m);
  });
});

describe("site.css poll card rules (008 FR-001/FR-002)", () => {
  it("keeps the [hidden] override that stops the closed message rendering on open polls", async () => {
    const res = await request(ctx.app).get("/site.css");
    expect(res.status).toBe(200);
    // research.md R1: .poll-closed-message sets display:flex, which beats the
    // UA stylesheet's [hidden]{display:none}. Without this override both
    // closed-message elements render on every card and the voting side's
    // choices region loses half its space to an invisible sibling.
    expect(res.text).toContain(".poll-closed-message[hidden]");
  });
  it("sets the front's foot notes in italics; the voting face has none (TWEAK70)", async () => {
    const res = await request(ctx.app).get("/site.css");
    expect(res.text).toMatch(/\.poll-voted,\s*\.poll-vote-notice,\s*\.poll-listed-because\{[^}]*font-style:italic;/);
    expect(res.text).toContain(".poll-listed-because[hidden]{ display:none; }");
    const m3 = await request(ctx.app).get("/pollCard-m3.css");
    expect(m3.text).toMatch(/\.card-face \.poll-vote-notice,\s*\.card-face \.poll-listed-because\{ color:var\(--md-sys-color-outline\); \}/);
    // TWEAK87, TWEAK168: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Only the foot's bullets stand upright.
    expect(m3.text.replace(/[^{}]*::before\{[^}]*\}/g, "")).not.toMatch(/font-style:normal/);
    for (const sheet of [res.text, m3.text]) {
      expect(sheet).not.toContain("poll-anonymous");
      expect(sheet).not.toContain("poll-ballot-rules");
    }
  });
  it("has no ballot hint line, and sets the front's foot in the card's text colour in both schemes", async () => {
    const m3 = (await request(ctx.app).get("/pollCard-m3.css")).text;
    expect(m3).not.toContain("multi-help");
    expect(m3).not.toContain(".card-back .card-foot");
    const foot = ["poll-totals", "poll-not-yet-voted", "poll-voted", "poll-vote-notice", "poll-listed-because"]
      .map((name) => ".card-face .card-foot ." + name).join(",\n");
    expect(m3.replace(/\r\n/g, "\n")).toContain(foot + "{ color:var(--md-sys-color-on-surface); }");
    expect(m3).not.toContain(':root:not([data-theme="dark"]) .card-face .card-foot');
    const tokens = (await request(ctx.app).get("/m3-tokens.css")).text;
    expect(tokens).toContain("--choice-unselected:var(--crowdpoll-green-5-percent);");
  });
});

describe("pollCard.js card template (008 FR-004)", () => {
  // TWEAK70: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The voting face has no foot.
  it("renders the participation count on the front only", async () => {
    const res = await request(ctx.app).get("/pollCard.js");
    expect(res.status).toBe(200);
    // Counts the markup form, NOT the bare string "poll-totals", which also occurs in selectors and comments.
    expect(res.text.match(/class="poll-totals"/g)).toHaveLength(1);
  });

  it("carries the ballot's width sizers on its own Cast labels", async () => {
    const res = await request(ctx.app).get("/pollCard.js");
    expect(res.text).toContain("btn-vote-sizer");
    expect(res.text).not.toContain("WIDTH_SETTING_LABELS");
    expect(res.text).toContain("BALLOT_WIDTH_LABELS = { single: 'Cast this vote', multiple: 'Cast these votes', removal: 'Remove these votes' }");
  });

  it("gives the ballot's Cast button a label span and two sizers, and the front no Cast Your Vote", async () => {
    const res = await request(ctx.app).get("/pollCard.js");
    const sizer = '<span class="btn-vote-sizer" aria-hidden="true"></span>';
    expect(res.text).toContain(`submit-vote-btn" type="button" disabled><span class="btn-vote-label">Cast this vote</span>${sizer}${sizer}</button>`);
    expect(res.text).not.toContain("Cast Your Vote");
    expect(res.text).not.toMatch(/[" ]vote-btn[" ]/);
  });

  it("starts the front action row with Live Results and ends the back one with the flip-back button", async () => {
    const res = await request(ctx.app).get("/pollCard.js");
    const [front, back] = Array.from(res.text.matchAll(/<div class="actions">([\s\S]*?)\n\s*<\/div>/g)).map((m) => m[1]!.replace(/<!--[\s\S]*?-->/g, ""));
    expect(front!.trim()).toMatch(/^<a class="live-link"/);
    const buttons = Array.from(back!.matchAll(/<button class="([^"]*)"/g)).map((m) => m[1]);
    expect(buttons[buttons.length - 1]).toBe("icon-btn back-btn");
  });

  it("serves the add-your-own panel's sheet, with no field row left (TWEAK116)", async () => {
    const addOwn = (await request(ctx.app).get("/add-own-m3.css")).text;
    expect(addOwn).toContain(".add-own-field{");
    expect(addOwn).not.toContain("add-own-item");
    const phone = (await request(ctx.app).get("/phone-card-m3.css")).text;
    expect(phone).not.toContain("add-own-item");
  });
});

describe("site.css button sizing", () => {
  it("stacks the Cast label and its sizers in one grid cell", async () => {
    const res = await request(ctx.app).get("/site.css");
    expect(res.text).toContain(".btn-vote-sizer");
    // .btn-primary sets display:flex, and a row flex container sizes to the SUM of its items: a sizer
    // laid out beside the label would make the button about twice as wide as the sizers ask.
    expect(res.text).toContain(".submit-vote-btn > *");
    expect(res.text).not.toContain(".vote-btn");
  });

  it("leaves the width to the sizers: the visible label of each primary button takes none of its own", async () => {
    const res = await request(ctx.app).get("/site.css");
    expect(res.text).toContain(".submit-vote-btn > .btn-vote-label, .top-submit-btn > .btn-vote-label{ width:0; min-width:100%; }");
  });

  it("keeps Live Results at the right of the front action row", async () => {
    const res = await request(ctx.app).get("/site.css");
    expect(res.text).toContain(".card-front .actions .live-link{ margin-left:auto; }");
  });

  it("styles the vote notice as the foot's status text, beside the count", async () => {
    const res = await request(ctx.app).get("/site.css");
    expect(res.text).toMatch(/\.poll-voted,\n\.poll-vote-notice\{ flex:0 0 auto; margin-left:auto; \}/);
    expect(res.text).not.toContain(".poll-vote-notice{\n  color:");
  });

  it("stacks the back and top Cast buttons' labels and sizers the same way", async () => {
    const res = await request(ctx.app).get("/site.css");
    expect(res.text).toContain(".submit-vote-btn, .top-submit-btn{ display:grid;");
    expect(res.text).toContain(".submit-vote-btn > *, .top-submit-btn > *{ grid-area:1 / 1; }");
  });
});

/**
 * The colour constants the served asset must carry. The colours as rendered --
 * each bar's fill, its text's contrast, the Yes/No tint and the in-place reorder
 * -- are checked in client-bar-colours.test.ts.
 */
describe("tabs.css hides a tab's grid while one of its cards is maximized", () => {
  it("overrides the grid's display for the hidden attribute", async () => {
    const res = await request(ctx.app).get("/tabs.css");
    expect(res.status).toBe(200);
    expect(res.text).toContain(".card-grid[hidden]{ display:none; }");
  });
});

describe("site.css draws the Maximize icon's states", () => {
  it("colours the icon #202020, with a hover and focus background, a focus ring and a darker mouse-down", async () => {
    const res = await request(ctx.app).get("/site.css");
    expect(res.status).toBe(200);
    expect(res.text).toContain("color:#202020;");
    expect(res.text).toContain(".maximize-btn:hover{ background:rgba(0,0,0,0.06); }");
    expect(res.text).toContain(".maximize-btn:focus-visible{");
    expect(res.text).toContain(".maximize-btn:active{ background:rgba(0,0,0,0.12); }");
    expect(res.text).toContain(".maximize-btn svg[hidden]{ display:none; }");
  });
});

describe("pollCard.js choice colours", () => {
  it("ships both semantic colours", async () => {
    const res = await request(ctx.app).get("/pollCard.js");
    expect(res.status).toBe(200);
    expect(res.text).toContain("SEMANTIC_AFFIRMATIVE_COLOR = '#006120'");
    expect(res.text).toContain("SEMANTIC_NEGATIVE_COLOR = '#EC0606'");
  });

  it("matches whole words only, with no g flag on either rule", async () => {
    const res = await request(ctx.app).get("/pollCard.js");
    // The letters-only boundary (start or a non-letter before, no letter after) keeps "correct" inside "Incorrect"
    // from matching, while still matching "Agree2"/"yes_please"/"No1" (FR-004,
    // amended 2026-08-19 -- see research.md R3; no lookbehind, which iOS before 16.4 cannot parse). The g flag would retain
    // lastIndex across .test() calls and make results order-dependent.
    expect(res.text).toContain("/(?:^|[^a-z])(?:yes|true|correct|agree|yay|approve|approved|approval|support|favor|favour|accept|yeah|yep|aye)(?![a-z])/i");
    expect(res.text).toContain("/(?:^|[^a-z])(?:no|false|incorrect|disagree|nay|disapprove|disapproved|disapproval|oppose|against|reject|nah)(?![a-z])/i");
  });

  it("draws results from the fifteen base palette colours, in order", async () => {
    const res = await request(ctx.app).get("/pollCard.js");
    const block = res.text.slice(res.text.indexOf("RESULTS_PALETTE_ENTRIES = ["));
    const entries = Array.from(block.slice(0, block.indexOf("];")).matchAll(/name:\s*["']([a-z]+)["'],\s*hex:\s*["'](#[0-9A-Fa-f]{6})["']/g), (m) => `${m[2]} ${m[1]}`);
    // TWEAK91: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. olivedrab #387000 in darkcyan's place, after peru.
    expect(entries).toEqual([
      "#880015 maroon", "#0808FD blue", "#1A539E darkslateblue", "#0579C7 cornflowerblue",
      "#B045B0 mediumorchid", "#000000 black", "#404040 darkslategray", "#757575 gray", "#007A7E teal",
      "#7B7924 olive", "#C75000 chocolate", "#AB6621 peru", "#387000 olivedrab", "#800080 purple", "#C74389 mediumvioletred"
    ]);
  });

  it("expands the base list to one palette colour per allowed choice, never repeating a neighbour (FR-008, FIX03)", async () => {
    const res = await request(ctx.app).get("/pollCard.js");
    const block = res.text.slice(res.text.indexOf("RESULTS_PALETTE_ENTRIES = ["));
    const base = block.slice(0, block.indexOf("];")).match(/hex:\s*["']#[0-9A-Fa-f]{6}["']/g) ?? [];
    expect(base.length).toBeGreaterThan(1);
    const expand = new Function(
      `${res.text.slice(res.text.indexOf("function expandPalette"), res.text.indexOf("const RESULTS_COLOR_PALETTE"))}; return expandPalette;`
    )() as (list: string[], count: number) => string[];
    const list = base.map((_, i) => `c${i}`);
    // The palette holding as many colours as a poll may have choices is what
    // makes the wraparound in assignResultColors unreachable. The count is
    // ENV_MAX_CHOICES, so raising it grows the palette instead of recycling.
    for (const count of [ctx.config.maxChoices, 60, list.length + 1, 2 * list.length + 1, 3 * list.length + 1]) {
      const out = expand(list, count);
      expect(out.length).toBeGreaterThanOrEqual(count);
      expect(out.every((c, i) => c !== out[(i + 1) % out.length])).toBe(true);
    }
    expect(expand(list, 60)).toHaveLength(60);
  });

  // semanticColorFor and the lists above it, run exactly as shipped.
  async function servedSemanticColorFor(): Promise<(label: unknown) => string | null> {
    const text = (await request(ctx.app).get("/pollCard.js")).text;
    // From the palette list: the semantic colours now sit above code that reads it.
    const start = text.indexOf("const RESULTS_PALETTE_ENTRIES = [");
    const end = text.indexOf("\n}\n", text.indexOf("function semanticColorFor")) + 3;
    return new Function(`${text.slice(start, end)}; return semanticColorFor;`)() as (label: unknown) => string | null;
  }

  const GREEN = "#006120";
  const RED = "#EC0606";

  it("keeps the colour of every label that holds no new word (SC-002)", async () => {
    const colorFor = await servedSemanticColorFor();
    const expected: [string, string | null][] = [
      ["Yes", GREEN], ["Agree", GREEN], ["Y", GREEN], ["yup", GREEN],
      ["No", RED], ["Disagree", RED], ["N", RED], ["nope", RED],
      ["Yes and no", GREEN], ["Opinion: no", RED],
      ["Not sure", null], ["Maybe", null], ["Vote for Alice", null], ["I like it", null], ["OK", null],
      ["Approves", null], ["Approving", null], ["Agreed", null],
      ["Unsupported", null], ["Unacceptable", null], ["", null]
    ];
    for (const [label, color] of expected) expect([label, colorFor(label)]).toEqual([label, color]);
  });

  it("colours approve and disapprove answers green and red (US1)", async () => {
    const colorFor = await servedSemanticColorFor();
    const expected: [string, string | null][] = [
      ["Approve", GREEN], ["Strongly approve", GREEN], ["Approved", GREEN], ["Approval rating up", GREEN],
      ["Approve2", GREEN], ["APPROVE", GREEN],
      ["Disapprove", RED], ["Somewhat disapprove", RED], ["Disapproved", RED], ["Disapproval", RED]
    ];
    for (const [label, color] of expected) expect([label, colorFor(label)]).toEqual([label, color]);
  });

  it("colours the other common scale words green and red (US2)", async () => {
    const colorFor = await servedSemanticColorFor();
    const expected: [string, string | null][] = [
      ["Strongly support", GREEN], ["In favor", GREEN], ["In favour", GREEN], ["Accept", GREEN],
      ["Yeah", GREEN], ["Yep", GREEN], ["Aye", GREEN], ["support_it", GREEN], ["Customer support", GREEN],
      ["Oppose", RED], ["Against", RED], ["Reject", RED], ["Nah", RED]
    ];
    for (const [label, color] of expected) expect([label, colorFor(label)]).toEqual([label, color]);
  });

  it("leaves neutral middle answers to the palette, even beside a yes or no word (US3)", async () => {
    const res = await request(ctx.app).get("/pollCard.js");
    expect(res.text).toContain("/(?:^|[^a-z])(?:neither|neutral|undecided|unsure|no +opinion|no +preference|don['’]t +know|do +not +know)(?![a-z])/i");
    const colorFor = await servedSemanticColorFor();
    const neutral = [
      "Neither agree nor disagree", "Neither approve nor disapprove", "No opinion", "No  opinion", "No preference",
      "Neutral", "Undecided", "Unsure", "Don't know", "Don’t know", "Do not know", "NEUTRAL"
    ];
    for (const label of neutral) expect([label, colorFor(label)]).toEqual([label, null]);
  });
});

describe("site.css fill boundary (009 FR-012)", () => {
  it("draws a trailing edge on the result fill", async () => {
    const res = await request(ctx.app).get("/site.css");
    // FR-012: #43F781 reaches only 1.06:1 against the track (#DDE1D6), so the
    // fill/track boundary -- which is what conveys the percentage -- would rely
    // on hue alone, exactly the cue red-green colour deficiency removes. The
    // edge restores it at >= 3.91:1 independently of fill colour.
    expect(res.text).toContain("inset -2px 0 0 rgba(0,0,0,0.55)");
  });
});

/**
 * 012 T064 (US5, FR-039): the poll list's icons are hand-authored inline SVG,
 * defined once per page as <symbol> and referenced per row with <use>. No icon
 * library is a dependency of this project — Font Awesome is named in the source
 * requirements only as a visual reference.
 *
 * A <use> whose target id is missing renders *nothing at all*, silently, so the
 * two halves have to be checked against each other rather than separately.
 */
describe("Admin list icons are self-hosted SVG symbols (012 FR-039)", () => {
  // No pen: the Settings Summary's links open the editor.
  const SYMBOLS = ["icon-copy", "icon-link", "icon-trash"];

  // admin.html is served behind the admin gate rather than as a static file, so the
  // markup is read from disk — the same way the other page-shape tests read it.
  const page = readFileSync("src/public/admin.html", "utf8");

  it("defines every symbol the card references, and references every one it defines", async () => {
    const script = await request(ctx.app).get("/adminCard.js");
    expect(script.status).toBe(200);

    for (const id of SYMBOLS) {
      expect(page, `<symbol id="${id}"> missing from admin.html`).toContain(`id="${id}"`);
      expect(script.text, `${id} never referenced by adminCard.js`).toContain(`"${id}"`);
    }

    // Nothing references a symbol that does not exist.
    const referenced = [...script.text.matchAll(/"(icon-[a-z]+)"/g)].map((m) => m[1]!);
    for (const id of new Set(referenced)) {
      expect(SYMBOLS, `adminCard.js references an undefined symbol: ${id}`).toContain(id);
    }
  });

  it("pulls in no icon library", () => {
    expect(page).not.toMatch(/font-?awesome/i);
    expect(page).not.toMatch(/fa-solid|fa-copy|fa-trash/);
  });

  it("gives every icon control a tooltip naming its action and its poll", async () => {
    const script = await request(ctx.app).get("/adminCard.js");
    // 014 FR-046: the name identifies the action AND which poll it acts on, so a
    // control reached out of visual context is unambiguous. The icon and the menu
    // item build their label from the same expression, so the two affordances
    // cannot describe the same action differently.
    // TWEAK203: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
    for (const label of ["Duplicate This Poll: ", "Copy Link To This Poll: ", "Delete This Poll: "]) {
      expect(script.text, label).toContain(`"${label}"`);
    }
    expect(script.text).toMatch(/btn\.title = label/);
    expect(script.text).toMatch(/setAttribute\("aria-label", label\)/);
  });
});

// Save and Publish availability is decided in one place (012 FR-012): retired.
// The admin card's editing face was replaced by the wizard; see client-admin-wizard.test.ts.

/**
 * 012 US9 (FR-057/FR-058) — the card half of the banned-voter defect. Guarded against
 * the served asset because none of it is reachable from a server-side test: the API
 * was already correct, and the failure was entirely in what the card did with it.
 */
describe("The card withdraws voting from a blocked viewer (012 FR-057/FR-058)", () => {
  const js = readFileSync("src/public/pollCard.js", "utf8");

  it("reads the server's verdict rather than deciding for itself", () => {
    expect(js).toMatch(/poll\.canVote === false/);
    expect(js).toContain("voteBlockedReason");
  });

  it("withdraws the ballot and stops the bars opening it", () => {
    const fn = js.match(/function updateBlockedState\(\)[\s\S]*?\n  \}/)?.[0] ?? "";
    expect(fn).toMatch(/submitBtn\.hidden = true/);
    const may = js.match(/function mayOpenBallot\(\)[\s\S]*?\n  \}/)?.[0] ?? "";
    expect(may).toContain("viewerBlockedReason()");
  });

  it("disables Submit for a blocked viewer even if the back face is reached", () => {
    const fn = js.match(/function updateSubmitState\(\)[\s\S]*?\n  \}/)?.[0] ?? "";
    expect(fn).toContain("viewerBlockedReason()");
  });

  it("never swallows a refused vote", () => {
    // The original fell straight through to fetchPoll(), which re-rendered and quietly
    // re-enabled the button — a vote that did not happen and said nothing.
    expect(js).toContain("function showVoteError");
    const submit = js.match(/async function castSelection\(\)[\s\S]*?\n  \}/)?.[0] ?? "";
    expect(submit).toContain("showVoteError(result.error");
    // The network failure is caught by the vote client, which answers with a message
    // the card shows rather than swallowing.
    const voteClient = readFileSync(path.resolve("src/public/voteClient.js"), "utf8");
    expect(voteClient).toMatch(/catch\s*\{[\s\S]*could not be sent/);
  });

  it("carries the vote error in the card template, and says why a viewer may not vote in the Voting Instructions", () => {
    expect(js).not.toContain('class="poll-blocked-message"');
    expect(js).toContain('class="poll-vote-error" role="alert"');
    expect(js).toContain("if (viewer.signedIn && !viewer.mayVote && viewer.blockedReason && poll.pollState !== 'CLOSED') return viewer.blockedReason;");
  });
});

/**
 * 012 US10 (FR-059/FR-060) — participant changes are buffered like every other field.
 *
 * They used to write immediately through three routes of their own, so a ban took
 * effect the instant it was clicked: voters saw their vote vanish before the
 * administrator saved anything, Save and Publish stayed disabled because nothing was
 * pending, and Cancel could not undo it. Two save models on one page — the same defect
 * R1 fixed for the choice list.
 */
describe("Participant edits are deferred to Save and Publish (012 FR-059)", () => {
  const js = readFileSync("src/public/adminCard.js", "utf8");

  it("makes no request of its own for a participant change", () => {
    // The three routes are deleted; a lingering call would 404 in silence.
    expect(js).not.toContain("/invited");
    expect(js).not.toMatch(/\/participants\//);
    expect(js).not.toMatch(/\/banned\//);
  });

  // The rest of this section read the participant lists on the editing face, which
  // the wizard replaced; the lists are not edited on the admin page for now.
});

// Clearing the voter count limit sends null, not an empty string (012 FR-061): retired.
// The admin card's editing face was replaced by the wizard; see client-admin-wizard.test.ts.

// Voter count limit field presentation (012 FR-006): retired.
// The admin card's editing face was replaced by the wizard; see client-admin-wizard.test.ts.

// Editing form spacing (012): retired.
// The admin card's editing face was replaced by the wizard; see client-admin-wizard.test.ts.

/**
 * 012: entering the Choices box while it still holds the labels a new poll is seeded
 * with selects them, so the author types straight over them. Deliberately narrow —
 * selecting real content on focus is a good way to lose someone's work to a stray
 * keystroke, so the behaviour applies only to the untouched defaults.
 */
describe("Default choices are selected on entry (012)", () => {
  const js = readFileSync("src/public/adminCard.js", "utf8");

  it("selects only when the box still holds the seeded defaults", () => {
    expect(js).toContain("function holdsOnlyDefaultChoices");
    const focus = js.match(/box\.addEventListener\("focus"[\s\S]*?\}\);/)?.[0] ?? "";
    expect(focus).toContain("holdsOnlyDefaultChoices");
    expect(focus).toContain("box.select()");
  });

  it("keeps the selection through the click that produced the focus", () => {
    // Without this the mouseup collapses the selection to a caret and the whole
    // behaviour is invisible to anyone who clicks rather than tabs in.
    const up = js.match(/box\.addEventListener\("mouseup"[\s\S]*?\}\);/)?.[0] ?? "";
    expect(up).toContain("preventDefault");
  });

  it("mirrors the server's default labels", () => {
    // If service.ts's DEFAULT_CHOICE_LABELS ever changes, this stops matching and the
    // box quietly behaves as it did before — it must never guess.
    const service = readFileSync("src/polls/service.ts", "utf8");
    const server = service.match(/DEFAULT_CHOICE_LABELS = \[([^\]]*)\]/)?.[1] ?? "";
    const client = js.match(/DEFAULT_CHOICE_LABELS = \[([^\]]*)\]/)?.[1] ?? "";
    const norm = (s: string) => s.replace(/\s|"/g, "");
    expect(norm(client)).toBe(norm(server));
  });
});

/**
 * 012 regression guard — invisible button text, found in manual validation.
 *
 * `styles.css` styles every `<button>` as a filled accent control with white text.
 * Any admin button that opts out of that fill by setting a transparent background
 * inherits the white text unless it also sets `color` — leaving a legible outline
 * with nothing readable inside it. The Open/Close/Archive buttons hit this, and so
 * did Re-attempt Screening, which nobody would have seen until a poll was rejected.
 *
 * This checks the rule rather than the two instances, so the next transparent button
 * added to this stylesheet cannot repeat it.
 */
describe("Admin buttons that drop the global fill also set their own colour (012)", () => {
  const css = readFileSync("src/public/admin.css", "utf8");
  const globals = readFileSync("src/public/styles.css", "utf8");

  it("still has the global button rule these must opt out of", () => {
    // If this ever stops setting a colour, the overrides below become unnecessary and
    // this suite should be revisited rather than left asserting a dead requirement.
    expect(globals).toMatch(/(^|\})\s*button\s*\{[^}]*color:\s*#fff/);
  });

  it("declares a colour on every rule that makes a button background transparent", () => {
    const offenders: string[] = [];
    for (const m of css.matchAll(/([^{}]*?)\{([^}]*)\}/g)) {
      const selector = m[1]!.split("*/").pop()!.trim().replace(/\s+/g, " ");
      const body = m[2]!;
      const isButton = /btn|button/.test(selector);
      const dropsFill = /background:\s*(transparent|none)/.test(body);
      const setsColour = /(?<![-\w])color\s*:/.test(body);
      if (isButton && dropsFill && !setsColour) offenders.push(selector);
    }
    expect(offenders, `these would render white text on a light ground: ${offenders.join(", ")}`)
      .toEqual([]);
  });
});

/**
 * 012 FR-066: the ceiling is configurable, so the page must be told it. A client that
 * assumed 500 would accept values the server then refused, and would label the field
 * with a number that was no longer true.
 */
describe("The editing page reads the voter ceiling from configuration (012 FR-066)", () => {
  const js = readFileSync("src/public/adminCard.js", "utf8");

  it("fetches it", () => {
    const listJs = readFileSync("src/public/adminList.js", "utf8");
    expect(listJs).toContain("/api/config");
    expect(listJs).toContain("setRuntimeConfig");
    expect(js).toContain("maxPrivatePollVoters");
    // The voter limit field went with the editing face; the wizard reads the
    // choice bounds from the same configuration.
  });

  it("has it before the first render, not after", () => {
    const listJs = readFileSync("src/public/adminList.js", "utf8");
    const boot = listJs.slice(listJs.indexOf('DOMContentLoaded", async'));
    expect(boot.indexOf("loadRuntimeConfig()")).toBeLessThan(boot.indexOf("loadList({ fresh: true })"));
  });
});

/**
 * 014 FR-038/FR-039/FR-040: the three settings are stored exactly as displayed, so a
 * rename has to reach every client that compares against one. Two sites fail silently
 * rather than loudly and are the reason this guard exists:
 *
 *  - pollCard.js decides single-versus-multiple selection by comparing choiceMode. A
 *    missed rename makes a single-choice poll behave as multiple-choice, with no error.
 *  - the admin card renders each value verbatim; a stale spelling would simply display
 *    the wrong words.
 *
 * Asserting against the exported constants rather than repeated literals means the next
 * rename is caught here instead of in production.
 */
describe("Renamed poll settings reach every client (014 FR-038/FR-039/FR-040)", () => {
  const OLD_SPELLINGS = [
    "SINGLE-CHOICE-POLL", "MULTIPLE-CHOICE-POLL",
    "FINAL-VOTE-POLL", "DYNAMIC-VOTE-POLL",
    "PUBLIC POLL", "INVITATION ONLY", "ANYONE WITH THE LINK"
  ];

  it("compares the voter-facing card against the current choiceMode value", async () => {
    const res = await request(ctx.app).get("/pollCard.js");
    expect(res.status).toBe(200);
    expect(res.text).toContain("Single-Choice Poll");
  });

  it("carries every current visibility value on the admin card", async () => {
    const res = await request(ctx.app).get("/adminCard.js");
    for (const value of POLL_VISIBILITIES) {
      expect(res.text, value).toContain(value);
    }
  });

  it("leaves no old spelling anywhere in the shipped client", async () => {
    for (const asset of ["/pollCard.js", "/adminCard.js", "/adminList.js", "/tabs.js", "/trending.js", "/deltaClient.js", "/app.js"]) {
      const res = await request(ctx.app).get(asset);
      for (const stale of OLD_SPELLINGS) {
        expect(res.text, `${asset} still carries ${stale}`).not.toContain(stale);
      }
    }
  });

  // "renders the settings verbatim" retired: the Settings Summary words each setting in
  // plain language, and the wizard stores the values verbatim (client-admin-wizard.test.ts).
});

/**
 * 014 research R5: a card in Edit mode is exempt from the periodic refresh. Skipping
 * its row is not enough — replaceChildren() on the list detaches every card, and a
 * detached card blurs the field being typed in, so focus was lost on every tick.
 */
describe("The periodic refresh never detaches the card being edited (014 R5)", () => {
  const listJs = readFileSync("src/public/adminList.js", "utf8");
  const loadList = listJs.slice(listJs.indexOf("async function loadList"), listJs.indexOf("async function loadRuntimeConfig"));

  it("reconciles the list in place instead of replacing its children", () => {
    expect(loadList).not.toContain("replaceChildren");
    expect(loadList).toContain("syncChildren(container, resultElements(container, polls))");
  });

  it("leaves cards already in position where they are, and restores focus otherwise", () => {
    const sync = listJs.slice(listJs.indexOf("function syncChildren"), listJs.indexOf("async function loadList"));
    expect(sync).toMatch(/if \(container\.children\[i\] !== node\) container\.insertBefore/);
    expect(sync).toContain("document.activeElement");
    expect(sync).toContain("active.focus(");
    expect(sync).toContain("setSelectionRange");
  });
});

/**
 * 014 FR-037: the create control is unavailable while a card is being edited. Setting
 * `disabled` alone is not enough — nothing styles a disabled .btn-primary outside the
 * card shell, so the button looked exactly as live as before.
 */
describe("A disabled create control looks disabled (014 FR-037)", () => {
  it("styles .admin-create-btn:disabled in admin.css", () => {
    const css = readFileSync("src/public/admin.css", "utf8");
    expect(css).toMatch(/\.admin-create-btn:disabled\s*{[^}]*opacity/);
  });

  // TWEAK246: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("draws Create New Poll like Save and Publish, black on the light tan, fully rounded, on both pages", () => {
    for (const sheet of ["src/public/admin-card-m3.css", "src/public/manage-card-m3.css"]) {
      const css = readFileSync(sheet, "utf8");
      const rule = /\.admin-toolbar \.admin-create-btn\{([^}]*)\}/.exec(css)![1]!;
      expect(rule, sheet).toContain("background:var(--crowdpoll-tan-light);");
      expect(rule, sheet).toContain("color:#000000;");
      expect(rule, sheet).toContain("border-radius:var(--md-sys-shape-corner-full);");
      expect(rule, sheet).toContain("height:40px;");
      expect(rule, sheet).toContain("font-size:var(--md-sys-typescale-label-large-size);");
      expect(css, sheet).not.toContain(".admin-create-btn{ background:var(--crowdpoll-filled-button)");
      expect(css, sheet).toContain(".admin-toolbar{ margin-top:-10px; }");
    }
    for (const sheet of ["src/public/phone-admin-m3.css", "src/public/phone-manage-m3.css"]) {
      const css = readFileSync(sheet, "utf8");
      // TWEAK247: the administrators' toolbar loses its spare 16px on a phone, so its margin keeps 13px above the button.
      // TWEAK54: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The same toolbar on both pages (TWEAK278).
      expect(css, sheet).toContain(".admin-toolbar{ gap:16px; min-height:30px; margin-top:4px; margin-bottom:0; }");
      expect(/\.admin-toolbar \.admin-create-btn\{([^}]*)\}/.exec(css)![1], sheet).toContain("border-radius:var(--md-sys-shape-corner-full);");
    }
  });

  // TWEAK279: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("sets the Voting Notes in the Title's font, at its size wider than a phone, on both pages (TWEAK279)", () => {
    for (const sheet of ["src/public/admin-card-m3.css", "src/public/manage-card-m3.css"]) {
      const css = readFileSync(sheet, "utf8");
      expect(css, sheet).toMatch(/\.poll-admin-card \.m3-field--poll-notes :is\(\.wizard-notes-preview, \.notes-editor-text\)\{\s*font-family:var\(--crowdpoll-branding-labels-font\);/);
      // TWEAK52: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. No size of its own: it takes the Custom Email Message's.
      expect(css, sheet).not.toContain("font-size:17px; line-height:1.4; }");
      // TWEAK48: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The typed fields at 18px, set by hand on /admin, on /manage too.
      expect(css, sheet).toMatch(/font-weight:400;\s*font-size:18px;\s*line-height:1\.4;\s*font-family:var\(--crowdpoll-branding-labels-font\);/);
    }
  });

  // TWEAK275: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("leaves 10px below the /manage toolbar, as above it, wider than a phone (TWEAK275)", () => {
    const css = readFileSync("src/public/manage-card-m3.css", "utf8");
    const wide = css.indexOf("@media not all and (max-width: 640px){");
    const rule = css.indexOf(".admin-head > .admin-toolbar:last-child{ margin-bottom:10px; }");
    expect(wide).toBeGreaterThan(-1);
    expect(rule).toBeGreaterThan(wide);
    expect(css.slice(wide, rule)).not.toContain("\n}");
    // TWEAK54: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. /admin has the same rule (copied by hand).
    expect(readFileSync("src/public/admin-card-m3.css", "utf8")).toContain(".admin-head > .admin-toolbar:last-child{ margin-bottom:10px; }");
  });

  it("labels the card shell's actions in the filled button's text colour, ahead of the disabled and running rules", () => {
    const css = readFileSync("src/public/card-shell-m3.css", "utf8");
    const label = css.search(/\.card-shell-face \.card-shell-action \.btn-primary\s*{[^}]*color:\s*var\(--crowdpoll-on-filled-button\)/);
    expect(label).toBeGreaterThan(-1);
    expect(label).toBeLessThan(css.indexOf(".card-shell-face .btn-primary.is-running"));
  });
});

// Frozen mechanics show their value on the editing card (014): retired.
// The admin card's editing face was replaced by the wizard; see client-admin-wizard.test.ts.

/**
 * The admin stylesheet keeps no rule for the removed editing face or the older admin
 * list: every class and id below appears in no admin page or script, so a selector that
 * names one again is dead weight. Each is matched as a whole name, so
 * `.card-dates-panel` (in use) is not `.card-dates`.
 */
describe("admin.css keeps no rule nothing on the admin pages uses", () => {
  const css = readFileSync("src/public/admin.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const REMOVED = ["admin-field--inline", "admin-field--tight", "admin-field-error", "admin-field-hint", "admin-field-row--mechanics", "admin-icon-cell", "admin-publish-bar", "admin-rejection-reason", "admin-row-error", "admin-screening-line", "admin-subtitle-line", "admin-title-line", "admin-title-link", "card-body", "card-choice-list", "card-choices", "card-column", "card-counts", "card-dates", "card-field--stacked", "card-mechanics", "card-pen", "card-rosters", "card-schedule", "choices-count", "choices-editor", "choices-gutter", "choices-hint", "is-frozen", "mechanics-group", "mechanics-radios", "mechanics-static", "pollTitle", "radio-option", "roster-head", "roster-invite-row", "roster-label", "roster-list", "roster-list--empty", "roster-message", "roster-nav", "roster-page-box", "roster-pager", "roster-section", "roster-toggle", "voterCountLimit", "voterCountLimitField"];

  it("names none of the removed classes or ids in a selector", () => {
    const back = REMOVED.filter((name) => new RegExp("[.#]" + name + "(?![\\w-])").test(css));
    expect(back, `rules came back for: ${back.join(", ")}`).toEqual([]);
  });
});

describe("Private poll settings on the card", () => {
  const js = readFileSync("src/public/adminCard.js", "utf8");

  it("stores the two-valued visibility and the sharing modes verbatim", () => {
    expect(js).toContain('pollVisibility: "Private Poll", pollSharingMode: "Anyone With The Link"');
    expect(js).toContain('pollVisibility: "Private Poll", pollSharingMode: "Invitation Only"');
    expect(js).toContain('pollVisibility: "Public Poll", pollSharingMode: null');
  });

  it("carries none of the retired five-word visibility values", () => {
    expect(js).not.toContain("Private Poll - ");
    expect(js).not.toContain("Show Who Voted");
  });
});

describe("pollCard.css title wrapping (032 FIX05)", () => {
  it("lets the question and the subtitle break inside an unbroken run, so a long title cannot widen the card", async () => {
    const res = await request(ctx.app).get("/pollCard.css");
    expect(res.status).toBe(200);
    const rule = (selector: string) => {
      const start = res.text.indexOf(`\n  ${selector}{`);
      expect(start).toBeGreaterThan(-1);
      return res.text.slice(start, res.text.indexOf("}", start));
    };
    expect(rule(".poll-title")).toContain("overflow-wrap:anywhere;");
    expect(rule(".poll-subtitle")).toContain("overflow-wrap:anywhere;");
  });
});

describe("the card without a scrolling list", () => {
  it("holds no arrow rows, drag scrolling or scrolling layout", async () => {
    const js = (await request(ctx.app).get("/pollCard.js")).text;
    for (const gone of ["arrow-row", "computeBarLayout", "initScrollArrows", "initDragScroll", "attachArrowBehavior", "updateArrowRows", "scrolling:"]) {
      expect(js).not.toContain(gone);
    }
    // TWEAK116: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Only the floating panels are dragged.
    expect(js.match(/classList\.(add|remove)\('is-dragging'\)/g)).toHaveLength(2);
    expect(js).toContain("function wireFloatDrag(panel, ignore, topOf, place)");
    const css = (await request(ctx.app).get("/pollCard.css")).text;
    expect(css).not.toContain("arrow-row");
    expect(css).not.toContain("is-dragging");
    expect(css).not.toContain("overflow-y:auto");
    for (const list of [".results-list", ".voting-list"]) {
      expect(css).toMatch(new RegExp("\\n  \\" + list + "\\{[^}]*overflow:hidden;"));
    }
    const m3 = (await request(ctx.app).get("/pollCard-m3.css")).text;
    expect(m3).not.toContain("arrow-row");
    expect(m3.replace(".voting-instruction-float.is-dragging,\n.add-own-float.is-dragging{ cursor:grabbing; }", "")).not.toContain("is-dragging");
    expect((await request(ctx.app).get("/single-column-m3.css")).text).not.toContain("arrow-row");
  });

  it("styles the wide more-choices and show-all rows in one block that cannot match the phone layout", async () => {
    const m3 = (await request(ctx.app).get("/pollCard-m3.css")).text;
    const blocks = m3.split("@media not all and (max-width: 640px){");
    expect(blocks).toHaveLength(2);
    const block = blocks[1]!.slice(0, blocks[1]!.indexOf("\n}\n"));
    // TWEAK168: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The grid foot's layout is on every device.
    const gridFoot = ".card-flip:not(.maximized-card-flip) .card-face .card-foot :is(.add-own-btn, .more-row){ flex:0 0 auto; margin-bottom:4px; }";
    expect(m3).toContain(gridFoot);
    expect(m3.replace(block, "").replace(gridFoot, "")).not.toMatch(/more-row|show-all-row|more-item/);
    for (const part of [
      ".card-face .more-row,\n  .card-face .show-all-row,\n  .card-face .add-own-btn{",
      // TWEAK110: filled in the control green.
      "border:0;",
      "background:var(--crowdpoll-color-control);",
      "color:var(--crowdpoll-color-on-control);",
      // TWEAK125: the inner ring at rest; TWEAK124: focus thickens it, inside the pill where the bar area cannot clip it.
      "outline:2px solid var(--crowdpoll-color-on-control);",
      "outline-offset:-5px;",
      "outline:3px solid var(--crowdpoll-color-on-control);",
      "outline-offset:-6px;",
      "cursor:pointer;",
      ".card-face .more-row:hover::before,",
      ".card-face .more-row:focus-visible::before,",
      ".card-face .more-row:active::before,",
      ".card-face :is(.results-list, .voting-list) > .more-item{ flex:0 0 auto; }",
      // TWEAK108: shaped as Log In, as wide as its label, at the row's right.
      ".card-face .more-item{ display:flex; align-items:center; justify-content:flex-end; }",
      "width:auto;",
      "height:min(32px, 100%);",
      "padding:0 24px;",
      "border-radius:var(--md-sys-shape-corner-full);",
      // TWEAK126: on a maximized card Add your own choice sits above the first bar, at the right.
      ".card-face .more-item.is-top-row > .add-own-btn{ margin-right:0; }",
      // TWEAK168: in the grid's foot the buttons are 32px tall.
      ".card-flip:not(.maximized-card-flip) .card-face .card-foot :is(.add-own-btn, .more-row){ height:var(--foot-button-height); }"
    ]) {
      expect(block).toContain(part);
    }
    // TWEAK121: one size for More choices, Show all and Add your own choice.
    expect(block).toContain("font-size:var(--md-sys-typescale-label-large-size);");
    expect(block).not.toContain("is-compact");
  });

  it("gives every filled button on the card the inner ring, thicker on keyboard focus (TWEAK125)", async () => {
    const m3 = (await request(ctx.app).get("/pollCard-m3.css")).text;
    const flat = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ");
    // The rule whose selector is this one alone, not a list that ends in it (".add-own-cancel, .add-own-save{").
    const rule = (css: string, selector: string) => {
      const text = flat(css);
      const match = new RegExp("(^|\\} ?)" + selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\{").exec(text);
      expect(match).not.toBeNull();
      const at = match!.index + match![1]!.length;
      return text.slice(at, text.indexOf("}", at));
    };
    expect(rule(m3, ".card-face .btn-vote")).toContain("outline:2px solid currentColor; outline-offset:-5px;");
    expect(rule(m3, ".card-face .btn-vote:focus-visible")).toContain("outline:3px solid currentColor; outline-offset:-6px;");
    const phone = (await request(ctx.app).get("/phone-card-m3.css")).text;
    expect(phone).toContain("box-shadow:inset 0 0 0 3px var(--crowdpoll-color-control), inset 0 0 0 5px var(--crowdpoll-color-on-control);");
    expect(phone).toContain(".card-face .add-own-btn:focus-visible::before{ box-shadow:inset 0 0 0 2px var(--crowdpoll-color-control), inset 0 0 0 5px var(--crowdpoll-color-on-control); }");
    // TWEAK175: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Add your own choice has no ring at rest.
    expect(flat(m3)).toContain(".card-face .add-own-btn{ outline:none; }");
    expect(flat(m3).indexOf(".card-face .add-own-btn{ outline:none; }")).toBeGreaterThan(flat(m3).indexOf("outline:2px solid var(--crowdpoll-color-on-control); outline-offset:-5px;"));
    expect(flat(phone)).toContain(".card-face .add-own-btn::before{ box-shadow:none; }");
    expect(flat(phone).indexOf(".card-face .add-own-btn::before{ box-shadow:none; }")).toBeGreaterThan(flat(phone).indexOf("inset 0 0 0 3px var(--crowdpoll-color-control), inset 0 0 0 5px"));
    const addOwn = (await request(ctx.app).get("/add-own-m3.css")).text;
    expect(rule(addOwn, ".add-own-save")).toContain("outline:2px solid currentColor; outline-offset:-5px;");
    expect(rule(addOwn, ".add-own-save:focus-visible")).toContain("outline:3px solid currentColor; outline-offset:-6px;");
    // Cancel, outlined, keeps its outer focus ring and no inner ring.
    expect(rule(addOwn, ".add-own-cancel:focus-visible")).toContain("outline:3px solid var(--crowdpoll-color-control); outline-offset:2px;");
  });
});

describe("pollCard.css without the standalone demo page's rules", () => {
  it("has no body.card-demo-page rules, which no page of the site uses", () => {
    expect(readFileSync("src/public/pollCard.css", "utf8")).not.toContain("card-demo-page");
  });
});

describe("the Live link's three bars", () => {
  it("are blue, the No colour and the Yes colour", () => {
    const css = readFileSync("src/public/pollCard.css", "utf8");
    expect(css).toMatch(/\.live-bars i:nth-child\(1\)\{ background:#0000FF;/);
    expect(css).toMatch(/\.live-bars i:nth-child\(2\)\{ background:var\(--crowdpoll-red\);/);
    expect(css).toMatch(/\.live-bars i:nth-child\(3\)\{ background:var\(--crowdpoll-green\);/);
  });
});

describe("the card grid's columns", () => {
  it("never makes a card narrower than 350px, dropping a column instead", () => {
    const tabs = readFileSync("src/public/tabs.css", "utf8");
    expect(tabs).toContain("grid-template-columns:repeat(auto-fill, minmax(350px, 1fr));");
  });

  it("puts 14px between cards, across and down, above phones", () => {
    const tabs = readFileSync("src/public/tabs.css", "utf8");
    expect(tabs).toMatch(/\.card-grid\{[^}]*minmax\(350px, 1fr\)\);\s*gap:14px;/);
  });

  it("gives the home page's container no side padding above phones, and phones their own", () => {
    const tabs = readFileSync("src/public/tabs.css", "utf8");
    expect(tabs).toContain(".home-container{ padding-inline:0; }");
    expect(tabs.indexOf(".home-container{ padding-inline:0; }")).toBeLessThan(tabs.indexOf(".container{ padding:20px 14px 40px; }"));
    expect(readFileSync("src/public/phone-m3.css", "utf8")).toContain(".container{ padding-inline:14px; padding-bottom:40px; }");
  });

  it("drops a phone grid card's front action row when nothing in it is shown (TWEAK73)", () => {
    const phone = readFileSync("src/public/phone-card-m3.css", "utf8");
    expect(phone).toContain(".card-front .actions:not(:has(> :not([hidden]))){ display:none; }");
    expect(phone.indexOf(".card-front .actions:not(:has(")).toBeGreaterThan(phone.indexOf(".card-face .actions{ gap:16px; min-height:48px; }"));
  });
});

describe("a result bar's edge (TWEAK113)", () => {
  it("draws a 1px edge from --result-edge over the bar, transparent where the scheme does not set it", () => {
    const css = readFileSync("src/public/pollCard-m3.css", "utf8").replace(/\r\n/g, "\n");
    const rule = css.slice(css.indexOf(".card-face .result-row::after{")).split("}")[0]!;
    expect(rule).toContain("box-shadow:inset 0 0 0 1px var(--result-edge, transparent);");
    expect(rule).toContain("z-index:4;");
    expect(rule).toContain("pointer-events:none;");
    const tokens = readFileSync("src/public/m3-tokens.css", "utf8");
    expect(tokens.match(/--result-edge:/g)).toHaveLength(1);
    expect(tokens.indexOf("--result-edge:#000000;")).toBeGreaterThan(tokens.indexOf(':root[data-theme="dark"]{'));
  });
});

describe("Dark read more and the floating panel's border (TWEAK114)", () => {
  it("colours read more as the box's text in Dark until hovered, leaving the hover alone", () => {
    const css = readFileSync("src/public/pollCard-m3.css", "utf8");
    expect(css).toContain(':root[data-theme="dark"] .card-face .poll-notes:not(:hover) .poll-notes-more,');
    expect(css).toContain(':root[data-theme="dark"] .card-face .voting-instruction-more:not(:hover){ color:var(--md-sys-color-on-surface); }');
    expect(css).toContain(".card-face .voting-instruction-more:hover{ background:var(--crowdpoll-green-100-percent); color:#FFFFFF; }");
    expect(css).toContain(".card-face .poll-notes:hover .poll-notes-more{ background:var(--crowdpoll-green-100-percent); color:#FFFFFF; }");
  });

  it("borders the floating Voting Instructions in Dark with the text colour", () => {
    // TWEAK115: the panel's rules moved to the every-device sheet.
    const css = readFileSync("src/public/pollCard-m3.css", "utf8");
    // TWEAK116: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The add-your-own panel shares it.
    expect(css).toContain(':root[data-theme="dark"] :is(.voting-instruction-float, .add-own-float){ border:1px solid var(--md-sys-color-on-surface); }');
  });
});

// TWEAK247: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("the administrators' view tabs (TWEAK247)", () => {
  it("sit closer to Create New Poll, with less space under their labels, on every screen", () => {
    const card = readFileSync("src/public/admin-card-m3.css", "utf8");
    expect(card).toContain(".admin-toolbar{ margin-bottom:4px; }");
    expect(card).toContain(".admin-tab-bar .tab{ height:40px; }");
    const phone = readFileSync("src/public/phone-admin-m3.css", "utf8");
    expect(/\.admin-tab-bar \.tab\{([^}]*)\}/.exec(phone)![1]).toContain("min-height:48px;");
    // TWEAK54: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. /manage has the same rules (copied by hand).
    expect(readFileSync("src/public/manage-card-m3.css", "utf8")).toContain(".admin-tab-bar .tab{ height:40px; }");
  });
});

// TWEAK248: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
describe("the Poll management head (TWEAK248)", () => {
  for (const [page, card, search, list] of [
    ["admin.html", "admin-card-m3.css", "admin-search-m3.css", "adminList.js"],
    ["manage.html", "manage-card-m3.css", "manage-search-m3.css", "manageList.js"],
  ]) {
    it(`${page}: holds the toolbar and the view tabs in one sticky head under the site's bars`, () => {
      const html = readFileSync(`src/public/${page}`, "utf8");
      const head = html.indexOf('<div class="admin-head" id="adminHead">');
      expect(head).toBeGreaterThan(-1);
      expect(html.indexOf('<div class="admin-toolbar">')).toBeGreaterThan(head);
      const tabsEnd = html.indexOf("</nav>", html.indexOf('id="adminTabBar"'));
      expect(html.slice(tabsEnd, tabsEnd + 40)).toMatch(/<\/nav>\s*<\/div>/);
      const css = readFileSync(`src/public/${card}`, "utf8");
      const rule = /\.admin-head\{([^}]*)\}/.exec(css)![1]!;
      expect(rule).toContain("position:sticky;");
      expect(rule).toContain("top:var(--fixed-chrome-height, 0px);");
      // TWEAK250: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The background is painted the window's width.
      const backdrop = /\.admin-head::before\{([^}]*)\}/.exec(css)![1]!;
      expect(rule).not.toContain("background:");
      expect(backdrop).toContain("width:100vw;");
      expect(backdrop).toContain("translate:-50% 0;");
      expect(backdrop).toContain("z-index:-1;");
      expect(backdrop).toContain("background:var(--page-decor-background), var(--paper);");
      expect(backdrop).toContain("background-attachment:fixed;");
      expect(rule).toContain("margin-top:calc(-1 * var(--admin-head-gap));");
      expect(rule).toContain("padding-top:var(--admin-head-gap);");
      // TWEAK251: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. No space under the last row; the Tab Bar's bevel at the foot.
      expect(css).toContain(".admin-head{ padding-bottom:var(--tab-bar-bevel-height); }");
      expect(css).toContain(".admin-head > :last-child{ margin-bottom:0; }");
      const bevel = /\.admin-head::after\{([^}]*)\}/.exec(css)![1]!;
      expect(bevel).toContain("bottom:0;");
      expect(bevel).toContain("width:100vw;");
      expect(bevel).toContain("translate:-50% 0;");
      expect(bevel).toContain("height:var(--tab-bar-bevel-height);");
      expect(bevel).toContain("background:var(--tab-bar-bevel);");
      expect(readFileSync(`src/public/${search}`, "utf8"))
        .toContain("scroll-margin-top:calc(var(--fixed-chrome-height, 0px) + var(--admin-head-height, 0px) + 8px);");
      const js = readFileSync(`src/public/${list}`, "utf8");
      expect(js).toContain('setProperty("--admin-head-height", head.offsetHeight + "px")');
      expect(js).toMatch(/paintTabs\(\);\s*followHeadHeight\(\);/);
      // TWEAK249: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. No scroll box between the head and the window.
      const pageSheet = readFileSync(`src/public/${page.replace(".html", ".css")}`, "utf8");
      expect(pageSheet).toContain(".page { overflow-x: clip; }");
      expect(pageSheet).not.toMatch(/\.page \{ overflow(-x|-y)?: (auto|scroll|hidden); \}/);
    });
  }

  it("paints the page decoration from the same token the head repaints", () => {
    const tokens = readFileSync("src/public/m3-tokens.css", "utf8");
    expect(tokens).toContain("--page-decor-background:");
    expect(tokens).toMatch(/:root \.page-decor\{\s*background:var\(--page-decor-background\);\s*\}/);
    for (const sheet of ["phone-admin-m3.css", "phone-manage-m3.css"]) {
      expect(readFileSync(`src/public/${sheet}`, "utf8"), sheet).toContain(".admin-head{ --admin-head-gap:18px; }");
    }
  });
});
