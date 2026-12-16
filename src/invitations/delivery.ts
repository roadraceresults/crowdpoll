import type { Cache } from "../cache/cache.js";
import type { Db } from "../db/client.js";
import { maskAddress } from "../email/mailer.js";
import { forgetTabs } from "../refresh/tabVersions.js";
import { declineAddresses } from "./declines.js";

/** One report from the mail service about an invitation email (an Amazon SES event, as published to SNS). */
export interface DeliveryEvent {
  eventType?: unknown;
  mail?: { tags?: Record<string, unknown> };
  bounce?: { bounceType?: unknown; bounceSubType?: unknown };
  complaint?: { complainedRecipients?: unknown };
}

export type DeliveryOutcome = "recorded" | "ignored";

const REF = /^[0-9a-f]{32}$/;
const MAX_REASON_LENGTH = 100;

/** The tag the invitation's send carried, or null when the report names none. */
function refOf(event: DeliveryEvent): string | null {
  const tags = event.mail?.tags?.invitation;
  const ref = Array.isArray(tags) ? tags[0] : undefined;
  return typeof ref === "string" && REF.test(ref) ? ref : null;
}

function complainedAddresses(event: DeliveryEvent): string[] {
  const recipients = event.complaint?.complainedRecipients;
  if (!Array.isArray(recipients)) return [];
  return recipients
    .map((recipient) => (recipient as { emailAddress?: unknown } | null)?.emailAddress)
    .filter((address): address is string => typeof address === "string" && address.includes("@"));
}

/**
 * Records what the mail service reports. Every write is idempotent, so a report delivered twice or out of order
 * changes nothing: a bounce or complaint is never replaced by Delivered, and the first open stands.
 */
export async function recordDeliveryEvent(
  db: Db,
  event: DeliveryEvent,
  deps: { cache: Cache; now?: Date }
): Promise<DeliveryOutcome> {
  const kind = event.eventType;
  const ref = refOf(event);
  const now = deps.now ?? new Date();
  const permanent = kind === "Bounce" && event.bounce?.bounceType === "Permanent";
  if (kind !== "Delivery" && kind !== "Complaint" && kind !== "Open" && !permanent) return "ignored";

  const complained = kind === "Complaint" ? complainedAddresses(event) : [];
  const rows = await db.transaction().execute(async (trx) => {
    // The owner of a complained address asked for no more invitations, whichever invitation the report is about.
    if (complained.length > 0) await declineAddresses(trx, complained, now);
    if (ref === null) return [];
    let update = trx.updateTable("poll_invitations").where("delivery_ref", "=", ref);
    if (kind === "Delivery") {
      update = update.set({ delivery_result: "Delivered", delivery_at: now }).where("delivery_result", "is", null);
    } else if (kind === "Complaint") {
      update = update.set({ delivery_result: "Complaint", delivery_at: now }).where((eb) =>
        eb.or([eb("delivery_result", "is", null), eb("delivery_result", "<>", "Complaint")])
      );
    } else if (kind === "Open") {
      update = update.set({ seen_at: now }).where("seen_at", "is", null);
    } else {
      const subType = event.bounce?.bounceSubType;
      update = update
        .set({ delivery_result: "Bounced", delivery_reason: typeof subType === "string" ? subType.slice(0, MAX_REASON_LENGTH) : null, delivery_at: now })
        .where((eb) => eb.or([eb("delivery_result", "is", null), eb("delivery_result", "=", "Delivered")]));
    }
    return update.returning(["poll_id", "email"]).execute();
  });
  const recorded = rows[0];
  await forgetTabs(deps.cache, [...new Set([...rows.map((row) => row.email), ...complained.map((address) => address.toLowerCase())])]);
  if (recorded) {
    console.log(`[invitations] ${String(kind)} reported for ${maskAddress(recorded.email)} on poll ${recorded.poll_id}`);
  } else if (complained.length > 0) {
    console.log(`[invitations] Complaint reported by ${complained.map(maskAddress).join(", ")}`);
  }
  return recorded || complained.length > 0 ? "recorded" : "ignored";
}
