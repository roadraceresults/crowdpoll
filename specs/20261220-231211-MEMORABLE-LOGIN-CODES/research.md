# Research: Memorable Log In Codes

## R1. Where the word lists live

- **Decision**: `src/auth/loginCodeWords.ts` exports three arrays in lower case (`FOUR_LETTER_WORDS`, `THREE_LETTER_WORDS`,
  `THREE_LETTER_ACRONYMS`), with the 57 blocked entries already left out. The supplied files stay in the requirements folder.
- **Rationale**: `tsc` puts a module in `dist/`; a `.txt` file would need a new build step. A module outside `src/public` is
  never served.
- **Alternatives considered**: text files read at start-up (build step); a blocklist applied at run time (code for something
  that never changes between releases; a test holds the blocklist instead).

## R2. Choosing a code

- **Decision**: join the two three-letter lists in a `Set` (1,303 entries). The total is `1,943 + 1,303 × 8 × 2 = 22,791`.
  Draw one `crypto.randomInt(0, total)`; below 1,943 it is a four-letter word, otherwise it selects the entry, the digit
  and the side.
- **Rationale**: one draw makes every code equally likely (FR-005) without building 22,791 strings. The two kinds never
  collide, because only one holds a digit.
- **Alternatives considered**: drawing the list first (four-letter words would be guessed about four times as often).

## R3. Counting wrong tries per address

- **Decision**: one `verification` row per address: `id` and `identifier` both `code-tries:<HMAC-SHA256 of the email key>`,
  using `ENV_BETTER_AUTH_SECRET`; `value` = `{"codeTries": [<ISO times>]}`, at most 10; `expiresAt` = the newest try plus 24
  hours. Times older than 24 hours are dropped on reading.
- **Rationale**: the count must be shared by all instances and survive a restart. `id` is the table's primary key, so
  `insert … on conflict (id) do nothing` creates the row safely when two tries arrive together; `identifier` has no unique
  index. A plain hash of an address can be guessed, an HMAC cannot. The daily retention sweep already deletes expired rows.
  The value does not start `{"email":`, so `supersedeLoginLinks` leaves it alone.
- **Alternatives considered**: BetterAuth's `rateLimit` table (its fixed window resets at a boundary, and the retention sweep
  deletes its rows after 15 minutes); a new table (a migration for one small row); the in-memory or Valkey cache (not
  durable, and absent in development).

## R4. Checking a code and counting it must be one step

- **Decision**: `checkLoginCode` runs one transaction: lock the address row, refuse at 10, lock the code row, compare, and
  record a wrong try in both. It replaces `recordWrongTry`.
- **Rationale**: today the route compares first and counts afterwards, so parallel requests could each compare before any was
  counted. With word codes that would defeat the limit. Locking the address first, always in the same order, prevents both
  that and deadlocks.
- **Alternatives considered**: keeping compare-then-count (limits can be exceeded by parallel requests).

## R5. What happens at the address limit

- **Decision**: the send routes ask `addressAtTryLimit` before making a code. At the limit no code is made or stored, older
  codes are still superseded, the email carries only the link, and the response gains `notice`, which the page shows.
  The `signin_binding` cookie is still set, so the link logs in at once in the same browser.
- **Rationale**: spec FR-011a, FR-020a, FR-022a. The check runs for every address before the account lookup, so it says
  nothing about whether an account exists.

## R6. Refusals and their order

- **Decision**: new `400` codes `code-used-up` and `address-limited`. The address limit is answered first, also by the wrong
  try that reaches it. The code row is kept when the address limit refuses, so later attempts get the same answer and not
  "expired".
- **Alternatives considered**: `429` for the address limit (the client treats `429` as "try again at a time").

## R7. The setting

- **Decision**: `ENV_LOGIN_TRY_LIMIT`, read with `read.int`, default 4, then a check that it is at most 10, as other bounded
  settings are checked. The limit per address (10) is a constant.
- **Rationale**: the default suits production, so `infra/app.tf` needs no line; the start-up list of defaults shows it.

## R8. Privacy Policy

- **Decision**: add one row to the retention table: "Wrong log in codes (a count, with a scrambled form of your email
  address)", 24 hours. Do not change `PRIVACY_UPDATED`, because that would make every account accept the Terms again.
- **Rationale**: the table must stay true. The row describes a short-lived security record like the rate-limit records
  already listed, and collects no new kind of data.
- **Decided by the developer** (2026-12-21): the row is added without a new date (spec FR-028).

## R9. Codes in flight and open pages at release

- **Decision**: the server's pattern becomes `^[a-z2-9]{4}$`, a superset of the old characters, so codes already emailed keep
  working. An open page keeps its old filter until reloaded; no work is done for that.
