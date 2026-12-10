-- Removes every vote of one address, so that account can be tested again as one that has never voted
-- (also on polls whose vote is final). For a development database only.
--
-- 1. Put the address on the line marked below.
-- 2. Run the whole file in one go (psql -f devScripts/forget-votes.sql, or paste it into a query window).
-- 3. Make the cache forget them too, or the next vote on a poll whose vote is final answers 409 "already cast":
--    - with a local Valkey (ENV_VALKEY_URL set; `valkey` is the container's name), run these two:
--        docker exec valkey sh -c "valkey-cli --scan --pattern voted:* | xargs -r valkey-cli del; valkey-cli --scan --pattern lastvote:* | xargs -r valkey-cli del; valkey-cli --scan --pattern tabs:* | xargs -r valkey-cli del"
--        npm run reconcile
--    - with no Valkey (ENV_VALKEY_URL empty), restart the development server: the cache is in its memory.
-- 4. Reload the page.
--
-- The vote-history graph of a poll (line_graph_tally) is left as it was and still shows the removed votes.

begin;

create temp table forget_voter on commit drop as
  select 'you@example.com'::text as email;   -- <- the address

create temp table forget_polls on commit drop as
  select distinct poll_id from votes where email in (select email from forget_voter);

delete from vote_history where email in (select email from forget_voter);
delete from votes where email in (select email from forget_voter);
delete from user_polls where relation = 'voted' and email in (select email from forget_voter);

update polls p
set vote_count = (select count(*) from votes v where v.poll_id = p.id and cardinality(v.choice_ids) > 0),
    choice_counts = coalesce(
      (select jsonb_object_agg(c.choice_id, c.n)
       from (select unnest(v.choice_ids) as choice_id, count(*) as n from votes v where v.poll_id = p.id group by 1) c),
      '{}'::jsonb),
    counts_version = p.counts_version + 1
where p.id in (select poll_id from forget_polls);

commit;
