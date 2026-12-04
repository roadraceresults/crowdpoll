/**
 * HTML page routes: /, /login, /create-account, /profile (contract "Pages"),
 * plus /admin (contracts/page-routes.md,
 * 004-realtime-poll-voting). The /profile page is guarded — guests are
 * redirected to log in (FR-014). The /login page is guarded the other way
 * — a logged-in user is redirected home instead of ever seeing the login
 * form (FR-008/FR-009). The /admin page is open to administrators and poll
 * creators.
 */
import { Router, type NextFunction, type Request, type RequestHandler, type Response } from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AppConfig } from "../config.js";
import type { SessionCache } from "../auth/sessionCache.js";
import type { Cache } from "../cache/cache.js";
import type { Db } from "../polls/store.js";
import { projectPoll } from "../polls/versions.js";
import { previewMessageOf, renderLoginPage } from "../seo/loginPage.js";
import { canReachAdmin, createRequireAdmin, isAdminEmail, type Caller } from "../polls/service.js";
import { landingUrl, parsePid, parseTab, resolveSharedLink, sharedLinkQuery } from "../polls/sharedLink.js";
import { findSignInToken, useToken } from "../invitations/tokens.js";
import { emailKeyOf } from "../auth/emailKey.js";
import { createAssetServing } from "./assets.js";
import { hasAcceptedTerms, safeNext } from "../legal/termsGate.js";
import { isIndexable, isOpenOrClosed } from "../polls/access.js";

const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public");

export interface PageDeps {
  sessions: SessionCache;
  config: AppConfig;
  db: Db;
  cache: Cache;
}

const wrap =
  (fn: (req: Request, res: Response) => Promise<void>): RequestHandler =>
  (req, res, next) => {
    fn(req, res).catch(next);
  };

export function createPagesRouter({ sessions, config, db, cache }: PageDeps): Router {
  const router = Router();
  const assets = createAssetServing(publicDir, config);
  const page = (name: string, status = 200, cacheControl?: string) => assets.sendPage(name, status, cacheControl);
  const publicPage = (name: string, canonicalPath: string) => assets.sendPage(name, 200, undefined, canonicalPath);
  /**
   * 013 FR-042: the page routes answer a refusal with a page. The API router
   * builds its own instance from the same factory and keeps JSON (FR-045) —
   * the shape is a parameter here precisely so that stays true.
   *
   * 403 is kept: the request is still refused, and a 200 would report a
   * successful load to caches, crawlers and monitoring.
   */
  const requireCreator = createRequireAdmin({
    sessions,
    config,
    allow: (user) => canReachAdmin(user, config),
    refuse: (res) => {
      console.log("[admin] Refused an unauthorised visitor");
      page("not-authorized.html", 403)(res.req, res, () => undefined);
    }
  });

  router.use("/assets", assets.fingerprinted);

  router.get(
    "/",
    wrap(async (req, res) => {
      const pid = parsePid(req.query.PID);
      if (!pid) {
        publicPage("index.html", "/")(req, res, () => undefined);
        return;
      }
      const session = await sessions.getSession(req);
      if (!session) {
        // A poll search engines may index has a page of its own a guest can read; any other needs a login.
        const row = await db
          .selectFrom("polls")
          .select(["poll_visibility", "poll_state", "poll_state_before_edit_update"])
          .where("id", "=", pid)
          .executeTakeFirst();
        res.redirect(row && isIndexable(row) ? `/poll/${pid}` : `/login?${sharedLinkQuery(pid, req.query.tab)}`);
        return;
      }
      const asked = parseTab(req.query.tab);
      const terms = typeof req.query.q === "string" ? req.query.q.trim() : "";
      const landing = await resolveSharedLink({ db, config, cache }, session.user as Caller, pid, {
        tab: asked ?? undefined,
        hasTerms: terms !== ""
      });
      if (landing.tab === "search" && !landing.notice) landing.q = terms;
      console.log(`[link] Poll link opened: ${landing.notice ?? landing.tab} (asked ${asked ?? "none"})`);
      res.redirect(landingUrl(landing));
    })
  );

  router.get(
    "/login",
    wrap(async (req, res) => {
      const pid = parsePid(req.query.PID);
      if (await sessions.getSession(req)) {
        res.redirect(pid ? `/?${sharedLinkQuery(pid, req.query.tab)}` : "/");
        return;
      }
      // A guest's shared link lands here, and so does a messaging app's preview fetcher: for an open or closed poll
      // the page carries the poll's title and description (the message of its sharing mode, or the site's default
      // sentence) in its head, read from the approved columns only.
      const row = pid ? await db.selectFrom("polls").selectAll().where("id", "=", pid).executeTakeFirst() : undefined;
      if (row && isOpenOrClosed(row)) {
        console.log(`[login] Poll preview rendered: ${row.id}`);
        res.setHeader("Cache-Control", "no-cache");
        res.type("html").send(renderLoginPage(assets.pageHtml("login.html"), projectPoll(row), previewMessageOf(row), config.publicOrigin, config.defaultLinkPreviewMessage));
        return;
      }
      page("login.html")(req, res, () => undefined);
    })
  );

  router.get("/confirm-signin", (req, res, next: NextFunction) => {
    if (!config.nativeSignin) {
      res.status(404).send("Not found");
      return;
    }
    page("confirm-signin.html")(req, res, next);
  });

  // GET /invite?PID=…&token=… (A1): decided on the server, writing nothing.
  router.get(
    "/invite",
    wrap(async (req, res) => {
      if (!config.nativeSignin) {
        res.status(404).send("Not found");
        return;
      }
      const pid = parsePid(req.query.PID);
      if (!pid) {
        res.redirect((await sessions.getSession(req)) ? "/" : "/login?error=invalid-link");
        return;
      }
      const token = typeof req.query.token === "string" ? req.query.token : "";
      const link = await findSignInToken(db, pid, token);
      if (!link) {
        res.redirect(`/?PID=${pid}`);
        return;
      }
      const session = await sessions.getSession(req);
      if (session && emailKeyOf(session.user.email) === emailKeyOf(link.email)) {
        await useToken(db, pid, token);
        res.redirect(`/?PID=${pid}`);
        return;
      }
      page("invite.html", 200, "no-store")(req, res, () => undefined);
    })
  );

  router.get(
    "/create-account",
    wrap(async (req, res) => {
      // Accounts come from the provider in oauth mode (FR-019).
      if (!config.nativeSignin) {
        res.status(404).send("Not found");
        return;
      }
      const pid = parsePid(req.query.PID);
      if (pid && (await sessions.getSession(req))) {
        res.redirect(`/?${sharedLinkQuery(pid, req.query.tab)}`);
        return;
      }
      page("create-account.html")(req, res, () => undefined);
    })
  );

  /**
   * 013 FR-002/FR-003 (contracts/page-routes.md): an email-change verification
   * link requires no session, consumes its token, and redirects here. When the
   * link opens in a browser that holds no session — the ordinary outcome for a
   * mail client's in-app browser — this guard used to redirect it to /login, so
   * the change succeeded and the confirmation was discarded.
   *
   * The relaxation is narrow, and the match is exact: a guard that accepted
   * `changed` with any value would turn one condition into an open door. The
   * relaxed branch discloses nothing — it sends a static file, /api/me still
   * answers 401 to that window, and the page renders only the result state.
   */
  function carriesVerificationResult(req: Request): boolean {
    return req.query.changed === "1" || req.query.error === "invalid-link";
  }

  router.get("/profile", (req, res, next: NextFunction) => {
    sessions
      .getSession(req)
      .then((session) => {
        if (!session) {
          if (!carriesVerificationResult(req)) {
            res.redirect("/login");
            return;
          }
          console.log("[profile] Verification result served without a session");
        }
        page("profile.html")(req, res, next);
      })
      .catch(next);
  });

  router.get("/settings", (req, res, next: NextFunction) => {
    sessions
      .getSession(req)
      .then((session) => {
        if (!session) {
          res.redirect("/login");
          return;
        }
        page("settings.html")(req, res, next);
      })
      .catch(next);
  });

  router.get(
    "/accept-terms",
    wrap(async (req, res) => {
      const session = await sessions.getSession(req);
      if (!session || hasAcceptedTerms(session)) {
        res.redirect(safeNext(req.query.next));
        return;
      }
      page("accept-terms.html")(req, res, () => undefined);
    })
  );

  // Apple checks the domain with this file; static serving skips dot-folders (research R10).
  router.get("/.well-known/apple-developer-domain-association.txt", (_req, res) => {
    const file = path.join(publicDir, ".well-known", "apple-developer-domain-association.txt");
    res.sendFile(file, { dotfiles: "allow" }, (err) => {
      if (err && !res.headersSent) res.status(404).send("Not found");
    });
  });

  router.get("/privacy", publicPage("privacy.html", "/privacy"));
  router.get("/terms", publicPage("terms.html", "/terms"));
  router.get("/faq", publicPage("faq.html", "/faq"));
  router.get("/contact", publicPage("contact.html", "/contact"));

  // TWEAK200: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Manage Your Polls has two pages: an
  // administrator's, /admin, and a regular user's (a poll creator who is not an administrator), /manage. Either one,
  // opened by the other kind of user, sends them to their own with the same query (a card's /admin?PID=…&edit=1
  // included).
  const forAdministrators = (administrators: boolean, serve: RequestHandler, other: string): RequestHandler => (req, res, next) => {
    sessions
      .getSession(req)
      .then((session) => {
        const administrator = Boolean(session) && isAdminEmail((session!.user as Caller).email, config);
        if (administrator === administrators) {
          serve(req, res, next);
          return;
        }
        const query = req.originalUrl.indexOf("?");
        res.redirect(302, other + (query === -1 ? "" : req.originalUrl.slice(query)));
      })
      .catch(next);
  };
  router.get("/admin", requireCreator, forAdministrators(true, page("admin.html"), "/manage"));
  router.get("/manage", requireCreator, forAdministrators(false, page("manage.html"), "/admin"));

  return router;
}
