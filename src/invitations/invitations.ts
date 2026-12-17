import { sql, type Transaction } from "kysely";
import type { Cache } from "../cache/cache.js";
import type { AppConfig } from "../config.js";
import type { Db } from "../db/client.js";
import type { Database } from "../db/schema.js";
import { isAllowed } from "../auth/allowlist.js";
import { EMAIL_PATTERN, emailKey, emailKeyOf } from "../auth/emailKey.js";
import { maskAddress } from "../email/mailer.js";
import { reconcile } from "../polls/counters.js";
import { effectiveVoterLimit } from "../polls/service.js";
import { rememberInvitations, restoreInvitations, upsertUserPolls, type Poll } from "../polls/store.js";
import { INVITE_KEY } from "../votes/rosterCache.js";
import { forgetTabs } from "../refresh/tabVersions.js";
import { allowance, countSends, lockCreator, newDeliveryRef } from "./sender.js";
import { DECLINED_MESSAGE, isDeclined } from "./declines.js";

export type InviteeStatus = "Waiting" | "Sent" | "Delivered" | "Seen" | "Opened" | "Voted" | "Couldn't deliver";

/** Why an invitation could not be delivered. */
export type StatusReason = "declined" | "complaint" | "bounced" | "send-failed";

/** How many invitees of a poll hold each status; `failed` is Couldn't deliver. */
export interface InvitationCounts {
  waiting: number;
  sent: number;
  delivered: number;
  seen: number;
  opened: number;
  voted: number;
  failed: number;
}

/** The invitations still waiting to be emailed, and what they wait for. */
export interface PendingSend {
  count: number;
  when: "voting-starts" | "start-date" | "daily-limit";
  startAt?: string;
}

export interface Invitee {
  email: string;
  userName: string;
  status: InviteeStatus;
  addedAt: string;
  sentAt: string | null;
  remindedAt: string | null;
  canResend: boolean;
  resendBlockedReason: string | null;
  statusReason?: StatusReason;
  canFix: boolean;
}

export interface InviteeList {
  invitees: Invitee[];
  invitationCount: number;
  acceptedCount: number;
  voterLimit: number | null;
  editable: boolean;
  counts: InvitationCounts;
  pendingSend?: PendingSend;
}


export const isClosedState = (poll: Pick<Poll, "pollState">): boolean =>
  poll.pollState === "CLOSED" || poll.pollState === "ARCHIVED";

/** The facts an invitation's status is derived from. */
export interface StatusFacts {
  voted: boolean;
  accepted_at: Date | string | null;
  declined: boolean;
  delivery_result: string | null;
  send_failed_at: Date | string | null;
  seen_at: Date | string | null;
  sent_at: Date | string | null;
}

interface InvitationRow extends StatusFacts {
  email: string;
  added_at: Date | string;
  reminded_at: Date | string | null;
  user_name: string | null;
}

const iso = (value: Date | string | null): string | null => (value === null ? null : new Date(value).toISOString());

/** Why the invitation could not be delivered, or null when nothing failed. */
function failureOf(row: StatusFacts): StatusReason | null {
  if (row.declined) return "declined";
  if (row.delivery_result === "Complaint") return "complaint";
  if (row.delivery_result === "Bounced") return "bounced";
  if (row.send_failed_at !== null) return "send-failed";
  return null;
}

/**
 * The one status shown for an invitation, first match wins. What the site itself saw (the poll opened, a vote)
 * outranks anything the mail service reports; a failure outranks Seen and Delivered, being what the creator acts on.
 */
export function statusOf(row: StatusFacts): InviteeStatus {
  if (row.voted) return "Voted";
  if (row.accepted_at !== null) return "Opened";
  if (failureOf(row) !== null) return "Couldn't deliver";
  if (row.seen_at !== null) return "Seen";
  if (row.delivery_result === "Delivered") return "Delivered";
  if (row.sent_at !== null) return "Sent";
  return "Waiting";
}

export function statusReason(row: StatusFacts): StatusReason | null {
  return statusOf(row) === "Couldn't deliver" ? failureOf(row) : null;
}

const COUNT_KEYS: Record<InviteeStatus, keyof InvitationCounts> = {
  Waiting: "waiting",
  Sent: "sent",
  Delivered: "delivered",
  Seen: "seen",
  Opened: "opened",
  Voted: "voted",
  "Couldn't deliver": "failed"
};

const noCounts = (): InvitationCounts => ({ waiting: 0, sent: 0, delivered: 0, seen: 0, opened: 0, voted: 0, failed: 0 });

export function resendBlockedReason(
  poll: Pick<Poll, "pollState">,
  row: Pick<InvitationRow, "email" | "sent_at" | "reminded_at" | "send_failed_at" | "user_name"> &
    Partial<Pick<InvitationRow, "declined" | "delivery_result">>,
  waitMs: number,
  now: Date = new Date()
): string | null {
  if (row.declined || row.delivery_result === "Complaint") return DECLINED_MESSAGE;
  if (isClosedState(poll)) return "The poll is closed.";
  if (poll.pollState !== "OPEN") return "The poll is not open.";
  if (row.reminded_at !== null) return "Already reminded once.";
  if (row.send_failed_at !== null || row.delivery_result === "Bounced") return null;
  const last = row.sent_at === null ? null : new Date(row.sent_at).getTime();
  if (last !== null && now.getTime() - last >= waitMs) return null;
  return `${row.user_name || row.email} was emailed less than ${durationText(waitMs)} ago.`;
}

const VOTED = sql<boolean>`exists (select 1 from votes v where v.poll_id = i.poll_id and v.email = i.email and cardinality(v.choice_ids) > 0)`;
const DECLINED = sql<boolean>`exists (select 1 from invitation_declines d where d.email_key = ${emailKey(sql.ref("i.email"))})`;

function durationText(ms: number): string {
  const [count, unit] = ms % 3_600_000 === 0 ? [ms / 3_600_000, "hour"]
    : ms % 60_000 === 0 ? [ms / 60_000, "minute"]
    : [Math.ceil(ms / 1000), "second"];
  return `${count} ${unit}${count === 1 ? "" : "s"}`;
}

export async function listInvitees(
  db: Db,
  poll: Poll,
  config: Pick<AppConfig, "maxPrivatePollVoters" | "invitationResendWaitMs" | "maxInvitationsPerDay">,
  now: Date = new Date()
): Promise<InviteeList> {
  const rows = (await db
    .selectFrom("poll_invitations as i")
    .leftJoin("user as u", "u.email", "i.email")
    .select([
      "i.email",
      "i.added_at",
      "i.sent_at",
      "i.reminded_at",
      "i.send_failed_at",
      "i.accepted_at",
      "i.delivery_result",
      "i.seen_at",
      "u.userName as user_name",
      VOTED.as("voted"),
      DECLINED.as("declined")
    ])
    .where("i.poll_id", "=", poll._id)
    .orderBy("i.position")
    .execute()) as InvitationRow[];
  const editable = !isClosedState(poll);
  const counts = noCounts();
  const invitees = rows.map((row): Invitee => {
    const reason = resendBlockedReason(poll, row, config.invitationResendWaitMs, now);
    const status = statusOf(row);
    const failure = statusReason(row);
    counts[COUNT_KEYS[status]] += 1;
    return {
      email: row.email,
      userName: row.user_name ?? "",
      status,
      addedAt: iso(row.added_at)!,
      sentAt: iso(row.sent_at),
      remindedAt: iso(row.reminded_at),
      canResend: reason === null,
      resendBlockedReason: reason,
      ...(failure ? { statusReason: failure } : {}),
      canFix: status === "Couldn't deliver" && editable
    };
  });
  // The ones the creator must act on come first; the sort is stable, so each group keeps its order.
  invitees.sort((a, b) => Number(b.status === "Couldn't deliver") - Number(a.status === "Couldn't deliver"));
  const pendingSend = await pendingSendOf(db, poll, counts.waiting, config.maxInvitationsPerDay, now);
  return {
    invitees,
    invitationCount: invitees.length,
    acceptedCount: counts.opened + counts.voted,
    voterLimit: effectiveVoterLimit(poll, config),
    editable,
    counts,
    ...(pendingSend ? { pendingSend } : {})
  };
}

/**
 * What the waiting invitations wait for: the poll's start, or the creator's daily limit. On an open poll whose
 * creator may still send today, they are being sent now and wait for nothing.
 */
async function pendingSendOf(db: Db, poll: Poll, waiting: number, maxPerDay: number, now: Date): Promise<PendingSend | null> {
  if (waiting === 0 || isClosedState(poll)) return null;
  if (poll.pollState !== "OPEN") {
    return poll.startAt && poll.startAt.getTime() > now.getTime()
      ? { count: waiting, when: "start-date", startAt: poll.startAt.toISOString() }
      : { count: waiting, when: "voting-starts" };
  }
  const creator = await db.selectFrom("polls").select("created_by_id").where("id", "=", poll._id).executeTakeFirst();
  if (!creator) return null;
  const { remaining } = await allowance(db, creator.created_by_id, maxPerDay, now);
  return remaining === 0 ? { count: waiting, when: "daily-limit" } : null;
}

export interface InvitationDeps {
  db: Db;
  cache: Cache;
  config: AppConfig;
}

export type AddOutcome = "added" | "invalid" | "duplicate" | "banned" | "voter-limit" | "not-launched" | "declined";

export interface AddResult {
  email: string;
  outcome: AddOutcome;
  reason?: string;
  waiting?: boolean;
}

export const DAILY_LIMIT_MESSAGE = "Your daily invitation limit is reached.";
const MAX_ADDRESS_LENGTH = 200;

export function parseAddresses(text: string): string[] {
  return text
    .split(/[\s,]+/)
    .map((a) => a.trim().toLowerCase())
    .filter((a) => a !== "");
}

async function lockPoll(trx: Transaction<Database>, pid: string): Promise<void> {
  await trx.selectFrom("polls").select("id").where("id", "=", pid).forUpdate().executeTakeFirst();
}

async function setInvitedCount(trx: Transaction<Database>, pid: string): Promise<void> {
  const { n } = await trx
    .selectFrom("poll_invitations")
    .select((eb) => eb.fn.countAll<string>().as("n"))
    .where("poll_id", "=", pid)
    .executeTakeFirstOrThrow();
  await trx.updateTable("polls").set({ invited_count: Number(n) }).where("id", "=", pid).execute();
}

export async function addInvitees(
  { db, cache, config }: InvitationDeps,
  poll: Poll,
  text: string,
  creatorId: string,
  now: Date = new Date()
): Promise<AddResult[]> {
  const addresses = parseAddresses(text);
  const results = await db.transaction().execute(async (trx) => {
    await lockPoll(trx, poll._id);
    const listed = await trx.selectFrom("poll_invitations").select(["email", "position"]).where("poll_id", "=", poll._id).execute();
    const banned = await trx.selectFrom("poll_bans").select("email").where("poll_id", "=", poll._id).execute();
    const emailed = new Set(
      (
        await trx
          .selectFrom("invitation_history")
          .select("email_key")
          .where("poll_id", "=", poll._id)
          .where("sent_at", "is not", null)
          .execute()
      ).map((h) => h.email_key)
    );
    const listedKeys = new Set(listed.map((r) => emailKeyOf(r.email)));
    const bannedKeys = new Set(banned.map((r) => emailKeyOf(r.email)));
    const declinedKeys = await isDeclined(trx, addresses.map(emailKeyOf));
    const limit = effectiveVoterLimit(poll, config) ?? Number.POSITIVE_INFINITY;
    let emailsLeft =
      poll.pollState === "OPEN" ? (await allowance(trx, creatorId, config.maxInvitationsPerDay, now)).remaining : Number.POSITIVE_INFINITY;
    let count = listed.length;
    const out: AddResult[] = [];
    const added: string[] = [];
    for (const email of addresses) {
      const key = emailKeyOf(email);
      if (!EMAIL_PATTERN.test(email) || email.length > MAX_ADDRESS_LENGTH) {
        out.push({ email, outcome: "invalid", reason: "Not a valid email address." });
      } else if (listedKeys.has(key)) {
        out.push({ email, outcome: "duplicate", reason: "Already invited." });
      } else if (bannedKeys.has(key)) {
        out.push({ email, outcome: "banned", reason: "Banned from this poll." });
      } else if (declinedKeys.has(key)) {
        out.push({ email, outcome: "declined", reason: DECLINED_MESSAGE });
      } else if (count >= limit) {
        out.push({ email, outcome: "voter-limit", reason: `The poll's voter limit of ${limit} is reached.` });
      } else if (!isAllowed(email, config)) {
        out.push({ email, outcome: "not-launched", reason: "CrowdPoll has not launched for this address yet." });
      } else {
        const waiting = !emailed.has(key) && emailsLeft <= 0;
        out.push(waiting ? { email, outcome: "added", waiting } : { email, outcome: "added" });
        added.push(email);
        listedKeys.add(key);
        count += 1;
        if (!emailed.has(key)) emailsLeft -= 1;
      }
    }
    if (added.length > 0) {
      const start = listed.reduce((max, r) => Math.max(max, r.position + 1), 0);
      await trx
        .insertInto("poll_invitations")
        .values(added.map((email, i) => ({ poll_id: poll._id, email, position: start + i, added_at: now })))
        .execute();
      await restoreInvitations(trx, poll._id, added);
      await upsertUserPolls(trx, added.map((email) => ({ email, pid: poll._id, relation: "invited" as const })), now);
      await trx
        .insertInto("votes")
        .values(added.map((email) => ({ poll_id: poll._id, email, user_name: "", choice_ids: [], voted_at: null })))
        .onConflict((oc) => oc.columns(["poll_id", "email"]).doNothing())
        .execute();
      await setInvitedCount(trx, poll._id);
    }
    return out;
  });
  await cache.del(INVITE_KEY(poll._id));
  await forgetTabs(cache, results.filter((r) => r.outcome === "added").map((r) => r.email));
  const refused = results.filter((r) => r.outcome !== "added").length;
  console.log(`[invitations] Added ${results.length - refused}, refused ${refused} on poll ${poll._id}`);
  return results;
}

export type RemoveOutcome = { removed: string[] } | { voted: string[] };

export async function removeInvitees(
  { db, cache }: InvitationDeps,
  poll: Poll,
  emails: string[],
  confirmVoted: boolean
): Promise<RemoveOutcome> {
  const wanted = [...new Set(emails.map((e) => e.trim().toLowerCase()).filter((e) => e !== ""))];
  if (wanted.length === 0) return { removed: [] };
  const outcome = await db.transaction().execute(async (trx) => {
    await lockPoll(trx, poll._id);
    const rows = await trx
      .selectFrom("poll_invitations")
      .select(["email", "sent_at", "reminded_at"])
      .where("poll_id", "=", poll._id)
      .where("email", "in", wanted)
      .execute();
    if (rows.length === 0) return { removed: [] as string[], voted: [] as string[], refused: false };
    const removed = rows.map((r) => r.email);
    const voted = (
      await trx
        .selectFrom("votes")
        .select("email")
        .where("poll_id", "=", poll._id)
        .where("email", "in", removed)
        .where(sql<boolean>`cardinality(choice_ids) > 0`)
        .execute()
    ).map((v) => v.email);
    if (voted.length > 0 && !confirmVoted) return { removed: [], voted, refused: true };
    await rememberInvitations(trx, poll._id, rows);
    await trx.deleteFrom("poll_invitations").where("poll_id", "=", poll._id).where("email", "in", removed).execute();
    await trx
      .deleteFrom("user_polls")
      .where("poll_id", "=", poll._id)
      .where("email", "in", removed)
      .where("relation", "in", ["invited", "voted"])
      .execute();
    await trx.deleteFrom("votes").where("poll_id", "=", poll._id).where("email", "in", removed).execute();
    await setInvitedCount(trx, poll._id);
    return { removed, voted, refused: false };
  });
  if (outcome.refused) return { voted: outcome.voted };
  await cache.del(INVITE_KEY(poll._id));
  await forgetTabs(cache, outcome.removed);
  if (outcome.voted.length > 0) await reconcile({ db, cache }, [poll._id]);
  if (outcome.removed.length > 0) {
    console.log(`[invitations] Removed ${outcome.removed.map(maskAddress).join(", ")} from poll ${poll._id}`);
  }
  return { removed: outcome.removed };
}

export type ResendOutcome =
  | { ok: true }
  | { ok: false; status: 404 | 409; error: string; code?: "resend-unavailable" | "declined"; message?: string }
  | { ok: false; status: 429; error: string; code: "daily-limit"; retryAt: string };

export async function resendInvitation(
  { db, config }: InvitationDeps,
  poll: Poll,
  address: string,
  creatorId: string,
  now: Date = new Date()
): Promise<ResendOutcome> {
  const email = address.trim().toLowerCase();
  const outcome = await db.transaction().execute(async (trx): Promise<ResendOutcome> => {
    await lockCreator(trx, creatorId);
    const row = await trx
      .selectFrom("poll_invitations as i")
      .leftJoin("user as u", "u.email", "i.email")
      .select(["i.email", "i.sent_at", "i.reminded_at", "i.send_failed_at", "i.delivery_result", "u.userName as user_name", DECLINED.as("declined")])
      .where("i.poll_id", "=", poll._id)
      .where("i.email", "=", email)
      .executeTakeFirst();
    if (!row) return { ok: false, status: 404, error: "Not on this poll's invitation list." };
    if (row.declined || row.delivery_result === "Complaint") {
      return { ok: false, status: 409, error: "declined", code: "declined", message: DECLINED_MESSAGE };
    }
    const reason = resendBlockedReason(poll, row, config.invitationResendWaitMs, now);
    if (reason !== null) return { ok: false, status: 409, error: reason, code: "resend-unavailable" };
    const { remaining, retryAt } = await allowance(trx, creatorId, config.maxInvitationsPerDay, now);
    if (remaining === 0) {
      return { ok: false, status: 429, error: DAILY_LIMIT_MESSAGE, code: "daily-limit", retryAt: (retryAt ?? now).toISOString() };
    }
    await trx
      .updateTable("poll_invitations")
      .set({ reminded_at: now, send_failed_at: null, delivery_ref: newDeliveryRef(), delivery_result: null, delivery_reason: null, delivery_at: null, seen_at: null })
      .where("poll_id", "=", poll._id)
      .where("email", "=", email)
      .execute();
    await countSends(trx, creatorId, 1, now);
    return { ok: true };
  });
  if (outcome.ok) console.log(`[invitations] Reminder queued for ${maskAddress(email)} on poll ${poll._id}`);
  return outcome;
}

export async function markAccepted(db: Db, pid: string | string[], email: string, now: Date = new Date()): Promise<void> {
  const pids = Array.isArray(pid) ? pid : [pid];
  if (pids.length === 0) return;
  await db
    .updateTable("poll_invitations")
    .set({ accepted_at: now })
    .where("poll_id", "in", pids)
    .where("email", "=", email.toLowerCase())
    .where("accepted_at", "is", null)
    .execute();
}

export async function adoptInvitations({ db, cache }: { db: Db; cache?: Cache }, accountEmail: string): Promise<number> {
  const account = accountEmail.trim().toLowerCase();
  const matches = await db
    .selectFrom("poll_invitations")
    .select(["poll_id", "email"])
    .where(emailKey(sql.ref("email")), "=", emailKeyOf(account))
    .where("email", "<>", account)
    .execute();
  if (matches.length === 0) return 0;
  await db.transaction().execute(async (trx) => {
    for (const { poll_id: pid, email } of matches) {
      const listed = await trx
        .selectFrom("poll_invitations")
        .select("email")
        .where("poll_id", "=", pid)
        .where("email", "=", account)
        .executeTakeFirst();
      if (listed) {
        await trx.deleteFrom("poll_invitations").where("poll_id", "=", pid).where("email", "=", email).execute();
      } else {
        await trx.updateTable("poll_invitations").set({ email: account }).where("poll_id", "=", pid).where("email", "=", email).execute();
      }
      await trx.deleteFrom("user_polls").where("poll_id", "=", pid).where("email", "=", email).where("relation", "=", "invited").execute();
      await upsertUserPolls(trx, [{ email: account, pid, relation: "invited" }]);
      const accountVote = await trx
        .selectFrom("votes")
        .select("email")
        .where("poll_id", "=", pid)
        .where("email", "=", account)
        .executeTakeFirst();
      if (accountVote) {
        await trx
          .deleteFrom("votes")
          .where("poll_id", "=", pid)
          .where("email", "=", email)
          .where(sql<boolean>`cardinality(choice_ids) = 0`)
          .execute();
      } else {
        await trx
          .updateTable("votes")
          .set({ email: account })
          .where("poll_id", "=", pid)
          .where("email", "=", email)
          .where(sql<boolean>`cardinality(choice_ids) = 0`)
          .execute();
      }
    }
  });
  for (const pid of new Set(matches.map((m) => m.poll_id))) await cache?.del(INVITE_KEY(pid));
  if (cache) await forgetTabs(cache, [account, ...matches.map((m) => m.email)]);
  console.log(`[invitations] Adopted ${matches.length} invitation(s) for ${maskAddress(account)}`);
  return matches.length;
}

export type FixRefusal = "invalid" | "duplicate" | "banned" | "not-launched" | "declined";

export type FixOutcome =
  | { ok: true; from: string; to: string }
  | { ok: false; status: 404; error: string }
  | { ok: false; status: 409; error: "not-failed"; message: string }
  | { ok: false; status: 400; error: FixRefusal; message: string };

/**
 * Replaces an address that could not be reached with a corrected one, in place: the invitee keeps its position and
 * the poll's count does not change. The invitation starts over as Waiting; the sender emails it once the poll is open.
 */
export async function fixInvitee({ db, cache, config }: InvitationDeps, poll: Poll, address: string, corrected: string): Promise<FixOutcome> {
  const email = address.trim().toLowerCase();
  const to = corrected.trim().toLowerCase();
  const outcome = await db.transaction().execute(async (trx): Promise<FixOutcome> => {
    await lockPoll(trx, poll._id);
    const row = await trx
      .selectFrom("poll_invitations as i")
      .select(["i.email", "i.sent_at", "i.reminded_at", "i.send_failed_at", "i.accepted_at", "i.delivery_result", "i.seen_at", VOTED.as("voted"), DECLINED.as("declined")])
      .where("i.poll_id", "=", poll._id)
      .where("i.email", "=", email)
      .executeTakeFirst();
    if (!row) return { ok: false, status: 404, error: "Not on this poll's invitation list." };
    if (statusOf(row) !== "Couldn't deliver") {
      return { ok: false, status: 409, error: "not-failed", message: "Only an invitation that could not be delivered can be fixed." };
    }
    const refuse = (error: FixRefusal, message: string): FixOutcome => ({ ok: false, status: 400, error, message });
    if (!EMAIL_PATTERN.test(to) || to.length > MAX_ADDRESS_LENGTH) return refuse("invalid", "Not a valid email address.");
    const key = emailKeyOf(to);
    const others = await trx.selectFrom("poll_invitations").select("email").where("poll_id", "=", poll._id).where("email", "<>", email).execute();
    if (to === email || others.some((other) => emailKeyOf(other.email) === key)) return refuse("duplicate", "Already invited.");
    const banned = await trx.selectFrom("poll_bans").select("email").where("poll_id", "=", poll._id).execute();
    if (banned.some((ban) => emailKeyOf(ban.email) === key)) return refuse("banned", "Banned from this poll.");
    if ((await isDeclined(trx, [key])).has(key)) return refuse("declined", DECLINED_MESSAGE);
    if (!isAllowed(to, config)) return refuse("not-launched", "CrowdPoll has not launched for this address yet.");

    await rememberInvitations(trx, poll._id, [row]);
    await trx
      .updateTable("poll_invitations")
      .set({
        email: to,
        sent_at: null,
        reminded_at: null,
        send_failed_at: null,
        accepted_at: null,
        token_hash: null,
        token_expires_at: null,
        token_used_at: null,
        delivery_ref: null,
        delivery_result: null,
        delivery_reason: null,
        delivery_at: null,
        seen_at: null
      })
      .where("poll_id", "=", poll._id)
      .where("email", "=", email)
      .execute();
    await restoreInvitations(trx, poll._id, [to]);
    await trx.deleteFrom("user_polls").where("poll_id", "=", poll._id).where("email", "=", email).where("relation", "=", "invited").execute();
    await upsertUserPolls(trx, [{ email: to, pid: poll._id, relation: "invited" }]);
    await trx.deleteFrom("votes").where("poll_id", "=", poll._id).where("email", "=", email).where(sql<boolean>`cardinality(choice_ids) = 0`).execute();
    await trx
      .insertInto("votes")
      .values({ poll_id: poll._id, email: to, user_name: "", choice_ids: [], voted_at: null })
      .onConflict((oc) => oc.columns(["poll_id", "email"]).doNothing())
      .execute();
    return { ok: true, from: email, to };
  });
  if (!outcome.ok) return outcome;
  await cache.del(INVITE_KEY(poll._id));
  await forgetTabs(cache, [email, to]);
  console.log(`[invitations] Fixed ${maskAddress(email)} to ${maskAddress(to)} on poll ${poll._id}`);
  return outcome;
}

/** How many invitees of each poll hold each status, for the admin list rows: one grouped query, derived as `statusOf` derives. */
export async function invitationCounts(db: Db, pids: string[]): Promise<Map<string, InvitationCounts>> {
  const counts = new Map<string, InvitationCounts>();
  if (pids.length === 0) return counts;
  const status = sql<keyof InvitationCounts>`(case
    when ${VOTED} then 'voted'
    when i.accepted_at is not null then 'opened'
    when ${DECLINED} or i.delivery_result in ('Complaint', 'Bounced') or i.send_failed_at is not null then 'failed'
    when i.seen_at is not null then 'seen'
    when i.delivery_result = 'Delivered' then 'delivered'
    when i.sent_at is not null then 'sent'
    else 'waiting' end)`;
  const rows = await db
    .selectFrom("poll_invitations as i")
    .select(["i.poll_id", status.as("status"), (eb) => eb.fn.countAll<string>().as("n")])
    .where("i.poll_id", "in", pids)
    .groupBy(["i.poll_id", sql`2`])
    .execute();
  for (const row of rows) {
    const entry = counts.get(row.poll_id) ?? noCounts();
    entry[row.status] = Number(row.n);
    counts.set(row.poll_id, entry);
  }
  return counts;
}

/** Stores the creator's IANA zone when it is one; anything else is ignored (A5). */
export async function storeTimeZone(db: Db, pid: string, value: unknown): Promise<void> {
  if (typeof value !== "string" || value === "") return;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
  } catch {
    return;
  }
  await db.updateTable("polls").set({ time_zone: value }).where("id", "=", pid).execute();
}
