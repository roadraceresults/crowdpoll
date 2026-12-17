/**
 * The route Amazon SNS posts delivery reports to. The signature check is answered by the test; the check itself has
 * its own suite.
 */
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearPolls, forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { makePoll } from "./helpers/poll-fixtures.js";
import { insertPoll, type Poll } from "../src/polls/store.js";
import { emailKeyOf } from "../src/auth/emailKey.js";
import { EMAIL_EVENTS_PER_MINUTE } from "../src/auth/auth.js";
import type { SnsMessage } from "../src/email/snsSignature.js";

const TOPIC = "arn:aws:sns:ca-central-1:123456789012:crowdpoll-email-events";
const SES = { ENV_EMAIL_TRANSPORT: "ses", ENV_SES_REGION: "ca-central-1", ENV_SES_ACCESS_KEY_ID: "key-id", ENV_SES_SECRET_ACCESS_KEY: "secret-key" };
const REF = "0123456789abcdef0123456789abcdef";
const INVITEE = "invitee.person@example.com";

let ctx: TestContext;
let creatorId = "";
let poll: Poll;
let verified: SnsMessage[] = [];
let accept = true;
let fetched: string[] = [];
let caller = 0;

beforeAll(async () => {
  ctx = await startTestContext(
    { ...SES, ENV_SES_CONFIGURATION_SET: "crowdpoll-invitations", ENV_EMAIL_EVENTS_TOPIC_ARN: TOPIC },
    {
      emailEvents: {
        verify: async (message) => {
          verified.push(message);
          return accept;
        },
        fetch: (async (input: RequestInfo | URL) => {
          fetched.push(String(input));
          return new Response("ok");
        }) as typeof fetch
      }
    }
  );
  creatorId = (await forgeSession(ctx, "creator-events@example.com")).userId;
});

afterAll(async () => {
  await ctx.stop();
});

beforeEach(async () => {
  await clearPolls(ctx);
  verified = [];
  fetched = [];
  accept = true;
  poll = makePoll({ pollState: "OPEN", pollVisibility: "Private Poll", pollSharingMode: "Invitation Only" });
  await insertPoll(ctx, poll, { id: creatorId, name: "Cree", email: "creator-events@example.com" });
  await ctx.db.insertInto("poll_invitations").values({ poll_id: poll._id, email: INVITEE, position: 0, sent_at: new Date(), delivery_ref: REF }).execute();
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** Posts as Amazon SNS does: JSON in a text/plain body. Each call comes from its own address unless one is given. */
const send = (body: string | object, ip = `198.51.100.${(caller += 1) % 250}`) =>
  request(ctx.app)
    .post("/api/email-events")
    .set("Content-Type", "text/plain; charset=UTF-8")
    .set("X-Forwarded-For", ip)
    .send(typeof body === "string" ? body : JSON.stringify(body));

const notification = (event: object, overrides: Partial<SnsMessage> = {}) => ({
  Type: "Notification",
  MessageId: "m-1",
  TopicArn: TOPIC,
  Message: JSON.stringify(event),
  Timestamp: "2026-12-11T10:00:00.000Z",
  SignatureVersion: "2",
  Signature: "signature",
  SigningCertURL: "https://sns.ca-central-1.amazonaws.com/cert.pem",
  ...overrides
});
const mail = (ref: string | null = REF) => ({ tags: ref === null ? {} : { invitation: [ref] }, destination: [INVITEE] });
const invitation = () =>
  ctx.db.selectFrom("poll_invitations").selectAll().where("poll_id", "=", poll._id).where("email", "=", INVITEE).executeTakeFirstOrThrow();
const declines = async () => (await ctx.db.selectFrom("invitation_declines").select("email_key").execute()).map((row) => row.email_key);

describe("what is accepted", () => {
  it("refuses another topic, a body that is not JSON and an oversized body with 400, before any signature work", async () => {
    expect((await send(notification({ eventType: "Delivery", mail: mail() }, { TopicArn: "arn:aws:sns:ca-central-1:123456789012:other" }))).status).toBe(400);
    expect((await send("not json")).status).toBe(400);
    expect((await send("[1, 2]")).status).toBe(400);
    expect((await send(notification({ eventType: "Delivery", mail: mail(), padding: "x".repeat(160_000) }))).status).toBe(400);
    expect(verified).toEqual([]);
    expect((await invitation()).delivery_result).toBeNull();
  });

  it("answers 403 and does nothing when the signature does not verify", async () => {
    accept = false;
    const res = await send(notification({ eventType: "Bounce", bounce: { bounceType: "Permanent", bounceSubType: "General" }, mail: mail() }));
    expect(res.status).toBe(403);
    expect(verified).toHaveLength(1);
    expect((await invitation()).delivery_result).toBeNull();
    const confirmation = await send({ Type: "SubscriptionConfirmation", TopicArn: TOPIC, SubscribeURL: "https://sns.ca-central-1.amazonaws.com/?Action=ConfirmSubscription" });
    expect(confirmation.status).toBe(403);
    expect(fetched).toEqual([]);
  });

  it("confirms a subscription by fetching its address, and only an address Amazon SNS serves", async () => {
    const url = "https://sns.ca-central-1.amazonaws.com/?Action=ConfirmSubscription&Token=abc";
    expect((await send({ Type: "SubscriptionConfirmation", TopicArn: TOPIC, SubscribeURL: url })).status).toBe(200);
    expect(fetched).toEqual([url]);
    for (const bad of ["https://attacker.example/confirm", "http://sns.ca-central-1.amazonaws.com/?Action=ConfirmSubscription", "https://sns.ca-central-1.amazonaws.com.attacker.example/"]) {
      expect((await send({ Type: "SubscriptionConfirmation", TopicArn: TOPIC, SubscribeURL: bad })).status).toBe(200);
    }
    expect(fetched).toEqual([url]);
  });

  it("needs no session and sets no cookie", async () => {
    const res = await send(notification({ eventType: "Delivery", mail: mail() }));
    expect(res.status).toBe(200);
    expect(res.headers["set-cookie"]).toBeUndefined();
  });
});

describe("what a report records", () => {
  it("records a delivery", async () => {
    const res = await send(notification({ eventType: "Delivery", mail: mail() }));
    expect(res.status).toBe(200);
    const row = await invitation();
    expect(row.delivery_result).toBe("Delivered");
    expect(row.delivery_at).not.toBeNull();
  });

  it("records a permanent bounce with its kind, and ignores a transient one", async () => {
    await send(notification({ eventType: "Bounce", bounce: { bounceType: "Transient", bounceSubType: "MailboxFull" }, mail: mail() })).expect(200);
    expect((await invitation()).delivery_result).toBeNull();
    await send(notification({ eventType: "Bounce", bounce: { bounceType: "Permanent", bounceSubType: "NoEmail".padEnd(150, "x") }, mail: mail() })).expect(200);
    const row = await invitation();
    expect(row.delivery_result).toBe("Bounced");
    expect(row.delivery_reason).toHaveLength(100);
  });

  it("never lets Delivered replace a bounce or a complaint", async () => {
    await send(notification({ eventType: "Bounce", bounce: { bounceType: "Permanent", bounceSubType: "General" }, mail: mail() })).expect(200);
    await send(notification({ eventType: "Delivery", mail: mail() })).expect(200);
    expect((await invitation()).delivery_result).toBe("Bounced");
    await send(notification({ eventType: "Complaint", complaint: { complainedRecipients: [{ emailAddress: INVITEE }] }, mail: mail() })).expect(200);
    await send(notification({ eventType: "Delivery", mail: mail() })).expect(200);
    await send(notification({ eventType: "Bounce", bounce: { bounceType: "Permanent", bounceSubType: "General" }, mail: mail() })).expect(200);
    expect((await invitation()).delivery_result).toBe("Complaint");
  });

  it("records a complaint and remembers the address, by its email key, so it is not invited again", async () => {
    await send(notification({ eventType: "Complaint", complaint: { complainedRecipients: [{ emailAddress: "Invitee.Person@example.com" }] }, mail: mail() })).expect(200);
    expect((await invitation()).delivery_result).toBe("Complaint");
    expect(await declines()).toEqual([emailKeyOf(INVITEE)]);
  });

  it("remembers a complained address even when the report matches no invitation", async () => {
    await send(notification({ eventType: "Complaint", complaint: { complainedRecipients: [{ emailAddress: "stranger@example.com" }] }, mail: mail("f".repeat(32)) })).expect(200);
    await send(notification({ eventType: "Complaint", complaint: { complainedRecipients: [{ emailAddress: "untagged@example.com" }] }, mail: mail(null) })).expect(200);
    expect((await declines()).sort()).toEqual(["stranger@example.com", "untagged@example.com"]);
    expect((await invitation()).delivery_result).toBeNull();
  });

  it("records the first time the email was opened, once", async () => {
    await send(notification({ eventType: "Open", open: {}, mail: mail() })).expect(200);
    const first = (await invitation()).seen_at;
    expect(first).not.toBeNull();
    await new Promise((resolve) => setTimeout(resolve, 20));
    await send(notification({ eventType: "Open", open: {}, mail: mail() })).expect(200);
    expect((await invitation()).seen_at).toEqual(first);
  });

  it("answers 200 and writes nothing for an unknown tag, a report without a tag, another kind of report and a message that is not JSON", async () => {
    const before = await invitation();
    const same = [
      notification({ eventType: "Delivery", mail: mail("f".repeat(32)) }),
      notification({ eventType: "Delivery", mail: mail(null) }),
      notification({ eventType: "Delivery", mail: { tags: { invitation: ["'; drop table polls; --"] } } }),
      notification({ eventType: "Click", mail: mail() }),
      notification({ eventType: "Send", mail: mail() }),
      notification({}, { Message: "plain words" })
    ];
    const answers = [];
    for (const body of same) {
      const res = await send(body);
      expect(res.status).toBe(200);
      answers.push(JSON.stringify(res.body));
    }
    // The answer is the same whether or not a tag matched.
    answers.push(JSON.stringify((await send(notification({ eventType: "Open", mail: mail() }))).body));
    expect(new Set(answers).size).toBe(1);
    const after = await invitation();
    expect({ ...after, seen_at: null }).toEqual({ ...before, seen_at: null });
    expect(await declines()).toEqual([]);
  });

  it("logs the kind of report and a masked address, never a full one", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await send(notification({ eventType: "Delivery", mail: mail() })).expect(200);
    await send(notification({ eventType: "Complaint", complaint: { complainedRecipients: [{ emailAddress: "stranger@example.com" }] }, mail: mail(null) })).expect(200);
    const lines = log.mock.calls.map((call) => call.join(" ")).filter((line) => line.startsWith("[invitations]"));
    expect(lines).toEqual([
      `[invitations] Delivery reported for i•••@example.com on poll ${poll._id}`,
      "[invitations] Complaint reported by s•••@example.com"
    ]);
    const everything = log.mock.calls.map((call) => call.join(" ")).join("\n");
    expect(everything).not.toContain(INVITEE);
    expect(everything).not.toContain("stranger@example.com");
    expect(everything).not.toContain(REF);
  });
});

describe("limits", () => {
  it("answers 429 to an address over the route's limit, and still serves others", async () => {
    const flood = "203.0.113.77";
    let last = 0;
    for (let i = 0; i <= EMAIL_EVENTS_PER_MINUTE; i += 1) last = (await send("x", flood)).status;
    expect(last).toBe(429);
    expect((await send(notification({ eventType: "Delivery", mail: mail() }), flood)).status).toBe(429);
    expect((await invitation()).delivery_result).toBeNull();
    expect((await send(notification({ eventType: "Delivery", mail: mail() }), "203.0.113.78")).status).toBe(200);
  }, 120_000);
});

describe("without the setting", () => {
  it("answers 404", async () => {
    const off = await startTestContext();
    try {
      const res = await request(off.app).post("/api/email-events").set("Content-Type", "text/plain").send(JSON.stringify(notification({ eventType: "Delivery", mail: mail() })));
      expect(res.status).toBe(404);
    } finally {
      await off.stop();
    }
  });
});

describe("the development stand-in for a report", () => {
  it("records each kind for an invitee, first giving a never-sent invitation the tag a send would have", async () => {
    const { simulateEmailEvent } = await import("../devScripts/email-event.js");
    await ctx.db.insertInto("poll_invitations").values({ poll_id: poll._id, email: "new@example.com", position: 1 }).execute();
    const row = () => ctx.db.selectFrom("poll_invitations").selectAll().where("poll_id", "=", poll._id).where("email", "=", "new@example.com").executeTakeFirstOrThrow();

    expect(await simulateEmailEvent(ctx.db, ctx.cache, poll._id, "New@example.com", "delivered")).toBe("recorded");
    const delivered = await row();
    expect(delivered.delivery_ref).toMatch(/^[0-9a-f]{32}$/);
    expect(delivered.sent_at).not.toBeNull();
    expect(delivered.delivery_result).toBe("Delivered");

    expect(await simulateEmailEvent(ctx.db, ctx.cache, poll._id, "new@example.com", "opened")).toBe("recorded");
    expect((await row()).seen_at).not.toBeNull();
    expect(await simulateEmailEvent(ctx.db, ctx.cache, poll._id, "new@example.com", "bounced")).toBe("recorded");
    expect((await row()).delivery_result).toBe("Bounced");
    expect(await simulateEmailEvent(ctx.db, ctx.cache, poll._id, "new@example.com", "complaint")).toBe("recorded");
    expect((await row()).delivery_result).toBe("Complaint");
    expect((await row()).delivery_ref).toBe(delivered.delivery_ref);
    expect(await declines()).toEqual(["new@example.com"]);
  });

  it("answers null for an address that is not invited", async () => {
    const { simulateEmailEvent } = await import("../devScripts/email-event.js");
    expect(await simulateEmailEvent(ctx.db, ctx.cache, poll._id, "nobody@example.com", "delivered")).toBeNull();
    expect(await declines()).toEqual([]);
  });
});
