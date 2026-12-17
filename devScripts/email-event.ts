/**
 * Records a delivery report for one invitation, as the mail service would send it, so the invitation statuses can be
 * seen in development, where no report ever arrives. An invitee that was never emailed is first given the tag a send
 * would have given it.
 * Usage:  npm run email-event -- <pid> <address> delivered|opened|bounced|complaint
 * (needs the same ENV_* variables as the server)
 */
import { pathToFileURL } from "node:url";
import { loadConfig } from "../src/config.js";
import { createCache, type Cache } from "../src/cache/cache.js";
import { createDb, closeDb, type Db } from "../src/db/client.js";
import { maskAddress } from "../src/email/mailer.js";
import { recordDeliveryEvent, type DeliveryEvent, type DeliveryOutcome } from "../src/invitations/delivery.js";
import { newDeliveryRef } from "../src/invitations/sender.js";

export const EVENT_KINDS = ["delivered", "opened", "bounced", "complaint"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

export function eventFor(kind: EventKind, ref: string, address: string): DeliveryEvent {
  const mail = { tags: { invitation: [ref] } };
  if (kind === "delivered") return { eventType: "Delivery", mail };
  if (kind === "opened") return { eventType: "Open", mail };
  if (kind === "bounced") return { eventType: "Bounce", mail, bounce: { bounceType: "Permanent", bounceSubType: "General" } };
  return { eventType: "Complaint", mail, complaint: { complainedRecipients: [{ emailAddress: address }] } };
}

/** Records the report; null when the address is not invited to the poll. */
export async function simulateEmailEvent(db: Db, cache: Cache, pid: string, address: string, kind: EventKind): Promise<DeliveryOutcome | null> {
  const email = address.trim().toLowerCase();
  const row = await db
    .selectFrom("poll_invitations")
    .select("delivery_ref")
    .where("poll_id", "=", pid)
    .where("email", "=", email)
    .executeTakeFirst();
  if (!row) return null;
  let ref = row.delivery_ref;
  if (ref === null) {
    ref = newDeliveryRef();
    await db
      .updateTable("poll_invitations")
      .set((eb) => ({ delivery_ref: ref, sent_at: eb.fn.coalesce("sent_at", eb.val(new Date())) }))
      .where("poll_id", "=", pid)
      .where("email", "=", email)
      .execute();
  }
  return recordDeliveryEvent(db, eventFor(kind, ref, email), { cache });
}

async function main(): Promise<void> {
  const [pid, address, kind] = process.argv.slice(2);
  if (!pid || !address || !EVENT_KINDS.includes(kind as EventKind)) {
    console.error(`Usage: npm run email-event -- <pid> <address> ${EVENT_KINDS.join("|")}`);
    process.exitCode = 1;
    return;
  }
  const config = loadConfig();
  const db = createDb(config.databaseUrl, { caCert: config.databaseCaCert });
  const cache = await createCache(config);
  try {
    const outcome = await simulateEmailEvent(db, cache, pid, address, kind as EventKind);
    if (outcome === null) {
      console.error(`[email-event] ${maskAddress(address)} is not invited to poll ${pid}`);
      process.exitCode = 1;
    } else {
      console.log(`[email-event] ${kind} for ${maskAddress(address)} on poll ${pid}: ${outcome}`);
    }
  } finally {
    await cache.close();
    await closeDb(db);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error("[email-event] failed:", err);
    process.exitCode = 1;
  });
}
