/**
 * /api/* endpoints (contracts/api-endpoints.md). Express routes wrap the
 * BetterAuth server API: validation, account-existence privacy, per-client
 * rate-limit consumption, and stay-logged-in cookie shaping live here.
 */
import { Router, type Request, type RequestHandler, type Response } from "express";
import { parseCreate, parsePid, parseTab, sharedLinkQuery, signedInPath, type TabName } from "../polls/sharedLink.js";
import type { AppConfig } from "../config.js";
import {
  consumeRateLimit,
  supersedeLoginLinks,
  hashToken,
  mintedTokens,
  LINK_EXPIRY_SECONDS,
  RATE_LIMITED,
  type Auth
} from "../auth/auth.js";
import type { SessionCache } from "../auth/sessionCache.js";
import type { Cache } from "../cache/cache.js";
import type { Db } from "../db/client.js";
import { CHOICE_LABEL_MAX, effectivePermissions, isAdminEmail, type Caller } from "../polls/service.js";
import { bumpContentVersion } from "../polls/versions.js";
import { SERVED_BAR_PALETTE } from "../polls/barPalette.js";
import * as mailer from "../email/mailer.js";
import { randomBytes } from "node:crypto";
import { USERNAME_MAX } from "../auth/username.js";
import { EMAIL_PATTERN, emailKey, emailKeyOf } from "../auth/emailKey.js";
import { findSignInToken, useToken } from "../invitations/tokens.js";
import {
  createAccountIdentifier,
  findCreateAccountToken,
  issueCreateAccountToken,
  useCreateAccountRow,
  useCreateAccountToken
} from "../auth/createAccountLinks.js";
import {
  addressAtTryLimit,
  checkLoginCode,
  normalizeLoginCode,
  deleteLoginCode,
  findLoginCode,
  generateLoginCode,
  storeLoginCode,
  supersedeLoginCodes,
  type LoginCode
} from "../auth/loginCodes.js";
import { NOT_LAUNCHED, isAllowed, logRefusal } from "../auth/allowlist.js";
import { sql } from "kysely";
import { PRIVACY_UPDATED, TERMS_UPDATED, TERMS_VERSION } from "../legal/version.js";
import { recordAgreement } from "../legal/recordAgreement.js";
import { hasAcceptedTerms, safeNext } from "../legal/termsGate.js";
import { deleteAccount } from "../legal/deleteAccount.js";
import { maskIp } from "../auth/maskIp.js";
import { avatarUrl } from "../auth/profilePicture.js";
import { requireHumanCheck, type HumanCheck } from "../auth/humanCheck.js";
import { listingMaxAgeMs } from "../trending/publish.js";
import { isSignInDue, keyedDeviceHashes, recordSignInEvent } from "../votes/deviceEvents.js";
import { hasEverVoted } from "../votes/votePath.js";
import { isTester, RRWEB_REFERENCE, type TestRecordingState } from "../testRecording/activation.js";
import type { RecordingStore } from "../testRecording/store.js";
import { removeAccountRecordings } from "../testRecording/retention.js";

export interface ApiDeps {
  auth: Auth;
  db: Db;
  cache: Cache;
  config: AppConfig;
  sessions: SessionCache;
  pageLoads: RequestHandler;
  humanCheck: HumanCheck | null;
  abuse: { humanCheckSkipped: number };
  testRecording: TestRecordingState;
  assetUrl: (reference: string) => string;
  recordingStore: RecordingStore | null;
}

const EMAIL_MAX = 200;

function parseEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  if (email.length === 0 || email.length > EMAIL_MAX || !EMAIL_PATTERN.test(email)) return null;
  return email;
}

/** The session user's color scheme, set by the session lookup; never chosen reads as light. */
function colorSchemeOf(user: object): "light" | "dark" {
  return (user as { colorScheme?: string }).colorScheme === "dark" ? "dark" : "light";
}

/** Origin of the incoming request (https custom domain behind the proxy). */
function requestOrigin(req: Request): string {
  return `${req.protocol}://${req.get("host")}`;
}

function respondRateLimited(res: Response, nextAllowedAt: Date): void {
  res.status(429).json({
    error: `Too many requests. You can try again at ${nextAllowedAt.toISOString()}.`,
    nextAllowedAt: nextAllowedAt.toISOString()
  });
}

const BINDING_COOKIE = "signin_binding";
const INVALID_LINK = "This login link is invalid or has expired.";
// contracts/api.md A3 rows 2 and 3.
const CODE_EXPIRED = { error: "That code has expired. Send a new Log in email.", code: "code-expired" } as const;
const WRONG_CODE = { error: "That code is not correct. Check the email and try again.", code: "wrong-code" } as const;
const CODE_USED_UP = {
  error: "That code is not correct, and it can no longer be used. Send a new Log in email.",
  code: "code-used-up"
} as const;
const ADDRESS_LIMITED = "Too many wrong codes for this address. Use the link in the email, or try again tomorrow.";
const TERMS_CHANGED = "The Terms of Service or Privacy Policy have changed. Reload the page and accept them again.";

function bindingCookie(value: string, maxAgeSeconds: number): string {
  return `${BINDING_COOKIE}=${value}; Path=/api/auth; Max-Age=${maxAgeSeconds}; HttpOnly; Secure; SameSite=Lax`;
}

function bindingFrom(req: Request): string | null {
  for (const part of (req.headers.cookie ?? "").split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === BINDING_COOKIE) return rest.join("=") || null;
  }
  return null;
}

function notLaunchedPath(pid: string | null, tab: TabName | null = null): string {
  return `/login?error=not-launched${pid ? `&${sharedLinkQuery(pid, tab)}` : ""}`;
}

function invalidLinkPath(pid: string | null, tab: TabName | null = null): string {
  return `/login?error=invalid-link${pid ? `&${sharedLinkQuery(pid, tab)}` : ""}`;
}

function respondMailFailure(res: Response): void {
  res.status(502).json({ error: "Could not send email, try again later" });
}

const wrap =
  (fn: (req: Request, res: Response) => Promise<void>): RequestHandler =>
  (req, res, next) => {
    fn(req, res).catch(next);
  };

/** A deleted account's recordings go at once; what cannot be removed now, the retention sweep removes later. */
async function removeDeletedAccountRecordings(store: RecordingStore, accountId: string): Promise<void> {
  let count = 0;
  try {
    count = (await store.list(`recordings/${accountId}/`)).length;
    await removeAccountRecordings(store, accountId);
  } catch {
    console.error(`[test-recording] Could not remove ${count} recording object(s) of a deleted account; the retention sweep will`);
  }
}

export function createApiRouter(deps: ApiDeps): Router {
  const { auth, db, cache, config, sessions, pageLoads } = deps;
  const router = Router();
  const createAccountCheck = requireHumanCheck(deps, ["create-account"]);
  // Finishing from an emailed create-account link starts no new login, so it needs no human check.
  const humanCheckUnlessLink: RequestHandler = (req, res, next) => {
    if (typeof req.body?.token === "string" && req.body.token) next();
    else createAccountCheck(req, res, next);
  };
  const userIdByEmail = (email: string) =>
    db.selectFrom("user").select("id").where("email", "=", email).executeTakeFirst();
  const userByKey = (email: string, excludeUserId?: string) => {
    let query = db
      .selectFrom("user")
      .select(["id", "email"])
      .where(emailKey(sql.ref("email")), "=", emailKey(email));
    if (excludeUserId) query = query.where("id", "!=", excludeUserId);
    return query.orderBy("createdAt").executeTakeFirst();
  };
  const honeypotFilled = (req: Request): boolean => {
    const value = req.body?.homepage;
    if (typeof value !== "string" || value === "") return false;
    console.log(`[auth] Honeypot filled on ${req.path}; nothing sent`);
    return true;
  };

  const nativeOnly: RequestHandler = (_req, res, next) => {
    if (!config.nativeSignin) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    next();
  };

  router.get("/api/config", (_req, res) => {
    res.setHeader("Cache-Control", "public, max-age=300");
    res.json({
      signinMethod: config.signinMethod,
      oauthProviders: Object.keys(config.oauthProviders),
      // The login card says how long "stay logged in" lasts, from the same setting that enforces it.
      maxSigninCookieDurationMs: config.maxSigninCookieDurationMs,
      deviceEventsEnabled: config.deviceEvents.enabled,
      staySignedInDefault: config.staySignedInDefault,
      // Always the app's own origin: the CDN keeps one copy per object whatever the request's Origin, so a
      // copy cached without Access-Control-Allow-Origin would hide the tab; the objects are still published.
      trendingBaseUrl: "/api/trending",
      assetsBaseUrl: config.spaces ? `${config.spaces.cdnUrl.replace(/\/$/, "")}/assets` : "/assets",
      trendingPollsRecomputeSweepIntervalMs: config.trendingPollsRecomputeSweepIntervalMs,
      newestPollsRecomputeSweepIntervalMs: config.newestPollsRecomputeSweepIntervalMs,
      trendingMaxAgeMs: listingMaxAgeMs(config.trendingPollsRecomputeSweepIntervalMs),
      newestMaxAgeMs: listingMaxAgeMs(config.newestPollsRecomputeSweepIntervalMs),
      floors: config.floors,
      bursts: config.bursts,
      // Off by default: the page then shows no Live Results tab or control, and ignores tab=live.
      liveResultsEnabled: config.liveResultsEnabled,
      maxLiveResultsPerUser: config.maxLiveResultsPerUser,
      liveResultsMaxIdleTimeMs: config.liveResultsMaxIdleTimeMs,
      pollAdminPageRefreshIntervalMs: config.pollAdminPageRefreshIntervalMs,
      maxPrivatePollVoters: config.maxPrivatePollVoters,
      participantsViewportSize: config.participantsViewportSize,
      maxInvitationsPerDay: config.maxInvitationsPerDay,
      // 014: the choices editor counts lines against these as you type, for the
      // same reason as the voter limit above.
      minChoices: config.minChoices,
      maxChoices: config.maxChoices,
      choiceLabelMax: CHOICE_LABEL_MAX,
      // The maximized view's line graph reads its share threshold and refresh
      // timer here; the interval is served post-clamp, usable verbatim.
      lineGraphMinVotePercentage: config.lineGraphMinVotePercentage,
      lineGraphRefreshIntervalMs: config.lineGraphRefreshIntervalMs,
      barPalette: SERVED_BAR_PALETTE,
      termsVersion: TERMS_VERSION,
      // The widget is served by the FCaptcha service on this domain; the site key is public.
      humanCheck: config.humanCheck ? { siteKey: config.humanCheck.siteKey, endpoint: "/fcaptcha" } : null
    });
  });

  /** Whether an email to this address must go without a code; logged here, so every send reports it alike. */
  async function sendsWithoutCode(email: string): Promise<boolean> {
    const limited = await addressAtTryLimit(db, config.betterAuthSecret, email);
    if (limited) logAddressLimited(email);
    return limited;
  }

  function logAddressLimited(email: string): void {
    console.log(`[auth] Code refused: ${mailer.maskAddress(email)} is at its limit of wrong codes`);
  }

  function sentReply(limited: boolean) {
    return { message: "Check your inbox", ...(limited ? { notice: ADDRESS_LIMITED } : {}) };
  }

  async function issueLoginLink(
    req: Request,
    res: Response,
    email: string,
    stay: boolean,
    pid: string | null,
    tab: TabName | null,
    create: boolean,
    withCode: boolean
  ): Promise<void> {
    await supersedeLoginLinks(db, email);
    const binding = randomBytes(24).toString("base64url");
    await supersedeLoginCodes(db, email, hashToken(binding));
    // Server-side call: controlled headers keep the library's CSRF/origin
    // checks out of play behind the deployment proxy.
    await auth.api.signInMagicLink({
      body: {
        email,
        callbackURL: "/",
        metadata: { origin: requestOrigin(req), stay, bind: hashToken(binding), ...(withCode ? { code: generateLoginCode() } : {}), ...(pid ? { pid } : {}), ...(pid && tab ? { tab } : {}), ...(!pid && create ? { create: true } : {}) }
      },
      headers: new Headers()
    });
    res.append("Set-Cookie", bindingCookie(binding, LINK_EXPIRY_SECONDS));
  }

  async function mintLoginToken(email: string): Promise<string> {
    await supersedeLoginLinks(db, email);
    const mint = randomBytes(18).toString("base64url");
    try {
      await auth.api.signInMagicLink({
        body: { email, callbackURL: "/", metadata: { mint } },
        headers: new Headers()
      });
      const token = mintedTokens.get(mint);
      if (!token) throw new Error("No login token was minted");
      return token;
    } finally {
      mintedTokens.delete(mint);
    }
  }

  /**
   * The token form of create-account: the one-time link emailed to an address
   * with no account creates it and logs in, with no second email.
   */
  async function createAccountFromLink(req: Request, res: Response, token: string): Promise<void> {
    if (req.get("origin") !== requestOrigin(req)) {
      console.log("[auth] Create-account link refused: foreign or missing Origin");
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    const link = await findCreateAccountToken(db, token);
    if (!link) {
      console.log("[auth] Create-account link refused (invalid, expired, used, or superseded)");
      res.status(400).json({ error: INVALID_LINK, code: "invalid-link" });
      return;
    }
    const account = await userByKey(link.email);
    if (!account && (req.body?.acceptedTerms !== true || req.body?.termsVersion !== TERMS_VERSION)) {
      console.log("[legal] Create-account refused: terms not accepted");
      res.status(400).json({
        error:
          req.body?.acceptedTerms === true
            ? "The Terms of Service or Privacy Policy have changed. Reload the page and accept them again."
            : "Please accept the Terms of Service to create an account.",
        code: "terms-required"
      });
      return;
    }
    await finishCreateAccount(req, res, { ...link, tab: parseTab(req.body?.tab) }, account, "link", () => useCreateAccountToken(db, token));
  }

  async function finishCreateAccount(
    req: Request,
    res: Response,
    link: { email: string; pid: string | null; stay: boolean; tab: TabName | null; create?: boolean },
    account: { id: string; email: string } | undefined,
    via: "link" | "code",
    useLink: () => Promise<boolean>
  ): Promise<void> {
    const limit = await consumeRateLimit(auth, RATE_LIMITED.createAccount, req.ip ?? "", config);
    if (limit.limited) {
      console.log(`[auth] Create-account rate limit hit for client ${maskIp(req.ip)}`);
      respondRateLimited(res, limit.nextAllowedAt);
      return;
    }
    if (!isAllowed(link.email, config)) {
      logRefusal("create-account", link.email);
      res.status(403).json(NOT_LAUNCHED);
      return;
    }
    if (!(await useLink())) {
      if (via === "link") {
        console.log("[auth] Create-account link refused (invalid, expired, used, or superseded)");
        res.status(400).json({ error: INVALID_LINK, code: "invalid-link" });
      } else {
        console.log("[auth] Code refused (expired or used)");
        res.status(400).json(CODE_EXPIRED);
      }
      return;
    }
    if (!account) {
      const authCtx = await auth.$context;
      const created = await authCtx.internalAdapter.createUser({ email: link.email, name: "", emailVerified: false });
      await recordAgreement(db, sessions, created.id);
    }
    if (await sessions.getSession(req)) await sessions.endSession(req);
    let target: string | null = null;
    try {
      target = await completeSignIn(req, res, await mintLoginToken(account?.email ?? link.email), link.stay, link.pid, link.tab, link.create === true);
    } catch {
      target = null;
    }
    if (!target) {
      console.log(`[auth] Create-account login could not be completed for ${mailer.maskAddress(link.email)}`);
      res.status(500).json({ error: "Something went wrong, please try again later" });
      return;
    }
    console.log(`[auth] Account created from ${via} for ${mailer.maskAddress(link.email)} (${account ? "existing account" : "new account"})`);
    res.json({ redirect: target });
  }

  // GET /api/auth/create-account/link-info?token=…: the token card's facts; writes nothing.
  router.get(
    "/api/auth/create-account/link-info",
    nativeOnly,
    wrap(async (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      const token = typeof req.query.token === "string" ? req.query.token : "";
      const link = await findCreateAccountToken(db, token);
      if (!link) {
        res.status(404).json({ error: INVALID_LINK, code: "invalid-link" });
        return;
      }
      res.json({
        email: mailer.maskAddress(link.email),
        hasAccount: Boolean(await userByKey(link.email)),
        termsVersion: TERMS_VERSION
      });
    })
  );

  router.post(
    "/api/auth/create-account",
    nativeOnly,
    humanCheckUnlessLink,
    wrap(async (req, res) => {
      if (honeypotFilled(req)) {
        res.json({ message: "Check your inbox" });
        return;
      }
      if (typeof req.body?.token === "string" && req.body.token) {
        await createAccountFromLink(req, res, req.body.token);
        return;
      }
      const email = parseEmail(req.body?.email);
      if (!email) {
        res.status(400).json({ error: "Please enter a valid email address (max 200 characters)." });
        return;
      }
      if (req.body?.acceptedTerms !== true || req.body?.termsVersion !== TERMS_VERSION) {
        console.log("[legal] Create-account refused: terms not accepted");
        res.status(400).json({
          error: req.body?.acceptedTerms === true
            ? "The Terms of Service or Privacy Policy have changed. Reload the page and accept them again."
            : "Please accept the Terms of Service to create an account.",
          code: "terms-required"
        });
        return;
      }
      const limit = await consumeRateLimit(auth, RATE_LIMITED.createAccount, req.ip ?? "", config);
      if (limit.limited) {
        console.log(`[auth] Create-account rate limit hit for client ${maskIp(req.ip)}`);
        respondRateLimited(res, limit.nextAllowedAt);
        return;
      }
      if (!isAllowed(email, config)) {
        logRefusal("create-account", email);
        res.status(403).json(NOT_LAUNCHED);
        return;
      }
      const limited = await sendsWithoutCode(email);
      try {
        const existing = await userByKey(email);
        let accountId = existing?.id;
        if (existing) {
          // Same response as a fresh signup (account-existence privacy);
          // an existing account, matched by its email key, gets a normal login link.
          console.log(`[auth] Create-account for existing address ${mailer.maskAddress(email)} — sending login link`);
        } else {
          const authCtx = await auth.$context;
          accountId = (await authCtx.internalAdapter.createUser({ email, name: "", emailVerified: false })).id;
          console.log(`[auth] Created pending account for ${mailer.maskAddress(email)}`);
        }
        await recordAgreement(db, sessions, accountId!);
        await issueLoginLink(req, res, existing?.email ?? email, false, parsePid(req.body?.pid), parseTab(req.body?.tab), parseCreate(req.body?.create), !limited);
      } catch (err) {
        if (err instanceof mailer.MailError) {
          respondMailFailure(res);
          return;
        }
        throw err;
      }
      res.json(sentReply(limited));
    })
  );

  router.post(
    "/api/auth/request-login-link",
    nativeOnly,
    requireHumanCheck(deps, ["login"]),
    wrap(async (req, res) => {
      if (honeypotFilled(req)) {
        res.json({ message: "Check your inbox" });
        return;
      }
      const email = parseEmail(req.body?.email);
      if (!email) {
        res.status(400).json({ error: "Please enter a valid email address (max 200 characters)." });
        return;
      }
      const stay = req.body?.staySignedIn === true;
      const limit = await consumeRateLimit(auth, RATE_LIMITED.requestLoginLink, req.ip ?? "", config);
      if (limit.limited) {
        console.log(`[auth] Login-link rate limit hit for client ${maskIp(req.ip)}`);
        respondRateLimited(res, limit.nextAllowedAt);
        return;
      }
      if (!isAllowed(email, config)) {
        logRefusal("login", email);
        res.status(403).json(NOT_LAUNCHED);
        return;
      }
      const limited = await sendsWithoutCode(email);
      try {
        const existing = await userIdByEmail(email);
        if (existing) {
          await issueLoginLink(req, res, email, stay, parsePid(req.body?.pid), parseTab(req.body?.tab), parseCreate(req.body?.create), !limited);
          console.log(`[auth] Login link sent to ${mailer.maskAddress(email)}`);
        } else {
          const pid = parsePid(req.body?.pid);
          const tab = parseTab(req.body?.tab);
          const create = !pid && parseCreate(req.body?.create);
          const binding = randomBytes(24).toString("base64url");
          await supersedeLoginCodes(db, email, hashToken(binding));
          const token = await issueCreateAccountToken(db, { email, pid, stay, create });
          const code = limited ? undefined : generateLoginCode();
          if (code) {
            await storeLoginCode(db, config.betterAuthSecret, {
              bindingHash: hashToken(binding),
              code,
              email,
              kind: "create",
              linkId: createAccountIdentifier(token),
              stay,
              pid,
              tab: pid ? tab : null,
              create,
              expiresAt: new Date(Date.now() + LINK_EXPIRY_SECONDS * 1000)
            });
          }
          res.append("Set-Cookie", bindingCookie(binding, LINK_EXPIRY_SECONDS));
          await mailer.sendCreateAccountInvitation(
            email,
            `${requestOrigin(req)}/create-account?token=${token}${pid ? `&${sharedLinkQuery(pid, req.body?.tab)}` : create ? "&create=1" : ""}`,
            code
          );
          console.log(`[auth] Login link requested for unknown address ${mailer.maskAddress(email)} — invitation sent`);
        }
      } catch (err) {
        if (err instanceof mailer.MailError) {
          respondMailFailure(res);
          return;
        }
        throw err;
      }
      res.json(sentReply(limited));
    })
  );

  async function completeSignIn(
    req: Request,
    res: Response,
    token: string,
    stay: boolean,
    pid: string | null,
    tab: TabName | null = null,
    create = false
  ): Promise<string | null> {
    const verifyResponse = await auth.api.magicLinkVerify({
      query: { token, callbackURL: "/" },
      headers: new Headers({ "x-forwarded-for": req.ip ?? "" }),
      asResponse: true
    });
    const setCookies = verifyResponse.headers.getSetCookie();
    const sessionCookie = setCookies.find((c) => c.startsWith("session_token="));
    const location = verifyResponse.headers.get("location") ?? "";
    if (!sessionCookie || new URL(location, "http://localhost").searchParams.has("error")) {
      console.log("[auth] Login link refused (invalid, expired, used, or superseded)");
      return null;
    }

    const attrs = sessionCookie
      .split(";")
      .map((p) => p.trim())
      .filter((p) => !/^(max-age|expires)=/i.test(p));
    if (stay) {
      const maxAgeSeconds = Math.floor(config.maxSigninCookieDurationMs / 1000);
      attrs.push(`Max-Age=${maxAgeSeconds}`);
      const rawSessionToken = decodeURIComponent(
        sessionCookie.slice("session_token=".length).split(";")[0]!
      ).split(".")[0]!;
      await db
        .updateTable("session")
        .set({ expiresAt: new Date(Date.now() + config.maxSigninCookieDurationMs) })
        .where("token", "=", rawSessionToken)
        .execute();
    }
    res.setHeader("Set-Cookie", [attrs.join("; "), bindingCookie("", 0)]);
    console.log(`[auth] Login completed (staySignedIn=${stay})`);
    return signedInPath(pid, tab, create);
  }

  /** The account and request time of an unused, unexpired login link; reads only (A5). */
  async function pendingLink(token: string): Promise<{ email: string; requestedAt: Date } | null> {
    if (!token) return null;
    const row = await db
      .selectFrom("verification")
      .select(["value", "createdAt", "expiresAt"])
      .where("identifier", "=", hashToken(token))
      .executeTakeFirst();
    if (!row || new Date(row.expiresAt).getTime() <= Date.now()) return null;
    try {
      const value = JSON.parse(row.value) as { email?: unknown };
      return typeof value.email === "string"
        ? { email: value.email, requestedAt: new Date(row.createdAt ?? Date.now()) }
        : null;
    } catch {
      return null;
    }
  }

  router.get(
    "/api/auth/verify",
    nativeOnly,
    wrap(async (req, res) => {
      const token = typeof req.query.token === "string" ? req.query.token : "";
      const stay = req.query.stay === "1";
      const pid = parsePid(req.query.PID);
      const tab = parseTab(req.query.tab);
      const create = parseCreate(req.query.create);
      const bind = typeof req.query.bind === "string" ? req.query.bind : "";
      const binding = bindingFrom(req);
      if (config.allowlist) {
        const link = await pendingLink(token);
        if (link && !isAllowed(link.email, config)) {
          logRefusal("session", link.email);
          res.redirect(notLaunchedPath(pid, tab));
          return;
        }
      }
      if (token && bind && binding && hashToken(binding) === bind) {
        const target = await completeSignIn(req, res, token, stay, pid, tab, create);
        res.redirect(target ?? invalidLinkPath(pid, tab));
        return;
      }
      if (!(await pendingLink(token))) {
        console.log("[auth] Login link refused (invalid, expired, used, or superseded)");
        res.redirect(invalidLinkPath(pid, tab));
        return;
      }
      console.log("[auth] Login link opened without its binding; asking for confirmation");
      const query = new URLSearchParams({ token, stay: stay ? "1" : "0" });
      if (pid) query.set("PID", pid);
      if (pid && tab) query.set("tab", tab);
      if (!pid && create) query.set("create", "1");
      res.redirect(`/confirm-signin?${query.toString()}`);
    })
  );

  // GET /api/auth/link-info?token=… (A5)
  router.get(
    "/api/auth/link-info",
    nativeOnly,
    wrap(async (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      const link = await pendingLink(typeof req.query.token === "string" ? req.query.token : "");
      if (!link) {
        res.status(404).json({ error: INVALID_LINK });
        return;
      }
      res.json({ email: mailer.maskAddress(link.email), requestedAt: link.requestedAt.toISOString() });
    })
  );

  // POST /api/auth/confirm-signin (A6): the same-origin check stops another
  // site signing a visitor into an account of its choosing.
  router.post(
    "/api/auth/confirm-signin",
    nativeOnly,
    wrap(async (req, res) => {
      if (req.get("origin") !== requestOrigin(req)) {
        console.log("[auth] Confirm-signin refused: foreign or missing Origin");
        res.status(403).json({ error: "Forbidden" });
        return;
      }
      const token = typeof req.body?.token === "string" ? req.body.token : "";
      const pid = parsePid(req.body?.pid);
      const tab = parseTab(req.body?.tab);
      if (config.allowlist) {
        const link = await pendingLink(token);
        if (link && !isAllowed(link.email, config)) {
          logRefusal("session", link.email);
          res.status(403).json({ ...NOT_LAUNCHED, redirect: notLaunchedPath(pid, tab) });
          return;
        }
      }
      const target = token ? await completeSignIn(req, res, token, req.body?.stay === true, pid, tab, parseCreate(req.body?.create)) : null;
      if (!target) {
        res.status(400).json({ error: INVALID_LINK, redirect: invalidLinkPath(pid, tab) });
        return;
      }
      res.json({ redirect: target });
    })
  );

  /** A correct code for an address with no account: the Create Account step, then the account (A3 rows 5–7). */
  async function finishCodeForNewAddress(req: Request, res: Response, row: LoginCode): Promise<void> {
    const account = await userByKey(row.email);
    if (!account && req.body?.acceptedTerms !== true) {
      res.json({ step: "create-account", email: mailer.maskAddress(row.email), termsVersion: TERMS_VERSION });
      return;
    }
    if (!account && req.body?.termsVersion !== TERMS_VERSION) {
      console.log("[legal] Create-account refused: terms not accepted");
      res.status(400).json({ error: TERMS_CHANGED, code: "terms-required" });
      return;
    }
    const link = { email: row.email, pid: row.pid, stay: row.stay, tab: parseTab(row.tab), create: row.create };
    await finishCreateAccount(req, res, link, account, "code", async () => {
      const used = await useCreateAccountRow(db, row.linkId);
      await deleteLoginCode(db, row.bindingHash);
      return used;
    });
  }

  // POST /api/auth/verify-code (A3): the emailed code, entered in the browser that asked for it.
  router.post(
    "/api/auth/verify-code",
    nativeOnly,
    wrap(async (req, res) => {
      if (req.get("origin") !== requestOrigin(req)) {
        console.log("[auth] Verify-code refused: foreign or missing Origin");
        res.status(403).json({ error: "Forbidden" });
        return;
      }
      const limit = await consumeRateLimit(auth, RATE_LIMITED.verifyCode, req.ip ?? "", config);
      if (limit.limited) {
        console.log(`[auth] Verify-code rate limit hit for client ${maskIp(req.ip)}`);
        respondRateLimited(res, limit.nextAllowedAt);
        return;
      }
      const binding = bindingFrom(req);
      const row = await findLoginCode(db, binding ? hashToken(binding) : null, config.loginTryLimit);
      if (!row) {
        console.log("[auth] Code refused (expired or used)");
        res.status(400).json(CODE_EXPIRED);
        return;
      }
      const typed = normalizeLoginCode(req.body?.code);
      const { result, tries } = await checkLoginCode(db, config.betterAuthSecret, row, typed, config.loginTryLimit);
      if (result === "address-limited") {
        logAddressLimited(row.email);
        res.status(400).json({ error: ADDRESS_LIMITED, code: "address-limited" });
        return;
      }
      if (result === "expired") {
        console.log("[auth] Code refused (expired or used)");
        res.status(400).json(CODE_EXPIRED);
        return;
      }
      if (result !== "right") {
        console.log(`[auth] Wrong code (${tries} of ${config.loginTryLimit})`);
        res.status(400).json(result === "used-up" ? CODE_USED_UP : WRONG_CODE);
        return;
      }
      if (!isAllowed(row.email, config)) {
        logRefusal("login", row.email);
        res.status(403).json(NOT_LAUNCHED);
        return;
      }
      if (row.kind === "create") {
        await finishCodeForNewAddress(req, res, row);
        return;
      }
      await deleteLoginCode(db, row.bindingHash);
      let target: string | null = null;
      try {
        target = await completeSignIn(req, res, await mintLoginToken(row.email), row.stay, row.pid, parseTab(row.tab), row.create);
      } catch {
        target = null;
      }
      if (!target) {
        console.log(`[auth] Code login could not be completed for ${mailer.maskAddress(row.email)}`);
        res.status(500).json({ error: "Something went wrong, please try again later" });
        return;
      }
      console.log(`[auth] Code accepted for ${mailer.maskAddress(row.email)}`);
      res.json({ redirect: target });
    })
  );

  router.get(
    "/api/auth/verify-code/pending",
    nativeOnly,
    wrap(async (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      const binding = bindingFrom(req);
      const row = await findLoginCode(db, binding ? hashToken(binding) : null, config.loginTryLimit);
      if (!row || (await addressAtTryLimit(db, config.betterAuthSecret, row.email))) {
        res.status(404).json({ error: "No code is waiting." });
        return;
      }
      res.json({ email: row.email });
    })
  );

  // GET /api/invitations/link-info?PID=…&token=… (A2): the confirmation card's facts; writes nothing.
  router.get(
    "/api/invitations/link-info",
    nativeOnly,
    wrap(async (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      const pid = parsePid(req.query.PID);
      const token = typeof req.query.token === "string" ? req.query.token : "";
      const link = pid ? await findSignInToken(db, pid, token) : null;
      if (!link) {
        res.status(404).json({ error: "invalid-invitation", redirect: pid ? `/?PID=${pid}` : "/login?error=invalid-link" });
        return;
      }
      const session = await sessions.getSession(req);
      const signedInAs =
        session && emailKeyOf(session.user.email) !== emailKeyOf(link.email) ? mailer.maskAddress(session.user.email) : null;
      res.json({
        email: mailer.maskAddress(link.email),
        hasAccount: Boolean(await userByKey(link.email)),
        signedInAs,
        termsVersion: TERMS_VERSION,
        staySignedInDefault: config.staySignedInDefault,
        providers: Object.keys(config.oauthProviders)
      });
    })
  );

  router.post(
    "/api/invitations/redeem",
    nativeOnly,
    requireHumanCheck(deps, ["invite"]),
    wrap(async (req, res) => {
      if (req.get("origin") !== requestOrigin(req)) {
        console.log("[invite] Redeem refused: foreign or missing Origin");
        res.status(403).json({ error: "Forbidden" });
        return;
      }
      const pid = parsePid(req.body?.pid);
      const token = typeof req.body?.token === "string" ? req.body.token : "";
      const link = pid ? await findSignInToken(db, pid, token) : null;
      if (!pid || !link) {
        console.log("[invite] Redeem of a link that cannot log in");
        res.json({ redirect: pid ? `/?PID=${pid}` : "/" });
        return;
      }
      const account = await userByKey(link.email);
      if (!account && (req.body?.acceptedTerms !== true || req.body?.termsVersion !== TERMS_VERSION)) {
        console.log("[invite] Redeem refused: terms not accepted");
        res.status(400).json({
          error:
            req.body?.acceptedTerms === true
              ? "The Terms of Service or Privacy Policy have changed. Reload the page and accept them again."
              : "Please accept the Terms of Service to create an account.",
          code: "terms-required"
        });
        return;
      }
      const limit = await consumeRateLimit(auth, RATE_LIMITED.redeemInvitation, req.ip ?? "", config);
      if (limit.limited) {
        console.log(`[invite] Redeem rate limit hit for client ${maskIp(req.ip)}`);
        respondRateLimited(res, limit.nextAllowedAt);
        return;
      }
      if (!isAllowed(link.email, config)) {
        logRefusal("redeem-invitation", link.email);
        res.status(403).json({ ...NOT_LAUNCHED, redirect: notLaunchedPath(pid) });
        return;
      }
      const session = await sessions.getSession(req);
      if (session && emailKeyOf(session.user.email) !== emailKeyOf(link.email)) {
        if (req.body?.signOut !== true) {
          console.log("[invite] Redeem refused: logged in as another account");
          res.status(409).json({ error: "Logged in as another account.", code: "other-account" });
          return;
        }
        await sessions.endSession(req);
      }
      if (!account) {
        const authCtx = await auth.$context;
        const created = await authCtx.internalAdapter.createUser({ email: link.email, name: "", emailVerified: false });
        await recordAgreement(db, sessions, created.id);
      }
      let minted: string;
      try {
        minted = await mintLoginToken(account?.email ?? link.email);
      } catch {
        console.log(`[invite] Login could not be completed for ${mailer.maskAddress(link.email)}`);
        res.status(500).json({ error: "Something went wrong, please try again later" });
        return;
      }
      if (!(await useToken(db, pid, token))) {
        console.log("[invite] Redeem of a link that cannot log in");
        res.json({ redirect: `/?PID=${pid}` });
        return;
      }
      const target = await completeSignIn(req, res, minted, req.body?.stay === true, pid);
      if (!target) {
        console.log(`[invite] Login could not be completed for ${mailer.maskAddress(link.email)}`);
        res.status(500).json({ error: "Something went wrong, please try again later" });
        return;
      }
      console.log(`[invite] Invitation redeemed for ${mailer.maskAddress(link.email)} (${account ? "existing account" : "new account"})`);
      res.json({ redirect: target });
    })
  );

  router.post(
    "/api/auth/logout",
    wrap(async (req, res) => {
      const session = await sessions.getSession(req);
      if (!session) {
        res.status(401).json({ error: "Not logged in" });
        return;
      }
      const clearCookie = await sessions.endSession(req);
      if (clearCookie) res.setHeader("Set-Cookie", clearCookie);
      console.log(`[auth] User ${session.user.id} logged out`);
      res.status(204).end();
    })
  );

  router.get(
    "/api/me",
    pageLoads,
    wrap(async (req, res) => {
      const session = await sessions.getSession(req);
      // A guest is an expected answer, not an error: 200 and null, so the browser logs no failed request.
      if (!session) {
        res.status(200).json(null);
        return;
      }
      const user = session.user as typeof session.user & {
        userName?: string;
        profileAvatar?: string;
        status?: string;
      };
      if (config.deviceEvents.enabled && hasAcceptedTerms(session)) {
        // A 304 leaves a browser's stored headers in place, so a stored copy would keep saying due after the report.
        res.setHeader("Cache-Control", "no-store");
        if (await isSignInDue(cache, session.session.id)) res.setHeader("X-Device-Login-Due", "1");
      }
      const acceptedVersion = (session.user as { termsVersion?: string | null }).termsVersion ?? "";
      res.json({
        userName: user.userName,
        // OAuth mode: provider-supplied, read-only (not editable via PATCH).
        emailAddress: user.email,
        profileAvatar: avatarUrl(user.profileAvatar, config),
        status: user.status,
        isAdmin: isAdminEmail(user.email, config),
        permissions: effectivePermissions(user as Caller, config),
        termsAccepted: hasAcceptedTerms(session),
        termsFirstAcceptance: !acceptedVersion,
        termsUpdated: acceptedVersion < TERMS_UPDATED,
        privacyUpdated: acceptedVersion < PRIVACY_UPDATED,
        colorScheme: colorSchemeOf(session.user),
        // A rendering hint: the page shows a first-time voter how to vote.
        everVoted: await hasEverVoted(db, user.email),
        ...(deps.testRecording.active && isTester(config, user.email)
          ? { testRecording: { rrwebUrl: deps.assetUrl(RRWEB_REFERENCE) } }
          : {})
      });
    })
  );

  // POST /api/me/device-login (A4); the terms gate refuses it before acceptance.
  router.post(
    "/api/me/device-login",
    pageLoads,
    wrap(async (req, res) => {
      const session = await sessions.getSession(req);
      if (!session) {
        res.status(401).json({ error: "Not signed in" });
        return;
      }
      if (config.deviceEvents.enabled) {
        await recordSignInEvent(
          { db, cache },
          {
            sessionId: session.session.id,
            accountId: session.user.id,
            hashes: keyedDeviceHashes(req.get("x-device-fingerprint"), config.deviceEvents.key),
            ttlMs: config.maxSigninCookieDurationMs
          }
        );
      }
      res.status(204).end();
    })
  );

  // DELETE /api/me (A8)
  router.delete(
    "/api/me",
    wrap(async (req, res) => {
      if (req.get("origin") !== requestOrigin(req)) {
        console.log("[account] Delete refused: foreign or missing Origin");
        res.status(403).json({ error: "Forbidden" });
        return;
      }
      const session = await sessions.getSession(req);
      if (!session) {
        res.status(401).json({ error: "Not logged in" });
        return;
      }
      if (req.body?.confirm !== "DELETE") {
        res.status(400).json({ error: "Type DELETE to confirm." });
        return;
      }
      const address = session.user.email;
      let deletion;
      try {
        deletion = await deleteAccount({ db, cache }, { id: session.user.id, email: address });
      } catch (err) {
        console.error(`[account] Could not delete the account for ${mailer.maskAddress(address)}:`, err);
        res.status(500).json({ error: "Your account could not be deleted. Nothing was changed; please try again." });
        return;
      }
      console.log(
        `[account] Deleted account for ${mailer.maskAddress(address)}: ${deletion.pollsDeleted} poll(s) deleted, ${deletion.votesAnonymized} vote(s) anonymized`
      );
      if (deps.recordingStore) await removeDeletedAccountRecordings(deps.recordingStore, session.user.id);
      res.setHeader("Set-Cookie", "session_token=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax");
      try {
        await mailer.sendAccountDeleted(requestOrigin(req), address);
      } catch (err) {
        console.error(`[account] Could not send the deletion notice to ${mailer.maskAddress(address)}:`, err);
      }
      res.json({ redirect: "/" });
    })
  );

  // POST /api/legal/accept-terms (A7)
  router.post(
    "/api/legal/accept-terms",
    wrap(async (req, res) => {
      if (req.get("origin") !== requestOrigin(req)) {
        console.log("[legal] Accept-terms refused: foreign or missing Origin");
        res.status(403).json({ error: "Forbidden" });
        return;
      }
      const session = await sessions.getSession(req);
      if (!session) {
        res.status(401).json({ error: "Not logged in" });
        return;
      }
      if (req.body?.termsVersion !== TERMS_VERSION) {
        res.status(400).json({ error: "The Terms of Service or Privacy Policy have changed. Reload the page and accept them again.", code: "terms-required" });
        return;
      }
      await recordAgreement(db, sessions, session.user.id);
      console.log(`[legal] Terms ${TERMS_VERSION} accepted by user ${session.user.id}`);
      res.json({ redirect: safeNext(req.body?.next) });
    })
  );

  router.patch(
    "/api/me",
    wrap(async (req, res) => {
      const session = await sessions.getSession(req);
      if (!session) {
        res.status(401).json({ error: "Not logged in" });
        return;
      }
      const body = (req.body ?? {}) as Record<string, unknown>;
      const renaming = "userName" in body;
      const choosingScheme = "colorScheme" in body;
      if (!renaming && !choosingScheme) {
        res.status(400).json({ error: "Nothing to change." });
        return;
      }
      const userName = typeof body.userName === "string" ? body.userName.trim() : "";
      if (renaming && (userName.length === 0 || userName.length > USERNAME_MAX)) {
        res.status(400).json({
          error: `Please enter a userName between 1 and ${USERNAME_MAX} characters.`
        });
        return;
      }
      const colorScheme = body.colorScheme;
      if (choosingScheme && colorScheme !== "light" && colorScheme !== "dark") {
        res.status(400).json({ error: 'Color scheme must be "light" or "dark".' });
        return;
      }
      try {
        // The unique index on lower("userName") is the single source of truth for
        // name collisions; the rename also reaches every poll the user created.
        // A color scheme alone touches only the user row.
        await db.transaction().execute(async (trx) => {
          await trx
            .updateTable("user")
            .set({
              ...(renaming ? { userName } : {}),
              ...(choosingScheme ? { color_scheme: colorScheme as string } : {}),
              updatedAt: new Date()
            })
            .where("id", "=", session.user.id)
            .execute();
          if (!renaming) return;
          const created = await trx
            .updateTable("polls")
            .set({ created_by_name: userName })
            .where("created_by_id", "=", session.user.id)
            .returning("id")
            .execute();
          for (const { id } of created) await bumpContentVersion(trx, cache, id);
        });
      } catch (err) {
        if (err instanceof Error && "code" in err && (err as { code: unknown }).code === "23505") {
          res.status(409).json({ error: "That userName is already in use." });
          return;
        }
        throw err;
      }
      await sessions.forgetUserSessions(session.user.id);
      if (renaming) console.log(`[profile] User ${session.user.id} renamed to "${userName}"`);
      if (choosingScheme) console.log(`[settings] User ${session.user.id} color scheme set to ${colorScheme}`);
      const user = session.user as typeof session.user & {
        userName?: string;
        profileAvatar?: string;
        status?: string;
      };
      res.json({
        userName: renaming ? userName : user.userName,
        emailAddress: user.email,
        profileAvatar: avatarUrl(user.profileAvatar, config),
        status: user.status,
        colorScheme: choosingScheme ? colorScheme : colorSchemeOf(session.user)
      });
    })
  );

  router.post(
    "/api/me/email-change",
    nativeOnly,
    wrap(async (req, res) => {
      if (!config.nativeSignin) {
        res.status(404).json({ error: "Not found" });
        return;
      }
      const session = await sessions.getSession(req);
      if (!session) {
        res.status(401).json({ error: "Not logged in" });
        return;
      }
      if (honeypotFilled(req)) {
        res.status(202).json({ message: "Verification sent to new address" });
        return;
      }
      const newEmail = parseEmail(req.body?.newEmail);
      if (!newEmail) {
        res.status(400).json({ error: "Please enter a valid email address (max 200 characters)." });
        return;
      }
      const oldEmail = session.user.email.toLowerCase();
      if (newEmail === oldEmail) {
        res.status(400).json({ error: "That is already this account's email address." });
        return;
      }
      if (await userByKey(newEmail, session.user.id)) {
        res.status(409).json({ error: "That email address is already in use." });
        return;
      }
      const limit = await consumeRateLimit(auth, RATE_LIMITED.emailChangeRequest, req.ip ?? "", config);
      if (limit.limited) {
        console.log(`[profile] Email-change rate limit hit for client ${maskIp(req.ip)}`);
        respondRateLimited(res, limit.nextAllowedAt);
        return;
      }
      if (!isAllowed(newEmail, config)) {
        logRefusal("email-change", newEmail);
        res.status(403).json(NOT_LAUNCHED);
        return;
      }

      const userId = session.user.id;

      const prior = await db
        .selectFrom("email_change_requests")
        .select("token_hash")
        .where("user_id", "=", userId)
        .execute();
      if (prior.length > 0) {
        await db
          .deleteFrom("verification")
          .where("identifier", "in", prior.map((p) => p.token_hash))
          .execute();
        await db.deleteFrom("email_change_requests").where("user_id", "=", userId).execute();
      }

      const token = randomBytes(24).toString("base64url");
      const tokenHash = hashToken(token);
      const authCtx = await auth.$context;
      await authCtx.internalAdapter.createVerificationValue({
        identifier: tokenHash,
        value: JSON.stringify({
          purpose: "email-change",
          userId: session.user.id,
          newEmail,
          oldEmail
        }),
        expiresAt: new Date(Date.now() + LINK_EXPIRY_SECONDS * 1000)
      });
      await db
        .insertInto("email_change_requests")
        .values({ user_id: userId, new_email: newEmail, old_email: oldEmail, token_hash: tokenHash, created_at: new Date() })
        .execute();

      try {
        await mailer.sendEmailChangeVerification(
          newEmail,
          `${requestOrigin(req)}/api/me/email-change/verify?token=${encodeURIComponent(token)}`
        );
      } catch (err) {
        if (err instanceof mailer.MailError) {
          respondMailFailure(res);
          return;
        }
        throw err;
      }
      console.log(`[profile] Email-change verification sent for user ${session.user.id}`);
      res.status(202).json({ message: "Verification sent to new address" });
    })
  );

  router.get(
    "/api/me/email-change/verify",
    nativeOnly,
    wrap(async (req, res) => {
      const fail = () => {
        console.log("[profile] Email-change link refused (invalid, expired, used, or superseded)");
        res.redirect("/profile?error=invalid-link");
      };
      const token = typeof req.query.token === "string" ? req.query.token : "";
      if (!token) {
        fail();
        return;
      }
      const authCtx = await auth.$context;
      const consumed = await authCtx.internalAdapter.consumeVerificationValue(hashToken(token));
      if (!consumed) {
        fail();
        return;
      }
      let change: { purpose?: string; userId?: string; newEmail?: string; oldEmail?: string };
      try {
        change = JSON.parse(consumed.value);
      } catch {
        fail();
        return;
      }
      if (change.purpose !== "email-change" || !change.userId || !change.newEmail || !change.oldEmail) {
        fail();
        return;
      }
      if (!isAllowed(change.newEmail, config)) {
        logRefusal("email-change", change.newEmail);
        res.redirect("/profile?error=not-launched");
        return;
      }
      // Two accounts can race for the same new address; the first verified
      // change wins (spec edge case).
      if (await userByKey(change.newEmail, change.userId)) {
        console.log("[profile] Email-change refused at consume: address now in use");
        res.redirect("/profile?error=invalid-link");
        return;
      }
      await authCtx.internalAdapter.updateUser(change.userId, { email: change.newEmail });
      await db.deleteFrom("email_change_requests").where("user_id", "=", change.userId).execute();
      await sessions.forgetUserSessions(change.userId);
      console.log(`[profile] Email address changed for user ${change.userId}`);
      try {
        await mailer.sendEmailChangeNotice(requestOrigin(req), change.oldEmail, change.newEmail);
      } catch (err) {
        // The change is already committed; a failed notice must not undo it.
        console.error("[profile] Could not send change notice to old address:", err);
      }
      res.redirect("/profile?changed=1");
    })
  );

  return router;
}
