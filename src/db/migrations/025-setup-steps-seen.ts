import { sql, type Kysely } from "kysely";

/**
 * The set-up steps a poll's creator has passed. NULL marks a poll that was created and never saved; every poll that
 * exists when this runs has been saved, so it gets an empty array.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`alter table "polls" add column "setup_steps_seen" integer[]`.execute(db);
  await sql`update "polls" set "setup_steps_seen" = '{}'`.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`alter table "polls" drop column "setup_steps_seen"`.execute(db);
}
