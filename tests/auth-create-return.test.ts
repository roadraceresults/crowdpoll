/**
 * A visitor who chose Create Poll before signing in lands in the wizard on a new poll afterwards: the request is carried
 * through the emailed link, the verification code, the create-account link and the Terms page.
 */
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { TERMS_VERSION } from "../src/legal/version.js";
import {
  extractLink,
  extractLinkPath,
  followSignInLink,
  forgeSession,
  startTestContext,
  withoutAgreement,
  type CapturedMail,
  type TestContext
} from "./helpers/setup.js";

const ADMIN = "create-return-admin@example.com";
const WIZARD = "/admin?create=1&signedIn=1";
const HOST = "127.0.0.1";
const ORIGIN = `http://${HOST}`;
const AGREE = { acceptedTerms: true, termsVersion: TERMS_VERSION };

let ctx: TestContext;
let serial = 0;
let nextIp = 1;
const freshIp = () => `10.83.0.${nextIp++}`;
const freshEmail = () => `returning${++serial}@example.com`;

beforeAll(async () => {
  ctx = await startTestContext({ ENV_ADMINS: ADMIN });
});
afterAll(async () => {
  await ctx.stop();
});

function cookies(res: request.Response): string[] {
  return (res.headers["set-cookie"] as unknown as string[] | undefined) ?? [];
}

const sessionOf = (res: request.Response) => cookies(res).find((c) => c.startsWith("session_token="))!.split(";")[0]!;
const codeOf = (mail: CapturedMail) => /\n\n([A-HJKMNP-Z2-9]{4})\n\n/.exec(mail.text)![1]!;

/** Asks for a login email from a browser; the address has an account unless `newcomer`. */
async function ask(email: string, body: Record<string, unknown>, newcomer = false) {
  if (!newcomer) await forgeSession(ctx, email);
  const res = await request(ctx.app)
    .post("/api/auth/request-login-link")
    .set("x-forwarded-for", freshIp())
    .send({ email, staySignedIn: false, ...body });
  expect(res.status).toBe(200);
  const mail = ctx.sent.at(-1)!;
  expect(mail.to).toBe(email);
  return { mail, binding: cookies(res).find((c) => c.startsWith("signin_binding="))!.split(";")[0]! };
}

const post = (path: string, body: Record<string, unknown>, cookie?: string) => {
  const req = request(ctx.app).post(path).set("Host", HOST).set("Origin", ORIGIN).set("x-forwarded-for", freshIp());
  return (cookie ? req.set("Cookie", cookie) : req).send(body);
};

describe("the emailed login link", () => {
  it("carries the request and ends in the wizard", async () => {
    const { mail } = await ask(freshEmail(), { create: true });
    const link = extractLinkPath(mail);
    expect(new URL(link, "http://localhost").searchParams.get("create")).toBe("1");
    const res = await followSignInLink(ctx, link).redirects(0);
    expect(res.headers.location).toBe(WIZARD);
    expect(cookies(res).some((c) => c.startsWith("session_token="))).toBe(true);
  });

  it("ends at home, as before, when Create Poll was not chosen", async () => {
    const { mail } = await ask(freshEmail(), {});
    const link = extractLinkPath(mail);
    expect(new URL(link, "http://localhost").searchParams.has("create")).toBe(false);
    expect((await followSignInLink(ctx, link).redirects(0)).headers.location).toBe("/?signedIn=1");
  });

  it("ends at the shared poll when the visitor came by one, whatever else was sent", async () => {
    const pid = randomUUID();
    const { mail } = await ask(freshEmail(), { create: true, pid });
    const link = extractLinkPath(mail);
    expect(new URL(link, "http://localhost").searchParams.has("create")).toBe(false);
    expect((await followSignInLink(ctx, link).redirects(0)).headers.location).toBe(`/?PID=${pid}&signedIn=1`);
  });

  it("keeps the request when another browser opens the link and confirms", async () => {
    const { mail } = await ask(freshEmail(), { create: true });
    const link = extractLinkPath(mail);
    const opened = await request(ctx.app).get(link).redirects(0);
    const confirmPage = new URL(opened.headers.location!, "http://localhost");
    expect(confirmPage.pathname).toBe("/confirm-signin");
    expect(confirmPage.searchParams.get("create")).toBe("1");
    const res = await post("/api/auth/confirm-signin", { token: confirmPage.searchParams.get("token"), stay: false, create: true });
    expect(res.body).toEqual({ redirect: WIZARD });
  });
});

describe("the verification code", () => {
  it("ends in the wizard for an account that asked from Create Poll", async () => {
    const email = freshEmail();
    const { mail, binding } = await ask(email, { create: true });
    const res = await post("/api/auth/verify-code", { code: codeOf(mail) }, binding);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ redirect: WIZARD });
  });

  it("ends at home without the request", async () => {
    const { mail, binding } = await ask(freshEmail(), {});
    expect((await post("/api/auth/verify-code", { code: codeOf(mail) }, binding)).body).toEqual({ redirect: "/?signedIn=1" });
  });

  it("creates the account of a new address and ends in the wizard", async () => {
    const email = freshEmail();
    const { mail, binding } = await ask(email, { create: true }, true);
    const step = await post("/api/auth/verify-code", { code: codeOf(mail) }, binding);
    expect(step.body.step).toBe("create-account");
    const res = await post("/api/auth/verify-code", { code: codeOf(mail), ...AGREE }, binding);
    expect(res.body).toEqual({ redirect: WIZARD });
  });
});

describe("the create-account link", () => {
  it("carries the request, and the new account ends in the wizard", async () => {
    const email = freshEmail();
    const { mail } = await ask(email, { create: true }, true);
    const link = new URL(extractLink(mail));
    expect(link.pathname).toBe("/create-account");
    expect(link.searchParams.get("create")).toBe("1");
    const res = await post("/api/auth/create-account", { token: link.searchParams.get("token"), ...AGREE });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ redirect: WIZARD });
  });

  it("names the shared poll instead when the visitor came by one", async () => {
    const pid = randomUUID();
    const { mail } = await ask(freshEmail(), { create: true, pid }, true);
    const link = new URL(extractLink(mail));
    expect(link.searchParams.get("PID")).toBe(pid);
    expect(link.searchParams.has("create")).toBe(false);
  });
});

describe("arriving", () => {
  it("passes a creator who is not an administrator on to their own page, keeping the request", async () => {
    const { cookie } = await forgeSession(ctx, freshEmail());
    const res = await request(ctx.app).get(WIZARD).set("Cookie", cookie).redirects(0);
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("/manage?create=1&signedIn=1");
    const page = await request(ctx.app).get(res.headers.location!).set("Cookie", cookie);
    expect(page.status).toBe(200);
    expect(page.text).toContain("manageList.js");
  });

  it("serves an administrator the administrators' page", async () => {
    const { cookie } = await forgeSession(ctx, ADMIN);
    const res = await request(ctx.app).get(WIZARD).set("Cookie", cookie).redirects(0);
    expect(res.status).toBe(200);
    expect(res.text).toContain("adminList.js");
  });

  it("sends an account that has not accepted the Terms to accept them, and back to the wizard afterwards", async () => {
    const { cookie, userId } = await forgeSession(ctx, freshEmail());
    await withoutAgreement(ctx, userId);
    const gate = await request(ctx.app).get(WIZARD).set("Cookie", cookie).redirects(0);
    expect(gate.status).toBe(302);
    const terms = new URL(gate.headers.location!, "http://localhost");
    expect(terms.pathname).toBe("/accept-terms");
    expect(terms.searchParams.get("next")).toBe(WIZARD);
    const accepted = await post("/api/legal/accept-terms", { termsVersion: TERMS_VERSION, next: terms.searchParams.get("next") }, cookie);
    expect(accepted.body).toEqual({ redirect: WIZARD });
    const back = await request(ctx.app).get(WIZARD).set("Cookie", cookie).redirects(0);
    expect(back.headers.location).toBe("/manage?create=1&signedIn=1");
  });

  it("signs in a session that then reaches the wizard page", async () => {
    const { mail } = await ask(freshEmail(), { create: true });
    const signedIn = await followSignInLink(ctx, extractLinkPath(mail)).redirects(0);
    const res = await request(ctx.app).get(signedIn.headers.location!).set("Cookie", sessionOf(signedIn)).redirects(0);
    expect(res.headers.location).toBe("/manage?create=1&signedIn=1");
  });
});
