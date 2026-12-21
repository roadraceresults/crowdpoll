import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { codeOf, openCodePage, sendFromBrowser, type CodePage } from "./helpers/code-pages.js";
import { TERMS_VERSION } from "../src/legal/version.js";

let ctx: TestContext;
let page: CodePage | null = null;
let serial = 0;
const freshEmail = (prefix = "card") => `${prefix}${++serial}@example.com`;
const SENT = "Check your email Inbox for a 4-character code. Come back to this page and enter it here.";

beforeAll(async () => {
  ctx = await startTestContext({ ENV_EMAIL_RATE_LIMIT_MAX_REQUESTS_PER_WINDOW: "1000" });
});
afterAll(async () => {
  await ctx.stop();
});
afterEach(() => {
  page?.close();
  page = null;
});

/** Opens /login, types an address and presses Send one-time Login Code. */
async function sendOnCard(email: string, options: { existing?: boolean } = {}): Promise<CodePage> {
  if (options.existing !== false) await forgeSession(ctx, email);
  const p = await openCodePage(ctx, "login");
  await p.type("#email", email);
  p.actionButton().click();
  await p.settle(80);
  return p;
}

const hint = (p: CodePage) => p.document.querySelector(".login-new-hint") as HTMLElement;
const entryError = (p: CodePage) => p.document.querySelector(".code-entry-error")?.textContent ?? "";
const verifyCalls = (p: CodePage) => p.requests.filter((r) => r.url === "/api/auth/verify-code");

describe("after a send (C8, C9)", () => {
  it("shows the code entry after the Email address input, hides the hint and offers Send again", async () => {
    page = await sendOnCard(freshEmail());
    expect(page.status()).toBe(SENT);
    const email = page.document.getElementById("email")!;
    const slot = email.nextElementSibling!;
    expect(slot.classList.contains("login-send")).toBe(true);
    expect(slot.classList.contains("has-code")).toBe(true);
    expect(slot.firstElementChild?.classList.contains("code-entry")).toBe(true);
    expect(slot.querySelector(".card-shell-action button")).toBe(page.actionButton());
    expect(slot.querySelector(".card-shell-action > .card-shell-status")?.textContent).toBe(SENT);
    expect(hint(page).hidden).toBe(true);
    expect(page.actionButton().textContent).toBe("Send again");
    expect(page.actionButton().disabled).toBe(false);
    expect(page.document.activeElement).toBe(page.codeInput());
  });

  it("places the entry after the field error when it shows", async () => {
    page = await sendOnCard(freshEmail());
    const email = page.document.getElementById("email")!;
    const fieldError = page.document.createElement("p");
    fieldError.className = "login-field-error";
    email.after(fieldError);
    page.overrides.set("/api/auth/request-login-link", () => ({ status: 200, body: { message: "Check your inbox" } }));
    page.actionButton().click();
    await page.settle(50);
    expect(page.document.querySelectorAll(".code-entry")).toHaveLength(1);
  });

  it("Send again sends again and clears the entry", async () => {
    const email = freshEmail();
    page = await sendOnCard(email);
    page.codeInput()!.value = "123";
    page.actionButton().click();
    await page.settle(80);
    expect(page.requests.filter((r) => r.url === "/api/auth/request-login-link")).toHaveLength(2);
    expect(page.codeInput()!.value).toBe("");
    expect(page.status()).toBe(SENT);
  });
});

describe("editing the address (C10)", () => {
  it("removes the entry, shows the hint, restores Send one-time Login Code and clears the status", async () => {
    page = await sendOnCard(freshEmail());
    await page.type("#email", "someone-else@example.com");
    expect(page.codeInput()).toBeNull();
    expect(hint(page).hidden).toBe(false);
    expect(page.actionButton().textContent).toBe("Send one-time Login Code");
    expect(page.status()).toBe("");
    expect(page.document.querySelector(".login-send")?.classList.contains("has-code")).toBe(false);
  });
});

describe("checking the code (C11)", () => {
  it("logs in with the emailed code and goes where the server says", async () => {
    page = await sendOnCard(freshEmail());
    await page.enterCode(codeOf(ctx.sent.at(-1)!));
    const call = verifyCalls(page)[0]!;
    expect(call.method).toBe("POST");
    expect(call.body).toEqual({ code: codeOf(ctx.sent.at(-1)!) });
    expect((call as { status?: number }).status).toBe(200);
    expect(page.navigations.length).toBeGreaterThan(0);
  });

  it("says a wrong code is not correct and clears the entry", async () => {
    page = await sendOnCard(freshEmail());
    const right = codeOf(ctx.sent.at(-1)!);
    await page.enterCode(right === "AAAA" ? "BBBB" : "AAAA");
    expect(entryError(page)).toBe("That code is not correct. Check the email and try again.");
    expect(page.codeInput()!.value).toBe("");
    expect(page.codeInput()!.readOnly).toBe(false);
  });

  it("says an expired code has expired", async () => {
    page = await sendOnCard(freshEmail());
    await ctx.db.deleteFrom("verification").where("identifier", "like", "login-code:%").execute();
    await page.enterCode("A2B3");
    expect(entryError(page)).toBe("That code has expired. Send a new Log in email.");
    expect(page.codeInput()!.value).toBe("");
  });

  it("reports too many checks, the allowlist refusal under the address, and a network failure", async () => {
    page = await sendOnCard(freshEmail());
    page.overrides.set("/api/auth/verify-code", () => ({ status: 429, body: { error: "x", nextAllowedAt: new Date(Date.now() + 60_000).toISOString() } }));
    await page.enterCode("A2B3");
    expect(entryError(page)).toMatch(/^Too many requests\. You can try again at .+\.$/);
    page.overrides.set("/api/auth/verify-code", () => ({ status: 403, body: { error: "CrowdPoll has not launched yet.", code: "not-launched" } }));
    await page.enterCode("A2B3");
    expect(page.document.querySelector(".login-field-error")?.textContent).toBe("CrowdPoll has not launched yet.");
    page.overrides.set("/api/auth/verify-code", () => "network");
    await page.enterCode("A2B3");
    expect(entryError(page)).toBe("Could not reach the server, please try again.");
    expect(page.codeInput()!.readOnly).toBe(false);
  });
});

describe("restoring the card after a reload (C13)", () => {
  it("brings back the address and the entry without the human check, and the code still logs in", async () => {
    const email = freshEmail();
    const sent = await sendFromBrowser(ctx, email);
    page = await openCodePage(ctx, "login", { cookie: sent.cookie });
    expect(page.gates).toEqual([]);
    expect((page.document.getElementById("email") as HTMLInputElement).value).toBe(email);
    expect(page.codeInput()).not.toBeNull();
    expect(hint(page).hidden).toBe(true);
    expect(page.actionButton().textContent).toBe("Send again");
    expect(page.actionButton().disabled).toBe(false);
    expect(page.status()).toBe("");
    const pendingAt = page.requests.findIndex((r) => r.url === "/api/auth/verify-code/pending");
    expect(pendingAt).toBeGreaterThanOrEqual(0);
    await page.enterCode(sent.code);
    expect((verifyCalls(page)[0] as { status?: number }).status).toBe(200);
  });

  it("goes through the human check when no code is waiting", async () => {
    page = await openCodePage(ctx, "login");
    expect(page.gates).toEqual(["login"]);
    expect(page.codeInput()).toBeNull();
    expect(page.actionButton().textContent).toBe("Send one-time Login Code");
  });

  it("asks for the human check when Send again from a restored card is refused for want of a pass", async () => {
    const sent = await sendFromBrowser(ctx, freshEmail());
    page = await openCodePage(ctx, "login", { cookie: sent.cookie });
    expect(page.gates).toEqual([]);
    page.overrides.set("/api/auth/request-login-link", () => ({ status: 403, body: { error: "Please complete the check.", code: "challenge-required" } }));
    page.actionButton().click();
    await page.settle(80);
    expect(page.gates).toEqual(["login"]);
  });
});

describe("the Create Account step (C12)", () => {
  it("opens on a new address's code and creates the account once the Terms are ticked", async () => {
    const email = freshEmail("newcomer");
    page = await sendOnCard(email, { existing: false });
    const code = codeOf(ctx.sent.at(-1)!);
    await page.enterCode(code);
    const step = page.document.querySelector(".code-entry-step")!;
    expect(step.textContent).toBe("Create your account as n•••@example.com.");
    expect(page.document.getElementById("login-form")!.hidden).toBe(true);
    const terms = page.document.querySelector(".code-entry-step-box #terms") as HTMLInputElement;
    const create = page.document.querySelector(".code-entry-step-action button") as HTMLButtonElement;
    expect(create.textContent).toBe("Create account");
    expect(create.disabled).toBe(true);
    terms.click();
    expect(create.disabled).toBe(false);
    create.click();
    await page.settle(100);
    const last = verifyCalls(page).at(-1)!;
    expect(last.body).toEqual({ code, acceptedTerms: true, termsVersion: TERMS_VERSION });
    expect((last as { status?: number }).status).toBe(200);
    expect(page.navigations.length).toBeGreaterThan(0);
    expect(await ctx.db.selectFrom("user").select("id").where("email", "=", email).executeTakeFirst()).toBeDefined();
  });

  it("returns to the code entry with the message when the step is refused", async () => {
    page = await sendOnCard(freshEmail("newcomer"), { existing: false });
    await page.enterCode(codeOf(ctx.sent.at(-1)!));
    page.overrides.set("/api/auth/verify-code", () => ({ status: 400, body: { error: "That code has expired. Send a new Log in email.", code: "code-expired" } }));
    (page.document.querySelector(".code-entry-step-box #terms") as HTMLInputElement).click();
    (page.document.querySelector(".code-entry-step-action button") as HTMLButtonElement).click();
    await page.settle(80);
    expect(page.document.querySelector(".code-entry-step-box")).toBeNull();
    expect(page.document.getElementById("login-form")!.hidden).toBe(false);
    expect(entryError(page)).toBe("That code has expired. Send a new Log in email.");
  });
});

describe("limits on wrong codes (C5–C7)", () => {
  const NOTICE = "Too many wrong codes for this address. Use the link in the email, or try again tomorrow.";
  const USED_UP = "That code is not correct, and it can no longer be used. Send a new Log in email.";
  const SEND = "/api/auth/request-login-link";
  const statusLine = (p: CodePage) => p.document.querySelector(".card-shell-action .card-shell-status")!;

  it.each([
    ["code-used-up", USED_UP],
    ["address-limited", NOTICE]
  ])("closes the boxes on %s, moves the focus to Send again, and opens them after a new send", async (code, error) => {
    page = await sendOnCard(freshEmail());
    page.overrides.set("/api/auth/verify-code", () => ({ status: 400, body: { error, code } }));
    await page.enterCode("ZZZZ");
    expect(entryError(page)).toBe(error);
    expect(page.codeInput()!.value).toBe("");
    expect(page.codeInput()!.readOnly).toBe(true);
    expect(page.document.querySelector(".code-entry")!.classList.contains("is-closed")).toBe(true);
    expect(page.document.activeElement).toBe(page.actionButton());
    page.actionButton().click();
    await page.settle(80);
    expect(page.codeInput()!.readOnly).toBe(false);
    expect(entryError(page)).toBe("");
    expect(page.document.activeElement).toBe(page.codeInput());
  });

  it("shows the notice instead of the boxes when a send answers with one", async () => {
    page = await sendOnCard(freshEmail());
    page.overrides.set(SEND, () => ({ status: 200, body: { message: "Check your inbox", notice: NOTICE } }));
    page.actionButton().click();
    await page.settle(80);
    expect(page.codeInput()).toBeNull();
    expect(page.status()).toBe(NOTICE);
    expect(statusLine(page).classList.contains("error")).toBe(true);
    expect(page.actionButton().textContent).toBe("Send again");
    expect(page.actionButton().disabled).toBe(false);
    page.overrides.delete(SEND);
    page.actionButton().click();
    await page.settle(80);
    expect(page.codeInput()!.value).toBe("");
    expect(page.codeInput()!.readOnly).toBe(false);
    expect(statusLine(page).classList.contains("error")).toBe(false);
  });

  it("clears the notice and restores the button when the address is edited", async () => {
    page = await sendOnCard(freshEmail());
    page.overrides.set(SEND, () => ({ status: 200, body: { message: "Check your inbox", notice: NOTICE } }));
    page.actionButton().click();
    await page.settle(80);
    await page.type("#email", "other@example.com");
    expect(page.status()).toBe("");
    expect(page.actionButton().textContent).toBe("Send one-time Login Code");
  });
});
