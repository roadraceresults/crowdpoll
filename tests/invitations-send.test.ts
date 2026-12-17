import request from "supertest";
import type { Transporter } from "nodemailer";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearPolls, forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { makePoll, polls } from "./helpers/poll-fixtures.js";
import { insertPoll, type Poll, type PollState } from "../src/polls/store.js";
import { sendLoginLink, setTransport } from "../src/email/mailer.js";
import { sendPendingInvitations, sendReminder } from "../src/invitations/sender.js";
import { buildSweepSchedules } from "../src/polls/sweeps.js";

const CREATOR = "creator-send@example.com";
let ctx: TestContext;
let cookie = "";
let creatorId = "";

function capture(): void {
  setTransport({
    sendMail: async (opts: { to: string; subject: string; text: string; html: string }) => {
      ctx.sent.push({ to: String(opts.to), subject: String(opts.subject), text: String(opts.text), html: String(opts.html) });
      return { messageId: `test-${ctx.sent.length}` };
    }
  } as unknown as Transporter);
}

beforeAll(async () => {
  ctx = await startTestContext({ ENV_MAX_INVITATIONS_PER_DAY: "2" });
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
  capture();
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function seed(pollState: PollState, overrides: Partial<Poll> = {}): Promise<Poll> {
  const poll = makePoll({ pollState, pollVisibility: "Private Poll", pollSharingMode: "Invitation Only", ...overrides });
  await insertPoll(ctx, poll, { id: creatorId, name: "Cree", email: CREATOR });
  return poll;
}

const add = (pid: string, text: string) =>
  request(ctx.app).post(`/api/admin/polls/${pid}/invitees`).set("Cookie", cookie).send({ add: text });

const tick = () => sendPendingInvitations({ db: ctx.db, config: ctx.config });

async function until(check: () => boolean | Promise<boolean>): Promise<void> {
  for (let i = 0; i < 100 && !(await check()); i += 1) await new Promise((r) => setTimeout(r, 20));
}

async function state(pid: string) {
  return ctx.db
    .selectFrom("poll_invitations")
    .select(["email", "sent_at", "send_failed_at"])
    .where("poll_id", "=", pid)
    .orderBy("position")
    .execute();
}

const sends = async () => (await ctx.db.selectFrom("invitation_emails").selectAll().execute()).length;

describe("sending invitations", () => {
  it("emails each address added to an OPEN poll once, after the response", async () => {
    const poll = await seed("OPEN");
    const res = await add(poll._id, "ann@example.com bob@example.com");
    expect(res.status).toBe(200);
    await until(() => ctx.sent.length === 2);
    expect(ctx.sent.map((m) => m.to).sort()).toEqual(["ann@example.com", "bob@example.com"]);
    expect(ctx.sent[0]!.subject).toBe('creator-send invited you to a private poll on CrowdPoll: "Test Poll"');
    expect(ctx.sent[0]!.text).toContain(`http://localhost:8080/invite?PID=${poll._id}&token=`);
    await tick();
    expect(ctx.sent).toHaveLength(2);
    expect(await sends()).toBe(2);
  });

  it("the invitation sweep runs at ENV_INVITATION_SWEEP_INTERVAL, and the counter flush at ENV_COUNTER_FLUSH_SWEEP_INTERVAL (feature 20261028 R10)", () => {
    const intervals = Object.fromEntries(buildSweepSchedules(ctx.config, ctx).map((s) => [s.name, s.intervalMs]));
    expect(ctx.config.invitationSweepIntervalMs).toBe(30_000);
    expect(intervals.invitationSweep).toBe(ctx.config.invitationSweepIntervalMs);
    expect(Object.fromEntries(buildSweepSchedules({ ...ctx.config, invitationSweepIntervalMs: 7000 }, ctx).map((s) => [s.name, s.intervalMs])).invitationSweep).toBe(7000);
    expect(intervals.counterFlushSweep).toBe(ctx.config.counterFlushSweepIntervalMs);
    expect(intervals.scheduleSweep).toBe(ctx.config.pollDateCheckSweepIntervalMs);
    expect(intervals.outboxDrainSweep).toBe(ctx.config.outboxDrainSweepIntervalMs);
    expect(intervals.trendingSweep).toBe(ctx.config.trendingPollsRecomputeSweepIntervalMs);
    expect(intervals.newestSweep).toBe(ctx.config.newestPollsRecomputeSweepIntervalMs);
  });

  it("sends nothing before the poll opens, then one tick sends every pending invitation", async () => {
    for (const pollState of ["INITIALIZED", "AWAITING APPROVAL", "REJECTED", "WAITING TO OPEN"] as const) {
      const poll = await seed(pollState);
      await add(poll._id, "ann@example.com");
      await tick();
      expect(ctx.sent, pollState).toEqual([]);
      await polls(ctx).updateOne({ _id: poll._id }, { $set: { pollState: "OPEN" } });
      await tick();
      expect(ctx.sent.map((m) => m.to), pollState).toEqual(["ann@example.com"]);
      await clearPolls(ctx);
      ctx.sent.length = 0;
    }
  });

  it("sends the oldest within the daily allowance and the rest once the window frees", async () => {
    const poll = await seed("WAITING TO OPEN");
    await add(poll._id, "first@example.com");
    await add(poll._id, "second@example.com");
    await add(poll._id, "third@example.com");
    await ctx.db.updateTable("poll_invitations").set({ added_at: new Date(Date.now() - 1000) }).where("email", "=", "first@example.com").execute();
    await polls(ctx).updateOne({ _id: poll._id }, { $set: { pollState: "OPEN" } });
    await tick();
    expect(ctx.sent.map((m) => m.to)).toEqual(["first@example.com", "second@example.com"]);
    expect((await state(poll._id)).find((r) => r.email === "third@example.com")!.sent_at).toBeNull();

    await ctx.db.updateTable("invitation_emails").set({ sent_at: new Date(Date.now() - 25 * 3_600_000) }).execute();
    await tick();
    expect(ctx.sent.map((m) => m.to)).toEqual(["first@example.com", "second@example.com", "third@example.com"]);
  });

  it("never sends one invitation twice when the route and a sweep tick race", async () => {
    const poll = await seed("WAITING TO OPEN");
    await add(poll._id, "ann@example.com bob@example.com");
    await polls(ctx).updateOne({ _id: poll._id }, { $set: { pollState: "OPEN" } });
    await Promise.all([tick(), tick(), sendPendingInvitations({ db: ctx.db, config: ctx.config }, poll._id)]);
    expect(ctx.sent.map((m) => m.to).sort()).toEqual(["ann@example.com", "bob@example.com"]);
    expect(await sends()).toBe(2);
  });

  it("sends nothing again after EDITING, but sends an address added while EDITING", async () => {
    const poll = await seed("OPEN");
    await add(poll._id, "ann@example.com");
    await until(() => ctx.sent.length === 1);
    await polls(ctx).updateOne({ _id: poll._id }, { $set: { pollState: "EDITING", pollStateBeforeEditUpdate: "OPEN" } });
    await add(poll._id, "bob@example.com");
    await tick();
    expect(ctx.sent).toHaveLength(1);
    await polls(ctx).updateOne({ _id: poll._id }, { $set: { pollState: "OPEN", pollStateBeforeEditUpdate: null } });
    await tick();
    expect(ctx.sent.map((m) => m.to)).toEqual(["ann@example.com", "bob@example.com"]);
  });

  it("never sends for a poll closed before it opened", async () => {
    const poll = await seed("WAITING TO OPEN");
    await add(poll._id, "ann@example.com");
    await polls(ctx).updateOne({ _id: poll._id }, { $set: { pollState: "CLOSED" } });
    await tick();
    expect(ctx.sent).toEqual([]);
  });

  it("marks a failed send, counts the attempt and logs only masked addresses", async () => {
    const log = vi.spyOn(console, "log");
    setTransport({
      sendMail: async () => {
        throw new Error("boom");
      }
    } as unknown as Transporter);
    const poll = await seed("WAITING TO OPEN");
    await add(poll._id, "ann@example.com");
    await polls(ctx).updateOne({ _id: poll._id }, { $set: { pollState: "OPEN" } });
    await tick();
    const [row] = await state(poll._id);
    expect(row!.sent_at).not.toBeNull();
    expect(row!.send_failed_at).not.toBeNull();
    expect(await sends()).toBe(1);
    await tick();
    expect(await sends()).toBe(1);
    const lines = log.mock.calls.map((c) => c.join(" "));
    expect(lines.some((l) => l.includes("a•••@example.com"))).toBe(true);
    expect(lines.some((l) => l.includes("ann@example.com"))).toBe(false);
  });
});

describe("the custom email message in sent invitations", () => {
  const BOX = "border-radius:8px";

  it("sends the message current at each send, in invitations and reminders", async () => {
    const poll = await seed("WAITING TO OPEN", { invitationMessage: "Hi **all**\n<b>x</b>" });
    await add(poll._id, "ann@example.com");
    await polls(ctx).updateOne({ _id: poll._id }, { $set: { pollState: "OPEN" } });
    await tick();
    expect(ctx.sent).toHaveLength(1);
    expect(ctx.sent[0]!.html).toContain("Hi <strong>all</strong><br>&lt;b&gt;x&lt;/b&gt;");
    expect(ctx.sent[0]!.text).toContain("Hi all\n<b>x</b>");

    await polls(ctx).updateOne({ _id: poll._id }, { $set: { invitationMessage: "Changed *now*" } });
    await sendReminder({ db: ctx.db, config: ctx.config }, poll._id, "ann@example.com");
    expect(ctx.sent).toHaveLength(2);
    expect(ctx.sent[1]!.subject.startsWith("Reminder: ")).toBe(true);
    expect(ctx.sent[1]!.html).toContain("Changed <em>now</em>");
    expect(ctx.sent[1]!.html).not.toContain("Hi <strong>all</strong>");
    expect(ctx.sent[0]!.html).toContain("Hi <strong>all</strong>");
  });

  it("carries the box when the button links to the poll instead of signing in", async () => {
    const poll = await seed("WAITING TO OPEN", { invitationMessage: "Please **vote**" });
    await add(poll._id, "ann@example.com");
    await polls(ctx).updateOne({ _id: poll._id }, { $set: { pollState: "OPEN" } });
    await sendPendingInvitations({ db: ctx.db, config: { ...ctx.config, nativeSignin: false } });
    expect(ctx.sent).toHaveLength(1);
    expect(ctx.sent[0]!.text).toContain(`http://localhost:8080/?PID=${poll._id}`);
    expect(ctx.sent[0]!.html).toContain("Please <strong>vote</strong>");
    expect(ctx.sent[0]!.html).toContain(BOX);
  });

  it("sends no box for a poll without a message", async () => {
    const poll = await seed("WAITING TO OPEN");
    await add(poll._id, "ann@example.com");
    await polls(ctx).updateOne({ _id: poll._id }, { $set: { pollState: "OPEN" } });
    await tick();
    expect(ctx.sent[0]!.html).not.toContain("<div");
  });
});

describe("what an invitation asks the mail service to report on", () => {
  const SES = { ENV_EMAIL_TRANSPORT: "ses", ENV_SES_REGION: "ca-central-1", ENV_SES_ACCESS_KEY_ID: "key-id", ENV_SES_SECRET_ACCESS_KEY: "secret-key" };
  const TOPIC = "arn:aws:sns:ca-central-1:123456789012:crowdpoll-email-events";
  type Asked = { to: string; ses?: { ConfigurationSetName: string; EmailTags: { Name: string; Value: string }[] } };
  let tagged: TestContext;
  let taggedCookie = "";
  let taggedCreator = "";
  let asked: Asked[] = [];

  function captureAsked(): void {
    setTransport({
      sendMail: async (opts: Asked) => {
        asked.push({ to: String(opts.to), ...(opts.ses ? { ses: opts.ses } : {}) });
        return { messageId: `test-${asked.length}` };
      }
    } as unknown as Transporter);
  }

  beforeAll(async () => {
    tagged = await startTestContext({ ...SES, ENV_SES_CONFIGURATION_SET: "crowdpoll-invitations", ENV_EMAIL_EVENTS_TOPIC_ARN: TOPIC, ENV_INVITATION_RESEND_WAIT: "1000" });
    const creator = await forgeSession(tagged, "creator-tagged@example.com");
    taggedCookie = creator.cookie;
    taggedCreator = creator.userId;
  });
  afterAll(async () => {
    await tagged.stop();
  });
  beforeEach(async () => {
    await clearPolls(tagged);
    asked = [];
    captureAsked();
  });

  async function openPoll(): Promise<Poll> {
    const poll = makePoll({ pollState: "OPEN", pollVisibility: "Private Poll", pollSharingMode: "Invitation Only" });
    await insertPoll(tagged, poll, { id: taggedCreator, name: "Cree", email: "creator-tagged@example.com" });
    return poll;
  }
  const act = (pid: string, body: Record<string, unknown>) =>
    request(tagged.app).post(`/api/admin/polls/${pid}/invitees`).set("Cookie", taggedCookie).send(body);
  const refOf = async (pid: string, email: string) =>
    (await tagged.db.selectFrom("poll_invitations").select("delivery_ref").where("poll_id", "=", pid).where("email", "=", email).executeTakeFirstOrThrow()).delivery_ref;
  const expected = (ref: string | null) => ({ ConfigurationSetName: "crowdpoll-invitations", EmailTags: [{ Name: "invitation", Value: ref }] });

  it("names the configuration set and the invitation's own tag on its first send", async () => {
    const poll = await openPoll();
    await act(poll._id, { add: "ann@example.com bob@example.com" }).expect(200);
    await until(() => asked.length === 2);
    const refs = [];
    for (const mail of asked) {
      const ref = await refOf(poll._id, mail.to);
      expect(ref).toMatch(/^[0-9a-f]{32}$/);
      expect(mail.ses).toEqual(expected(ref));
      refs.push(ref);
    }
    expect(new Set(refs).size).toBe(2);
  });

  it("gives a resend a new tag and forgets what was reported about the earlier send", async () => {
    const poll = await openPoll();
    await act(poll._id, { add: "ann@example.com" }).expect(200);
    await until(() => asked.length === 1);
    const first = await refOf(poll._id, "ann@example.com");
    await tagged.db
      .updateTable("poll_invitations")
      .set({ sent_at: new Date(Date.now() - 60_000), delivery_result: "Delivered", delivery_at: new Date(), seen_at: new Date() })
      .where("poll_id", "=", poll._id)
      .execute();
    await act(poll._id, { resend: "ann@example.com" }).expect(200);
    await until(() => asked.length === 2);
    const second = await refOf(poll._id, "ann@example.com");
    expect(second).toMatch(/^[0-9a-f]{32}$/);
    expect(second).not.toBe(first);
    expect(asked[1]!.ses).toEqual(expected(second));
    const row = await tagged.db.selectFrom("poll_invitations").selectAll().where("poll_id", "=", poll._id).executeTakeFirstOrThrow();
    expect([row.delivery_result, row.delivery_at, row.seen_at]).toEqual([null, null, null]);
  });

  it("tags the send that follows a fixed address with that invitation's new tag", async () => {
    const poll = await openPoll();
    await tagged.db.insertInto("poll_invitations").values({ poll_id: poll._id, email: "typo@exmaple.com", position: 0, sent_at: new Date(), delivery_ref: "b".repeat(32), delivery_result: "Bounced" }).execute();
    await act(poll._id, { fix: { email: "typo@exmaple.com", to: "typo@example.com" } }).expect(200);
    expect(asked.map((mail) => mail.to)).toEqual(["typo@example.com"]);
    const ref = await refOf(poll._id, "typo@example.com");
    expect(ref).not.toBe("b".repeat(32));
    expect(asked[0]!.ses).toEqual(expected(ref));
  });

  it("asks nothing for a login email", async () => {
    await sendLoginLink("ann@example.com", "http://localhost:8080/api/auth/verify?token=t", "a2b3");
    expect(asked).toEqual([{ to: "ann@example.com" }]);
  });

  it("asks nothing for an invitation while the two settings are unset, though the invitation still gets its tag", async () => {
    const poll = await seed("OPEN");
    setTransport({
      sendMail: async (opts: Asked) => {
        asked.push({ to: String(opts.to), ...(opts.ses ? { ses: opts.ses } : {}) });
        return { messageId: "plain" };
      }
    } as unknown as Transporter);
    await add(poll._id, "ann@example.com").expect(200);
    await until(() => asked.length === 1);
    expect(asked).toEqual([{ to: "ann@example.com" }]);
  });
});
