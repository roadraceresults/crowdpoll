/**
 * LOGIN-VERIFICATION-CODE: the emailed code, checked by POST /api/auth/verify-code and restored by
 * GET /api/auth/verify-code/pending (contracts/api.md A1–A4).
 */
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { hashToken, LINK_EXPIRY_SECONDS } from "../src/auth/auth.js";
import { createAccountIdentifier, issueCreateAccountToken } from "../src/auth/createAccountLinks.js";
import { storeLoginCode } from "../src/auth/loginCodes.js";
import { TERMS_VERSION } from "../src/legal/version.js";
import {
  extractLink,
  extractLinkPath,
  forgeSession,
  restoreTime,
  startTestContext,
  timeShiftMinutes,
  type CapturedMail,
  type TestContext
} from "./helpers/setup.js";

let ctx: TestContext;
let serial = 0;
let nextIp = 1;
const freshIp = () => `10.61.${Math.floor(nextIp / 250)}.${nextIp++ % 250}`;
const freshEmail = (prefix = "coder") => `${prefix}${++serial}@example.com`;
const HOST = "127.0.0.1";
const ORIGIN = `http://${HOST}`;
const AGREE = { acceptedTerms: true, termsVersion: TERMS_VERSION };

beforeAll(async () => {
  ctx = await startTestContext();
});
afterAll(async () => {
  await ctx.stop();
});
afterEach(() => {
  restoreTime();
  vi.restoreAllMocks();
});

function cookies(res: request.Response): string[] {
  return (res.headers["set-cookie"] as unknown as string[] | undefined) ?? [];
}

function codeOf(mail: CapturedMail): string {
  return /\n\n([A-HJKMNP-Z2-9]{4})\n\n/.exec(mail.text)![1]!;
}

interface Sent {
  email: string;
  code: string;
  /** `signin_binding=…`, the cookie the requesting browser now holds. */
  cookie: string;
  mail: CapturedMail;
}

/** A send from a browser, for an existing account unless `newcomer`. */
async function send(email: string, body: Record<string, unknown> = {}, options: { newcomer?: boolean; app?: TestContext } = {}): Promise<Sent> {
  const app = options.app ?? ctx;
  if (!options.newcomer) await forgeSession(app, email);
  const res = await request(app.app)
    .post("/api/auth/request-login-link")
    .set("x-forwarded-for", freshIp())
    .send({ email, staySignedIn: false, ...body });
  expect(res.status).toBe(200);
  const binding = cookies(res).find((c) => c.startsWith("signin_binding="))!;
  expect(binding).toBeDefined();
  const mail = app.sent.at(-1)!;
  expect(mail.to).toBe(email);
  return { email, code: codeOf(mail), cookie: binding.split(";")[0]!, mail };
}

function verify(body: Record<string, unknown>, options: { cookie?: string | null; origin?: string | null; ip?: string; app?: TestContext } = {}) {
  let req = request((options.app ?? ctx).app).post("/api/auth/verify-code").set("Host", HOST);
  if (options.origin !== null) req = req.set("Origin", options.origin ?? ORIGIN);
  if (options.cookie) req = req.set("Cookie", options.cookie);
  return req.set("x-forwarded-for", options.ip ?? freshIp()).send(body);
}

function pending(cookie?: string, app: TestContext = ctx) {
  const req = request(app.app).get("/api/auth/verify-code/pending");
  return cookie ? req.set("Cookie", cookie) : req;
}

// TWEAK02: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
const otherCode = (code: string) => code.slice(0, 3) + (code.endsWith("A") ? "B" : "A");

describe("POST /api/auth/verify-code — an existing account (US1)", () => {
  it("logs in with the emailed code in the same browser, as the link would", async () => {
    const pid = randomUUID();
    const sent = await send(freshEmail(), { staySignedIn: true, pid, tab: "trending" });
    const res = await verify({ code: sent.code }, { cookie: sent.cookie });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ redirect: `/?PID=${pid}&tab=trending&signedIn=1` });
    const session = cookies(res).find((c) => c.startsWith("session_token="))!;
    expect(session).toMatch(/Max-Age=\d+/);
    expect(cookies(res).some((c) => /^signin_binding=;.*Max-Age=0/.test(c))).toBe(true);
  });

  it("accepts the code with a space or a dash, in either case, and without stay gives a browser-session cookie", async () => {
    const sent = await send(freshEmail());
    const res = await verify({ code: `${sent.code.slice(0, 2)} ${sent.code.slice(2)}` }, { cookie: sent.cookie });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ redirect: "/?signedIn=1" });
    expect(cookies(res).find((c) => c.startsWith("session_token="))).not.toMatch(/Max-Age/);
    const dashed = await send(freshEmail());
    expect((await verify({ code: `${dashed.code.slice(0, 2)}-${dashed.code.slice(2)}`.toLowerCase() }, { cookie: dashed.cookie })).status).toBe(200);
  });

  it("answers wrong-code five times, then refuses even the right code as expired", async () => {
    const sent = await send(freshEmail());
    for (let i = 0; i < 5; i++) {
      const res = await verify({ code: otherCode(sent.code) }, { cookie: sent.cookie });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: "That code is not correct. Check the email and try again.", code: "wrong-code" });
    }
    const res = await verify({ code: sent.code }, { cookie: sent.cookie });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "That code has expired. Send a new Log in email.", code: "code-expired" });
  });

  it("counts something other than four of the code's characters as a wrong code (TWEAK02)", async () => {
    const sent = await send(freshEmail());
    expect((await verify({ code: `${sent.code.slice(0, 3)}!` }, { cookie: sent.cookie })).body.code).toBe("wrong-code");
    expect((await verify({ code: "O2B3" }, { cookie: sent.cookie })).body.code).toBe("wrong-code");
    expect((await verify({ code: `${sent.code}2` }, { cookie: sent.cookie })).body.code).toBe("wrong-code");
    expect((await verify({}, { cookie: sent.cookie })).body.code).toBe("wrong-code");
    expect((await verify({ code: sent.code }, { cookie: sent.cookie })).status).toBe(200);
  });

  it("refuses a code after 15 minutes", async () => {
    const sent = await send(freshEmail());
    timeShiftMinutes(16);
    expect((await verify({ code: sent.code }, { cookie: sent.cookie })).body.code).toBe("code-expired");
  });

  it("refuses the code once the email's link was used (FR-013)", async () => {
    const sent = await send(freshEmail());
    const link = await request(ctx.app).get(extractLinkPath(sent.mail)).set("Cookie", sent.cookie).redirects(0);
    expect(link.headers.location).toBe("/?signedIn=1");
    expect((await verify({ code: sent.code }, { cookie: sent.cookie })).body.code).toBe("code-expired");
  });

  it("makes the email's link invalid once the code was used (FR-013)", async () => {
    const sent = await send(freshEmail());
    expect((await verify({ code: sent.code }, { cookie: sent.cookie })).status).toBe(200);
    const link = await request(ctx.app).get(extractLinkPath(sent.mail)).set("Cookie", sent.cookie).redirects(0);
    expect(link.headers.location).toBe("/login?error=invalid-link");
  });

  it("is used once", async () => {
    const sent = await send(freshEmail());
    expect((await verify({ code: sent.code }, { cookie: sent.cookie })).status).toBe(200);
    expect((await verify({ code: sent.code }, { cookie: sent.cookie })).body.code).toBe("code-expired");
  });

  it("refuses the first code after a second send (FR-012)", async () => {
    const email = freshEmail();
    const first = await send(email);
    const res = await request(ctx.app).post("/api/auth/request-login-link").set("x-forwarded-for", freshIp()).set("Cookie", first.cookie).send({ email });
    const second = { code: codeOf(ctx.sent.at(-1)!), cookie: cookies(res).find((c) => c.startsWith("signin_binding="))!.split(";")[0]! };
    expect((await verify({ code: first.code }, { cookie: first.cookie })).body.code).toBe("code-expired");
    if (first.code !== second.code) expect((await verify({ code: first.code }, { cookie: second.cookie })).body.code).toBe("wrong-code");
    expect((await verify({ code: second.code }, { cookie: second.cookie })).status).toBe(200);
  });

  it("refuses a browser without the cookie, or with an unknown one, as expired and counts no try", async () => {
    const sent = await send(freshEmail());
    expect((await verify({ code: sent.code }, { cookie: null })).body.code).toBe("code-expired");
    expect((await verify({ code: sent.code }, { cookie: "signin_binding=someone-else" })).body.code).toBe("code-expired");
    expect((await verify({ code: sent.code }, { cookie: sent.cookie })).status).toBe(200);
  });

  it("counts another browser's code as a wrong try against that browser's own code (FR-014)", async () => {
    const email = freshEmail();
    const first = await send(email);
    const res = await request(ctx.app).post("/api/auth/request-login-link").set("x-forwarded-for", freshIp()).send({ email: freshEmail("other") });
    const otherCookie = cookies(res).find((c) => c.startsWith("signin_binding="))!.split(";")[0]!;
    const otherCode = codeOf(ctx.sent.at(-1)!);
    if (otherCode === first.code) return;
    expect((await verify({ code: first.code }, { cookie: otherCookie })).body.code).toBe("wrong-code");
    expect((await verify({ code: first.code }, { cookie: first.cookie })).status).toBe(200);
  });

  it("refuses a foreign or missing Origin and keeps the code", async () => {
    const sent = await send(freshEmail());
    expect((await verify({ code: sent.code }, { cookie: sent.cookie, origin: "https://evil.example" })).status).toBe(403);
    expect((await verify({ code: sent.code }, { cookie: sent.cookie, origin: null })).status).toBe(403);
    expect((await verify({ code: sent.code }, { cookie: sent.cookie })).status).toBe(200);
  });

  it("limits one client to 10 checks in a window (FR-016)", async () => {
    const ip = freshIp();
    for (let i = 0; i < 10; i++) expect((await verify({ code: "AAAA" }, { ip })).status).toBe(400);
    const limited = await verify({ code: "AAAA" }, { ip });
    expect(limited.status).toBe(429);
    expect(typeof limited.body.nextAllowedAt).toBe("string");
  });

  it("never logs the code or the full address", async () => {
    const log = vi.spyOn(console, "log");
    const email = freshEmail();
    const sent = await send(email);
    await verify({ code: otherCode(sent.code) }, { cookie: sent.cookie });
    await verify({ code: sent.code }, { cookie: sent.cookie });
    await verify({ code: sent.code }, { cookie: sent.cookie });
    const all = log.mock.calls.map((call) => call.map(String).join(" ")).join("\n");
    expect(all).not.toContain(sent.code);
    expect(all).not.toContain(email);
    expect(all).toContain("[auth] Wrong code (1 of 5)");
    expect(all).toContain("[auth] Code accepted for c•••@example.com");
    expect(all).toContain("[auth] Code refused (expired or used)");
  });
});

describe("GET /api/auth/verify-code/pending (A4)", () => {
  it("names the address while a code waits, and 404s otherwise", async () => {
    const email = freshEmail();
    const sent = await send(email);
    const res = await pending(sent.cookie);
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(res.body).toEqual({ email });
    expect((await pending()).status).toBe(404);
    expect((await pending("signin_binding=nobody")).body).toEqual({ error: "No code is waiting." });
    await verify({ code: sent.code }, { cookie: sent.cookie });
    expect((await pending(sent.cookie)).status).toBe(404);
  });

  it("answers 404 once the code expired", async () => {
    const sent = await send(freshEmail());
    timeShiftMinutes(16);
    expect((await pending(sent.cookie)).status).toBe(404);
  });
});

describe("a code for an address with no account (US3, A3 rows 5–7)", () => {
  const userOf = (email: string) => ctx.db.selectFrom("user").selectAll().where("email", "=", email).executeTakeFirst();

  it("opens the Create Account step without using anything up (FR-027a)", async () => {
    const email = freshEmail("newcomer");
    const sent = await send(email, {}, { newcomer: true });
    expect(sent.mail.subject).toBe("Finish creating your CrowdPoll.vote account");
    const res = await verify({ code: sent.code }, { cookie: sent.cookie });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ step: "create-account", email: "n•••@example.com", termsVersion: TERMS_VERSION });
    expect(cookies(res).some((c) => c.startsWith("session_token="))).toBe(false);
    expect(await userOf(email)).toBeUndefined();
    expect((await pending(sent.cookie)).status).toBe(200);
    expect((await verify({ code: sent.code }, { cookie: sent.cookie })).body.step).toBe("create-account");
  });

  it("creates the account with the agreement and logs in; the create-account link is then invalid", async () => {
    const email = freshEmail("newcomer");
    const pid = randomUUID();
    const sent = await send(email, { pid, staySignedIn: true }, { newcomer: true });
    const res = await verify({ code: sent.code, ...AGREE }, { cookie: sent.cookie });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ redirect: `/?PID=${pid}&signedIn=1` });
    expect(cookies(res).find((c) => c.startsWith("session_token="))).toMatch(/Max-Age=\d+/);
    expect(await userOf(email)).toMatchObject({ status: "active", terms_version: TERMS_VERSION });
    const token = new URL(extractLink(sent.mail)).searchParams.get("token")!;
    expect((await request(ctx.app).get(`/api/auth/create-account/link-info?token=${token}`)).status).toBe(404);
    expect((await verify({ code: sent.code, ...AGREE }, { cookie: sent.cookie })).body.code).toBe("code-expired");
  });

  it("refuses a stale Terms version", async () => {
    const email = freshEmail("newcomer");
    const sent = await send(email, {}, { newcomer: true });
    const res = await verify({ code: sent.code, acceptedTerms: true, termsVersion: "stale" }, { cookie: sent.cookie });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("terms-required");
    expect(await userOf(email)).toBeUndefined();
  });

  it("logs in an address that gained an account meanwhile, without the Terms", async () => {
    const email = freshEmail("newcomer");
    const sent = await send(email, {}, { newcomer: true });
    await forgeSession(ctx, email);
    const res = await verify({ code: sent.code }, { cookie: sent.cookie });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ redirect: "/?signedIn=1" });
  });

  it("refuses the code once the create-account link was used", async () => {
    const email = freshEmail("newcomer");
    const sent = await send(email, {}, { newcomer: true });
    const token = new URL(extractLink(sent.mail)).searchParams.get("token")!;
    const created = await request(ctx.app)
      .post("/api/auth/create-account")
      .set("Host", HOST)
      .set("Origin", ORIGIN)
      .set("x-forwarded-for", freshIp())
      .send({ token, ...AGREE });
    expect(created.status).toBe(200);
    expect((await verify({ code: sent.code, ...AGREE }, { cookie: sent.cookie })).body.code).toBe("code-expired");
  });
});

describe("the allowlist", () => {
  let listed: TestContext;
  beforeAll(async () => {
    listed = await startTestContext({ ENV_ALLOWED_EMAILS: "listed@example.com" });
  });
  afterAll(async () => {
    await listed.stop();
  });

  it("refuses a correct code for an address that is not listed", async () => {
    const binding = "allowlist-binding";
    const email = "stranger@example.com";
    const token = await issueCreateAccountToken(listed.db, { email, pid: null, stay: false });
    await storeLoginCode(listed.db, listed.config.betterAuthSecret, {
      bindingHash: hashToken(binding),
      code: "k7m9",
      email,
      kind: "create",
      linkId: createAccountIdentifier(token),
      stay: false,
      pid: null,
      tab: null,
      expiresAt: new Date(Date.now() + LINK_EXPIRY_SECONDS * 1000)
    });
    const res = await verify({ code: "K7M9", ...AGREE }, { cookie: `signin_binding=${binding}`, app: listed });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe("not-launched");
  });
});

describe("oauth mode", () => {
  let oauth: TestContext;
  beforeAll(async () => {
    oauth = await startTestContext({
      ENV_SIGNIN_METHOD: "oauth",
      ENV_OAUTH_GOOGLE_CLIENT_ID: "google-client",
      ENV_OAUTH_GOOGLE_CLIENT_SECRET: "google-secret"
    });
  });
  afterAll(async () => {
    await oauth.stop();
  });

  it("serves neither route", async () => {
    expect((await verify({ code: "A2B3" }, { app: oauth })).status).toBe(404);
    expect((await pending(undefined, oauth)).status).toBe(404);
  });
});
