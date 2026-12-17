-- Staging only. Aggregate evidence without account IDs, emails or session data.
select
  (select count(*) from auth.users) as test_users,
  count(*) as synced_accounts,
  count(*) filter (where jsonb_typeof(payload->'plan')='object') as accounts_with_plan,
  count(*) filter (where payload->'plan'='null'::jsonb and payload->>'planStamp'<>'') as deleted_plans,
  count(*) filter (where payload#>'{progress,entries,loki-s1,episodesWatched}'='[2,3]'::jsonb)
    as accounts_with_loki_2_3,
  count(*) filter (where not nexus_private.valid_progress(payload#>'{progress,entries}'))
    as invalid_histories,
  (select count(*) from public.watch_progress) as legacy_progress_rows,
  (select count(*) from public.saved_plans) as legacy_plans
from nexus_private.accounts;
