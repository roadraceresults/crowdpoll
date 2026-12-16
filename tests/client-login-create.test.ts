/**
 * The login page opened from Create Poll (`/login?create=1`): each way of signing in carries the request, so the visitor
 * lands in the wizard on a new poll.
 */
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { startTestContext, type TestContext } from "./helpers/setup.js";
import { openPage, type BrowserPage } from "./helpers/browser.js";

let ctx: TestContext;
let page: BrowserPage | null = null;

beforeAll(async () => {
  ctx = await startTestContext({
    ENV_SIGNIN_METHOD: "both",
    ENV_OAUTH_GOOGLE_CLIENT_ID: "google-client",
    ENV_OAUTH_GOOGLE_CLIENT_SECRET: "google-secret"
  });
});
afterAll(async () => {
  await ctx.stop();
});
afterEach(() => {
  page?.close();
  page = null;
});

const login = (search: string) =>
  openPage(ctx, "login.html", { url: `http://localhost/login${search}`, scripts: ["app.js", "cardShell.js", "codeEntry.js", "loginCard.js"] });

function capture(p: BrowserPage, path: string): Record<string, unknown>[] {
  const sent: Record<string, unknown>[] = [];
  const original = p.window.fetch;
  p.window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).endsWith(path)) sent.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
    return original(input, init);
  }) as typeof p.window.fetch;
  return sent;
}

async function submitEmail(p: BrowserPage): Promise<Record<string, unknown>> {
  const sent = capture(p, "/api/auth/request-login-link");
  const input = p.document.getElementById("email") as HTMLInputElement;
  input.value = "maker@example.com";
  input.dispatchEvent(new p.window.Event("input", { bubbles: true }));
  p.document.querySelector("#login-form")!.dispatchEvent(new p.window.Event("submit", { bubbles: true, cancelable: true }));
  await p.settle(100);
  expect(sent).toHaveLength(1);
  return sent[0]!;
}

async function startGoogle(p: BrowserPage): Promise<Record<string, unknown>> {
  const sent = capture(p, "/api/auth/sign-in/social");
  p.document.querySelector<HTMLButtonElement>(".oauth-providers button")!.click();
  await p.settle(100);
  expect(sent).toHaveLength(1);
  return sent[0]!;
}

describe("the login page opened from Create Poll", () => {
  it("sends the request with the address, and shows no shared-poll line", async () => {
    page = await login("?create=1");
    await page.settle(100);
    expect(page.document.querySelector(".shared-poll-line")).toBeNull();
    expect(await submitEmail(page)).toMatchObject({ email: "maker@example.com", create: true });
  });

  it("returns a provider's sign-in to the wizard", async () => {
    page = await login("?create=1");
    await page.settle(100);
    expect(await startGoogle(page)).toEqual({ provider: "google", callbackURL: "/admin?create=1&signedIn=1" });
  });

  it("sends nothing extra, and returns home, when it was opened plainly", async () => {
    page = await login("");
    await page.settle(100);
    expect(await startGoogle(page)).toEqual({ provider: "google", callbackURL: "/?signedIn=1" });
    expect("create" in (await submitEmail(page))).toBe(false);
  });

  it("ignores any value but 1", async () => {
    page = await login("?create=yes");
    await page.settle(100);
    expect("create" in (await submitEmail(page))).toBe(false);
  });

  it("lets a shared poll's link win: the poll is sent, the request is not", async () => {
    const pid = randomUUID();
    page = await login(`?PID=${pid}&create=1`);
    await page.settle(100);
    expect(await startGoogle(page)).toEqual({ provider: "google", callbackURL: `/?PID=${pid}&signedIn=1` });
    const body = await submitEmail(page);
    expect(body).toMatchObject({ pid });
    expect("create" in body).toBe(false);
  });
});

describe("the confirmation page reached from a Create Poll link", () => {
  it("sends the request when the visitor confirms", async () => {
    const sent: Record<string, unknown>[] = [];
    const answer = (body: unknown) =>
      Promise.resolve({ ok: true, status: 200, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body) } as unknown as Response);
    page = await openPage(ctx, "confirm-signin.html", {
      url: "http://localhost/confirm-signin?token=tok&stay=0&create=1",
      scripts: ["app.js", "cardShell.js", "confirmSigninCard.js"],
      beforeScripts: (window) => {
        const real = window.fetch;
        window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
          const url = String(input);
          if (url.startsWith("/api/auth/link-info")) return answer({ email: "m•••@example.com", requestedAt: new Date().toISOString() });
          if (url.startsWith("/api/auth/confirm-signin")) {
            sent.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
            return answer({ error: "stopped here" });
          }
          return real(input, init);
        }) as typeof window.fetch;
      }
    });
    await page.settle(100);
    const notNow = Array.from(page.document.querySelectorAll<HTMLAnchorElement>("a.card-shell-link")).find((a) => a.textContent === "Not now");
    if (notNow) expect(notNow.getAttribute("href")).toBe("/login?create=1");
    (page.document.querySelector(".card-shell-action button") as HTMLButtonElement).click();
    await page.settle(100);
    expect(sent).toEqual([{ create: true, token: "tok", stay: false }]);
  });
});
