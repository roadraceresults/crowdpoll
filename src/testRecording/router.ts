import express, { Router, type Request, type RequestHandler, type Response } from "express";
import type { AppConfig } from "../config.js";
import type { SessionCache } from "../auth/sessionCache.js";
import type { Cache } from "../cache/cache.js";
import { emailDigest, isTester } from "./activation.js";
import type { RecordingStore } from "./store.js";

export const TEST_RECORDINGS_PATH = "/api/test-recordings";

const BODY_LIMIT = "2mb";
/** Batches one tester may send: 60 at once, one more each second. */
const RATE_CAPACITY = 60;
const RATE_INTERVAL_MS = 1000;
const MAX_SEQ = 999_999;
const VISIT_ID = /^[0-9a-f-]{36}$/;
const FAILURE_LOG_INTERVAL_MS = 60_000;

const BAD_BATCH = { error: "Bad batch" } as const;
const NOT_FOUND = { error: "Not found" } as const;

let storeFailures = 0;

/** Logs how many batches could not be stored since the last call, as a count only, and starts again from zero. */
export function logStoreFailures(): void {
  if (storeFailures > 0) console.error(`[test-recording] Could not store ${storeFailures} batch(es) in the last minute`);
  storeFailures = 0;
}

let failureTimer: NodeJS.Timeout | null = null;

function startFailureLog(): void {
  if (failureTimer) return;
  failureTimer = setInterval(logStoreFailures, FAILURE_LOG_INTERVAL_MS);
  failureTimer.unref();
}

export interface TestRecordingRouterDeps {
  sessions: SessionCache;
  cache: Cache;
  store: RecordingStore;
  config: Pick<AppConfig, "testRecording">;
}

interface ParsedBatch {
  visit: string;
  seq: number;
  events: string[];
}

function parseBatch(body: unknown): ParsedBatch | null {
  if (typeof body !== "string") return null;
  const lines = body.split(/\r?\n/).filter((line) => line.trim() !== "");
  const [first, ...events] = lines;
  if (first === undefined || events.length === 0) return null;
  let header: unknown;
  try {
    header = JSON.parse(first);
  } catch {
    return null;
  }
  const { visit, seq } = (header ?? {}) as { visit?: unknown; seq?: unknown };
  if (typeof visit !== "string" || !VISIT_ID.test(visit)) return null;
  if (typeof seq !== "number" || !Number.isInteger(seq) || seq < 0 || seq > MAX_SEQ) return null;
  for (const line of events) {
    try {
      JSON.parse(line);
    } catch {
      return null;
    }
  }
  return { visit, seq, events };
}

/** Batch 0 opens with the context line; the account and digest in it are the server's, never the page's. */
function withServerContext(events: string[], accountId: string, email: string): string[] | null {
  const opening = JSON.parse(events[0]!) as unknown;
  if (!opening || typeof opening !== "object" || (opening as { type?: unknown }).type !== "context") return null;
  const context = { ...(opening as Record<string, unknown>), account: accountId, emailDigest: emailDigest(email) };
  return [JSON.stringify(context), ...events.slice(1)];
}

export function createTestRecordingRouter({ sessions, cache, store, config }: TestRecordingRouterDeps): Router {
  const router = Router();
  const parseText = express.text({ type: ["application/x-ndjson", "text/plain"], limit: BODY_LIMIT });
  startFailureLog();

  const receive: RequestHandler = (req: Request, res: Response, next) => {
    void (async () => {
      const session = await sessions.getSession(req);
      if (!session) {
        res.status(401).json({ error: "Not logged in" });
        return;
      }
      if (!isTester(config, session.user.email)) {
        res.status(404).json(NOT_FOUND);
        return;
      }
      const parsed = await new Promise<"ok" | 413 | 400>((resolve) => {
        parseText(req, res, (err?: unknown) => {
          if (!err) resolve("ok");
          else resolve((err as { status?: number }).status === 413 ? 413 : 400);
        });
      });
      if (parsed === 413) {
        res.status(413).json({ error: "Batch too large" });
        return;
      }
      const batch = parsed === "ok" ? parseBatch(req.body) : null;
      const events = batch && batch.seq === 0 ? withServerContext(batch.events, session.user.id, session.user.email) : batch?.events;
      if (!batch || !events) {
        res.status(400).json(BAD_BATCH);
        return;
      }
      const wait = await cache.takeToken(`test-rec:${session.user.id}`, RATE_CAPACITY, RATE_INTERVAL_MS);
      if (wait > 0) {
        res.status(429).json({ error: "Too many batches" });
        return;
      }
      const key = `recordings/${session.user.id}/${batch.visit}/${String(batch.seq).padStart(6, "0")}.jsonl`;
      try {
        await store.put(key, Buffer.from(`${events.join("\n")}\n`, "utf8"), new Date());
      } catch {
        storeFailures += 1;
      }
      res.status(204).end();
    })().catch(next);
  };

  router.post(TEST_RECORDINGS_PATH, receive);
  return router;
}
