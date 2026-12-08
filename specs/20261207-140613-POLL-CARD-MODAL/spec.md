# Feature Specification: Poll Card Dialog on Phones

**Feature Branch**: `poll-card-modal`

**Created**: 2026-12-07

**Status**: Draft

**Input**: User description: "requirements/20261207-140613-poll-card-modal/requirements.md": on a phone, the poll card of
Poll Management (`/manage`) and Poll Administration (`/admin`) opens as a dialog over the page, its top at the bottom of
the site header, so the card gets the height the main Tab Bar and the management head take today. At every width, the
numbered Step tabs are all drawn as clickable, a step shows a check mark once its settings are complete, and the
Cancel / Save / Go Live row is drawn only at the bottom of the card. The requirements report
(`requirements/20261207-140613-poll-card-modal/requirements-report.md`) resolved 15 findings; their decisions are in
the requirements' "Decisions From The Requirements Report". Built on `origin/voting2` (VOTING-FACE-INSTRUCTIONS tweaks
up to 355), merged into this branch.

## Clarifications

### Session 2026-12-07

- Q: After the read-only face's other actions (Duplicate, Hide / archive, the Open / Close / Archive state buttons,
  Re-attempt screening), does the dialog stay open? → A: Duplicate and Hide / archive close it (the copy's row, or the
  list without the poll, is shown); the state buttons and Re-attempt screening keep it open, showing the poll's new state.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Open a poll card as a dialog on a phone (Priority: P1)

A poll owner (or an administrator) on a phone opens Poll Management and taps a poll in the zebra-striped list. Instead
of the card unfolding under the row, below the header, the Tab Bar and the management head, it appears as a dialog whose
top meets the bottom of the site header. The dialog is just tall enough for the card, or reaches the bottom of the screen
and scrolls inside itself when the card is taller. The header stays visible and usable; the Tab Bar, the management head
and the list are covered and dimmed.

**Why this priority**: It is the purpose of the feature: the card cannot fit on a phone today.

**Independent Test**: On a 640px-wide (or narrower) screen, tap a row of `/manage` and of `/admin`; the card appears in
a dialog under the header, sized to its content up to the bottom of the screen.

**Acceptance Scenarios**:

1. **Given** a phone-width page of Poll Management with several polls, **When** the user taps a row, **Then** that
   poll's card (its read-only face) appears in a dialog whose top edge is at the bottom edge of the site header, as wide
   as the card is today on a phone, and the page behind it is dimmed below the header.
2. **Given** a card whose read-only face is shorter than the space under the header, **When** it opens, **Then** the
   dialog is just tall enough for it and does not scroll.
3. **Given** a card taller than the space under the header (e.g. an invitation-only poll with a long invitee list),
   **When** it opens, **Then** the dialog's bottom is at the bottom of the screen and the card scrolls inside the
   dialog, while the page behind does not scroll.
4. **Given** the dialog is open, **When** the user taps the account menu or another control in the header, **Then**
   that control works as usual and the dialog stays open, unless the action leaves the page.
5. **Given** the same page on a screen wider than 640px, **When** the user taps a row, **Then** the card opens inline
   under its row, as today.

---

### User Story 2 - Edit a poll in the dialog without it jumping (Priority: P1)

From the read-only face the user taps a link that starts editing. The edit (wizard) face replaces it in the same dialog.
Each time a new numbered Step panel is shown, the dialog grows when the panel needs more room, up to the bottom of the
screen, and then scrolls; it never shrinks while it is open, so the buttons and tabs do not jump up and down as the
user moves between steps.

**Why this priority**: Editing is the main use of the card; a dialog that resizes at each step would be hard to use.

**Independent Test**: Open a card, start editing, move through Steps 1–6 and back; the dialog's height only ever stays
the same or grows, and stops growing at the bottom of the screen.

**Acceptance Scenarios**:

1. **Given** an open read-only card, **When** the user taps a link that starts editing, **Then** the edit face appears
   in the same dialog, and the dialog grows if the edit face needs more height, up to the bottom of the screen.
2. **Given** the edit face at a short step, **When** the user moves to a taller step, **Then** the dialog grows to fit
   it, up to the bottom of the screen, beyond which the card scrolls inside the dialog.
3. **Given** the edit face at a tall step, **When** the user moves to a shorter step, **Then** the dialog keeps its
   height.
4. **Given** the dialog is open, **When** the on-screen keyboard opens for a text field, **Then** the dialog does not
   resize; the field is scrolled into view inside the dialog.
5. **Given** the dialog is open, **When** the phone is rotated so the space under the header becomes smaller than the
   dialog, **Then** the dialog shrinks to the new space only and scrolls inside itself.

---

### User Story 3 - Close the dialog (Priority: P1)

The user closes the dialog with Save, Cancel, Go Live, Delete (once confirmed), a tap outside it, the Escape key or the
phone's Back button. Unsaved edits are never lost without asking, and the result of what they did is shown over the list
they return to.

**Why this priority**: Without dependable ways out, the dialog would trap the user or lose their work.

**Independent Test**: Open a card and close it each of the seven ways, with and without unsaved edits; each ends on the
list with the right message, or asks before discarding edits.

**Acceptance Scenarios**:

1. **Given** the edit face with changes, **When** the user taps Save and the save succeeds, **Then** the dialog closes,
   the list refreshes, the poll's row is scrolled into view, and a snackbar shows the save message.
2. **Given** the edit face of a poll that can go live, **When** the user taps Go Live and it succeeds, **Then** the
   dialog closes in the same way, with the Go Live message in a snackbar; the same holds for the read-only face's
   "Go Live" button.
3. **Given** the read-only face, **When** the user taps "Delete This Poll" in the actions menu or the trash icon and
   confirms with "Delete this poll", **Then** the poll is deleted, the dialog closes, the row is gone from the list and a
   snackbar says so; **When** the user taps Cancel in the confirmation instead, **Then** the dialog stays open.
4. **Given** the read-only face, **When** the user taps the dimmed area below the header, presses Escape, or presses the
   phone's Back button, **Then** the dialog closes and the user is on the list, at the same place.
5. **Given** the edit face with unsaved edits, **When** the user taps Cancel, taps outside the dialog, presses Escape or
   presses Back, **Then** "Discard changes?" is asked; "Keep editing" leaves the dialog open with the edits, and
   "Discard" ends the edit session and closes the dialog.
6. **Given** the edit face with no edits, **When** the user taps Cancel, taps outside, presses Escape or presses Back,
   **Then** the edit session ends and the dialog closes without asking.
7. **Given** Save, Go Live or Delete fails, **When** the error comes back, **Then** the dialog stays open and shows the
   error on the card, as today, with nothing the user typed lost.
8. **Given** a closed dialog, **When** the user presses Back, **Then** the browser goes back as it would have before the
   dialog was opened (opening the dialog adds exactly one step to the history, and closing it any other way removes it).
9. **Given** the read-only face, **When** the user duplicates the poll, **Then** the dialog closes, the list refreshes
   and the new copy's row is scrolled into view; **When** the user hides (`/manage`) or archives (`/admin`) it from the
   actions menu, **Then** the dialog closes and the list refreshes without it.
10. **Given** the read-only face, **When** the user taps an Open, Close or Archive state button or "Re-attempt
    screening" and it succeeds, **Then** the dialog stays open and shows the poll's new state.

---

### User Story 4 - See every step as clickable, and which ones are done (Priority: P2)

At every width, inline or in the dialog, the user editing a poll sees all six Step tabs (Who, Title, Choices, View,
How, When) drawn as clickable, and a check mark in the circle of each step whose settings are already complete, even
when it was set in an earlier session and not visited in this one.

**Why this priority**: It tells the user what is left to do, and that any step can be opened, but the dialog is usable
without it.

**Independent Test**: Open the editor on an existing live poll and on a new poll; check the tabs' look and their check
marks without visiting any step.

**Acceptance Scenarios**:

1. **Given** any poll being edited, **When** the Step tabs are shown, **Then** every step that is not the current one
   has a ring and label in the clickable colour (label in regular weight), none is greyed out or disabled, and each
   opens its step when tapped.
2. **Given** any poll being edited, **When** the Step tabs are shown, **Then** the current step has the thicker ring
   and bold label it has today and shows its number, never a check mark.
3. **Given** an existing poll with a title, enough distinct choices and a valid schedule, **When** the editor opens at
   any step, **Then** every other step shows a check mark in a filled circle, though none was visited in this session.
4. **Given** a brand-new poll, **When** the editor opens at Step 1, **Then** View (4) and How (5) show check marks,
   since their default settings are already complete, while Title (2), Choices (3) and When (6) show check marks
   only once a title is given, enough distinct choices exist and the schedule has no problem.
5. **Given** a step showing a check mark, **When** its settings stop being complete (e.g. a choice is removed so too
   few remain), **Then** its check mark disappears as soon as it is shown again as a non-current step.

---

### User Story 5 - The button row at the bottom (Priority: P2)

At every width the Cancel / Save / Go Live row (Cancel / "Save changes" on a poll that is already live) is drawn once,
as the last thing in the card. In the phone dialog it stays pinned to the bottom of the dialog's visible area while the
card scrolls, so Save and Cancel are always one tap away.

**Why this priority**: It replaces the row at the top that this feature removes; without it the buttons could be off
screen.

**Independent Test**: Edit a poll at phone width and at desktop width; one button row only, after the step panel (and
after the invitees panel when it shows); in the dialog it stays visible while scrolling.

**Acceptance Scenarios**:

1. **Given** the edit face at any width, **When** it is shown, **Then** there is exactly one button row and nothing
   follows it in the card.
2. **Given** a new invitation-only poll being set up, **When** the invitees panel is shown, **Then** it is above the
   button row.
3. **Given** an existing poll whose changes will be reviewed again, **When** the edit face is shown, **Then** the note
   "Saving sends your poll to be reviewed again." is directly above the button row.
4. **Given** the phone dialog with an edit face taller than the screen, **When** the user scrolls inside the dialog,
   **Then** the button row stays visible at the dialog's bottom edge.

---

### User Story 6 - Other ways a card opens on a phone (Priority: P3)

Besides a row tap, a card is also opened by "Create new poll" and by a link to a poll (`?PID=`, optionally straight into
editing). On a phone these also open the dialog. A list that holds exactly one poll no longer opens its card on its own.

**Why this priority**: Less frequent paths, but they must not fall back to the cramped inline card.

**Independent Test**: At phone width, tap "Create new poll", open a `?PID=` link with and without `&edit=1`, and search
for a single poll.

**Acceptance Scenarios**:

1. **Given** a phone-width Poll Management page, **When** the user taps "Create new poll", **Then** the new poll's
   editor opens at Step 1 in the dialog.
2. **Given** a link to `/manage?PID=<pid>` (or `/admin`) on a phone, **When** it is opened, **Then** the list shows
   and that poll's card opens in the dialog; with `&edit=1`, its edit face.
3. **Given** a phone-width page, **When** a search or view leaves exactly one poll in the list, **Then** the list
   shows that one row and no card opens until it is tapped.

---

### Edge Cases

- **Crossing the phone width while open**: if the layout crosses 640px (e.g. a rotation) while a card is open, the card
  moves between the dialog and the inline panel under its row, keeping its face, its step and any unsaved edits.
- **Header height changes**: when the header's height changes (it wraps to two lines, or back), the dialog's top
  follows the header's new bottom.
- **Another row while a card is open**: the list is covered while the dialog is open, so another row cannot be tapped;
  the user closes the dialog first.
- **Leaving the page from the header with unsaved edits**: a header link that leaves the page asks "Discard changes?"
  first, as today.
- **Discard and delete confirmations**: they open above the dialog; answering them never closes the dialog unless the
  answer is "Discard" or "Delete this poll".
- **Escape inside a menu or picker**: Escape first closes an open actions menu, date picker or confirmation inside the
  dialog; only an Escape with nothing else open closes the dialog.
- **Tiny screens**: when the space under the header is shorter than the pinned button row plus one line of content,
  the dialog still keeps its pinned row and scrolls the rest.
- **A poll deleted or changed by someone else while open**: a read-only card whose poll leaves the list being shown
  (deleted elsewhere, or changed so it no longer matches the view) closes, as the inline card does today; a card being
  edited stays open, and the server's error shows on it when the user saves.

## Requirements *(mandatory)*

### Functional Requirements

**The phone dialog** (screens 640px wide or narrower, on `/manage` and `/admin`, for every user type)

- **FR-001**: Tapping a row of the poll list MUST open that poll's card in a dialog instead of inline under the row.
- **FR-002**: The dialog's top edge MUST be at the bottom edge of the site header, and follow it when the header's
  height changes.
- **FR-003**: The dialog MUST be as wide as the card is on a phone today.
- **FR-004**: The site header MUST stay visible and usable while the dialog is open; the main Tab Bar, the management
  head and the list MUST be covered by a dimmed area (the scrim) below the header.
- **FR-005**: The page behind the dialog MUST NOT scroll while the dialog is open.
- **FR-006**: When the card first renders, the dialog's height MUST be the card's height, but no more than the space
  from the header's bottom to the bottom of the screen; when the card is taller, the dialog MUST reach the bottom of the
  screen and the card MUST scroll inside it.
- **FR-007**: Each time the card's content changes (editing starts, a Step panel is shown), the dialog MUST grow to fit
  the new content when it needs more height, up to the same limit, and MUST NOT shrink.
- **FR-008**: The limit MUST be the visible screen height less the header, ignoring the on-screen keyboard; when the
  limit becomes smaller than the dialog (rotation, header height), the dialog MUST shrink to the new limit only.
- **FR-009**: The dialog MUST be announced as a modal dialog named by the poll's title; on opening, keyboard focus MUST
  move into it; Tab MUST cycle within the dialog and the header; on closing, focus MUST return to the poll's row.
- **FR-010**: While its card is shown in the dialog, the poll's row MUST keep the highlight of an open row.
- **FR-011**: Only one card MAY be open at a time, as today.

**Closing the dialog**

- **FR-012**: The dialog MUST close when Save, "Save changes" or Go Live (in the edit face's button row or the read-only
  face's "Go Live" button) succeeds.
- **FR-013**: The dialog MUST close when a poll is deleted from it ("Delete This Poll" in the actions menu or the trash
  icon, confirmed with "Delete this poll"); cancelling the confirmation MUST leave it open.
- **FR-014**: On the read-only face, a tap on the scrim, the Escape key (when no menu, picker or confirmation inside the
  dialog is open) and the phone's or browser's Back MUST close the dialog.
- **FR-015**: On the edit face, Cancel, a tap on the scrim, Escape and Back MUST all behave as Cancel does today:
  "Discard changes?" when there are unsaved edits ("Keep editing" keeps the dialog open with the edits), then the edit
  session is released and the dialog closes.
- **FR-016**: A tap on the site header MUST NOT count as a tap outside the dialog.
- **FR-017**: Opening the dialog MUST add exactly one entry to the browser history; Back MUST close the dialog as in
  FR-014/FR-015; closing it any other way MUST remove that entry, so Back afterwards goes where it went before the
  dialog opened.
- **FR-018**: After a successful Save, Go Live or Delete, the list MUST refresh, the poll's row (when it remains) MUST be
  scrolled into view, and the message the card shows today MUST be shown in a snackbar instead.
- **FR-019**: When Save, Go Live or Delete fails, the dialog MUST stay open and show the error on the card, with the
  user's edits kept.
- **FR-019a**: After a successful Duplicate, the dialog MUST close, the list refresh and the copy's row be scrolled
  into view (when the copy is not in the list being shown, the dialog still closes and nothing is scrolled); after a
  successful Hide Poll (`/manage`) or archive from the actions menu (`/admin`), the dialog MUST close
  and the list refresh without the poll.
- **FR-019b**: After a successful Open, Close or Archive state button or "Re-attempt screening", the dialog MUST stay
  open and show the poll's new state; if the poll no longer belongs to the list being shown, the dialog MUST close as in
  FR-019a. When any of these actions fails, the dialog stays open with the error on the card (FR-019).

**Other ways a card opens on a phone**

- **FR-020**: "Create new poll" MUST open the new poll's editor in the dialog.
- **FR-021**: A `?PID=<pid>` link MUST open that poll's card in the dialog (its edit face with `&edit=1`).
- **FR-022**: A list holding exactly one poll MUST NOT open its card automatically on a phone (wider screens keep
  today's behaviour).
- **FR-023**: When the layout crosses 640px while a card is open, the card MUST move between the dialog and the inline
  panel, keeping its face, step and unsaved edits.

**Step tabs** (every width, inline card and dialog)

- **FR-024**: Every Step tab other than the current one MUST be drawn with a ring and label in the clickable colour,
  label in regular weight; no Step tab MAY be greyed out or disabled; tapping any non-current step MUST open it.
- **FR-025**: The current step MUST keep its thicker ring and bold label and show its number.
- **FR-026**: A non-current step MUST show a check mark in a filled circle of the clickable colour when its settings are
  complete (the requirements' "configured sufficiently"), whether or not it was visited: Who, View and How always; Title
  when the poll has a title that is not the placeholder; Choices when it has at least the minimum number of choices and
  none is repeated; When when the start is before the end and the end (if any) is in the future, except that on a poll
  that already exists only dates changed in this edit session are checked (so a closed poll's past end is complete).
- **FR-027**: A check mark MUST disappear when its step's settings stop being complete.
- **FR-028**: Every new pairing of colours introduced for the Step tabs MUST meet the site's colour-contrast rules in
  both colour schemes.

**Button row** (every width)

- **FR-029**: The edit face MUST draw exactly one Cancel / Save / Go Live row (Cancel / "Save changes" for a poll that
  has gone live), as the last thing in the card; the row at the top of the card MUST be removed.
- **FR-030**: The invitees panel of a new invitation-only poll MUST be above the button row, and the note "Saving sends
  your poll to be reviewed again." MUST be directly above it.
- **FR-031**: In the phone dialog, the button row MUST stay pinned to the bottom of the dialog's visible area while the
  card scrolls; on wider screens it is simply the last element of the inline card.

**Unchanged**

- **FR-032**: Screens wider than 640px MUST keep the inline card under its row, apart from FR-024 to FR-031, FR-035 and FR-036.
- **FR-033**: The home page's voting cards and their phone maximized view MUST NOT change.
- **FR-034**: No server route, stored data or published API description changes; no cookie or browser storage key is
  added.
- **FR-035** (TWEAK01): At every width, for every user type, a card's read-only face MUST end its header icons with an
  "X" (the site menu's close icon) and end the card with a "Close" button styled as the edit face's Save; either closes
  the card (the dialog on a phone, the row's panel otherwise) and returns the focus to its row. The edit face shows
  neither.
- **FR-036** (TWEAK02): At every width, for every user type, a card's Summary Text MUST show a line for every setting
  the poll holds, on the read-only face and in the editor, whether or not the poll has gone live or each step has been
  answered (the how-to-vote and when-to-vote lines always; choices once there are real choices). In the editor a part
  becomes a link only once its step has been answered.

### Key Entities

- **Poll card**: one poll's read-only face or edit (wizard) face, shown inline (wide screens) or in the dialog (phones).
- **Card dialog**: the phone presentation of one poll card: its top at the header's bottom, its current height (which
  only grows while open), its history entry, and the row that opened it.
- **Step**: one of the six numbered steps of the editor (Who, Title, Choices, View, How, When), with a derived
  "complete" state used for its check mark.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On a 640×900 CSS-pixel phone layout with the header on one line, a typical draft poll's card is fully
  visible without scrolling the page behind it, and its Step tabs, current step panel and button row are all on screen
  at once for Steps 1, 2, 4, 5 and 6.
- **SC-002**: Across a full pass through Steps 1 to 6 and back, the dialog's height never decreases and its top never
  moves.
- **SC-003**: Each of the seven closing actions (Save, Cancel, Go Live, confirmed Delete, tap outside, Escape, Back)
  returns the user to the list in one action when there are no unsaved edits, and never discards unsaved edits without
  the "Discard changes?" question.
- **SC-004**: With no step visited, an existing poll that is ready to go live shows a check mark on all five of its
  non-current steps.
- **SC-005**: At every width, the edit face has exactly one button row, and in the phone dialog it is visible at every
  scroll position.
- **SC-006**: Screens wider than 640px show no change in how a card opens or closes.

## Assumptions

- "Phone" is the site's existing phone layout: a screen 640px wide or narrower.
- The site header's height is already published to the page and follows the header as it changes; the dialog uses it.
- The existing "Discard changes?" and "Delete this poll?" confirmations are reused unchanged, and open above the dialog.
- The site's existing snackbar shows the messages after the dialog closes.
- While a card is being edited, the other rows, the view tabs, search and "Create new poll" stay disabled, as today.
- `/manage` and `/admin` keep their two copies of the card and list code; every change is made in both.
- The wording of buttons and messages is as on `origin/voting2` (e.g. "Go Live", "Create new poll", "Delete this poll"
  in the confirmation, "Delete This Poll" in the actions menu).
- No server, database, API description (`postman/openapi.json`), cookie or browser-storage change is needed.
