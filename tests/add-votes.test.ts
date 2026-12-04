/**
 * devScripts/addVotes/addVotes.ts: the JSON checks, the launch-dev.ps1 reading, the vote plan, and a run
 * against a test database (TWEAK145: See specs\20261129-003702-VOTING-FACE-INSTRUCTIONS for details).
 */
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createDefaultPoll } from "../src/polls/service.js";
import { insertPoll } from "../src/polls/store.js";
import { clearPolls, startTestContext, type TestContext } from "./helpers/setup.js";
import {
  InputError,
  USAGE,
  addVotes,
  databaseHost,
  isLocalHost,
  parseVoteData,
  planVotes,
  readArguments,
  readLaunchSetting,
  resolveDataPath,
  strideFor,
  voteDays,
  voterEmail
} from "../devScripts/addVotes/addVotes.js";

const sample = () => ({
  title: "Color test 2",
  user_count: 50,
  days: 30,
  choices: [
    { choice: "choice label 1", ratio: 5 },
    { choice: "choice label 2", ratio: 10 },
    { choice: "choice label 3", ratio: 15 },
    { choice: "choice label 4", ratio: 20 },
    { choice: "choice label 5", ratio: 25 }
  ]
});

const tally = (choices: number[], size: number) => {
  const counts = Array<number>(size).fill(0);
  for (const choice of choices) counts[choice]!++;
  return counts;
};

describe("the command line", () => {
  it("gives no file name when none is passed, so the usage is printed", () => {
    expect(readArguments([])).toBeNull();
    expect(readArguments(["  "])).toBeNull();
    expect(readArguments(["Color test 2"])).toBe("Color test 2");
    expect(USAGE).toMatch(/^Usage: npm run addVotes -- <filename>/);
  });

  it("looks in pollData, with or without .json, and refuses a missing file", () => {
    const root = path.join("C:", "project");
    const there = new Set([path.join(root, "pollData", "Color test 2.json")]);
    const exists = (file: string) => there.has(file);
    expect(resolveDataPath("Color test 2", root, exists)).toBe(path.join(root, "pollData", "Color test 2.json"));
    expect(resolveDataPath("Color test 2.json", root, exists)).toBe(path.join(root, "pollData", "Color test 2.json"));
    expect(() => resolveDataPath("missing", root, exists)).toThrow(InputError);
  });
});

describe("parseVoteData", () => {
  it("reads the sample file", () => {
    expect(parseVoteData(sample())).toEqual({
      title: "Color test 2",
      userCount: 50,
      days: 30,
      choices: sample().choices.map((c) => ({ label: c.choice, ratio: c.ratio })),
      ignored: []
    });
  });

  it("leaves out the choices with a ratio of 0, and refuses a file whose ratios are all 0 (TWEAK146)", () => {
    const json = { ...sample(), choices: [{ choice: "A", ratio: 2 }, { choice: "B", ratio: 0.0 }, { choice: "C", ratio: 1 }] };
    const data = parseVoteData(json);
    expect(data.choices).toEqual([{ label: "A", ratio: 2 }, { label: "C", ratio: 1 }]);
    expect(data.ignored).toEqual(["B"]);
    expect(() => parseVoteData({ ...sample(), choices: [{ choice: "A", ratio: 0 }, { choice: "B", ratio: 0 }] })).toThrow(/ratio of 0/);
  });

  it("refuses user_count outside 1 to 50 or not whole", () => {
    for (const userCount of [0, 51, 2.5, "50", null]) {
      expect(() => parseVoteData({ ...sample(), user_count: userCount })).toThrow(/user_count/);
    }
    expect(parseVoteData({ ...sample(), user_count: 1 }).userCount).toBe(1);
  });

  it("refuses a file that does not match the schema", () => {
    const bad: unknown[] = [
      [],
      "text",
      { ...sample(), title: "" },
      { ...sample(), days: 0 },
      { ...sample(), days: 366 },
      { ...sample(), choices: [] },
      { ...sample(), choices: [{ choice: "A" }] },
      { ...sample(), choices: [{ choice: "A", ratio: -1 }] },
      { ...sample(), choices: [{ choice: "A", ratio: "1" }] },
      { ...sample(), choices: [{ choice: "", ratio: 1 }] },
      { ...sample(), choices: [{ choice: "A", ratio: 1, share: 2 }] },
      { ...sample(), choices: [{ choice: "A", ratio: 1 }, { choice: "A", ratio: 2 }] },
      { ...sample(), votes_per_day: 10 }
    ];
    for (const json of bad) expect(() => parseVoteData(json), JSON.stringify(json)).toThrow(InputError);
    const { title: _title, ...untitled } = sample();
    expect(() => parseVoteData(untitled)).toThrow(/title/);
  });
});

describe("devScripts/launch-dev.ps1", () => {
  const script = [
    '#$env:ENV_DATABASE_URL = "postgresql://u:p@db.example.com:25060/defaultdb?sslmode=require"',
    "",
    '$env:ENV_DATABASE_URL = "postgres://u:p@localhost:5432/app01"',
    '$env:ENV_VALKEY_URL = ""',
    "  # $env:ENV_VALKEY_URL = \"redis://elsewhere:6379\""
  ].join("\r\n");

  it("reads the last uncommented setting, skipping commented lines", () => {
    expect(readLaunchSetting(script, "ENV_DATABASE_URL")).toBe("postgres://u:p@localhost:5432/app01");
    expect(readLaunchSetting(script, "ENV_VALKEY_URL")).toBe("");
    expect(readLaunchSetting(script, "ENV_DATABASE_CA_CERT")).toBeNull();
    const remote = script + '\r\n$env:ENV_DATABASE_URL = "postgresql://u:p@db.example.com:25060/defaultdb"';
    expect(readLaunchSetting(remote, "ENV_DATABASE_URL")).toBe("postgresql://u:p@db.example.com:25060/defaultdb");
  });

  it("asks before a database that is not on this computer", () => {
    expect(isLocalHost(databaseHost("postgres://u:p@localhost:5432/app01"))).toBe(true);
    expect(isLocalHost(databaseHost("postgres://u:p@127.0.0.1:5432/app01"))).toBe(true);
    expect(isLocalHost(databaseHost("postgresql://u:p@db-pgsql-tor1.ondigitalocean.com:25060/defaultdb"))).toBe(false);
    expect(() => databaseHost("not a url")).toThrow(InputError);
  });
});

describe("the vote plan", () => {
  it("counts the days back from today, oldest first, ending today", () => {
    const now = new Date(2026, 11, 2, 15, 30);
    const days = voteDays(now, 30);
    expect(days).toHaveLength(30);
    expect(days[29]).toEqual(new Date(2026, 11, 2));
    expect(days[0]).toEqual(new Date(2026, 10, 3));
  });

  it("has every voter vote every day, each day (today's included) split by the normalized ratios", () => {
    const plan = planVotes(50, 30, [5, 10, 15, 20, 25]);
    expect(plan).toHaveLength(30);
    for (const day of plan) {
      expect(day).toHaveLength(50);
      expect(tally(day, 5)).toEqual([3, 7, 10, 13, 17]);
    }
  });

  it("moves each voter through the choices, so their own votes follow the ratios over the days", () => {
    const plan = planVotes(50, 30, [5, 10, 15, 20, 25]);
    for (let voter = 0; voter < 50; voter++) {
      const own = tally(plan.map((day) => day[voter]!), 5);
      expect(own.every((count) => count > 0)).toBe(true);
      // Each voter's share of a choice stays near its ratio (1/15 … 5/15 of 30 days, within 3).
      [2, 4, 6, 8, 10].forEach((expected, choice) => expect(Math.abs(own[choice]! - expected)).toBeLessThanOrEqual(3));
    }
  });

  it("steps by a stride that reaches every place", () => {
    expect(strideFor(50, 30)).toBe(3);
    expect(strideFor(50, 60)).toBe(1);
    expect(strideFor(7, 1)).toBe(8);
  });
});

describe("addVotes against a database", () => {
  let ctx: TestContext;
  const now = new Date(2026, 11, 2, 12);
  const lines: string[] = [];
  const run = (data = parseVoteData(sample())) =>
    addVotes({ db: ctx.db, cache: ctx.cache }, data, { now, random: () => 0.5, log: (line) => void lines.push(line) });

  async function poll(title = "Color test 2", overrides: Record<string, unknown> = {}): Promise<string> {
    const created = createDefaultPoll(now);
    const choices = sample().choices.map((c, position) => ({ id: `c${position + 1}`, label: c.choice, position }));
    Object.assign(created, {
      title,
      choices,
      pollState: "OPEN",
      pollVisibility: "Private Poll",
      voteAnonymity: "No",
      voteMutability: "Dynamic-Vote Poll",
      ...overrides
    });
    await insertPoll({ db: ctx.db, cache: ctx.cache }, created);
    return created._id;
  }

  beforeAll(async () => {
    ctx = await startTestContext();
  });
  afterAll(async () => ctx.stop());
  beforeEach(async () => {
    lines.length = 0;
    await clearPolls(ctx);
  });

  it("gives User 1 … User 50 one current vote each, split by the ratios, and a vote a day in the history", async () => {
    const pid = await poll();
    const summary = await run();
    expect(summary.votesWritten).toBe(1500);
    expect(summary.final.map((f) => f.count)).toEqual([3, 7, 10, 13, 17]);
    const votes = await ctx.db.selectFrom("votes").select(["email", "user_name", "voted_at"]).where("poll_id", "=", pid).execute();
    expect(votes).toHaveLength(50);
    expect(new Set(votes.map((v) => v.user_name))).toEqual(new Set(Array.from({ length: 50 }, (_, i) => `User ${i + 1}`)));
    expect(votes.find((v) => v.user_name === "User 7")!.email).toBe(voterEmail(7));
    expect(votes.every((v) => new Date(v.voted_at!).getDate() === now.getDate())).toBe(true);
    const history = await ctx.db.selectFrom("vote_history").select("id").where("poll_id", "=", pid).execute();
    expect(history).toHaveLength(1500);
  });

  it("replaces its own earlier votes on a rerun, and keeps everyone else's", async () => {
    const pid = await poll();
    await ctx.db
      .insertInto("votes")
      .values({ poll_id: pid, email: "real@example.com", user_name: "Real Voter", choice_ids: ["c1"], voted_at: now })
      .execute();
    await run();
    const second = await run();
    expect(second.votesDeleted).toBe(50);
    const votes = await ctx.db.selectFrom("votes").select("email").where("poll_id", "=", pid).execute();
    expect(votes).toHaveLength(51);
    const history = await ctx.db.selectFrom("vote_history").select("id").where("poll_id", "=", pid).execute();
    expect(history).toHaveLength(1500);
  });

  it("refuses no poll, two polls with the title, and a choice the poll lacks", async () => {
    await expect(run()).rejects.toThrow(/no poll has the title "Color test 2"/);
    await poll();
    await poll();
    await expect(run()).rejects.toThrow(/2 polls have the title "Color test 2"/);
    await clearPolls(ctx);
    await poll();
    const data = parseVoteData({ ...sample(), choices: [{ choice: "Purple", ratio: 1 }] });
    await expect(run(data)).rejects.toThrow(/the poll has no choice "Purple"/);
    expect(await ctx.db.selectFrom("votes").select("email").execute()).toHaveLength(0);
  });

  it("ignores a choice with a ratio of 0, even one the poll lacks, and says so (TWEAK146)", async () => {
    const pid = await poll();
    const json = sample();
    json.choices[0]!.ratio = 0;
    json.choices.push({ choice: "Not on the poll", ratio: 0 });
    const summary = await run(parseVoteData(json));
    expect(summary.final.map((f) => f.label)).toEqual(["choice label 2", "choice label 3", "choice label 4", "choice label 5"]);
    const votes = await ctx.db.selectFrom("votes").select("choice_ids").where("poll_id", "=", pid).execute();
    expect(votes.some((v) => v.choice_ids.includes("c1"))).toBe(false);
    expect(lines).toContain('[addVotes] Ignored 2 choice(s) with a ratio of 0: "choice label 1", "Not on the poll"');
  });

  it("warns when Who Voted will not show the poll", async () => {
    await poll("Color test 2", { pollVisibility: "Public Poll", voteAnonymity: "Yes" });
    await run();
    expect(lines.some((line) => line.startsWith("[addVotes] Warning: Who Voted shows only on a Private Poll"))).toBe(true);
  });
});
