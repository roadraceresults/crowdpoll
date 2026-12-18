/**
 * Poll business logic (data-model.md, research.md). Kept apart from
 * `pollsApi.ts` (HTTP) and `store.ts` (data access) per plan.md's layering.
 */
import { randomUUID } from "node:crypto";
import type { RequestHandler, Response } from "express";
import type { AppConfig } from "../config.js";
import { isPaletteColor, normalizeColor } from "./barPalette.js";
import { INVITATION_MESSAGE_MAX, LINK_PREVIEW_MESSAGE_MAX, NOTES_MAX, normalizeNotes } from "./notes.js";
import type { SessionCache } from "../auth/sessionCache.js";
import type {
  Choice,
  ChoiceMode,
  Poll,
  PollSharingMode,
  PollState,
  PollVisibility,
  VoteAnonymity,
  VoteEntry
} from "./store.js";
import {
  DELETABLE_STATES,
  POLL_SHARING_MODES,
  POLL_VISIBILITIES,
  VOTE_ANONYMITIES,
  hasVoteHistory,
  isInvitationOnly,
  isPublicVisibility,
  pollCreatorId,
  type Db
} from "./store.js";

export const TITLE_MAX = 60;
export const SUBTITLE_MAX = 40;
export const CHOICE_LABEL_MAX = 35;
export const EMAIL_MAX = 200;
/** The whole stored keywords value: every keyword plus one comma between each pair. */
export const KEYWORDS_MAX = 200;
const KEYWORD_RE = /^[a-z0-9]+( [a-z0-9]+)*$/;
export const PRIVATE_VOTER_LIMIT_FALLBACK = 100;

export function privateVoterLimit(config?: Pick<AppConfig, "maxPrivatePollVoters">): number {
  return config?.maxPrivatePollVoters ?? PRIVATE_VOTER_LIMIT_FALLBACK;
}

/**
 * The effective voter ceiling: null (unlimited) on a public poll, otherwise the
 * stored limit, or the configured default when the field was left blank.
 */
export function effectiveVoterLimit(
  poll: Pick<Poll, "pollVisibility" | "voterCountLimit">,
  config?: Pick<AppConfig, "maxPrivatePollVoters">
): number | null {
  if (isPublicVisibility(poll.pollVisibility)) return null;
  return poll.voterCountLimit ?? privateVoterLimit(config);
}
const MAX_INVITED = 500;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateEmailList(raw: unknown, label: string): string[] {
  if (!Array.isArray(raw)) {
    throw new AdminError(400, `${label} must be a list of email addresses.`);
  }
  const out: string[] = [];
  for (const entry of raw) {
    const email = typeof entry === "string" ? entry.trim().toLowerCase() : "";
    if (email.length === 0 || email.length > EMAIL_MAX || !EMAIL_RE.test(email)) {
      throw new AdminError(400, `${label} contains an invalid email address.`);
    }
    if (!out.includes(email)) out.push(email);
  }
  if (out.length > MAX_INVITED) {
    throw new AdminError(400, `${label} may hold at most ${MAX_INVITED} addresses.`);
  }
  return out;
}

const SETUP_STEP_COUNT = 5;

export function createDefaultPoll(now: Date = new Date()): Poll {
  void now;
  return {
    _id: randomUUID(),
    title: "",
    subtitle: "",
    notes: "",
    invitationMessage: "",
    linkPreviewMessage: "",
    keywords: "",
    choiceMode: "",

    voteMutability: "Dynamic-Vote Poll",
    pollVisibility: "Public Poll",
    pollSharingMode: "Anyone With The Link",
    voteAnonymity: "Yes",
    voterCountLimit: null, // not applicable while Public Poll (the default visibility)
    pollState: "INITIALIZED",
    createdAt: now,
    startAt: null,
    endAt: null,
    choices: [
      { id: randomUUID(), label: "Choice 1", position: 0 },
      { id: randomUUID(), label: "Choice 2", position: 1 }
    ],
    invitedVoterList: [],
    bannedVoterList: [],
    currentVotes: [],
    pollStateBeforeEditUpdate: null,
    pollEditUpdateHeartbeatTimestamp: null,
    pollEditUpdateClientGUID: null,
    pollApprovalTimestamp: null,
    pollAcceptabilityScreeningAttempts: 0,
    pollRejectionReason: null,
    timeZone: null,
    lineGraphEnabled: true,
    pendingUpdate: null,
    pendingRejectionReason: null,
    votersAddChoices: false,
    choicesInEnteredOrder: false,
    setupStepsSeen: []
  };
}

/** The set-up steps seen so far: the stored steps and the ones just sent, 1–5 only, sorted, each once. */
export function mergeStepsSeen(stored: readonly number[] | null, sent: unknown): number[] {
  const steps = new Set<number>(stored ?? []);
  if (Array.isArray(sent)) for (const step of sent) if (Number.isInteger(step)) steps.add(step as number);
  return [...steps].filter((step) => step >= 1 && step <= SETUP_STEP_COUNT).sort((a, b) => a - b);
}

/** The steps 1–5 that are not complete: not among `steps`, or How (4) while the poll has no choice mode. */
export function missingSetupSteps(steps: readonly number[], choiceMode: ChoiceMode): number[] {
  const missing: number[] = [];
  for (let step = 1; step <= SETUP_STEP_COUNT; step++) {
    if (!steps.includes(step) || (step === 4 && choiceMode === "")) missing.push(step);
  }
  return missing;
}

/** Whether every set-up step is complete. */
export function setupComplete(steps: readonly number[], choiceMode: ChoiceMode): boolean {
  return missingSetupSteps(steps, choiceMode).length === 0;
}

export function evaluateSchedule(
  poll: Pick<Poll, "startAt" | "endAt">,
  now: Date = new Date()
): Extract<PollState, "WAITING TO OPEN" | "OPEN" | "CLOSED"> {
  if (poll.startAt && now < poll.startAt) return "WAITING TO OPEN";
  if (poll.endAt && now > poll.endAt) return "CLOSED";
  return "OPEN";
}

export function correctInvertedSchedule(
  poll: Pick<Poll, "startAt" | "endAt">
): { startAt: Date; pollState: PollState } | null {
  if (!poll.startAt || !poll.endAt || poll.startAt <= poll.endAt) return null;
  return { startAt: new Date(poll.endAt.getTime() - 1000), pollState: "CLOSED" };
}

export async function hasEverBeenVotedOn(db: Db, pid: string): Promise<boolean> {
  return hasVoteHistory(db, pid);
}

/** The choice labels a poll is created with. */
export const DEFAULT_CHOICE_LABELS = ["Choice 1", "Choice 2"] as const;
export const DEFAULT_TITLE_RE = /^New Poll \d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;

export function hasDefaultChoices(poll: Pick<Poll, "choices">): boolean {
  const labels = [...poll.choices].sort((a, b) => a.position - b.position).map((c) => c.label);
  return (
    labels.length === DEFAULT_CHOICE_LABELS.length &&
    labels.every((l, i) => l === DEFAULT_CHOICE_LABELS[i])
  );
}

export function isAllDefaults(poll: Pick<Poll, "title" | "subtitle" | "choices">): boolean {
  const everythingDefault =
    (poll.title.trim() === "" || DEFAULT_TITLE_RE.test(poll.title)) && poll.subtitle === "" && hasDefaultChoices(poll);
  return everythingDefault || hasDefaultChoices(poll);
}

export type EditMode = "EDIT" | "UPDATE";

export function editModeFor(
  poll: Pick<Poll, "pollState" | "pendingUpdate">,
  hasEverVoted: boolean
): { mode: EditMode } | { refusal: "LOCKED" | "INELIGIBLE" | "PENDING_REVIEW"; message: string } {
  if (poll.pollState === "EDITING") {
    return {
      refusal: "LOCKED",
      message: "This poll is currently being Set Up. Please try again shortly."
    };
  }
  if (poll.pollState === "AWAITING APPROVAL") {
    return { refusal: "INELIGIBLE", message: "This poll is awaiting approval and cannot be Set Up." };
  }
  if (poll.pollState === "ARCHIVED") {
    return { refusal: "INELIGIBLE", message: "This poll is hidden." };
  }
  if (poll.pendingUpdate) {
    return { refusal: "PENDING_REVIEW", message: "Changes are being reviewed. Try again shortly." };
  }
  return { mode: hasEverVoted ? "UPDATE" : "EDIT" };
}

export interface PollCapabilities {
  canEdit: boolean;
  canUpdate: boolean;
  canOpen: boolean;
  canClose: boolean;
  canArchive: boolean;
  canUnhide: boolean;
  canDelete: boolean;
  canRescreen: boolean;
  canCopyLink: boolean;
}

export const OPENABLE_STATES: readonly PollState[] = ["WAITING TO OPEN", "CLOSED"] as const;
export const CLOSEABLE_STATES: readonly PollState[] = ["WAITING TO OPEN", "OPEN"] as const;

export function capabilitiesFor(
  poll: Pick<
    Poll,
    "pollState" | "pollAcceptabilityScreeningAttempts" | "pendingUpdate"
  >,
  hasEverBeenVotedOn: boolean,
  maxScreeningAttempts: number
): PollCapabilities {
  const mode = editModeFor(poll, hasEverBeenVotedOn);
  return {
    canEdit: "mode" in mode && mode.mode === "EDIT",
    canUpdate: "mode" in mode && mode.mode === "UPDATE",
    canOpen: (OPENABLE_STATES as readonly string[]).includes(poll.pollState),
    canClose: (CLOSEABLE_STATES as readonly string[]).includes(poll.pollState),
    canArchive: poll.pollState === "CLOSED",
    canUnhide: poll.pollState === "ARCHIVED",
    canDelete: (DELETABLE_STATES as readonly string[]).includes(poll.pollState),
    canRescreen:
      poll.pollState === "REJECTED" &&
      poll.pollAcceptabilityScreeningAttempts >= maxScreeningAttempts,
    // An archived poll's link opens nothing, as a deleted poll's, so no Copy control offers it.
    canCopyLink: poll.pollState !== "ARCHIVED"
  };
}

export function canEditPoll(poll: Pick<Poll, "pollState" | "pendingUpdate">, hasEverVoted: boolean): boolean {
  const r = editModeFor(poll, hasEverVoted);
  return "mode" in r && r.mode === "EDIT";
}

export function canUpdatePoll(poll: Pick<Poll, "pollState" | "pendingUpdate">, hasEverVoted: boolean): boolean {
  const r = editModeFor(poll, hasEverVoted);
  return "mode" in r && r.mode === "UPDATE";
}

export interface ChoiceResult {
  id: string;
  label: string;
  position: number;
  count: number;
  pct: number;
}

export interface PollResults {
  choices: ChoiceResult[];
  totalVoted: number;
  totalNotYetVoted: number;
}

export function computeResults(poll: Pick<Poll, "choices" | "currentVotes"> & Partial<Pick<Poll, "choiceMode">>): PollResults {
  const activeChoices = [...poll.choices].sort((a, b) => a.position - b.position);
  const votedEntries = poll.currentVotes.filter((v) => v.choiceIds.length > 0);
  const totalVoted = votedEntries.length;
  const totalNotYetVoted = poll.currentVotes.length - totalVoted;

  const counts = activeChoices.map((c) => votedEntries.filter((v) => v.choiceIds.includes(c.id)).length);
  const share = poll.choiceMode === "Multiple-Choice Poll" ? counts.reduce((sum, n) => sum + n, 0) : totalVoted;

  const choices: ChoiceResult[] = activeChoices.map((c, i) => {
    const count = counts[i]!;
    const pct = share > 0 ? Math.round((count / share) * 100) : 0;
    return { id: c.id, label: c.label, position: c.position, count, pct };
  });

  return { choices, totalVoted, totalNotYetVoted };
}

export function viewerVoteBlock(
  poll: Pick<
    Poll,
    | "pollVisibility"
    | "pollSharingMode"
    | "voterCountLimit"
    | "invitedVoterList"
    | "bannedVoterList"
    | "currentVotes"
  >,
  callerEmail: string,
  isNewVoter: boolean,
  config?: Pick<AppConfig, "maxPrivatePollVoters">
): { status: number; message: string } | null {
  if (poll.bannedVoterList.includes(callerEmail)) {
    return { status: 403, message: "You have been removed from this poll and cannot vote." };
  }
  if (isInvitationOnly(poll) && !poll.invitedVoterList.includes(callerEmail)) {
    return { status: 403, message: "You are not invited to this poll." };
  }
  const limit = effectiveVoterLimit(poll, config);
  if (limit !== null && isNewVoter) {
    const distinctVoters = poll.currentVotes.filter((v) => v.choiceIds.length > 0).length;
    if (distinctVoters >= limit) {
      return { status: 403, message: "This poll has reached its maximum number of votes." };
    }
  }
  return null;
}

export class VoteError extends Error {
  status: number;
  code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function checkViewEligibility(
  poll: Pick<Poll, "pollVisibility" | "pollSharingMode" | "invitedVoterList">,
  callerEmail: string | undefined
): { status: number; error: string } | null {
  if (isPublicVisibility(poll.pollVisibility)) return null;
  if (!callerEmail) {
    return { status: 403, error: "Log in to view this poll." };
  }
  if (isInvitationOnly(poll) && !poll.invitedVoterList.includes(callerEmail)) {
    return { status: 403, error: "You are not invited to this poll." };
  }
  return null;
}

export function validateVoteSubmission(
  poll: Pick<
    Poll,
    | "pollState"
    | "startAt"
    | "endAt"
    | "choiceMode"
    | "voteMutability"
    | "pollVisibility"
    | "pollSharingMode"
    | "voterCountLimit"
    | "invitedVoterList"
    | "bannedVoterList"
    | "currentVotes"
  >,
  callerEmail: string,
  choiceIds: string[],
  existingVote: Pick<VoteEntry, "choiceIds"> | undefined,
  now: Date = new Date(),
  config?: Pick<AppConfig, "maxPrivatePollVoters">
): void {
  void now;
  const isNewVoter = !existingVote || existingVote.choiceIds.length === 0;
  const block = viewerVoteBlock(poll, callerEmail, isNewVoter, config);
  if (block) throw new VoteError(block.status, block.message);
  validateVoteChoicesAndState(poll, choiceIds, !isNewVoter);
}

/**
 * The checks that depend on what was submitted and on the poll's state rather than on
 * who the voter is: shared by the stored-poll validator above and the cache-fed vote
 * path, so both refuse with the same messages.
 */
export function validateVoteChoicesAndState(
  poll: Pick<Poll, "pollState" | "choiceMode" | "voteMutability">,
  choiceIds: string[],
  hasExistingVote: boolean
): void {
  if (poll.choiceMode === "Single-Choice Poll" && choiceIds.length > 1) {
    throw new VoteError(400, "This poll only allows selecting one choice.");
  }
  // The stored state is the only gate. Withholding a poll from public listings does
  // not stop a vote — a voter with the page already open still reaches this endpoint.
  // An EDITING poll is checked first so the client gets the code it retries on.
  if (poll.pollState === "EDITING") {
    throw new VoteError(
      409,
      "This poll is momentarily unavailable for voting. Please try again shortly.",
      "POLL_EDITING"
    );
  }
  if (poll.pollState === "WAITING TO OPEN") {
    throw new VoteError(409, "This poll has not started yet.");
  }
  if (poll.pollState !== "OPEN") {
    throw new VoteError(409, "This poll is not open for voting.");
  }
  if (poll.voteMutability === "Final-Vote Poll" && hasExistingVote) {
    throw new VoteError(409, "You have already voted on this poll and cannot change your vote.");
  }
  // An empty selection is a removal only where a vote can change and one is held.
  if (choiceIds.length === 0 && !(poll.voteMutability === "Dynamic-Vote Poll" && hasExistingVote)) {
    throw new VoteError(400, "Select at least one choice.");
  }
}

export function validatePollFields(
  poll: Poll,
  body: Record<string, unknown>,
  hasEverVoted: boolean,
  now: Date = new Date(),
  config?: Pick<AppConfig, "maxPrivatePollVoters">
): Partial<Poll> {
  const $set: Partial<Poll> = {};
  void now;

  if (body.title !== undefined) {
    $set.title = validateFieldLength(body.title, TITLE_MAX, "Title");
  }
  if (body.subtitle !== undefined) {
    $set.subtitle = validateFieldLength(body.subtitle, SUBTITLE_MAX, "Subtitle");
  }
  if (body.notes !== undefined) {
    $set.notes = normalizeNotes(validateFieldLength(body.notes, NOTES_MAX, "Notes"));
  }
  if (body.invitationMessage !== undefined) {
    $set.invitationMessage = normalizeNotes(
      validateFieldLength(body.invitationMessage, INVITATION_MESSAGE_MAX, "Custom email message")
    );
  }
  if (body.linkPreviewMessage !== undefined) {
    $set.linkPreviewMessage = normalizeNotes(
      validateFieldLength(body.linkPreviewMessage, LINK_PREVIEW_MESSAGE_MAX, "Link preview message")
    );
  }

  if (body.choiceMode !== undefined) {
    if (body.choiceMode !== "Single-Choice Poll" && body.choiceMode !== "Multiple-Choice Poll") {
      throw new AdminError(400, "Invalid choiceMode.");
    }
    if (hasEverVoted && body.choiceMode === "Single-Choice Poll" && poll.choiceMode === "Multiple-Choice Poll") {
      throw new AdminError(409, "choiceMode cannot be changed back to single-choice after the poll has received a vote.");
    }
    // The multi-vote check keeps its original scope: a poll whose votes were all
    // removed by a ban (hasEverVoted=false) may still hold multi-voted choices.
    if (!hasEverVoted && body.choiceMode === "Single-Choice Poll") {
      const anyChoiceMultiVoted = poll.choices.some(
        (c) => poll.currentVotes.filter((v) => v.choiceIds.includes(c.id)).length > 1
      );
      if (anyChoiceMultiVoted) {
        throw new AdminError(409, "Cannot switch to single-choice: a choice already has more than one vote.");
      }
    }
    $set.choiceMode = body.choiceMode;
  }

  if (body.voteMutability !== undefined) {
    if (body.voteMutability !== "Final-Vote Poll" && body.voteMutability !== "Dynamic-Vote Poll") {
      throw new AdminError(400, "Invalid voteMutability.");
    }
    $set.voteMutability = body.voteMutability;
  }

  if (body.pollVisibility !== undefined) {
    if (hasEverVoted) {
      throw new AdminError(409, "pollVisibility cannot be changed after the poll has received a vote.");
    }
    if (!(POLL_VISIBILITIES as readonly string[]).includes(body.pollVisibility as string)) {
      throw new AdminError(400, "Invalid pollVisibility.");
    }
    $set.pollVisibility = body.pollVisibility as PollVisibility;
  }

  if (body.pollSharingMode !== undefined) {
    if (hasEverVoted && isPublicVisibility(poll.pollVisibility)) {
      throw new AdminError(409, "pollSharingMode cannot be changed after the poll has received a vote.");
    }
    if (!(POLL_SHARING_MODES as readonly string[]).includes(body.pollSharingMode as string)) {
      throw new AdminError(400, "Invalid pollSharingMode.");
    }
    $set.pollSharingMode = body.pollSharingMode as PollSharingMode;
  }

  if (body.voteAnonymity !== undefined) {
    if (hasEverVoted) {
      throw new AdminError(409, "voteAnonymity cannot be changed after the poll has received a vote.");
    }
    if (!(VOTE_ANONYMITIES as readonly string[]).includes(body.voteAnonymity as string)) {
      throw new AdminError(400, "Invalid voteAnonymity.");
    }
    $set.voteAnonymity = body.voteAnonymity as VoteAnonymity;
  }

  if (body.keywords !== undefined) {
    if (hasEverVoted) {
      throw new AdminError(409, "keywords cannot be changed after the poll has received a vote.");
    }
    $set.keywords = validateKeywords(body.keywords);
  }
  // Keywords only make a public poll findable, so a private poll never keeps any.
  if (!isPublicVisibility($set.pollVisibility ?? poll.pollVisibility) && ($set.keywords !== undefined || poll.keywords !== "")) {
    $set.keywords = "";
  }

  if (body.voterCountLimit !== undefined) {
    const raw = body.voterCountLimit;
    const isBlank = raw === null || (typeof raw === "string" && raw.trim() === "");
    if (isBlank) {
      $set.voterCountLimit = null; // cleared: unlimited on a public poll, the configured default on a private one
    } else {
      const n = Number(raw);
      const max = privateVoterLimit(config);
      if (!Number.isInteger(n) || n <= 0 || n > max) {
        throw new AdminError(400, `voterCountLimit must be a whole number between 1 and ${max}.`);
      }
      $set.voterCountLimit = n;
    }
  }

  if (body.lineGraphEnabled !== undefined) {
    if (typeof body.lineGraphEnabled !== "boolean") {
      throw new AdminError(400, "lineGraphEnabled must be true or false.");
    }
    $set.lineGraphEnabled = body.lineGraphEnabled;
  }

  if (body.choicesInEnteredOrder !== undefined) {
    if (typeof body.choicesInEnteredOrder !== "boolean") {
      throw new AdminError(400, "choicesInEnteredOrder must be true or false.");
    }
    $set.choicesInEnteredOrder = body.choicesInEnteredOrder;
  }

  const becomesPublic = isPublicVisibility($set.pollVisibility ?? poll.pollVisibility);
  if (body.votersAddChoices !== undefined) {
    if (typeof body.votersAddChoices !== "boolean") {
      throw new AdminError(400, "votersAddChoices must be true or false.");
    }
    if (body.votersAddChoices && becomesPublic) {
      throw new AdminError(400, "Only a private poll can let voters add choices.");
    }
    $set.votersAddChoices = body.votersAddChoices;
  } else if (becomesPublic && poll.votersAddChoices) {
    $set.votersAddChoices = false;
  }

  if ($set.voteAnonymity === "Yes" && poll.choices.some((c) => c.addedBy !== undefined)) {
    $set.choices = poll.choices.map(withoutAddedBy);
  }

  if (body.invitedVoterList !== undefined || body.bannedVoterList !== undefined) {
    const invited =
      body.invitedVoterList !== undefined
        ? validateEmailList(body.invitedVoterList, "The invited list")
        : [...poll.invitedVoterList];
    const banned =
      body.bannedVoterList !== undefined
        ? validateEmailList(body.bannedVoterList, "The banned list")
        : [...poll.bannedVoterList];

    const finalInvited = invited.filter((e) => !banned.includes(e));
    $set.invitedVoterList = finalInvited;
    $set.bannedVoterList = banned;

    const inviteOnly = isInvitationOnly({
      pollVisibility: ($set.pollVisibility ?? poll.pollVisibility) as PollVisibility,
      pollSharingMode: ($set.pollSharingMode ?? poll.pollSharingMode) as PollSharingMode
    });
    let votes = poll.currentVotes.filter((v) => !banned.includes(v.emailAddress));
    if (inviteOnly) {
      // Only invited people belong on an invitation-only poll's roll, and every
      // invited address gets a not-yet-voted placeholder.
      votes = votes.filter((v) => finalInvited.includes(v.emailAddress));
      for (const email of finalInvited) {
        if (!votes.some((v) => v.emailAddress === email)) {
          votes.push({ emailAddress: email, userName: "", choiceIds: [], votedAt: null });
        }
      }
    }
    $set.currentVotes = votes;
  }

  const effectiveVisibility = $set.pollVisibility ?? poll.pollVisibility;
  if (isPublicVisibility(effectiveVisibility)) {
    $set.voterCountLimit = null;
  }

  let nextStartAt = poll.startAt;
  let nextEndAt = poll.endAt;

  if (body.startAt !== undefined) {
    nextStartAt = body.startAt === null ? null : new Date(body.startAt as string);
    if (nextStartAt && Number.isNaN(nextStartAt.getTime())) {
      throw new AdminError(400, "Invalid startAt.");
    }
    if (hasEverVoted && poll.startAt && poll.startAt <= now && nextStartAt && nextStartAt > now) {
      throw new AdminError(
        409,
        "Cannot move the start time into the future once the poll has a vote and has already started."
      );
    }
    $set.startAt = nextStartAt;
  }

  if (body.endAt !== undefined) {
    nextEndAt = body.endAt === null ? null : new Date(body.endAt as string);
    if (nextEndAt && Number.isNaN(nextEndAt.getTime())) {
      throw new AdminError(400, "Invalid endAt.");
    }
    $set.endAt = nextEndAt;
  }

  if (nextStartAt && nextEndAt && nextStartAt >= nextEndAt) {
    throw new AdminError(400, "startAt must be before endAt.");
  }

  return $set;
}

export const PATCH_ALLOWED_FIELDS = ["pollState"] as const;

export function validateStateAction(
  poll: Poll,
  body: Record<string, unknown>,
  now: Date = new Date()
): Partial<Poll> {
  const disallowed = Object.keys(body).filter(
    (k) => !(PATCH_ALLOWED_FIELDS as readonly string[]).includes(k)
  );
  if (disallowed.length > 0) {
    throw new AdminError(
      400,
      `Only ${PATCH_ALLOWED_FIELDS.join(", ")} may be changed here; publish the poll to save ${disallowed.join(", ")}.`
    );
  }
  if (body.pollState === undefined) return {};

  const target = body.pollState;
  if (target !== "OPEN" && target !== "CLOSED" && target !== "ARCHIVED") {
    throw new AdminError(400, "pollState must be OPEN, CLOSED or ARCHIVED.");
  }
  if (poll.pollState === "ARCHIVED") {
    if (target === "CLOSED") return { pollState: "CLOSED" };
    throw new AdminError(409, "This poll is hidden.");
  }

  if (target === "OPEN") {
    if (!(OPENABLE_STATES as readonly string[]).includes(poll.pollState)) {
      throw new AdminError(
        409,
        `A poll in the ${poll.pollState} state cannot be opened.`
      );
    }
    // No startAt => not WAITING TO OPEN. No *past* endAt => not CLOSED. A future
    // end is kept, because it is still a schedule the poll can honour.
    const clearsEnd = poll.endAt !== null && poll.endAt < now;
    return { pollState: "OPEN", startAt: null, ...(clearsEnd ? { endAt: null } : {}) };
  }

  if (target === "CLOSED") {
    if (!(CLOSEABLE_STATES as readonly string[]).includes(poll.pollState)) {
      throw new AdminError(
        409,
        `A poll in the ${poll.pollState} state cannot be closed.`
      );
    }
    // endAt is in the past by the next tick, and a *future* start would otherwise
    // pull the poll back to WAITING TO OPEN. A past start is left alone: it is the
    // truth about when the poll ran.
    const clearsStart = poll.startAt !== null && poll.startAt > now;
    return { pollState: "CLOSED", endAt: now, ...(clearsStart ? { startAt: null } : {}) };
  }

  if (poll.pollState !== "CLOSED") {
    throw new AdminError(409, "A poll can only be hidden once voting has ended.");
  }
  return { pollState: "ARCHIVED" };
}

export function isAdminEmail(email: string | undefined, config: AppConfig): boolean {
  if (!email) return false;
  return config.admins.includes(email.trim().toLowerCase());
}

export type Permission = "View Polls" | "Vote on Polls" | "Create Poll";

export function hasPermission(permissions: readonly string[] | undefined, grant: Permission): boolean {
  return permissions?.includes(grant) ?? false;
}

export interface Caller {
  id?: string;
  email?: string;
  permissions?: readonly string[];
}

export const NO_VOTE_PERMISSION = "You do not have permission to vote.";
export const NO_VIEW_PERMISSION = "You do not have permission to view polls.";

export function holdsPermission(user: Caller, grant: Permission, config: AppConfig): boolean {
  return isAdminEmail(user.email, config) || hasPermission(user.permissions, grant);
}

export function canReachAdmin(user: Caller, config: AppConfig): boolean {
  return (
    isAdminEmail(user.email, config) ||
    (hasPermission(user.permissions, "Create Poll") && hasPermission(user.permissions, "View Polls"))
  );
}

export function canActOnPoll(user: Caller, createdById: string, config: AppConfig): boolean {
  if (isAdminEmail(user.email, config)) return true;
  return canReachAdmin(user, config) && createdById !== "" && createdById === user.id;
}

export function effectivePermissions(user: Caller, config: AppConfig): string[] {
  const stored = [...(user.permissions ?? [])];
  return isAdminEmail(user.email, config) ? ["Administrator", ...stored] : stored;
}

export function createRequireAdmin({
  sessions,
  config,
  refuse,
  allow = (user) => isAdminEmail(user.email, config)
}: {
  sessions: SessionCache;
  config: AppConfig;
  refuse?: (res: Response) => void;
  allow?: (user: Caller) => boolean;
}): RequestHandler {
  const deny = refuse ?? ((res: Response) => { res.status(403).json({ error: "Not authorized" }); });
  return (req, res, next) => {
    sessions
      .getSession(req)
      .then((session) => {
        if (!session || !allow(session.user as Caller)) {
          deny(res);
          return;
        }
        next();
      })
      .catch(next);
  };
}

/**
 * Answers "not found" for a poll the caller may not manage, so a creator learns nothing
 * about another user's poll. Runs after a gate that has already required a session.
 */
export function createRequirePollOwner({
  sessions,
  config,
  db,
  pidOf,
  refuse = (res) => { res.status(404).json({ error: "Not found" }); }
}: {
  sessions: SessionCache;
  config: AppConfig;
  db: Db;
  pidOf: (req: Parameters<RequestHandler>[0]) => string;
  refuse?: (res: Response) => void;
}): RequestHandler {
  return (req, res, next) => {
    (async () => {
      const session = await sessions.getSession(req);
      const user = (session?.user ?? {}) as Caller;
      if (isAdminEmail(user.email, config)) return next();
      const createdById = await pollCreatorId(db, pidOf(req));
      if (createdById === null || !canActOnPoll(user, createdById, config)) return refuse(res);
      next();
    })().catch(next);
  };
}

export const LIMITS = { TITLE_MAX, SUBTITLE_MAX, NOTES_MAX, INVITATION_MESSAGE_MAX, LINK_PREVIEW_MESSAGE_MAX, CHOICE_LABEL_MAX, EMAIL_MAX, MAX_INVITED, KEYWORDS_MAX };

export class AdminError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export class ChoiceError extends Error {
  status: number;
  code: string;
  constructor(status: number, message: string, code: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const FORBIDDEN_CHOICE_CHARACTERS = /[\p{Cc}\u200B-\u200F\u202A-\u202E\u2066-\u2069]/u;

/** The form two labels are compared in: case and runs of white space do not tell them apart. */
export function normalizedChoiceKey(label: string): string {
  return label.trim().replace(/\s+/g, " ").toLowerCase();
}

export function duplicateChoiceError(): ChoiceError {
  return new ChoiceError(409, "This poll already has that choice.", "DUPLICATE_CHOICE");
}

export function choicesFullError(maxChoices: number): ChoiceError {
  return new ChoiceError(409, `This poll already has the most choices allowed (${maxChoices}).`, "CHOICES_FULL");
}

/** Choices are added only to a poll open for voting, outside an edit session and with no update under review. */
export function assertAddableState(poll: { pollState: string; hasPendingUpdate: boolean }): void {
  if (poll.pollState === "EDITING") {
    throw new ChoiceError(409, "The poll's choices are being Set Up. Try again shortly.", "POLL_EDITING");
  }
  if (poll.hasPendingUpdate) {
    throw new ChoiceError(409, "Changes are being reviewed. Try again shortly.", "PENDING_REVIEW");
  }
  if (poll.pollState === "WAITING TO OPEN") throw new ChoiceError(409, "This poll has not started yet.", "NOT_OPEN");
  if (poll.pollState !== "OPEN") throw new ChoiceError(409, "This poll is not open for voting.", "NOT_OPEN");
}

/** A voter's new choice, checked against the poll as read; the trimmed label, or a `ChoiceError`. */
export function validateAddedChoice(
  poll: Pick<Poll, "choices">,
  rawLabel: unknown,
  config: Pick<AppConfig, "maxChoices">
): string {
  const label = typeof rawLabel === "string" ? rawLabel.trim() : "";
  if (label === "") throw new ChoiceError(400, "Enter a choice.", "EMPTY_CHOICE");
  if (label.length > CHOICE_LABEL_MAX) {
    throw new ChoiceError(400, `A choice can be at most ${CHOICE_LABEL_MAX} characters.`, "CHOICE_TOO_LONG");
  }
  if (FORBIDDEN_CHOICE_CHARACTERS.test(label)) {
    throw new ChoiceError(400, "A choice can not contain line breaks, tabs or invisible characters.", "CHOICE_CHARACTERS");
  }
  const key = normalizedChoiceKey(label);
  if (poll.choices.some((c) => normalizedChoiceKey(c.label) === key)) throw duplicateChoiceError();
  if (poll.choices.length >= config.maxChoices) throw choicesFullError(config.maxChoices);
  return label;
}

/**
 * The creator's submitted lines plus every stored choice added since their card loaded
 * (an id missing from `baseChoiceIds`), so a save never deletes a choice its author never saw.
 */
export function withChoicesAddedSince(
  poll: Pick<Poll, "choices">,
  labels: unknown,
  colors: unknown,
  baseChoiceIds: unknown
): { labels: unknown; colors: unknown } {
  if (!Array.isArray(labels) || !Array.isArray(baseChoiceIds) || !baseChoiceIds.every((id) => typeof id === "string")) {
    return { labels, colors };
  }
  const base = new Set(baseChoiceIds as string[]);
  const submitted = new Set(labels.map((l) => (typeof l === "string" ? l.trim() : "")));
  const added = [...poll.choices]
    .sort((a, b) => a.position - b.position)
    .filter((c) => !base.has(c.id) && !submitted.has(c.label.trim()));
  if (added.length === 0) return { labels, colors };
  return {
    labels: [...labels, ...added.map((c) => c.label)],
    colors: Array.isArray(colors) ? [...colors, ...added.map((c) => c.color ?? null)] : colors
  };
}

function withoutAddedBy({ addedBy: _addedBy, ...choice }: Choice): Choice {
  return choice;
}

function addedByOf(stored: Choice | undefined): Pick<Choice, "addedBy"> {
  return stored?.addedBy ? { addedBy: stored.addedBy } : {};
}

/** "" or comma-separated keywords of lower-case letters, digits and single spaces, without repeats. */
export function validateKeywords(value: unknown): string {
  if (value === "") return "";
  const valid =
    typeof value === "string" &&
    value.length <= KEYWORDS_MAX &&
    value.split(",").every((k) => KEYWORD_RE.test(k)) &&
    new Set(value.split(",")).size === value.split(",").length;
  if (!valid) {
    throw new AdminError(
      400,
      `Keywords must be lower-case letters, digits and single spaces, separated by commas, with no repeats, and at most ${KEYWORDS_MAX} characters in total.`
    );
  }
  return value;
}

export function validateFieldLength(value: unknown, max: number, fieldName: string): string {
  if (typeof value !== "string" || value.length > max) {
    throw new AdminError(400, `${fieldName} must be at most ${max} characters.`);
  }
  return value;
}

/** A label already stored on the poll keeps its length; only a new label is held to `CHOICE_LABEL_MAX`. */
function labelTooLong(label: string, storedLabels: ReadonlySet<string>): boolean {
  return label.length > CHOICE_LABEL_MAX && !storedLabels.has(label);
}

export function replaceChoices(
  poll: Poll,
  labels: unknown,
  config: Pick<AppConfig, "minChoices" | "maxChoices">,
  colors?: unknown
): Choice[] {
  if (!Array.isArray(labels)) {
    throw new AdminError(400, "labels must be an array.");
  }
  const paired = checkedColors(colors, labels.length, storedColorsOf(poll))
    .map((color, i) => ({ label: typeof labels[i] === "string" ? labels[i].trim() : "", color }))
    .filter((entry) => entry.label.length > 0);
  const cleaned = paired.map((entry) => entry.label);

  // 014: the bounds are ENV_MIN_CHOICES / ENV_MAX_CHOICES rather than constants.
  if (cleaned.length < config.minChoices || cleaned.length > config.maxChoices) {
    throw new AdminError(400, `A poll must have between ${config.minChoices} and ${config.maxChoices} choices.`);
  }
  const storedLabels = new Set(poll.choices.map((c) => c.label.trim()));
  if (cleaned.some((label) => labelTooLong(label, storedLabels))) {
    throw new AdminError(400, `Choice label must be at most ${CHOICE_LABEL_MAX} characters.`);
  }
  if (new Set(cleaned).size !== cleaned.length) {
    throw new AdminError(409, "Choice labels must be unique.");
  }

  const storedByLabel = new Map(poll.choices.map((c) => [c.label.trim(), c]));
  const newChoices: Choice[] = paired.map(({ label, color }, position) => ({
    id: randomUUID(),
    label,
    position,
    ...(color ? { color } : {}),
    ...addedByOf(storedByLabel.get(label))
  }));
  poll.choices = newChoices;
  return newChoices;
}

/**
 * The ever-voted counterpart of `replaceChoices`: the textbox lines change the
 * stored list *by id*. A line whose trimmed text equals a stored label is that
 * choice — it keeps its id and label, so its votes and tallies stay attached. A new
 * line is an addition with a minted id; a stored label with no line is a deletion, so
 * a rename is a deletion plus an addition. Every choice takes its line's place as its
 * position, so a reordered textbox is the new order (votes are keyed by id, never by
 * position). Validation mirrors `replaceChoices`.
 */
export function mergeChoices(
  poll: Pick<Poll, "choices">,
  labels: unknown,
  config: Pick<AppConfig, "minChoices" | "maxChoices">,
  colors?: unknown
): { choices: Choice[]; deletedIds: string[] } {
  if (!Array.isArray(labels)) {
    throw new AdminError(400, "labels must be an array.");
  }
  const paired = checkedColors(colors, labels.length, storedColorsOf(poll))
    .map((color, i) => ({ label: typeof labels[i] === "string" ? labels[i].trim() : "", color }))
    .filter((entry) => entry.label.length > 0);
  const cleaned = paired.map((entry) => entry.label);

  if (cleaned.length < config.minChoices || cleaned.length > config.maxChoices) {
    throw new AdminError(400, `A poll must have between ${config.minChoices} and ${config.maxChoices} choices.`);
  }
  const storedLabels = new Set(poll.choices.map((c) => c.label.trim()));
  if (cleaned.some((label) => labelTooLong(label, storedLabels))) {
    throw new AdminError(400, `Choice label must be at most ${CHOICE_LABEL_MAX} characters.`);
  }
  if (new Set(cleaned).size !== cleaned.length) {
    throw new AdminError(409, "Choice labels must be unique.");
  }

  const byLabel = new Map(poll.choices.map((c) => [c.label.trim(), c]));
  const survivorIds = new Set<string>();
  const choices: Choice[] = paired.map(({ label, color }, position) => {
    const stored = byLabel.get(label);
    if (stored) {
      survivorIds.add(stored.id);
      return { id: stored.id, label: stored.label, position, ...(color ? { color } : {}), ...addedByOf(stored) };
    }
    return { id: randomUUID(), label, position, ...(color ? { color } : {}) };
  });
  const deletedIds = poll.choices.filter((c) => !survivorIds.has(c.id)).map((c) => c.id);
  return { choices, deletedIds };
}

function storedColorsOf(poll: Pick<Poll, "choices">): Set<string> {
  return new Set(poll.choices.flatMap((c) => (c.color ? [c.color.toUpperCase()] : [])));
}

// A colour outside the palette that the poll already stores is ignored and saved as Automatic, so a page opened
// before the palette changed still saves; any other colour outside the palette is refused.
function checkedColor(value: unknown, stored: ReadonlySet<string>): string | undefined {
  if (value === null || value === undefined) return undefined;
  const color = normalizeColor(value);
  if (color !== undefined && isPaletteColor(color)) return color;
  if (color !== undefined && stored.has(color)) return undefined;
  throw new AdminError(400, "Colors must come from the palette.");
}

function checkedColors(colors: unknown, expected: number, stored: ReadonlySet<string>): (string | undefined)[] {
  if (colors === null || colors === undefined) return Array.from({ length: expected }, () => undefined);
  if (!Array.isArray(colors) || colors.length !== expected) {
    throw new AdminError(400, "Colors must have one entry per choice.");
  }
  return colors.map((color) => checkedColor(color, stored));
}

export function applyChoiceColors(poll: Poll, colors: unknown): Choice[] {
  if (!Array.isArray(colors)) throw new AdminError(400, "Colors must have one entry per choice.");
  const ordered = [...poll.choices].sort((a, b) => a.position - b.position);
  const checked = checkedColors(colors, ordered.length, storedColorsOf(poll));
  return ordered.map(({ id, label, position, addedBy }, i) => ({
    id,
    label,
    position,
    ...(checked[i] ? { color: checked[i] } : {}),
    ...(addedBy ? { addedBy } : {})
  }));
}

/**
 * The set-up steps a copy starts with as confirmed: the original's. A poll that has gone live passed all five, whatever
 * it stores. The copy's schedule is cleared, so step 5 (When) is confirmed again when the original had a start or an end.
 */
export function copiedStepsSeen(source: Poll): number[] {
  const before = source.pollState === "EDITING" ? source.pollStateBeforeEditUpdate ?? "INITIALIZED" : source.pollState;
  const everLive = before !== "INITIALIZED";
  const seen = everLive ? [1, 2, 3, 4, 5] : [...(source.setupStepsSeen ?? [])].sort((a, b) => a - b);
  return source.startAt || source.endAt ? seen.filter((step) => step !== 5) : seen;
}

export function duplicatePoll(source: Poll, now: Date = new Date()): Poll {
  const activeChoices = [...source.choices].sort((a, b) => a.position - b.position);
  const invitedVoterList = isInvitationOnly(source) ? [...source.invitedVoterList] : [];

  return {
    _id: randomUUID(),
    title: source.title,
    subtitle: source.subtitle,
    notes: source.notes,
    invitationMessage: source.invitationMessage,
    linkPreviewMessage: source.linkPreviewMessage,
    keywords: source.keywords,
    choiceMode: source.choiceMode,
    voteMutability: source.voteMutability,
    pollVisibility: source.pollVisibility,
    pollSharingMode: source.pollSharingMode,
    voteAnonymity: source.voteAnonymity,
    voterCountLimit: source.voterCountLimit,
    pollState: "INITIALIZED",
    createdAt: now,
    startAt: null,
    endAt: null,
    choices: activeChoices.map((c, i) => ({
      id: randomUUID(),
      label: c.label,
      position: i,
      ...(c.color ? { color: c.color } : {})
    })),
    invitedVoterList,
    bannedVoterList: isInvitationOnly(source) ? [...source.bannedVoterList] : [],
    currentVotes: invitedVoterList.map((emailAddress) => ({
      emailAddress,
      userName: "",
      choiceIds: [],
      votedAt: null
    })),
    pollStateBeforeEditUpdate: null,
    pollEditUpdateHeartbeatTimestamp: null,
    pollEditUpdateClientGUID: null,
    pollApprovalTimestamp: null,
    pollAcceptabilityScreeningAttempts: 0,
    pollRejectionReason: null,
    timeZone: null,
    lineGraphEnabled: true,
    pendingUpdate: null,
    pendingRejectionReason: null,
    votersAddChoices: source.votersAddChoices,
    choicesInEnteredOrder: source.choicesInEnteredOrder,
    setupStepsSeen: copiedStepsSeen(source)
  };
}

export function nextAvailableCopyTitle(baseTitle: string, existingTitles: string[]): string {
  const used = new Set(existingTitles);
  const bare = `${baseTitle} Copy`;
  if (!used.has(bare)) return bare;
  let n = 1;
  while (used.has(`${bare} ${n}`)) n++;
  return `${bare} ${n}`;
}
