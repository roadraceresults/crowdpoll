/*
  VOTE CLIENT — one vote path on the browser side. A vote is answered with the
  poll's live counts and the voter's choices, which the owning tab applies at
  once; every Vote button honours the vote floor the response hands back; a vote
  refused for load (429/503) stays pending and is retried once after the wait.
*/
(function () {
  "use strict";

  // TWEAK178: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  const QUEUED_NOTICE = "Your vote will be cast ASAP.";
  const RETRY_MESSAGE = "Your vote could not be recorded. Please try again.";
  let nextAllowedAt = 0;

  function canVote() {
    return Date.now() >= nextAllowedAt;
  }

  function holdOff(ms) {
    nextAllowedAt = Math.max(nextAllowedAt, Date.now() + ms);
  }

  async function post(pid, choiceIds) {
    const res = await fetch("/api/polls/" + encodeURIComponent(pid) + "/vote", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...window.DeviceEvidence?.headers() },
      body: JSON.stringify({ choiceIds: choiceIds })
    });
    const body = await res.json().catch(() => ({}));
    return { status: res.status, body: body };
  }

  /*
    Resolves to { ok: true, outcome } after the vote was accepted, or
    { ok: false, status, error, code } after a definitive refusal; a 429/503 is
    retried once after retryAfterMs (+ jitter on 503) before it counts as a refusal.
  */
  async function submit(pid, choiceIds) {
    let attempt;
    try {
      attempt = await post(pid, choiceIds);
    } catch {
      return { ok: false, status: 0, error: "Your vote could not be sent. Check your connection and try again." };
    }
    if (attempt.status === 429 || attempt.status === 503) {
      const wait = (attempt.body.retryAfterMs || 2000) + (attempt.status === 503 ? Math.floor(Math.random() * 1000) : 0);
      holdOff(wait);
      await new Promise((resolve) => setTimeout(resolve, wait));
      try {
        attempt = await post(pid, choiceIds);
      } catch {
        return { ok: false, status: 0, error: RETRY_MESSAGE };
      }
      if (attempt.status === 429 || attempt.status === 503) return { ok: false, status: attempt.status, error: RETRY_MESSAGE };
    }
    if (attempt.status !== 200) {
      return { ok: false, status: attempt.status, error: attempt.body.error || RETRY_MESSAGE, code: attempt.body.code };
    }
    holdOff(attempt.body.nextRefreshMs || 0);
    return { ok: true, outcome: attempt.body };
  }

  const waiting = [];
  let draining = false;
  let inFlight = 0;

  async function drain() {
    if (draining) return;
    draining = true;
    while (waiting.length > 0) {
      while (!canVote()) await new Promise((resolve) => setTimeout(resolve, nextAllowedAt - Date.now()));
      const entry = waiting.shift();
      inFlight = 1;
      const result = await submit(entry.pid, entry.choiceIds);
      inFlight = 0;
      entry.resolve(result);
    }
    draining = false;
  }

  /*
    Resolves as submit does, once the vote has been sent. Votes are sent one at a time, each after the vote floor
    the last answer set, in the order made; a later vote for a poll still waiting takes its place, and the earlier
    one resolves { ok: false, replaced: true }.
  */
  function enqueue(pid, choiceIds) {
    return new Promise((resolve) => {
      const entry = { pid: pid, choiceIds: choiceIds, resolve: resolve };
      const at = waiting.findIndex((held) => held.pid === pid);
      if (at === -1) waiting.push(entry);
      else waiting.splice(at, 1, entry)[0].resolve({ ok: false, replaced: true });
      drain();
    });
  }

  window.VoteClient = {
    submit: submit,
    enqueue: enqueue,
    pending: () => waiting.length + inFlight,
    canVote: canVote,
    nextAllowedAt: () => nextAllowedAt,
    QUEUED_NOTICE: QUEUED_NOTICE
  };
})();
