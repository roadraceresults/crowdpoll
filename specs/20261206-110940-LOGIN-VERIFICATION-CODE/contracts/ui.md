# UI Contract: Verification Code

Strings are exact. "Card" is the Log in card (`loginCard.js`) unless stated.

## Code entry (`codeEntry.js`, shared)

- **C1** `window.CodeEntry.create({onComplete})` returns `{element, focus, clear, setBusy(bool), showError(text), hideError, destroy}`.
  `window.CodeEntry.createStep(container, {email, termsVersion, code, onDone, onError})` draws the Create Account step of
  C12 in either card.
  `element` holds, in order: four presentational boxes with one real input over them, the help text
  "Type or Paste the verification code from the email here.", and an error line (`role="alert"`, empty).
- **C2** The input: `type="text"`, `inputmode="text"`, `autocomplete="one-time-code"`, `autocapitalize="characters"`,
  `autocorrect="off"`, no `maxlength` or `pattern` (TWEAK02), `aria-describedby` = the help text's id, `aria-label` "Verification code".
- **C3** Input filtering: the value is upper-cased and every character outside a–z and 2–9 without `0`, `o`, `1`, `l` and `i` is dropped (so a
  pasted `k7 m9` or `K7-M9` gives `K7M9`); at most four characters are kept; box *n* shows character *n*; the box at the caret is marked current.
- **C4** When the value reaches four characters and the entry is not busy, `onComplete(code)` is called once.
- **C5** `setBusy(true)` makes the input read-only and shows the hourglass; `setBusy(false)` reverses it.
- **C6** `clear()` empties the value and boxes and focuses the input; `showError` sets the error line's text.

## Log in card

- **C7** Button label: **Send Log in email**. Subtitle (both mode): "Log in with a provider in one step," / "or enter
  your email address and we will send you a Log in email." Email-only subtitle: "We will send you a Log in email."
  Hint (both mode, TWEAK05): "New to CrowdPoll.vote?" / "To Create an Account, use one of the provider buttons
  above." (TWEAK06) / "OR enter your email address and we will send you an email to create your account."; email-only:
  "Enter your email address and we will send you an email to create your account." The action sits in a `.login-send`
  slot directly after the Email address input (after the TWEAK221 field error when shown), above the hint, not in the
  card's action row (TWEAK05).
- **C8** On `200` from `request-login-link`: status "Check your inbox for your code."; the code entry is placed
  first in the `.login-send` slot, which gains `has-code` (TWEAK05: the status right-aligned on its first row, then the
  boxes on the left and the button on the right); the new-account hint is hidden;
  the button label becomes **Send again** and stays usable (not settled); the code entry is focused.
  TWEAK01: from then on the Email address label and the line under the field are `--crowdpoll-green-100-percent`
  (never the error red), and the "Check your inbox for your code." status is Body Large on every device (TWEAK02; Body Medium before).
- **C9** Pressing **Send again** sends again with the same handling; the code entry is cleared.
- **C10** Editing the address while the code entry shows removes it, shows the hint, restores **Send Log in email** and
  clears the status.
- **C11** `onComplete` → `setBusy(true)`, `POST /api/auth/verify-code`; on `{redirect}` navigate there; on
  `wrong-code` → `showError(body.error)`, `clear()`; on `code-expired` → `showError(body.error)`, `clear()`; on `429`
  → `showError("Too many requests. You can try again at <time>.")`; on `403 not-launched` → the field error as for
  sending; network failure → `showError("Could not reach the server, please try again.")`; then `setBusy(false)`.
- **C12** On `{step: "create-account"}`: the card body is replaced by the Create Account step, drawn by the shared
  `window.CodeEntry.createStep` (`codeEntry.js`) that the Create Account page uses too (C15) — the line "Create your
  account as <masked email>", the Terms box (`CardShell.termsBox`), and an action **Create Account** enabled only while
  the box is ticked; pressing it posts `{code, acceptedTerms: true, termsVersion}` to `verify-code` and handles the
  outcomes as in C11 (an error returns the card to the code entry with the message).
- **C13** On load (native modes), the card calls `GET /api/auth/verify-code/pending` **before** `HumanCheck.gate`; on
  `200` it draws the card without the human check, fills the address and shows the state of C8 without a status
  message; on anything else it goes through the gate and shows the empty card as today. **Send again** from a restored
  card that the server refuses with `challenge-required` goes through the existing `refused` → `gated()` path.

## Create Account page (no token)

- **C14** Subtitle: "Enter your email address." / "We will create your account and email your first Log in code."
- **C15** On success of **Create Account**: its status becomes "Check your inbox for your code." and the code
  entry appears after the Terms box, behaving as C8–C11. Its own send writes a `kind: "login"` code (the account
  already exists, pending), but a restored code may be one the Log in card sent for a new address; on
  `{step: "create-account"}` the page draws the same Create Account step as C12, through `CodeEntry.createStep`.
- **C16** On load it calls `pending` before `HumanCheck.gate`, as in C13.

## Wording elsewhere

- **C17** `privacy.html` `signin_binding` row: "makes sure a log in email's code or link is used in the browser that
  asked for it"; the cookie banner sentence in `app.js`: "…while a log in email's code or link is waiting to be used".
- **C18** Unchanged: the invalid-link notice "That login link is no longer valid. Request a new one.", the Confirm
  sign-in card.

## Styling

- **C19** `code-entry-m3.css` (new M3 layer, after `human-check-m3.css`, on `login.html` and `create-account.html`):
  four boxes in a row, M3 tokens only, no literal font sizes; current box outlined with the primary colour; the error line
  in the card's error colour; the help text no wider than the four boxes (TWEAK05). `card-shell-m3.css` (TWEAK05): the
  Log in card's action full width, 33px (42px on a phone), `--md-sys-shape-corner-full`; **Send again** at its own width
  beside the boxes, centred on them; no space above a Stay logged in row that opens the body. Contrast pairs follow `devScripts/COLOR-CONTRAST.md` in both schemes.
