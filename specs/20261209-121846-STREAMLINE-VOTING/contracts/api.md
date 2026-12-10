# API Contract: Streamlined Voting

One response gains one field. No route is added, removed or renamed, and no request changes.

## `GET /api/me` — schema `Profile` in `postman/openapi.json`

| Field | Type | Meaning |
|---|---|---|
| `everVoted` | boolean, required | `true` when the account has ever cast a vote in any poll, including a vote it later removed. |

- A guest's body stays `null`.
- The field is computed on each request and is never stored. A vote cast less than about a second ago may not be
  counted yet; the page that cast it already knows.
- The terms gate needs no change: `GET /api/me` is already allowed before acceptance.

## Unchanged, and relied on

- `POST /api/polls/{pid}/vote` with `{ "choiceIds": [] }` removes the voter's vote on a `Dynamic-Vote Poll` where they
  hold one; this is what "tap your own choice" and Undo of a first vote send.
- Its `200` body (`VoteOutcome`: `status`, `voteCount`, `choiceCounts`, `countsVersion`, `myChoiceIds`,
  `nextRefreshMs`) and its `429` (`too-soon`, `retryAfterMs`) are used as today.
