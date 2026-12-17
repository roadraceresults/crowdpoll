/**
 * The wording of the wizard's steps: a question as each heading, no mark on the option a new poll starts
 * with, "Optional" on the fields that may stay empty, and "More options" over the settings most polls leave alone.
 * Once on the administrator's page, once on any other creator's.
 */
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { makePoll, polls } from "./helpers/poll-fixtures.js";
import { openPage, type BrowserPage } from "./helpers/browser.js";

const ADMIN = "setup-wording-admin@example.com";
const PAGES = [
  { who: "an administrator", html: "admin.html", url: "http://localhost/admin", card: "adminCard.js", list: "adminList.js" },
  { who: "a creator", html: "manage.html", url: "http://localhost/manage", card: "manageCard.js", list: "manageList.js" }
] as const;
const ALL = [1, 2, 3, 4, 5];
const CHOICES = [{ id: "c1", label: "Cakes", position: 0 }, { id: "c2", label: "Cookies", position: 1 }];
const QUESTIONS = ["Who can vote?", "What is your poll called?", "What are the choices?", "How do people vote?", "When can people vote?"];

for (const pageKind of PAGES) {
  describe(`the steps' wording, for ${pageKind.who}`, () => {
    const isAdmin = pageKind.who === "an administrator";
    let ctx: TestContext;
    let cookie = "";
    let userId = "";
    let page: BrowserPage | null = null;

    beforeAll(async () => {
      ctx = await startTestContext({ ENV_ADMINS: ADMIN, ENV_POLL_ADMIN_PAGE_REFRESH_INTERVAL: "60000" });
      const session = await forgeSession(ctx, isAdmin ? ADMIN : "setup-wording-creator@example.com");
      cookie = session.cookie;
      userId = session.userId;
    });
    afterAll(async () => {
      page?.close();
      await ctx.stop();
    });
    beforeEach(async () => {
      page?.close();
      page = null;
      await polls(ctx).deleteMany({});
    });

    /** Seeds one draft of the signed-in user whose steps were all passed, and opens its wizard at step `n`. */
    async function openAt(n: number, overrides: Parameters<typeof makePoll>[0] = {}): Promise<BrowserPage> {
      const poll = makePoll({ title: "Bake sale", choices: CHOICES, pollState: "INITIALIZED", setupStepsSeen: ALL, voteMutability: "Dynamic-Vote Poll", voteAnonymity: "Yes", ...overrides });
      await polls(ctx).insertOne(poll);
      await ctx.db.updateTable("polls").set({ created_by_id: userId }).where("id", "=", poll._id).execute();
      const p = await openPage(ctx, pageKind.html, {
        cookie,
        url: pageKind.url,
        scripts: ["m3-ripple.js", "app.js", "notesEditor.js", "discardDialog.js", "setupChecklist.js", pageKind.card, pageKind.list]
      });
      p.window.HTMLElement.prototype.scrollIntoView = () => {};
      page = p;
      await p.settle(100);
      const row = p.document.querySelector<HTMLButtonElement>("#pollList .admin-result-row")!;
      if (row.getAttribute("aria-expanded") !== "true") row.click();
      await p.settle(50);
      p.document.querySelector<HTMLElement>(`#pollList .setup-row[data-step="${n}"] > button.setup-row-head`)!.click();
      await p.settle(250);
      return p;
    }

    const wizard = (p: BrowserPage) => p.document.querySelector<HTMLElement>(".poll-admin-card--new")!;
    const body = (p: BrowserPage) => wizard(p).querySelector<HTMLElement>(".setup-row-body")!;
    async function goTo(p: BrowserPage, n: number) {
      const head = wizard(p).querySelector<HTMLElement>(`.setup-row[data-step="${n}"] > button.setup-row-head`)!;
      if (head.getAttribute("aria-expanded") !== "true") head.click();
      await p.settle(150);
    }
    const more = (p: BrowserPage) => body(p).querySelector<HTMLButtonElement>("button.setup-more");
    const region = (p: BrowserPage) => p.document.getElementById(more(p)!.getAttribute("aria-controls")!)!;

    it("heads each open step with its question", async () => {
      const p = await openAt(1);
      const seen: string[] = [];
      for (let n = 1; n <= 5; n++) {
        await goTo(p, n);
        seen.push(body(p).querySelector(".wizard-panel-heading")!.textContent!);
      }
      expect(seen).toEqual(QUESTIONS);
    });

    it("marks no option Most polls use this, on any step", async () => {
      const p = await openAt(1, { pollVisibility: "Private Poll", pollSharingMode: "Anyone With The Link" });
      for (let n = 1; n <= 5; n++) {
        await goTo(p, n);
        expect(body(p).querySelector(".setup-usual"), String(n)).toBeNull();
        expect(body(p).textContent, String(n)).not.toContain("Most polls use this");
      }
      expect(readFileSync("src/public/setup-checklist-m3.css", "utf8")).not.toContain("setup-usual");
    });

    it("says the subtitle and the notes are optional in their help text, and marks the two messages Optional", async () => {
      const p = await openAt(2);
      const marked = () => Array.from(body(p).querySelectorAll(".setup-optional")).map((tag) => tag.previousElementSibling!.textContent);
      expect(marked()).toEqual([]);
      const supportOf = (label: string) => Array.from(body(p).querySelectorAll<HTMLElement>(".m3-field"))
        .find((field) => field.querySelector(".m3-field-label")?.textContent === label)!.querySelector(".m3-field-support")!;
      expect(supportOf("Subtitle").textContent).toBe("Optional");
      expect(supportOf("Subtitle").parentElement!.classList.contains("m3-field-below")).toBe(true);
      expect(supportOf("Voting Notes").textContent).toBe("Optional notes to guide the voters");

      await goTo(p, 1);
      const pick = async (value: string) => {
        const input = body(p).querySelector<HTMLInputElement>(`input[name^="who-"][value="${value}"]`)!;
        input.checked = true;
        input.dispatchEvent(new p.window.Event("change", { bubbles: true }));
        await p.settle(50);
      };
      await pick("link");
      expect(marked()).toEqual([]);
      expect(supportOf("Link Preview Message").textContent).toMatch(/^Optional\. /);
      expect(supportOf("Link Preview Message").parentElement!.classList.contains("m3-field-below")).toBe(true);
      expect(body(p).querySelector<HTMLElement>(".m3-field--link-preview .wizard-notes-preview")!.dataset.placeholder).toBe("enter your link preview message here");
      await pick("invite");
      expect(marked()).toEqual([]);
      expect(supportOf("Custom Email Message").textContent).toMatch(/^Optional\. Added to the invitation email/);
      expect(supportOf("Custom Email Message").parentElement!.classList.contains("m3-field-below")).toBe(true);
      expect(body(p).querySelector<HTMLElement>(".m3-field--email-message .wizard-notes-preview")!.dataset.placeholder).toBe("enter your custom email message here");
      await pick("public");
      expect(marked()).toEqual([]);
    });

    it("folds the Voting Notes and the Keywords under the Title step's More options, closed while both are empty", async () => {
      const p = await openAt(2);
      expect(more(p)!.textContent).toBe("More advanced settings");
      expect(region(p).getAttribute("aria-label")).toBe("More advanced settings");
      expect(more(p)!.getAttribute("aria-expanded")).toBe("false");
      expect(region(p).hidden).toBe(true);
      const folded = Array.from(region(p).querySelectorAll(":scope > .m3-field")).map((field) => field.querySelector(".m3-field-label")!.textContent);
      // Only an administrator sets keywords, and only on a public poll.
      expect(folded).toEqual(isAdmin ? ["Voting Notes", "Keywords"] : ["Voting Notes"]);
      for (const field of region(p).querySelectorAll(":scope > .m3-field")) expect(field.classList.contains("m3-field--side-label")).toBe(true);
      // The title and the subtitle are never folded away.
      for (const id of ["pollTitle-", "pollSubtitle-"]) expect(body(p).querySelector(`[id^="${id}"]`)!.closest(".setup-more-region")).toBeNull();

      expect(body(p).querySelector<HTMLTextAreaElement>('[id^="pollTitle-"]')!.placeholder).toBe("enter your new poll title here");
      expect(region(p).querySelector<HTMLElement>(".wizard-notes-preview")!.dataset.placeholder).toBe("enter voting notes here");
      expect(region(p).querySelector(".wizard-notes-text")!.textContent).toBe("");
      if (isAdmin) {
        const keywords = region(p).querySelector<HTMLElement>('[id^="pollKeywords-"]')!;
        expect(keywords.classList.contains("wizard-choices-preview")).toBe(true);
        expect(keywords.querySelector(".wizard-choices-lines.is-placeholder")!.textContent).toBe("enter keywords here");
        expect(keywords.closest(".m3-field")!.querySelector(".m3-field-support")!.textContent).toBe("Keywords are used by Search.");
      }

      more(p)!.click();
      await p.settle(50);
      expect(more(p)!.getAttribute("aria-expanded")).toBe("true");
      expect(region(p).hidden).toBe(false);
    });

    it("edits the keywords like the choices: one per line in a plain list, shown with commas between once closed", async () => {
      if (!isAdmin) return;
      const p = await openAt(2);
      more(p)!.click();
      await p.settle(50);
      const fieldOf = () => region(p).querySelector<HTMLElement>(".m3-field--keywords")!;
      const support = () => fieldOf().querySelector(".m3-field-support")!.textContent;
      fieldOf().querySelector<HTMLElement>(".wizard-choices-preview")!.click();
      await p.settle(50);

      const box = fieldOf().querySelector<HTMLTextAreaElement>('textarea[id^="pollKeywords-"]')!;
      expect(box).not.toBeNull();
      expect(fieldOf().querySelector(".m3-chip, .notes-editor-toolbar")).toBeNull();
      expect(support()).toBe("Enter keywords, one per line.");
      // More options stays open across the redraw.
      expect(region(p).hidden).toBe(false);

      box.value = "Cats, big DOGS!\ncats\n\n  birds ";
      box.dispatchEvent(new p.window.Event("input", { bubbles: true }));
      expect(box.value).toBe("cats\n big dogs\ncats\n\n  birds ");
      expect(fieldOf().querySelector(".m3-field-counter")!.textContent).toBe("19 / 200");

      fieldOf().querySelector<HTMLButtonElement>(".notes-editor-done")!.click();
      await p.settle(50);
      expect(fieldOf().querySelector("textarea")).toBeNull();
      expect(Array.from(fieldOf().querySelectorAll(".wizard-choices-lines > div")).map((line) => line.textContent)).toEqual(["cats", "big dogs", "birds"]);
      expect(support()).toBe("Keywords are used by Search.");
    });

    it("keeps the keywords list open while they total more than 200 characters", async () => {
      if (!isAdmin) return;
      const p = await openAt(2);
      more(p)!.click();
      await p.settle(50);
      const fieldOf = () => region(p).querySelector<HTMLElement>(".m3-field--keywords")!;
      fieldOf().querySelector<HTMLElement>(".wizard-choices-preview")!.click();
      await p.settle(50);
      const box = fieldOf().querySelector<HTMLTextAreaElement>("textarea")!;
      box.value = Array.from({ length: 21 }, (_, i) => "keyword" + String(i).padStart(3, "0")).join("\n");
      box.dispatchEvent(new p.window.Event("input", { bubbles: true }));
      expect(fieldOf().classList.contains("is-error")).toBe(true);
      expect(fieldOf().querySelector(".m3-field-support")!.textContent).toBe("Keywords can total at most 200 characters.");
      fieldOf().querySelector<HTMLButtonElement>(".notes-editor-done")!.click();
      await p.settle(50);
      expect(fieldOf().querySelector("textarea")).not.toBeNull();
    });

    it("opens the Title step's More options by itself when the poll has notes or keywords", async () => {
      const p = await openAt(2, { notes: "Bring a plate" });
      expect(more(p)!.getAttribute("aria-expanded")).toBe("true");
      expect(region(p).hidden).toBe(false);
      expect(region(p).querySelector<HTMLElement>(".wizard-notes-preview")!.dataset.placeholder).toBeUndefined();
    });

    it("folds the settings most polls leave alone under More options, closed while they hold their defaults", async () => {
      const p = await openAt(1, { pollVisibility: "Private Poll", pollSharingMode: "Anyone With The Link" });
      expect(more(p)!.textContent).toBe("More advanced settings");
      expect(more(p)!.getAttribute("aria-expanded")).toBe("false");
      expect(region(p).hidden).toBe(true);
      expect(region(p).querySelector('[id^="pollLinkPreviewMessage-"], .m3-field--link-preview')).not.toBeNull();
      // The who-voted question stands above More advanced settings, never folded away (TWEAK05).
      expect(region(p).querySelector('input[name^="voters-"]')).toBeNull();
      expect(body(p).querySelector('input[name^="voters-"]')!.closest(".setup-more-region")).toBeNull();
      expect(body(p).querySelector(".m3-yesno--voters")!.nextElementSibling!.classList.contains("setup-more-wrap")).toBe(true);
      // The audience itself is never folded away.
      expect(body(p).querySelector('input[name^="who-"]')!.closest(".setup-more-region")).toBeNull();

      more(p)!.click();
      await p.settle(50);
      expect(more(p)!.getAttribute("aria-expanded")).toBe("true");
      expect(region(p).hidden).toBe(false);

      await goTo(p, 3);
      expect(more(p)!.getAttribute("aria-expanded")).toBe("false");
      expect(region(p).querySelector('input[name^="enteredOrder-"]')).not.toBeNull();
      expect(region(p).querySelector('input[name^="addChoices-"]')).not.toBeNull();
      expect(body(p).querySelector(".m3-field--choices")!.closest(".setup-more-region")).toBeNull();
      if (isAdmin) expect(region(p).querySelector(".m3-yesno")!.querySelector('input[name^="colors-"]')).not.toBeNull();
      // Reopened, step 1 stands as its creator left it.
      await goTo(p, 1);
      expect(more(p)!.getAttribute("aria-expanded")).toBe("true");
    });

    it("has no More options where nothing is folded", async () => {
      const p = await openAt(1);
      expect(more(p)).toBeNull();
      for (const n of [4, 5]) {
        await goTo(p, n);
        expect(more(p), `step ${n}`).toBeNull();
      }
      // The Title step folds its Voting Notes away.
      await goTo(p, 2);
      expect(region(p).querySelector('[id^="pollNotes-"]')).not.toBeNull();
    });

    it("opens More options by itself when a folded setting differs from its default, and shows folded settings in the row either way", async () => {
      const p = await openAt(3, { pollVisibility: "Private Poll", pollSharingMode: "Anyone With The Link", votersAddChoices: true, voteAnonymity: "No" });
      expect(more(p)!.getAttribute("aria-expanded")).toBe("true");
      expect(region(p).hidden).toBe(false);
      const lines = (n: number) =>
        Array.from(wizard(p).querySelectorAll(`.setup-row[data-step="${n}"] > .setup-row-head .setup-row-line`)).map((line) => line.textContent);
      expect(lines(3)).toContain("Voters may add choices");
      more(p)!.click();
      await p.settle(50);
      expect(region(p).hidden).toBe(true);
      expect(lines(3)).toContain("Voters may add choices");

      // The who-voted question is not folded, so Yes on it leaves step 1's More advanced settings closed (TWEAK05).
      await goTo(p, 1);
      expect(more(p)!.getAttribute("aria-expanded")).toBe("false");
      expect(lines(1)).toContain("Users can see who voted for what");
    });

    it("keeps every help button, each opening its text", async () => {
      const p = await openAt(1, { pollVisibility: "Private Poll", pollSharingMode: "Anyone With The Link" });
      let pressed = 0;
      for (let n = 1; n <= 5; n++) {
        await goTo(p, n);
        const count = body(p).querySelectorAll('button[aria-label^="Help: "]').length;
        for (let index = 0; index < count; index++) {
          const button = body(p).querySelectorAll<HTMLButtonElement>('button[aria-label^="Help: "]')[index]!;
          button.click();
          await p.settle(50);
          const dialog = p.document.querySelector<HTMLElement>('.modal-backdrop > .modal[role="dialog"]')!;
          expect(dialog, button.getAttribute("aria-label")!).not.toBeNull();
          expect(dialog.querySelector(".modal-text")!.textContent!.trim().length).toBeGreaterThan(0);
          (dialog.querySelector("button") as HTMLButtonElement).click();
          await p.settle(50);
          p.document.querySelector(".modal-backdrop")?.remove();
          pressed++;
        }
      }
      // Steps 1, 2, 3 and 5 each carry help today.
      expect(pressed).toBeGreaterThanOrEqual(6);
    });
  });
}
