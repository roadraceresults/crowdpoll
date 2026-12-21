# Architecture

CrowdPoll is one Node.js web service that serves a JSON API, its own browser client, a set of
background sweeps and a vote writer from a single process. There is no client framework and
no second build; the process is stateless, so the fleet grows and shrinks by adding and
removing identical instances that share a database, a cache and a queue.

## Deployment

```mermaid
flowchart LR
  Browser["Browser<br/>vanilla ES2020 tabs, cards, vote client"]
  CDN["Spaces + CDN<br/>trending-counts.json, trending.json,<br/>newest-counts.json, newest.json,<br/>fingerprinted assets, avatars/*"]
  subgraph DO["DigitalOcean App Platform"]
    LB["Load balancer<br/>health check GET /healthz"]
    W1["Web instance"]
    W2["Web instance"]
    Wn["… 4–12, autoscaled on CPU"]
  end
  PG[("Managed PostgreSQL 18<br/>polls, votes, history, relations, auth")]
  VK[("Managed Valkey 9<br/>sessions, floors, budget, counters,<br/>registry, vote stream")]
  OS[("Managed OpenSearch, optional<br/>home search index (not provisioned)")]
  Mail["Amazon SES ca-central-1<br/>HTTPS API (production and development)"]
  FC["fcaptcha service, 1 instance<br/>FCaptcha standalone server"]

  Browser -- "pages, /api/*" --> LB --> W1 & W2 & Wn
  Browser -- "/fcaptcha/* (ingress, prefix removed)" --> FC
  W1 & W2 & Wn -- "token check, private URL" --> FC
  FC -- "database 1" --> VK
  Browser -- "assets, avatars" --> CDN
  W1 & W2 & Wn -- "Kysely / pg" --> PG
  W1 & W2 & Wn -- "iovalkey" --> VK
  W1 & W2 & Wn -- "queries, bulk index" --> OS
  W1 -- "PUT every minute" --> CDN
  W1 & W2 & Wn -- "the four messages" --> Mail
```

Every durable fact is in PostgreSQL; everything transient and shared — the session cache,
the per-visitor floors, the request budget, the live vote counters, the Live Results
registry and the vote stream — is in Valkey. OpenSearch and Spaces are optional: without
them the instances answer searches from PostgreSQL full-text search and serve the TRENDING
objects and assets themselves. Development needs PostgreSQL alone; the cache and queue are an
in-process implementation of the same interface. Configuration arrives entirely through
`ENV_*` variables, validated once at start-up.

The hosting is described by the Terraform configuration in `infra/`: the app `crowdpoll` (`web`, `fcaptcha`, the
ingress and the `crowdpoll.vote` domain), the PostgreSQL 18 and Valkey 9 clusters with a firewall rule admitting only
the app (and, for PostgreSQL, the addresses in `database_trusted_ips`), the Spaces bucket and its CDN, and FCaptcha's two generated secrets. App Platform bindings such as
`${valkey-tor1-crowdpoll.DATABASE_URL}` are written escaped (`$${...}`) so Terraform passes them to App Platform as
text. Outside secrets come from the git-ignored `infra/secrets.auto.tfvars`, the state stays local and git-ignored, and
OpenSearch is not provisioned, so search runs on PostgreSQL full-text search. Releases are started by
`devScripts/deploy-app.ts`, which asks the App Platform API for a deployment of `main` and follows its phases;
autodeploy is off.

## Start-up and shutdown

```mermaid
sequenceDiagram
  participant S as server.ts
  participant PG as PostgreSQL
  participant VK as Valkey
  participant OS as OpenSearch
  S->>S: loadConfig (fails fast, names the variable#59; a partial login provider stops it#59; records each default used)
  S->>S: log each setting left at its default ([config] … was not found, using default value: …)
  S->>S: log login mode and providers#59; sign Apple's client secret (renewed every 30 days)
  S->>PG: migrateToLatest (abort on failure)
  S->>VK: connect, XGROUP CREATE votes writers
  S->>OS: ensureIndex + health probe (fallback to PostgreSQL FTS on failure)
  S->>S: mount /healthz, compression, in-flight counter, the provider login routes (oauth/both), dynamic routers, other-shedding, pages, API
  S->>VK: heartbeat instance:<id> every 10 s
  S->>S: start sweeps (advisory-locked) and the vote consumer
  S->>S: listen
  Note over S: SIGTERM: stop accepting → consumer finishes and acks its batch → sweeps stop → pools close
```

The PostgreSQL pool (`db/client.ts`, up to 20 connections) keeps its sockets alive with TCP
keep-alives and listens for errors on idle clients: a backend that PostgreSQL terminates, or a
socket reset while the machine slept, is logged as `[db]` and discarded, and the next query opens
a fresh connection — the process never sees it as an uncaught exception.

## Runtime components

```mermaid
flowchart TB
  subgraph Client["src/public"]
    App["app.js<br/>session snapshot, header, one /api/config"]
    Tabs["tabs.js<br/>nine tabs, held copies, floors, 429/503, retry, the maximized view, the poll-link landing, the tab in the address"]
    Trending["trending.js / newest.js<br/>two objects each, sessionStorage copy, overlay"]
    SearchTab["searchTab.js"]
    Live["liveResults.js<br/>LRU, timer, hidden pause, idle prompt"]
    Delta["deltaClient.js<br/>version map, merge, card detail"]
    Vote["voteClient.js<br/>the vote queue: enqueue, floor, retry once"]
    Card["pollCard.js<br/>render only: bars that vote or open the ballot, the vote's message, Live Results (add | remove), Bookmark, Share, Maximize; bar colours"]
    Deck["votingDeck.js<br/>Keep voting: a stack of the tab's votable polls, one mounted card, the 3 s advance"]
    Share["sharePoll.js<br/>the poll link: share sheet or clipboard, snackbar"]
    Graph["lineGraph.js<br/>maximized view's vote-history graph: SVG, scales, crosshair, refresh timer"]
    Voters["whoVoted.js<br/>maximized view's Who voted panel: two sorts, one retry"]
    Admin["adminList.js + adminCard.js<br/>admin list, structured search"]
    Notes["notesEditor.js<br/>the wizard's notes editor: contenteditable, serialize"]
  end

  subgraph Server["src"]
    Pipeline["load/: shedding, floors, budget, controller, pageLoads"]
    TabsApi["routes/tabsApi.ts<br/>tabs, search, overlay, trending, live, line graph, voters"]
    LineGraph["polls/lineGraph.ts<br/>scales, UTC buckets, vote_history replay"]
    PollsApi["routes/pollsApi.ts<br/>vote, bookmarks, admin routes, admin search"]
    Api["routes/api.ts<br/>auth, profile, /api/config, /api/me"]
    Pages["routes/pages.ts + assets.ts<br/>HTML with fingerprinted references, ETag"]
    Sessions["auth/sessionCache.ts"]
    Store["polls/store.ts<br/>row ↔ aggregate, transactions, content_version"]
    Counters["polls/counters.ts<br/>cnt:<pid>, flush, reconcile"]
    Versions["polls/versions.ts<br/>poll:<pid> projection"]
    Deltas["refresh/deltas.ts"]
    VotePath["votes/votePath.ts + consumer.ts"]
    Search["search/: search, pgSearch, openSearch, outbox, adminSearch"]
    TrendingS["trending/: recompute (TRENDING, Newest), publish"]
    LiveS["live/: registry, liveTab"]
    Sweeps["polls/sweeps.ts<br/>advisory-locked ticks"]
    Cache["cache/: interface, memoryCache, valkeyCache"]
    Db["db/: schema, client, migrations, partitions"]
  end

  Tabs --> Delta & Card & Graph & Voters & Deck
  Deck --> Card
  Graph -- "GET line-graph" --> TabsApi
  Voters -- "GET voters" --> TabsApi
  Trending & SearchTab & Live --> Tabs
  Card --> Vote
  Card --> Share
  Admin --> Share
  Tabs -- "POST refresh" --> TabsApi
  Vote -- "POST vote" --> PollsApi
  Admin --> PollsApi
  App --> Api
  TabsApi & PollsApi --> Pipeline --> Sessions
  TabsApi --> Deltas & Search & LiveS & TrendingS & LineGraph
  PollsApi --> VotePath & Store
  VotePath --> Counters & Versions
  Sweeps --> Counters & TrendingS & Search & Pipeline
  Store & Counters & Versions & Search & LiveS & TrendingS & Sessions & LineGraph --> Cache
  Store & Counters & Search & VotePath & LineGraph --> Db
```

## Patterns in use

| Pattern | Where, and why |
|---|---|
| Layered architecture | Routes → services → store; business rules stay testable without HTTP |
| One interface, two implementations | `cache/cache.ts` is implemented by `memoryCache.ts` (tests, development) and `valkeyCache.ts` (production); `search/search.ts` selects OpenSearch or PostgreSQL full-text search by health. The tests need no services and the queue adapter is the only file that changes if the technology does |
| Cache-aside | Sessions (`sess:<sha256(token)>`), poll projections (`poll:<pid>`), roster sets, search results and the voted-set are read from the cache and filled from PostgreSQL on a miss; the cache is never the system of record |
| Command-query split for counts | Votes increment counters in the cache; a flush sweep writes the rows every two seconds; every client-facing read uses the live sequence, never the row |
| Producer / consumer with a queue | The vote route validates, counts and enqueues (`XADD`); a consumer group on every instance writes votes in idempotent batches and acknowledges them |
| Version-keyed deltas | A refresh sends what the client holds (`[contentVersion, countsVersion]` per poll and a membership version) and receives only what moved, or `304` |
| Publish–subscribe by objects | TRENDING and Newest are two published objects each: counts every recompute, cards only when a poll joins, leaves or changes content (`cardsVersion`, a hash of the sorted `pid:contentVersion` lines; `membershipVersion` stays a hash of the ids) |
| Leader per sweep | Each sweep tick takes a PostgreSQL advisory lock; one instance runs it, the others return |
| Server-authoritative capabilities | `capabilitiesFor()` returns the booleans the admin list renders; the client derives no state rule |
| Stored-as-displayed enumerations | Visibility, sharing mode, anonymity, choice mode, vote mutability and poll state are stored in the exact words shown |

## Data

```mermaid
erDiagram
  polls ||--o{ votes : "one row per participant"
  polls ||--o{ vote_history : "append-only, monthly partitions"
  polls ||--o{ device_events : "vote events, monthly partitions, kept 3 months"
  polls ||--o{ line_graph_tally : "per hour and choice, kept with vote_history"
  polls ||--o{ line_graph_selection : "each voter's latest selection"
  polls ||--o{ poll_invitations : "status columns"
  polls ||--o{ invitation_history : "removed, already emailed"
  polls ||--o{ poll_bans : ""
  polls ||--o{ bookmarks : ""
  polls ||--o{ user_polls : "created | invited | voted | bookmarked"
  polls ||--o| search_outbox : "coalesced per poll"
  polls {
    text id PK
    text title
    text subtitle
    text notes "stored format; '' when none"
    text invitation_message "stored format; '' when none; admin-only, not in search"
    jsonb choices
    tsvector search "generated: A title, B subtitle, C choices, D keywords and notes"
    boolean home_listable "generated: public and listable state"
    text poll_state
    text poll_visibility
    text poll_sharing_mode
    integer vote_count "flush and reconcile only"
    jsonb choice_counts "flush and reconcile only"
    bigint content_version "bumped by every state or content change"
    bigint counts_version "seq at the last flush"
    timestamptz closed_at
    timestamptz launched_at "set on entry into OPEN, cleared on CLOSED"
    timestamptz last_vote_at
    boolean ever_voted "set on the first history row; never cleared"
    text time_zone "the creator's IANA zone for email dates; UTC when null"
  }
  poll_invitations {
    text poll_id PK
    text email PK
    integer position
    timestamptz added_at
    timestamptz sent_at "claimed for sending"
    timestamptz reminded_at
    timestamptz send_failed_at
    timestamptz accepted_at "first shown the poll"
    text token_hash "sha256 of the newest login token"
    timestamptz token_expires_at "min(poll end, send + 30 days)"
    timestamptz token_used_at "single use"
  }
  invitation_history {
    text poll_id PK
    text email_key PK
    timestamptz sent_at
    timestamptz reminded_at
  }
  invitation_emails {
    text creator_id
    timestamptz sent_at "one row per email; 24 hours kept"
  }
  votes {
    text poll_id PK
    text email PK
    text_array choice_ids "empty = invited, not yet voted"
    timestamptz voted_at
  }
  user_polls {
    text email PK
    text poll_id PK
    text relation PK
    timestamptz updated_at "the personal tabs' membership version"
  }
```

The authentication tables (`user`, `session`, `account`, `verification`, `rateLimit`,
`email_change_requests`) are owned by BetterAuth on the same database. `user` also holds
`permissions`, `terms_version` and `terms_accepted_at`, which BetterAuth does not know about;
the session cache reads them on a miss. Sessions store no IP address or user agent. Migrations run at
boot from `src/db/migrations/`; a failing migration stops the process. Before running any, Kysely checks its
record (`kysely_migration`) against the folder: a recorded name the folder lacks, or recorded names out of the folder's
order, stops the process with `Migration check failed: corrupted migrations: …` and a line naming
`npm run fix-migrations`. That happens in development, where every branch folder shares one database; the script
(`devScripts/fix-migrations.ts`, local databases only) renames, rolls back or applies migrations in one transaction under
Kysely's migration lock until the check passes (`devScripts/MIGRATIONS-HOWTO.md`).

### Cache keys

| Key | Holds | Written by |
|---|---|---|
| `sess:<sha256(token)>` | a session, bounded by its own expiry | session cache-aside; deleted on logout, rename, login elsewhere |
| `floor:<kind>:<session\|ip>` | that kind's token bucket, refilled once per floor (× k for search and refresh) | every dynamic request |
| `home:<emailKey>` | Home's membership: order, rules, reasons, the `tabs:v` it was built under (`ENV_HOME_TAB_REFRESH_INTERVAL`) | a Home refresh whose version changed (without `keepOrder`) or whose entry expired |
| `tabs:v:<emailKey>`, `tabs:seen:<emailKey>:<tab>` | the user's list version (24 h); a personal tab's last full answer (5 min) | a full personal-tab answer; the version is deleted after commit by every write to the user's relations, invitations or bans |
| `stats:tabs:fast`, `stats:tabs:full`, `stats:floor:stretched` | counts since the last `[controller]` line (10 min) | the personal-tab routes and the floors; read and cleared by the controller |
| `budget:<sec>`, `budget:live:<sec>`, `search-budget:<sec>` | requests, live requests and engine queries per second | every dynamic request |
| `instance:<id>` | a heartbeat (30 s) | each instance every 10 s |
| `k:search`, `k:refresh`, `k:live` | the current multipliers | the controller |
| `cnt:<pid>` | `{ choiceId: n, total, seq }` | the vote path; seeded from the row on a miss |
| `dirty`, `dirty:day:<date>` | polls to flush / to reconcile | the vote path |
| `trend:<bucket>` | votes per poll per five minutes | the vote path |
| `poll:<pid>` | the card projection with `contentVersion` | every content write; a listing or search that finds it missing or stale; deleted with the poll |
| `invite:<pid>`, `ban:<pid>`, `voted:<session>`, `lastvote:<pid>:<email>` | roster sets, the session's voted polls, a voter's last choices (`[]` after a removal; decides whether the next vote is a new voter's) | loaded on first use; rosters deleted on a roster change |
| `live:<session>`, `live:active` | a session's Live Results polls; every live session scored by its expiry | the Live Results routes |
| `listing:trending:*`, `listing:newest:*`, `search:<hash>` | the published TRENDING and Newest objects; a search's ids for ten seconds | the trending and newest sweeps; a search miss |
| `queue:lag`; stream `votes`, group `writers` | the writers' lag; the queue | the consumer; the vote path |
| `deleted-accounts` | addresses deleted in the last hour | account deletion; read by the consumer, which drops their queued votes |
| `line-graph:<pid>` | one poll's line-graph series for every available scale, for `ENV_LINE_GRAPH_REFRESH_INTERVAL` | a line-graph request that missed |

## The vote path

```mermaid
sequenceDiagram
  participant V as Voter
  participant B as Browser (VoteClient)
  participant R as vote route
  participant C as Valkey
  participant W as consumer (any instance)
  participant PG as PostgreSQL
  V->>B: a bar (tap poll) or Cast (ballot)
  Note over B: the card marks the choice at once.<br/>enqueue: one waiting vote per poll, sent one at a time<br/>once nextAllowedAt (the last answer's nextRefreshMs) has passed
  B->>R: POST /api/polls/:pid/vote
  R->>C: floor:vote (SET NX), votes-ip:<ip> (INCR)
  R->>C: poll:<pid>, ban/invite sets, voted:<session>
  Note over R: refusals keep their messages: banned, not invited, full, closed, already voted.<br/>The projection serves an EDITING poll's stashed state, so an open poll under edit votes as OPEN
  R->>C: HINCRBY cnt:<pid> choice/total/seq, trend bucket, SADD dirty
  R->>C: XADD votes {pid, email, choices, votedAt, mutability, + accountId and keyed hashes when collecting}
  R-->>B: 200 { status, voteCount, choiceCounts, countsVersion, myChoiceIds, nextRefreshMs }
  B-->>V: counts from the answer, the vote's message (Undo)#59; a refusal restores the earlier choice
  loop every batch
    W->>C: XREADGROUP writers COUNT 500 BLOCK 1000 (+ XAUTOCLAIM idle entries)
    W->>PG: one transaction: votes upsert (last wins on Dynamic-Vote, first on Final-Vote), vote_history, device_events, user_polls voted upsert or delete
    W->>C: XACK#59; queue:lag sampled once a second
  end
  Note over C,PG: flush sweep every 10 s (ENV_COUNTER_FLUSH_SWEEP_INTERVAL): UPDATE polls … FROM (VALUES …) for the dirty set
```

A vote is never refused for load: the route touches the cache only, answers from the
counters it just moved, and the row work happens later in batches. A second vote on a
Final-Vote poll is refused even while the first is still queued, because the voted-set is
written at enqueue time.

**The page's vote queue.** `VoteClient.enqueue(pid, choiceIds)` (`voteClient.js`) is how a card votes. The page
knows when the server's vote floor next allows a vote (`nextAllowedAt`, from the last answer's `nextRefreshMs` or a
`429`'s `retryAfterMs`), so a vote made sooner waits in the page and is sent then; it is never refused with a "wait"
message, and the floor itself is unchanged. The queue is first in, first out and sends one vote at a time; a newer
vote for a poll that still has one waiting replaces it. While a vote is waiting or in flight the page asks before it
is left (`beforeunload`). Which gesture casts the vote is decided once by `voteGesture(poll)` in `pollCard.js`: a bar
on a single-choice Dynamic-Vote poll (`'tap'`), the ballot's Cast on every other (`'select'`). A tap changes only the
voter's own mark before the answer; the counts are always the server's. **Undo** in the vote's message sends the
choices held before, an ordinary vote or removal through the same route, so `vote_history` and the line-graph tally
record it like any other.

**Whether an account has ever voted.** `GET /api/me` carries `everVoted`, computed on each request by `hasEverVoted`
(`src/votes/votePath.ts`): one `EXISTS` over `votes` by `email`, served by the `votes_email` index (migration
`024-votes-email-index`). A removed vote keeps its row with empty `choice_ids`, so it still counts; a vote the
consumer has not yet written does not, and the page that cast it already knows. The home page uses it only to show a
first-time voter a hint on one card (`placeHint` in `tabs.js`); nothing is kept in the browser for it.

**The voting deck.** `votingDeck.js` (`window.VotingDeck`) is a client-only queue: it takes the tab's list as the
page holds it (`state.order` through `DeltaClient.toPollDetail`) and keeps the polls the viewer may still vote in.
The first of the queue is the one mounted poll card (`PollCard.mount` with `deck: true`); each of the next three is a
`button.deck-under` showing the poll's title, drawn behind the card by `voting-deck-m3.css`. Voting is the card's
own, through the queue above; the deck only applies the outcome to the tab. `leave(kind, nextPid)` sends the top card
away: a spin `ADVANCE_MS` (3 s) after a vote, a flip when a button underneath is pressed, which also names the poll
that takes the top. The three constants `ADVANCE_MS`, `SPIN_MS` and `FLIP_MS` drive the timers and, as custom
properties on the deck's element, the stylesheet's animations; a leaving card is ended by its timer, never by
`animationend`, and the stack is `inert` meanwhile. The poll that takes the top is mounted under the leaving card
when it starts to go (`.deck-incoming`), grows from its strip in the same time, and is the top card when the timer
ends. The cards' width is read from a hidden ruler laid out by the
grid's own rule (`.deck-ruler.card-grid`, followed with a `ResizeObserver`), 50 px less where the grid has one
column. A refresh drops waiting polls that no longer qualify and never the mounted card. The system share sheet holds
the advance: `sharePoll.js` reports it (`SharePoll.isSharing()`, the `sharepoll:change` event). The deck makes no
request of its own. `tabs.js` opens it from **Keep voting**, gives it one step of the browser's history beside the
maximized view's, and closes it on Back, Escape, a tab change, or when its last card has left.

**Removing a vote** goes through the same route: an empty selection on an open Dynamic-Vote poll from a voter who
holds a vote. The emptiness rule runs last in `validateVoteChoicesAndState`, after the state gates and the Final-Vote
check, so every other empty selection keeps its 400. The route moves each previous choice and `total` down by one
(`removeVote` in `counters.ts`, a sibling of `countVote` over one private mover), leaves the trending bucket as it
is, SREMs the pid from `voted:<session>` and sets `lastvote:<pid>:<email>` to `[]`. Whether a voter is new is
decided from that previous selection, which every session of the address shares, so a removal from one browser and a
re-vote from another count the voter once. The consumer writes the row as `choice_ids = {}` (the stored "participant
who has not voted", as for an unused invitation), the `vote_history` row and the line-graph deltas, and deletes the
`voted` relation when the voter's latest vote of the batch is empty. A poll under edit is served as its pre-edit
state here as for a vote.

### Device evidence

While `ENV_DEVICE_EVENTS_ENABLED` is true, `device_events` gains one row per accepted vote and one per session, for later
offline analysis. Nothing refuses, warns or changes a count on a fingerprint.

- **In the browser**: `deviceEvidence.js` (`index`, `profile`, `settings`, `admin`) computes at idle, for a
  signed-in user with the Terms accepted, when the page can vote or a sign-in is due. It injects the vendored
  `/vendor/fingerprintjs-5.3.0.min.js` only then, always with `monitoring: false`, and keeps the value in page memory. The
  value is the library's `visitorId` and a hash of what browsers report alike (screen resolution, colour depth, processor
  count, time zone, platform); the GPU and `deviceMemory` are left out. A vote never waits for it, and a failure leaves
  votes without it.
- **Votes**: `X-Device-Fingerprint` is validated strictly (a missing or malformed one becomes null hashes, without an
  error) and HMACed with `ENV_DEVICE_EVENTS_KEY` in the web process, so the stream too holds only keyed values.
  `writeBatch` inserts the rows in the votes' transaction, from the list before votes collapse to one per participant; a
  batch's dropping of deleted polls and accounts applies to them too.
- **Sign-ins**: `GET /api/me` answers `X-Device-Login-Due: 1` while the session's `device-signin:<sessionId>` key is absent;
  a response header, because `sameSnapshot` compares every body field. While collecting it is `no-store`, because a `304`
  leaves a browser's stored headers in place. The page then posts `/api/me/device-login`, which claims the key with
  `setNx`, inserts one row, and gives the key back if the insert fails.
- **Removal**: `deletePoll` and `deleteAccount` delete rows in their transactions; a ban or a vote reset keeps them.
  `retentionSweep` drops a partition once its month's end is more than 3 months old, and logs
  `[device-events] last 24h: …`, counts only, while collecting.

### Adding a choice

`POST /api/polls/:pid/choices` is a voter's write to a Private poll whose `voters_add_choices` is set. It is shed
as `vote` and takes its own floor bucket (`enforceFloor("vote", "choice")`, `floor:choice:<who>`), so a vote right
after an addition is not too soon. Unlike a vote it writes the poll row at once:

1. the grants (`Vote on Polls`, then `View Polls` → `404`) and `mayViewResults`;
2. the raw state on the row as read (`assertAddableState`: `EDITING`, `pending_update`, anything not `OPEN`) — the
   projection's OPEN-while-EDITING is not enough;
3. `assertMayAddChoice` (setting on, then `assertEligible`; the creator skips both the eligibility checks and the
   Final-Vote refusal) and `validateAddedChoice` (empty, 35 characters, control and invisible characters,
   duplicate ignoring case and spacing, `ENV_MAX_CHOICES`);
4. screening in the request (`screenWithTimeout`), never through `pending_update`;
5. `appendChoice`: `select … for update`, the state, duplicate and ceiling checks again, the choice appended with
   a minted id at the next position (and `addedBy` = the user id when the poll is not anonymous), then
   `bumpContentVersion`.

The answer is `projectPoll`'s choice list, which never carries `addedBy`: the adder's id reaches the admin rows
and details only, named there from `user.name` (`addedByName`). Other voters see the choice on their next
content refresh, as after a creator's edit. A creator's later save sends `baseChoiceIds`, and
`withChoicesAddedSince` keeps every stored choice not in it, so an addition made while the wizard was open
survives. Account deletion strips `addedBy`, and turning a poll anonymous drops it.

In the browser the request comes from the add-your-own row (`pollCard.js`), the last row of both faces' bar
lists while `mayAddChoice()` holds, the poll is below `maxChoices`, not being edited and published. Each face has
one `li.add-own-item`, built on first need; `renderPollResults` and `renderVotingOptions` remove every child but it
and insert the bars before it, so a live update never re-creates the field and its text, caret and focus survive.
The row counts as one bar in the layout, in `fitting()` and in `ballotOpensMaximized()`, and the forced turn-back
of a compact ballot waits while the voting row has focus or text. When the grid moves a card, `createGrid`'s
render puts focus and selection back in a field it moved. Enter sends `saveChoice`, whose answer is applied to
the card (`applyAddedChoices`) and handed to `Tabs.applyAddedChoices` for the poll's other cards; duplicates are
checked as the voter types with the same rule as the server's (`keyOf`).

## Refresh model and the three load bounds

Five mechanisms keep a page current, and they meet only through the cache and PostgreSQL:
**sweeps produce, refreshes read**. No refresh runs a sweep, and no sweep pushes anything to a
browser.

- **Sweeps** (one instance per tick, see *Sweeps*): flush the counters to poll rows, publish
  Trending and Newest, drain the search outbox, set `k:*`, apply schedules, send invitations.
- **The vote path and the consumer**: a vote moves `cnt:<pid>` at once; the consumer writes its
  rows in batches.
- **Refresh** in the Tab Bar's kebab menu, which presses the hidden `#refreshBtn`.
- **Implicit refreshes**: a tab click or a return to the window with a copy older than the manual
  floor, a due bookmark confirmation, the overlay call.
- **The Live Results timer**, the only refresh that repeats without a user action.

```mermaid
flowchart LR
  subgraph Browser["Browser (one per visitor)"]
    Btn["Refresh<br/>(kebab menu)"]
    Click["Tab click / return to window<br/>(copy older than 5 s)"]
    LiveT["Live Results timer<br/>(nextRefreshMs, backing off to 10 s)"]
    VoteB["Vote"]
  end

  subgraph Instance["Any web instance"]
    Pipe["load pipeline<br/>shedding → floor → budget count"]
    TabsApi["tabsApi.ts<br/>delta routes"]
    VoteR["vote route"]
  end

  subgraph Leader["One instance per tick (advisory lock)"]
    Sweeps["sweeps.ts<br/>13 timers"]
  end

  Cache[("Valkey<br/>cnt:&lt;pid&gt;, poll:&lt;pid&gt;, tabs:*, k:*, floor:*")]
  PG[("PostgreSQL")]
  CDN["Spaces + CDN<br/>trending / newest objects"]
  OS[("OpenSearch")]

  Btn & Click --> Pipe
  LiveT --> Pipe
  Pipe --> TabsApi
  VoteB --> VoteR
  VoteR -- "HINCRBY (instant)" --> Cache
  TabsApi -- "read" --> Cache & PG
  Btn -- "Trending / Newest:<br/>conditional GET /api/trending/*" --> TabsApi

  Sweeps -- "flush counters (10 s)" --> PG
  Sweeps -- "publish (60 s, max-age 10 s)" --> CDN
  Sweeps -- "outbox drain (15 s)" --> OS
  Sweeps -- "k:* (1 s)" --> Cache
```

### Load at the default settings

The fleet's budget is 1,250 dynamic requests per second per live instance, capped at 15,000
(5,000/s at 4 instances).

| Mechanism | Who pays | Rate, at most | Cost of one |
|---|---|---|---|
| Sweeps (all thirteen) | one instance per tick | fixed by their intervals | small bounded queries; grows with polls changed, never with visitors |
| Live Results timer | each open, visible, non-idle Live tab | 1 per 2 s × `k:live`, backing off to 1 per 10 s while unchanged | cache reads only (≤ 5 polls) |
| Refresh on a personal tab | one visitor | burst 5, then 1 per 5 s × `k:refresh` | unchanged list: cache reads only (the shortcut below); otherwise one indexed query (≤ 200 rows) |
| Refresh on Search | one visitor | burst 3, then 1 per 2 s × `k:search` | the 10 s search cache, or one engine query |
| Refresh on Trending / Newest | one visitor | once the copy is 10 s old, within the refresh and page-load buckets | 1–2 conditional GETs to `/api/trending/*`: a cache read, often a `304` |
| Votes (for comparison) | one visitor | 1 per 2 s, never stretched | cache only; rows written later in batches |

Refreshes are the variable cost, and Live Results is the largest. That is why the controller sizes
`k:live` from the open Live tabs (`live:active`) and their measured activity.

### The three load bounds

```mermaid
flowchart TB
  Req["dynamic request<br/>(refresh, live, search, vote)"]
  Shed{"instance overloaded?<br/>in-flight > 200 or lag > 100 ms"}
  Floor{"visitor's bucket<br/>has a token?<br/>(search, refresh refill at floor × k)"}
  Count["count in budget:&lt;second&gt;"]
  Serve["serve; stamp nextRefreshMs = floor × k"]
  R503["503 busy + retryAfterMs<br/>shed order: search → refresh → live → other → vote"]
  R429["429 too-soon + retryAfterMs"]
  Ctl["budgetController, every 1 s:<br/>over budget → k:search, then k:refresh (≤ 8), then k:live<br/>under 80 % → relax in reverse"]
  Auto["App Platform autoscaling<br/>4–12 instances at 70 % CPU (minutes)"]

  Req --> Shed
  Shed -- yes --> R503
  Shed -- no --> Floor
  Floor -- no --> R429
  Floor -- yes --> Count --> Serve
  Count -. "requests per second" .-> Ctl
  Ctl -. "k:*" .-> Serve
  Ctl -. "sustained CPU" .-> Auto
```

- **Per visitor, floors**: `floor:<kind>:<session|ip>` is a token bucket per kind (live 2 s,
  refresh 5 s with a burst of 5, search 2 s with a burst of 3, vote 2 s). Search and refresh
  buckets refill at the stretched interval `floor × k`, so a client that ignores `nextRefreshMs`
  is held to it too; a refusal that only the stretch caused counts `stats:floor:stretched`.
  Live Results and votes keep their plain floors.
- **Per instance, shedding**: `503 busy` past 200 requests in flight or 100 ms of event-loop lag.
- **Fleet, the budget controller**: raises `k:search`, then `k:refresh` (up to 8, a 40 s
  interval), then `k:live` while over budget, and relaxes them in reverse below 80 %. When it
  writes its line it appends, and clears, three counts since the previous line:
  `[controller] R=… B=… S=… V=… a=… k=s/r/l tabs=<fast>/<full> stretched=<n>`, where `fast` and
  `full` are personal-tab answers given by the shortcut and in full.

Every dynamic response carries `nextRefreshMs`; `429` and `503` carry `retryAfterMs`, and the
browser empties its bucket for that long.

### What the browser does

- **Who is signed in**: each page load and each refresh asks `GET /api/me`. A guest, or a session that has ended,
  is answered `200` with `null`, not `401`, so the browser logs no failed request for an expected answer;
  `PATCH` and `DELETE /api/me` still answer a guest `401`.
- **Refresh button**: `#refreshBtn` is not shown (the kebab menu's Refresh presses it and copies its state), and is never `disabled`; while a refresh is not allowed it has
  `aria-disabled="true"`, a click does nothing, and its title (the tooltip) reads
  `Refresh available in N s`, counted down every second. The wait is the larger of the tab's
  bucket wait and, on Trending and Newest, `refreshAvailableIn()`.
- **Tab clicks** render the copy the browser holds and send a request only when it is older than
  the manual floor.
- **Trending and Newest** are published with `max-age` = min(recompute interval, 10 s)
  (`listingMaxAgeMs`, sent as `trendingMaxAgeMs` / `newestMaxAgeMs` in `/api/config`); Refresh
  there is offered once the copy is that old. The session-storage copy keeps the recompute
  interval as its lifetime for a page load. The instances serve the objects with the same
  `max-age`, also when Spaces is configured (`trendingBaseUrl` is always `/api/trending`): the CDN
  keeps one copy whatever the request's `Origin`, so a copy cached without CORS headers would hide
  the tab. The 10 s wait on these two tabs is enforced in the browser; the server-side bound is the
  page-load bucket.
- **Live Results** asks every `nextRefreshMs`, and after each `304` doubles its wait from twice
  that interval up to 10 s (2 → 4 → 8 → 10 s at the defaults), never below `nextRefreshMs`. A
  `200`, a vote in the tab, adding or removing a poll, or the page becoming visible
  (`visibilitychange`, not window `focus`) starts again from the interval; a `429` or `503` keeps
  the refusal's wait and resets the back-off. The registration (`live:active`) lasts
  `nextRefreshMs` plus the idle allowance, so a backed-off tab stays registered.

### The personal-tab shortcut

An unchanged personal tab (Home, Your Polls, Shared With You, Your Votes, Watching) is answered from
the cache without touching PostgreSQL:

- `tabs:v:<emailKey>` is the user's list version (an opaque value, 24 h), created on a full
  answer and **deleted** (`forgetTabs`) after commit by every write to that user's `user_polls`,
  `poll_invitations` or `poll_bans` rows: votes written by the consumer, bookmarks (and their
  expiry), poll creation and edits (invitees, bans, removed votes), invitation rosters and
  adoption, and the shared-link view. Sending, reminding or accepting an invitation does not
  signal, since none of them changes what a tab lists.
- `tabs:seen:<emailKey>:<tab>` (5 min) records the last full answer: the version read before its
  queries, the membership version and order sent, and for every row loaded before narrowing its
  row `content_version` and the content version sent (0 for a "not published" placeholder).
  Your Votes, Watching and Shared With You narrow by access after loading, so a poll hidden by
  narrowing that regains access through its own content change is still checked.
- A refresh takes the shortcut when the version still equals the record, the request holds the
  recorded membership and ids, every recorded row's cached `poll:<pid>` projection has the
  recorded `content_version`, and every held card has the version sent. It then answers with the
  live counts only (`304` or the moved counters) and runs no adoption or acceptance. Anything
  else, or any cache error, builds the full answer.
- A deleted poll (`deletePoll`, or with its creator's account) deletes its `poll:<pid>`, so a
  tab that lists it fails the projection check and is rebuilt.
- Projections are read with one `getMany` and written with one `setMany`, only those missing or
  older than their row, for personal tabs and searches alike.
- The 5-minute record bounds the staleness should a write site ever forget to signal;
  `tests/tabs-refresh-signals.test.ts` checks each signal.

### How fresh a refresh can be

- Counts are always live on every tab: they are read from `cnt:<pid>`.
- Trending and Newest are at most a recompute (60 s) plus 10 s of `max-age` old.
- Search returns identical results for 10 s, and a new or edited public poll is searchable after
  the outbox drain (up to 15 s).
- Poll rows' `vote_count` (the admin page, rankings) trail the live counts by up to the
  flush interval (10 s).
- Scheduled starts and ends show after the next schedule sweep (up to 60 s).

## TRENDING, Newest and the personal tabs

```mermaid
flowchart LR
  Sweep["trending sweep (one instance, every minute)"]
  Sweep -- "sum trend:<bucket> × 12, top 200 by recent votes then vote_count" --> Rank
  Rank -- "membershipVersion = sha256(sorted ids)" --> Counts["trending-counts.json<br/>published every run"]
  Rank -- "cardsVersion = sha256(pid:contentVersion lines); cards only when it changed" --> Cards["trending.json"]
  Counts & Cards --> Store["Valkey, served at /api/trending/*; also put in Spaces<br/>max-age min(interval, 10 s), ETag"]
  Browser -- "conditional GET; cards only when cardsVersion or membershipVersion differs" --> Store
  Browser -- "GET /api/me/polls?pids= (logged in)" --> Overlay["overlay: voted, choiceIds, bookmarked"]
```

Newest is the same publication a second time with a different ranking key: `launched_at`, a
column `updatePoll` stamps whenever a poll enters OPEN (except on the return from an edit of an
open poll) and clears whenever it enters CLOSED, so a re-opened poll is newly launched and a
poll under edit keeps its place. The newest sweep (lock 10, its own interval, once at start) runs
one query — `launched_at desc, vote_count desc, id desc`, limit `ENV_MAX_NEWEST_POLLS` — as a
walk of the partial index `polls_home_launched` (`where home_listable and launched_at is not
null`), reads the live counters, and publishes `newest-counts.json` / `newest.json` through the
same publisher with its own object names. The instances serve them at
`/api/trending/newest-counts.json` and `/api/trending/newest.json` (`/api/trending/` is the one
base for every published listing), answering `503 newest-not-ready` before the first tick.
`newest.js` is `trending.js`'s twin: session-storage copy (`newest:copy`), a browser bucket of
its own on the refresh floor, the cards object only when `cardsVersion` or the membership changes, one overlay call for
a member. No backfill: polls open before the column existed enter Newest when they next open.

The personal tabs are one indexed query each over `user_polls` (`email, updated_at desc`),
joined to `polls`, with the visitor's overlay inline; the membership version is the newest
`updated_at`. Each tab is one relation set: Your Polls `created`; Shared With You `invited` and
`linked` (private polls the user did not create, an Invitation Only poll only while the user is on
its invite list); Your Votes `voted`; Watching `bookmarked`, narrowed by `mayWatch` so a poll the
user can no longer reach is neither sent nor deleted. A poll that has not launched is sent to
anyone but its creator as a redacted placeholder (the sharer's name only), built before any
projection or count is read. The Live Results tab reads `poll:<pid>` and `cnt:<pid>` only.

### Home

Home (`POST /api/tabs/home/refresh`, `src/polls/homeTab.ts`) is a personal tab whose membership is
built on demand, never by a sweep. One candidate query over `user_polls ⨝ polls` (the caller's
relations with their dates, at most `ENV_MAX_HOME_PAGE_POLLS` polls, newest relation first) keeps
only polls in a Home window — by the stashed state while EDITING: WAITING TO OPEN always, OPEN with
`launched_at` within two months, CLOSED with `closed_at` within seven days. Five rules then place
each poll at its first match: shared with you (`invited`/`linked`, kept as Shared With You keeps
them, 10), created (10), voted (reachable, 10), bookmarked (`mayWatch`, no cap), and ten from the
cached TRENDING listing's order with no database read. The result — order, the rule of each poll and
its reasons (`relations`, adding `trending`) — is cached as `home:<emailKey>` with the `tabs:v`
version it was built under, for `ENV_HOME_TAB_REFRESH_INTERVAL` (2 h; the TRENDING interval until
TRENDING is ready). A refresh reuses it while the version is unchanged, or whatever the version when
the browser sends `keepOrder` (after a vote, added choice or watch on a Home card, until Home is next
opened); otherwise it rebuilds (`stats:home:rebuilt` / `stats:home:reused`). Publication and access
(reachable, Shared With You's rule, `mayWatch`) are re-checked on every refresh, and the answer then
goes through the same shortcut, projections and delta as the other personal tabs. Home never accepts
an invitation.

A poll link, `/?PID=<uuid>`, is decided on the server while the home page is served
(`decideSharedLink`, then `resolveSharedLink` records the view as a `linked` relation, at most
once a minute). A guest is redirected to `/login?PID=` before any lookup; the id then rides the
login URLs, the request body and the emailed link, never a cookie or browser storage, and a
successful verify lands on `/?PID=` again. A logged-in visitor is redirected to `/` with one of a
fixed set of landings (`open`, `tab`, `notice`), which the page applies; a poll no list holds is
fetched from `GET /api/me/polls/:pid` and mounted as a retained maximized card.

The home page keeps the tab it shows in its address: `select` in `tabs.js` writes `/?tab=<name>` with
`history.replaceState` (no new history entry, `history.state` and the other parameters kept, `q` dropped unless
the tab is Search), and `init` reads the name back for all nine tabs, so a return from a legal page, the
browser's Back button, a reload, a bookmark or a shared link shows the tab the visitor left. A guest's personal
tab becomes Trending (`tabFromAddress`), never a redirect to `/login`; a name that is not a tab gives the
default (Home logged in, Trending not). Only the tab is restored, never a maximized card: `open` is honoured
only when the link carries it. Search terms in the address (`?q=`) run the search when no tab, or the Search
tab, is named, and leave the address with the Search tab.

The card's bottom-row **Live Results** link is one control in two forms. Where the tab supplies no
remove handler it shows three animated bars, reads "Add to Live Results" and adds the poll; on the
Live Results tab, whose grid supplies one, it shows a plain X, reads "Remove from Live Results"
and sends `DELETE /api/live/:pid`. The form is chosen by the handler's presence, because every
grid is given the add handler centrally. In remove form the link is shown for every poll on the
tab — a closed or being-edited poll keeps it, so a poll that closes while it is watched can still
be taken off — while in add form those states hide it, since neither may be added. Enter and Space
activate it as a click does, and after a removal the focus moves to the link of the card that
takes the vacated position, of the previous card when the last one went, or to the tab's
empty-state line; the grid moves a card only when its position actually changed, so a refresh
never steals the focus.

### The maximized card

Any card can be shown on its own, in the tab it belongs to: a click on its title, its subtitle,
its notes' **Show more ⌄** or the maximize button at the right of its title row, on either face. The tab's grid (`createGrid` in `tabs.js`) moves **the same
card instance** out of its `.card-grid` into a `.maximized-card-grid` cloned from the page's
`<template id="maximizedCardGrid">`, beside the hidden grid, with the Voting Instructions, the Who voted
panel, the vote-history line graph (below) and the poll's notes, in that order, in the column beside it; outside the
phone layout each is a bordered panel of its own (an empty graph shows none). A panel with 25% or less of the card's height
beside it (starting in the card's bottom quarter, or below the card) moves, with every panel after it, to `.maximized-space-below`, under the card across both columns
(`arrangePanels` in `tabs.js`, run on maximizing and, through a `ResizeObserver` on the view, the card and the
panels, whenever their sizes change; each pass measures every panel back in the right column). While the card is maximized, its maximize buttons show a minimize
icon and close the view. Nothing is copied or fetched: the card stays in the grid's mounted
map, so refreshes, votes and bookmarks keep reaching it, and its face and unsubmitted selection go
with it. The card's `setMaximized(true)` adds `maximized-card-viewport` / `maximized-card-flip`
beside its own classes and swaps its bar layout: instead of fitting bars to the space it has
(`measuredBarLayout`), it sizes them by row count alone — 50 px
at `ENV_MIN_CHOICES` falling linearly to 25 px at `ENV_MAX_CHOICES`, 2 px apart — and five CSS
overrides put the bars back in flow so the card grows and the page scrolls.

Nothing scrolls inside a card. Above 640 px a card in a grid holds `capacity(wrap)` bars: the number of
25 px bars, 1 px apart, its bar area's height allows (`computeMaxBarsAtFloor`), or every bar when the area
has no height because its grid is hidden. A poll with more choices than that shows
`fittingChoices(sorted, ownIds, capacity − 1)` — the viewer's own choices first, then the leaders, in
share order, never more than the places — and a last row, `button.more-row` ("More choices · 18%", the
share on single-choice polls only), sized as one more bar. The row opens the view with
`onMaximize(pid, { choices: "voted" })`; a click on a bar opens nothing. `resultsView()` chooses the
bars: `fittingChoices` for a wide card, `essentialChoices` for a phone card and for the phone's
maximized view (`MAXIMIZED_LIMITS`, "Show all N choices", "Show fewer choices"); the maximized view outside the
phone layout lists every choice on its front, as its voting side does, with no last row (`rankedView`;
the table is under "The compact card" below). The last row counts as a bar when the bars are sized, and
above 640 px its item takes the bars' height and its text their label size; its look there is one
`@media not all and (max-width: 640px)` block in `pollCard-m3.css`.

Each side is judged by its own bar area, since the notes take room on the front only.
`ballotOpensMaximized()` is true above 640 px when the poll has more choices than the voting side's
capacity (in the phone layout, when the card hides choices): Vote then calls
`onMaximize(pid, { face: "vote" })`, and no ballot is built behind the card. A card found on its voting
side with a ballot that no longer fits (a choice added, the window resized) returns to its results side
with the selection kept for the maximized view. `restore()` draws every mounted card again, since the
cards refreshed while the grid was hidden were drawn without a height; each tab's `activate()` draws its
grid after its panel is shown, and the window's `resize` handler covers the rest.

"Show more" calls `onMaximize(pid, { open: "notes" })` at every width. `revealNotes` in `tabs.js` then
scrolls the page until the card's action row, with Vote, is 16 px under the fixed header, when the notes
would otherwise start below the middle of the window: it measures `.extras-tabs` in the phone layout and
`.maximized-notes` above it, when the view opens and again when the notes' text arrives. Where the notes
sit beside the card nothing moves.

```mermaid
stateDiagram-v2
  [*] --> Grid
  Grid --> Maximized: title, subtitle, Show more (at the notes), More choices or maximize button
  Grid --> Maximized: Vote, when the ballot does not fit (on its voting side)
  Maximized --> Grid: minimize button, Escape, the active tab, the browser's Back (scroll and focus restored)
  Maximized --> Grid: another tab, a search, a login change (quiet: neither restored)
  Maximized --> Grid: the poll leaves the tab's list (any tab but Trending and Newest)
  Maximized --> Retained: a Trending or Newest recompute drops the poll, or a link landed on a poll the list lacks
  Retained --> Kept: minimize button, Escape, the active tab, the browser's Back
  Retained --> Grid: another tab, a login change (the card is removed)
  Kept --> Grid: the tab's next answer from the server (the card goes unless the list holds it)
  Kept --> Maximized: its maximize button
```

One page holds at most one maximized card (`maximized` in `tabs.js`), and every way out runs one
`restore`. Trending and Newest pass `retainMaximized`: they receive only a new list, so the
browser cannot tell a recompute from a deletion, and a dropped poll stays shown until it is
closed; its own votes and bookmarks are applied to it by `patchRetained`. Every other tab closes
the view at once when its poll leaves. A card a link opened (`linkedPid`: a landing, whether or not the
tab's list holds the poll), or a retained card, closed in place is not removed or put back in the list's
order: it goes first in the grid with focus on its maximize button, as the grid's `keptPid`, which
`render` neither unmounts nor moves, until the tab's next answer from the server (`releaseKept()` in `trending.js`, `newest.js`,
`searchTab.js` and the personal tabs' answer handler); a Watch, a Remove or a return to the tab keeps it.
While a card is maximized the address names it beside the tab, `/?tab=<tab>&PID=<pid>` (`addressWithPoll`),
keeping every other parameter, `q` among them; every close and every tab change removes `PID`
(`addressWithoutPoll`, `showTabInAddress`). A view opened from a card adds one step to the browser
history at that address, so the browser's Back closes it (see
[The phone layout](#the-phone-layout), which describes the step; it is added at every width). In the
phone layout the view has one column, shorter bars and a tab bar for its extras, also described
there.

### Poll links

A poll link is `/?PID=<pid>`, from **Share** (`sharePoll.js`: `navigator.share`, else the clipboard)
or **Copy poll link** on the admin card, or the address of a maximized poll, which adds `tab` and
perhaps `q`. `GET /` in `pages.ts` decides where it lands; the browser only shows that landing.

```mermaid
sequenceDiagram
  participant B as Browser
  participant P as pages.ts GET /
  participant S as sharedLink.ts
  participant DB as PostgreSQL
  B->>P: /?PID=<pid>&tab=<tab>[&q=<terms>]
  alt guest
    P-->>B: 302 /poll/<pid> (public, published) or /login?PID=<pid>&tab=<tab>
  else logged in
    P->>S: resolveSharedLink(caller, pid, { tab: parseTab(tab), hasTerms })
    S->>DB: the poll, access (mayWatch), the caller's voted / bookmarked rows
    S->>S: chooseTab(facts, request)
    S-->>P: { open, tab, q } or a notice
    P-->>B: 302 /?open=<pid>&tab=<chosen>[&q=<terms>]
    B->>B: tabs.js shows the tab, maximizes the poll (mounting it when the list lacks it)
    B->>B: replaceState /?tab=<chosen>[&q=<terms>]&PID=<pid>
  end
```

`chooseTab` keeps the asked tab when it fits: Your Polls for the creator, Shared With You for a private
poll the visitor did not create, Your Votes for a voter, Watching for a watcher, Home, Trending and Newest
for a published public poll, Search when there are terms, Live never. Otherwise it takes the first that
fits of Your Polls, Shared With You, Your Votes, Watching and Home. Refused and unpublished polls keep
their notices. Opening a link writes nothing but the existing `linked` view of a link-only private poll.
Through login `tab` rides beside `PID` (`sharedLinkQuery` on the server, `CardShell.sharedLinkQuery`
and `withSharedLink` in the browser): the login and create-account pages, the request bodies, the
emailed verify link, its redirects and the provider `callbackURL`; invitation links carry none.

### Poll notes

A poll's notes are `polls.notes` (migration `018-poll-notes`, `text not null default ''`), up to 6000 UTF-16 units
of plain text in a stored format: `**bold**`, `*italic*`, `++underline++`, `\` escaping the next character, and a
newline for a line break; an unbalanced mark is shown as typed. `src/polls/notes.ts` is the one reader of the
format: it escapes everything and writes only `<strong>`, `<em>`, `<u>` and `<br>` (`renderNotesHtml`), a 300-character
preview cut at a space with its marks closed and "…" when there is more (`renderNotesPreview`), and the plain text
that screening and OpenSearch read (`notesPlainText`). Notes are a content field: a change bumps `content_version`,
and on an ever-voted poll waits in `pending_update` with the title, subtitle and choices.

| Reader | Carries |
|---|---|
| The card projection (`projectPoll`), every listing and delta, admin list rows | `notesPreviewHtml`, `hasMoreNotes` |
| `GET /api/polls/:pid/card`, `GET /api/me/polls/:pid`, the admin detail and edit session | `notesHtml` too (the admin detail also `notes`) |
| `/poll/:pid` | the rendered notes in `#poll-summary`, after the subtitle |

The card shows the preview in `.poll-notes`, clamped to two lines, with **Show more ⌄** when `hasMoreNotes` is true
or a `ResizeObserver` finds the text clamped. The maximized view's right column holds `.maximized-notes`, then
`.maximized-voters` (below), then `.maximized-graph`: `tabs.js` fetches the one-card route when the poll has notes, again when a refresh brings a new
`contentVersion`, and empties it in `restore`. In the wizard, `notesEditor.js` edits the notes in a `contenteditable`
box loaded from `notesHtml`; formatting goes through one `execCommand` wrapper, pasted and dropped text is inserted
as plain text, and `serialize` writes the stored format from the DOM's runs (bold > underline > italic), so the
browser never parses the stored format. Only `notesPreviewHtml` and `notesHtml` reach `innerHTML`.

### Who voted

On a private poll with `vote_anonymity = "No"`, the maximized view's `.maximized-voters` section lists who voted
for what. `GET /api/me/polls/:pid/voters` (in `tabsApi.ts`) is the only answer that carries voters' names:

- `requireSession`, then `shedding.withKind("live")`, `floors.enforceFloor("live", "voters")` and
  `countBudget("live")`. The floor has its own bucket, so the panel never spends Live Results' token; it is
  `ENV_MIN_LIVE_REFRESH_INTERVAL`.
- `404 { error: "Not found" }` unless the row is a `Private Poll` with `vote_anonymity = "No"` and the caller passes
  `mayViewResults`, or is an administrator and the poll is published. Every answer is `private, no-store`.
- `readVoterReport` (`src/polls/voters.ts`) reads `votes` (`user_name`, `choice_ids`, `voted_at`, never `email`),
  skips invitations with no choice, and drops choice ids no longer on the poll: `{ voters: [{ name, choiceIds,
  votedAt }] }`, names only.
- The bars come from the live counters (`cnt:<pid>`), the names from `votes`, which the batched consumer writes a
  moment later. When the counters' `voteCount` differs from the rows read, the answer adds `settleMs`
  (`voteQueueLagNoticeMs`) and the browser asks once more after it.

The card projection carries no anonymity field: a new projection field would not reach polls whose cached
`poll:<pid>` and browser copy keep their `contentVersion`. So `whoVoted.js` asks only for maximized `Private Poll`
OPEN or CLOSED polls, and a `404` stops it asking until the poll's `contentVersion` changes. `tabs.js` calls
`WhoVoted.show` from `maximize`, and from `render`, `reapply` (the viewer's own vote) and `patchRetained` (a retained
poll) when the maximized poll's `countsVersion` or `contentVersion` differs from the last `show`; `restore` calls
`hide`. A reply to an older request, or after `hide`, is dropped; at most one retry (after `settleMs`, or a `429`'s
`retryAfterMs`) is pending, and a `429` answering a retry schedules it once more. The two sorts redraw from the held
answer without a request: Sort by Voter by `Intl.Collator` (base sensitivity, numeric), Sort by Choice in bar order
(`pct` descending, ties by `position`). Each group is a `<tbody>` whose first row starts with
`<th scope="rowgroup">`; names go in as text.

```mermaid
sequenceDiagram
  participant V as Another voter
  participant P as PollsApi / votePath
  participant C as cnt:<pid>
  participant Q as Consumer
  participant DB as votes
  participant B as tabs.js + whoVoted.js
  participant T as TabsApi
  V->>P: POST vote
  P->>C: HINCRBY
  P->>Q: enqueue
  B->>T: refresh (live or tab)
  T-->>B: new countsVersion, bars move
  B->>T: GET /api/me/polls/:pid/voters
  T->>DB: read rows
  T->>C: read voteCount
  alt consumer not done
    T-->>B: voters + settleMs
    Q->>DB: write the vote
    B->>T: GET voters after settleMs
    T-->>B: voters (new voter shown)
  else written
    T-->>B: voters (new voter shown)
  end
```

### The vote-history line graph

The maximized view's right column shows how each choice's share moved over time. `tabs.js` calls
`window.PollLineGraph?.mount(graph, { pid, title, subtitle, card })`, `graph` being the column's `.maximized-graph`, after `setMaximized(true)`,
and `restore()`, the one way out, calls `unmount()`, which also stops the refresh timer.

The graph is drawn only while the poll's setting is on. The setting is `polls.line_graph_enabled`
(migration `013-line-graph-enabled`; `027-line-graph-on` switched every poll on and made `true` the column's default, and a new or duplicated poll starts on). It
reaches the browser in the card's projection (`projectPoll`, `lineGraphEnabled`), `deltaClient.js`
copies it into the card's detail, and `tabs.js`' `maximize()` mounts the graph only when it is true.
`syncLineGraph`, run on every Refresh of the tab, mounts a graph whose setting was switched on while the
card was maximized; a switch off leaves the drawn graph in place until the view closes, and the
graph's own refresh then answers `404` and shows the results-unavailable note. A change to the
setting bumps `content_version` like any other content field, so open cards pick it up on their next
refresh.

Only an Administrator (`isAdminEmail`) may write it: `publish`, `save` and `colors` accept
`lineGraphEnabled`, and any other caller who sends it is refused with `403` before anything is
written. `colors` takes the field alone (no `colors` list) and leaves the choices as they are, so a
setting change on a poll with votes never sends the poll to review. The admin list and admin search
rows carry the field.

`GET /api/polls/:pid/line-graph` answers `404` while the setting is off. That check reads the column
by primary key before the cache is consulted, so a cached series is never served for a poll whose
graph has been switched off.

`GET /api/polls/:pid/line-graph` sits behind `...dynamic("refresh")` (shedding,
the refresh floor and the budget) with no `requireSession`. Access is `mayViewResults` in
`polls/access.ts`: a published public poll for anyone, guests included, or a private poll the
caller can reach; a ban does not hide it. Every refusal, including a malformed id, is
`404 { error: "Not found" }`, and access is checked before the cache. It takes no query: one answer
carries every available scale, so switching scales in the browser sends no request and cannot meet
the refresh floor.

The graph never reads a poll's history at request time: a populated poll with 15 million
`vote_history` rows would exhaust the server's memory. Instead the replay happens as votes are
written. Every `vote_history` insert (`writeBatch`, `recordVote`, `insertVoteHistory`) calls
`recordLineGraphTally` (`polls/lineGraphTally.ts`) in the same transaction. It replaces the
address's previous selection in `line_graph_selection` and adds the change to `line_graph_tally`
(per poll, hour and choice, with the voter count under the reserved id `""`), in the first hour
boundary at or after the vote. A vote older than the address's latest one changes nothing. Migration
`012-line-graph-tally` backfilled both tables from the history, and the populate script rebuilds a
poll's tally after deleting its test votes (`rebuildLineGraphTally`). The tally is not subject to
retention, so a graph keeps its history after the partitions it came from are dropped.

`serveLineGraph` (`polls/lineGraph.ts`) reads the poll's first `vote_history` row (an index probe)
to learn its span, and so which scales are offered: 1 Day always, 1 Week from one day of history,
1 Month from seven days, 1 Year from 31 days; the default is the largest. It then reads
`line-graph:<pid>`, and only on a miss sums the tally into each available scale's buckets, one grouped
query per scale, at most buckets × choices rows each. Points are taken at UTC bucket boundaries (hourly for 1 Day
and 1 Week, daily for 1 Month and 1 Year), from the first boundary after the window start or the
first vote, whichever is later, plus a final point at "now", so the newest point and `totalVoted`
equal the bar graph. A point counts every vote at or before its boundary, each address's latest
selection winning, and uses `computeResults`'s formula (voters on a single-choice poll, selections
on a multiple-choice one, rounded). A choice is drawn when its current share is above
`ENV_LINE_GRAPH_MIN_VOTE_PERCENTAGE` (`0` draws all), and then across the whole window. The answer
is cached for `ENV_LINE_GRAPH_REFRESH_INTERVAL` (clamped up to the live floor), so every viewer of a
poll shares one computation per interval. A deleted account's anonymized votes count once per poll,
because deletion gives each poll one placeholder address, in `line_graph_selection` too.

`lineGraph.js` draws hand-rolled SVG: title, subtitle, a readout row (the selected time, "Latest" at
rest, and the vote total), a legend of toggle buttons with each line's share, the plot, and an M3
segmented button of the available scales. The response lists the series in choice order; the browser
orders them by current share (ties in choice order) and, on a graph of more than 10 lines, draws the leading ones (those whose
current shares together reach 80% of all the lines' shares, with ties of the last one, 10 at most) until the viewer presses
"Show all N choices" ("Show top M choices" goes back), so the legend, the lines, the markers, the Y axis and the
announcement all follow the drawn lines. On every draw (open,
scale switch, refresh, resize) `renderSvg()` derives the Y-axis top from the drawn series of the
scale shown: the smallest of 25, 50, 75 and 100 at or above the highest point (25 with no line),
with gridlines every 5, 10, 15 or 25%. A line's colour is the
choice's manual hex from the response, else the colour the card itself assigned (`card.resultColors()`),
so lines and bars never disagree in hue; `PollCard.lineColorOn` shades a colour under 3:1 against the
panel's computed background to the nearest same-hue shade that reaches it. The panel is always the card colour
(`--paper-raised`, on the side panel and on the phone layout's graph), so a line is exactly its bar's drawn fill; a
`data-theme` change on `<html>` (a `MutationObserver`) redraws. A pointer over the plot places a crosshair and ringed markers
at the nearest bucket, and the readout row and the legend show the time (with the hour on hourly
scales, in the viewer's time zone and always in the US English form, "Apr 16, 2026") and every drawn line's share at it: only
text changes and an entry's width does not depend on its value, so the plot never moves. The legend is
a table filled column by column, each column as wide as its widest entry: `layoutLegend()` measures the
entries once and takes the fewest rows whose columns fit, again on a resize. A press on
the plot (a touch or a click) pins the time; a press or a focus move to the legend or the show-all
button keeps it, and one anywhere else outside the plot clears it. A legend button highlights one
line at a time: it is drawn last and wider, and the rest are dimmed in CSS. Neither the highlight
nor the show-all state is stored. The plot is one Tab stop: focus shows the newest point, the arrow keys, Home and End move
it, and a polite live region reads each point. A refresh or resize keeps the crosshair at the same
bucket time. A scale click redraws from the held response; a timer refetches it every
`lineGraphRefreshIntervalMs` from `/api/config` and keeps the chosen scale. Fewer than two points shows "Not enough voting data to graph yet"; a `404` shows
"Results are not available yet" and stops the timer; a failed first load shows "Graph unavailable
right now", and a failed refresh keeps the last graph and tries again on the next tick. Its chrome
is Material 3 tokens in `line-graph-m3.css`.

### Result bar percentages

A bar's percentage is its choice's count divided by a denominator, rounded. On a single-choice poll the
denominator is the number of voters (`voteCount`, which grows only on a voter's first vote). On a
multiple-choice poll it is the sum of the choice counts, that is, the number of selections, so the
percentages add up to 100 apart from rounding. The rule is in three places that must agree:
`DeltaClient.percentDenominator` (used by `toPollDetail` and by `patchRetained` in `tabs.js`) for the
cards, and `computeResults`, whose formula the line graph's points follow (`polls/lineGraph.ts`).

### Result bar colours

Every card, maximized or not, colours its result bars from a palette built from a short base list
(`RESULTS_PALETTE_ENTRIES`, 14 colours). `expandPalette` repeats that list until the palette holds one
entry per choice a poll may have (`choiceBounds.maxChoices`, that is `ENV_MAX_CHOICES`, 50 by default),
adding one entry when the last would equal the first, so no two neighbouring entries, the wrap included,
are the same colour and raising the limit grows the palette. Each card starts at its own entry,
`paletteOffsetFor(pid, palette.length)`: FNV-1a of the poll id, modulo the palette's length, computed
once in `initPollCard`. The bars then take consecutive entries from there in display order, wrapping
from the last entry to the first, so a poll shows the same colours on every tab, in both views and for
every user. A label holding a positive word (yes, agree, approve, support, …) takes `#006120` and one holding a
negative word (no, disagree, disapprove, oppose, …) takes `#F91010` instead, and neither uses up a palette colour; a
neutral answer (neither, neutral, no opinion, don't know, …) is tested first and keeps its palette colour. The full
lists are in `semanticColorFor` (`pollCard.js`), matched as whole words; a colour picked by hand wins over all three.
The stored colour never changes; every bar is drawn from it the same way, per scheme, against the card colour
(`#FFFFFF` in Light, `RESULTS_DARK_SURFACE` `#1C211D` in Dark):
- **The fill:** `lineColorOn(stored, card)`, the stored colour or the nearest shade of its hue at 3:1 against the
  card, the same shade the results graph draws its line in.
- **The rest of the bar (the track):** the fill mixed into the card at the largest tint up to 90% (Light) or 80%
  (Dark), in 5% steps, that still stands 1.5:1 from the card (`trackOn`).
- **The label and percentage:** drawn with no shadow, in the track's own hue at 7:1: `darkShadeOf` in Light,
  `lightShadeFor` in Dark.
- **Over the fill:** a copy of the text, clipped to the fill's width and animated with it
  (`setFillWidth`), in white or black (`inkOnFillFor`): the colour listed for the stored colour in
  `TEXT_ON_FILL_OVERRIDES` (Light) or `TEXT_ON_FILL_OVERRIDES_DARK` (Dark, keyed by the Dark twin) when it reaches
  4.5:1 on the drawn fill, else whichever of the two contrasts more. The same for Yes/No as for any other colour; one
  list per scheme, since No `#EC0606` is the same hex in both and takes white in Light, black in Dark (TWEAK135).

Each colour's light and dark set is computed once, on first use (the palette and Yes/No at load), into `BAR_COLORS`
and `BAR_COLORS_DARK`. No colour on a row is inline: `applyBarColors` writes eight custom properties
(`--bar-fill`, `--bar-track`, `--bar-ink`, `--bar-ink-on-fill` and their `-dark` twins), and `pollCard-m3.css`
picks the set for the scheme, so a scheme change needs no re-render. The in-place update path re-applies them on
every refresh, because a reorder puts a different choice in each row.

### Colour schemes and contrast

Both schemes' colours are set in `m3-tokens.css`: the M3 roles in `:root` (Light) and
`:root[data-theme="dark"]`, and the aliases the site's rules read (`--ink`, `--paper`, `--paper-raised`,
`--line`, `--track`, `--muted`, `--choice-unselected`, `--choice-edge`) in `:root:not([data-theme="dark"])` and
`:root[data-theme="dark"]`. Those two blocks outrank the older `:root` palettes of `tabs.css`, `pollCard.css` and
`site.css`, which load later but are less specific and now supply only the colours the aliases do not set
(`--amber`, `--shadow`). `devScripts/COLOR-CONTRAST.md` lists the colours that never change (the greens and
the Yes colour) and every pair that must stand apart, with its minimum; `tests/color-contrast.test.ts` reads those
tables, resolves each colour per scheme from the token sheets, and fails on a pair that falls short, naming it.

A choice can also carry a colour chosen by hand: an optional `color` (a palette hex code) on its
element of the `polls.choices` jsonb array, absent for Automatic, so there is no column and no
migration. When `assignResultColors` sees a valid `#RRGGBB` on a choice, that colour is the fill,
in preference to the Yes/No colours and the palette. Every choice that does not read as yes or no
still advances the palette index, coloured or not, so setting a colour on one choice never moves
an Automatic bar; a yes or no choice never advances it. A stored value that is not a six-digit hex
is drawn as Automatic. `barColorsOf(hex)` reads the two maps above and, for a colour outside the 50
automatic ones, derives its tint and text colours with the same functions and caches them, so any
hex can be drawn. The colour reaches the card through the cached projection and the delta path
like any other choice property, and `deltaClient.js` copies it into the card's choices.

### Material 3 layers

The look is Material 3, added as layers over the production stylesheets rather than as a rewrite.

```mermaid
flowchart TB
  tokens["m3-tokens.css (first on every page)<br/>colour roles light and dark, type scale,<br/>shape, state, elevation, motion, ripple rules"]
  prod["production sheets, unchanged look in light<br/>styles.css · tabs.css · pollCard.css · admin.css · site.css"]
  layers["area layers (last)<br/>tooltip · header-tab-bar · header-fixed · back-to-top · back-arrow · tabs-modal · live-idle-prompt ·<br/>empty-tab-line · discard-dialog · pollCard · card-shell · profile-editor ·<br/>admin-card"]
  ripple["m3-ripple.js (first script)<br/>window.M3Ripple.add(selector)"]
  tooltip["tooltip-m3.js<br/>title → data-tooltip"]
  scripts["app.js · tabs.js · liveResults.js · discardDialog.js · pollCard.js · adminCard.js"]
  tokens --> prod --> layers
  scripts -- "register their controls" --> ripple
  scripts -- "keep writing title" --> tooltip
```

- **Tokens.** `m3-tokens.css` holds every `--md-sys-*` value. In light the production tokens
  (`--ink`, `--paper` …) keep their values; in dark they are restated as Material 3
  roles, so every production rule follows the scheme.
- **Scheme.** Light is the default for everyone; the device's `prefers-color-scheme` is never read.
  Dark applies only under `:root[data-theme="dark"]`, which follows the user's Site Settings choice,
  stored in the nullable `user.color_scheme` column (`'light'` or `'dark'`, migration
  `016-color-scheme`; null reads as Light). `GET /api/me` returns it as `colorScheme`, and
  `PATCH /api/me { colorScheme }` saves it (with or without `userName`; a scheme-only save touches
  no poll) and calls `forgetUserSessions`.
- **Applying it.** `colorScheme.js` is a synchronous script in every page's head, before the
  stylesheets: it applies the `localStorage.colorScheme` copy, so a page paints in the scheme with no
  flash. Once the session answers, its `Session.subscribe` callback sets `data-theme` and the copy
  from the account; no session (`401`, sign-out) means Light and the copy removed. Other tabs follow
  through the session broadcast (`auth-state`). The Site Settings card (`settingsCard.js`) applies a
  choice in the `change` event's task and serializes the saves (one in flight, the latest queued);
  while one is pending, `ColorScheme.setSaving` keeps incoming snapshots from overriding it, and a
  failure reverts to the scheme the account last reported.
- **Ripple.** `m3-ripple.js` installs one delegated `pointerdown` listener. Each script registers
  the controls it owns with `window.M3Ripple?.add(selector)`. A vote row's ripple is hosted over
  the row, because the click that follows rebuilds it. No ripple plays under reduced motion or on
  a disabled control.
- **Tooltips.** `tooltip-m3.js` moves every `title`, present or added later, to `data-tooltip`, so
  the browser's own tooltip never shows. One `position:fixed` tooltip on `<body>` shows the text
  on hover (500 ms), on keyboard focus, and on a 500 ms touch press, which does not click. Result
  and vote rows show theirs only while the label is cut off, except a row carrying `data-vote-tip`:
  the card writes "Click to vote", "Click to remove your vote" or "Click to select" as the `title` of
  a row that takes the viewer's vote (`barTooltip` in `pollCard.js`), and that tooltip always shows,
  centred on the pointer along the row, and not on a touch press.
- **Dialogs.** `Tabs.modal` is named by its message and keeps Tab on OK. `discardDialog.js`
  (`window.DiscardDialog.ask`, loaded on the home and admin pages) builds one alert dialog from a
  headline, a text and its actions, and resolves the action chosen. The admin page's Not Saved
  dialog (`confirmDiscard()` in `adminCard.js`) and a poll card's changed ballot
  (`confirmLeave()` in `pollCard.js`, awaited by every way off the voting side and off the
  maximized view in `tabs.js`) both use it.
- **Fixed chrome.** `fixedChrome.js` measures `#site-header` and, on the home page,
  `.tab-bar-wrap`, and writes their height to two custom properties (`--fixed-chrome-height-header`,
  `--fixed-chrome-height`) that `header-fixed-m3.css` uses to pin both to the top of the viewport
  and to reserve matching space in `.container`'s padding; `window.FixedChrome.height()` lets
  `tabs.js` keep a maximized card from landing underneath it. `backToTopFab.js` injects one button, at the bottom of the viewport on the container's left edge, shown
  past 600px of scroll and hidden again below 400px, that returns the page to the top (instantly
  under reduced motion).
- **One back rule.** `backArrow.js` decides once at load whether the visitor came from a CrowdPoll page in
  this browser tab, only when `document.referrer` has the page's own origin and `history.length > 1`, and
  exposes it as `window.SiteBack`: `canReturn()` and `leave(fallback)` (`history.back()` when it can return,
  else `location.assign(fallback)` when one is given, else nothing). Three controls use it. On `/privacy` and
  `/terms` (`<body data-back-arrow>`) it draws the Back arrow only when it can return, so a page opened in a
  new tab or from another site gets none; it numbers each history entry it lands on as
  `history.state.legalDepth` (0 at load, one more per in-page anchor step, kept on a reload or when going back
  to an entry), and a press calls `history.go(-(legalDepth + 1))`, back past the anchor steps to the page the
  reader came from. The Delete Account dialog (`profileCard.js`) decides when it opens: asked for by the
  address the page loaded with and able to return, Cancel and Escape remove the dialog and go back; otherwise,
  and always when the Profile page's own footer link opened it (`hashchange`), they close it in place with
  focus on the name field. The admin page's arrow stays `<a href="/">`; `adminList.js`'s navigation guard
  runs the discard check as for any link and then `SiteBack.leave("/")`. Above 640 px the legal arrow sits
  in a fixed `.back-arrow-bar` built like `#site-header`, so it lines up with the logo, and `legal-m3.css`
  widens the text's start padding so the arrow never covers it; at 640 px and below the bar is static in the page
  flow above the title and the text takes the full width. Its look, in `back-arrow-m3.css`, is shared with
  the admin page's arrow.

The tab bar itself is nine buttons in `index.html` — Home (hidden, not disabled, for a guest), Your Polls, Shared With You, Your Votes,
Trending, Newest, Following (tab name `watching`), Live Results, Search — each with an inline SVG icon before its label
(the eye is a `<symbol>` defined once in the page and also used by the card's Follow control, on the results side and
the maximized voting side; the
animated bars and the magnifying glass are the same glyphs the card and header use; the Your
Polls icon is a copy of `avatar-default.svg`). A 2px rule under the row is a `::after` on the non-scrolling
`.tab-bar-wrap`, `100vw` wide, with `overflow-x:clip` on `.page` so it never adds a horizontal
scrollbar. Each tab registers its own controller with `Tabs.register`; `select()` ignores a tab
it cannot find.

Above 900px the home bar is Material 3's scrollable tabs (`header-tab-bar-m3.css`): a 24px icon
stacked over the label in a 64px tab, and a 24px edge mask where more tabs wait, driven by the
`has-tabs-before` / `has-tabs-after` classes `tabs.js` sets on `.tab-bar-wrap` from the row's
scroll position. Up to 900px one `@media (max-width: 900px)` block in `single-column-m3.css`
(the home page's last layer) restyles the same markup: each tab is a 16px icon beside an 11px label
(label-small), wrapped to its longest word (`width:min-content`) on at most two left-aligned lines
(`Shared With&nbsp;You` in the markup), in a tab at least 48px tall and as tall as the
tallest (48px; TWEAKS03 to TWEAKS06, the phone tab having no left padding and the bar no negative margin); a guest's Log In stays in the header at every width, and below 640px, where the header's search field is hidden, a Search icon (the Search tab's own, `.header-search-tab-btn`, built by `searchTabButton()` in `app.js`) sits left of it and opens the Search tab (`/?tab=search` from another page); the mask reads its width from `--tab-fade`, which the block sets to
32px, and `scroll-padding` keeps a chosen tab clear of it. There are no scroll arrows. The row
scrolls with the browser's own touch scrolling (`touch-action:pan-x`, `overscroll-behavior-x:contain`,
no snapping) and `scroll-behavior:smooth` makes every programmatic move glide, except while a
drag is in progress (`#tabBar.is-dragging`) and under `prefers-reduced-motion`. `tabs.js` scrolls
the selected tab into view on every selection, and `moveTabFocus` focuses the next tab with
`preventScroll` before the same `scrollIntoView`, so the keyboard glides like a tap. `tabBarScroll.js`
has three concerns on this page: a drag for a mouse or pen (a touch pointer is left to the
browser, and the click that ends a drag selects nothing), a `wheel` handler that turns a vertical
wheel over the row into a sideways scroll while the row can still move at these widths (each tick
is added to the previous tick's target, cleared on `scrollend`, so a quick series lands in full
despite the smooth scroll) and otherwise lets the page scroll, and the All tabs menu, which lists
the tabs and clicks the chosen one. Under the bar, Refresh sits at the left and the All tabs
button at the right, with its menu beneath it; both are inset by `--tab-edge`, the card column's
edge computed from the container's padding and the 420 px card cap, so they line up with the
cards whether or not the tab holds one.

### The viewport rule (a trial)

Every page declares `<meta name="viewport" content="width=device-width, initial-scale=1">`, and
that static line never changes. `viewportWidth.js`, loaded without `defer` on the line after
`colorScheme.js` in all 12 pages so that it runs before the first stylesheet and the first paint,
rewrites the declaration to `width=480` on a device held narrower than 480 px, and to `width=640`
on a device held from 481 to 639 px wide (a small tablet, a folding phone, a small phone in
landscape). The browser then lays the page out 480 or 640 px wide and scales it to the screen, so
every such device shows the same layout at a different size. A device held exactly 480 px wide, or
640 px wide or wider, a browser that runs no scripts and every desktop browser (which ignores the
declaration) keep the page as written.

```mermaid
flowchart LR
  Load["script load, resize,<br/>pageshow, orientation change"] --> Held{"held width?"}
  Held -- "under 480" --> Fixed["content = width=480<br/>root: text-size-adjust 100%"]
  Held -- "481 to 639" --> Wide["content = width=640<br/>root: text-size-adjust 100%"]
  Held -- "480, or 640 and over" --> Device["content = the page's own<br/>root: no text-size-adjust"]
```

- **Held width** is the screen's shorter side in portrait and its longer side in landscape. The
  orientation comes from `screen.orientation.type`, or `window.orientation` where that is
  missing, never from the `(orientation: …)` media query, which the on-screen keyboard flips.
  `screen.width` alone would not do: some browsers report it for the current orientation and
  some always for portrait.
- **Decided again** on `resize` (a turn, a folding phone), `pageshow` (a page restored from the
  back/forward cache) and the orientation `change`; the script writes only when the decision
  changes, so the `resize` its own write causes ends there.
- **`width=480` or `width=640` stands alone**: no `initial-scale`, so the browser fits the layout
  to the screen, and nothing that limits zoom. On iOS only, `maximum-scale` is added, computed from
  the width in force (held width ÷ 480 or ÷ 640), so that Safari does not zoom in on a focused field.
- **`text-size-adjust: 100%`** is set on the root element while either fixed width applies, because
  mobile browsers otherwise enlarge blocks of text on a page wider than the screen, each by its
  own factor.

Both fixed widths get the phone layout under `max-width: 640px` (below), which is designed at
480 px and fills the 640 px frame with the same rules. There are no rules for narrower widths: the
page is at least 480 px wide. Text and controls appear at `held width ÷ 480` (or `÷ 640`) of their
designed size (20 px text at 15 px on a 360 px phone). The rule is a trial, begun at 640 px, then
tried at 480 px, and now using both: its checklist and outcome are in each feature's quickstart.

### The phone layout

The phone layout is every rule under `@media (max-width: 640px)`, the site's one phone boundary;
the wide side is written `not all and (max-width: 640px)` or `(min-width: 640.02px)`. Because of
the viewport rule that is every phone in portrait, at a layout width of 480 px, and every device
held from 481 to 639 px, at a layout width of 640 px; it is also a desktop window 640 px wide or
narrower. All sizes below are layout pixels and do not depend on the frame's width; the content
column is the frame less its 16 px gutters (448 px at 480, 608 px at 640). Nothing changes above
640 px. The older rules for widths under 480, 360 and 320 px are deleted, and so is the separate
layout that 481 to 639 px once had.

| Where | Pages | Holds |
|---|---|---|
| `m3-tokens.css`, one block under the query | all 12 | the type scale × 1.25, rounded to a whole pixel; `label-small` held at 15 px, so no text is smaller |
| `phone-m3.css` | all 12 | the page frame (a 480 px minimum width, 16 px gutters, the 64 px header, the 64 px tab bar and the 64 px row under it, footer, cookie notice, Back-to-top), the shared card frame (the full column, padding 20 px, radius 20 px), the card-shell and legal pages |
| `phone-card-m3.css` | `index.html` | the compact poll card, the maximized view, the extras tab bar, the Submit bar |
| `phone-admin-m3.css` | `admin.html` | the admin toolbar, view tabs, search form, admin card and wizard |

- **Last-loaded layers.** The three sheets are the last entries of `LAYER_ORDER`, so they win over
  the older phone rules under the same query in the other sheets. Those older rules stay where the
  phone layout still depends on them (hiding the header's navigation and search, the one-column
  grid, cards that grow); only declarations a phone layer overrides with the same selector were
  removed. Each sheet is one media
  block and follows the layer rules: tokens only, no literal font size, no dark twin.
- **Sizes come from the tokens.** Every layer takes its sizes from the type scale, so the token
  block resizes the site. The phone sheets replace the older rules that multiply a token by 0.75
  or carry a literal size with the plain token; no phone rule multiplies a token down.
- **Touch targets are 64 px.** A control keeps a 48 px visible shape and gets a 64 × 64 px target
  from a transparent `::after` with `inset:-8px`; neighbouring controls sit at least 16 px apart.
  A row that is itself the control (a tab, an extras tab) is 64 px tall instead; a vote row and the
  "more choices" row are 52 px tall, and an item of the avatar menu or of the tab menu is at least
  36 px tall (45 and 48 px with its padding and its line or icon).
- **Scripts ask `PollCard.isPhoneLayout()`**, which is `matchMedia("(max-width: 640px)").matches`,
  the same query string as the sheets. `tabs.js` uses the same function, and `adminCard.js` and
  `headerFit.js` ask the same query. The `--single-column` marker and `isSingleColumn()` are gone.

**The compact card.** In the phone layout a card does not scroll and has no fixed height.
`essentialChoices(sorted, ownIds, limits)` in `pollCard.js`, a pure function, picks the bars from the
share-sorted list and returns `{ shown, hiddenCount, hiddenShare }`:

| View | `limits` | Shown |
|---|---|---|
| The card in a tab | `{ lead: 4, allUpTo: 5 }` | every choice when there are five or fewer, else the four leaders |
| The maximized view | `{ lead: 10, allUpTo: 12, abovePct: 2, allAbovePct: 0 }` | when there are twelve or fewer, the choices whose `pct` is above 0, or all when none is; else those of the ten leaders whose `pct` is above 2, or all ten when none is |

The viewer's own choices that are not among the leaders are added after them, in share order. The
bars are 30 px tall and 8 px apart (`phoneBarLayout`). Each
row carries the class `is-phone` and the
script writes no font size on it: `phone-card-m3.css` sets the size from the `label-large` token.
When choices are hidden, the list ends with one row, `button.more-row`: "More choices · 18%" on a
single-choice poll, where the share is the hidden choices' combined share, and "More choices" on a
multiple-choice poll. The title is cut at three lines, the subtitle and the notes at one. A tap on
the title, the subtitle, a bar or the "more choices" row opens the maximized view; a tap on the
notes line opens it with Notes open. When the card is so long that the extras tab bar would start
below the middle of the screen, the page is then scrolled (`revealNotes` in `tabs.js`) until the
card's action row, with Vote, is the first thing under the fixed header, so the notes show beneath
it; this is done again when the notes arrive.

**Vote.** The voting side always lists every choice, in 52 px rows (a 44 px bar inside each). When
the card shows every
choice, Vote turns it over in place. When choices are hidden, Vote calls
`onMaximize(pid, { face: "vote" })`, and `maximize` in `tabs.js` moves the card and then calls its
`showVoteFace()`, so the view opens on its voting side. Such a card builds no ballot on its back
until it is turned, so the hidden back never makes the card taller.

**The maximized view.** It is one column: the card, then the extras. The results side uses the
maximized limits and the same 30 px bars, not `maximizedBarLayout`; its last row is
`button.show-all-row`, "Show all 37 choices · 30%", then "Show fewer choices". The card's `choiceView` is
`essential` (that list), `all`, or `voted`: `setMaximized(true, { choices: 'voted' })`, which `tabs.js` passes on when
the view is opened from the "More choices" row, shows every choice at 1% or more and the row "Show all N choices · p%", p the share of the rest. The face turned away is taken out
of the layout (`position:absolute`), so the card is as tall as the side showing; the turn keeps its
rotation. The `#maximizedCardGrid` template starts its right column with `div.extras-tabs`, a tab bar of
three `button.extras-tab` (Read More, Polling History, Who Voted) for `.maximized-notes`,
`.maximized-graph` and `.maximized-voters`, styled from the tokens the Home tab bar uses.
`syncExtras` selects one tab (the one asked for while the poll has it, else the leftmost the poll
has; Read More when the notes line opened the view), marks a tab the poll lacks
`aria-disabled="true"` and writes the choice to `data-shown` on the column, and the phone sheet
hides the two sections not named there. `tabs.js` asks for the voters report and mounts the graph
when their tab is first shown (`extraDeferred`); above 640 px the bar is hidden and all three
sections show and load at once, as before.

**The Cast bar.** `#voteBar` in `index.html` sits outside the cards and holds Cast, a count
("2 selected") and the flip-back button, in that order. `syncVoteBar` shows it while a card is maximized, turned to its voting
side and `isPhoneLayout()`; the card reports turns and selection changes through its `onFace` and
`onSelection` options. The bar's buttons only click the card's own `.back-btn` and
`.submit-vote-btn`, and the bar copies the Submit button's label and disabled state, so every vote
rule stays in `pollCard.js`. While the bar shows, the Back-to-top button is hidden; the card keeps
its own footer (Cast on the left, flip on the right). The bar is fixed at
`bottom: var(--cookie-banner-offset, 0px)`, above the cookie notice.

**The history step.** This part applies at every width.

```mermaid
stateDiagram-v2
  [*] --> List
  List --> Step: a card is maximized (pushState, same address)
  Step --> List: the browser's Back (popstate closes the view)
  Step --> List: Back arrow, Minimize, Escape, the active tab (history.back())
  Step --> List: a tab change, a search, a login change, the poll leaves (closed at once, then history.back())
  List --> NoStep: a poll opened from a link (nothing pushed)
  NoStep --> List: any close (restore, no step taken back)
```

- **Opening.** `maximize` from a card pushes `{ ...history.state, maximizedPid }` with an empty
  address argument, so the address does not change. A view opened from a card while another view
  holds a step reuses that step (`replaceState`).
- **The browser's Back.** `onHistoryStep`, the `popstate` listener, closes the view with `restore`
  when the state it lands on has no `maximizedPid`.
- **The on-screen ways out.** The Back arrow, Minimize, Escape and the active tab go through
  `closeMaximized`, which calls `history.back()` when the current state holds the step and lets
  that `popstate` close the view. No step is left behind.
- **Every other close** (another tab, a search, a login change, the poll leaving the list, a view
  from a link replacing it) closes the view at once; `dropMaximizedStep` then calls
  `history.back()` on the next turn of the event loop. The listener writes the address the page had
  before that step back onto the step it lands on, so a tab or search written in the same turn is
  kept.
- **A poll opened from a link** (`showLandingPoll`) pushes nothing, and its close takes no step
  back.
- **On load** a state that still has `maximizedPid` (a reload, or a return from another page) is
  cleared with `replaceState`; the view is not reopened. A `popstate` onto such a state (Forward)
  reopens the view without pushing when the card is in the current tab, and clears the state
  otherwise.

Tab changes still use `replaceState` only: the pushed step is the view, never a tab.

## Search

Home search is one interface, `search(scope, text, limit)`, with two engines: OpenSearch
(BM25 over `title^4, subtitle^3, choice_labels^2, keywords, notes`, the notes as plain text, an AND pass, an OR pass and a
fuzzy pass) and PostgreSQL full-text search (the generated `search` tsvector with the same
three passes, each bounded to the 5,000 newest listable polls; the typo pass uses a trigram
index on the title). A health probe cached for five seconds selects the engine; a search
result is cached for ten seconds under a hash of the normalised words. Changed polls reach the
index through `search_outbox`, drained every fifteen seconds. The administrator's search is a
single parameterised statement over the admin indexes with day windows computed in the
administrator's time zone.

The Search view's form is `admin-search-m3.css`, the last of the admin page's Material 3 layers. The form
and the poll cards share one container rule in `admin.css` (a selector list, media queries included), so the
panel is exactly card-sized. Its controls keep every `name` that `readSearchForm()` reads, so the request is
unchanged. Visibility, choice mode and vote mutability are radio groups that keep the controls' `name`s and
values, with Any (`value=""`) chosen by default, so `FormData` carries what the selects sent; the panel's
radio rules are its own, since the card wizard's `.m3-radio` rules are scoped to the cards. Under them, the
`.admin-checkbox-row` holds two checkboxes, `lineGraphEnabled` and `customColors` (`value="true"`), sent only when
ticked; `parseAdminSearch` accepts only `true` (blank ignored, anything else `400`). They add
`line_graph_enabled = true` and `jsonb_path_exists(choices, '$[*] ? (@.color != null)')` (at least one saved
choice with a hand-picked color; `pending_update` is not read), each answered by its partial index from migration
`022-admin-search-flags` (`polls_line_graph_created`, `polls_custom_colors_created`), whose predicate the query
repeats verbatim. The panel is
collapsed by `button#adminSearchToggle` above it (a `data-collapsed` attribute on the form, in memory only, set by
`adminList.js` after a user-run search leaves results on screen and never by the timed refresh). The Search view shows
no status message before a search. Each admin list row also carries `createdByName` (from `polls.created_by_name`)
and `createdByEmail` (one `creatorEmails()` query per page against the `user` table), which the read-only card shows
as `Created By: <username> (<email>)` above its dates.

In every view, and on the creator-only page, `adminList.js` draws rows, not cards (one list path since
POLL-ADMIN-IMPROVEMENTS): one `div.admin-result` per poll, holding a disclosure
`<button class="admin-result-row">` (`aria-expanded`, `aria-controls`) and a `div.admin-result-panel`. The row's
cells (title and subtitle on one line; visibility, state, creator with date, and voters on a second) are painted
from fields the response already carries. Before the button, as its sibling, an `a.admin-result-open` to
`/?PID=<pid>` is drawn only while the row's `canWatch` is `true`: both admin list routes compute it per page with
`mayWatchMany` (the voter-side rule, unchanged, so an unpublished poll never has it). `canWatch` is not
`capabilitiesFor`'s `canOpen`, which is the Open state action. The view's state is a `resultRows` map (pid →
result) and one `openPid`, both in memory:

- A card controller exists only while its row is open: `openResult` creates it (`AdminCard.create`) and puts its
  element in the panel, `closeResult` forgets it unless it holds saved wizard progress. So a search draws at most
  one card, and only the open poll requests its invitees.
- `selectTab` (Search, Clear, a view tab) loads with `fresh: true`: the open card is closed, and a single result is
  opened. The timed refresh and the cards' own reloads are not fresh: they repaint changed cell text, call
  `update` on the open card, reorder through `syncChildren`, and never open or close a row. The result of the poll
  being edited stays in the list even when the search stops returning it.
- `refreshCreateButton`, which already follows the edit latch (`editingPid`), also disables every row, Search and
  Clear during an edit.
- The list is one frame: `admin.css` gives `.admin-card-list:has(> .admin-result)` the cards' fill, border, corners
  and shadow at `min(840px, 100%)`, with a hairline between results. Section 7 of `admin-search-m3.css` styles the
  rows, stripes every second result and tints the open one, row and panel; the card in the panel keeps its 420 px.

#### The phone card dialog

At `(max-width: 640px)` (and only when `cardDialog.js` is on the page) `openResult` hands the card to
`window.CardDialog` instead of the row's panel; the row keeps `admin-result--open` and carries
`aria-haspopup="dialog"`. Both lists (`adminList.js`, `manageList.js`) do the same.

- **Built by hand, not `<dialog>`.** `showModal()` would make the header inert, and the header must stay usable. The
  scrim and the dialog are appended to `body` (after the Tab Bar) at `z-index: 40`, under the header's 41;
  `card-dialog-m3.css` sets `top: var(--fixed-chrome-height-header)` and
  `height: min(var(--card-dialog-grown), calc(100dvh - header))`. A `ResizeObserver` on the card writes its tallest
  height since this open to `--card-dialog-grown`, so the dialog grows with a taller step and never shrinks.
- **The page behind.** Every branch of `body` that does not hold the header, the dialog, the snackbar or a
  confirmation (`.modal-backdrop`) is made `inert`, and `html.card-dialog-open` stops the page scrolling.
- **History.** Opening pushes one entry with `cardDialogPid` at the same address; a close by code pops it with
  `history.back()` and ignores that `popstate`. A card shown in place of another reuses the entry.
- **Dismissals.** A scrim tap, Escape (not taken by a menu or a confirmation) and Back call the list's
  `dismissOpenCard`: an open actions menu closes alone, an editing card runs its own `requestCancel()` (asking
  "Discard changes?" when dirty), and a read-only card closes. A refused Back pushes the entry again.
- **Closing on success.** Save, Go Live and Cancel end in the card's `deps.refresh`, which the lists implement as
  `finishCard`: when the dialog shows that poll it closes, reloads the list, scrolls and focuses the row and puts the
  server's message in the snackbar (`AdminCard.snackbar`); otherwise it is the old `loadList(options)`. Delete,
  Duplicate (the copy's row is scrolled into view when listed) and archiving from the menu close it too; the state
  buttons and Re-attempt screening only reload. A refresh that drops the open read-only poll closes it, as before.
- **Crossing 640 px.** The query's `change` moves the open card's element between the dialog and its panel, so its
  face, step and unsaved edits are kept; `rowToTop`, `makeRoomFor` and the row scrolling are skipped while it is in
  the dialog, and a fresh list of one poll is not opened by itself on a phone.

```mermaid
stateDiagram-v2
    [*] --> Closed
    Closed --> Open: row tap / Create new poll / ?PID= link (phone)
    Open --> Open: card grows (grown = max)
    Open --> Asking: scrim / Escape / Back
    Asking --> Open: menu closed, or "Keep editing" (Back re-pushes the entry)
    Asking --> Closed: read-only card, unchanged edit, or "Discard"
    Open --> Closed: Save / Go Live / Cancel (finishCard), Delete, Duplicate, archive
    Open --> Panel: width above 640px
    Panel --> Open: width back under 640px
```

The editor's Step tabs are `is-current`, `is-complete` or `is-incomplete`; `stepComplete(n)` decides from the same
checks Go Live uses (`titleIsSet`, `choicesProblem`, `duplicateMessage`, `scheduleProblem`), so a step is ticked
whether or not it was visited. The card is drawn by one routine (`renderCard`) whether or not a step is open;
`.wizard-footer` (Cancel, OK) is the last child of the open row.

`polls.choices_in_entered_order` (migration `023-choices-in-entered-order`, `boolean not null default false`) is
the wizard's "Display Choices in the order above". It is written by the admin update routes like any other field
(not held in `pending_update`), carried by `projectPoll` as `choicesInEnteredOrder` and by `deltaClient.js` to the
card. `pollCard.js` keeps `data` sorted by share, which still decides which choices are drawn
(`essentialChoices`, `fittingChoices`); `inDisplayOrder` then orders by `position` the rows drawn on the results
side and the ballot when the setting is on. Colours follow the choice, so reordering never recolours.

## Sweeps

| Sweep | Interval | Lock |
|---|---|---|
| screening (approval) | `ENV_POLL_APPROVAL_SWEEP_INTERVAL` | 1 |
| schedule (+ next month's `vote_history` and `device_events` partitions) | `ENV_POLL_DATE_CHECK_SWEEP_INTERVAL` | 2 |
| counter flush | `ENV_COUNTER_FLUSH_SWEEP_INTERVAL` | 3 |
| trending recompute + publish | `ENV_TRENDING_POLLS_RECOMPUTE_SWEEP_INTERVAL` | 4 |
| search outbox drain | `ENV_OUTBOX_DRAIN_SWEEP_INTERVAL` | 5 |
| bookmark removal | daily | 6 |
| nightly reconcile of yesterday's dirty polls | daily | 7 |
| budget controller | `ENV_BUDGET_CONTROLLER_SWEEP_INTERVAL` | 8 |
| stale editing session release | 2 × heartbeat | 9 |
| newest recompute + publish (also once at start) | `ENV_NEWEST_POLLS_RECOMPUTE_SWEEP_INTERVAL` | 10 |
| retention: expired sessions, links, email changes and rate-limit rows; `invitation_emails` older than 24 hours; `vote_history` partitions older than 12 months; `device_events` partitions older than 3 months, and the coverage line | daily | 11 |
| invitations: claim and send the pending invitations of every open Invitation Only poll | `ENV_INVITATION_SWEEP_INTERVAL` | 12 |
| avatar removal: delete up to 100 queued objects from Spaces; only when Spaces is configured | 5 minutes | 13 |
| recording retention: beta-tester recording objects older than 90 days, and on Spaces those of accounts that no longer exist; whenever a recording store exists, whether or not recording is on | daily | 14 |

```mermaid
gantt
  title One minute of sweep ticks (defaults), fleet-wide
  dateFormat  ss
  axisFormat  %S s
  section every second
  budgetController        :a1, 00, 60s
  section 5 s
  approval                :a2, 00, 60s
  section 10 s
  counterFlushSweep       :a3, 00, 60s
  section 15 s
  outboxDrainSweep        :a4, 00, 60s
  section 20 s
  staleEditUpdateSweep    :a5, 00, 60s
  section 30 s
  invitationSweep         :a6, 00, 60s
  section 60 s
  schedule, trending, newest :milestone, a7, 59, 0s
```

Sweeps are a fixed background cost that does not grow with visitors. The counter flush runs every
10 s because nothing a visitor sees reads the poll rows' counts (the tabs read `cnt:<pid>`); the
invitation sweep runs every 30 s because saving an open poll sends its new invitations at once,
and the sweep only picks up the rest (a poll opening on schedule, the daily allowance freeing up).

Every tick runs under `pg_try_advisory_xact_lock`; a losing instance logs the skip and
returns. All sweeps and the consumer pause while the cache is unreachable and resume when it
returns. The vote consumer is not a sweep: one runs on every instance in the `writers` group.

## Poll administration and visibility

The administration page is a single column of cards with two faces: a read-only face and a
five-step wizard (Who can vote, Title & Tags, Choices, How to vote, When to vote). Both
faces show the same five settings rows, drawn by `setupChecklist.js` (`window.SetupChecklist`,
shared by `manageCard.js` and `adminCard.js`); on the read-only face a row is a button into the wizard only
where the poll's edit mode (`EDIT` with no votes, `UPDATE` with votes) and its state let that
setting change. A poll takes the set-up steps (Previous and one step button, then Cancel and OK) while its *worded*
state is `INITIALIZED` — an `EDITING` poll is worded as `pollStateBeforeEditUpdate`, which the
admin list row carries — and any other poll takes Previous and Next, then Cancel and OK. On a poll being set up the step button,
OK, a press on another row, Close and the X go to `POST /api/admin/polls/:pid/save`, which stores the answers and leaves the poll `INITIALIZED`
(with `keepSession`, `EDITING` under the caller's session, so set-up carries on);
Go Live goes to `/publish`, as do OK, Close and the X on a poll that has gone live, where moving between the rows
sends nothing.

**Set-up steps.** A row's status is derived, never stored: `polls.setup_steps_seen` (migration
`025-setup-steps-seen`) holds the steps the creator left with the step button, `/save` and `/publish` merge the body's
`stepsSeen` into it, and the card combines it with today's validity checks — Done is a seen step that is valid,
Default a valid step not yet seen, Needs input and Problem an invalid one. A poll that has ever left `INITIALIZED`
counts every step as seen. The server holds the gate: `/publish` of a never-published poll answers
`409 setup-incomplete`, with the steps missing, unless steps 1–5 are all seen and the poll has a `choice_mode` (it starts as `''`, which counts as step 4 missing), and writes nothing. (Migration `028-setup-steps-five` renumbered the stored steps when the View step went: 4 dropped, 5 and 6 moved down one.)

**Never-saved polls are discarded.** `setup_steps_seen` NULL means the poll was created and never saved; any save
turns it into an array. When such a poll's edit session ends — released by the card (`releaseOrDiscard` in
`src/polls/editSession.ts`, which answers `{ released: true, discarded: true }`) or recovered as stale by the
sweep — the poll is deleted through `deletePoll` instead of returning to `INITIALIZED`, so Cancel and a closed page leave no
row behind. Polls that existed before the migration hold `{}` and are never discarded. A card whose step save
answers 404 (its poll was discarded while the wizard stood open) starts a new poll with the same answers. A never-voted poll is sent to screening
(`AWAITING APPROVAL`), held back as `INITIALIZED` for still carrying its starter choices only
while it has never been published. The save of an ever-voted published poll never changes
`pollState` and never interrupts voting: fields other than the title, subtitle, notes and choices
apply in the save transaction, while a changed title, subtitle, notes or choice list waits in
`polls.pending_update` (`pending_rejection_reason` carries a refusal) until the approval sweep
resolves it — the same sweep and claim columns, drawing from two disjoint pools
(`AWAITING APPROVAL` polls and polls with a pending update), screening the content as it would
read after the update. Approval applies the pending fields in one transaction — choices by id,
each deleted id removed from every `votes.choice_ids` of the poll, the line-graph tally rebuilt
in-transaction — then reconciles the counters and forgets the rewritten voters' tabs;
`launched_at` is never re-stamped and a poll that closed meanwhile stays closed, and a voter
whose vote was emptied may vote again even on a Final-Vote poll. While an update is pending, a
second save and the edit session are refused (`PENDING_REVIEW`), and the admin row carries
`pendingUpdate`/`pendingRejectionReason` for the card's status line.

The Choices row says how many colors are set by hand. On `/admin` the Choices step (step 3) holds **Select colors for the poll choices** (`buildColorsSwitch`) first under More options; `/manage` has no color setting, and neither wizard has a line graph setting (the graph is on for every poll, and the cards no longer send `lineGraphEnabled`). That switch is the wizard's `manualColors`: not stored, but derived as "the poll has a color". When it is off, `colorsOfLines` gives `null` for every choice, so the save, the dirty check and the View row see Automatic everywhere, while the picks stay in `wizard.colors` until the save. When it is on, the step lists one row per line of the Choices box, each with a button that opens
one shared grid of swatches. The palette is a single ordered list of eighteen name and hex pairs in
`src/polls/barPalette.ts`; `/api/config` sends it as `barPalette`, and it is the only list a colour
is validated against. The card keeps its answers in a map keyed by label, because choice ids are
reissued on every save: reordering the lines keeps each colour, and renaming or removing a line
drops it. `save` and `publish` take a `colors` list beside `labels`, of the same length, whose
entries are a palette hex code, a colour the poll already stores, or `null`; the server pairs each
colour with its label before it drops empty labels, and a request with labels and no colours
replaces the choices with none coloured. Choices on a voted poll change by id through
`mergeChoices` — exact trimmed-label match: a survivor keeps its id and label, an addition gets
a minted id, a rename is a deletion plus an addition, and every choice's position is its line in
the textbox, so a reorder sticks (votes are keyed by id, never by position) — and the merged list
waits for review as part of the pending update (the card confirms a deletion that holds votes,
with the counts snapshot the edit-session grant carried). Colours apply without review:
`publish` in `UPDATE` mode accepts `colors`, and when colours are the only thing that changed
the card posts `POST /api/admin/polls/:pid/colors`. That route holds the same guard as the
edit-session release (the caller must hold the session's `clientGuid`), refuses a poll with no
votes, sets the colour on the existing choices by position, restores `pollStateBeforeEditUpdate`
and clears the session in one conditional write, and never sends the poll to screening.

```mermaid
sequenceDiagram
  participant C as Admin card
  participant E as POST /edit-session
  participant R as POST /colors
  participant PG as PostgreSQL
  participant VK as Valkey
  C->>E: clientGuid
  E-->>C: poll is EDITING#59; the served projection keeps the stashed state, so voting continues
  C->>R: colors list, clientGuid
  R->>PG: UPDATE choices, state = stashed state, clear session WHERE clientGuid matches
  R->>PG: bump content version
  R->>VK: refresh the poll's cached projection
  R-->>C: pollState, choices
  Note over VK: open cards receive the new colour on their next content refresh
```

Only the wizard
holds a server-side session with an owning tab id and a heartbeat, and the card in the wizard
is exempt from the list's periodic refresh. `keywords` is a poll field: comma-separated
lower-case words, stored only on a public poll, frozen once the poll
has votes, and searched by both engines (weight D in the `search` column). A poll's audience is three
two-valued fields — `pollVisibility`, `pollSharingMode`, `voteAnonymity` — read through one
predicate, `isInvitationOnly(poll)`. Once the poll has ever been voted on
(`vote_history` holds a row for it — asked as a semi-join, one index probe per poll that stops at
the first row, never a scan of the history), `pollVisibility` and `voteAnonymity` are frozen,
while a Private poll's `pollSharingMode` switches both ways: access follows the live invitation
checks, so no vote or invitation record is rewritten by the switch alone. Choice mode widens one
way (Single-Choice → Multiple-Choice, never back) and vote mutability switches both ways, the new
rule applying forward. The `home_listable` generated column is the only place
the public scope is written: public polls in `WAITING TO OPEN`, `OPEN` or `CLOSED`, or under
edit after having been one of those.

### Invitations

An Invitation Only poll's list lives in `poll_invitations`, one row per address with five times: `added_at`, `sent_at`,
`reminded_at`, `send_failed_at` and `accepted_at`, and what the mail service reported (migration
`026-invitation-delivery`): `delivery_ref`, `delivery_result`, `delivery_reason`, `delivery_at` and `seen_at`.
Status is derived, never stored, by `statusOf` (`src/invitations/invitations.ts`), first match wins: Voted (a `votes` row with
choices), Opened (`accepted_at`), Couldn't deliver (a declined address, a complaint, a bounce or a failed send;
`statusReason` says which), Seen (`seen_at`), Delivered, Sent, Waiting. Voted and Opened are the site's own
observations and come first, so nothing the mail service reports can lower them. `listInvitees` returns the rows that
could not be reached first, `counts` (one number per status, adding up to the list) and, while invitations wait for
the poll to open or for the daily allowance, `pendingSend`; admin list rows of invitation polls carry
`invitationCounts` (`invitationCounts`, one grouped query for the page). `writeRoster` diffs the list instead of deleting and reinserting
it, so an edit through the wizard keeps every row's state (migration `010-invitations`).

`GET`/`POST /api/admin/polls/:pid/invitees` (`src/invitations/invitations.ts`, behind `requireOwnPoll`) lists the
invitees and takes exactly one of `add`, `remove`, `resend` and `fix`. It never touches `pollState`, the edit session or the
review, so voting is never paused. An add checks each address in order (format, duplicate and ban by email key, voter limit,
allowlist) and writes the invitation, the `invited` `user_polls` row and the empty placeholder vote in one transaction.
The daily allowance refuses no add: on an open poll an address past it is marked `waiting` and stays `Waiting`. A removed address that had been emailed is remembered in
`invitation_history` by email key; adding it back restores its sent and reminded times, so it is not emailed again.
Removing a voter needs `confirmVoted` and reconciles the counters. `fix` (`fixInvitee`) replaces the address of an
invitee that could not be reached, in place: the row keeps its position, its send, delivery and token
state is cleared, the `user_polls` row and placeholder vote move with it, and the invitation count does not change,
so the voter limit is not consulted. On an open poll the route awaits the send before answering.

Emails are claimed, then sent. `sendPendingInvitations` (`src/invitations/sender.ts`), run by the route after an add on an
open poll and by `invitationSweep` (30 s, lock 12), takes a per-creator advisory lock, counts the creator's
`invitation_emails` rows of the last 24 hours against `ENV_MAX_INVITATIONS_PER_DAY`, and claims the oldest pending rows with
`update … set sent_at … where email in (select … for update skip locked)`, so the route and the sweep never send one row
twice. Only OPEN polls send; a resend is refused while the poll is not open. A failed send sets `send_failed_at`.

**Delivery reports.** With `ENV_SES_CONFIGURATION_SET` and `ENV_EMAIL_EVENTS_TOPIC_ARN` set (both or neither, `ses`
transport only), each invitation and reminder is sent with the configuration set and one message tag,
`invitation=<delivery_ref>`: 32 random hex characters written by the claim, unique among rows, saying nothing about
the poll or the address. They travel in the message's `ses` option (`sendInvitation` in `src/email/mailer.ts`), not
in a header, and no other email names the configuration set, so login email is never reported on. The configuration
set publishes Delivery, Bounce, Complaint and Open — never Click, which would rewrite the invitation link, and that
link carries a token — to one SNS topic, whose HTTPS subscription is the app:

```
SES configuration set → SNS topic → POST /api/email-events → recordDeliveryEvent → poll_invitations
```

`POST /api/email-events` (`src/routes/emailEvents.ts`, mounted before the JSON parser because SNS posts
`text/plain`, and before the terms gate: it has no session) answers 404 without the topic setting,
then applies a per-address rate limit, a 150 kB body limit, the `TopicArn` comparison and only then the signature
check (`verifySnsMessage` in `src/email/snsSignature.ts`: the certificate is fetched only from
`https://sns.<region>.amazonaws.com/` and cached). A `SubscriptionConfirmation` is confirmed by fetching its
`SubscribeURL`, under the same host rule. A `Notification` goes to `recordDeliveryEvent`
(`src/invitations/delivery.ts`), which finds the row by `delivery_ref`: Delivery records `Delivered` unless a bounce
or complaint is already recorded; a permanent Bounce records `Bounced` with its kind and a transient one is ignored;
Open sets `seen_at` once; Complaint records `Complaint` and writes each complained address's `emailKey` to
`invitation_declines`, also when the tag matches no row. Every write to `poll_invitations` is followed by
`forgetTabs`. The answer is 200 whether or not a tag matched; logs carry the event kind and a masked address.

**Declined addresses.** `invitation_declines` (`email_key`, `declined_at`) is consulted by every invitation path
(`src/invitations/declines.ts`): `add` and `fix` refuse the address with outcome `declined`, the claim skips a
waiting row for it, and a resend is refused; such an invitee reads Couldn't deliver, "This address has asked not to
receive invitations." Login email never consults the table. The row is kept until its owner asks for it to be
erased, which is done by hand: `DELETE FROM invitation_declines WHERE email_key = '<the address's emailKey>'`, the
key being what `emailKeyOf` (`src/auth/emailKey.ts`) gives for the address.

In development no report arrives, so `npm run email-event -- <pid> <address> delivered|opened|bounced|complaint`
(`devScripts/email-event.ts`, with the server's `ENV_*` variables) records one through `recordDeliveryEvent`,
first giving a never-sent invitation the tag a send would have. In production the configuration set, the topic, its
policy (only SES, for this account's configuration set, may publish) and the subscription are in
`infra/email-events.tf`, created only when Terraform's own AWS key (`aws_admin_access_key_id`,
`aws_admin_secret_access_key` in the git-ignored `infra/secrets.auto.tfvars`) is set; the app's sending key is not widened.

**The custom email message.** `buildInvitation` reads the approved `polls.invitation_message` at each send (migration
`020-invitation-message`); when it is not empty it passes `renderNotesHtml` and `notesPlainText` of it (`src/polls/notes.ts`)
to `layout` as `messageBox`, drawn after the first paragraph as one rounded `div` (`overflow-wrap:anywhere`) in the HTML
and as its own paragraph in the text; with no message the email is unchanged. The column is in `NON_CONTENT_FIELDS`, so a
write of it alone bumps no content version, and it reaches only the admin detail (`invitationMessage`,
`invitationMessageHtml`) — never a projection, card, tab, delta, the SEO page or `search`; admin list rows carry only the boolean
`hasInvitationMessage`, for the read-only card's Who row.
Screening reads it with the notes (`ScreeningInput.invitationMessage`); on an ever-voted published poll a change waits in
`pending_update` and `applyPendingUpdate` writes it, so an unreviewed message is never mailed.

An invitation typed in another spelling of an account's address (Gmail dots, a `+tag`) is **adopted** by the account —
the invitation, its `invited` row and its placeholder vote take the account's address — at login
(`session.create.after`), at the poll link and at the Shared With You tab, so every exact-match reader stays as it was. The
link and the tab also set `accepted_at` once. The admin list rows carry `acceptedCount` (Opened plus Voted).

The card sends `timeZone` (the browser's IANA zone) on every write; `takeTimeZone` stores it as `polls.time_zone`
apart from the write, bumping no content version. `formatPollDate` writes each date in the email in that zone, naming
the zone in force on that date (EDT or EST).

**The invitation link signs the invitee in.** Each send issues a 32-byte token (`src/invitations/tokens.ts`); the row
keeps only `hashToken(token)`, an expiry of min(poll end, 30 days) and a used mark (migration `011-invitation-tokens`,
a unique partial index on the hash), so only the newest email's token logs in, once, and removing the address revokes
it with the row. The emailed link is `/invite?PID=<pid>&token=<token>` (in `oauth` mode, `/?PID=<pid>` with no token),
and the email says, under the button, whom the button logs in. `GET /invite` writes nothing — a token that cannot sign
in (replaced, used, expired, poll closed or no longer Invitation Only) falls back to `/?PID=<pid>`, an invalid `PID` to
`/login?error=invalid-link` — except for a browser already logged in as the invited address (by email key), which uses
the token up and goes straight to `/?PID=<pid>`. The card (`invite.html` + `inviteCard.js`, built on the login cards)
reads `GET /api/invitations/link-info` (`no-store`, masked addresses) and posts `POST /api/invitations/redeem`, which
checks, in order: `Origin`, the token, the Terms box for a new address, the shared email rate limit
(`/redeem-invitation` — only presses that got this far count), the pre-launch allowlist, and a session for another
account (`signOut: true` ends it first, else `409 other-account`). It then creates the account if needed (agreement
recorded), mints a magic-link token server-side (`sendMagicLink` stores it in a map instead of emailing when
`metadata.mint` is set), marks the invitation token used with a conditional update, and consumes the minted token
through `completeSignIn`, so the address is confirmed and the session hooks run exactly as for an emailed link. A
landed poll is always maximized: `showLandingPoll` maximizes after `mountLinkedPoll` too.

### Grants

Each account stores its grants in `user.permissions`, a `text[]` limited by a `CHECK` to `View Polls`,
`Vote on Polls` and `Create Poll`; the column default gives every account all three. `Administrator`
is never stored: `isAdminEmail` derives it from `ENV_ADMINS` on every request, and it implies every
grant. BetterAuth does not know the column; the session cache reads it with the session on a cache
miss and caches it with the session, so a check costs nothing on a hit.

```mermaid
flowchart TD
    R["/admin* or /api/admin/* request"] --> S{"logged in?"}
    S -- no --> D403["403"]
    S -- yes --> A{"administrator?"}
    A -- yes --> OK["allowed, any poll"]
    A -- no --> C{"Create Poll and View Polls?"}
    C -- no --> D403
    C -- yes --> K{"route kind"}
    K -- "search, rescreen" --> D403
    K -- "page, list, create" --> OWN["allowed; the list holds only polls they created"]
    K -- ":pid route" --> O{"polls.created_by_id = user.id?"}
    O -- yes --> OK2["allowed"]
    O -- no --> D404["404"]
```

One factory, `createRequireAdmin`, builds every gate. Its `allow` predicate is `isAdminEmail` for
search and rescreen and `canReachAdmin` for the rest. `createRequirePollOwner` follows it on per-poll
routes and answers `404` for a poll the caller did not create, so the poll's existence is never
revealed. Outside the admin routes, `holdsPermission` gates three actions: a vote (`403
no-vote-permission`), adding a bookmark, and adding a Live Results entry (`403 no-view-permission`).
Removing either is never gated. Without `View Polls`, a logged-in user sees no poll cards at all:
`createGrid` in `tabs.js` mounts none on any tab and each tab shows the reason, while the four
personal tabs and Live Results refresh answer as empty and Search answers `403`. Trending and
Newest are shared objects, so the page alone withholds them.
`GET /api/me` reports the effective grants, so the header's Create Poll link and the cards' vote
controls can follow them; the routes still enforce them.

A shared poll link is `/?PID=<id>`, decided by the server (see the personal tabs above): the
`View Polls` grant, the poll's state, bans and invitations all feed one decision, and every case
that is not shown gives the same landing, `/?notice=unavailable`. `POST /api/polls/:pid/bookmark`
asks `mayWatch` (`src/polls/access.ts`) — the grant, a published state, no ban, and a public poll or
a private one the user can reach — and answers `404` when it fails, the same as for an unknown
poll; removing a watch is never checked.

## File manifest script

`devScripts/file-manifest.ts` is a command-line script, run with `npm run file-manifest -- <project>`
through `tsx`. It is outside the web service: it shares no code with `src/`, reads a project's working
tree and writes only under that project's `manifests/` folder. It is one file made of exported pure
functions (the binary test, the line count, the comment scanner, the grouping and the table text) and a
thin shell that lists files, reads them and writes the reports.

```mermaid
flowchart TD
  Args["argv and INIT_CWD"] --> Check{"folder inside a git work tree?"}
  Check -->|"no"| Fail["usage message, exit 1, nothing written"]
  Check -->|"yes"| List["three git ls-files calls: tracked, untracked, ignored"]
  List --> Exclude["drop node_modules, node-modules, manifests"]
  Exclude --> Fold{"case-insensitive file system?"}
  Fold -->|"yes"| Dedupe["one spelling per file; the other is skipped"]
  Fold -->|"no"| Read
  Dedupe --> Read["lstat and read each file"]
  Read -->|"missing, symlink, folder, unreadable"| Skipped["skipped, counted on the console"]
  Read --> Binary{"zero byte in the first 8,000 bytes?"}
  Binary -->|"yes"| Size["size in bytes"]
  Binary -->|"no"| Text["line count; comment-only lines for known languages"]
  Size --> Measured["measured files"]
  Text --> Measured
  Measured --> Reports["filters and group-bys: four always-written tables, five folder tables when the folder holds files"]
  Reports --> Folder["new manifests/YYYY-MM-DD_HH-mm-ss folder"]
```

Git decides what is ignored (nested ignore files, the repository's own exclude file and the user's
global rules all apply), so the script never reads an ignore file. A relative project path is resolved
from `INIT_CWD`, because `npm run` starts a script in the package root. The run folder is created last
with a plain `mkdir`, so a second run in the same second gets `-2` instead of sharing a folder, and a
failure while measuring leaves nothing behind. The comment scanner is line based with one carried state
(inside a block comment or not); it does not parse strings or regular expressions.

## Populate-poll script

`devScripts/populate/populate-poll.ts <poll-data.json>`, run through `tsx`, creates or refreshes one
poll from a JSON time series and fills it with simulated votes. Unlike the file manifest, it is a client
of `src/`: it loads the server's configuration (`loadConfig`, `createDb`, `createCache`) and writes only
through the app's own paths, so no server code changes for it. It runs no migration and writes to
whatever database `ENV_DATABASE_URL` names, printing the target first.

```mermaid
flowchart TD
  File["JSON file"] --> Parse["parsePollData: every input check"]
  Parse -->|"InputError"| Fail["one [populate] Error: line, exit 1, nothing written"]
  Parse --> Lookup["creator by email; newest poll with that creator and title"]
  Lookup -->|"no poll"| Create["createDefaultPoll + insertPoll"]
  Lookup -->|"a poll"| Clean["delete its test_*@crowdpolltest.test votes, history, voted relations"]
  Clean --> Refresh["matchChoices by label; updatePoll; launched_at = start_at; refreshProjection"]
  Create --> Loop
  Refresh --> Loop["per moved data point, oldest first: count ±15%, voters from one pool, split by shares"]
  Loop --> Write["writeBatch, 1,000 votes at a time"]
  Write --> Reconcile["reconcile: cnt:pid, the poll row, a search outbox row"]
```

The pure steps (`parsePollData`, `shiftDates`, `voteCountFor`, `splitByShares`, `pickVoters`,
`voteTimesFor`, `matchChoices`) are exported for the tests, as is `populatePoll`, which takes
`{ db, cache, config }` and an injected `now` and `random`. Dates move by whole local calendar days, so a
daylight-saving change never shifts a vote onto the wrong day. Voters from one pool of
`ceil(1.15 × vote_count)` vote again on later dates, and writing oldest first makes each voter's latest vote their current
one, so the final bars follow the latest data point. `updatePoll` stamps `launched_at` only when a poll
enters OPEN, so a rerun writes `launched_at = start_at` itself.

## Remove-tracking-comments script

`devScripts/remove-tracking-comments.ts`, run with `npm run remove-tracking-comments [-- [--dry-run] [<path> ...]]`
through `tsx`, removes from the project's code every comment that cites a tweak, a requirement, a task, a story,
a research or contract item, a finding or a spec path, and changes nothing else. Like the file manifest it shares
no code with `src/`. Its catalogue of patterns is one exported read-only array, `TRACKING_PATTERNS`; a comment
qualifies when any pattern matches its text.

It processes the git-tracked `.ts`, `.js`, `.mjs`, `.css`, `.html`, `.ps1` and `.tf` files under `src/`,
`tests/`, `devScripts/`, `devScripts.example/` and `infra/`, except `src/public/vendor/` (third-party
code), any `fixtures/` folder (captured pages and inputs the tests compare byte for byte), and the script and its
own test, whose patterns are written in strings and regular expressions.

```mermaid
flowchart TD
  List["git ls-files: processed roots or the named paths"] --> Filter["processed extensions, exclusions"]
  Filter --> Lang{"language"}
  Lang -->|"ts, js"| Parser["TypeScript parser: comments in the trivia between leaf tokens"]
  Lang -->|"css, html, ps1, tf"| Scanner["hand scanner per language; inline script and style in HTML"]
  Parser --> Runs["merge comment runs"]
  Scanner --> Runs
  Runs --> Remove["remove each qualifying comment whole"]
  Remove --> Check{"ts, js: code tokens unchanged?"}
  Check -->|"no"| Failed["file failed"]
  Check -->|"yes"| Pending["pending"]
  Failed --> Any{"any file failed?"}
  Pending --> Any
  Any -->|"yes"| Stop["errors, nothing written, exit 1"]
  Any -->|"no, --dry-run"| Report["report only"]
  Any -->|"no"| Write["temporary file and rename per changed file, exit 0"]
```

Comments are found by each language's syntax, never by text search, so strings, template literals, regular
expressions and test titles never change. Adjacent own-line `//` or `#` comments at one indentation form one
comment run, removed whole when any of its lines qualifies. An own-line comment takes its line with it; a
trailing comment takes the spaces before it. Pass 1 reads every file (UTF-8 only; a byte-order mark and the line
endings are kept) and, for TypeScript and JavaScript, compares the code tokens before and after; any failure
stops the run before a file is written. The repository-wide sweep was committed alone, and its hash is listed in
`.git-blame-ignore-revs` so `git blame` (with `git config blame.ignoreRevsFile .git-blame-ignore-revs`) and
GitHub skip it.

## Poll data extractors

`devScripts/extract/` turns a saved poll page into the JSON file the populate script reads. Its five entries
(`extract-all`, `extract-cnn`, `extract-politico`, `extract-polymarket`, `extract-polymarket-yes-no`), and the batch
runner `extract-all-polldata`, run through `tsx` as npm scripts; they read only local files, never the network or the
database, and import nothing from `src/`.
`cheerio` and `yaml` are development dependencies, so the deployed application does not use them.

```mermaid
flowchart LR
  Yaml["config.yaml"] --> Cli["one CLI module per kind<br/>(extract-all: graphTypes picks or detects it)"]
  Page["saved .html"] --> Cli
  Har[".har price record<br/>(Polymarket)"] --> Cli
  Cli --> File["toPollGraphFile → writeFileAtomically"]
  File --> Json["poll data .json"] --> Populate["npm run populate-poll<br/>or populate-all-polls"]
  Batch["extract-all-polldata<br/>(every .yaml/.yml of a folder)"] -->|"runExtractAll per new or changed config"| Cli
  Batch <--> Hist[("extract-all-polldata-history.json<br/>(git-ignored)")]
```

`extract-all` uses the `type` key when present, otherwise `detectGraphType` reads the page's markers; each
kind-specific command refuses a `type` of another kind. Every failure is one `Error:` line and exit status 1, with
nothing written, because the output is written to a temporary file and renamed only when it is complete. The code was
copied from the separate htmlparser project and is kept in step with it by hand; its tests are under `tests/extract/`.

`extract-all-polldata.ts` is this project's own, the extraction twin of `populate-all-polls`: it calls `runExtractAll`
in process for each configuration of a folder, in name order, and skips one whose SHA-256 over its configuration, page
and `.har` file matches its entry in the history (keyed by the folder's real path, `realpathSync.native`, and the file
name). The history is rewritten after each success, so an interrupted run keeps what it finished; a failure, including a
thrown one, is reported with the last `Error:` line `extract-all` printed, and the run goes on.

## Email and login links

All mail goes through `src/email/mailer.ts`. `createTransportFor` picks the transport from `ENV_EMAIL_TRANSPORT`:
nodemailer's own SES transport over `@aws-sdk/client-sesv2` (`ses`: production and the development templates, HTTPS
because DigitalOcean blocks SMTP), or SMTP, falling back to console logging without credentials (`smtp`, the code default,
kept for reference; the tests replace the transport altogether).
`loadConfig` refuses to start with `ses` unless `ENV_SES_REGION`, `ENV_SES_ACCESS_KEY_ID` and
`ENV_SES_SECRET_ACCESS_KEY` are all set, so a production deployment can never silently log instead of sending. Tests
replace the transport with `setTransport`. Every send is raced against `ENV_EMAIL_SEND_TIMEOUT` and logs its type, a
masked recipient and the provider's message id; a failure is a `MailError`, which the routes answer with `502`
(the change notice only logs it).

The messages (log in email, create-account invitation, email-change verification, change notice, account deleted, and
the poll invitation and its reminder from `invitationMessage`) are built by `src/email/templates.ts`: one table-based layout with inline styles, a header showing the hosted `/email-brand.png` (TWEAK191: the site
header's logo and CrowdPoll™.vote wordmark in their own colours, written by `devScripts/favicon-ico.ts` from app.js's
header markup, a 702 × 120 px image shown at 234 × 40, alt "CrowdPoll.vote") on white over a band of the site's green
(`email-logo.png`, the figures in the speech bubble, is still written and served, but no message shows it), on a
phone the card the whole width with no side padding (TWEAK193, TWEAK195: a `<style>` media query on `.cp-page`, `.cp-card` and
`.cp-pad`; a mail app without `<style>` keeps the desktop layout),
the site's green, a footer naming `support@crowdpoll.vote`, a plain-text part with the
same content, and every inserted value escaped. `layout()` takes an optional `headingLine2`, which the invitation
uses to put the poll title on its own line under the heading; every other message is unchanged. The create-account
invitation's link is `/create-account?token=…` (`src/auth/createAccountLinks.ts`): a single-use token whose hash is a
`verification` row of its own (`create-account:` identifier, a value that `supersedeLoginLinks` never matches, 15
minutes, the newest per address); `GET /api/auth/create-account/link-info` reads it, and the token form of
`POST /api/auth/create-account` (Origin, token, Terms, rate limit, allowlist) creates the account and logs in through
`mintLoginToken` and `completeSignIn`, as the invitation card does. Bounces and complaints are left to SES's account-level suppression
list; there is no delivery webhook.

```mermaid
sequenceDiagram
  autonumber
  participant B as Requesting browser
  participant S as CrowdPoll
  participant M as Mailbox
  participant O as Other browser
  B->>S: POST /api/auth/request-login-link {email, homepage:""}
  S->>S: honeypot empty, rate limit, issueLoginLink
  S-->>B: 200 + Set-Cookie signin_binding=v (Path=/api/auth, 15 min)
  S->>M: link …/api/auth/verify?token=t&bind=hash(v)
  alt opened in B (cookie matches bind)
    B->>S: GET verify (cookie v)
    S-->>B: 302 / + session_token, signin_binding cleared
  else opened anywhere else
    O->>S: GET verify (no or other cookie)
    S-->>O: 302 /confirm-signin (token not consumed#59; expired → /login?error=invalid-link)
    O->>S: GET /api/auth/link-info?token=t
    S-->>O: {email, requestedAt}
    O->>S: POST /api/auth/confirm-signin (same-origin only)
    S-->>O: {redirect} + session_token
  end
```

Both login paths share `completeSignIn`, which consumes the token through BetterAuth and shapes the session cookie for
stay-logged-in and the shared poll. The binding stores nothing: the link carries `hashToken` of the cookie value, and
`link-info` reads the verification row by the same hash BetterAuth stores, without consuming it, so a mail scanner that
loads the link signs no one in. The confirm route checks `Origin` so another site cannot post a token of its own and sign
a visitor into its account.

### Verification codes

The log in email and the create-account invitation carry a four-character code beside their link
(`specs/20261206-110940-LOGIN-VERIFICATION-CODE`); the emails have no button, the code sits under the heading and the
link is a small last line whose address shows only in the plain-text part (`layout()`'s `code` and `fallback`). `src/auth/loginCodes.ts` keeps one code per browser as a row of
the same `verification` table, no migration:

- **Key and value.** Identifier `login-code:<hashToken(signin_binding)>`; the value is JSON that starts
  `{"loginCode":<address>` (never `{"email":`, which `supersedeLoginLinks` deletes) with `kind` (`login` or `create`),
  `mac`, `tries`, `linkId`, `stay`, `pid` and `tab`, and the row expires with its link. The code itself is never stored,
  logged or put in a URL, subject or preheader: `mac` is HMAC-SHA256 with `ENV_BETTER_AUTH_SECRET` over
  `hashToken(binding) + ":" + code`, compared with `timingSafeEqual`.
- **Shared fate.** `linkId` names the link's own row, the magic-link row (`hashToken(token)`) or the create-account row
  (`create-account:` + hash). A code is valid only while that row exists and is unexpired, so using the link, a newer
  request (which supersedes the link) or the 15 minutes kill the code with no extra code in the link paths; a correct
  code finishes through `mintLoginToken`, whose `supersedeLoginLinks` kills the link.
- **The codes.** A code is a word people can remember while they switch from the mail app to the open page: one of 1,943
  four-letter words, or one of 1,303 three-letter words and acronyms with a digit from 2 to 9 before or after it, 22,791
  codes in all. `generateLoginCode` draws one `crypto.randomInt` over all of them (`loginCodeAt`), so each is equally
  likely. The lists are in `src/auth/loginCodeWords.ts`, without offensive and distressing entries, and never reach the
  browser. A code is shown in upper case and read in either.
- **Issue.** `issueLoginLink` generates the code, supersedes the address's code rows and this
  browser's, and passes it in the magic-link metadata; `sendMagicLink` stores the row before mailing (the minted-token
  path stores none). The no-account branch of `request-login-link` does the same around `issueCreateAccountToken`, and
  now sets `signin_binding` too, so the response does not reveal whether the address is registered; the honeypot sets
  nothing.
- **Check.** `POST /api/auth/verify-code` (native modes, on the terms gate's list): same-origin check, then
  `RATE_LIMITED.verifyCode` (10 checks per client per email window, consumed on every call), then the binding cookie's row
  (`code-expired` when there is none), the code (`checkLoginCode`, below), the allowlist, and the link's own path: delete the row, `mintLoginToken`, `completeSignIn` with the request's
  `stay`, `pid` and `tab`. A `kind: "create"` code for an address still without an account answers
  `{step: "create-account"}` and uses nothing up; sent again with the Terms it goes through `finishCreateAccount`, the
  tail it shares with the create-account link (rate limit, allowlist, use the row up, create the account, record the
  agreement, log in).
- **Limits on wrong codes.** With so few codes, guessing is held back twice, and `checkLoginCode` checks a code and counts
  a wrong one in one transaction, so parallel tries cannot pass a limit.
  - *Per code*: the `ENV_LOGIN_TRY_LIMIT`-th wrong try (default 4) deletes the code's row and answers `code-used-up`; the
    link stays valid.
  - *Per address*: 10 wrong tries in 24 hours, over all codes, browsers and clients, refuse every code for the address,
    the right one included (`address-limited`), so four tries at each of many emails lead nowhere. The times are in one
    more `verification` row, `code-tries:` + an HMAC of the address's email key, which holds no readable address, expires
    24 hours after the newest try and is not cleared by a login. Refused tries add nothing.
  - *At the address limit* a send answers `notice` and the email carries a link but no code, with the same answer whether
    or not the address has an account; the page shows the notice in place of the boxes. The link always works, so nobody
    can lock another person out by entering wrong codes.
- **Restore.** `GET /api/auth/verify-code/pending` answers `{email}` while the cookie's row is valid and the address is
  under its limit. The Log in card and
  the Create Account page (`loginCard.js`, `createAccountCard.js`) ask it before `HumanCheck.gate`, so a reloaded page,
  or a phone that switched to its mail app and back, shows the address and the code boxes again without a second human
  check; Send again from there goes through the gate as any send. Both pages draw the boxes and the Create Account step
  with the shared `codeEntry.js` (one input over six presentational boxes, `autocomplete="one-time-code"`).

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser (Log in card)
  participant S as CrowdPoll
  participant D as verification table
  participant M as Mailbox
  B->>S: GET /api/auth/verify-code/pending
  S-->>B: 404 (no code waiting): the human check, then the card
  B->>S: POST /api/auth/request-login-link {email} (Send one-time Login Code)
  S->>D: supersede the address's links and codes
  S->>D: magic-link row hash(t)#59; code row login-code:hash(v) {mac, linkId: hash(t)}
  S-->>B: 200 + Set-Cookie signin_binding=v
  S->>M: code 7CAT and link …/api/auth/verify?token=t&bind=hash(v)
  B->>B: four boxes under the Email address, Send again
  B->>S: POST /api/auth/verify-code {code} (cookie v, same Origin)
  S->>D: code row valid? link row hash(t) still there? address under its limit? mac matches?
  S->>D: delete the code row#59; mintLoginToken supersedes hash(t)
  S-->>B: {redirect} + session_token, signin_binding cleared
```

The create-account, request-login-link and email-change routes check a hidden `homepage` field first: when it is filled
they answer as on success, send nothing and leave the rate limit untouched. Create-account and email change compare
addresses by `emailKey` (`src/auth/emailKey.ts`, plus-tag dropped, Gmail dots removed), one SQL expression applied to both
sides and backed by the non-unique expression index of migration `008-email-key`; login requests still match exactly,
and existing accounts that share a key keep working.

**Pre-launch allowlist.** While `ENV_ALLOWED_EMAILS` is set, `isAllowed` (`src/auth/allowlist.ts`) admits only the listed
addresses, compared by `emailKeyOf` (the TypeScript twin of `emailKey`), and the `ENV_ADMINS` addresses.
`loadConfig` reads the list into `config.allowlist`: the email keys of plain addresses, and each entry holding `*` compiled
once to an anchored expression (`*` → `[^@]*`, everything else literal). `isAllowed` tries the administrators, then the
keys, then the patterns against the address's email key; every check below goes through it, so patterns reach them all. Create-account,
request-login-link and email change check it after the honeypot, validation and rate limit, and answer `403
{ error, code: "not-launched" }` without creating or sending anything; verify and confirm-signin check the link's address
before `completeSignIn`, so a refused link is not consumed; the email-change link checks the new address before applying
it. BetterAuth's `user.create.before` and `session.create.before` hooks refuse an unlisted address too, which covers the
provider logins, whose refusals land on `/login?error=not-launched` (`onAPIError.errorURL`). Existing sessions are untouched.
Unset or empty, the list is off and every path behaves as before.

## Social login

`ENV_SIGNIN_METHOD` is `native`, `oauth` or `both`; `loadConfig` derives `nativeSignin` and `oauthSignin`, which every
check uses (`nativeOnly` in `api.ts`, the `/create-account` and `/confirm-signin` guards, `/api/config`). The enabled
providers (`config.oauthProviders`, in the order Google, Apple, Microsoft, Amazon) are those whose `ENV_OAUTH_*` values
are all set. BetterAuth's `baseURL` and only trusted origin is `ENV_PUBLIC_ORIGIN`, so every redirect address is fixed.

- **Routes.** `server.ts` mounts `toNodeHandler(auth)` for exactly `POST /api/auth/sign-in/social`,
  `GET|POST /api/auth/callback/:provider`, `POST /api/auth/sign-in/oauth2` and `GET /api/auth/oauth2/callback/:providerId`,
  before the JSON parser; every other `/api/auth/*` path stays CrowdPoll's. Google, Apple and Microsoft are
  BetterAuth `socialProviders` (Microsoft with `tenantId: "common"`, no photo); Amazon is a `genericOAuth` entry whose
  `getUserInfo` reads `https://api.amazon.com/user/profile`. BetterAuth allows three login starts per address per
  10 seconds.
- **Linking.** Each provider's `mapProfileToUser` swaps the provider's address for an existing account's stored address
  when their `emailKey` matches, so BetterAuth's exact lookup links the provider to that account. No provider is
  "trusted": BetterAuth links only when the provider reports the address verified (a personal Microsoft account counts
  as verified) and the local account has logged in before; otherwise `/login?error=account_not_linked`. A link is keyed by
  the provider's user id, so it survives an email change; the stored name and address are never overwritten. Deleting an
  account deletes its `account` rows by cascade.
- **New accounts** go through `user.create.before` like any other (allowlist, user name, default avatar, the provider's
  picture discarded) and start without agreement, so the terms gate asks for it on the first page.
- **Apple.** `src/auth/appleSecret.ts` signs the client secret (ES256 JWT, 180 days) with `node:crypto`;
  `startAppleSecretRefresh` re-signs it every 30 days into the provider's options object, which BetterAuth reads at each
  code exchange. Apple's `form_post` callback is answered with a redirect to the same address as a `GET`, so the
  `SameSite=Lax` state cookie is sent. `pages.ts` serves `/.well-known/apple-developer-domain-association.txt` from
  `src/public/.well-known/` (static serving skips dot-folders).
- **Refusals** redirect to `/login?error=<code>` (`onAPIError.errorURL`); the Login card maps `not-launched`,
  `access_denied`, `account_not_linked` and `email_not_found` to messages and anything else to a generic one. The card
  renders one button per `oauthProviders` entry with the provider's logo from `/oauth/`, with no Terms box (agreement
  is asked for afterwards by the terms gate's Accept Terms card, which greets a first acceptance, `termsFirstAcceptance`
  on `GET /api/me`, and otherwise names what changed, by `termsUpdated` and `privacyUpdated`), and posts to the start route with `callbackURL` `/?signedIn=1` or `/?PID=…&signedIn=1`; in `both` the email form follows a divider.
- **Cookie.** BetterAuth's state cookie is named `oauth_state` (httpOnly, secure, lax, 5 minutes) and listed in the
  Cookie Use table.
- **Stay logged in.** A ticked box adds `additionalData: { staySignedIn: true }` to the provider start, which BetterAuth
  keeps in its OAuth state. The after hook on both callback routes reads it with `getOAuthState`, extends the session row
  and sets `Max-Age` as the emailed link's route does; with the box clear it leaves a browser-session cookie. No cookie or
  address carries the choice.
- **What is shared.** `CardShell.addProviderSharing` writes a sentence under each provider's button on the Login card, and
  `CardShell.addOauthSharing` writes one line under the invitation card's buttons, from the configured providers. `signedIn=1` tells `app.js` to show "Logged in as" as a snackbar (an emailed-link login lands on it too, by `completeSignIn`), and it removes
  the parameter at once; `acceptTermsCard.js` shows the same words itself and takes the parameter out of `next`.
  `showSignInNotice` ends the snackbar with an hourglass, an inline SVG coloured by the M3 tokens; its drain is timed by
  `SIGN_IN_NOTICE_MS` (6 s), passed to `snackbar-m3.css` as `--m3-snackbar-timer`, the same constant that removes it.

### The Google profile picture

Google's `picture` claim is read after the login, and the image is copied, so a page never asks Google for anything.

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as BetterAuth callback
  participant H as after hook (profilePicture.ts)
  participant G as Google's picture host
  participant S as Spaces
  participant P as PostgreSQL
  B->>A: GET /api/auth/callback/google
  A->>P: session and account (fresh idToken)
  A->>H: newSession set
  H->>G: fetch, https only, no redirect, 256 KB, PNG/JPEG/WebP
  H->>S: if the hash differs, put avatars/<random>, public, one day
  H->>P: one transaction: point the user at the key, queue the old key
  A-->>B: the same redirect
  B->>S: load the picture through the CDN
```

- The step has 3 seconds in all, and any failure leaves the account as it was and logs the reason without the address.
- `user.profileAvatar` holds the default path or the key; `avatarUrl` turns it into the CDN address for `GET` and
  `PATCH /api/me`. There is no route for the image, and the bucket cannot be listed.
- Every path that stops using an object (a new picture, a deleted account) queues its key in `avatar_removals` in the same
  transaction; the avatar removal sweep deletes the object, then the row, and retries on failure. The one-day
  `Cache-Control` bounds how long a deleted picture stays reachable through the CDN.

## Privacy, Terms and account deletion

- **The documents** are static pages, `privacy.html` and `terms.html`, served at `/privacy` and `/terms` to everyone.
  Both print `TERMS_VERSION` (`src/legal/version.ts`), which `/api/config` also sends. `app.js` appends the footer to
  every page; the cookie banner links to `/privacy#cookies`.
- **Agreement**: create-account refuses a request without `acceptedTerms` and the current `termsVersion` (`400
  terms-required`, before the rate limit) and stamps `terms_version` / `terms_accepted_at`. The terms gate
  (`src/legal/termsGate.ts`), mounted before every router, lets requests without a session cookie through at once; for an
  account whose `terms_version` is not current, `/api/*` answers `403 terms-required` except accept-terms, logout,
  `GET /api/me`, `GET /api/config` and the login and link routes, and page routes redirect to
  `/accept-terms?next=…`. `POST /api/legal/accept-terms` (same-origin only) records the agreement and drops the cached
  sessions. A provider login creates the account without agreement and the gate stops it until it accepts.
- **Deletion** (`DELETE /api/me`, same-origin, `{ confirm: "DELETE" }`, `src/legal/deleteAccount.ts`) runs in one
  transaction: the user's own polls are deleted with their history and device events (and queued for removal from the search index), the user's device events are deleted, their
  votes on other polls are rewritten to a per-poll `deleted-<uuid>@deleted.invalid` and "Deleted user" (counts unchanged;
  the Who voted report shows "Deleted user"), their invitations (by email key, with their invitation history), bookmarks, `user_polls` and login links are deleted,
  bans are kept, and the user row goes, taking sessions with it. The address is added to `deleted-accounts` first and
  removed again if the transaction fails; afterwards the cached sessions, rosters and counters are dropped and the
  "account deleted" notice is sent. The account's beta-tester recordings, if any store exists, are then removed.
- **Fonts** are served by CrowdPoll from `src/public/fonts/` (`/fonts/fonts.css`, which the page rewrite leaves on the
  instance); no page loads anything from another origin. `maskIp` masks the IP in the rate-limit and abuse log lines.
- **"Ever voted"** (which freezes a poll's fields) reads `polls.ever_voted`, set by every `vote_history` insert, so
  the retention sweep can drop old history partitions.

## Beta-tester recording

A build switch, not a site setting: `ENV_VERBOSE_TEST_LOGGING=true` at build time makes `buildAssets`
(`devScripts/assetTransform.ts`) copy `src/testRecording/client/testRecorder.js` (its `__BUILD_VERSION__` stamped with
the package version and build time) and `@rrweb/record`'s UMD bundle, as `rrwebRecord.js` (minified, not obfuscated),
into `dist/public`, and insert `<script src="/testRecorder.js"></script>` as the first child of every page's
`<head>`. With the switch off or unset the output is byte for byte what it was; the recorder never lives in
`src/public`.

```mermaid
sequenceDiagram
  participant P as Page (tester)
  participant R as testRecorder.js
  participant S as Web instance
  participant B as Spaces recordings/
  P->>S: GET /api/me
  S-->>P: { …, testRecording: { rrwebUrl } } (testers only)
  R->>R: reads the page's own answer (a clone)
  R->>S: GET rrwebUrl (fingerprinted asset)
  loop every 5 s, or at 256 kB
    R->>S: POST /api/test-recordings (x-ndjson: {visit, seq} + events)
    S->>B: PUT recordings/<account>/<visit>/<seq>.jsonl (private)
    S-->>R: 204
  end
  R->>S: pagehide: sendBeacon text/plain parts of ≤ 60 kB
```

- **Active** means the switch is on and the build's manifest lists `/testRecorder.js` (`src/testRecording/activation.ts`).
  Only then is `POST /api/test-recordings` (`src/testRecording/router.ts`) mounted, after `shedOther`, and only then
  does `GET /api/me` add `testRecording.rrwebUrl` for an address in `ENV_TEST_LOGGING_EMAILS`. The start-up log has
  one `[test-recording]` line: available (with the tester count and the store), off, or the mismatch of a switch that is
  on with a build that has no recorder.
- **The recorder** is an IIFE with no global. It wraps `fetch` (keeping the original for its own sends),
  `pushState` and `replaceState`, and listens for `error`, `unhandledrejection` and `popstate`; it changes nothing
  the page's scripts see. For a non-tester it loads and sends nothing. Masking (all text, inputs, anything that looks like
  an address, email fields and one-time codes) and address cleaning (path plus `tab`, `q`, `pid`) happen in the
  browser; named moments are rrweb custom events derived from the page's own requests, clicks and alerts. It pauses while
  hidden or after 30 minutes idle and resumes with a fresh full snapshot.
- **The route** answers 401 without a session, 404 for a non-tester, 400 for a malformed batch, 413 over 2 MB and 429
  past 60 batches (one more per second, `test-rec:<account>` token bucket); it is allowed before the Terms are accepted.
  For batch 0 the server writes `account` and `emailDigest` (`sha256(emailKey)`, 16 hex) into the context line,
  never trusting the page. A store failure still answers 204 and is counted in one log line a minute; nothing else is
  logged.
- **The store** (`src/testRecording/store.ts`): private Spaces objects under `recordings/` (metadata `received-at`,
  `account`), or on a development machine without Spaces the git-ignored `.recordings/` folder, which is refused in
  production. It is created whenever Spaces is configured, or locally when the switch is on or the folder exists, so
  retention and account deletion keep working after recording is switched off. There is no database table.
- **Retention**: the daily `recordingRetentionSweep` (lock 14) removes objects older than 90 days and, on Spaces only,
  those of account ids no longer in `user` (the local folder also holds downloads from production). `DELETE /api/me`
  removes `recordings/<id>/` after the account is deleted; on failure it logs a count and leaves the rest to the sweep.
- **The dev tool** `devScripts/recordings.ts` (`npm run recordings -- list | play | delete`) reads production Spaces
  when `ENV_SPACES_*` are set in the developer's shell, else `.recordings/`; it groups visits into sittings (less than
  30 minutes apart), downloads and joins a visit's parts by sequence, and serves a replay page with `rrweb-player`
  (copied from `node_modules`) on `127.0.0.1`. Nothing of it is deployed.

## Human check before login

- **Where it runs**: FCaptcha's standalone server is a second App Platform service, `fcaptcha` (`fcaptcha-server/`,
  `@webdecoy/fcaptcha` and `@webdecoy/fcaptcha-client` pinned at 1.46.1; `start.js` points it at the client package's
  widget and calls its `start()`). Ingress routes `/fcaptcha/*` to it with the prefix removed, so the widget script
  (`/fcaptcha/fcaptcha.js`) and its challenge and verify calls are same-origin; no page talks to a third party. Its
  challenges and spent tokens live in Valkey database 1, shared by its instances. On a local run (`ENV_PUBLIC_ORIGIN` on
  `localhost`, check on) there is no ingress, so `src/routes/fcaptchaDevProxy.ts` forwards `/fcaptcha/*` to
  `ENV_FCAPTCHA_URL` with the prefix removed; on any other origin it is not mounted.
- **In the browser**: `humanCheck.js` (`window.HumanCheck`) stands in front of the login, create-account (address form
  only) and invitation cards. When `/api/config` carries `humanCheck`, `gate` mounts a "Vote protection" card
  (`CardShell`, `human-check-m3.css`), loads the widget once, points it at `/fcaptcha` with `FCaptcha.configure` (the checkbox
  widget ignores render's `serverUrl`) and draws it with `FCaptcha.render` (checkbox mode, theme `dark` or `light`
  from `<html data-theme>` and redrawn while unticked when it changes, the page as `action`, label "I am not a Bot or AI Agent"; the widget's maker name is removed). On success it keeps the token in a closure and draws the page's
  own card; `headers()` hands it out once as `X-Human-Check`. A `400 challenge-required` answer shows the check again
  with the typed values kept. If the widget has not loaded in 10 s, or fails to, the card is drawn without a token.
- **On the server**: `requireHumanCheck` (`src/auth/humanCheck.ts`) runs first on `request-login-link`
  (`login`), `create-account` without a link token (`create-account`), `invitations/redeem` (`invite`) and BetterAuth's
  `sign-in/social` and `sign-in/oauth2` (any of the three; mounted ahead of the library's handler, reading only the
  header). It posts the token and verify secret to FCaptcha's `/api/token/verify` (3 s timeout) and accepts it when
  FCaptcha vouches for it, its hostname is `ENV_PUBLIC_ORIGIN`'s and its action, when it has one, fits the route — the
  1.46.1 checkbox widget mints passes without an action. Anything else is `400 challenge-required`, logged as
  `[human-check] Refused <route> (<masked ip>)`.
- **Failing open**: a verify call that errors, times out or gets a 5xx, or a request without a pass while
  `/health` does not answer within 1 s, goes on under the route's own limits; `abuse.humanCheckSkipped` grows and
  `/healthz` reports it. A pass FCaptcha refuses is refused whatever its health.
- **Client address**: `clientAddressOf` reads App Platform's `do-connecting-ip`, else `req.ip`. It is logged masked and
  not yet sent to FCaptcha (`bindToClientAddress`), so passes are not bound to an address until the header is confirmed
  on a deployed app.

## Search engines

- `src/routes/seo.ts`, mounted after shedding and before the page routes, serves `/robots.txt`, `/sitemap.xml` and
  `/sitemap-<n>.xml`, and `/poll/:pid`.
- **Indexable polls** are decided once, in `src/polls/access.ts` (`isIndexable`, `indexablePolls`): public, and OPEN or
  CLOSED, or EDITING from one of those. The sitemap is one query on `polls`, cached 5 minutes under `seo:sitemap`
  (and `seo:sitemap:<n>` per part above 50,000 addresses); `lastmod` is `closed_at`, else `launched_at`.
- **The poll page**: for a guest and an indexable poll, `renderPollPage` (`src/seo/pollPage.ts`) serves `index.html`
  with the poll's title, description, canonical, Open Graph and JSON-LD `Question` tags, `data-poll-page` on `<body>`
  and an escaped `#poll-summary` at the start of `<main>` (the rendered notes after the subtitle), with the published percentages from the live counters. In
  the browser, `tabs.js` opens Trending, fetches `GET /api/polls/:pid/card` (guest, shed as refresh), mounts and
  maximizes the card and removes the summary. A logged-in visitor is redirected to `/?PID=<pid>`; a guest opening
  `/?PID=` for an indexable poll is redirected to `/poll/<pid>`, and for any other poll to log in as before. Anything
  not indexable is `404 Not found`, the same answer as an unknown id.
- **Head tags**: `sendPage(…, canonicalPath)` adds the canonical link to `/`, `/privacy` and `/terms`; those pages carry
  descriptions, and the login, account and admin pages carry `noindex`.
- **Link previews**: `GET /login?PID=<pid>` for a guest and an open or closed poll, public or private (`isOpenOrClosed`
  in `access.ts`, the state rule of `isIndexable`), is rendered by `renderLoginPage` (`src/seo/loginPage.ts`) with
  `previewHeadTags` from `pollPage.ts`, the builder the poll page shares: `<title>` is `<poll title> · CrowdPoll`; the
  description is the subtitle, a dash (` - `), then `notesPlainText` of the message `previewMessageOf(row)` picks for the
  poll's sharing mode — nothing for a public poll, `invitation_message` for *Invitation Only*, else
  `link_preview_message` (migration 021, 100 characters, `LINK_PREVIEW_MESSAGE_MAX`, a twin of `invitation_message`
  in screening, `pending_update`, Duplicate and the admin payloads) — always the approved column, never
  `pending_update`; each part has every run of white space, line breaks included, collapsed to one space, so the
  description is one line; whichever part exists, or `config.defaultLinkPreviewMessage`
  (`ENV_DEFAULT_LINK_PREVIEW_MESSAGE`, default `You have been invited to vote in this poll.`) when neither does; cut to
  300 characters with the ellipsis inside (`LINK_PREVIEW_DESCRIPTION_MAX`). `/poll/:pid` keeps its own
  `Vote and see live results: <title>` fallback. `og:url` is the shared link `/?PID=<pid>`, never `/login`; no canonical
  link or JSON-LD; `Cache-Control: no-cache` with Express's weak ETag. Every other PID, or none, gets
  `sendPage("login.html")` as before. There is no landing page and no user-agent detection: the preview fetchers of
  Google Messages, WhatsApp (`facebookexternalhit`) and iMessage send no cookies, run no script and follow the `302` a
  guest's `/?PID=` already answers, so the page they already reach gains the tags, and a person who taps the link sees
  the login page as before. Meta's server-side crawler (Facebook Messenger, Instagram) obeys `robots.txt`, so
  `ROBOTS` in `seo.ts` adds a second group, `User-agent: facebookexternalhit` and `User-agent: meta-externalfetcher`,
  with `Allow: /login` and the same disallows as `*`, which keeps `Disallow: /login` for search engines (the login page
  also carries `noindex`); `meta-externalagent`, Meta's training crawler, is not named and stays under `*`. Both preview
  pages emit, after `og:url`, the brand image from `OG_IMAGE` in `pollPage.ts`: `og:image` `<origin>/og-image.png`,
  `og:image:width` 1200, `og:image:height` 630, `og:image:type` `image/png` (`twitter:card` stays `summary`).
  `src/public/og-image.png` is committed and served by `express.static` like `email-logo.png`; `devScripts/favicon-ico.ts`
  renders it as its third output, `src/public/og-logo.svg` (the header's brand logo with its speech bubble, kept as
  a standalone master under the favicon's file rules) centred 480 px tall on white, screenshotted by the headless
  browser at 1200 × 630, and refuses a file over 300 KB. Logged as `[login] Poll preview rendered: <pid>`, pid only.

## Site icon

The site icon is two static files in `src/public/`, served like every other asset; no route serves them.
`favicon.svg` is the master drawing: the two figures of the header's brand logo, without its speech
bubble, on a transparent square. `favicon.ico` holds the same mark as 16, 32 and 48 px PNG images for
browsers that do not read SVG icons. Each of the seven pages links both, the SVG first, so a browser that
understands it never uses the ICO.

```mermaid
flowchart LR
  Svg["src/public/favicon.svg"] -->|"npx tsx devScripts/favicon-ico.ts<br/>(by hand, headless Edge)"| Ico["src/public/favicon.ico<br/>16, 32, 48 px PNG"]
  Svg --> Build["build-assets.ts<br/>fingerprinted copies"]
  Ico --> Build
  Build --> Pages["assets.ts rewrites the pages'<br/>&lt;link rel=icon&gt; hrefs"]
  Build --> Publish["publish-assets.ts<br/>Spaces + CDN"]
  Ico --> Root["express.static<br/>GET /favicon.ico"]
```

`build-assets.ts` fingerprints both files, `assets.ts` rewrites the pages' links to the immutable copies
(or the CDN), and `publish-assets.ts` uploads them with the other assets. The bare `/favicon.ico` that
browsers request for responses without links (JSON errors, plain-text `Not found`, the prototypes) is
answered by `express.static` from the un-fingerprinted copy, with an ETag.

`devScripts/favicon-ico.ts` is a hand-run developer script, like the file manifest script, and not part
of `npm run build`. It renders the SVG at each size with a headless Chromium-based browser
(`FAVICON_BROWSER`, or Microsoft Edge's install path), checks each PNG's size, and writes the ICO
container itself, so it needs no image library. A browser that is missing, fails, runs past 30 s or
writes no screenshot stops it with a `[favicon]` message before the ICO is touched. It also writes `email-logo.png`,
the logo of the email layout, from `og-logo.svg` (the speech bubble included) rather than `favicon.svg`: a 56 px window
at 3× scale, so 168 × 168 px on a transparent background. It refuses, before writing, a render of another size, one
that is not an 8-bit RGBA PNG, or one whose top-left pixel is not transparent (`topLeftAlpha` inflates the first
scanline with `node:zlib`, so the script still needs no image library). It also writes `email-brand.png`, the emails' header (TWEAK191): the header's
`brand-logo` and `brand-wordmark` SVGs, sliced from app.js, laid out as the header does (40 px and 36.5 px tall, 6 px
apart) in a 234 × 40 window at 3×, refused at another size or on an opaque background. The emails keep the address
`<ENV_EMAIL_ASSET_ORIGIN>/email-brand.png`, so recipients, development mail included, see a new drawing once
`npm run deploy` serves it; a mail proxy's cached copy may lag.
It is rerun, and the files committed together, whenever the drawing changes.

## Client code transformation

`npm run build` does not release the client files as they are written. `devScripts/build-assets.ts` calls
`buildAssets` in `devScripts/assetTransform.ts`, which copies `src/public` to `dist/public`, transforms the site's
own scripts, style sheets and pages in that copy, and only then fingerprints the files, so the plain copy
(`dist/public/<name>`) and the fingerprinted copy (`dist/public/assets/<hash>/<name>`) are the same transformed
bytes and the hash is of what a browser receives. `src/public/`, `npm run dev` and `npm test` are untouched, and
no file under `src/` knows the transformation exists.

```mermaid
flowchart TD
  Src["src/public"] --> Switch{"ENV_OBFUSCATE_ASSETS"}
  Switch -- "any other value" --> Stop["message, exit code 1,<br/>nothing written"]
  Switch -- "off" --> Copy["copy as written"]
  Switch -- "on or unset" --> Tools["load the build tools<br/>(a missing one stops the build)"]
  Tools --> Transform["top-level .js: shorten, then strings into an encoded table<br/>top-level .css: shorten<br/>top-level .html: remove comments and spacing<br/>everything else: copy"]
  Transform --> Own["checks on the transformed files:<br/>none equals its source, compressed total not larger"]
  Own --> Print["fingerprint from the bytes in dist/public"]
  Copy --> Print
  Print --> Both["checks on every build:<br/>each script compiles, each page reference is in the manifest"]
  Both -- "a check fails" --> Remove["dist/public removed, exit code 1"]
  Both --> Out["dist/public/&lt;name&gt; and dist/public/assets/&lt;hash&gt;/&lt;name&gt;,<br/>asset-manifest.json"]
  Transform -. "--source-maps" .-> Maps["dist-maps/&lt;name&gt;.js.map<br/>(git-ignored, never published)"]
```

**What is transformed.** Only the top-level `.js`, `.css` and `.html` files of `src/public`: 36 scripts, 35 sheets
and 12 pages. Images, icons, and everything under `vendor/`, `oauth/` and `fonts/` are copied byte for byte.

**The tools and their settings.** Four development dependencies at exact versions; none is installed for the
running site by this feature, and the running site never loads one.

| Tool | Version | Does |
|---|---|---|
| `esbuild` | 0.28.2 | Shortens scripts (`minify`, `target: "es2020"`, no legal comments) and sheets (`minify`). Used through `transform`, with no bundling, so top-level names are kept |
| `javascript-obfuscator` | 5.10.1 | Moves each script's strings into one base64-encoded table with a decoder (`stringArray`, `stringArrayThreshold: 1`, `stringArrayEncoding: ["base64"]`, `simplify`, `compact`, `identifierNamesGenerator: "mangled"`, `target: "browser-no-eval"`, `seed: 1`, `identifiersPrefix` per script). Every other transformation is written out as off |
| `html-minifier-terser` | 7.2.0 | Removes comments and collapses spacing in pages (`collapseWhitespace`, `conservativeCollapse`, `removeComments`, `keepClosingSlash`); attribute quotes and optional tags are kept |
| `@jridgewell/remapping` | 2.3.5 | Joins the two script stages' source maps, only when maps are asked for |

**Names.** The scripts are classic scripts sharing one global scope, so no top-level, global or property name is
renamed (`renameGlobals` and `renameProperties` are off). The decoder adds two global functions to each script;
they are named after the script (`_pollCard_a`, `_pollCard_b`) by `decoderPrefix`, because a name shared by two
scripts would make the later one answer the earlier one's lookups with its own strings. Two scripts whose names
would give the same prefix (`a-b.js` and `a_b.js`) stop the build.

**The language level** is pinned at ES2020, which is what the source uses; a test fails when a script starts to
use newer syntax, so the level is raised on purpose. No built script creates code from text.

**The checks that stop a build.** Each prints its cause, removes `dist/public` and ends the build with exit code
1, so `npm run publish-assets` never runs and nothing is released:

1. a file in scope cannot be transformed, or equals its source afterwards (an empty file is excused);
2. the gzip total of the files in scope is larger after than before;
3. a built script does not compile;
4. a page refers to a top-level asset that is not in the manifest.

The last two also run on a readable build. The build prints
`[build] compressed size: 278434 → 260096 bytes (-6.6%)` (the figures of 2026-11-18).

**The switch.** `ENV_OBFUSCATE_ASSETS` is read by the build only: unset or `on` transforms, `off` copies the files
as written, any other value stops the build before anything is written. It is not part of `loadConfig`. With it
off no build tool is loaded. To release readable files, set it to `off` in the web component's settings in
`infra/app.tf` and run `npm run deploy`; remove the line and deploy again to restore.

**What it does and does not do.** The transformation deters casual reading and copying: comments are gone, inner
names are single letters, and no message text is visible in place. It does not prevent reading. A browser must
be able to run the code, so anyone can run it too, and public tools put a string table back in seconds. Nothing
private belongs in a client file, and every access rule stays on the server.

**Lighter scripts.** `LIGHTER_SCRIPTS` in `devScripts/assetTransform.ts` names scripts that are shortened only,
for when the size or the speed limit requires it. It is empty. `app.js` is the one large script the string table
makes larger, since it holds the logo's path data, and is the first candidate if the total approaches the limit.

**Tracing a production error.** Check out the released commit and run `npm run build -- --source-maps`. The
build is repeatable, so the scripts are the released ones byte for byte, and `dist-maps/<name>.js.map` maps each
back to `src/public/<name>`. Open the script in the browser's developer tools and attach the local map
("Add source map"). Each map holds its script's source text, so no other file is needed. The maps are git-ignored, are never written under `dist/public`, and a build without the flag
removes them.

**Tests.** `tests/build-assets.test.ts` builds a fixture folder and `src/public` into temporary folders and
checks the rules above. `npm run test:built` builds, then runs the `tests/client-*.test.ts` suites against
`dist/public` (`tests/helpers/browser.ts` takes its folder from `TEST_PUBLIC_DIR`); it is run by hand before a
release, and the release build runs no tests.

## Testing

Every suite runs on an embedded PostgreSQL started once per test run, with a fresh database
per suite and the in-process cache; the home page and the admin search form are exercised in
jsdom against the real routes. An `EXPLAIN` guard fails on any sequential scan of `polls` in a
listing, search pass or admin filter combination; a write-ownership test fails on any write of
the row counters outside the flush and the reconcile; a cache-outage test asserts no fallback
to PostgreSQL for floors, budgets, counters or votes. Load tests for a deployed fleet live in
`devScripts/load/`.
