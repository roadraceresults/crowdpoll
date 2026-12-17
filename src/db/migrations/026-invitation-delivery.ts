import { sql, type Kysely } from "kysely";

/**
 * What the mail service reports about an invitation email, and the addresses whose owners asked for no more
 * invitations. `delivery_ref` is the opaque tag a send carries, so a report names neither the poll nor the address.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`alter table "poll_invitations"
    add column "delivery_ref" text,
    add column "delivery_result" text,
    add column "delivery_reason" text,
    add column "delivery_at" timestamptz,
    add column "seen_at" timestamptz`.execute(db);
  await sql`create unique index "poll_invitations_delivery_ref" on "poll_invitations" ("delivery_ref") where "delivery_ref" is not null`.execute(db);
  await sql`create table "invitation_declines" (
    "email_key" text primary key,
    "declined_at" timestamptz not null default now()
  )`.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`drop table "invitation_declines"`.execute(db);
  await sql`drop index "poll_invitations_delivery_ref"`.execute(db);
  await sql`alter table "poll_invitations"
    drop column "delivery_ref",
    drop column "delivery_result",
    drop column "delivery_reason",
    drop column "delivery_at",
    drop column "seen_at"`.execute(db);
}
