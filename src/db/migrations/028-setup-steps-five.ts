import { sql, type Kysely } from "kysely";

/**
 * Set-up has five steps: the View step (4) is gone, How is 4 and When is 5. A stored 4 is dropped and 5 and 6 move
 * down one, so a poll being set up keeps the steps its creator passed.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    update "polls" set "setup_steps_seen" = coalesce(
      (select array_agg(case when s > 4 then s - 1 else s end order by s) from unnest("setup_steps_seen") s where s <> 4),
      '{}')
    where cardinality("setup_steps_seen") > 0`.execute(db);
}

// How could be reached only through View, so a poll that passed How (now 4) had passed View.
export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`
    update "polls" set "setup_steps_seen" = (
      select array_agg(s order by s) from (
        select case when s >= 4 then s + 1 else s end as s from unnest("setup_steps_seen") s
        union select 4 where 4 = any("setup_steps_seen")
      ) x)
    where cardinality("setup_steps_seen") > 0`.execute(db);
}
