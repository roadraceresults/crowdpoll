import { sql, type Kysely } from "kysely";

export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`create index "votes_email" on "votes" ("email")`.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`drop index "votes_email"`.execute(db);
}
