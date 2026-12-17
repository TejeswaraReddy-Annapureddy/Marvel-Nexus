-- Read-only metadata and counts. Run in the intended project before approving cutover.
begin read only;
select table_schema,table_name,column_name,data_type,udt_name,is_nullable
from information_schema.columns
where (table_schema='public' and table_name in ('profiles','watch_progress','saved_plans'))
   or (table_schema='auth' and table_name='sessions' and column_name in ('id','user_id','not_after','created_at'))
order by table_schema,table_name,ordinal_position;

select relname, relrowsecurity, relforcerowsecurity
from pg_class where oid in ('public.profiles'::regclass,'public.saved_plans'::regclass,'public.watch_progress'::regclass);
select tablename,policyname,permissive,roles,cmd,qual,with_check from pg_policies
where schemaname='public' and tablename in ('profiles','watch_progress','saved_plans');
select table_name,grantee,privilege_type from information_schema.role_table_grants
where table_schema='public' and table_name in ('profiles','watch_progress','saved_plans')
  and grantee in ('anon','authenticated','PUBLIC');
select conrelid::regclass as referencing_table,confrelid::regclass as parent,conname,confdeltype
from pg_constraint where contype='f' and confrelid in
  ('auth.users'::regclass,'public.profiles'::regclass,'public.saved_plans'::regclass,'public.watch_progress'::regclass);
select tgrelid::regclass, tgname, tgfoid::regprocedure from pg_trigger
where not tgisinternal and tgrelid in
  ('auth.users'::regclass,'public.profiles'::regclass,'public.saved_plans'::regclass,'public.watch_progress'::regclass);
select n.nspname,p.proname,p.prosecdef,has_function_privilege('authenticated',p.oid,'execute') as authenticated_execute,
  has_function_privilege('anon',p.oid,'execute') as anon_execute
from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prosecdef;
select count(*) as existing_plans from public.saved_plans;
select count(*) as progress_rows,count(distinct (user_id,content_id)) as distinct_keys,
  count(*) filter(where content_id is null or updated_at is null or status is null or user_id is null) as incomplete,
  count(*) filter(where not exists(select from auth.users u where u.id=w.user_id)) as orphans
from public.watch_progress w;
rollback;
