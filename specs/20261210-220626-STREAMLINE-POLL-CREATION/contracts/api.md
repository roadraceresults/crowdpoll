# API Contract: Streamlined Poll Creation

Changes to existing routes and one new route. `postman/openapi.json` follows every item here. A poll the caller does not
own still answers 404 on every admin route.

## A1. `POST /api/admin/polls` (unchanged shape)

Still answers `201 { pid }`. The new poll is stored with `setup_steps_seen` NULL (never saved).

## A2. `POST /api/admin/polls/:pid/save`

New optional body fields:

| Field | Type | Meaning |
|---|---|---|
| `keepSession` | boolean | when true, the fields are written and the poll stays `EDITING` under the caller's edit session |
| `stepsSeen` | integer[] | steps left with the primary button; values outside 1–5 are dropped |

- The stored `setup_steps_seen` becomes the union of its value (NULL counts as empty) and `stepsSeen`; so any save turns
  NULL into an array.
- The response is the admin detail with no `message`, with or without `keepSession`; without it the session is
  released.
- Still `409` unless the poll's effective state is `INITIALIZED`; still `409` when the edit context is refused.

## A3. `POST /api/admin/polls/:pid/publish`

- Accepts `stepsSeen`, merged as in A2.
- New refusal: when the poll's effective state is `INITIALIZED` and the merged steps are not exactly 1–5:
  `409 { "error": "setup-incomplete", "message": "Finish every step before going live.", "missing": [4, 5] }`.
  Step 4 is also missing while the poll's `choiceMode` is still `""`, whatever `stepsSeen` says: a new poll is created with `""`.
  Nothing is written.
- Every other behaviour is unchanged.

## A4. `DELETE /api/admin/polls/:pid/edit-session`

- New outcome: when the state before the edit was `INITIALIZED` and `setup_steps_seen` is NULL, the poll is deleted and
  the response is `{ "released": true, "discarded": true }`.
- Otherwise unchanged: `{ "released": true, "pollState": … }`.
- The stale-session sweep applies the same rule.

## A5. Admin detail and `GET /api/admin/polls` rows

New fields:

| Field | Where | Type |
|---|---|---|
| `setupStepsSeen` | detail and row | integer[] (empty for NULL) |
| `invitationCounts` | row, invitation-only polls only | `{ waiting, sent, delivered, seen, opened, voted, failed }` |

`invitationCount` and `acceptedCount` stay; `acceptedCount` is `opened + voted`.

## A6. `GET /api/admin/polls/:pid/invitees`

`Invitee` changes:

| Field | Change |
|---|---|
| `status` | one of `Waiting`, `Sent`, `Delivered`, `Seen`, `Opened`, `Voted`, `Couldn't deliver` |
| `statusReason` | new; `declined`, `complaint`, `bounced` or `send-failed` when the status is `Couldn't deliver`, else absent |
| `canFix` | new; true when the status is `Couldn't deliver` and the list is editable |
| `canResend`, `resendBlockedReason` | as today; a declined address or a complaint blocks with "This address has asked not to receive invitations." |

`InviteeList` gains:

| Field | Type |
|---|---|
| `counts` | `{ waiting, sent, delivered, seen, opened, voted, failed }`, summing to `invitationCount` |
| `pendingSend` | absent when `counts.waiting` is 0; else `{ count, when: "voting-starts" \| "start-date" \| "daily-limit", startAt? }` |

Invitees are ordered: `Couldn't deliver` first, then by `position`.

## A7. `POST /api/admin/polls/:pid/invitees`

- `{ add }`: a new per-address outcome, `declined`, with the reason "This address has asked not to receive
  invitations.". The other addresses of the same request are still added.
- New body, `{ "fix": { "email": "<current>", "to": "<corrected>" } }`:
  - `404` when `email` is not an invitee; `409 { "error": "not-failed" }` when its status is not `Couldn't deliver`;
  - `400 { "error": "invalid" | "duplicate" | "banned" | "not-launched" | "declined", "message" }` for a refused `to`;
  - on success `200 { "fixed": { "from", "to" }, …list }`; the invitee keeps its position; the invitation is sent at
    once when the poll is `OPEN`; at the daily email limit the answer is still `200`, the row is fixed and Waiting,
    and `pendingSend.when` is `daily-limit`.
- `{ remove }` and `{ resend }` are unchanged, except that resend of a declined address answers
  `409 { "error": "declined" }`.

## A8. `POST /api/email-events` (new)

Called by Amazon SNS only. No session, no cookie; not listed in the terms gate (it acts only on requests with a
session).

| Case | Response |
|---|---|
| `ENV_EMAIL_EVENTS_TOPIC_ARN` is not set | `404` |
| the caller's address is over the route's request limit | `429` |
| the body is not JSON, is over 150 kB, or `TopicArn` is not the configured topic (checked before any signature work) | `400`, nothing done |
| the signature does not verify, or the certificate URL is not `https://sns.<region>.amazonaws.com/…` | `403`, nothing done |
| `Type: "SubscriptionConfirmation"` | the `SubscribeURL` (same host rule) is fetched; `200` |
| `Type: "Notification"` | the message is recorded (below); `200`, also for an event that is ignored |

Recording, by the message's `eventType` and its `mail.tags.invitation[0]`:

| Event | Effect |
|---|---|
| `Delivery` | `delivery_result = 'Delivered'` unless a bounce or complaint is recorded |
| `Bounce`, permanent | `delivery_result = 'Bounced'`, `delivery_reason` |
| `Bounce`, transient | ignored |
| `Complaint` | `delivery_result = 'Complaint'`; each complained address's key joins `invitation_declines`, also when the tag matches no invitee |
| `Open` | `seen_at` set once |
| any other, or an unknown tag | ignored |

The response never says whether a tag matched. Logs carry the event kind and a masked address only.

## A9. Sign-in requests

The bodies that carry `pid` and `tab` today may carry `create: true`. When `create` is true and no `pid` is carried, the
post-sign-in destination is `/admin?create=1&signedIn=1` (a creator is passed on to `/manage` with the query kept; a new
account returns to it after accepting the Terms). The create-account link carries `create=1` the same way.

## A10. Outgoing invitation email

When both settings of `data-model.md` are set, every invitation email (first send, resend, after Fix) is sent with
`ConfigurationSetName` and the tag `invitation=<delivery_ref>` (`EmailTags`) on its send command. No other email has
them, and no `X-SES-*` header is used.
