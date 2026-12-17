// Emits SQL only. No credentials, database client or network connection.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

function body(path) {
  const sql = readFileSync(new URL('../supabase/' + path, import.meta.url), 'utf8');
  const match = sql.match(/^(?:--[^\n]*\n)*begin;\s*([\s\S]+)\s*commit;\s*$/i);
  if (!match || /^\s*(begin|commit|rollback);/im.test(match[1])) {
    throw Error('Review transaction boundaries before using staging SQL');
  }
  return match[1];
}

export function stagingSQL() {
  const fixture = body('review/staging_legacy_fixture.sql');
  const migration = body('migrations/202612150001_nexus_sync.sql');
  return `-- Marvel-Nexus-staging ONLY. Run the entire selection in an EMPTY project.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';
${fixture}
savepoint rehearsal;
${migration}
rollback to savepoint rehearsal;
do $$
begin
  if to_regnamespace('nexus_private') is not null
    or not has_table_privilege('authenticated','public.watch_progress','SELECT')
    or to_regprocedure('public.nexus_sync(uuid,uuid,jsonb)') is not null then
    raise exception 'Staging rollback check failed';
  end if;
end $$;
${migration}
do $$
declare
  fn text;
  browser_role text;
begin
  foreach fn in array array['public.nexus_sync(uuid,uuid,jsonb)',
      'public.nexus_export(uuid)','public.nexus_delete(uuid,text)'] loop
    if has_function_privilege('anon',fn,'EXECUTE')
       or not has_function_privilege('authenticated',fn,'EXECUTE')
       or not (select prosecdef from pg_proc where oid=fn::regprocedure) then
      raise exception 'Unexpected RPC permissions';
    end if;
  end loop;
  foreach browser_role in array array['anon','authenticated'] loop
    if has_schema_privilege(browser_role,'nexus_private','USAGE')
      or has_table_privilege(browser_role,'nexus_private.accounts','SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
      or has_table_privilege(browser_role,'public.watch_progress','SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
      or has_table_privilege(browser_role,'public.saved_plans','SELECT,INSERT,UPDATE,DELETE,TRUNCATE') then
      raise exception 'Unexpected direct access';
    end if;
  end loop;
  if exists (select from pg_class where oid in ('public.profiles'::regclass,
    'public.watch_progress'::regclass,'public.saved_plans'::regclass,
    'nexus_private.accounts'::regclass) and not relrowsecurity) then
    raise exception 'RLS disabled';
  end if;
end $$;
commit;
select 'STAGING_SCHEMA_OK' as result, count(*) as accounts from nexus_private.accounts;`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(stagingSQL());
}
