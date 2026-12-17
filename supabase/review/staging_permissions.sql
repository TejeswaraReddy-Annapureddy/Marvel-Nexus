-- Read only. Run after both migrations. No identities, session data or payloads returned.
with browser(role_name) as (values ('anon'), ('authenticated')),
protected(rel) as (values ('public.watch_progress'::regclass),
  ('public.saved_plans'::regclass), ('nexus_private.accounts'::regclass)),
rpc(f) as (values ('public.nexus_sync(uuid,uuid,jsonb)'::regprocedure),
  ('public.nexus_delete(uuid,text)'::regprocedure), ('public.nexus_export(uuid)'::regprocedure))
select
  (select bool_and(relrowsecurity) from pg_class where oid in (select rel from protected)
    or oid='public.profiles'::regclass) as rls_enabled,
  (select count(*)=3 from pg_policy where not polpermissive and
    ((polname='nexus_freeze' and polrelid in ('public.watch_progress'::regclass,'public.saved_plans'::regclass))
    or (polname='nexus_profile_owner' and polrelid='public.profiles'::regclass))) as restrictive_policies,
  (select bool_and(not has_table_privilege(role_name,rel,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER,REFERENCES')
    and not has_any_column_privilege(role_name,rel,'SELECT,INSERT,UPDATE,REFERENCES'))
    from protected cross join browser) as direct_access_blocked,
  (select bool_and(not has_schema_privilege(role_name,'nexus_private','USAGE')
    and not has_function_privilege(role_name,'nexus_private.valid_progress(jsonb)','EXECUTE')
    and not has_function_privilege(role_name,'nexus_private.current_session(uuid)','EXECUTE'))
    from browser) as private_blocked,
  (select bool_and(has_function_privilege('authenticated',f,'EXECUTE')
    and not has_function_privilege('anon',f,'EXECUTE')) from rpc) as rpc_grants_ok,
  (select count(*)=3 from pg_proc where pronamespace='public'::regnamespace
    and proname in ('nexus_sync','nexus_delete','nexus_export')) as no_overloads,
  nexus_private.valid_progress('{"i-am-groot-s1":{"status":"watching","episodesWatched":[1],"updatedAt":"2026-12-16T00:00:00.000Z"}}'::jsonb) as expanded_catalog;
