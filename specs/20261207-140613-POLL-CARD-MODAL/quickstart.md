# Quickstart: Poll Card Dialog on Phones

## Prerequisites

- `npm install` (this worktree had no `node_modules` when the plan was written).
- A local PostgreSQL, as for any development run (`devScripts/launch-dev.ps1`, from its `.example`).

## Automated checks

```
npx tsc --noEmit
npx vitest run tests/client-card-dialog.test.ts      # the dialog: C1–C9
npx vitest run tests/client-admin-wizard.test.ts     # Step tabs and button row: C10–C14
npx vitest run tests/client-admin-rows.test.ts tests/m3-assets.test.ts tests/color-contrast.test.ts tests/phone-sheets.test.ts
npm test
```

## Manual checks (browser dev tools, device toolbar at 412 × 915 and at 1280 × 800)

1. **Open (C1–C4).** Sign in as a poll owner, open `/manage`, tap a row.
   - The card appears under the header. The Tab Bar and list are dimmed and do not scroll.
   - The account menu in the header still opens.
2. **Height (C3).** Tap a summary link to edit.
   - Step through 1 to 6 and back: the dialog grows and never shrinks.
   - On Choices with many choices, it stops at the bottom of the screen and scrolls, and the button row stays visible
     (C14).
   - At a 640 × 900 layout with the header on one line, a typical draft poll shows the Step tabs, the step panel and
     the button row all at once at Steps 1, 2, 4, 5 and 6 (SC-001).
3. **Close (C5–C7).**
   - Tap the dimmed area, press Escape, press Back: each closes the read-only face.
   - Tap the header's X, then the Close button at the card's bottom: each closes the read-only face, on a phone and at
     1280 × 800 (TWEAK01).
   - With a card open and scrolled to its top, pull down: the page refreshes and the list comes back with no card open,
     in Chrome on Android and Safari on iOS (TWEAK03).
   - While editing with changes, each asks "Discard changes?", and "Keep editing" stays.
   - Save → the dialog closes, the row is in view, and the snackbar shows the message.
   - Delete → "Poll deleted."
   - Duplicate → the copy's row is in view.
   - Close voting → the dialog stays and shows the new state.
4. **Other openings (C1, C9).**
   - "Create new poll" opens Step 1 in the dialog.
   - `/manage?PID=<pid>&edit=1` opens the edit face in the dialog.
   - A search for one poll shows its row only.
5. **Rotation and width (C3, C8).**
   - Rotate to landscape: the dialog fits the shorter screen.
   - Widen past 640px: the card is inline under its row, with the edits kept.
   - On a real phone, tap the title field while editing: the on-screen keyboard opens and the dialog does not resize;
     the field scrolls into view inside it.
   - Narrow the window until the header wraps onto two lines: the dialog's top follows the header's new bottom.
   - In landscape on a small phone (very little room under the header), the button row stays pinned at the bottom and
     the rest scrolls.
6. **Step tabs and row (C10–C13), at 1280 × 800 on `/admin`.**
   - An existing ready-to-go-live poll shows ✓ on every step but the current one, without visiting them.
   - A new poll shows ✓ on View and How only.
   - Every step is coloured and clickable.
   - There is one button row, at the bottom.
