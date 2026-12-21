import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { startTestContext, type TestContext } from "./helpers/setup.js";
import { codeOf, openCodePage, sendFromBrowser, type CodePage } from "./helpers/code-pages.js";
import { TERMS_VERSION } from "../src/legal/version.js";

let ctx: TestContext;
let page: CodePage | null = null;
let serial = 0;
const freshEmail = (prefix = "creator") => `${prefix}${++serial}@example.com`;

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

const lines = (p: CodePage) => [...p.document.querySelectorAll(".card-shell-subtitle-line")].map((n) => n.textContent);
const entryError = (p: CodePage) => p.document.querySelector(".code-entry-error")?.textContent ?? "";
const verifyCalls = (p: CodePage) => p.requests.filter((r) => r.url === "/api/auth/verify-code");

async function createOnPage(email: string): Promise<CodePage> {
  const p = await openCodePage(ctx, "create-account");
  await p.type("#email", email);
  (p.document.getElementById("terms") as HTMLInputElement).click();
  p.actionButton().click();
  await p.settle(80);
  return p;
}

describe("the Create Account page (C14, C15)", () => {
  it("says it emails the first Log in code", async () => {
    page = await openCodePage(ctx, "create-account");
    expect(lines(page)).toEqual(["Enter your email address.", "We will create your account and email your first Log in code."]);
  });

  it("shows the code entry after the Terms box once the account is created, and the code logs in", async () => {
    const email = freshEmail();
    page = await createOnPage(email);
    expect(page.status()).toBe("Check your email Inbox for a 4-character code. Come back to this page and enter it here.");
    const termsLabel = page.document.getElementById("terms")!.closest("label")!;
    expect(termsLabel.nextElementSibling?.classList.contains("code-entry")).toBe(true);
    expect(page.actionButton().textContent).toBe("Send again");
    expect(page.document.activeElement).toBe(page.codeInput());
    const mail = ctx.sent.at(-1)!;
    expect(mail.to).toBe(email);
    await page.enterCode(codeOf(mail));
    expect((verifyCalls(page)[0] as { status?: number }).status).toBe(200);
    expect(page.navigations.length).toBeGreaterThan(0);
  });

  it("says a wrong code is not correct, and removes the entry when the address is edited", async () => {
    page = await createOnPage(freshEmail());
    const right = codeOf(ctx.sent.at(-1)!);
    await page.enterCode(right === "AAAA" ? "BBBB" : "AAAA");
    expect(entryError(page)).toBe("That code is not correct. Check the email and try again.");
    await page.type("#email", "other@example.com");
    expect(page.codeInput()).toBeNull();
    expect(page.actionButton().textContent).toBe("Create account");
    expect(page.status()).toBe("");
  });
});

describe("restoring the page after a reload (C16)", () => {
  it("brings back the address and the entry without the human check, and the code logs in", async () => {
    const email = freshEmail();
    const sent = await sendFromBrowser(ctx, email);
    page = await openCodePage(ctx, "create-account", { cookie: sent.cookie });
    expect(page.gates).toEqual([]);
    expect((page.document.getElementById("email") as HTMLInputElement).value).toBe(email);
    expect(page.codeInput()).not.toBeNull();
    expect(page.status()).toBe("");
    await page.enterCode(sent.code);
    expect((verifyCalls(page)[0] as { status?: number }).status).toBe(200);
  });

  it("goes through the human check when no code is waiting", async () => {
    page = await openCodePage(ctx, "create-account");
    expect(page.gates).toEqual(["create-account"]);
    expect(page.codeInput()).toBeNull();
  });

  it("opens the Create Account step for a restored code the Log in card sent for a new address", async () => {
    const email = freshEmail("newcomer");
    const sent = await sendFromBrowser(ctx, email, { existing: false });
    page = await openCodePage(ctx, "create-account", { cookie: sent.cookie });
    await page.enterCode(sent.code);
    expect(page.document.querySelector(".code-entry-step")?.textContent).toBe("Create your account as n•••@example.com.");
    expect(page.document.getElementById("create-form")!.hidden).toBe(true);
    const create = page.document.querySelector(".code-entry-step-action button") as HTMLButtonElement;
    expect(create.disabled).toBe(true);
    (page.document.querySelector(".code-entry-step-box #terms") as HTMLInputElement).click();
    create.click();
    await page.settle(100);
    const last = verifyCalls(page).at(-1)!;
    expect(last.body).toEqual({ code: sent.code, acceptedTerms: true, termsVersion: TERMS_VERSION });
    expect((last as { status?: number }).status).toBe(200);
    expect(await ctx.db.selectFrom("user").select("id").where("email", "=", email).executeTakeFirst()).toBeDefined();
  });
});

describe("limits on wrong codes (C5–C7)", () => {
  const NOTICE = "Too many wrong codes for this address. Use the link in the email, or try again tomorrow.";
  const USED_UP = "That code is not correct, and it can no longer be used. Send a new Log in email.";
  const SEND = "/api/auth/create-account";
  const statusLine = (p: CodePage) => p.document.querySelector(".card-shell-action .card-shell-status")!;

  it.each([
    ["code-used-up", USED_UP],
    ["address-limited", NOTICE]
  ])("closes the boxes on %s, moves the focus to Send again, and opens them after a new send", async (code, error) => {
    page = await createOnPage(freshEmail());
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
    page = await createOnPage(freshEmail());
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
    page = await createOnPage(freshEmail());
    page.overrides.set(SEND, () => ({ status: 200, body: { message: "Check your inbox", notice: NOTICE } }));
    page.actionButton().click();
    await page.settle(80);
    await page.type("#email", "other@example.com");
    expect(page.status()).toBe("");
    expect(page.actionButton().textContent).toBe("Create account");
  });
});
