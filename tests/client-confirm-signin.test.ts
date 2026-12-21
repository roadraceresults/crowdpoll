import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { openPage, type BrowserPage } from "./helpers/browser.js";
import { sendFromBrowser } from "./helpers/code-pages.js";
import { extractLink, startTestContext, type TestContext } from "./helpers/setup.js";

const REMINDER = "Still have the log in page open? You can go back to it and type the code from the email instead.";
let ctx: TestContext;
let page: BrowserPage | null = null;

beforeAll(async () => {
  ctx = await startTestContext();
});
afterAll(async () => {
  await ctx.stop();
});
afterEach(() => {
  page?.close();
  page = null;
});

async function open(token: string): Promise<BrowserPage> {
  const p = await openPage(ctx, "confirm-signin.html", {
    url: `http://localhost/confirm-signin?token=${token}&stay=0`,
    scripts: ["app.js", "cardShell.js", "confirmSigninCard.js"]
  });
  await p.settle(50);
  return p;
}

const lines = (p: BrowserPage) => [...p.document.querySelectorAll(".card-shell-body .card-shell-line")].map((n) => n.textContent);

describe("the Confirm sign-in page", () => {
  it("reminds of the code after the request time and above the button, which still posts", async () => {
    await sendFromBrowser(ctx, "confirm@example.com");
    const token = new URL(extractLink(ctx.sent.at(-1)!)).searchParams.get("token")!;
    page = await open(token);
    expect(lines(page)).toHaveLength(3);
    expect(lines(page)[1]).toMatch(/^It was requested on /);
    expect(lines(page)[2]).toBe(REMINDER);
    const button = page.document.querySelector(".card-shell-action button") as HTMLButtonElement;
    const reminder = page.document.querySelectorAll(".card-shell-body .card-shell-line")[2]!;
    expect(reminder.compareDocumentPosition(button) & page.window.Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    button.click();
    await page.settle(50);
    const post = page.requests.find((r) => r.url === "/api/auth/confirm-signin")!;
    expect(post.method).toBe("POST");
    expect(post.body).toMatchObject({ token, stay: false });
  });

  it("does not show the reminder for an invalid link", async () => {
    page = await open("nothing");
    expect(lines(page)).toEqual(["This login link is invalid or has expired."]);
  });
});
