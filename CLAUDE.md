# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.
The full description, every earlier feature's decisions and the settings table are in `CLAUDE_COMPLETE.md`, for developers.

<!-- SPECKIT START -->
For additional context about technologies to be used, project structure,
shell commands, and other important information, read the current plan:
`specs/20261210-220626-STREAMLINE-POLL-CREATION/plan.md` (research R1–R24, `data-model.md` — two migrations, the derived
statuses, two settings; the contracts `contracts/ui.md` C1–C47 and `contracts/api.md` A1–A10, and the quickstart live
alongside it).
The requirements report is `requirements/20261210-220626-streamline-poll-creation/requirements-report.md`: 19 findings,
all resolved; `requirements.md` beside it is the accurate record where the report's diagrams differ.
Decisions that are easy to get wrong:
- **A step is Done only when it was left with the primary button or OK, or closed by its own row, and is valid**; a default is not Done. Status is
  derived from `polls.setup_steps_seen` and today's validity checks, never stored (R6).
- **`setup_steps_seen` NULL means "never saved"**: such a poll is deleted when its edit session ends; polls that existed
  before the migration hold `{}` and are never discarded (R4).
- **The server holds the Go Live gate**: `/publish` of a never-published poll answers 409 `setup-incomplete` unless
  steps 1–5 are all seen (R6) and `choice_mode` is chosen (`''` on a new poll: it has no default); step 5 is left with "Finish set-up" (R9).
- **Next saves with `/save` and `keepSession`** only for a never-published poll; on a live poll moving between rows
  sends nothing, and OK, Close or the X is the one write (R5, R10). A press on another row, Close and the X save without passing the step.
- **Invitation status is derived by `statusOf`**, first match wins: Voted, Opened, Couldn't deliver, Seen, Delivered,
  Sent, Waiting; the mail service never lowers the site's own Opened or Voted (R14).
- **Only invitation emails name the SES configuration set and tag** (the message's `ses` option, an opaque
  `delivery_ref`, no header); click tracking is never enabled,
  because the invitation link carries a token (R15, R16).
- **An address that complained gets no invitation again, from anyone** (`invitation_declines`, keyed by `emailKey`);
  sign-in email never consults it (R18).
- **New shared wizard code goes in `setupChecklist.js`**; the twin card files are changed alike, not merged (R7).
<!-- SPECKIT END -->

## Project Overview

CrowdPoll: a real-time opinion-poll site in TypeScript (Node ≥ 22, ESM) with Express 5, PostgreSQL (Kysely) and
BetterAuth, built to serve very large audiences from a small autoscaled fleet. `README.md` describes the user-facing
behaviour; `ARCHITECTURE.md` the deployment and the request, vote and refresh paths.

- **Login is passwordless**: an emailed magic link (Amazon SES + nodemailer), or by `ENV_SIGNIN_METHOD` the social
  providers (Google, Apple, Microsoft, Amazon) only (`oauth`) or beside the link (`both`).
- **Sessions**: one `session_token` cookie (httpOnly, secure, sameSite=lax, up to 30 days). The only other cookies are
  `signin_binding` (`Path=/api/auth`, 15 min) and `oauth_state` (5 min). An account must accept the current Terms
  (`TERMS_VERSION`) before use; `/privacy` and `/terms` are linked from every page.
- **Deployment**: DigitalOcean App Platform (`web` and `fcaptcha`) with Managed PostgreSQL, Valkey and Spaces + CDN,
  described by Terraform in `infra/` (no `.do/app.yaml`), from `main` of `https://github.com/roadraceresults/crowdpoll`;
  autodeploy is off, each release is started with `npm run deploy`. Development needs PostgreSQL only: in-process cache/queue, PostgreSQL full-text search
  and instance-served TRENDING stand in for the rest.

## Layout

- `src/server.ts` builds one `AppContext` and mounts the routers; migrations run at start-up (`migrateToLatest`); the
  background sweeps (`src/polls/sweeps.ts`) each take their own advisory lock number.
- Server areas: `auth/`, `polls/` (store, service, access rules, sweeps), `votes/` (queue → batched consumer), `cache/`
  (`memoryCache` in dev/tests, `valkeyCache` in production), `search/` (OpenSearch or PostgreSQL full-text, fed by an
  outbox), `trending/`, `load/`, `live/`, `refresh/`, `invitations/`, `legal/`, `email/`; routes in `routes/` (`api.ts`,
  `pollsApi.ts`, `tabsApi.ts`, `pages.ts`).
- `src/db/migrations/NNN-*.ts` are registered in `src/db/migrations/index.ts`; schema types in `src/db/schema.ts`.
- `src/public/`: plain HTML, vanilla JS and CSS, no framework, no bundler; Material 3 is layered as `*-m3.css` sheets
  after the production ones.
- `tests/`: Vitest + supertest + embedded-postgres (a database per suite, files run sequentially) and jsdom for client
  scripts (`client-*.test.ts`, via `tests/helpers/browser.ts`); `*.integration.test.ts` skip without the real service URL.
- `devScripts/` is git-ignored except named scripts; `launch.json.example` and `devScripts.example/launch-dev.ps1` are
  the templates for the git-ignored local copies.

## Commands

```
npx tsc --noEmit    # type-check only (there is no linter)
npm test        # vitest run — all suites under ./tests on an embedded PostgreSQL; no local services needed
npx vitest run tests/auth.test.ts      # one file
npx vitest run -t "name of the test"   # tests matching a name
```

## Configuration rules

- Every setting is an `ENV_*` variable, validated once by `loadConfig` in `src/config.ts` (`ConfigError`); an invalid
  value, or a renamed setting's old name, stops the app.
- Intervals are in ms, except `ENV_EMAIL_RATE_LIMIT_WINDOW_MINUTES`.
- The development templates (`.vscode/launch.json`, `devScripts/launch-dev.ps1`) are git-ignored; regenerate them from
  the `.example` files rather than committing them.
- Production secrets (`ENV_OAUTH_*`, `ENV_ADMINS`, `ENV_ALLOWED_EMAILS`, keys) are in the git-ignored `infra/secrets.auto.tfvars`, never in a
  committed file.
- The full table is in `.claude/rules/environment.md`.

## Cross-feature invariants

- Vote counters are never written to a poll row per vote: `HINCRBY cnt:<pid>` and the counter flush sweep; readers use
  the live counters.
- Every writer or deleter of `vote_history` keeps the line-graph tally in its transaction (`recordLineGraphTally`,
  `rebuildLineGraphTally` after deletions).
- Every write to `user_polls`, `poll_invitations` or `poll_bans` calls `forgetTabs` after commit; a deleted poll deletes
  its `poll:<pid>` projection; a poll deleted outside `deletePoll` (e.g. in SQL) keeps it until
  `npm run forget-deleted-polls` (`devScripts/forget-deleted-polls.ts`).
- A field that must not bump `content_version` joins `NON_CONTENT_FIELDS` (e.g. `pending_update`).
- While a poll is `EDITING`, `projectPoll` publishes the stashed state, so voter-facing readers see it as before the
  edit; edit-session and admin code reads the raw `pollState`.
- Choices on an ever-voted poll change by id via `mergeChoices`; `replaceChoices` is for never-voted polls only.
- Poll access is decided by `src/polls/access.ts` (`mayWatch`, `mayViewResults`); a poll the caller may not see, or does
  not own on an admin route, answers `404`, never `403`.
- The terms gate runs before every router: a new `/api/*` route is refused before acceptance unless listed there.
- Every path that creates an account, a session or sends a login email checks `isAllowed` (`src/auth/allowlist.ts`).
- `emailKey` is defined once in SQL (`src/auth/emailKey.ts`); its TypeScript twin `emailKeyOf` is tested to agree.
- Logs never carry a full email address, link or token (`maskAddress`, `maskIp`).
- No third-party request from a page: fonts are committed `woff2` files under `src/public/fonts/`.
- A new cookie or browser storage key needs a Cookie Use row in `privacy.html` (`tests/cookie-use-list.test.ts`).
- `postman/openapi.json` follows the routes.
- Tracking comments (tweak, task, finding or spec citations) are removed only by `npm run remove-tracking-comments`, in a
  commit of its own whose hash joins `.git-blame-ignore-revs` (constitution 1.3.0).
- Voter names reach the browser only on `GET /api/me/polls/:pid/voters`; card, tab and delta payloads carry no names
  and only the derived `anonymousVotes`, never the raw `voteAnonymity` (`polls-discovery.test.ts`).
- Poll notes and the custom email message reach HTML only through `src/polls/notes.ts`; in the browser only
  `notesPreviewHtml`, `notesHtml` and `invitationMessageHtml` (and the editor's own DOM-built copy) may be assigned to
  `innerHTML`.
- A path that stops using an `avatars/` object queues its key in the same transaction (`queueAvatarRemoval`); only the
  removal sweep deletes it.
- A new dev script needs a `!devScripts/<file>` line in `.gitignore`.
- A new top-level client file is transformed by the build; a client script must not depend on its own internal names or
  source text at run time, and a new build package is an exact-version `devDependency`.
- `m3-assets.test.ts` pins each page's stylesheets (`LAYER_ORDER`); M3 layers hold only M3 tokens, no literal font sizes.
- A colour change keeps every Required pair and Frozen colour of `devScripts/COLOR-CONTRAST.md`, in both schemes;
  `tests/color-contrast.test.ts` reads those tables and checks them against `m3-tokens.css` and `pollCard.js`.
- A back arrow or Cancel that leaves a page goes through `window.SiteBack` (`backArrow.js`), never its own
  `history.back()`; a new home tab joins `TAB_NAMES` in `tabs.js`, and tab changes use `replaceState`, never `pushState`.
- A `verification` row that is not a login link must not have a value starting `{"email":`, or `supersedeLoginLinks`
  (`src/auth/auth.ts`) deletes it (`createAccountLinks.ts`, `loginCodes.ts`).
- A new way off the voting face (back, minimize, Escape, history) awaits the card's `confirmLeave()`; forced flips
  never ask (`tests/client-discard-choices.test.ts`).
- Bookmark is "Favorites" in the UI only; routes, tables and identifiers keep `bookmark`; stored enumerations stay verbatim.
- Watch is "Follow" in the UI only; the tab name `watching`, `mayWatch`/`canWatch` and the `#watching-eye` symbols keep their names.
- A list refresh redraws an idle manage/admin card only when `cardSource()` changed: what the card newly shows must be in the
  poll or named there.
- A delivery event never lowers the site's own Opened or Voted: `statusOf` reads those first, and
  `recordDeliveryEvent` writes only the delivery columns.
- Only invitation emails name the SES configuration set and tag; click tracking is never enabled (`infra/email-events.tf`).
- Every invitation path (add, fix, the claim, resend) consults `invitation_declines`; sign-in email never does.

## Architecture Notes

- **Auth phases**: the native → OAuth switch is a configuration change, not a rewrite; keep auth behind BetterAuth's
  abstractions. The email lives on the profile in both phases (user-editable natively, provider-supplied after).
- **Cookie banner**: informational only ("I Understand", Cookie Use link to `/privacy#cookies`); the three cookies are
  strictly necessary, so no consent flow and no other cookies.
- **API contract**: endpoints are described in `postman/openapi.json`, used to generate docs and client SDKs.

Spec Kit uses the PowerShell scripts (`.specify/scripts/powershell/`).
