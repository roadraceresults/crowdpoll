/**
 * The one status shown for an invitation and the counts built from it, then the addresses that asked for no more
 * invitations and the replacement of an address that could not be reached.
 */
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { clearPolls, forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { makePoll } from "./helpers/poll-fixtures.js";
import { findPoll, insertPoll, type Poll } from "../src/polls/store.js";
import { listInvitees, statusOf, statusReason, type StatusFacts } from "../src/invitations/invitations.js";
import { declineAddresses } from "../src/invitations/declines.js";
import { sendPendingInvitations } from "../src/invitations/sender.js";
import { emailKeyOf } from "../src/auth/emailKey.js";

const CREATOR = "creator-status@example.com";
const DECLINED = "This address has asked not to receive invitations.";
let ctx: TestContext;
let cookie = "";
let creatorId = "";

beforeAll(async () => {
  ctx = await startTestContext({ ENV_MAX_INVITATIONS_PER_DAY: "3", ENV_ALLOWED_EMAILS: "*@example.com,*@gmail.com" });
  const creator = await forgeSession(ctx, CREATOR);
  cookie = creator.cookie;
  creatorId = creator.userId;
});

afterAll(async () => {
  await ctx.stop();
});

beforeEach(async () => {
  await clearPolls(ctx);
  ctx.sent.length = 0;
});

async function seed(overrides: Partial<Poll> = {}): Promise<Poll> {
  const poll = makePoll({ pollState: "WAITING TO OPEN", pollVisibility: "Private Poll", pollSharingMode: "Invitation Only", voterCountLimit: 20, ...overrides });
  await insertPoll(ctx, poll, { id: creatorId, name: "Cree", email: CREATOR });
  return poll;
}

const post = (pid: string, body: Record<string, unknown>) =>
  request(ctx.app).post(`/api/admin/polls/${pid}/invitees`).set("Cookie", cookie).send(body);
const get = (pid: string) => request(ctx.app).get(`/api/admin/polls/${pid}/invitees`).set("Cookie", cookie);
const set = (pid: string, email: string, values: Record<string, unknown>) =>
  ctx.db.updateTable("poll_invitations").set(values).where("poll_id", "=", pid).where("email", "=", email).execute();
const row = (pid: string, email: string) =>
  ctx.db.selectFrom("poll_invitations").selectAll().where("poll_id", "=", pid).where("email", "=", email).executeTakeFirst();
const statuses = (body: { invitees: { email: string; status: string }[] }) => body.invitees.map((i) => [i.email, i.status]);

const NOTHING: StatusFacts = { voted: false, accepted_at: null, declined: false, delivery_result: null, send_failed_at: null, seen_at: null, sent_at: null };
const at = new Date("2026-12-01T10:00:00Z");

describe("statusOf", () => {
  const cases: [string, Partial<StatusFacts>, string, string | null][] = [
    ["a vote", { voted: true, sent_at: at }, "Voted", null],
    ["the poll opened by the invitee", { accepted_at: at, sent_at: at }, "Opened", null],
    ["an address that declined", { declined: true }, "Couldn't deliver", "declined"],
    ["a complaint", { delivery_result: "Complaint", sent_at: at }, "Couldn't deliver", "complaint"],
    ["a bounce", { delivery_result: "Bounced", sent_at: at }, "Couldn't deliver", "bounced"],
    ["a send that failed", { send_failed_at: at, sent_at: at }, "Couldn't deliver", "send-failed"],
    ["an email that was opened", { seen_at: at, delivery_result: "Delivered", sent_at: at }, "Seen", null],
    ["a delivery", { delivery_result: "Delivered", sent_at: at }, "Delivered", null],
    ["a send", { sent_at: at }, "Sent", null],
    ["nothing yet", {}, "Waiting", null]
  ];
  for (const [what, facts, status, reason] of cases) {
    it(`reads ${what} as ${status}`, () => {
      expect(statusOf({ ...NOTHING, ...facts })).toBe(status);
      expect(statusReason({ ...NOTHING, ...facts })).toBe(reason);
    });
  }

  it("lets what the site saw outrank a bounce, a complaint and a decline", () => {
    for (const failure of [{ delivery_result: "Bounced" }, { delivery_result: "Complaint" }, { declined: true }, { send_failed_at: at }]) {
      expect(statusOf({ ...NOTHING, ...failure, sent_at: at, accepted_at: at })).toBe("Opened");
      expect(statusOf({ ...NOTHING, ...failure, sent_at: at, voted: true })).toBe("Voted");
      expect(statusReason({ ...NOTHING, ...failure, sent_at: at, voted: true })).toBeNull();
    }
  });

  it("names the reasons in order: declined, complaint, bounced, send-failed", () => {
    expect(statusReason({ ...NOTHING, declined: true, delivery_result: "Complaint", send_failed_at: at })).toBe("declined");
    expect(statusReason({ ...NOTHING, delivery_result: "Complaint", send_failed_at: at })).toBe("complaint");
    expect(statusReason({ ...NOTHING, delivery_result: "Bounced", send_failed_at: at })).toBe("bounced");
  });

  it("lets a failure outrank Seen and Delivered", () => {
    expect(statusOf({ ...NOTHING, sent_at: at, seen_at: at, send_failed_at: at })).toBe("Couldn't deliver");
    expect(statusOf({ ...NOTHING, sent_at: at, seen_at: at, delivery_result: "Bounced" })).toBe("Couldn't deliver");
  });
});

describe("the invitee list", () => {
  /** Seven invitees, one in each status, entered in the order Waiting … Couldn't deliver. */
  async function oneOfEach(overrides: Partial<Poll> = {}): Promise<Poll> {
    const poll = await seed(overrides);
    await post(poll._id, { add: "waiting@example.com sent@example.com delivered@example.com seen@example.com opened@example.com voted@example.com bounced@example.com" }).expect(200);
    const now = new Date();
    await set(poll._id, "sent@example.com", { sent_at: now });
    await set(poll._id, "delivered@example.com", { sent_at: now, delivery_result: "Delivered" });
    await set(poll._id, "seen@example.com", { sent_at: now, delivery_result: "Delivered", seen_at: now });
    await set(poll._id, "opened@example.com", { sent_at: now, accepted_at: now });
    await set(poll._id, "voted@example.com", { sent_at: now, delivery_result: "Bounced" });
    await ctx.db.updateTable("votes").set({ choice_ids: ["c1"], voted_at: now }).where("poll_id", "=", poll._id).where("email", "=", "voted@example.com").execute();
    await set(poll._id, "bounced@example.com", { sent_at: now, delivery_result: "Bounced" });
    return poll;
  }

  it("puts the invitees that could not be reached first, then keeps the order they were entered in", async () => {
    const poll = await oneOfEach();
    const res = await get(poll._id).expect(200);
    expect(statuses(res.body)).toEqual([
      ["bounced@example.com", "Couldn't deliver"],
      ["waiting@example.com", "Waiting"],
      ["sent@example.com", "Sent"],
      ["delivered@example.com", "Delivered"],
      ["seen@example.com", "Seen"],
      ["opened@example.com", "Opened"],
      ["voted@example.com", "Voted"]
    ]);
    const bounced = res.body.invitees[0];
    expect(bounced.statusReason).toBe("bounced");
    expect(bounced.canFix).toBe(true);
    for (const invitee of res.body.invitees.slice(1)) {
      expect(invitee.statusReason, invitee.email).toBeUndefined();
      expect(invitee.canFix, invitee.email).toBe(false);
    }
  });

  it("counts one number per status, adding up to the invitation count, with accepted as opened plus voted", async () => {
    const poll = await oneOfEach();
    const { body } = await get(poll._id).expect(200);
    expect(body.counts).toEqual({ waiting: 1, sent: 1, delivered: 1, seen: 1, opened: 1, voted: 1, failed: 1 });
    expect(Object.values(body.counts as Record<string, number>).reduce((sum, n) => sum + n, 0)).toBe(body.invitationCount);
    expect(body.invitationCount).toBe(7);
    expect(body.acceptedCount).toBe(2);
  });

  it("gives the poll's row in the list the same counts", async () => {
    const poll = await oneOfEach();
    await ctx.db.insertInto("invitation_declines").values({ email_key: emailKeyOf("waiting@example.com") }).execute();
    const list = (await get(poll._id).expect(200)).body;
    expect(list.counts).toEqual({ waiting: 0, sent: 1, delivered: 1, seen: 1, opened: 1, voted: 1, failed: 2 });
    const rows = (await request(ctx.app).get("/api/admin/polls").set("Cookie", cookie).expect(200)).body.polls;
    const listed = rows.find((p: { pid: string }) => p.pid === poll._id);
    expect(listed.invitationCounts).toEqual(list.counts);
    expect(listed.acceptedCount).toBe(list.acceptedCount);
    expect(listed.invitationCount).toBe(7);
  });

  it("gives no invitation counts to a poll that is not invitation-only", async () => {
    const open = makePoll({ pollState: "OPEN" });
    await insertPoll(ctx, open, { id: creatorId, name: "Cree", email: CREATOR });
    const rows = (await request(ctx.app).get("/api/admin/polls").set("Cookie", cookie).expect(200)).body.polls;
    expect(rows.find((p: { pid: string }) => p.pid === open._id)).not.toHaveProperty("invitationCounts");
  });

  it("says what the waiting invitations wait for: the start of voting, the start date, or the daily limit", async () => {
    const draft = await seed({ pollState: "INITIALIZED" });
    await post(draft._id, { add: "a@example.com b@example.com" }).expect(200);
    expect((await get(draft._id)).body.pendingSend).toEqual({ count: 2, when: "voting-starts" });

    const startAt = new Date(Date.now() + 2 * 86_400_000);
    const scheduled = await seed({ startAt });
    await post(scheduled._id, { add: "a@example.com" }).expect(200);
    expect((await get(scheduled._id)).body.pendingSend).toEqual({ count: 1, when: "start-date", startAt: startAt.toISOString() });

    const open = await seed({ pollState: "OPEN" });
    await ctx.db.insertInto("invitation_emails").values([1, 2, 3].map(() => ({ creator_id: creatorId, sent_at: new Date() }))).execute();
    await post(open._id, { add: "a@example.com b@example.com" }).expect(200);
    expect((await get(open._id)).body.pendingSend).toEqual({ count: 2, when: "daily-limit" });
  });

  it("leaves pendingSend out when nothing waits, and while an open poll's invitations are going out", async () => {
    const poll = await seed();
    expect((await get(poll._id)).body).not.toHaveProperty("pendingSend");
    await post(poll._id, { add: "a@example.com" }).expect(200);
    await set(poll._id, "a@example.com", { sent_at: new Date() });
    expect((await get(poll._id)).body).not.toHaveProperty("pendingSend");

    const open = await seed({ pollState: "OPEN" });
    await ctx.db.insertInto("poll_invitations").values({ poll_id: open._id, email: "late@example.com", position: 0 }).execute();
    const list = await listInvitees(ctx.db, (await findPoll(ctx.db, open._id))!, ctx.config);
    expect(list.counts.waiting).toBe(1);
    expect(list.pendingSend).toBeUndefined();
  });

  it("keeps delivery results, Seen times and invitation counts out of what voters are sent", async () => {
    const poll = await oneOfEach({ pollState: "OPEN" });
    const voter = await forgeSession(ctx, "seen@example.com");
    const payloads = [
      await request(ctx.app).get("/api/me/polls?tab=newest").set("Cookie", voter.cookie),
      await request(ctx.app).get(`/api/polls/${poll._id}`).set("Cookie", voter.cookie)
    ];
    expect(payloads[0]!.status).toBe(200);
    for (const res of payloads) {
      const text = JSON.stringify(res.body);
      for (const word of ["delivery", "seenAt", "seen_at", "invitationCounts", "statusReason", "Couldn't deliver", "Bounced", "pendingSend"]) {
        expect(text, word).not.toContain(word);
      }
    }
  });
});

describe("declines and fix", () => {
  it("refuses a declined address on add, by email key, and still adds the others", async () => {
    await declineAddresses(ctx.db, ["No.More@gmail.com"]);
    const poll = await seed();
    const res = await post(poll._id, { add: "ann@example.com nomore+polls@gmail.com bob@example.com" }).expect(200);
    expect(res.body.results).toEqual([
      { email: "ann@example.com", outcome: "added" },
      { email: "nomore+polls@gmail.com", outcome: "declined", reason: DECLINED },
      { email: "bob@example.com", outcome: "added" }
    ]);
    expect(statuses(res.body)).toEqual([["ann@example.com", "Waiting"], ["bob@example.com", "Waiting"]]);
  });

  it("remembers a declined address once, keeping its first date", async () => {
    const first = new Date("2026-11-01T00:00:00Z");
    await declineAddresses(ctx.db, ["x@example.com"], first);
    await declineAddresses(ctx.db, ["X@example.com", "x+tag@example.com"], new Date());
    const rows = await ctx.db.selectFrom("invitation_declines").selectAll().execute();
    expect(rows).toHaveLength(1);
    expect(new Date(rows[0]!.declined_at).toISOString()).toBe(first.toISOString());
  });

  it("shows an invitee whose address declined as Couldn't deliver, with no resend, and refuses a resend with 409 declined", async () => {
    const poll = await seed({ pollState: "OPEN" });
    await ctx.db.insertInto("poll_invitations").values({ poll_id: poll._id, email: "gone@example.com", position: 0, sent_at: new Date(Date.now() - 3 * 86_400_000) }).execute();
    await declineAddresses(ctx.db, ["gone@example.com"]);
    const listed = (await get(poll._id).expect(200)).body.invitees[0];
    expect(listed).toMatchObject({ status: "Couldn't deliver", statusReason: "declined", canResend: false, resendBlockedReason: DECLINED, canFix: true });
    const res = await post(poll._id, { resend: "gone@example.com" });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe("declined");
    expect(ctx.sent).toHaveLength(0);
  });

  it("blocks the resend of an invitation that was reported as spam, and allows one that bounced", async () => {
    const poll = await seed({ pollState: "OPEN" });
    const sentAt = new Date();
    await ctx.db.insertInto("poll_invitations").values([
      { poll_id: poll._id, email: "spam@example.com", position: 0, sent_at: sentAt, delivery_result: "Complaint" },
      { poll_id: poll._id, email: "bounce@example.com", position: 1, sent_at: sentAt, delivery_result: "Bounced" }
    ]).execute();
    const byEmail = Object.fromEntries((await get(poll._id)).body.invitees.map((i: { email: string }) => [i.email, i]));
    expect(byEmail["spam@example.com"]).toMatchObject({ canResend: false, resendBlockedReason: DECLINED, statusReason: "complaint" });
    expect(byEmail["bounce@example.com"]).toMatchObject({ canResend: true, resendBlockedReason: null, statusReason: "bounced" });
    expect((await post(poll._id, { resend: "spam@example.com" })).status).toBe(409);
  });

  it("never emails a waiting invitation whose address has declined", async () => {
    const poll = await seed({ pollState: "OPEN" });
    await ctx.db.insertInto("poll_invitations").values([
      { poll_id: poll._id, email: "fine@example.com", position: 0 },
      { poll_id: poll._id, email: "gone@example.com", position: 1 }
    ]).execute();
    await declineAddresses(ctx.db, ["gone@example.com"]);
    await sendPendingInvitations({ db: ctx.db, config: ctx.config });
    await sendPendingInvitations({ db: ctx.db, config: ctx.config });
    expect(ctx.sent.map((mail) => mail.to)).toEqual(["fine@example.com"]);
    expect((await row(poll._id, "gone@example.com"))!.sent_at).toBeNull();
    expect(statuses((await get(poll._id)).body)).toEqual([["gone@example.com", "Couldn't deliver"], ["fine@example.com", "Sent"]]);
  });

  /** A poll with three invitees; the middle one bounced after being emailed. */
  async function withBounce(overrides: Partial<Poll> = {}): Promise<Poll> {
    const poll = await seed(overrides);
    const sentAt = new Date(Date.now() - 3_600_000);
    await ctx.db.insertInto("poll_invitations").values([
      { poll_id: poll._id, email: "first@example.com", position: 0, sent_at: sentAt },
      { poll_id: poll._id, email: "typo@exmaple.com", position: 1, sent_at: sentAt, reminded_at: sentAt, delivery_ref: "a".repeat(32), delivery_result: "Bounced", delivery_reason: "General", delivery_at: sentAt, seen_at: sentAt, token_hash: "hash", token_expires_at: new Date(Date.now() + 86_400_000) },
      { poll_id: poll._id, email: "last@example.com", position: 2, sent_at: sentAt }
    ]).execute();
    await ctx.db.updateTable("polls").set({ invited_count: 3 }).where("id", "=", poll._id).execute();
    return poll;
  }

  it("answers 404 for an address that is not invited, and 409 not-failed for one that was reached", async () => {
    const poll = await withBounce();
    expect((await post(poll._id, { fix: { email: "nobody@example.com", to: "x@example.com" } })).status).toBe(404);
    const res = await post(poll._id, { fix: { email: "first@example.com", to: "x@example.com" } });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe("not-failed");
  });

  it("refuses a corrected address that is invalid, already invited, banned, declined or not launched", async () => {
    const poll = await withBounce();
    await ctx.db.insertInto("poll_bans").values({ poll_id: poll._id, email: "banned@example.com" }).execute();
    await declineAddresses(ctx.db, ["gone@example.com"]);
    const refusals: [string, string][] = [
      ["not-an-address", "invalid"],
      ["first@example.com", "duplicate"],
      ["first+again@example.com", "duplicate"],
      ["banned@example.com", "banned"],
      ["gone+tag@example.com", "declined"],
      ["someone@elsewhere.org", "not-launched"]
    ];
    for (const [to, error] of refusals) {
      const res = await post(poll._id, { fix: { email: "typo@exmaple.com", to } });
      expect(res.status, to).toBe(400);
      expect(res.body.error, to).toBe(error);
      expect(res.body.message, to).toEqual(expect.any(String));
    }
    expect(await row(poll._id, "typo@exmaple.com")).toBeDefined();
    expect((await post(poll._id, { fix: { email: "typo@exmaple.com" } })).status).toBe(400);
  });

  it("replaces the address in place: same position and count, a clean invitation, the old address remembered", async () => {
    const poll = await withBounce();
    const res = await post(poll._id, { fix: { email: "typo@exmaple.com", to: "Typo@Example.com" } }).expect(200);
    expect(res.body.fixed).toEqual({ from: "typo@exmaple.com", to: "typo@example.com" });
    expect(res.body.invitationCount).toBe(3);
    expect(statuses(res.body)).toEqual([["first@example.com", "Sent"], ["typo@example.com", "Waiting"], ["last@example.com", "Sent"]]);
    expect(res.body.pendingSend).toEqual({ count: 1, when: "voting-starts" });
    expect(await row(poll._id, "typo@exmaple.com")).toBeUndefined();
    const fixed = (await row(poll._id, "typo@example.com"))!;
    expect(fixed.position).toBe(1);
    for (const column of ["sent_at", "reminded_at", "send_failed_at", "accepted_at", "token_hash", "token_expires_at", "token_used_at", "delivery_ref", "delivery_result", "delivery_reason", "delivery_at", "seen_at"] as const) {
      expect(fixed[column], column).toBeNull();
    }
    const history = await ctx.db.selectFrom("invitation_history").selectAll().where("poll_id", "=", poll._id).execute();
    expect(history.map((h) => h.email_key)).toEqual([emailKeyOf("typo@exmaple.com")]);
    expect((await ctx.db.selectFrom("polls").select("invited_count").where("id", "=", poll._id).executeTakeFirstOrThrow()).invited_count).toBe(3);
    expect(ctx.sent).toHaveLength(0);
  });

  it("emails the corrected address at once on an open poll, counted against the daily limit", async () => {
    const poll = await withBounce({ pollState: "OPEN" });
    const before = await ctx.db.selectFrom("invitation_emails").selectAll().where("creator_id", "=", creatorId).execute();
    const res = await post(poll._id, { fix: { email: "typo@exmaple.com", to: "typo@example.com" } }).expect(200);
    expect(ctx.sent.map((mail) => mail.to)).toEqual(["typo@example.com"]);
    expect(statuses(res.body)).toContainEqual(["typo@example.com", "Sent"]);
    expect(res.body).not.toHaveProperty("pendingSend");
    const after = await ctx.db.selectFrom("invitation_emails").selectAll().where("creator_id", "=", creatorId).execute();
    expect(after.length).toBe(before.length + 1);
    expect((await row(poll._id, "typo@example.com"))!.delivery_ref).toMatch(/^[0-9a-f]{32}$/);
  });

  it("answers 200 at the daily limit too: the row is fixed and waits for the limit", async () => {
    const poll = await withBounce({ pollState: "OPEN" });
    await ctx.db.insertInto("invitation_emails").values([1, 2, 3].map(() => ({ creator_id: creatorId, sent_at: new Date() }))).execute();
    const res = await post(poll._id, { fix: { email: "typo@exmaple.com", to: "typo@example.com" } });
    expect(res.status).toBe(200);
    expect(statuses(res.body)).toContainEqual(["typo@example.com", "Waiting"]);
    expect(res.body.pendingSend).toEqual({ count: 1, when: "daily-limit" });
    expect(ctx.sent).toHaveLength(0);
  });

  it("lets only the poll's creator or an administrator fix, and answers 404 to anyone else", async () => {
    const poll = await withBounce();
    const other = await forgeSession(ctx, "someone-else@example.com");
    const res = await request(ctx.app).post(`/api/admin/polls/${poll._id}/invitees`).set("Cookie", other.cookie).send({ fix: { email: "typo@exmaple.com", to: "typo@example.com" } });
    expect(res.status).toBe(404);
    expect(await row(poll._id, "typo@exmaple.com")).toBeDefined();
  });
});
