-- One read-only SELECT. No user rows, identities, token values or plan bodies are returned.
-- Catalog snapshot from src/data and episodeNumbers, 2026-12-16.
with limits as (
  select key as id, value::int as episodes from jsonb_each_text(
    '{
  "the-consultant-2011": 0,
  "a-funny-thing-happened-on-the-way-to-thors-hammer-2011": 0,
  "item-47-2012": 0,
  "agent-carter-one-shot-2013": 0,
  "all-hail-the-king-2014": 0,
  "punisher-one-last-kill-2026": 0,
  "i-am-groot-s1": 5,
  "i-am-groot-s2": 5,
  "spider-noir-s1": 8,
  "iron-man-2008": 0,
  "the-incredible-hulk-2008": 0,
  "iron-man-2-2010": 0,
  "thor-2011": 0,
  "captain-america-the-first-avenger-2011": 0,
  "the-avengers-2012": 0,
  "iron-man-3-2013": 0,
  "thor-the-dark-world-2013": 0,
  "captain-america-the-winter-soldier-2014": 0,
  "guardians-of-the-galaxy-2014": 0,
  "avengers-age-of-ultron-2015": 0,
  "ant-man-2015": 0,
  "captain-america-civil-war-2016": 0,
  "doctor-strange-2016": 0,
  "guardians-of-the-galaxy-vol-2-2017": 0,
  "spider-man-homecoming-2017": 0,
  "thor-ragnarok-2017": 0,
  "black-panther-2018": 0,
  "avengers-infinity-war-2018": 0,
  "ant-man-and-the-wasp-2018": 0,
  "captain-marvel-2019": 0,
  "avengers-endgame-2019": 0,
  "spider-man-far-from-home-2019": 0,
  "avengers-doomsday-2026": 0,
  "avengers-secret-wars-2027": 0,
  "black-widow-2021": 0,
  "shang-chi-2021": 0,
  "eternals-2021": 0,
  "spider-man-no-way-home-2021": 0,
  "doctor-strange-multiverse-of-madness-2022": 0,
  "thor-love-and-thunder-2022": 0,
  "werewolf-by-night-2022": 0,
  "black-panther-wakanda-forever-2022": 0,
  "guardians-holiday-special-2022": 0,
  "ant-man-and-the-wasp-quantumania-2023": 0,
  "guardians-of-the-galaxy-vol-3-2023": 0,
  "the-marvels-2023": 0,
  "deadpool-and-wolverine-2024": 0,
  "captain-america-brave-new-world-2025": 0,
  "thunderbolts-2025": 0,
  "fantastic-four-first-steps-2025": 0,
  "spider-man-brand-new-day-2026": 0,
  "wandavision-s1": 9,
  "falcon-winter-soldier-s1": 6,
  "loki-s1": 6,
  "loki-s2": 6,
  "what-if-s1": 9,
  "what-if-s2": 9,
  "what-if-s3": 9,
  "hawkeye-s1": 6,
  "moon-knight-s1": 6,
  "ms-marvel-s1": 6,
  "she-hulk-s1": 9,
  "secret-invasion-s1": 6,
  "echo-s1": 5,
  "agatha-all-along-s1": 9,
  "daredevil-born-again-s1": 9,
  "daredevil-born-again-s2": 8,
  "ironheart-s1": 6,
  "wonder-man-s1": 8,
  "visionquest-s1": 8,
  "x-men-97-s1": 10,
  "x-men-97-s2": 9,
  "friendly-neighborhood-spider-man-s1": 10,
  "eyes-of-wakanda-s1": 4,
  "marvel-zombies-s1": 4,
  "x-men-2000": 0,
  "x2-2003": 0,
  "x-men-the-last-stand-2006": 0,
  "x-men-origins-wolverine-2009": 0,
  "x-men-first-class-2011": 0,
  "the-wolverine-2013": 0,
  "x-men-days-of-future-past-2014": 0,
  "deadpool-2016": 0,
  "x-men-apocalypse-2016": 0,
  "logan-2017": 0,
  "deadpool-2-2018": 0,
  "dark-phoenix-2019": 0,
  "the-new-mutants-2020": 0,
  "spider-man-2002": 0,
  "spider-man-2-2004": 0,
  "spider-man-3-2007": 0,
  "the-amazing-spider-man-2012": 0,
  "the-amazing-spider-man-2-2014": 0,
  "venom-2018": 0,
  "venom-let-there-be-carnage-2021": 0,
  "morbius-2022": 0,
  "madame-web-2024": 0,
  "venom-the-last-dance-2024": 0,
  "kraven-the-hunter-2024": 0,
  "spider-man-into-the-spider-verse-2018": 0,
  "spider-man-across-the-spider-verse-2023": 0,
  "fantastic-four-2005": 0,
  "fantastic-four-rise-of-the-silver-surfer-2007": 0,
  "fantastic-four-2015": 0,
  "blade-1998": 0,
  "blade-ii-2002": 0,
  "blade-trinity-2004": 0,
  "daredevil-2003": 0,
  "elektra-2005": 0,
  "hulk-2003": 0,
  "the-punisher-2004": 0,
  "punisher-war-zone-2008": 0,
  "ghost-rider-2007": 0,
  "ghost-rider-spirit-of-vengeance-2012": 0,
  "agents-of-shield-s1": 22,
  "agents-of-shield-s2": 22,
  "agents-of-shield-s3": 22,
  "agents-of-shield-s4": 22,
  "agents-of-shield-s5": 22,
  "agents-of-shield-s6": 13,
  "agents-of-shield-s7": 13,
  "agent-carter-s1": 8,
  "agent-carter-s2": 10,
  "daredevil-netflix-s1": 13,
  "daredevil-netflix-s2": 13,
  "daredevil-netflix-s3": 13,
  "jessica-jones-s1": 13,
  "jessica-jones-s2": 13,
  "jessica-jones-s3": 13,
  "luke-cage-s1": 13,
  "luke-cage-s2": 13,
  "iron-fist-s1": 13,
  "iron-fist-s2": 10,
  "the-defenders-s1": 8,
  "punisher-netflix-s1": 13,
  "punisher-netflix-s2": 13
}'::jsonb)
), targets as (
  select oid, relname,relrowsecurity,relforcerowsecurity from pg_class
  where relnamespace='public'::regnamespace and relname in ('profiles','watch_progress','saved_plans')
), progress as (
  select w.user_id,w.content_id,w.status::text as status,w.updated_at,l.episodes,
    coalesce(to_jsonb(w.episodes_watched),'[]'::jsonb) as seen,
    not exists(select from auth.users u where u.id=w.user_id) as orphan
  from public.watch_progress w left join limits l on l.id=w.content_id
), checked as (
  select *, case when jsonb_typeof(seen)<>'array' then true else
    (jsonb_array_length(seen)>0 and status not in ('watching','watched'))
    or (select count(*)<>count(distinct n) or coalesce(bool_or(
      case when jsonb_typeof(n)='number' and n::text ~ '^[1-9][0-9]{0,4}$'
        then n::text::int>episodes else true end),false)
        from jsonb_array_elements(seen) as e(n)) end as bad_episodes
  from progress
), sections as (
  select 'data_checks' as section, jsonb_build_object(
    'plans',(select count(*) from public.saved_plans),
    'progress',count(*),'owners',count(distinct user_id),
    'duplicates',count(*)-count(distinct (user_id,content_id)),
    'orphans',count(*) filter(where orphan),
    'unknown_titles',count(*) filter(where episodes is null),
    'bad_dates',count(*) filter(where updated_at is null or updated_at::text in ('infinity','-infinity')),
    'bad_status',count(*) filter(where status is null or status not in ('watched','watching','unwatched','skipped','want-to-watch')),
    'bad_episodes',count(*) filter(where bad_episodes),
    'private_schema_exists',to_regnamespace('nexus_private') is not null,
    'auth_delete_privilege',has_table_privilege('auth.users','DELETE'),
    'auth_lock_privilege',has_table_privilege('auth.users','UPDATE'),
    'session_read_privilege',has_table_privilege('auth.sessions','SELECT')
  ) as report from checked
  union all select 'tables',jsonb_agg(t) from (select relname,relrowsecurity,relforcerowsecurity from targets) t
  union all select 'columns',jsonb_agg(t) from (
    select table_name,column_name,udt_name,is_nullable from information_schema.columns
    where (table_schema='public' and table_name in (select relname from targets))
       or (table_schema='auth' and table_name='sessions' and column_name in ('id','user_id','not_after','created_at'))
  ) t
  union all select 'constraints',jsonb_agg(t) from (
    select conrelid::regclass::text as source,conname,convalidated,
      regexp_replace(pg_get_constraintdef(oid),'''[^'']*''','''…''','g') as definition
    from pg_constraint where conrelid in (select oid from targets)
      or confrelid in (select oid from targets) or confrelid='auth.users'::regclass
  ) t
  union all select 'policies',jsonb_agg(t) from (
    select tablename,policyname,permissive,roles,cmd,
      regexp_replace(qual,'''[^'']*''','''…''','g') as using_expression,
      regexp_replace(with_check,'''[^'']*''','''…''','g') as check_expression
    from pg_policies where schemaname='public' and tablename in (select relname from targets)
  ) t
  union all select 'grants',jsonb_agg(t) from (
    select table_name,grantee,string_agg(privilege_type,',') as permissions
    from information_schema.table_privileges where table_schema='public' and table_name in (select relname from targets)
    and grantee in ('anon','authenticated','PUBLIC') group by table_name,grantee
  ) t
  union all select 'triggers',jsonb_agg(t) from (
    select tgrelid::regclass::text as source,tgname,tgfoid::regprocedure::text as handler from pg_trigger
    where not tgisinternal and (tgrelid in (select oid from targets) or tgrelid='auth.users'::regclass)
  ) t
  union all select 'functions',jsonb_agg(t) from (
    select proname,prosecdef,has_function_privilege('authenticated',oid,'execute') as signed_in,
      has_function_privilege('anon',oid,'execute') as anonymous
    from pg_proc where pronamespace='public'::regnamespace and (prosecdef or proname like 'nexus_%')
  ) t
  union all select 'dependent_views',jsonb_agg(t) from (
    select distinct view_schema,view_name from information_schema.view_table_usage
    where table_schema='public' and table_name in (select relname from targets)
  ) t
)
select section,coalesce(report,'[]'::jsonb) as report from sections order by section;
