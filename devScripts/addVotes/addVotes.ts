// Adds votes by fictitious users ("User 1" … "User <n>") to one existing poll, for trying the Who Voted tab.
// Usage: npm run addVotes -- <filename>   (reads pollData/<filename>.json; see USAGE below)
// TWEAK145: See specs\20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { sql } from "kysely";
import { createCache, type Cache } from "../../src/cache/cache.js";
import { createDb, closeDb, type Db } from "../../src/db/client.js";
import { reconcile } from "../../src/polls/counters.js";
import { rebuildLineGraphTally } from "../../src/polls/lineGraphTally.js";
import { writeBatch } from "../../src/votes/consumer.js";
import { splitByShares, voteTimesFor } from "../populate/populate-poll.js";

export class InputError extends Error {}

export const USAGE = [
  "Usage: npm run addVotes -- <filename>",
  "",
  "Adds votes by fictitious users to the poll named in pollData/<filename>.json (the .json may be left off):",
  "  {",
  '    "title": "Color test 2",        the poll\'s title; exactly one poll must have it',
  '    "user_count": 50,               voters "User 1" … "User 50"; a whole number from 1 to 50',
  '    "days": 30,                     every voter votes once a day, today and the days before it',
  '    "choices": [                    the poll\'s choices by label, with their shares of the votes',
  '      { "choice": "choice label 1", "ratio": 5 },',
  '      { "choice": "choice label 2", "ratio": 10 },',
  '      { "choice": "choice label 3", "ratio": 0 }    a ratio of 0 leaves the choice out',
  "    ]",
  "  }",
  "",
  "The database is the $env:ENV_DATABASE_URL set in devScripts/launch-dev.ps1 (and the cache its $env:ENV_VALKEY_URL).",
  'A database not on this computer is used only after you type "yes".',
  "A rerun first removes the votes an earlier run added to that poll."
].join("\n");

export const MAX_USERS = 50;
export const MAX_DAYS = 365;
export const VOTER_DOMAIN = "addvotes.crowdpolltest.test";

const FIELDS = ["title", "user_count", "days", "choices"];
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

export interface VoteData {
  title: string;
  userCount: number;
  days: number;
  choices: { label: string; ratio: number }[];
  /** TWEAK146: See specs\20261129-003702-VOTING-FACE-INSTRUCTIONS for details. */
  ignored: string[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isWhole = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;

/** The file name argument, or null when none was given (the caller prints the usage). */
export function readArguments(argv: string[]): string | null {
  const name = argv.find((arg) => arg.trim() !== "");
  return name === undefined ? null : name.trim();
}

export function resolveDataPath(name: string, root: string, exists: (file: string) => boolean): string {
  const file = path.join(root, "pollData", name.toLowerCase().endsWith(".json") ? name : name + ".json");
  if (!exists(file)) throw new InputError(`${file} does not exist`);
  return file;
}

export function parseVoteData(json: unknown): VoteData {
  if (!isRecord(json)) throw new InputError("the file must hold one JSON object");
  const unknown = Object.keys(json).filter((key) => !FIELDS.includes(key));
  if (unknown.length > 0) throw new InputError(`unexpected field(s): ${unknown.join(", ")}`);
  const { title, user_count: userCount, days, choices } = json;
  if (typeof title !== "string" || title.trim() === "") throw new InputError('"title" must be a non-empty string');
  if (!isWhole(userCount, 1, MAX_USERS)) throw new InputError(`"user_count" must be a whole number from 1 to ${MAX_USERS}`);
  if (!isWhole(days, 1, MAX_DAYS)) throw new InputError(`"days" must be a whole number from 1 to ${MAX_DAYS}`);
  if (!Array.isArray(choices) || choices.length === 0) throw new InputError('"choices" must be a non-empty array');
  const parsed = choices.map((entry, index) => {
    if (!isRecord(entry)) throw new InputError(`choices[${index}] must be an object`);
    const extra = Object.keys(entry).filter((key) => key !== "choice" && key !== "ratio");
    if (extra.length > 0) throw new InputError(`choices[${index}]: unexpected field(s): ${extra.join(", ")}`);
    if (typeof entry.choice !== "string" || entry.choice.trim() === "") {
      throw new InputError(`choices[${index}].choice must be a non-empty string`);
    }
    if (typeof entry.ratio !== "number" || !Number.isFinite(entry.ratio) || entry.ratio < 0) {
      throw new InputError(`choices[${index}].ratio must be a number of 0 or more`);
    }
    return { label: entry.choice, ratio: entry.ratio };
  });
  const labels = parsed.map((choice) => choice.label);
  const repeated = labels.filter((label, index) => labels.indexOf(label) !== index);
  if (repeated.length > 0) throw new InputError(`choice listed more than once: ${[...new Set(repeated)].join(", ")}`);
  const kept = parsed.filter((choice) => choice.ratio > 0);
  if (kept.length === 0) throw new InputError('every choice has a ratio of 0; at least one must be greater than 0');
  return { title, userCount, days, choices: kept, ignored: parsed.filter((choice) => choice.ratio === 0).map((choice) => choice.label) };
}

/** The value of the last uncommented `$env:<name> = "…"` line of a PowerShell script, or null. */
export function readLaunchSetting(script: string, name: string): string | null {
  const pattern = new RegExp(`^\\s*\\$env:${name}\\s*=\\s*["']([^"']*)["']\\s*$`);
  let value: string | null = null;
  for (const line of script.split(/\r?\n/)) {
    const match = pattern.exec(line);
    if (match) value = match[1]!;
  }
  return value;
}

export function databaseHost(databaseUrl: string): string {
  try {
    return new URL(databaseUrl).hostname;
  } catch {
    throw new InputError("$env:ENV_DATABASE_URL in devScripts/launch-dev.ps1 is not a valid URL");
  }
}

export function isLocalHost(host: string): boolean {
  return LOCAL_HOSTS.has(host.toLowerCase());
}

/** Local midnights of today and the days before it, oldest first. */
export function voteDays(now: Date, days: number): Date[] {
  return Array.from({ length: days }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1 - i)));
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** A step through the day's places that reaches every place, spread over the days so a voter meets every choice. */
export function strideFor(users: number, days: number): number {
  let stride = Math.max(1, Math.ceil(users / days));
  while (gcd(stride, users) !== 1) stride++;
  return stride;
}

/**
 * For each day (oldest first), the choice index of each voter's vote. Every voter votes every day, so the votes
 * are as many as they can be; each day's votes, today's included, split by the ratios; and each voter's own votes
 * move through the day's places so that, over the days, they also follow the ratios.
 */
export function planVotes(users: number, days: number, ratios: number[]): number[][] {
  const places = splitByShares(users, ratios).flatMap((count, choice) => Array<number>(count).fill(choice));
  const stride = strideFor(users, days);
  return Array.from({ length: days }, (_, day) =>
    Array.from({ length: users }, (_, voter) => places[(voter + day * stride) % users]!)
  );
}

export const voterEmail = (n: number): string => `user${n}@${VOTER_DOMAIN}`;
export const voterName = (n: number): string => `User ${n}`;

type Deps = { db: Db; cache: Cache };
type Options = { now?: Date; random?: () => number; log?: (line: string) => void };
type QueuedVote = Parameters<typeof writeBatch>[1][number];

export interface Summary {
  pollId: string;
  votesDeleted: number;
  votesWritten: number;
  final: { label: string; count: number }[];
}

export async function addVotes(deps: Deps, data: VoteData, options: Options = {}): Promise<Summary> {
  const { db, cache } = deps;
  const { now = new Date(), random = Math.random, log = console.log } = options;
  const polls = await db
    .selectFrom("polls")
    .select(["id", "choices", "poll_state", "poll_visibility", "vote_anonymity", "vote_mutability", "choice_mode"])
    .where("title", "=", data.title)
    .execute();
  if (polls.length === 0) throw new InputError(`no poll has the title "${data.title}"`);
  if (polls.length > 1) {
    throw new InputError(`${polls.length} polls have the title "${data.title}" (${polls.map((p) => p.id).join(", ")})`);
  }
  const poll = polls[0]!;
  if (data.ignored.length > 0) log(`[addVotes] Ignored ${data.ignored.length} choice(s) with a ratio of 0: ${data.ignored.map((l) => `"${l}"`).join(", ")}`);
  const choiceIds = data.choices.map((choice) => {
    const found = poll.choices.find((c) => c.label === choice.label);
    if (!found) {
      throw new InputError(`the poll has no choice "${choice.label}"; its choices are: ${poll.choices.map((c) => `"${c.label}"`).join(", ")}`);
    }
    return found.id;
  });
  if (poll.poll_visibility !== "Private Poll" || poll.vote_anonymity !== "No") {
    log(`[addVotes] Warning: Who Voted shows only on a Private Poll with Anonymous Votes "No" (this one: ${poll.poll_visibility}, Anonymous Votes "${poll.vote_anonymity}")`);
  }
  if (poll.poll_state !== "OPEN" && poll.poll_state !== "CLOSED") {
    log(`[addVotes] Warning: the poll is ${poll.poll_state}; Who Voted shows only on an OPEN or CLOSED poll`);
  }
  if (poll.vote_mutability !== "Dynamic-Vote Poll") {
    log(`[addVotes] Warning: on a ${poll.vote_mutability} each voter's first vote stays; the later days are kept in the vote history only`);
  }

  const ours = sql<boolean>`email like ${"%@" + VOTER_DOMAIN}`;
  const removed = await db.deleteFrom("votes").where("poll_id", "=", poll.id).where(ours).executeTakeFirst();
  await db.deleteFrom("vote_history").where("poll_id", "=", poll.id).where(ours).execute();
  await db.deleteFrom("user_polls").where("poll_id", "=", poll.id).where(ours).execute();
  await rebuildLineGraphTally(db, poll.id);
  const votesDeleted = Number(removed.numDeletedRows);
  log(`[addVotes] Poll ${poll.id}: removed ${votesDeleted} earlier vote(s)`);

  const days = voteDays(now, data.days);
  const plan = planVotes(data.userCount, data.days, data.choices.map((c) => c.ratio));
  let votesWritten = 0;
  for (const [index, day] of days.entries()) {
    const timeOf = voteTimesFor(day, now, random);
    const votes: QueuedVote[] = plan[index]!.map((choice, voter) => ({
      pid: poll.id,
      email: voterEmail(voter + 1),
      userName: voterName(voter + 1),
      choiceIds: [choiceIds[choice]!],
      votedAt: timeOf(),
      voteMutability: poll.vote_mutability
    }));
    await writeBatch(db, votes);
    votesWritten += votes.length;
  }
  await reconcile({ db, cache }, [poll.id]);

  const row = await db.selectFrom("polls").select(["choice_counts"]).where("id", "=", poll.id).executeTakeFirstOrThrow();
  const final = data.choices.map((choice, index) => ({ label: choice.label, count: row.choice_counts[choiceIds[index]!] ?? 0 }));
  log(`[addVotes] Wrote ${votesWritten} vote(s): ${data.userCount} voter(s) × ${data.days} day(s)`);
  for (const f of final) log(`[addVotes]   ${f.label}: ${f.count}`);
  return { pollId: poll.id, votesDeleted, votesWritten, final };
}

function readJson(file: string): unknown {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (err) {
    throw new InputError(`cannot read ${file}: ${(err as Error).message}`);
  }
}

async function confirmRemote(host: string): Promise<boolean> {
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await prompt.question(
      `$env:ENV_DATABASE_URL in devScripts/launch-dev.ps1 points at ${host}, not this computer.\nType "yes" to add votes to that database: `
    );
    return answer.trim() === "yes";
  } finally {
    prompt.close();
  }
}

async function main(): Promise<void> {
  let close = async (): Promise<void> => {};
  try {
    const name = readArguments(process.argv.slice(2));
    if (name === null) {
      console.log(USAGE);
      process.exitCode = 1;
      return;
    }
    const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
    const data = parseVoteData(readJson(resolveDataPath(name, projectRoot, existsSync)));
    const launchFile = path.join(projectRoot, "devScripts", "launch-dev.ps1");
    if (!existsSync(launchFile)) throw new InputError(`${launchFile} does not exist`);
    const launch = readFileSync(launchFile, "utf8");
    const databaseUrl = readLaunchSetting(launch, "ENV_DATABASE_URL");
    if (!databaseUrl) throw new InputError("devScripts/launch-dev.ps1 sets no $env:ENV_DATABASE_URL");
    const host = databaseHost(databaseUrl);
    const local = isLocalHost(host);
    if (!local && !(await confirmRemote(host))) {
      console.log("[addVotes] Aborted; the database was not changed.");
      process.exitCode = 1;
      return;
    }
    const valkeyUrl = readLaunchSetting(launch, "ENV_VALKEY_URL") || undefined;
    const db = createDb(databaseUrl, { caCert: readLaunchSetting(launch, "ENV_DATABASE_CA_CERT") || undefined });
    close = () => closeDb(db);
    const cache = await createCache({ valkeyUrl });
    close = async () => {
      await cache.close();
      await closeDb(db);
    };
    console.log(`[addVotes] Database ${host}`);
    await addVotes({ db, cache }, data);
    if (!valkeyUrl) console.log("[addVotes] Note: no shared cache (ENV_VALKEY_URL); restart the server to see the new counts");
    else if (!local && isLocalHost(new URL(valkeyUrl).hostname)) {
      console.log("[addVotes] Note: the counts went to a local Valkey; run npm run reconcile with that deployment's settings to update its counts");
    }
  } catch (err) {
    console.error(err instanceof InputError ? `[addVotes] Error: ${err.message}` : `[addVotes] failed: ${(err as Error).message}`);
    process.exitCode = 1;
  } finally {
    await close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
