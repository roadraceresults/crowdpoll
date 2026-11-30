/**
 * The Login and Create Account cards (TWEAKS05): a lock badge above the title, the subtitle as lines with
 * "We do not store passwords." as its smaller last line. The Create Account card has a foot line leading to
 * Login, which keeps a shared poll's ?PID=. The Login card has no Create account line: under its email field
 * a hint tells newcomers that the same field creates their account (an unknown address is emailed a
 * create-account link). In oauth mode there is no email field, so no hint.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { startTestContext, type TestContext } from "./helpers/setup.js";
import { openPage, type BrowserPage } from "./helpers/browser.js";

const PROVIDERS = {
  ENV_OAUTH_GOOGLE_CLIENT_ID: "google-client",
  ENV_OAUTH_GOOGLE_CLIENT_SECRET: "google-secret"
};
const PID = "0f8fad5b-d9cb-469f-a165-70867728950e";

let page: BrowserPage | null = null;
afterEach(() => {
  page?.close();
  page = null;
});

async function login(ctx: TestContext, query = ""): Promise<BrowserPage> {
  const p = await openPage(ctx, "login.html", { url: `http://localhost/login${query}`, scripts: ["app.js", "cardShell.js", "loginCard.js"] });
  await p.settle();
  return p;
}

async function createAccount(ctx: TestContext, query = ""): Promise<BrowserPage> {
  const p = await openPage(ctx, "create-account.html", {
    url: `http://localhost/create-account${query}`,
    scripts: ["app.js", "cardShell.js", "createAccountCard.js"]
  });
  await p.settle();
  return p;
}

const lines = (p: BrowserPage) => [...p.document.querySelectorAll(".card-shell-subtitle-line")].map((n) => n.textContent);
const note = (p: BrowserPage) => p.document.querySelector(".card-shell-subtitle-note")?.textContent;
const foot = (p: BrowserPage) => p.document.querySelector(".card-shell-foot");
const NEW_HINT = "New to CrowdPoll? Enter your email and we'll send you a link to create your account.";
const newHint = (p: BrowserPage) => p.document.querySelector("#login-form .login-new-hint");

function expectBadge(p: BrowserPage): void {
  const face = p.document.querySelector(".card-shell-face") as HTMLElement;
  expect(face.classList.contains("card-shell-signin")).toBe(true);
  expect(face.querySelector(".card-shell-top-row")).toBeNull();
  const row = face.querySelector(".card-shell-title-row") as HTMLElement;
  expect([...row.children].map((n) => n.tagName === "H1" ? "h1" : n.classList[n.classList.length - 1])).toEqual(["card-shell-badge", "h1", "card-shell-close"]);
  expect(row.querySelector(".card-shell-badge svg")?.getAttribute("aria-hidden")).toBe("true");
}

describe("native mode", () => {
  let ctx: TestContext;
  beforeAll(async () => {
    ctx = await startTestContext();
  });
  afterAll(async () => {
    await ctx.stop();
  });

  it("the Login card has the badge, its subtitle lines and a newcomers' hint instead of a Create account line", async () => {
    page = await login(ctx);
    expectBadge(page);
    expect(lines(page)).toEqual(["We email you a one-time login link."]);
    expect(note(page)).toBe("We do not store passwords.");
    expect(foot(page)).toBeNull();
    expect(page.document.querySelector('a[href^="/create-account"]')).toBeNull();
    const hint = newHint(page);
    expect(hint?.textContent).toBe(NEW_HINT);
    expect(hint?.previousElementSibling?.id).toBe("email");
  });

  it("Return in the email field puts the keyboard away and scrolls the outcome line into view", async () => {
    page = await login(ctx);
    const p = page;
    const scrolled: Element[] = [];
    p.window.Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this);
    };
    p.window.fetch = ((input: RequestInfo | URL) =>
      String(input).endsWith("/api/auth/request-login-link")
        ? Promise.resolve(new p.window.Response(JSON.stringify({ message: "Check your inbox" }), { status: 200, headers: { "Content-Type": "application/json" } }))
        : Promise.reject(new Error("unexpected " + String(input)))) as typeof p.window.fetch;
    const input = p.document.getElementById("email") as HTMLInputElement;
    input.value = "reader@example.com";
    input.dispatchEvent(new p.window.Event("input", { bubbles: true }));
    input.focus();
    expect(p.document.activeElement).toBe(input);
    p.document.getElementById("login-form")!.dispatchEvent(new p.window.Event("submit", { bubbles: true, cancelable: true }));
    expect(p.document.activeElement).not.toBe(input);
    await p.settle(100);
    const status = scrolled.at(-1) as HTMLElement | undefined;
    expect(status?.classList.contains("card-shell-status")).toBe(true);
    expect(status?.textContent).toContain("Check your inbox");
  });

  it("the Create Account card has the badge, its subtitle lines and a Log in line", async () => {
    page = await createAccount(ctx);
    expectBadge(page);
    expect(lines(page)).toEqual(["Enter your email address.", "We will create your account and email your first login link."]);
    expect(note(page)).toBe("We do not store passwords.");
    expect(foot(page)?.textContent).toBe("Already have an account? Log in");
    expect(foot(page)?.querySelector("a")?.getAttribute("href")).toBe("/login");
  });

  it("the Log in line keeps a shared poll's id", async () => {
    page = await createAccount(ctx, `?PID=${PID}`);
    expect(foot(page)?.querySelector("a")?.getAttribute("href")).toBe(`/login?PID=${PID}`);
  });

  it("the header offers a guest Log In only", async () => {
    page = await login(ctx);
    const header = page.document.getElementById("header-actions") as HTMLElement;
    expect([...header.querySelectorAll(".btn-header-ghost, .btn-header-primary")].map((b) => b.textContent)).toEqual(["Log In"]);
  });
});

describe("both mode", () => {
  let ctx: TestContext;
  beforeAll(async () => {
    ctx = await startTestContext({ ENV_SIGNIN_METHOD: "both", ...PROVIDERS });
  });
  afterAll(async () => {
    await ctx.stop();
  });

  it("the Login card names both ways in two lines and has the newcomers' hint, no Create account line", async () => {
    page = await login(ctx);
    expectBadge(page);
    expect(lines(page)).toEqual(["Log in with a provider,", "or we email you a one-time login link."]);
    expect(note(page)).toBe("We do not store passwords.");
    expect(foot(page)).toBeNull();
    expect(newHint(page)?.textContent).toBe(NEW_HINT);
  });
});

describe("oauth mode", () => {
  let ctx: TestContext;
  beforeAll(async () => {
    ctx = await startTestContext({ ENV_SIGNIN_METHOD: "oauth", ...PROVIDERS });
  });
  afterAll(async () => {
    await ctx.stop();
  });

  it("the Login card names the providers and has no Create account line", async () => {
    page = await login(ctx);
    expectBadge(page);
    expect(lines(page)).toEqual(["Log in with your Google, Apple, Microsoft or Amazon account."]);
    expect(note(page)).toBe("We do not store passwords.");
    expect(foot(page)).toBeNull();
    expect(page.document.querySelector(".login-new-hint")).toBeNull();
  });
});
