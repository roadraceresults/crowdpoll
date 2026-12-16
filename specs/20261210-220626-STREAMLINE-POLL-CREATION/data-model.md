# Data Model: Streamlined Poll Creation

Two migrations, one new table, seven new columns, two new settings. No cookie and no browser storage key.

## Migration `025-setup-steps-seen`

### `polls.setup_steps_seen` — `integer[]`, nullable

| Value | Meaning |
|---|---|
| `NULL` | the poll was created and never saved; discarded when its edit session ends (research R4) |
| `'{}'` | saved, no step seen yet; also the value given to every poll that exists when the migration runs, and to a copy of a draft with no step seen |
| `'{1,2,3}'` | the steps left with the primary button so far; only 1–5, stored sorted and distinct |

- Written by every `/save` and `/publish`, as the union of the stored value and the body's `stepsSeen`; so a poll
  that was saved once is never NULL again.
- A member of `NON_CONTENT_FIELDS`: it never bumps `content_version`.
- Read as `setupStepsSeen` in the admin detail and the admin list row only; never in a card, tab or delta payload.
- Ignored for a poll that has ever left `INITIALIZED`: every step of such a poll counts as seen.

### Step status (derived in the page, never stored)

| Seen | Values | Status |
|---|---|---|
| no | not usable (no real title; fewer than the minimum choices) | Needs input |
| no | usable | Default |
| yes | valid | Done |
| yes | not valid | Problem |

A Default row shows its tag only until its step is opened (kept by the card in the page, not stored).

"Usable" and "valid" are today's checks: `titleIsSet()`, `choicesProblem()`, `duplicateMessage()`,
`scheduleProblem()`. Steps 1, 4 and 5 are always usable and valid.

Reachability, for a never-published poll: step *n* is reachable when steps 1 … *n* − 1 are all seen.

## Migration `026-invitation-delivery`

### `poll_invitations` — new columns

| Column | Type | Meaning |
|---|---|---|
| `delivery_ref` | `text`, nullable, unique where not null | 32 hex characters; set when a send is claimed; the tag the mail service echoes |
| `delivery_result` | `text`, nullable | `Delivered`, `Bounced` or `Complaint` |
| `delivery_reason` | `text`, nullable | the bounce's sub-type, at most 100 characters |
| `delivery_at` | `timestamptz`, nullable | when the result was reported |
| `seen_at` | `timestamptz`, nullable | the first time the email was opened |

- A new send (resend, or after Fix) writes a new `delivery_ref` and clears the other four.
- `Bounced` and `Complaint` are never overwritten by `Delivered`.

### `invitation_declines` — new table

| Column | Type | Meaning |
|---|---|---|
| `email_key` | `text`, primary key | `emailKey` of an address whose owner complained about an invitation |
| `declined_at` | `timestamptz`, not null | when the complaint was reported |

- Holds nothing else about the person. Not tied to a poll or a creator.
- Consulted when adding, fixing, resending and sending invitations; never for sign-in email.

## Migration `027-line-graph-on`

Sets `polls.line_graph_enabled` to `true` on every poll, adding one to each changed poll's `content_version`, and makes `true` the column's default.
A new poll and a duplicate start with the graph on; the wizard no longer has a setting for it.
Its `down` restores the default only: which polls were off before is not kept.

## Migration `028-setup-steps-five`

Set-up has five steps: Who, Title, Choices, How, When. In `polls.setup_steps_seen` a stored 4 (the View step) is dropped and 5 and 6 become 4 and 5.

## Migration `029-choice-mode-unset`

`polls.choice_mode` may be `''`: how many choices a voter may select has not been answered. A new poll starts with it; a poll that has gone live never has it.
The migration empties `Single-Choice Poll`, the old default, on polls that never went live and have not passed the How step (4). Its `down` puts `Single-Choice Poll` back.

## Invitation status (derived by `statusOf`, never stored)

First match wins:

| # | Condition | Status | `statusReason` |
|---|---|---|---|
| 1 | a vote by this invitee exists | `Voted` | |
| 2 | `accepted_at` is set | `Opened` | |
| 3a | the address's key is in `invitation_declines` | `Couldn't deliver` | `declined` |
| 3b | `delivery_result = 'Complaint'` | `Couldn't deliver` | `complaint` |
| 3c | `delivery_result = 'Bounced'` | `Couldn't deliver` | `bounced` |
| 3d | `send_failed_at` is set | `Couldn't deliver` | `send-failed` |
| 4 | `seen_at` is set | `Seen` | |
| 5 | `delivery_result = 'Delivered'` | `Delivered` | |
| 6 | `sent_at` is set | `Sent` | |
| 7 | otherwise | `Waiting` | |

```text
Waiting ──send──▶ Sent ──▶ Delivered ──▶ Seen ──▶ Opened ──▶ Voted
   │                │          │
   └────────────────┴──────────┴──▶ Couldn't deliver ──Fix──▶ Waiting / Sent
```

## Settings

| Setting | Type | Default | Meaning |
|---|---|---|---|
| `ENV_SES_CONFIGURATION_SET` | text, optional | none | the configuration set named on invitation emails |
| `ENV_EMAIL_EVENTS_TOPIC_ARN` | text, optional | none | the only SNS topic whose messages `POST /api/email-events` accepts |

Both or neither: `loadConfig` stops the app when exactly one is set, and when either is set while
`ENV_EMAIL_TRANSPORT` is not `ses`. With neither, invitations are sent as today and the route answers 404.

## Page state (in memory only)

| Where | State |
|---|---|
| the card's `wizard` object | `step` (the open row, or 0 for none), `seen` (from `setupStepsSeen`), the answers as today |
| removed | `wizardSaved`, `answered`, `visited` |

## Legal

`PRIVACY_UPDATED` in `src/legal/version.ts` takes the date the privacy page is changed, which raises `TERMS_VERSION`.
