# Research: Poll Card Dialog on Phones

Feature: `specs/20261207-140613-POLL-CARD-MODAL/spec.md`. Every decision below was read from the code on this branch
(`origin/voting2` merged at `8a56329`). Line numbers are from `manageCard.js` / `manageList.js`; the admin copies
(`adminCard.js`, `adminList.js`) are the same apart from a few lines, so every change is made in both.

## R1. One shared dialog script, `cardDialog.js`

- **Decision**: a new client script, `src/public/cardDialog.js`, exposing `window.CardDialog`. It owns the scrim, the
  dialog box, its position and height, the page's inert state, the scroll lock, the history entry and the dismissal
  events. It knows nothing about polls. `manageList.js` and `adminList.js` decide when to open it and what a dismissal
  means.
- **Rationale**: the list and card scripts exist in two copies, so writing the dialog into each would put the
  same 150 lines in two places. A script with a single purpose, loaded by both pages (`manage.html` and
  `admin.html`, before the list script), avoids that. The build picks up new top-level client files by itself
  (`devScripts/assetTransform.ts` reads the folder), and the dialog script does not depend on its own internal names at
  run time.
- **Alternatives**: writing the dialog into both list files (twice the code, and the copies would drift apart); a
  generic modal helper that also replaces `DiscardDialog`, `Tabs.modal` and `showInfo` (out of scope, so rejected under
  Principle III).

## R2. A hand-built dialog, not the native `<dialog>`

- **Decision**: a `div` with `role="dialog"`, `aria-modal="true"` and `aria-labelledby` set to the card's title, above
  a separate scrim `div`. Both are appended to `body`.
- **Rationale**: `showModal()` makes everything outside the dialog inert, the site header included. That breaks FR-004
  (the header stays usable). The site has no native dialogs. Its other modals (`DiscardDialog`, `.modal-backdrop`) are
  hand-built.
- **Alternatives**: `<dialog>` with `show()` (non-modal) has no scrim and does not lock focus, so it gains nothing.

## R3. Stacking under the header

- **Decision**: the scrim and the dialog take `z-index: 40` and come after `.tab-bar-wrap` in the DOM. The site header
  keeps `z-index: 41`.
- **Rationale**: the header (41) and the Tab Bar (40) are both `position: fixed` (`header-fixed-m3.css`). With the
  same z-index and a later DOM position, the dialog covers the Tab Bar and the sticky `.admin-head` (z-index 3), while
  the header and the menus that drop down from it stay on top. The Discard and Delete confirmations
  (`.modal-backdrop`, z-index 100) open above the dialog.
- **Alternatives**: raising the header's z-index would touch every page.

## R4. Position and height in CSS, grow-only memory in JavaScript

- **Decision**: in CSS, `.card-dialog` is `position: fixed; top: var(--fixed-chrome-height-header); left: 0;
  right: 0; overflow-y: auto; height: min(var(--card-dialog-grown), calc(100dvh -
  var(--fixed-chrome-height-header)))`. The scrim spans from the same top to `bottom: 0`. In JavaScript, a
  `ResizeObserver` on the card sets `--card-dialog-grown` to the largest height the card has had since the dialog
  opened (its `offsetHeight` plus the dialog's own padding). The value resets on each open.
- **Rationale**: FR-006/FR-007 need a height that only grows. FR-008 needs a limit that follows the screen, including
  rotation. `min()` combines the two without any JavaScript on resize: the limit shrinks when the screen does, and the
  remembered height comes back when it grows again. `100dvh` is the visible screen height. Since Chrome 108's default
  (`interactive-widget=resizes-visual`) and in Safari, the on-screen keyboard does not change it. `fixedChrome.js`
  already publishes `--fixed-chrome-height-header` and keeps it current when the header wraps (`headerFit.js`), so the
  top follows FR-002 with no new code.
- **Alternatives**: `min-height` plus `max-height` fails because `min-height` wins over `max-height` in CSS, so the
  dialog would overflow the screen after a rotation. Computing every size in JavaScript on `resize` is more code and
  more layout work.
- **Source**: [MDN — viewport-percentage lengths (`dvh`)](https://developer.mozilla.org/docs/Web/CSS/length#relative_length_units_based_on_viewport),
  [Chrome — viewport resize behavior](https://developer.chrome.com/blog/viewport-resize-behavior).

## R5. Width

- **Decision**: the dialog spans the layout width (`left: 0; right: 0`), which is the card's phone width today: full
  bleed in a 480 or 640 CSS-pixel layout (`viewportWidth.js`). The card keeps its `padding: 20px` and its 20px corner
  radius (`phone-m3.css`). The dialog has no padding of its own.
- **Rationale**: FR-003 ("as wide as the card is on a phone today").

## R6. The page behind: inert, no scrolling

- **Decision**: while the dialog is open, every child of `body` except the site header, the scrim, the dialog, the
  snackbar and any `.modal-backdrop` gets the `inert` attribute. `html` gets the class `card-dialog-open`
  (`overflow: hidden`). Both are removed on close. The dialog sets no `overscroll-behavior`, so a pull down at its top
  passes on to the browser and pull-to-refresh still works on phones (TWEAK03).
- **Rationale**: `inert` gives FR-009's focus rule for free: Tab moves through the header and the dialog only, and
  screen readers skip the covered page. Confirmations added after opening are not marked inert. `inert` is
  supported in every current browser.
- **Alternatives**: a hand-written Tab trap that has to know the header's focusable elements.
- **Source**: [MDN — `inert`](https://developer.mozilla.org/docs/Web/HTML/Global_attributes/inert).

## R7. One history entry, popped in place

- **Decision**: `CardDialog.open` calls `history.pushState({ ...history.state, cardDialogPid: pid }, "")`, keeping the
  same address. A `popstate` while the dialog is open asks the owner to dismiss with reason `"back"`. When the owner
  refuses (the user chose "Keep editing"), the entry is pushed again. When the dialog closes any other way,
  `CardDialog.close` calls `history.back()` and ignores the `popstate` that follows. On page load, a leftover
  `cardDialogPid` in `history.state` is dropped with `replaceState`.
- **Rationale**: FR-017. The home page's maximized view already works this way (`tabs.js`, `maximizedPid`). The
  CLAUDE.md rule "a back arrow or Cancel that leaves a page goes through `window.SiteBack`" covers leaving a page. This
  `history.back()` only takes back the dialog's own entry, as `tabs.js` does. Tabs still use `replaceState`.

## R8. Dismissals go through the list

- **Decision**: `CardDialog.open(element, { labelledBy, returnFocus, onDismiss })` calls `onDismiss(reason)` for
  `"scrim"`, `"escape"` and `"back"`; `returnFocus` (the row's button) gets the focus back on close. The list's handler:
  1. If an actions menu is open, close only the menu. This holds for a scrim tap; Escape already does it in the list's
     own `keydown` handler, which calls `preventDefault()`, and the dialog ignores a prevented Escape.
  2. If the card is editing, call `controller.requestCancel()`: "Discard changes?" when dirty. That returns false on
     "Keep editing", which keeps the dialog open.
  3. Otherwise call `closeResult()`.
  Escape is also ignored while a `.modal-backdrop` is on the page.
- **Rationale**: FR-014/FR-015/FR-016, and the edge case "Escape closes an open menu first". A tap on the header
  never reaches the scrim, because the header sits above it.

## R9. Closing after Save, Go Live and Cancel: the card's `deps.refresh`

- **Decision**: the card ends Save (`saveWizard`), Go Live (`publishWizard`, which the read-only Go Live also reaches),
  Save changes (`saveChanges`) and Cancel (`cancelWizard`) with `deps.refresh({ focusPid, message })`, and calls it
  nowhere else. In the list, `refresh` becomes `finishCard(options)`. When the dialog shows `focusPid`, it closes the
  dialog, runs `loadList()`, scrolls the row into view, focuses it, and puts `message` (when there is one) in the
  snackbar. Otherwise it calls `loadList(options)` as today. A failed request shows the error on the card and never
  reaches `deps.refresh`, so FR-019 holds unchanged.
- **Rationale**: one change point covers all of FR-012, with no change to the card's save code.

## R10. Delete, Duplicate, Hide / archive and the state buttons (FR-013, FR-019a, FR-019b)

- **Decision**:
  - **Delete** (`actDelete`): on success, `closeResult()`, `loadList()`, snackbar "Poll deleted." A cancelled
    confirmation returns before anything happens. A failure keeps `reportOnCard`.
  - **Duplicate** (`actDuplicate`): on success, read `{ pid }` from the `201` answer, `closeResult()`, `loadList()`,
    then scroll the copy's row into view.
  - **Hide / archive from the actions menu** (`actArchive`): on success, `closeResult()` and `loadList()`.
  - **State buttons and Re-attempt screening** (`changeState` with a button, `actRescreen`): unchanged. They keep
    `loadList()`, which updates the open card in place. `resultElements` already calls `closeResult()` when the open
    poll leaves the list.
- **Rationale**: the clarification of 2026-12-07 (option A). Only Delete gets a snackbar, as FR-018 asks. Duplicate and
  Hide / archive show their result in the list itself, so no extra message is added (Principle II). `changeState` is
  shared by the state buttons and Hide. The menu's `actArchive` closes the dialog itself before `loadList()`, so
  `changeState` needs no flag.

## R11. One presenter for both layouts, and crossing 640px

- **Decision**: `openResult(pid)` builds the card as today, then places it. On a phone (`isPhoneLayout()`, the same
  `(max-width: 640px)` query, read through one `matchMedia` object in the list) it goes into `CardDialog.open(...)`.
  Otherwise it goes into the row's panel, as today. `closeResult()` undoes either. A `change` listener on the media
  query moves an open card's element between the panel and the dialog. The controller is not rebuilt, so its face,
  step and unsaved edits survive (FR-023). Moving to the inline panel closes the dialog through `CardDialog.close()`,
  which pops its history entry.
- **Other paths** (FR-020, FR-021, FR-022):
  - Create new poll and `openLinkedPoll` already call `openResult`, so they reach the dialog. Their `revealRow` is
    skipped on a phone.
  - The one-poll auto-open in `loadList` gets `&& !isPhoneLayout()`.
  - `toggleResult`'s scroll and `makeRoomFor` run only for the inline panel.
  - `deps.onStepChange` (`rowToTop`, TWEAK295) does nothing while the dialog is open.
- **Rationale**: the rest of the list code (refresh, editing hold, `resultElements`) keeps working on `openPid` without
  caring where the card is shown.

## R12. The open row's highlight and focus return

- **Decision**: on a phone, the row keeps the class `admin-result--open` while its card is in the dialog, and gets
  `aria-haspopup="dialog"` instead of `aria-expanded`. On close, focus returns to the row's button (FR-009/FR-010).
- **Rationale**: the disclosure pattern (`aria-expanded`, `aria-controls`) describes the inline panel, not a dialog.
  [WAI-ARIA APG — Dialog (Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) asks for focus to return to
  the element that opened the dialog.

## R13. Step tabs: "complete" replaces "visited"

- **Decision**: `buildCircles` draws each step as `is-current`, `is-complete` or `is-incomplete`. `stepComplete(n)` is
  true for steps 1, 4 and 5. For step 2 it is `titleIsSet()`. For step 3 it is `choicesProblem() === "" &&
  duplicateMessage() === ""`. For step 6 it is `scheduleProblem() === ""`. Every non-current button is enabled and goes
  to its step (as on voting2 already). Its `aria-label` ends "(current)", "(complete)" or "(not complete)". The ✓ shows
  on `is-complete` only. `wizard.visited` is kept for the summary and anything else that reads it. Only the circles stop
  using it.
- **CSS**:
  - `.is-incomplete` takes the current step's ring and label colour (`--crowdpoll-color-control`), with a 2px ring and
    the label in regular weight.
  - `.is-complete` takes today's `.is-visited` rule: a filled control circle with the on-control ✓. Its label stays in
    the clickable colour.
  - `.is-current` is unchanged.
  - The 38% grey rule and `:disabled` styling go.
- **Contrast**: every pair used already exists: control on the card's surface for the current step, and on-control on
  control for the visited circle. `devScripts/COLOR-CONTRAST.md` and `tests/color-contrast.test.ts` change only by
  class name (`is-visited` becomes `is-complete`).
- **Rationale**: FR-024 to FR-028. The checks that stop a poll from going live today (`nextPublishStep`, the Go Live
  title) use the same helpers, so a ✓ always agrees with what Go Live asks for. On an existing poll, `scheduleProblem`
  checks only changed dates, so a closed poll's past end still counts as complete. That matches "configured
  previously".

## R14. Button row: bottom only, pinned in the dialog

- **Decision**:
  - Delete `buildTopFooter` and its `wizard-footer--top` CSS.
  - `renderWizard` becomes: status, summary (new polls), circles, step panel, invitees panel (when listed), review note
    (when needed), footer.
  - `refreshWizardChrome`'s footer lookup no longer needs `:not(.wizard-footer--top)`.
  - In the dialog only, `.card-dialog .wizard-footer` is `position: sticky; bottom: 0` with the card's surface colour
    behind it. It reaches out by the card's bottom padding (negative margin and matching padding) so it meets the
    dialog's edge.
- **Rationale**: FR-029 to FR-031. On wide screens the row is just the card's last element.

## R15. Tests

- **Decision**:
  - A new `tests/client-card-dialog.test.ts` (jsdom, `tests/helpers/browser.ts`, phone `matchMedia` stubbed as in
    `client-admin-wizard.test.ts`) covers FR-001 to FR-023 on `/admin`, with a smaller pass on `/manage` for the row tap
    and the close paths.
  - `ResizeObserver` and `offsetHeight` are stubbed to drive the grow-only height.
  - The existing tests that pin the old behaviour are updated: `client-admin-wizard.test.ts` (circle classes, disabled
    steps, the top footer), `client-admin-rows.test.ts` (unchanged on wide screens; a phone case added),
    `color-contrast.test.ts` (class name), `m3-assets.test.ts` (the new sheet), and `phone-sheets.test.ts` (if it lists
    phone rules).
- **Rationale**: Principle IV, and the suite as documentation (Principle VI).

## R16. Stylesheet

- **Decision**: a new `src/public/card-dialog-m3.css`, linked by `manage.html` and `admin.html` after
  `snackbar-m3.css` and before `phone-m3.css`, and added to `LAYER_ORDER` and both pages in `tests/m3-assets.test.ts`.
  It holds the scrim, the dialog box, the `card-dialog-open` scroll lock and the sticky footer, with M3 tokens only.
  The scrim colour is the token already used by `tabs-modal-m3.css`.
- **Rationale**: one sheet for both pages, as R1 does for the script. The rules apply only while the dialog element
  exists, so no media query is needed.
