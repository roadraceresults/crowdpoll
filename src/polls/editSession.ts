import { deletePoll, updatePoll, type Poll, type PollState, type StoreDeps } from "./store.js";

/** Ending an editing session clears every session field. */
export const CLEAR_SESSION = {
  pollStateBeforeEditUpdate: null,
  pollEditUpdateHeartbeatTimestamp: null,
  pollEditUpdateClientGUID: null
} as const;

export type SessionEnd = { discarded: true } | { discarded: false; pollState: PollState };

/** Whether the poll was created and has never been saved: nothing of its creator's is in it yet. */
function neverSaved(poll: Poll): boolean {
  return (poll.pollStateBeforeEditUpdate ?? "INITIALIZED") === "INITIALIZED" && poll.setupStepsSeen === null;
}

/**
 * Ends the editing session `poll` is in without saving. A poll that was never saved is deleted, so an abandoned
 * "create" leaves nothing behind; any other poll returns to the state it held before the edit.
 * Answers null when the session had already ended or passed to another client.
 */
export async function releaseOrDiscard(store: StoreDeps, poll: Poll): Promise<SessionEnd | null> {
  if (neverSaved(poll)) {
    await deletePoll(store, poll._id);
    console.log(`[admin] Discarded poll ${poll._id}: it was never saved`);
    return { discarded: true };
  }
  const pollState = poll.pollStateBeforeEditUpdate ?? "INITIALIZED";
  const released = await updatePoll(
    store,
    poll._id,
    { pollState, ...CLEAR_SESSION },
    { pollEditUpdateClientGUID: poll.pollEditUpdateClientGUID }
  );
  return released ? { discarded: false, pollState } : null;
}
