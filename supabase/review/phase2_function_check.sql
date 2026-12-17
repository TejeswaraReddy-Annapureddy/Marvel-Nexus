-- Optional single read-only metadata check before production approval.
-- No function bodies, user data, settings or credentials.
select p.proname as function_name, p.prorettype::regtype::text as result_type,
       p.pronargs as argument_count, p.prosecdef as security_definer,
       has_function_privilege('anon',p.oid,'execute') as anon_execute,
       has_function_privilege('authenticated',p.oid,'execute') as authenticated_execute,
       e.evtevent as event, e.evtenabled as enabled
from pg_proc p
left join pg_event_trigger e on e.evtfoid=p.oid
where p.pronamespace='public'::regnamespace and p.proname='rls_auto_enable';
