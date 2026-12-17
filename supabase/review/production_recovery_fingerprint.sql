-- Read-only recovery comparison for production and an isolated restore target.
-- Returns only row counts and deterministic fingerprints; never returns user rows,
-- emails, object names, tokens, plan bodies, or storage paths.
-- Run once on production before export and once on the isolated restored database.
with auth_users as (
  select count(*) as row_count,
    md5(coalesce(string_agg(to_jsonb(u)::text, E'\n' order by u.id), '')) as fingerprint
  from auth.users u
), auth_identities as (
  select count(*) as row_count,
    md5(coalesce(string_agg(to_jsonb(i)::text, E'\n' order by i.id), '')) as fingerprint
  from auth.identities i
), profiles as (
  select count(*) as row_count,
    md5(coalesce(string_agg(to_jsonb(p)::text, E'\n' order by p.user_id), '')) as fingerprint
  from public.profiles p
), watch_progress as (
  select count(*) as row_count,
    md5(coalesce(string_agg(to_jsonb(w)::text, E'\n' order by w.user_id, w.content_id), '')) as fingerprint
  from public.watch_progress w
), saved_plans as (
  select count(*) as row_count,
    md5(coalesce(string_agg(to_jsonb(s)::text, E'\n' order by s.user_id, to_jsonb(s)::text), '')) as fingerprint
  from public.saved_plans s
), storage_buckets as (
  select count(*) as row_count,
    md5(coalesce(string_agg(to_jsonb(b)::text, E'\n' order by b.id), '')) as fingerprint
  from storage.buckets b
), storage_objects as (
  select count(*) as row_count,
    md5(coalesce(string_agg(to_jsonb(o)::text, E'\n' order by o.bucket_id, o.name, o.id), '')) as fingerprint
  from storage.objects o
)
select jsonb_build_object(
  'authUsers', (select row_count from auth_users),
  'authUsersFingerprint', (select fingerprint from auth_users),
  'authIdentities', (select row_count from auth_identities),
  'authIdentitiesFingerprint', (select fingerprint from auth_identities),
  'profiles', (select row_count from profiles),
  'profilesFingerprint', (select fingerprint from profiles),
  'watchProgress', (select row_count from watch_progress),
  'watchProgressFingerprint', (select fingerprint from watch_progress),
  'savedPlans', (select row_count from saved_plans),
  'savedPlansFingerprint', (select fingerprint from saved_plans),
  'storageBuckets', (select row_count from storage_buckets),
  'storageBucketsFingerprint', (select fingerprint from storage_buckets),
  'storageObjects', (select row_count from storage_objects),
  'storageObjectsFingerprint', (select fingerprint from storage_objects)
) as recovery_comparison;
