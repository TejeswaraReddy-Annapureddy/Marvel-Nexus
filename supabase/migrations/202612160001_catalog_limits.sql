-- Apply after 202612150001. Expands validation only. No history is rewritten.
begin;
set local lock_timeout = '5s';
create or replace function nexus_private.valid_progress(entries jsonb) returns boolean
language plpgsql stable set search_path = '' as $$
declare
  limits constant jsonb := '{"the-consultant-2011":0,"a-funny-thing-happened-on-the-way-to-thors-hammer-2011":0,"item-47-2012":0,"agent-carter-one-shot-2013":0,"all-hail-the-king-2014":0,"punisher-one-last-kill-2026":0,"i-am-groot-s1":5,"i-am-groot-s2":5,"spider-noir-s1":8,"iron-man-2008":0,"the-incredible-hulk-2008":0,"iron-man-2-2010":0,"thor-2011":0,"captain-america-the-first-avenger-2011":0,"the-avengers-2012":0,"iron-man-3-2013":0,"thor-the-dark-world-2013":0,"captain-america-the-winter-soldier-2014":0,"guardians-of-the-galaxy-2014":0,"avengers-age-of-ultron-2015":0,"ant-man-2015":0,"captain-america-civil-war-2016":0,"doctor-strange-2016":0,"guardians-of-the-galaxy-vol-2-2017":0,"spider-man-homecoming-2017":0,"thor-ragnarok-2017":0,"black-panther-2018":0,"avengers-infinity-war-2018":0,"ant-man-and-the-wasp-2018":0,"captain-marvel-2019":0,"avengers-endgame-2019":0,"spider-man-far-from-home-2019":0,"avengers-doomsday-2026":0,"avengers-secret-wars-2027":0,"black-widow-2021":0,"shang-chi-2021":0,"eternals-2021":0,"spider-man-no-way-home-2021":0,"doctor-strange-multiverse-of-madness-2022":0,"thor-love-and-thunder-2022":0,"werewolf-by-night-2022":0,"black-panther-wakanda-forever-2022":0,"guardians-holiday-special-2022":0,"ant-man-and-the-wasp-quantumania-2023":0,"guardians-of-the-galaxy-vol-3-2023":0,"the-marvels-2023":0,"deadpool-and-wolverine-2024":0,"captain-america-brave-new-world-2025":0,"thunderbolts-2025":0,"fantastic-four-first-steps-2025":0,"spider-man-brand-new-day-2026":0,"wandavision-s1":9,"falcon-winter-soldier-s1":6,"loki-s1":6,"loki-s2":6,"what-if-s1":9,"what-if-s2":9,"what-if-s3":9,"hawkeye-s1":6,"moon-knight-s1":6,"ms-marvel-s1":6,"she-hulk-s1":9,"secret-invasion-s1":6,"echo-s1":5,"agatha-all-along-s1":9,"daredevil-born-again-s1":9,"daredevil-born-again-s2":8,"ironheart-s1":6,"wonder-man-s1":8,"visionquest-s1":8,"x-men-97-s1":10,"x-men-97-s2":9,"friendly-neighborhood-spider-man-s1":10,"eyes-of-wakanda-s1":4,"marvel-zombies-s1":4,"x-men-2000":0,"x2-2003":0,"x-men-the-last-stand-2006":0,"x-men-origins-wolverine-2009":0,"x-men-first-class-2011":0,"the-wolverine-2013":0,"x-men-days-of-future-past-2014":0,"deadpool-2016":0,"x-men-apocalypse-2016":0,"logan-2017":0,"deadpool-2-2018":0,"dark-phoenix-2019":0,"the-new-mutants-2020":0,"spider-man-2002":0,"spider-man-2-2004":0,"spider-man-3-2007":0,"the-amazing-spider-man-2012":0,"the-amazing-spider-man-2-2014":0,"venom-2018":0,"venom-let-there-be-carnage-2021":0,"morbius-2022":0,"madame-web-2024":0,"venom-the-last-dance-2024":0,"kraven-the-hunter-2024":0,"spider-man-into-the-spider-verse-2018":0,"spider-man-across-the-spider-verse-2023":0,"fantastic-four-2005":0,"fantastic-four-rise-of-the-silver-surfer-2007":0,"fantastic-four-2015":0,"blade-1998":0,"blade-ii-2002":0,"blade-trinity-2004":0,"daredevil-2003":0,"elektra-2005":0,"hulk-2003":0,"the-punisher-2004":0,"punisher-war-zone-2008":0,"ghost-rider-2007":0,"ghost-rider-spirit-of-vengeance-2012":0,"agents-of-shield-s1":22,"agents-of-shield-s2":22,"agents-of-shield-s3":22,"agents-of-shield-s4":22,"agents-of-shield-s5":22,"agents-of-shield-s6":13,"agents-of-shield-s7":13,"agent-carter-s1":8,"agent-carter-s2":10,"daredevil-netflix-s1":13,"daredevil-netflix-s2":13,"daredevil-netflix-s3":13,"jessica-jones-s1":13,"jessica-jones-s2":13,"jessica-jones-s3":13,"luke-cage-s1":13,"luke-cage-s2":13,"iron-fist-s1":13,"iron-fist-s2":10,"the-defenders-s1":8,"punisher-netflix-s1":13,"punisher-netflix-s2":13}'::jsonb;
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
do $$
begin
  if exists(select from nexus_private.accounts where not nexus_private.valid_progress(payload#>'{progress,entries}')) then
    raise exception 'Existing account outside new limits';
  end if;
end $$;
commit;
select 'CATALOG_LIMITS_OK' as result;