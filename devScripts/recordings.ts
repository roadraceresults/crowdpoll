/**
 * Beta-tester recordings on a developer's machine: npm run recordings -- <command>
 *
 *   list                           numbered sittings: tester, start time, page loads, duration
 *   play <n> | play --visit <id>   download what is missing into .recordings/ and replay it on 127.0.0.1
 *   delete --tester <address>      remove one tester's recordings (asks for DELETE)
 *   delete --all                   remove every recording (asks for DELETE)
 *
 * The source is production Spaces when the ENV_SPACES_* settings are set in this shell, else the .recordings folder.
 * ENV_TEST_LOGGING_EMAILS in this shell lets the list show addresses instead of account ids.
 */
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { pathToFileURL } from "node:url";
import type { SpacesConfig } from "../src/config.js";
import { emailDigest } from "../src/testRecording/activation.js";
import {
  createFolderRecordingStore,
  createSpacesRecordingStore,
  RECORDINGS_PREFIX,
  type RecordingObject,
  type RecordingStore
} from "../src/testRecording/store.js";

const FOLDER = path.resolve(".recordings");
const PLAYER_DIR = path.join(FOLDER, "player");
const SITTING_GAP_MS = 30 * 60 * 1000;

export interface VisitSummary {
  account: string;
  visit: string;
  startedAt: Date;
  lastBatchAt: Date;
  keys: string[];
}

export interface Sitting {
  account: string;
  visits: VisitSummary[];
}

export interface RecordedEvent {
  type: number | string;
  timestamp?: number;
  data?: any;
  [field: string]: unknown;
}

export interface JoinedVisit {
  context: Record<string, unknown> | null;
  events: RecordedEvent[];
}

/** The tester's address when one in ENV_TEST_LOGGING_EMAILS has this digest; else the account id. */
export function testerLabel(digest: string, addresses: string[], accountId: string): string {
  if (digest) {
    for (const address of addresses) {
      if (emailDigest(address) === digest) return address;
    }
  }
  return accountId;
}

/** A tester's visits, a new sitting starting 30 minutes or more after the previous visit's last batch. */
export function groupSittings(visits: VisitSummary[]): Sitting[] {
  const byAccount = new Map<string, VisitSummary[]>();
  for (const visit of visits) {
    const list = byAccount.get(visit.account) ?? [];
    list.push(visit);
    byAccount.set(visit.account, list);
  }
  const sittings: Sitting[] = [];
  for (const [account, list] of byAccount) {
    list.sort((a, b) => a.startedAt.getTime() - b.startedAt.getTime());
    let current: Sitting | null = null;
    let lastBatchAt = 0;
    for (const visit of list) {
      if (!current || visit.startedAt.getTime() - lastBatchAt >= SITTING_GAP_MS) {
        current = { account, visits: [] };
        sittings.push(current);
      }
      current.visits.push(visit);
      lastBatchAt = Math.max(lastBatchAt, visit.lastBatchAt.getTime());
    }
  }
  return sittings.sort((a, b) => a.visits[0]!.startedAt.getTime() - b.visits[0]!.startedAt.getTime());
}

function seqOf(key: string): number {
  return Number(path.posix.basename(key, ".jsonl"));
}

/** One visit's parts in sequence order, the context line apart from the rrweb events. */
export function joinVisit(parts: { key: string; body: string }[], warn: (line: string) => void = console.warn): JoinedVisit {
  const ordered = [...parts].sort((a, b) => seqOf(a.key) - seqOf(b.key));
  let context: Record<string, unknown> | null = null;
  const events: RecordedEvent[] = [];
  for (const part of ordered) {
    let lines: RecordedEvent[];
    try {
      lines = part.body
        .split(/\r?\n/)
        .filter((line) => line.trim() !== "")
        .map((line) => JSON.parse(line) as RecordedEvent);
    } catch {
      warn(`[recordings] Skipped ${part.key}: it is not valid JSONL`);
      continue;
    }
    for (const line of lines) {
      if (line.type === "context" && context === null) context = line as Record<string, unknown>;
      else events.push(line);
    }
  }
  return { context, events };
}

function clock(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** JSON that is safe inside a <script> element. */
function inlineJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

interface Moment {
  visitIndex: number;
  offset: number;
  tag: string;
  payload: unknown;
}

function momentsOf(visits: JoinedVisit[]): Moment[] {
  const moments: Moment[] = [];
  visits.forEach((visit, visitIndex) => {
    const first = visit.events.find((e) => typeof e.timestamp === "number")?.timestamp ?? 0;
    for (const event of visit.events) {
      if (event.type === 5 && event.data && typeof event.data.tag === "string") {
        moments.push({ visitIndex, offset: (event.timestamp ?? first) - first, tag: event.data.tag, payload: event.data.payload });
      }
    }
  });
  return moments;
}

/** The replay page: rrweb-player copied beside it, the events inline, the named moments beside the player. */
export function playerPage(sitting: { label: string; visits: JoinedVisit[] }): string {
  const moments = momentsOf(sitting.visits);
  const items = moments
    .map((m, i) => {
      const detail = m.payload && Object.keys(m.payload as object).length > 0 ? ` <small>${escapeHtml(JSON.stringify(m.payload))}</small>` : "";
      return `<li><a href="#" data-moment="${i}">page ${m.visitIndex + 1} · ${clock(m.offset)}</a> ${escapeHtml(m.tag)}${detail}</li>`;
    })
    .join("\n");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Recording: ${escapeHtml(sitting.label)}</title>
<link rel="stylesheet" href="style.css">
<style>
  body { font-family: system-ui, sans-serif; margin: 16px; display: grid; grid-template-columns: auto 320px; gap: 16px; }
  #context { grid-column: 1 / -1; font-size: 13px; white-space: pre-wrap; background: #f4f4f4; padding: 8px; }
  #moments { font-size: 13px; overflow: auto; max-height: 90vh; }
  #moments li { margin: 4px 0; }
</style>
</head>
<body>
<pre id="context"></pre>
<div id="player"></div>
<aside>
<h2>Named moments</h2>
<ol id="moments">
${items}
</ol>
</aside>
<script src="rrweb-player.js"></script>
<script>
  const label = ${inlineJson(sitting.label)};
  const visits = ${inlineJson(sitting.visits)};
  const moments = ${inlineJson(moments.map(({ visitIndex, offset }) => ({ visitIndex, offset })))};
  let player = null;
  let current = -1;
  function show(index, offset) {
    current = index;
    const visit = visits[index];
    document.getElementById("context").textContent =
      label + " · page " + (index + 1) + " of " + visits.length + "\\n" + JSON.stringify(visit.context, null, 2);
    const target = document.getElementById("player");
    target.innerHTML = "";
    player = new rrwebPlayer({ target, props: { events: visit.events, autoPlay: offset === undefined } });
    player.addEventListener("finish", () => {
      if (current + 1 < visits.length) show(current + 1);
    });
    if (offset !== undefined) player.goto(offset, true);
  }
  document.getElementById("moments").addEventListener("click", (event) => {
    const link = event.target.closest("a[data-moment]");
    if (!link) return;
    event.preventDefault();
    const moment = moments[Number(link.dataset.moment)];
    if (moment.visitIndex !== current) show(moment.visitIndex, moment.offset);
    else player.goto(moment.offset, true);
  });
  show(0);
</script>
</body>
</html>
`;
}

export type DeleteSelector = { tester: string } | { all: true };

/** The keys a delete command removes: one tester's (matched by digest), or every key under recordings/. */
export function keysToDelete(selector: DeleteSelector, keys: string[], digestByAccount: Map<string, string>): string[] {
  const all = keys.filter((key) => key.startsWith(RECORDINGS_PREFIX));
  if ("all" in selector) return all;
  const digest = emailDigest(selector.tester);
  const accounts = new Set([...digestByAccount].filter(([, d]) => d === digest).map(([account]) => account));
  return all.filter((key) => accounts.has(key.split("/")[1]!));
}

// ---- Commands ----

function spacesFromShell(env: NodeJS.ProcessEnv): SpacesConfig | null {
  const bucket = env.ENV_SPACES_BUCKET?.trim();
  const region = env.ENV_SPACES_REGION?.trim();
  const key = env.ENV_SPACES_KEY?.trim();
  const secret = env.ENV_SPACES_SECRET?.trim();
  if (!bucket || !region || !key || !secret) return null;
  return { bucket, region, key, secret, cdnUrl: env.ENV_SPACES_CDN_URL?.trim() ?? "" };
}

function testerAddresses(env: NodeJS.ProcessEnv): string[] {
  return (env.ENV_TEST_LOGGING_EMAILS ?? "")
    .split(",")
    .map((address) => address.trim())
    .filter(Boolean);
}

function summarize(objects: RecordingObject[]): VisitSummary[] {
  const visits = new Map<string, VisitSummary>();
  for (const object of objects) {
    const [, account, visit] = object.key.split("/");
    if (!account || !visit) continue;
    const id = `${account}/${visit}`;
    const summary = visits.get(id) ?? { account, visit, startedAt: object.lastModified, lastBatchAt: object.lastModified, keys: [] };
    if (object.lastModified < summary.startedAt) summary.startedAt = object.lastModified;
    if (object.lastModified > summary.lastBatchAt) summary.lastBatchAt = object.lastModified;
    summary.keys.push(object.key);
    visits.set(id, summary);
  }
  return [...visits.values()];
}

async function contextDigest(store: RecordingStore, visit: VisitSummary): Promise<string> {
  const first = visit.keys.find((key) => seqOf(key) === 0);
  if (!first) return "";
  try {
    const line = (await store.get(first)).toString("utf8").split("\n")[0] ?? "";
    const context = JSON.parse(line) as { emailDigest?: unknown };
    return typeof context.emailDigest === "string" ? context.emailDigest : "";
  } catch {
    return "";
  }
}

async function digestsByAccount(store: RecordingStore, visits: VisitSummary[]): Promise<Map<string, string>> {
  const digests = new Map<string, string>();
  for (const visit of visits) {
    if (digests.get(visit.account)) continue;
    const digest = await contextDigest(store, visit);
    if (digest) digests.set(visit.account, digest);
  }
  return digests;
}

async function loadSittings(store: RecordingStore, env: NodeJS.ProcessEnv) {
  const visits = summarize(await store.list(RECORDINGS_PREFIX));
  const digests = await digestsByAccount(store, visits);
  const addresses = testerAddresses(env);
  const label = (account: string) => testerLabel(digests.get(account) ?? "", addresses, account);
  return { sittings: groupSittings(visits), label };
}

async function list(store: RecordingStore, env: NodeJS.ProcessEnv): Promise<number> {
  const { sittings, label } = await loadSittings(store, env);
  if (sittings.length === 0) {
    console.log("No recordings.");
    return 0;
  }
  sittings.forEach((sitting, index) => {
    const start = sitting.visits[0]!.startedAt;
    const end = Math.max(...sitting.visits.map((v) => v.lastBatchAt.getTime()));
    const minutes = Math.max(1, Math.round((end - start.getTime()) / 60_000));
    console.log(
      `${String(index + 1).padStart(3)}  ${label(sitting.account)}  ${start.toISOString().replace("T", " ").slice(0, 16)}  ${sitting.visits.length} page load(s)  ${minutes} min`
    );
  });
  return 0;
}

async function download(source: RecordingStore, local: RecordingStore, keys: string[]): Promise<{ key: string; body: string }[]> {
  const parts: { key: string; body: string }[] = [];
  for (const key of keys) {
    let body: Buffer;
    try {
      body = await local.get(key);
    } catch {
      body = await source.get(key);
      await local.put(key, body, new Date());
    }
    parts.push({ key, body: body.toString("utf8") });
  }
  return parts;
}

function copyPlayerFiles(): void {
  mkdirSync(PLAYER_DIR, { recursive: true });
  const dist = path.resolve("node_modules", "rrweb-player", "dist");
  copyFileSync(path.join(dist, "rrweb-player.umd.min.cjs"), path.join(PLAYER_DIR, "rrweb-player.js"));
  copyFileSync(path.join(dist, "style.css"), path.join(PLAYER_DIR, "style.css"));
}

function serve(folder: string): void {
  const types: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css" };
  const server = createServer((req, res) => {
    const name = (req.url ?? "/").split("?")[0] === "/" ? "index.html" : path.posix.basename((req.url ?? "").split("?")[0]!);
    readFile(path.join(folder, name)).then(
      (body) => {
        res.writeHead(200, { "Content-Type": types[path.extname(name)] ?? "application/octet-stream" });
        res.end(body);
      },
      () => {
        res.writeHead(404).end();
      }
    );
  });
  server.listen(0, "127.0.0.1", () => {
    const address = server.address();
    const port = typeof address === "object" && address ? address.port : 0;
    console.log(`Replay at http://127.0.0.1:${port}/ (Ctrl+C to stop)`);
  });
}

async function play(store: RecordingStore, local: RecordingStore, env: NodeJS.ProcessEnv, args: string[]): Promise<number> {
  const { sittings, label } = await loadSittings(store, env);
  let chosen: Sitting | undefined;
  if (args[0] === "--visit" && args[1]) {
    for (const sitting of sittings) {
      const visit = sitting.visits.find((v) => v.visit === args[1]);
      if (visit) chosen = { account: sitting.account, visits: [visit] };
    }
  } else if (/^\d+$/.test(args[0] ?? "")) {
    chosen = sittings[Number(args[0]) - 1];
  } else {
    console.error("Usage: npm run recordings -- play <n> | play --visit <id>");
    return 2;
  }
  if (!chosen) {
    console.error("No such sitting or visit; see npm run recordings -- list");
    return 1;
  }
  const visits: JoinedVisit[] = [];
  for (const visit of chosen.visits) visits.push(joinVisit(await download(store, local, visit.keys)));
  copyPlayerFiles();
  writeFileSync(path.join(PLAYER_DIR, "index.html"), playerPage({ label: label(chosen.account), visits }));
  serve(PLAYER_DIR);
  return 0;
}

async function confirm(count: number): Promise<boolean> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await rl.question(`This removes ${count} recording object(s). Type DELETE to confirm: `);
    return answer.trim() === "DELETE";
  } finally {
    rl.close();
  }
}

async function remove(store: RecordingStore, local: RecordingStore, args: string[]): Promise<number> {
  let selector: DeleteSelector;
  if (args[0] === "--all") selector = { all: true };
  else if (args[0] === "--tester" && args[1]) selector = { tester: args[1] };
  else {
    console.error("Usage: npm run recordings -- delete --tester <address> | delete --all");
    return 2;
  }
  const objects = await store.list(RECORDINGS_PREFIX);
  const digests = "all" in selector ? new Map<string, string>() : await digestsByAccount(store, summarize(objects));
  const keys = keysToDelete(selector, objects.map((o) => o.key), digests);
  const localKeys = store === local ? [] : keysToDelete(selector, (await local.list(RECORDINGS_PREFIX)).map((o) => o.key), digests);
  if (keys.length + localKeys.length === 0) {
    console.log("Nothing to delete.");
    return 0;
  }
  if (!(await confirm(keys.length + localKeys.length))) {
    console.log("Nothing deleted.");
    return 1;
  }
  await store.remove(keys);
  if (localKeys.length > 0) await local.remove(localKeys);
  console.log(`Deleted ${keys.length + localKeys.length} recording object(s).`);
  return 0;
}

export async function main(argv: string[], env: NodeJS.ProcessEnv = process.env): Promise<number> {
  const local = createFolderRecordingStore(FOLDER);
  const spaces = spacesFromShell(env);
  const store = spaces ? createSpacesRecordingStore(spaces) : local;
  console.log(spaces ? `[recordings] Source: Spaces bucket "${spaces.bucket}"` : "[recordings] Source: the .recordings folder");
  const [command, ...args] = argv;
  if (command === "list") return list(store, env);
  if (command === "play") return play(store, local, env, args);
  if (command === "delete") return remove(store, local, args);
  console.error("Usage: npm run recordings -- list | play <n> | play --visit <id> | delete --tester <address> | delete --all");
  return 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then(
    (code) => {
      if (code !== 0) process.exitCode = code;
    },
    (err) => {
      console.error("[recordings]", err);
      process.exitCode = 1;
    }
  );
}
