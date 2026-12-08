/**
 * The Login card's provider buttons (contracts/ui-contracts.md C1, C2): one per enabled provider in display
 * order, usable at once (agreement is asked for afterwards, on the Accept Terms card), each starting its provider's login; the email form follows a
 * divider in both mode; a refused login's ?error= code shows its message.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { NOT_LAUNCHED_MESSAGE } from "../src/auth/allowlist.js";
import { startTestContext, type TestContext } from "./helpers/setup.js";
import { openPage, type BrowserPage } from "./helpers/browser.js";

const PROVIDERS = {
  ENV_OAUTH_GOOGLE_CLIENT_ID: "google-client",
  ENV_OAUTH_GOOGLE_CLIENT_SECRET: "google-secret",
  ENV_OAUTH_MICROSOFT_CLIENT_ID: "ms-client",
  ENV_OAUTH_MICROSOFT_CLIENT_SECRET: "ms-secret",
  ENV_OAUTH_AMAZON_CLIENT_ID: "amzn-client",
  ENV_OAUTH_AMAZON_CLIENT_SECRET: "amzn-secret"
};

let page: BrowserPage | null = null;
afterEach(() => {
  page?.close();
  page = null;
});

function login(ctx: TestContext, query = ""): Promise<BrowserPage> {
  return openPage(ctx, "login.html", { url: `http://localhost/login${query}`, scripts: ["app.js", "cardShell.js", "codeEntry.js", "loginCard.js"] });
}

function buttons(p: BrowserPage): HTMLButtonElement[] {
  return [...p.document.querySelectorAll<HTMLButtonElement>(".oauth-providers button")];
}

function capture(p: BrowserPage, path: string): unknown[] {
  const sent: unknown[] = [];
  const original = p.window.fetch;
  p.window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).endsWith(path)) sent.push(JSON.parse(String(init?.body)));
    return original(input, init);
  }) as typeof p.window.fetch;
  return sent;
}

describe("oauth mode", () => {
  let ctx: TestContext;
  beforeAll(async () => {
    ctx = await startTestContext({ ENV_SIGNIN_METHOD: "oauth", ...PROVIDERS });
  });
  afterAll(async () => {
    await ctx.stop();
  });

  it("shows one button per enabled provider, in order, with its logo and wording, and no email form", async () => {
    page = await login(ctx);
    await page.settle();
    expect(buttons(page).map((b) => b.textContent)).toEqual(["Sign in with Google", "Sign in with Microsoft", "Login with Amazon"]);
    expect(buttons(page).map((b) => b.querySelector("img")!.getAttribute("src"))).toEqual([
      "/oauth/google.svg",
      "/oauth/microsoft.svg",
      "/oauth/amazon.svg"
    ]);
    for (const img of page.document.querySelectorAll(".oauth-providers img")) expect(img.getAttribute("alt")).toBe("");
    expect(page.document.getElementById("login-form")).toBeNull();
    expect(page.document.querySelector(".oauth-divider")).toBeNull();
  });

  it("has no Terms box: the buttons work at once, and a line above them names the Terms", async () => {
    page = await login(ctx);
    await page.settle();
    expect(page.document.getElementById("terms")).toBeNull();
    for (const b of buttons(page)) expect(b.getAttribute("aria-disabled")).toBe("false");
    const line = page.document.querySelector(".login-terms-line")!;
    expect(line.textContent!.startsWith("By logging in you agree to the Terms of Service")).toBe(true);
    expect([...line.querySelectorAll("a")].map((link) => link.getAttribute("href"))).toEqual(["/terms", "/privacy"]);
    expect(page.document.getElementById("stay")!.compareDocumentPosition(line) & page.window.Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(line.compareDocumentPosition(buttons(page)[0]!) & page.window.Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("starts Google's login with the shared poll's landing and goes to the address it is given", async () => {
    const pid = "6f1c2b9e-3d4a-4f5b-8c7d-9e0a1b2c3d4e";
    page = await login(ctx, `?PID=${pid}`);
    await page.settle();
    const sent = capture(page, "/api/auth/sign-in/social");
    buttons(page)[0]!.click();
    await page.settle(100);
    expect(sent).toEqual([{ provider: "google", callbackURL: `/?PID=${pid}&signedIn=1` }]);
    expect(page.navigations.length).toBeGreaterThan(0);
  });

  it("offers Stay logged in above the buttons, with no address needed, and carries it through the login", async () => {
    page = await login(ctx);
    await page.settle();
    const stay = page.document.getElementById("stay") as HTMLInputElement;
    expect(stay.disabled).toBe(false);
    expect(stay.compareDocumentPosition(buttons(page)[0]!) & page.window.Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    stay.checked = true;
    const sent = capture(page, "/api/auth/sign-in/oauth2");
    buttons(page)[2]!.click();
    await page.settle(100);
    expect(sent).toEqual([{ providerId: "amazon", callbackURL: "/?signedIn=1", additionalData: { staySignedIn: true } }]);
  });

  it("starts Amazon's login at its own route", async () => {
    page = await login(ctx);
    await page.settle();
    const sent = capture(page, "/api/auth/sign-in/oauth2");
    buttons(page)[2]!.click();
    await page.settle(100);
    expect(sent).toEqual([{ providerId: "amazon", callbackURL: "/?signedIn=1" }]);
  });

  it("shows each refusal's message (C2)", async () => {
    const cases: [string, string][] = [
      ["not-launched", NOT_LAUNCHED_MESSAGE],
      ["access_denied", "Log in was cancelled."],
      ["account_not_linked", "An account already uses this email address. Log in the way you usually do."],
      ["email_not_found", "CrowdPoll needs your email address to sign you in; try another way."],
      ["invalid_code", "Log in with that provider failed. Please try again."]
    ];
    for (const [code, message] of cases) {
      page = await login(ctx, `?error=${code}`);
      await page.settle();
      expect(page.document.querySelector(".card-shell-status.error")?.textContent).toBe(message);
      page.close();
      page = null;
    }
  });
});

describe("both mode", () => {
  let ctx: TestContext;
  beforeAll(async () => {
    ctx = await startTestContext({ ENV_SIGNIN_METHOD: "both", ENV_OAUTH_GOOGLE_CLIENT_ID: "google-client", ENV_OAUTH_GOOGLE_CLIENT_SECRET: "google-secret" });
  });
  afterAll(async () => {
    await ctx.stop();
  });

  it("puts the email form after the buttons, below a divider", async () => {
    page = await login(ctx);
    await page.settle();
    const wrap = page.document.querySelector(".oauth-providers")!;
    const divider = page.document.querySelector(".oauth-divider")!;
    const form = page.document.getElementById("login-form")!;
    expect(divider.textContent).toBe("OR"); // TWEAK215: the divider reads OR
    expect(wrap.compareDocumentPosition(divider) & page.window.Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(divider.compareDocumentPosition(form) & page.window.Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const terms = page.document.querySelectorAll(".login-terms-line");
    expect(terms).toHaveLength(1);
    expect(terms[0]!.compareDocumentPosition(wrap) & page.window.Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("keeps an expired email link's notice on the email form", async () => {
    page = await login(ctx, "?error=invalid-link");
    await page.settle();
    const errors = [...page.document.querySelectorAll(".card-shell-status.error")].map((s) => s.textContent);
    expect(errors).toEqual(["That login link is no longer valid. Request a new one."]);
  });
});

describe("what is shared (C2)", () => {
  let ctx: TestContext;
  beforeAll(async () => {
    ctx = await startTestContext({ ENV_SIGNIN_METHOD: "oauth", ...PROVIDERS });
  });
  afterAll(async () => {
    await ctx.stop();
  });

  /** The harness configures three providers; the page draws what `/api/config` lists. */
  async function providerRows(oauthProviders: string[]) {
    page = await openPage(ctx, "login.html", {
      url: "http://localhost/login",
      scripts: ["app.js", "cardShell.js", "codeEntry.js", "loginCard.js"],
      beforeScripts: (window) => {
        const real = window.fetch;
        window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
          const res = await real(input, init);
          if (String(input) !== "/api/config") return res;
          const body = await res.json();
          return { ...res, ok: true, status: 200, json: async () => ({ ...body, oauthProviders }) } as unknown as Response;
        }) as typeof window.fetch;
      }
    });
    await page.settle();
    return [...page.document.querySelectorAll(".oauth-provider")];
  }

  const GOOGLE = "Google shares your name, email address and profile picture.";
  const cases: [string[], [string, string][]][] = [
    [["google"], [["google", GOOGLE]]],
    [["amazon"], [["amazon", "Amazon shares your name and email address."]]],
    [["apple", "microsoft"], [["apple", "Apple shares your name and email address."], ["microsoft", "Microsoft shares your name and email address."]]],
    [["google", "amazon"], [["google", GOOGLE], ["amazon", "Amazon shares your name and email address."]]]
  ];
  for (const [providers, expected] of cases) {
    it(`says it for ${providers.join(", ")}, each provider under its own button, with no link`, async () => {
      const rows = await providerRows(providers);
      expect(rows.map((row) => [row.querySelector("button")!.dataset.provider, row.querySelector(".oauth-sharing")!.textContent])).toEqual(expected);
      for (const row of rows) {
        expect(row.firstElementChild!.tagName).toBe("BUTTON");
        expect(row.lastElementChild!.className).toBe("oauth-sharing");
        expect(row.querySelector("a")).toBeNull();
      }
    });
  }
});

describe("email-only mode", () => {
  it("says nothing about what is shared", async () => {
    const ctx = await startTestContext();
    try {
      page = await login(ctx);
      await page.settle();
      expect(page.document.getElementById("login-form")).not.toBeNull();
      expect(page.document.querySelector(".oauth-sharing")).toBeNull();
    } finally {
      await ctx.stop();
    }
  });
});
