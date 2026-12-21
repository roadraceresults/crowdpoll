import { betterAuth } from "better-auth";
import { genericOAuth, magicLink } from "better-auth/plugins";
import { APIError, createAuthMiddleware, getOAuthState } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { createHash, randomUUID } from "node:crypto";
import { sql } from "kysely";
import type { Cache } from "../cache/cache.js";
import type { Db } from "../db/client.js";
import type { AppConfig } from "../config.js";
import { sessionKey } from "./sessionCache.js";
import * as mailer from "../email/mailer.js";
import { defaultUserName } from "./username.js";
import { isAllowed, logRefusal } from "./allowlist.js";
import { appleClientSecret } from "./appleSecret.js";
import { emailKey } from "./emailKey.js";
import { adoptInvitations } from "../invitations/invitations.js";
import { parseTab } from "../polls/sharedLink.js";
import type { ObjectStore } from "../trending/publish.js";
import { DEFAULT_AVATAR, refreshProfilePicture } from "./profilePicture.js";
import { storeLoginCode } from "./loginCodes.js";

function refuseNotLaunched(email: string): never {
  logRefusal("session", email);
  throw new APIError("FORBIDDEN", { message: "not-launched", code: "not-launched" });
}

export const LINK_EXPIRY_SECONDS = 15 * 60;
export const NON_PERSISTENT_SESSION_SECONDS = 24 * 60 * 60;

/**
 * The window shared by every email-sending endpoint, built from configuration.
 *
 * 012: was a hard-coded 2 requests / 15 minutes. Both halves are now settable —
 * `ENV_EMAIL_RATE_LIMIT_WINDOW_MINUTES` and
 * `ENV_EMAIL_RATE_LIMIT_MAX_REQUESTS_PER_WINDOW` — because the defaults make manual
 * testing painful: two login links and you are locked out for a quarter of an hour.
 *
 * The operator sets the window in MINUTES; BetterAuth's limiter wants seconds, and
 * this is the one place that conversion happens.
 */
export function emailRateLimit(config: AppConfig): { window: number; max: number } {
  return {
    window: config.emailRateLimitWindowMinutes * 60,
    max: config.emailRateLimitMaxRequestsPerWindow
  };
}

/**
 * Logical endpoint paths metered by BetterAuth's built-in limiter. The
 * limiter runs before route matching, so consuming a path that no library
 * route serves still counts against that path's own per-client window.
 */
export const RATE_LIMITED = {
  createAccount: "/create-account",
  requestLoginLink: "/request-login-link",
  emailChangeRequest: "/email-change-request",
  redeemInvitation: "/redeem-invitation",
  verifyCode: "/verify-code",
  emailEvents: "/email-events"
} as const;

/** Delivery reports accepted from one address per minute: far above what the mail service sends, far below a flood. */
export const EMAIL_EVENTS_PER_MINUTE = 600;

export const VERIFY_CODE_CHECKS_PER_WINDOW = 10;

/** Login tokens minted for server-side consumption, keyed by the mint id that requested them. */
export const mintedTokens = new Map<string, string>();

export type Auth = ReturnType<typeof createAuth>;

const MICROSOFT_CONSUMER_TENANT = "9188040d-6c67-4c5b-b112-36a304b66dad";

function emailByKey(db: Db) {
  return async (email: unknown): Promise<{ email?: string }> => {
    if (typeof email !== "string" || email === "") return {};
    const owner = await db
      .selectFrom("user")
      .select("email")
      .where(emailKey(sql.ref("email")), "=", emailKey(email.toLowerCase()))
      .orderBy("createdAt")
      .executeTakeFirst();
    return owner ? { email: owner.email } : {};
  };
}

function microsoftEmailVerified(profile: Record<string, unknown>): boolean {
  if (typeof profile.email_verified === "boolean") return profile.email_verified;
  const email = profile.email;
  if (typeof email !== "string") return false;
  const listed = (claim: unknown) => Array.isArray(claim) && claim.includes(email);
  return profile.tid === MICROSOFT_CONSUMER_TENANT || listed(profile.verified_primary_email) || listed(profile.verified_secondary_email);
}

function socialProviders(db: Db, config: AppConfig) {
  const byKey = emailByKey(db);
  const { google, apple, microsoft } = config.oauthProviders;
  return {
    ...(google && {
      google: { ...google, mapProfileToUser: (profile: { email?: string }) => byKey(profile.email) }
    }),
    ...(apple && {
      apple: {
        clientId: apple.clientId,
        clientSecret: appleClientSecret(apple),
        mapProfileToUser: (profile: { email?: string }) => byKey(profile.email)
      }
    }),
    ...(microsoft && {
      microsoft: {
        ...microsoft,
        tenantId: "common",
        disableProfilePhoto: true,
        mapProfileToUser: async (profile: Record<string, unknown>) => ({
          ...(await byKey(profile.email)),
          emailVerified: microsoftEmailVerified(profile)
        })
      }
    })
  };
}

function amazonSignin(db: Db, config: AppConfig) {
  const amazon = config.oauthProviders.amazon;
  if (!amazon) return [];
  const byKey = emailByKey(db);
  return [
    genericOAuth({
      config: [
        {
          providerId: "amazon",
          clientId: amazon.clientId,
          clientSecret: amazon.clientSecret,
          authorizationUrl: "https://www.amazon.com/ap/oa",
          tokenUrl: "https://api.amazon.com/auth/o2/token",
          scopes: ["profile"],
          getUserInfo: async (tokens) => {
            const res = await fetch("https://api.amazon.com/user/profile", {
              headers: { Authorization: `Bearer ${tokens.accessToken}` }
            });
            if (!res.ok) return null;
            const profile = (await res.json()) as { user_id?: string; name?: string; email?: string };
            const email = profile.email ?? "";
            return {
              id: profile.user_id ?? "",
              name: profile.name || email.split("@")[0] || "",
              email,
              emailVerified: true
            };
          },
          mapProfileToUser: (profile) => byKey(profile.email)
        }
      ]
    })
  ];
}

export function createAuth(db: Db, config: AppConfig, cache?: Cache, store: ObjectStore | null = null) {
  const auth = betterAuth({
    appName: "NativeAuthOAuth",
    baseURL: config.publicOrigin,
    trustedOrigins: [config.publicOrigin],
    secret: config.betterAuthSecret,
    database: { db, type: "postgres" },
    account: { accountLinking: { enabled: true } },
    session: {
      // Server-side lifetime when "stay logged in" is NOT chosen; the
      // verify route extends stay-logged-in sessions to the configured max.
      expiresIn: NON_PERSISTENT_SESSION_SECONDS
    },
    user: {
      additionalFields: {
        clientId: { type: "string", required: false, input: false },
        clientSecret: { type: "string", required: false, input: false, returned: false },
        userName: { type: "string", required: false, input: false },
        profileAvatar: { type: "string", required: false, input: false },
        status: { type: "string", required: false, input: false }
      }
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const record = user as Record<string, unknown>;
            if (typeof record.email === "string" && !isAllowed(record.email, config)) refuseNotLaunched(record.email);
            const nameSource =
              (typeof record.name === "string" && record.name.trim()) ||
              (typeof record.email === "string" ? record.email : "user");
            return {
              data: {
                ...user,
                image: null,
                clientId: randomUUID(),
                clientSecret: randomUUID(),
                userName: await defaultUserName(db, nameSource),
                profileAvatar: DEFAULT_AVATAR,
                status: "pending"
              }
            };
          }
        }
      },
      session: {
        create: {
          before: async (session) => {
            const userId = String(session.userId);
            if (config.allowlist) {
              const owner = await db.selectFrom("user").select("email").where("id", "=", userId).executeTakeFirst();
              if (owner && !isAllowed(owner.email, config)) refuseNotLaunched(owner.email);
            }
            const revoked = await db.deleteFrom("session").where("userId", "=", userId).returning("token").execute();
            if (revoked.length > 0) {
              console.log(`[auth] Revoked ${revoked.length} prior session(s) for user ${userId}`);
              for (const { token } of revoked) await cache?.del(sessionKey(token)).catch(() => undefined);
            }
            await db
              .updateTable("user")
              .set({ status: "active", updatedAt: new Date() })
              .where("id", "=", userId)
              .where("status", "=", "pending")
              .execute();
            return { data: { ...session, ipAddress: null, userAgent: null } };
          },
          // R2: the logged-in address adopts every invitation with the same email key.
          after: async (session) => {
            const owner = await db.selectFrom("user").select("email").where("id", "=", String(session.userId)).executeTakeFirst();
            if (owner) await adoptInvitations({ db, cache }, owner.email);
          }
        }
      }
    },
    plugins: [
      magicLink({
        expiresIn: LINK_EXPIRY_SECONDS,
        storeToken: "hashed",
        // Accounts are created explicitly by POST /api/auth/create-account;
        // a login link must never create one implicitly.
        disableSignUp: true,
        rateLimit: emailRateLimit(config),
        sendMagicLink: async ({ email, token, metadata }) => {
          if (typeof metadata?.mint === "string") {
            mintedTokens.set(metadata.mint, token);
            return;
          }
          const origin = String(metadata?.origin ?? `http://localhost:${config.port}`);
          const stay = metadata?.stay ? "1" : "0";
          const pid = typeof metadata?.pid === "string" ? metadata.pid : "";
          const tab = parseTab(metadata?.tab);
          const create = !pid && metadata?.create === true;
          const bind = typeof metadata?.bind === "string" ? metadata.bind : "";
          const url = `${origin}/api/auth/verify?token=${encodeURIComponent(token)}&stay=${stay}${pid ? `&PID=${encodeURIComponent(pid)}` : ""}${pid && tab ? `&tab=${tab}` : ""}${create ? "&create=1" : ""}${bind ? `&bind=${encodeURIComponent(bind)}` : ""}`;
          const code = typeof metadata?.code === "string" ? metadata.code : undefined;
          if (code && bind) {
            await storeLoginCode(db, config.betterAuthSecret, {
              bindingHash: bind,
              code,
              email,
              kind: "login",
              linkId: hashToken(token),
              stay: metadata?.stay === true,
              pid: pid || null,
              tab: pid ? tab : null,
              create,
              expiresAt: new Date(Date.now() + LINK_EXPIRY_SECONDS * 1000)
            });
          }
          await mailer.sendLoginLink(email, url, code);
        }
      }),
      ...amazonSignin(db, config)
    ],
    socialProviders: socialProviders(db, config),
    // https://www.better-auth.com/docs/concepts/hooks
    hooks: {
      after: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/callback/:id" && ctx.path !== "/oauth2/callback/:providerId") return;
        const signedIn = ctx.context.newSession;
        if (!signedIn) return;
        // The Stay logged in box, as the emailed link's route shapes it. A failure leaves BetterAuth's
        // 24-hour session and never stops the login.
        try {
          const stay = (await getOAuthState())?.staySignedIn === true;
          if (stay) {
            await db
              .updateTable("session")
              .set({ expiresAt: new Date(Date.now() + config.maxSigninCookieDurationMs) })
              .where("token", "=", signedIn.session.token)
              .execute();
          }
          await setSessionCookie(ctx, signedIn, false, {
            maxAge: stay ? Math.floor(config.maxSigninCookieDurationMs / 1000) : undefined
          });
        } catch (err) {
          console.warn(`[auth] Kept the default session length: ${err instanceof Error ? err.name : "unknown failure"}`);
        }
        if (!store || ctx.params?.id !== "google") return;
        const changed = await refreshProfilePicture({ db, store }, signedIn.user.id);
        if (changed) await cache?.del(sessionKey(signedIn.session.token)).catch(() => undefined);
      })
    },
    onAPIError: config.oauthSignin ? { errorURL: "/login" } : undefined,
    rateLimit: {
      enabled: true,
      storage: "database",
      customRules: {
        [RATE_LIMITED.createAccount]: emailRateLimit(config),
        [RATE_LIMITED.requestLoginLink]: emailRateLimit(config),
        [RATE_LIMITED.emailChangeRequest]: emailRateLimit(config),
        [RATE_LIMITED.redeemInvitation]: emailRateLimit(config),
        [RATE_LIMITED.verifyCode]: { window: emailRateLimit(config).window, max: VERIFY_CODE_CHECKS_PER_WINDOW },
        [RATE_LIMITED.emailEvents]: { window: 60, max: EMAIL_EVENTS_PER_MINUTE }
      }
    },
    advanced: {
      useSecureCookies: false,
      cookies: {
        session_token: {
          name: "session_token",
          attributes: { httpOnly: true, secure: true, sameSite: "lax" }
        },
        state: {
          name: "oauth_state",
          attributes: { httpOnly: true, secure: true, sameSite: "lax" }
        }
      }
    }
  });
  return auth;
}

export async function consumeRateLimit(
  auth: Auth,
  path: (typeof RATE_LIMITED)[keyof typeof RATE_LIMITED],
  clientIp: string,
  config: AppConfig
): Promise<{ limited: false } | { limited: true; nextAllowedAt: Date }> {
  const response = await auth.handler(
    new Request(`http://localhost/api/auth${path}`, {
      method: "POST",
      headers: { "x-forwarded-for": clientIp }
    })
  );
  if (response.status === 429) {
    // The limiter normally reports how long is left; the configured window is the
    // fallback when it does not.
    const retryAfter = Number(
      response.headers.get("x-retry-after") ?? emailRateLimit(config).window
    );
    return { limited: true, nextAllowedAt: new Date(Date.now() + retryAfter * 1000) };
  }
  return { limited: false };
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("base64url");
}

export async function supersedeLoginLinks(db: Db, email: string): Promise<void> {
  await db
    .deleteFrom("verification")
    .where("value", "like", `{"email":"${email.replace(/[\\%_]/g, "\\$&")}"%`)
    .execute();
}
