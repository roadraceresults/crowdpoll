/**
 * LOGIN-VERIFICATION-CODE: the Log in card and the Create Account page in jsdom, as a browser that keeps its cookies,
 * sends its own Origin, comes from its own address, and has a human check that only records being asked for.
 */
import request from "supertest";
import { forgeSession, type CapturedMail, type TestContext } from "./setup.js";
import { openPage, type BrowserPage } from "./browser.js";

let ipSerial = 1;
const freshIp = () => `10.83.${Math.floor(ipSerial / 250)}.${ipSerial++ % 250}`;

export interface CodePage extends BrowserPage {
  /** Each `HumanCheck.gate` call, by action. */
  gates: string[];
  /** Answers given instead of the app's, by path, while set. */
  overrides: Map<string, () => { status: number; body: unknown } | "network">;
  type(selector: string, value: string): Promise<void>;
  codeInput(): HTMLInputElement | null;
  enterCode(code: string): Promise<void>;
  actionButton(): HTMLButtonElement;
  status(): string;
}

export function codeOf(mail: CapturedMail): string {
  return /\n\n([A-HJKMNP-Z2-9]{4})\n\n/.exec(mail.text)![1]!;
}

export async function openCodePage(
  ctx: TestContext,
  page: "login" | "create-account",
  options: { cookie?: string; withGate?: boolean } = {}
): Promise<CodePage> {
  const gates: string[] = [];
  const overrides = new Map<string, () => { status: number; body: unknown } | "network">();
  const ip = freshIp();
  const p = await openPage(ctx, `${page}.html`, {
    url: `http://localhost/${page}`,
    cookie: options.cookie,
    keepCookies: true,
    scripts: ["app.js", "cardShell.js", "codeEntry.js", page === "login" ? "loginCard.js" : "createAccountCard.js"],
    beforeScripts: (window) => {
      const appFetch = window.fetch;
      window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const override = [...overrides].find(([path]) => url.startsWith(path))?.[1];
        if (override) {
          const answer = override();
          if (answer === "network") throw new TypeError("Failed to fetch");
          return {
            ok: answer.status >= 200 && answer.status < 300,
            status: answer.status,
            headers: { get: () => null },
            json: async () => answer.body,
            text: async () => JSON.stringify(answer.body)
          } as unknown as Response;
        }
        // A browser sends its Origin with a POST; the app compares it with the Host.
        const headers = { ...(init?.headers as Record<string, string>), Host: "127.0.0.1", Origin: "http://127.0.0.1", "X-Forwarded-For": ip };
        return appFetch(input, { ...init, headers });
      }) as typeof window.fetch;
      (window as unknown as { HumanCheck: unknown }).HumanCheck = {
        gate: (_main: unknown, action: string, render: () => void) => {
          gates.push(action);
          render();
        },
        headers: () => ({}),
        refused: (body: { code?: string } | null) => Boolean(body && body.code === "challenge-required")
      };
    }
  });
  await p.settle(50);
  const document = p.document;
  return Object.assign(p, {
    gates,
    overrides,
    async type(selector: string, value: string) {
      const input = document.querySelector(selector) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new p.window.Event("input", { bubbles: true }));
      await p.settle(20);
    },
    codeInput: () => document.querySelector(".code-entry-input") as HTMLInputElement | null,
    async enterCode(code: string) {
      const input = document.querySelector(".code-entry-input") as HTMLInputElement;
      input.value = code;
      input.dispatchEvent(new p.window.Event("input", { bubbles: true }));
      await p.settle(80);
    },
    // TWEAK05: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. On the Log in card the action sits in the slot under the field.
    actionButton: () => document.querySelector(".login-send .card-shell-action button, .card-shell-actions .card-shell-action button") as HTMLButtonElement,
    status: () => document.querySelector(".login-send > .card-shell-action > .card-shell-status, .card-shell-actions .card-shell-action .card-shell-status")?.textContent ?? ""
  });
}

/** A send made outside the page (an earlier visit of this browser): its binding cookie and the emailed code. */
export async function sendFromBrowser(ctx: TestContext, email: string, options: { existing?: boolean } = {}) {
  if (options.existing !== false) await forgeSession(ctx, email);
  const res = await request(ctx.app).post("/api/auth/request-login-link").set("x-forwarded-for", freshIp()).send({ email });
  const cookie = ((res.headers["set-cookie"] as unknown as string[]) ?? []).find((c) => c.startsWith("signin_binding="))!.split(";")[0]!;
  return { cookie, code: codeOf(ctx.sent.at(-1)!) };
}
