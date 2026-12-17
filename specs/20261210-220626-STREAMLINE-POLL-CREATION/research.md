# Research: Streamlined Poll Creation

Feature: `specs/20261210-220626-STREAMLINE-POLL-CREATION/spec.md`. Every decision below was read from the code on branch
`poll-management` (HEAD `69716e8`). Line numbers are where the code was on that commit; client line numbers are from
`src/public/manageCard.js` unless another file is named, and `adminCard.js` is its twin (R7). The web research behind
the product decisions (RS1–RS6) is in `requirements/20261210-220626-streamline-poll-creation/requirements-report.md` and
is not repeated here.

## Confirmed

Four points were left open when this was written. They were read and settled afterwards; where a section below says
otherwise, this note and plan.md's "Decisions After Analysis" are what is built.

- **R3**: `create` is carried in three places: `withSharedLink`, the server's post-sign-in target and create-account
  link (`src/routes/api.ts`), and the OAuth `callbackURL`. The destination is `/admin?create=1&signedIn=1`, because
  `/admin` is a page the terms gate covers, so a new account returns to it after accepting the Terms; it passes a
  creator on to `/manage` with the query kept.
- **R11**: the wordmark's colours are literals in its SVG. The manage page's button sits on `--tab-bar-background`,
  and no contrast row is added for it.
- **R15**: invitation emails name the configuration set and the tag through the message's `ses` option
  (`ConfigurationSetName`, `EmailTags`), which nodemailer's SES transport copies onto the `SendEmailCommand`. No
  `X-SES-*` header is used.
- **R19**: Terraform creates the AWS resources with a key of its own, kept in the git-ignored
  `infra/secrets.auto.tfvars`. The by-hand fallback is dropped.

Also settled after analysis: a copied poll holds `'{}'`; invitees are kept when the audience changes (R13);
`invitation_history` gains no column; the step button that opens a Problem row reads "Go to: <name>" (R9); a declined
address is erased by hand on request (R18).

## R1. Create Poll leaves the header and shows on the Tab Bar at every width

- **Decision**: `renderSiteHeader` (`app.js` 310) stops inserting `CREATE_POLL_NAV`, and the constant goes. In
  `header-tab-bar-m3.css` 239, `.tab-create-poll{ display:none; }` becomes the shown rule that today lives inside
  `@media (max-width:480px)` in `phone-m3.css` 262–265; the phone block keeps only what is phone-sized, and its
  `.has-tab-bar .site-header .header-nav{ display:none; }` (261) goes with the link. Rules in other sheets that style
  only `.header-nav` or `.header-nav-link` are removed where nothing else uses them, and kept where they do.
- **Rationale**: only `index.html` has a `#tabBar` (58), so "the Tab Bar at every width" is the home page, and every
  other page relies on the menu, as FR-001 to FR-003 say. The kebab copy (`createPollItem`, `tabBarScroll.js` 148–157)
  already clones the Tab Bar link without a width check, and the Tab Bar already scrolls with arrows
  (`tabBarScrollArrows.js`), which covers the widths between 480 and 640 px.
- **Alternatives**: keeping the header link on pages without a Tab Bar (rejected by UA1).

## R2. Every brandmark opens the wizard: `?create=1`

- **Decision**: `managePath(me)` gains a sibling, `createPath(me)`, which is `managePath(me) + "?create=1"`. The Tab
  Bar link, its kebab copy and the menu item use it. `manageList.js` and `adminList.js` read `create` beside the existing
  `PID` and `edit` parameters (727–730): on load, after the list has loaded, a `create=1` is removed with
  `history.replaceState` and the page runs the same function the button runs (1019–1030, extracted as
  `startNewPoll()`).
- **Rationale**: it reuses the page's existing deep-link reader and the existing create flow, so a brandmark tapped on
  the manage page itself (a reload with `?create=1`) behaves like the button. `/admin` and `/manage` already redirect to
  each other keeping the query (`pages.ts` 222–228), so an administrator and a creator both arrive correctly.
- **Alternatives**: creating the poll from the link's own page before navigating (two pages would know the create
  call); a hash (the manage pages read no hash, and tab changes use `replaceState` on the query).

## R3. A guest lands on the wizard after signing in

- **Decision**: the guest's menu item links to `/login?create=1`. `cardShell.js` reads `create` beside `PID` and `tab`
  (168–195) and `withSharedLink(body)` adds `create: true` to the sign-in request bodies. Where the server builds the
  post-sign-in target (`` `/?${sharedLinkQuery(pid, tab)}&signedIn=1` ``, `api.ts` 525) it builds
  `/manage?create=1&signedIn=1` when `create` was carried and no `pid` was. The OAuth `callbackURL`
  (`loginCard.js` 144–145) follows the same rule. A member who then lacks the permission is handled by `requireCreator`
  as today.
- **Rationale**: it is the mechanism that already brings a guest back to a shared poll; nothing is put in browser
  storage, so `privacy.html`'s Cookie Use list does not change. The destination is one fixed path, not a free
  `next` value, so there is no open redirect.
- **To confirm**: that the magic link, the verification code and OAuth each pass the carried values through to the one
  place the target is built. Fallback: the home page, on `?create=1&signedIn=1`, replaces itself with `createPath(me)`.
- **Alternatives**: a general `next=` parameter for login (a new redirect surface; not needed).

## R4. An untouched new poll is discarded when its wizard is left

- **Decision**: the create call still inserts the poll at once (`POST /api/admin/polls`, `pollsApi.ts` 802–812), now
  with `setup_steps_seen` NULL (R6), which means "never saved". When an edit session ends without a save — the release
  route (`DELETE …/edit-session`, 416–435) and `staleEditUpdateSweep` (`sweeps.ts` 152–175) — a poll whose state before
  the edit was `INITIALIZED` and whose `setup_steps_seen` is still NULL is deleted with `deletePoll` instead of being
  restored. One function, `releaseOrDiscard`, serves both callers.
- **Rationale**: it covers Cancel, a closed tab (the page already sends a keepalive release on `pagehide`,
  `adminCard.js` 3408–3420) and a lost connection (the stale sweep) with one rule and no new sweep or setting. The
  wizard keeps needing a poll id from its first moment (edit session, invitees), so creation is not deferred. Polls that
  existed before the migration get an empty array, not NULL, so none of them is ever discarded by this rule.
- **Alternatives**: creating the poll at the first Next (the edit session, the heartbeat and the invitee routes all take
  a `pid`); a new sweep for old drafts (a setting, an advisory lock number and a retention question nobody asked for).

## R5. Saving on Next: `/save` with `keepSession`

- **Decision**: `POST /api/admin/polls/:pid/save` (743–800) accepts two new body fields: `keepSession: true`, which
  writes the validated fields without `pollState: "INITIALIZED"` and without `CLEAR_SESSION`, and `stepsSeen`, the steps
  seen so far (R6). The response is the detail without the "Saved: you can finish later." message when `keepSession` is
  set. "Finish later" is today's Save: `/save` without `keepSession`.
- **Rationale**: the route already validates exactly these fields for exactly this state (it answers 409 unless the
  effective state is `INITIALIZED`), ignores a blank title and applies labels only when one is non-blank. A second route
  would repeat it. Nobody reads an `INITIALIZED` poll but its creator, so a half-set-up draft on disk is seen by no
  voter.
- **Alternatives**: a new `/draft` route (duplicate validation); saving only at Finish later (FR-026 and SC-005 fail on
  a reload).

## R6. Which steps were seen: one column, `polls.setup_steps_seen`

- **Decision**: migration `025-setup-steps-seen` adds `setup_steps_seen integer[]`, NULL for a poll that was never
  saved, and sets `'{}'` on every existing row. It joins `FIELD_TO_COLUMN` and `NON_CONTENT_FIELDS` (`store.ts` ~280,
  289–299). `/save` and `/publish` store the union of the stored value and the body's `stepsSeen`, keeping only 1–6.
  The admin detail and `adminListRow` (845–895) carry it as `setupStepsSeen`; no voter-facing payload does.
- **Status is derived, never stored** (`SetupChecklist.statusOf`, R8): seen and valid is Done; seen and not valid is
  Problem; not seen and usable is Default; not seen and not usable is Needs input. A poll that has ever left
  `INITIALIZED` shows every row Done or Problem, whatever the column holds.
- **The server holds the gate** (FR-028): `/publish` of a poll whose effective state is `INITIALIZED` answers 409
  `setup-incomplete` unless the stored and sent steps together are 1 to 6.
- **Rationale**: it follows the creator across devices and reloads, needs no browser storage, and gives FR-058 for free:
  an old draft has `'{}'`, so nothing is seen. The in-memory `wizardSaved` / `keepWizardProgress` (542, 2299) and the
  `answered` and `visited` sets become unnecessary and are removed.
- **Alternatives**: browser storage (lost on another device, and a Cookie Use row); six booleans (six columns for one
  fact).

## R7. New code is shared by the twins; the twins are not merged

- **Decision**: two new top-level client files hold what both pages need: `setupChecklist.js` (`window.SetupChecklist`:
  status, reachability, the rows' DOM, the tag) and `setup-checklist-m3.css`. Both pages load the script before their
  card script and the sheet joins `LAYER_ORDER` for both. Everything that reaches into a card's closure (the step
  bodies, the footer, the values of a row, the invitee panel) is changed in `manageCard.js` and `adminCard.js` alike.
- **Rationale**: the two card files differ by 337 lines in 22 hunks, mostly `adminCard.js`'s keywords field and its
  administrator-only line-graph switch. Merging them is a refactor nobody asked for (constitution III); writing the new
  checklist twice would double the new code (constitution II, V).
- **Alternatives**: one shared card module (out of scope); the checklist written into both files.

## R8. The checklist: rows from the summary's own phrases

- **Decision**: `buildSummary` (972–1071), `buildCircles` (1155–1178) and the panel's top bar (`wizard-panel-top`,
  2130) are replaced. A card function, `settingsRows(state)`, returns six `{ n, name, valueLines }` built from the
  phrase helpers the summary uses today (`howPhrase`, `whenPhrases`, `buildColorsSummaryLine`, the who sentences, the
  choices list with `SUMMARY_CHOICES_NAMED`). `SetupChecklist.render` draws them as
  `ol.setup-list > li.setup-row[data-status]`, each with a head button (name, value, tag) and, for the open row, the
  step body that `buildStep1` … `buildStep6` already build.
- **The same rows are the read view's list** (FR-014, FR-015): `renderReadOnly` passes the stored poll's state and no
  open row; a row is a button when `canOpenEditor()` and `canChange` is true for any field of its step (575), and a tap
  calls `requestEdit(n)`, as `readOnlyPart` does today (2617).
- **Opening scrolls** the row's head into view (`scrollIntoView({ block: "nearest" })`), which jsdom tests already stub.
- **A phone's brief view** (title and subtitle only) is replaced by the full list: six short rows are the summary.
- **Alternatives**: keeping `buildSummary` for the read view (two descriptions of one configuration, rejected by AM2).

## R9. Strict order, one open row, and the last step's button

- **Decision**: for a never-published poll, a row is reachable when every row above it is seen; the first row is always
  reachable. An unreachable row's head is `aria-disabled` and has no handler. Rows already seen reopen at any time. For
  a poll that has gone live, every row is reachable.
- **A step becomes seen when it is left with the primary button**, not when it is opened and not by Prev.
- **The primary button** on steps 1–5 reads `Next: <short name of the next step>`. On step 6 of a first set-up it reads
  **"Finish set-up"**: it saves, marks step 6 seen and closes every row. With all six Done the primary button is
  **Go Live** (or "Go Live and invite N", R13). With a Problem row it reads `Fix: <short name>` and opens that row.
- **Rationale**: FR-028 forbids Go Live until all six rows are Done and FR-018 makes a row Done only once it has been
  left, so the sixth step needs a leaving button of its own; six presses and Go Live is SC-004's seven. The collapsed
  list of six Done rows is the review the research asked for, without a seventh step.
- **Alternatives**: Go Live directly on step 6 (step 6 would be live without ever being Done).

## R10. The footer

- **Decision**: `buildFooter` (2151–2196) builds, for a never-published poll: Cancel and "Finish later" on the left
  (both `btn-header-ghost`; Finish later as the quieter text button), Prev and the one primary on the right. On a phone
  the two groups stack, navigation first. `buildChangesFooter` (2201–2227) builds Cancel, Prev, Next (ghost; neither
  saves) and "Save changes" as its primary, as FR-031 asks. `prevButton` and `nextButton` (1180–1200) move here.
- **Cancel** is unchanged (`requestCancel`, 2436–2447, `confirmDiscard`); with R4 it discards a never-saved poll, and
  after a Next it discards only the open step's unsaved answers.
- **A failed save** leaves the row open, shows the reason in the footer's notice line and keeps every answer (FR-026).

## R11. The brandmark on the manage page

- **Decision**: `#createPollBtn` (`manage.html`, `admin.html` 76) keeps its id and position and becomes
  `<button class="admin-create-btn create-poll-mark" id="createPollBtn" aria-label="Create new poll">` holding the same
  glyph and wordmark markup as the Tab Bar link, written by `app.js` so there is one definition of the mark. Its rule
  gives it no fill, a 44 px minimum block size and the focus ring of the Tab Bar link.
- **To confirm**: whether the wordmark's green and red are tokens or literals in the SVG. If tokens, each gets a
  Required row against the manage page's ground in `devScripts/COLOR-CONTRAST.md`; if literals, the mark sits on the
  same ground token as the Tab Bar (`--tab-bar-background`) so the pair that is already accepted there holds.

## R12. Wording

- **Decision**: the step headings (`buildStepPanel`, 2133) become questions, held in `WIZARD_STEPS` as `question`:
  "Who can vote?", "What is your poll called?", "What are the choices?", "How are the results shown?", "How do people
  vote?", "When can people vote?". The short names (Who, Title, Choices, View, How, When) stay for the rows and the
  buttons.
- **"Most polls use this"** is a `span.setup-usual` added by the option builders to the option that
  `createDefaultPoll` pre-sets for that creator (an administrator's Who default differs from a creator's, so the label
  follows the stored default, not a fixed option).
- **"Optional"** marks the subtitle, the notes, the Link Preview Message and the Custom Email Message.
- **"More options"** is one disclosure button per step (`aria-expanded`, a region below it) holding: step 1, the two
  messages and the who-voted switch; step 3, entered order and voters-may-add; step 4, the colours. It opens by itself
  when a setting inside it differs from its default. The row's `valueLines` always include these settings (FR-038).
- **The (?) buttons** (`infoButton`, 211) and their texts are untouched.

## R13. Invitees in Step 1

- **Decision**: `inviteesPanel()` (2719–2774) is placed inside step 1's body, under the "Only people you invite"
  option, instead of after the step panel (`renderWizard`, 2255). Its Invite button, for a never-published poll, first
  saves step 1 with `keepSession` (the invitee route needs the stored poll to be Invitation Only, `pollsApi.ts`
  962–977), then posts `{ add }` as today. For a poll that has gone live the panel shows when the stored poll is
  already Invitation Only; otherwise a line says to save the change first.
- **The line under the box** says when the emails go out (C37), from the poll's state and start date.
- **Go Live's label** is "Go Live and invite N" when the audience is invitation-only and `invitationCount` is above
  zero. At zero, Go Live first asks through `window.DiscardDialog.ask` ("Nobody is invited yet", actions "Invite
  people" and "Go Live anyway"); declining opens step 1.
- **Changing the audience away from invitation-only** keeps the invitee rows, as the server does today
  (`validatePollFields` touches them only when a list is sent); the edge case's question is the existing one.
- **Rationale**: the panel, its routes, its limits and its refusal messages are reused whole (FR-046).

## R14. Invitation status: derived from more facts

- **Decision**: `InviteeStatus` and `statusOf` (`invitations.ts` 16, 54–60) become:

  | Order | Condition | Status |
  |---|---|---|
  | 1 | the invitee voted | `Voted` |
  | 2 | `accepted_at` set | `Opened` |
  | 3 | the address declined invitations, or `delivery_result` is `Complaint` or `Bounced`, or `send_failed_at` set | `Couldn't deliver` |
  | 4 | `seen_at` set | `Seen` |
  | 5 | `delivery_result` is `Delivered` | `Delivered` |
  | 6 | `sent_at` set | `Sent` |
  | 7 | otherwise | `Waiting` |

  A `Couldn't deliver` row carries `statusReason`: `declined`, `complaint`, `bounced` or `send-failed`.
- **The strings change** ("Not sent yet" → "Waiting", "Invited" → "Sent", "Accepted" → "Opened", "Not delivered" →
  "Couldn't deliver"). They are derived, never stored, so no data is migrated; the chip's `data-status` rules in
  `manage-card-m3.css` 1360–1409 and its twin follow.
- **Counts**: `listInvitees` returns `counts` with one number per status, and `pendingSend` (how many are Waiting and
  why). `adminListRow` gets the same `counts` for invitation-only polls from one grouped query that replaces
  `acceptedCounts()` (404–419); `acceptedCount` stays in both payloads as Opened plus Voted.
- **Rationale**: order 1–2 are the site's own facts and outrank the mail service (FR-049, FR-055); a failure outranks
  Seen and Delivered because it is what the creator must act on.

## R15. Telling the mail service which emails to report on

- **Decision**: only invitation emails (first send, resend, and a send after Fix) carry two headers:
  `X-SES-CONFIGURATION-SET: <ENV_SES_CONFIGURATION_SET>` and `X-SES-MESSAGE-TAGS: invitation=<delivery_ref>`.
  `send()` (`mailer.ts` 61–87) accepts optional `headers` and passes them to `sendMail`. `delivery_ref` is 16 random
  bytes in hex, written to the invitation's row when the send is claimed (`sendPendingInvitations`, `sender.ts`
  134–187). Sign-in emails carry neither header, so they are not tracked (FR-054).
- **Rationale**: the headers are Amazon SES's documented way to name a configuration set and tags on a raw message, and
  they work the same through SMTP and the API. The tag is opaque: an event names neither the poll nor the address.
- **To confirm**: that nodemailer's SES transport (SESv2 `SendEmailCommand`, raw content) passes custom `X-SES-*`
  headers through. Fallback: the transport's per-message `ses` option (`ConfigurationSetName`, `EmailTags`).
- **Alternatives**: storing the SES MessageId (the send's return value differs between transports and is only logged
  today, `mailer.ts` 75).

## R16. Receiving delivery events: SNS to one public route

- **Decision**: the configuration set publishes Delivery, Bounce, Complaint and Open to an SNS topic, which posts to
  `POST /api/email-events` (new file `src/routes/emailEvents.ts`). The route:
  1. reads the body with `express.text({ type: "*/*", limit: "150kb" })` (SNS posts JSON as `text/plain`);
  2. requires `TopicArn` to equal `ENV_EMAIL_EVENTS_TOPIC_ARN`;
  3. verifies the SNS signature (`src/email/snsSignature.ts`): the signing certificate is fetched only from an
     `https://sns.<region>.amazonaws.com/` URL, cached, and the canonical string is verified with `node:crypto`;
  4. answers a `SubscriptionConfirmation` by fetching its `SubscribeURL` (same host rule);
  5. hands a `Notification`'s message to `recordDeliveryEvent` (R17) and answers 200.
  Without `ENV_EMAIL_EVENTS_TOPIC_ARN` the route answers 404 and the headers of R15 are not sent.
- **Click events are not subscribed**: click tracking rewrites links, and the invitation link carries a token.
- **Rationale**: no polling, no new dependency (the signature check is one small file on `node:crypto` and `fetch`), and
  the verifier is injectable so tests post signed-as-valid bodies (as `humanCheckFetch` is injected in
  `startTestContext`). The terms gate acts only on requests with a session cookie, so the route needs no entry there.
- **Alternatives**: an SQS queue polled by a sweep (a new AWS SDK client and a poller); EventBridge (an API destination
  and its own credentials); the `sns-validator` package (a dependency for sixty lines).

## R17. Recording an event

- **Decision**: `recordDeliveryEvent(db, event)` in `src/invitations/delivery.ts`:
  - finds the invitation by `delivery_ref` (the `invitation` tag); an unknown ref is ignored;
  - Delivery sets `delivery_result = 'Delivered'` and `delivery_at`, unless a Bounce or Complaint is already recorded;
  - Bounce (permanent) sets `delivery_result = 'Bounced'`, `delivery_reason` (the bounce sub-type, at most 100
    characters) and `delivery_at`; a transient bounce is ignored, since SES retries and reports the final result;
  - Complaint sets `delivery_result = 'Complaint'` and inserts `emailKeyOf` of each complained address into
    `invitation_declines` (R18), whether or not the ref is known;
  - Open sets `seen_at` if it is NULL;
  - calls `forgetTabs` for the invitee after commit, as every write to `poll_invitations` must;
  - logs one line per event with `maskAddress`, never the address.
- **Rationale**: every write is idempotent, so SNS's at-least-once delivery and out-of-order events are harmless.

## R18. Addresses that declined invitations

- **Decision**: migration `026-invitation-delivery` creates `invitation_declines (email_key text primary key,
  declined_at timestamptz)`. It is consulted in four places: `addInvitees` (a new outcome, `declined`, with the reason
  "This address has asked not to receive invitations."), Fix (R20), `resendBlockedReason` (62–75, first in order), and
  `sendPendingInvitations`, which skips a Waiting row whose address has declined. `statusOf` reads the decline through
  the same join `listInvitees` already makes for `voted`.
- **Keyed by `emailKey`**, so a `+tag` or a Gmail dot variant of a declined address is declined too.
- **Sign-in emails never consult it** (FR-060).
- **Retention**: kept until the account or address is erased on request; `privacy.html` says so (C47).

## R19. Infrastructure

- **Decision**: `infra/email-events.tf` adds the `aws` provider and four resources: the SES configuration set, the SNS
  topic, its HTTPS subscription to `<app url>/api/email-events`, and the configuration set's event destination
  (Delivery, Bounce, Complaint, Open). `app.tf` passes `ENV_SES_CONFIGURATION_SET` and `ENV_EMAIL_EVENTS_TOPIC_ARN`.
  `variables.tf` gains the credentials Terraform itself uses for AWS.
- **To confirm**: the existing SES key (`ses_access_key_id`) is a sending key and will not be allowed to create these
  resources; a separate, wider key for Terraform goes in the git-ignored `infra/secrets.auto.tfvars`. Fallback, if a
  second key is not wanted: the four resources are created once in the AWS console from the quickstart's list, and only
  the two settings go in `app.tf`.
- **Rationale**: RS6 as accepted asks for the Terraform; SES is otherwise set up outside `infra/` today.

## R20. Fix: the address replaced in place

- **Decision**: `POST …/invitees` accepts a fourth body, `{ fix: { email, to } }`. It is allowed only when the
  invitee's status is `Couldn't deliver`. `to` passes the checks `addInvitees` applies (pattern and length, not already
  invited or banned by `emailKeyOf`, `isAllowed`, not declined); the voter-limit check is skipped, since the count does
  not change. In one transaction the old address is remembered in `invitation_history` when it was emailed
  (`rememberInvitations`), and the row's `email` becomes `to` with `sent_at`, `reminded_at`, `send_failed_at`,
  `accepted_at`, the token columns, `delivery_*` and `seen_at` cleared; `position` and `added_at` stay. After commit:
  `forgetTabs`, and an immediate send when the poll is `OPEN`, counted against the daily cap.
- **In the page**, Fix opens an inline field on the row (the pattern of the existing `invitee-confirm` strip).

## R21. Colours of the status tags

- **Decision**: eight tokens in `m3-tokens.css`, `--setup-tag-<status>-background` and `--setup-tag-on-<status>` for
  `done`, `default`, `needs-input` and `problem`, declared in the Light block and again in the Dark block. Starting
  values (the contrast test decides the final ones): done `#D5E1DA` / `#1F4D33`, default `#E5E6E5` / `#282D28`,
  needs input `#FFF0C2` / `#4D3B00`, problem `#F9D6D2` / `#7A1212`, the same in both schemes, as
  `--admin-row-alternate` and the alternate controls are. Four Required rows at 4.5:1, schemes `both`, join
  `devScripts/COLOR-CONTRAST.md`, which `tests/color-contrast.test.ts` reads.
- **Rationale**: there is no error-container token today and the existing pale tints are spoken for; a tag carries its
  own ground, so it reads the same on the white Light card and the `#707070` Dark card.

## R22. The privacy page and the Terms version

- **Decision**: `privacy.html` changes in `#collect` ("Addresses other people give us"), `p#invitations`, `#tracking`
  and the `#retention` table, saying: invitation emails record delivery and whether they were opened; the poll's creator
  and administrators see it per invitee; an address reported as spam is kept so no invitation is sent to it again.
  `PRIVACY_UPDATED` (`src/legal/version.ts`) takes the release date.
- **Consequence**: `TERMS_VERSION` is the later of the two dates, so every account is asked to accept again at its next
  visit. That is the intended effect of a change to what is collected, and it is called out in the quickstart.
- **No Cookie Use row** is added: the feature adds no cookie and no browser storage key.

## R23. What is not changed

- The poll states, `/publish`'s screening path, `evaluateSchedule`, the edit session and its heartbeat, the vote path.
- `createDefaultPoll`'s defaults and every stored enumeration.
- The invitee limits (`voterCountLimit`, `ENV_MAX_PRIVATE_POLL_VOTERS`, `ENV_MAX_INVITATIONS_PER_DAY`,
  `ENV_INVITATION_RESEND_WAIT`), the token flow and `accepted_at`.
- `pollCard.js`, the home page's cards and the invitation email's text.
- `discardDialog.js`, `backArrow.js` (`window.SiteBack`), `cardDialog.js`.

## R24. Tests

| Area | File | State |
|---|---|---|
| Header link gone, Tab Bar mark at every width, `?create=1` hrefs | `client-create-poll-item.test.ts`, `phone-sheets.test.ts`, `single-column-sheets.test.ts`, `client-home.test.ts`, `client-header-fit.test.ts`, `pages.test.ts`, `m3-assets.test.ts` | changed |
| `?create=1` on the manage pages, the brandmark button | `client-admin-rows.test.ts`, `client-card-dialog.test.ts`, `client-admin-creator.test.ts` | changed |
| Sign-in carries `create` | `client-login-create.test.ts` (client), `auth-create-return.test.ts` (server) | new |
| Checklist, statuses, strict order, footer, Finish set-up, Go Live gate | `client-setup-checklist.test.ts` | new |
| The wizard's old circles, summary and Save | `client-admin-wizard.test.ts`, `client-admin-info.test.ts`, `client-admin-discard.test.ts`, `client-admin-choices-field.test.ts` | changed |
| Read view list, Continue set-up, editing a live poll | `client-setup-read-view.test.ts` | new |
| Wording, More options | `client-setup-wording.test.ts` | new |
| Invitees in Step 1, Go Live's label and question | `client-setup-invitees.test.ts`; `client-admin-invitees.test.ts` changed | new / changed |
| Status counts, failed first, Fix, pending line, list row | `client-invitee-status.test.ts` | new |
| `/save` `keepSession` and `stepsSeen`, `/publish` gate, discard on release, old drafts | `polls-setup-progress.test.ts`; `polls-admin-wizard.test.ts`, `polls-admin-crud.test.ts` changed | new / changed |
| `statusOf`, counts, declines, Fix | `invitations-status.test.ts`; `invitations-api.test.ts`, `invitations-store.test.ts`, `invitations-send.test.ts` changed | new / changed |
| The event route, the signature, each event kind | `email-events.test.ts`, `sns-signature.test.ts` | new |
| Headers on invitation mail only | `mailer.test.ts` | changed |
| Colours | `color-contrast.test.ts` (reads the new rows) | unchanged file |
| Sheets and scripts per page | `m3-assets.test.ts` (`LAYER_ORDER`) | changed |
| Privacy text, version | `privacy-minimization.test.ts`, `legal-pages.test.ts` | changed |
| Settings | `config.test.ts` | changed |
