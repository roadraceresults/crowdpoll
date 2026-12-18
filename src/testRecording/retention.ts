import type { Db } from "../db/client.js";
import { RECORDINGS_PREFIX, type RecordingStore } from "./store.js";

const RETENTION_MS = 90 * 24 * 3_600_000;
const IDS_PER_QUERY = 500;

function accountOf(key: string): string | undefined {
  return key.split("/")[1] || undefined;
}

async function existingAccounts(db: Db, ids: string[]): Promise<Set<string>> {
  const found = new Set<string>();
  for (let i = 0; i < ids.length; i += IDS_PER_QUERY) {
    const rows = await db.selectFrom("user").select("id").where("id", "in", ids.slice(i, i + IDS_PER_QUERY)).execute();
    for (const row of rows) found.add(row.id);
  }
  return found;
}

/**
 * Removes recording objects older than 90 days and, on Spaces only, every object of an account that no longer exists.
 * The local folder keeps an unknown account's objects: it also holds recordings downloaded from production.
 * Logs and returns counts only.
 */
export async function removeOldAndOrphaned({ db }: { db: Db }, store: RecordingStore, now: Date = new Date()): Promise<number> {
  const objects = await store.list(RECORDINGS_PREFIX);
  if (objects.length === 0) return 0;
  const cutoff = now.getTime() - RETENTION_MS;
  const old = new Set(objects.filter((o) => o.lastModified.getTime() < cutoff).map((o) => o.key));
  const orphaned = new Set<string>();
  if (store.kind === "spaces") {
    const ids = [...new Set(objects.map((o) => accountOf(o.key)).filter((id): id is string => id !== undefined))];
    const existing = await existingAccounts(db, ids);
    for (const object of objects) {
      const id = accountOf(object.key);
      if (id !== undefined && !existing.has(id) && !old.has(object.key)) orphaned.add(object.key);
    }
  }
  const removed = [...old, ...orphaned];
  if (removed.length === 0) return 0;
  await store.remove(removed);
  console.log(`[test-recording] Removed ${old.size} old and ${orphaned.size} orphaned recording object(s)`);
  return removed.length;
}

/** Removes every recording object of one account; returns how many there were. */
export async function removeAccountRecordings(store: RecordingStore, accountId: string): Promise<number> {
  const keys = (await store.list(`${RECORDINGS_PREFIX}${accountId}/`)).map((o) => o.key);
  if (keys.length > 0) await store.remove(keys);
  return keys.length;
}
