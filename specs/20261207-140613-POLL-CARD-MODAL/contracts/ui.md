# UI Contract: Poll Card Dialog on Phones

"Phone" means `(max-width: 640px)`. Each item applies to both `/manage` and `/admin` unless it says otherwise.

## The dialog (phones only)

- **C1. Opening.** A tap on a list row, "Create new poll", a `?PID=` link (and `&edit=1`) put the card into the dialog.
  The DOM:
  ```html
  <div class="card-dialog-scrim"></div>
  <div class="card-dialog" role="dialog" aria-modal="true" aria-labelledby="<card title id>">
    <div class="poll-admin-card"> … </div>
  </div>
  ```
  Both are children of `body`, after `.tab-bar-wrap`. The row keeps `admin-result--open` and has
  `aria-haspopup="dialog"`. Its panel stays hidden.
- **C2. Position.**
  - `.card-dialog` has `top: var(--fixed-chrome-height-header)`, `left: 0` and `right: 0`.
  - The scrim spans from the same top to the bottom of the screen.
  - Both have `z-index: 40`, below the header's 41 and above the Tab Bar by DOM order.
  - The scrim uses the scrim token of `tabs-modal-m3.css`.
- **C3. Height.**
  - `height: min(var(--card-dialog-grown), calc(100dvh - var(--fixed-chrome-height-header)))`, with `overflow-y: auto`.
  - `--card-dialog-grown` is the card's tallest height since this open. It never decreases while the dialog is open.
- **C4. The page behind.**
  - While the dialog is open, `html.card-dialog-open` stops page scrolling.
  - Every child of `body` except `#site-header`, the scrim, the dialog, `.m3-snackbar` and `.modal-backdrop` is `inert`.
  - Focus moves to the card's first focusable element on open, and returns to the row's button on close.
- **C5. Dismissals.**
  - The scrim's `click`, `keydown` Escape (not prevented, and no `.modal-backdrop` on the page) and `popstate` call the
    list's `onDismiss` with `"scrim"`, `"escape"` or `"back"`.
  - An open actions menu: a scrim tap closes only the menu. Escape is already taken by the menu.
  - Editing face: `requestCancel()`. "Discard changes?" when dirty; "Keep editing" keeps the dialog open.
  - Read-only face: the dialog closes.
- **C5a. Close controls (every width, TWEAK01).** The read-only face has a `.card-close` "X" as the last child of
  `.card-readonly-header .card-actions` and a `.card-readonly-footer` with a `.card-close-btn` "Close" (styled as
  `.wizard-save`) as the card's last child; both have `aria-label="Close poll: <title>"`. Either closes an open actions
  menu and the card (the dialog, popping its history entry, on a phone; the row's panel otherwise) and focuses the row.
  The edit face has neither.
- **C6. History.** Opening pushes one entry at the same address (`history.state.cardDialogPid`). A refused "back" pushes
  it again. Any other close pops it with `history.back()`. A page loaded with `cardDialogPid` in its state drops it.
- **C7. Closing on success.**

  | Action | Dialog | List | Snackbar |
  |---|---|---|---|
  | Save / Save changes | closes | refreshes; row scrolled into view and focused | the server's message (as shown on the card today) |
  | Go Live (row or read-only face) | closes | as above | the server's message, when it sends one |
  | Cancel | closes (after "Discard changes?" when dirty) | as above | none |
  | X / Close (read-only face) | closes | unchanged; row focused | none |
  | Delete (confirmed) | closes | refreshes without the poll | "Poll deleted." |
  | Duplicate | closes | refreshes; the copy's row scrolled into view (when the copy is in the list being shown) | none |
  | Hide Poll (`/manage`) / archive (`/admin`) from the actions menu | closes | refreshes without the poll | none |
  | Open / Close / Archive state button, Re-attempt screening | stays open, showing the new state | refreshes | none |

  A state change that removes the poll from the list being shown closes the dialog, as the list already does for a row
  that disappears. Any failure keeps the dialog open with the error on the card's status line.
- **C8. Crossing 640px.** An open card moves between the dialog and its row's panel. Its face, step and unsaved edits
  stay as they were.
- **C9. One poll in the list.** On a phone, a fresh list of exactly one poll does not open its card.

## Step tabs (every width)

- **C10. Classes.**
  - Each `.wizard-step` is `is-current`, `is-complete` or `is-incomplete` (data-model, "Step completeness").
  - `is-visited` and `is-unvisited` are no longer used.
  - No `.wizard-step-btn` is disabled. Every non-current button goes to its step.
- **C11. Look.**

  | Class | Circle | Label |
  |---|---|---|
  | `is-current` | 3px control ring, number in control (unchanged) | control, bold, label-medium (unchanged) |
  | `is-complete` | filled control, on-control ✓ | control, regular weight |
  | `is-incomplete` | 2px control ring, number in control | control, regular weight |

- **C12. Names.** `aria-label` is "Step n, Name (current)", "(complete)" or "(not complete)". `aria-current="step"`
  stays on the current step.

## Button row (every width)

- **C13. Order.** The edit face is: status line, summary (new polls), Step tabs, step panel, invitees panel (new
  invitation-only polls), "Saving sends your poll to be reviewed again." (when it applies), button row. There is no
  `.wizard-footer--top`.
- **C14. Pinned in the dialog.** `.card-dialog .wizard-footer` is `position: sticky; bottom: 0` on the card's
  surface colour, flush with the dialog's bottom edge.
