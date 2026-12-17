import type { Kysely, Transaction } from "kysely";
import type { Database } from "../db/schema.js";
import { emailKeyOf } from "../auth/emailKey.js";

type Executor = Kysely<Database> | Transaction<Database>;

export const DECLINED_MESSAGE = "This address has asked not to receive invitations.";

/** The keys among `emailKeys` whose owners asked for no more invitations. */
export async function isDeclined(db: Executor, emailKeys: string[]): Promise<Set<string>> {
  const keys = [...new Set(emailKeys)];
  if (keys.length === 0) return new Set();
  const rows = await db.selectFrom("invitation_declines").select("email_key").where("email_key", "in", keys).execute();
  return new Set(rows.map((row) => row.email_key));
}

/** Remembers that these addresses asked for no more invitations; one already remembered keeps its first date. */
export async function declineAddresses(db: Executor, addresses: string[], now: Date = new Date()): Promise<void> {
  const keys = [...new Set(addresses.map((address) => emailKeyOf(address.trim().toLowerCase())).filter((key) => key !== ""))];
  if (keys.length === 0) return;
  await db
    .insertInto("invitation_declines")
    .values(keys.map((key) => ({ email_key: key, declined_at: now })))
    .onConflict((oc) => oc.column("email_key").doNothing())
    .execute();
}
