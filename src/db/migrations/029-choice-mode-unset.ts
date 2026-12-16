import { sql, type Kysely } from "kysely";

/**
 * "How many choices may a voter select?" has no default: '' means it has not been answered. A poll that never went
 * live and whose creator has not passed the How step (4) holds the old default, so it is asked too.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    update "polls" set "choice_mode" = ''
    where "choice_mode" = 'Single-Choice Poll'
      and ("poll_state" = 'INITIALIZED'
        or ("poll_state" = 'EDITING' and coalesce("poll_state_before_edit_update", 'INITIALIZED') = 'INITIALIZED'))
      and not (4 = any(coalesce("setup_steps_seen", '{}')))`.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`update "polls" set "choice_mode" = 'Single-Choice Poll' where "choice_mode" = ''`.execute(db);
}
