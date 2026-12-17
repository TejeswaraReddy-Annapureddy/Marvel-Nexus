-- Review on staging first. Requires a dedicated project and the legacy schema below.
-- Cut over all web clients together. Legacy tables are retained as read-only archives.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';
set local timezone = 'UTC';
set local search_path = pg_catalog;
lock table public.watch_progress, public.saved_plans in access exclusive mode;
do $$
begin
  if not has_table_privilege('auth.sessions','SELECT')
     or not has_table_privilege('auth.users','SELECT')
     or not has_table_privilege('auth.users','UPDATE')
     or not has_table_privilege('auth.users','DELETE') then
    raise exception 'Review Auth access for the function owner. Do not grant browser roles Auth privileges';
  end if;
  perform s.id,s.user_id,s.created_at,s.not_after from auth.sessions s limit 0;
  if exists (select from public.watch_progress w
    where w.user_id is null or w.content_id is null or w.status is null
       or w.updated_at is null or not isfinite(w.updated_at)
       or not exists (select from auth.users u where u.id = w.user_id)) then
    raise exception 'Incomplete or orphan progress requires review';
  end if;
  if exists (select from public.saved_plans) then
    raise exception 'Map existing saved plans before cutover';
  end if;
  if exists (select from public.watch_progress group by user_id, content_id having count(*) > 1) then
    raise exception 'Duplicate progress requires review';
  end if;
  if exists (select from pg_class where oid in ('public.watch_progress'::regclass,
       'public.saved_plans'::regclass,'public.profiles'::regclass) and not relrowsecurity) then
    raise exception 'Enable and review RLS first';
  end if;
  perform p.user_id,p.display_name,p.preferences,p.created_at,p.updated_at from public.profiles p limit 0;
  perform s.user_id from public.saved_plans s limit 0;
end $$;

create schema nexus_private;
revoke all on schema nexus_private from public, anon, authenticated;
-- Validate imported and future progress with the same bounds as the client.
-- Update the limits in a follow-up migration when releasing new catalog entries.
create function nexus_private.valid_progress(entries jsonb) returns boolean
language plpgsql stable set search_path = '' as $$
declare
  limits constant jsonb := '{"iron-man-2008":0,"the-incredible-hulk-2008":0,"iron-man-2-2010":0,"thor-2011":0,"captain-america-the-first-avenger-2011":0,"the-avengers-2012":0,"iron-man-3-2013":0,"thor-the-dark-world-2013":0,"captain-america-the-winter-soldier-2014":0,"guardians-of-the-galaxy-2014":0,"avengers-age-of-ultron-2015":0,"ant-man-2015":0,"captain-america-civil-war-2016":0,"doctor-strange-2016":0,"guardians-of-the-galaxy-vol-2-2017":0,"spider-man-homecoming-2017":0,"thor-ragnarok-2017":0,"black-panther-2018":0,"avengers-infinity-war-2018":0,"ant-man-and-the-wasp-2018":0,"captain-marvel-2019":0,"avengers-endgame-2019":0,"spider-man-far-from-home-2019":0,"avengers-doomsday-2026":0,"avengers-secret-wars-2027":0,"black-widow-2021":0,"shang-chi-2021":0,"eternals-2021":0,"spider-man-no-way-home-2021":0,"doctor-strange-multiverse-of-madness-2022":0,"thor-love-and-thunder-2022":0,"werewolf-by-night-2022":0,"black-panther-wakanda-forever-2022":0,"guardians-holiday-special-2022":0,"ant-man-and-the-wasp-quantumania-2023":0,"guardians-of-the-galaxy-vol-3-2023":0,"the-marvels-2023":0,"deadpool-and-wolverine-2024":0,"captain-america-brave-new-world-2025":0,"thunderbolts-2025":0,"fantastic-four-first-steps-2025":0,"spider-man-brand-new-day-2026":0,"wandavision-s1":9,"falcon-winter-soldier-s1":6,"loki-s1":6,"loki-s2":6,"what-if-s1":9,"what-if-s2":9,"what-if-s3":9,"hawkeye-s1":6,"moon-knight-s1":6,"ms-marvel-s1":6,"she-hulk-s1":9,"secret-invasion-s1":6,"echo-s1":5,"agatha-all-along-s1":9,"daredevil-born-again-s1":9,"daredevil-born-again-s2":0,"ironheart-s1":6,"wonder-man-s1":8,"visionquest-s1":0,"x-men-97-s1":10,"x-men-97-s2":0,"friendly-neighborhood-spider-man-s1":10,"eyes-of-wakanda-s1":4,"marvel-zombies-s1":4,"x-men-2000":0,"x2-2003":0,"x-men-the-last-stand-2006":0,"x-men-origins-wolverine-2009":0,"x-men-first-class-2011":0,"the-wolverine-2013":0,"x-men-days-of-future-past-2014":0,"deadpool-2016":0,"x-men-apocalypse-2016":0,"logan-2017":0,"deadpool-2-2018":0,"dark-phoenix-2019":0,"the-new-mutants-2020":0,"spider-man-2002":0,"spider-man-2-2004":0,"spider-man-3-2007":0,"the-amazing-spider-man-2012":0,"the-amazing-spider-man-2-2014":0,"venom-2018":0,"venom-let-there-be-carnage-2021":0,"morbius-2022":0,"madame-web-2024":0,"venom-the-last-dance-2024":0,"kraven-the-hunter-2024":0,"spider-man-into-the-spider-verse-2018":0,"spider-man-across-the-spider-verse-2023":0,"fantastic-four-2005":0,"fantastic-four-rise-of-the-silver-surfer-2007":0,"fantastic-four-2015":0,"blade-1998":0,"blade-ii-2002":0,"blade-trinity-2004":0,"daredevil-2003":0,"elektra-2005":0,"hulk-2003":0,"the-punisher-2004":0,"punisher-war-zone-2008":0,"ghost-rider-2007":0,"ghost-rider-spirit-of-vengeance-2012":0,"agents-of-shield-s1":22,"agents-of-shield-s2":22,"agents-of-shield-s3":22,"agents-of-shield-s4":22,"agents-of-shield-s5":22,"agents-of-shield-s6":13,"agents-of-shield-s7":13,"agent-carter-s1":8,"agent-carter-s2":10,"daredevil-netflix-s1":13,"daredevil-netflix-s2":13,"daredevil-netflix-s3":13,"jessica-jones-s1":13,"jessica-jones-s2":13,"jessica-jones-s3":13,"luke-cage-s1":13,"luke-cage-s2":13,"iron-fist-s1":13,"iron-fist-s2":10,"the-defenders-s1":8,"punisher-netflix-s1":13,"punisher-netflix-s2":13}'::jsonb;
  k text;
  v jsonb;
  seen jsonb;
  stamp text;
begin
  if jsonb_typeof(entries) is distinct from 'object' then return false; end if;
  for k,v in select * from jsonb_each(entries) loop
    stamp := v->>'updatedAt';
    seen := coalesce(v->'episodesWatched','[]'::jsonb);
    if not (limits ? k) or v->>'status' is null
      or v->>'status' not in ('watched','watching','unwatched','want-to-watch','skipped')
      or stamp is null or stamp !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}([.][0-9]+)?(Z|[+-][0-9]{2}:[0-9]{2})$'
      or jsonb_typeof(seen) <> 'array' then return false; end if;
    perform stamp::timestamptz;
    if jsonb_array_length(seen)>0 and v->>'status' not in ('watched','watching') then return false; end if;
    if (select count(*)<>count(distinct n) or bool_or(
      case when jsonb_typeof(n)='number' and n::text ~ '^[1-9][0-9]{0,4}$'
        then n::text::int>(limits->>k)::int else true end)
      from jsonb_array_elements(seen) as e(n)) then return false; end if;
  end loop;
  return true;
exception when invalid_datetime_format or datetime_field_overflow then return false;
end $$;
revoke execute on function nexus_private.valid_progress(jsonb) from public, anon, authenticated;

-- Saved watch plans are user-controlled JSON. Validate the complete structure
-- before the snapshot is stored so malformed data cannot poison client restore.
-- Catalog membership delegates to valid_progress so the catalog-limits migration
-- updates this validation allowlist too.
create function nexus_private.valid_catalog_id(content_id text) returns boolean
language plpgsql stable set search_path = '' as $$
begin
  if content_id is null or content_id = '' then return false; end if;
  return nexus_private.valid_progress(jsonb_build_object(content_id,
    jsonb_build_object('status','watched','updatedAt','2000-01-01T00:00:00Z',
      'episodesWatched','[]'::jsonb)));
end $$;

create function nexus_private.valid_catalog_episode(content_id text, episode integer) returns boolean
language plpgsql stable set search_path = '' as $$
begin
  if content_id is null or content_id = '' or episode is null or episode < 1 then return false; end if;
  return nexus_private.valid_progress(jsonb_build_object(content_id,
    jsonb_build_object('status','watching','updatedAt','2000-01-01T00:00:00Z',
      'episodesWatched',jsonb_build_array(episode))));
end $$;

create function nexus_private.valid_plan_string(value jsonb, max_chars integer,
    allow_empty boolean default false) returns boolean
language plpgsql immutable set search_path = '' as $$
declare s text;
begin
  if jsonb_typeof(value) is distinct from 'string' then return false; end if;
  s := value #>> '{}';
  return char_length(s) <= max_chars and (allow_empty or s <> '');
end $$;

create function nexus_private.valid_plan_number(value jsonb, minimum numeric,
    maximum numeric) returns boolean
language plpgsql immutable set search_path = '' as $$
declare n numeric;
begin
  if jsonb_typeof(value) is distinct from 'number' then return false; end if;
  n := (value #>> '{}')::numeric;
  return n between minimum and maximum;
exception when invalid_text_representation or numeric_value_out_of_range then
  return false;
end $$;

create function nexus_private.valid_plan_integer(value jsonb, minimum numeric,
    maximum numeric) returns boolean
language plpgsql immutable set search_path = '' as $$
declare n numeric;
begin
  if not nexus_private.valid_plan_number(value, minimum, maximum) then return false; end if;
  n := (value #>> '{}')::numeric;
  return n = trunc(n);
end $$;

create function nexus_private.valid_plan_string_array(value jsonb, max_items integer,
    max_chars integer, catalog_ids boolean default false) returns boolean
language plpgsql stable set search_path = '' as $$
declare element jsonb; s text;
begin
  if jsonb_typeof(value) is distinct from 'array'
     or jsonb_array_length(value) > max_items then return false; end if;
  for element in select e.value from jsonb_array_elements(value) as e(value) loop
    if not nexus_private.valid_plan_string(element, max_chars) then return false; end if;
    s := element #>> '{}';
    if catalog_ids and not nexus_private.valid_catalog_id(s) then return false; end if;
  end loop;
  return true;
exception when invalid_parameter_value then
  return false;
end $$;

create function nexus_private.valid_saved_plan(saved jsonb) returns boolean
language plpgsql stable set search_path = '' as $$
declare
  p jsonb;
  schedule jsonb;
  item jsonb;
  day_row jsonb;
  entry jsonb;
  skipped jsonb;
  series_row jsonb;
  saved_at text;
  day_number integer := 0;
  day_total numeric;
  all_days_total numeric := 0;
begin
  if jsonb_typeof(saved) is distinct from 'object'
     or not nexus_private.valid_plan_string(saved->'title', 4096, true)
     or not nexus_private.valid_plan_string(saved->'savedAt', 80) then return false; end if;
  saved_at := saved->>'savedAt';
  if saved_at !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}([.][0-9]+)?(Z|[+-][0-9]{2}:[0-9]{2})$' then
    return false;
  end if;
  perform saved_at::timestamptz;

  p := saved->'plan';
  if jsonb_typeof(p) is distinct from 'object'
     or not nexus_private.valid_plan_integer(p->'budgetMinutes', 0, 5256000)
     or not nexus_private.valid_plan_integer(p->'scheduledMinutes', 0, 5256000)
     or not nexus_private.valid_plan_integer(p->'remainingMinutes', 0, 5256000)
     or not nexus_private.valid_plan_number(p#>'{coverage,percent}', 0, 100)
     or not nexus_private.valid_plan_integer(p#>'{coverage,essentialCovered}', 0, 1000000)
     or not nexus_private.valid_plan_integer(p#>'{coverage,essentialTotal}', 0, 1000000)
     or not nexus_private.valid_plan_string(p->'algorithm', 4096)
     or not nexus_private.valid_plan_string_array(p->'warnings', 1000, 4096)
     or not nexus_private.valid_plan_string_array(p->'approximateIds', 10000, 256, true)
     or jsonb_typeof(p->'items') is distinct from 'array'
     or jsonb_array_length(p->'items') > 10000
     or jsonb_typeof(p->'days') is distinct from 'array'
     or jsonb_array_length(p->'days') > 3650
     or jsonb_typeof(p->'skipped') is distinct from 'array'
     or jsonb_array_length(p->'skipped') > 10000
     or jsonb_typeof(p->'incompleteSeries') is distinct from 'array'
     or jsonb_array_length(p->'incompleteSeries') > 10000 then return false; end if;

  if p ? 'schedule' then
    schedule := p->'schedule';
    if jsonb_typeof(schedule) is distinct from 'object'
       or not nexus_private.valid_plan_string(schedule->'mode', 16)
       or schedule->>'mode' not in ('whole','strict')
       or not nexus_private.valid_plan_integer(schedule->'days', 1, 3650)
       or not nexus_private.valid_plan_integer(schedule->'minutes', 1, 1440)
       or not nexus_private.valid_plan_string(schedule->'roadmapId', 256)
       or schedule->>'roadmapId' not in ('doomsday','secret-wars','brand-new-day',
          'complete-mcu','infinity-saga','multiverse-saga','xmen','spider-man',
          'fantastic-four','loki-tva','scarlet-witch-vision','defenders') then return false; end if;
    if (p->>'budgetMinutes')::numeric <>
       (schedule->>'days')::numeric * (schedule->>'minutes')::numeric
       or jsonb_array_length(p->'days') > (schedule->>'days')::integer
       or (p->>'scheduledMinutes')::numeric + (p->>'remainingMinutes')::numeric <>
          (p->>'budgetMinutes')::numeric then return false; end if;
  end if;

  for item in select e.value from jsonb_array_elements(p->'items') as e(value) loop
    if jsonb_typeof(item) is distinct from 'object'
       or not nexus_private.valid_plan_string(item->'id', 256)
       or not nexus_private.valid_catalog_id(item->>'id')
       or not nexus_private.valid_plan_string(item->'title', 4096, true)
       or not nexus_private.valid_plan_integer(item->'minutes', 1, 5256000)
       or not nexus_private.valid_plan_string(item->'priority', 32)
       or item->>'priority' not in ('essential','recommended','optional')
       or not nexus_private.valid_plan_string(item->'kind', 32)
       or item->>'kind' not in ('direct','prerequisite','rewatch')
       or not nexus_private.valid_plan_string(item->'reason', 4096, true)
       or (item ? 'boosted' and jsonb_typeof(item->'boosted') is distinct from 'boolean') then return false; end if;
  end loop;

  for skipped in select e.value from jsonb_array_elements(p->'skipped') as e(value) loop
    if jsonb_typeof(skipped) is distinct from 'object'
       or not nexus_private.valid_plan_string(skipped->'id', 256)
       or not nexus_private.valid_catalog_id(skipped->>'id')
       or not nexus_private.valid_plan_string(skipped->'title', 4096, true)
       or not nexus_private.valid_plan_string(skipped->'code', 64)
       or skipped->>'code' not in ('not-enough-time','time-fragmentation','user-excluded',
          'category-excluded','blocked-prerequisite','below-preference','already-watched',
          'unreleased','runtime-unknown','exceeds-daily-limit')
       or not nexus_private.valid_plan_string(skipped->'detail', 4096, true) then return false; end if;
  end loop;

  for series_row in select e.value from jsonb_array_elements(p->'incompleteSeries') as e(value) loop
    if jsonb_typeof(series_row) is distinct from 'object'
       or not nexus_private.valid_plan_string(series_row->'seriesId', 256)
       or not nexus_private.valid_plan_string_array(series_row->'scheduled', 10000, 256)
       or not nexus_private.valid_plan_string_array(series_row->'missing', 10000, 256) then return false; end if;
  end loop;

  for day_row in select e.value from jsonb_array_elements(p->'days') as e(value) loop
    day_number := day_number + 1;
    if jsonb_typeof(day_row) is distinct from 'object'
       or not nexus_private.valid_plan_integer(day_row->'day', 1, 3650)
       or not nexus_private.valid_plan_integer(day_row->'minutes', 0, 5256000)
       or jsonb_typeof(day_row->'entries') is distinct from 'array'
       or jsonb_array_length(day_row->'entries') > 10000 then return false; end if;
    if p ? 'schedule' and (day_row->>'day')::integer <> day_number then return false; end if;

    day_total := 0;
    for entry in select e.value from jsonb_array_elements(day_row->'entries') as e(value) loop
      if jsonb_typeof(entry) is distinct from 'object'
         or not nexus_private.valid_plan_string(entry->'itemId', 256)
         or not nexus_private.valid_catalog_id(entry->>'itemId')
         or not nexus_private.valid_plan_string(entry->'title', 4096, true)
         or not nexus_private.valid_plan_integer(entry->'minutes', 1, 5256000) then return false; end if;
      if entry ? 'episode' then
        if not nexus_private.valid_plan_integer(entry->'episode', 1, 10000) then return false; end if;
        if not nexus_private.valid_catalog_episode(entry->>'itemId', (entry->>'episode')::integer) then return false; end if;
      end if;
      if entry ? 'part' then
        if jsonb_typeof(entry->'part') is distinct from 'object'
           or not nexus_private.valid_plan_integer(entry#>'{part,index}', 1, 10000)
           or not nexus_private.valid_plan_integer(entry#>'{part,of}', 1, 10000)
           or (entry#>>'{part,index}')::integer > (entry#>>'{part,of}')::integer then return false; end if;
      end if;
      day_total := day_total + (entry->>'minutes')::numeric;
    end loop;

    if day_total <> (day_row->>'minutes')::numeric then return false; end if;
    if p ? 'schedule' and schedule->>'mode' = 'strict'
       and day_total > (schedule->>'minutes')::numeric then return false; end if;
    all_days_total := all_days_total + day_total;
  end loop;

  if all_days_total <> (p->>'scheduledMinutes')::numeric then return false; end if;
  if (p#>>'{coverage,essentialCovered}')::numeric >
     (p#>>'{coverage,essentialTotal}')::numeric then return false; end if;
  return true;
exception when invalid_text_representation or numeric_value_out_of_range
    or invalid_parameter_value or invalid_datetime_format or datetime_field_overflow then
  return false;
end $$;

revoke execute on function nexus_private.valid_catalog_id(text),
  nexus_private.valid_catalog_episode(text,integer),
  nexus_private.valid_plan_string(jsonb,integer,boolean),
  nexus_private.valid_plan_number(jsonb,numeric,numeric),
  nexus_private.valid_plan_integer(jsonb,numeric,numeric),
  nexus_private.valid_plan_string_array(jsonb,integer,integer,boolean),
  nexus_private.valid_saved_plan(jsonb) from public, anon, authenticated;

create table nexus_private.accounts (
  owner uuid primary key references auth.users(id) on delete cascade,
  revision uuid not null default gen_random_uuid(),
  payload jsonb not null default '{"progress":{"schemaVersion":1,"entries":{}},"plan":null,"planStamp":"","epoch":""}',
  constraint bounded_snapshot check (
    (octet_length(payload::text) <= 1048576
    and jsonb_typeof(payload) = 'object'
    and payload->'progress'->'schemaVersion' = '1'::jsonb
    and jsonb_typeof(payload->'progress'->'entries') = 'object'
    and jsonb_typeof(payload->'plan') in ('object','null')
    and jsonb_typeof(payload->'planStamp') = 'string'
    and jsonb_typeof(payload->'epoch') = 'string') is true)
);
alter table nexus_private.accounts enable row level security;
revoke all on nexus_private.accounts from public, anon, authenticated;

insert into nexus_private.accounts(owner,payload)
select user_id, jsonb_build_object('progress',jsonb_build_object('schemaVersion',1,'entries',
  jsonb_object_agg(content_id,jsonb_build_object('status',status,'updatedAt',updated_at,
    'episodesWatched',coalesce(to_jsonb(episodes_watched),'[]'::jsonb)))),
  'epoch','','plan',null,'planStamp','')
from public.watch_progress group by user_id;

do $$
begin
  if exists (select from nexus_private.accounts
    where not nexus_private.valid_progress(payload#>'{progress,entries}')) then
    raise exception 'Invalid legacy progress. Review preflight before cutover';
  end if;
  if (select count(*) from public.watch_progress) <>
     (select count(*) from nexus_private.accounts a,
       lateral jsonb_object_keys(a.payload#>'{progress,entries}')) then
    raise exception 'Imported progress count mismatch';
  end if;
end $$;

-- Prevent older clients bypassing compare-and-swap or reading stale history.
revoke all on public.watch_progress, public.saved_plans from public, anon, authenticated;
create policy nexus_freeze on public.watch_progress as restrictive for all to anon, authenticated
  using (false) with check (false);
create policy nexus_freeze on public.saved_plans as restrictive for all to anon, authenticated
  using (false) with check (false);
revoke truncate, references, trigger on public.profiles from public, anon, authenticated;
create policy nexus_profile_owner on public.profiles as restrictive for all to anon, authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Refuse unexpired access tokens from signed-out sessions as well.
create function nexus_private.current_session(u uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (select from auth.sessions s where s.user_id = u
    and s.id = (auth.jwt()->>'session_id')::uuid
    and (s.not_after is null or s.not_after > now()))
$$;
revoke execute on function nexus_private.current_session(uuid) from public, anon, authenticated;

-- The client must supply its captured owner even if its token changed while queued.
create function public.nexus_sync(expected_owner uuid, expected_revision uuid, proposed jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  u uuid := auth.uid();
  current_row nexus_private.accounts;
begin
  if u is null or u is distinct from expected_owner then raise exception 'Account mismatch'; end if;
  if not nexus_private.current_session(u) then raise exception 'Account unavailable'; end if;
  perform 1 from auth.users where id = u for key share;
  if not found then raise exception 'Account unavailable'; end if;
  insert into nexus_private.accounts(owner) values (u) on conflict do nothing;
  select * into strict current_row from nexus_private.accounts where owner = u for update;
  if proposed is null and expected_revision = current_row.revision then
    return jsonb_build_object('owner',u,'revision',current_row.revision,'unchanged',true);
  end if;
  if proposed is not null and expected_revision = current_row.revision
      and proposed is distinct from current_row.payload then
    if octet_length(proposed::text) > 1048576 then raise exception 'Snapshot too large'; end if;
    if jsonb_typeof(proposed->'plan') is distinct from 'null'
       and not nexus_private.valid_saved_plan(proposed->'plan') then
      raise exception 'Invalid plan';
    end if;
    if proposed#>'{progress,entries}' is not null and
      not nexus_private.valid_progress(proposed#>'{progress,entries}') then
      raise exception 'Invalid progress';
    end if;
    -- Reset/import replaces history explicitly. Remove the frozen pre-cutover copy too.
    if proposed->>'epoch' is distinct from current_row.payload->>'epoch' then
      delete from public.watch_progress where user_id = u;
    end if;
    update nexus_private.accounts set payload = proposed, revision = gen_random_uuid()
      where owner = u returning * into current_row;
  end if;
  return jsonb_build_object('owner',u,'revision',current_row.revision,'data',current_row.payload);
end $$;

create function public.nexus_export(expected_owner uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null or u is distinct from expected_owner then raise exception 'Account mismatch'; end if;
  if not nexus_private.current_session(u) then raise exception 'Account unavailable'; end if;
  return jsonb_build_object('owner',u,
    'profile',(select jsonb_build_object('user_id',p.user_id,'display_name',p.display_name,
      'preferences',p.preferences,'created_at',p.created_at,'updated_at',p.updated_at)
      from public.profiles p where p.user_id = u),
    'cloud',(select payload from nexus_private.accounts where owner = u),
    'legacyProgress',(select jsonb_agg(jsonb_build_object(
      'id',w.content_id,'status',w.status,'episodes',w.episodes_watched,'updatedAt',w.updated_at)) from public.watch_progress w where w.user_id = u));
end $$;

-- Only a recent login from the same active Auth session may permanently delete itself.
create function public.nexus_delete(expected_owner uuid, confirmation text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null or u is distinct from expected_owner or not nexus_private.current_session(u)
    or confirmation is distinct from 'DELETE'
    or not exists (select from auth.sessions s where s.user_id = u
      and s.id = (auth.jwt()->>'session_id')::uuid and s.created_at > now() - interval '10 minutes')
    then raise exception 'Confirmation and recent sign-in required'; end if;
  perform 1 from auth.users where id = u for update;
  if not found then raise exception 'Account unavailable'; end if;
  delete from public.watch_progress where user_id = u;
  delete from public.saved_plans where user_id = u;
  delete from public.profiles where user_id = u;
  delete from auth.users where id = u;
  if not found then raise exception 'Deletion failed'; end if;
  return true;
end $$;

revoke execute on function public.nexus_sync(uuid,uuid,jsonb), public.nexus_export(uuid),
  public.nexus_delete(uuid,text) from public, anon, authenticated;
grant execute on function public.nexus_sync(uuid,uuid,jsonb), public.nexus_export(uuid),
  public.nexus_delete(uuid,text) to authenticated;
commit;
