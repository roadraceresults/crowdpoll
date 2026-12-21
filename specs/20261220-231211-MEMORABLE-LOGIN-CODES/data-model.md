# Data Model: Memorable Log In Codes

No migration. Both rows are in the existing `verification` table.

## Word lists (`src/auth/loginCodeWords.ts`)

| Export | Supplied | Blocked | Kept |
|---|---|---|---|
| `FOUR_LETTER_WORDS` | 1,976 | 33 | 1,943 |
| `THREE_LETTER_WORDS` | 575 | 12 | 563 |
| `THREE_LETTER_ACRONYMS` | 814 | 13 | 801 |

- Every entry is lower case `a–z`, of its list's length, with no duplicate inside a list and no blocked entry.
- The two three-letter lists hold 1,303 different entries together.
- Possible codes: `1,943 + 1,303 × 8 digits × 2 sides = 22,791`.

## Code row (existing, `login-code:<hash of signin_binding>`)

Unchanged fields: `loginCode`, `kind`, `mac`, `tries`, `linkId`, `stay`, `pid`, `tab`, `create`; expires with its link.

- Valid while unexpired, its link's row is valid, and `tries < loginTryLimit`.
- The wrong try that brings `tries` to `loginTryLimit` deletes the row; the link's row is untouched.
- An accepted code matches `^[a-z2-9]{4}$` after spaces and dashes are removed and it is lower-cased.

## Address-tries row (new)

| Field | Value |
|---|---|
| `id`, `identifier` | `code-tries:` + HMAC-SHA256(auth secret, `code-tries:` + `emailKeyOf(address)`) in hex |
| `value` | `{"codeTries": ["<ISO time>", …]}`, oldest first, at most 10 |
| `expiresAt` | newest time + 24 hours |

- `ADDRESS_TRY_LIMIT = 10`, `ADDRESS_TRY_WINDOW_MS = 24 h`.
- Times older than 24 hours are ignored on reading and dropped on writing.
- At the limit when 10 times remain. Nothing is added while at the limit, so refused attempts do not extend it.
- Never cleared by a login. Removed by the daily retention sweep once expired.

## `checkLoginCode` (one transaction)

Input: the code row found for the browser, the typed code, `loginTryLimit`. Locks: address row, then code row.

| Order | Condition | Result | Writes |
|---|---|---|---|
| 1 | address at its limit | `address-limited` | none |
| 2 | code row gone or already at its limit | `expired` | none |
| 3 | code matches | `right` | none (the route uses the code up as today) |
| 4 | wrong, and this is the address's 10th | `address-limited` | address time added; code `tries` unchanged |
| 5 | wrong, and `tries` reaches `loginTryLimit` | `used-up` | address time added; code row deleted |
| 6 | wrong | `wrong` | address time added; code `tries` + 1 |

In row 4 the code's `tries` stays as it was, even on what would be its last try, so the row stays valid and later attempts
still answer `address-limited`. If an older try passes 24 hours while that code is still valid, the code can therefore get
one try more than `loginTryLimit`; the address limit still holds.
