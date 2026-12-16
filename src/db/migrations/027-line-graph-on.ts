import { sql, type Kysely } from "kysely";

// The line graph is on for every poll unless it is switched off. content_version moves with it, so that a cached
// card older than its row is written again.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    update "polls" set "line_graph_enabled" = true, "content_version" = "content_version" + 1
    where not "line_graph_enabled"`.execute(db);
  await sql`alter table "polls" alter column "line_graph_enabled" set default true`.execute(db);
}

// Which polls were off before is not kept, so the polls stay as they are.
export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`alter table "polls" alter column "line_graph_enabled" set default false`.execute(db);
}
