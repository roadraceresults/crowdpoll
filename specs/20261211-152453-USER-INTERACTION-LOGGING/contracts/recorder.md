# Recorder Contract: `testRecorder.js`

The page side of the feature. It exists only in a build made with `ENV_VERBOSE_TEST_LOGGING=true`, as the first child of
every page's `<head>` (research R2). Each item is checked by `tests/client-test-recorder.test.ts` unless noted.

## C1 — Presence and isolation

- It is a classic, synchronous script, so it runs before any page script.
- It defines no global other than its own closure.
- It writes no cookie and no storage key, prints nothing to the console, and calls no page script.
- No page script refers to it (checked by `build-assets.test.ts`).

## C2 — Pass-through wrappers

- `window.fetch` is wrapped. Every call is passed through unchanged, with the same arguments, result and rejection.
- `history.pushState` / `replaceState` are wrapped the same way.
- An exception inside the recorder's own observation is swallowed, so the page never sees it.
- The recorder's own batches are sent with the original `fetch`, saved before wrapping, so they are never observed: a
  refused or failed send to `/api/test-recordings` produces no `request_failed` or other moment.

## C3 — Deciding to record

- The recorder reads the page's own `GET /api/me` answer from a clone.
- If the page has made no such call within 3 s of `load`, the recorder calls it once itself.
- Recording starts only if the answer has `testRecording.rrwebUrl`. The recorder then adds
  `<script src=rrwebUrl>` and starts once `rrwebRecord` is defined.
- Otherwise it loads nothing and sends nothing, ever, on that page load.

## C4 — Recording options

```js
rrwebRecord.record({
  emit, recordCanvas: false, collectFonts: false, inlineImages: false,
  sampling: { mousemove: 50 },
  maskInputOptions: { text: true, textarea: true, email: true, search: true, tel: true, url: true, number: true },
  maskInputFn, maskTextSelector: "*", maskTextFn
});
```

- **`maskInputFn(text, element)`**: returns `*`s of the same length when `element.type === "email"`, when
  `element.autocomplete === "one-time-code"`, or when `text` contains an email address. Otherwise it returns `text`
  unchanged.
- **`maskTextFn(text)`**: replaces each email address with `•••@•••`.
- **Address cleaning**: every recorded address keeps its path and the query parameters `tab`, `q` and `pid`; any other
  parameter and the fragment are dropped. This applies to Meta events' `href`, the context line and `page_viewed`.

## C5 — Named moments

As listed in `data-model.md`, added with `rrwebRecord.record.addCustomEvent(tag, payload)`:

- Moments are detected from fetch answers, history changes, text in `[role=alert]`, `[role=alertdialog]`,
  `.m3-snackbar[role=status]` and `.profile-snackbar[role=status]` (no other `role=status` element), clicks on
  `#createPollBtn`, `error`/`unhandledrejection`, and the pause logic.
- Poll creation: started on the click of `#createPollBtn`; submitted on a 2xx answer to
  `POST /api/admin/polls/:pid/publish`, never on `POST /api/admin/polls`, which only creates the draft.
- Request and answer bodies are never read, with two exceptions: the `error` field of a refused vote, and the
  `testRecording` field of `/api/me`.

## C6 — Batching and sending

- Events are buffered. A batch is sent every 5 s, or as soon as the buffer passes 256 kB.
- A batch goes as `POST /api/test-recordings` with an NDJSON body (header line `{visit, seq}`, then events).
- `seq` starts at 0 and goes up by 1 per batch. Batch 0 begins with the context line, with `account` and `emailDigest`
  left empty.
- `keepalive: true` is set when the body is under 60 kB.
- A failed or refused send (any non-2xx, any rejection) is dropped without a retry, and nothing changes on the page.

## C7 — Pausing (clarification Q2)

- **Page hidden**: flush, add `recording_paused {reason:"hidden"}`, then stop rrweb.
- **Page visible again**: restart rrweb (a fresh full snapshot), then add `recording_resumed {pausedMs}`.
- **Idle**: 30 minutes with none of `pointerdown`, `keydown`, `wheel`, `touchstart`, `scroll` or `pointermove` pauses
  the same way with `reason:"idle"`. The next such event resumes recording.
- While paused, nothing is recorded or sent.

## C8 — Leaving the page

- On `pagehide`, the buffer is sent with `navigator.sendBeacon`, as `Blob` parts of ≤ 60 kB typed
  `text/plain;charset=UTF-8` (a CORS-safelisted type), each with its own header and `seq`; the body is the same NDJSON.
- An open poll creation that was not submitted adds `poll_creation_abandoned` first.
- A part the browser refuses is dropped.
