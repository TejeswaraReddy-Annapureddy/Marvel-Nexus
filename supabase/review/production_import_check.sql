-- Read only. Immediately after both migrations, BEFORE any client connects.
-- Use UTC like the import for JSON timestamp formatting. Require utc_session=true.
-- Expect zero mismatches, zero plans and both counts matching preflight.
with expected as (
  select user_id as owner, jsonb_build_object(
    'progress',jsonb_build_object('schemaVersion',1,'entries',
      jsonb_object_agg(content_id,jsonb_build_object(
        'status',status,'updatedAt',updated_at,
        'episodesWatched',coalesce(to_jsonb(episodes_watched),'[]'::jsonb)))),
    'epoch','','plan',null,'planStamp','') as payload
  from public.watch_progress group by user_id
)
select current_setting('TimeZone') in ('UTC','Etc/UTC') as utc_session,
       (select count(*) from public.watch_progress) as legacy_rows,
       (select count(*) from public.saved_plans) as legacy_plans,
       (select count(*) from nexus_private.accounts) as imported_owners,
       count(*) filter (where e.payload is distinct from a.payload) as mismatched_owners
from expected e full join nexus_private.accounts a using (owner);
