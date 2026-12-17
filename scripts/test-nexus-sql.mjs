/** Disposable PostgreSQL fixture only. No network client or database URL. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { stagingSQL } from './staging-sql.mjs';
const { PGlite } = createRequire(resolve(process.argv[2] ?? '.', 'package.json'))('@electric-sql/pglite');
const db = new PGlite();
const migration = readFileSync(new URL('../supabase/migrations/202612150001_nexus_sync.sql',import.meta.url),'utf8');
const a = '11111111-1111-4111-8111-111111111111';
const b = '22222222-2222-4222-8222-222222222222';
const query = async (sql,args=[]) => (await db.query(sql,args)).rows[0]?.value;
try {
  const authFixture = `
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key);
    create table auth.sessions(id uuid primary key,user_id uuid references auth.users on delete cascade,created_at timestamptz,not_after timestamptz);
    create function auth.uid() returns uuid language sql as $$select current_setting('test.owner')::uuid$$;
    create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('session_id',auth.uid())$$;
    grant usage on schema auth to authenticated;
  `;
  const rehearsal = new PGlite();
  try {
    await rehearsal.exec(authFixture);
    const result = await rehearsal.exec(stagingSQL());
    assert.deepEqual(result.at(-1).rows,[{result:'STAGING_SCHEMA_OK',accounts:0}]);
    await assert.rejects(rehearsal.exec(stagingSQL()),/requires empty staging/);
    await rehearsal.exec('rollback');
  } finally { await rehearsal.close(); }
  await db.exec(authFixture);
  const fixture = readFileSync(new URL('../supabase/review/staging_legacy_fixture.sql',import.meta.url),'utf8');
  await db.exec(fixture);
  await assert.rejects(db.exec(fixture),/requires empty staging/);
  await db.exec('rollback');
  await db.exec(`
    insert into auth.users values ('${a}'),('${b}');
    insert into auth.sessions select id,id,now(),null from auth.users;
    insert into public.profiles(user_id,display_name,preferences)
      select id,'test','{"region":"IN"}'::jsonb from auth.users;
    insert into public.watch_progress values ('${a}','loki-s1',now(),'watching','{2}');
    insert into public.saved_plans(user_id,plan_data) values ('${a}','{}');
    set test.owner = '${a}';
  `);
  await db.exec(readFileSync(new URL('../supabase/review/phase1_preflight.sql',import.meta.url),'utf8'));
  const preflight = readFileSync(new URL('../supabase/review/phase2_read_only.sql',import.meta.url),'utf8');
  await db.exec('begin read only');
  await db.query(readFileSync(new URL('../supabase/review/phase2_function_check.sql',import.meta.url),'utf8'));
  const report = (await db.query(preflight)).rows;
  await db.exec('rollback');
  const counts = report.find(r=>r.section==='data_checks').report;
  assert.equal(counts.plans,1);
  assert.equal(counts.progress,1);
  assert.equal(counts.unknown_titles,0);
  assert.equal(counts.bad_episodes,0);
  assert.ok(!JSON.stringify(report).includes(a));
  await assert.rejects(db.exec(stagingSQL()),/requires empty staging/);
  await db.exec('rollback');
  assert.equal(await query('select count(*)::int as value from public.watch_progress'),1);
  await assert.rejects(db.exec(migration),/Map existing saved plans/);
  await db.exec(`rollback; truncate public.saved_plans; set role authenticated;`);
  assert.equal(await query('select user_id as value from public.profiles'),a);
  await assert.rejects(query('insert into public.watch_progress(user_id,content_id,status) values ($1,$2,$3)',[b,'loki-s1','watched']),/row-level security/);
  await db.exec(`reset role;
    create policy existing_profiles on public.profiles for select to authenticated using(true);
    create policy existing_progress on public.watch_progress for all to authenticated using(true);
    update public.watch_progress set episodes_watched='{7}';`);
  await assert.rejects(db.exec(migration),/Invalid legacy progress/);
  await db.exec('rollback');
  assert.equal(await query("select to_regnamespace('nexus_private') as value"),null);
  assert.deepEqual(await query('select episodes_watched as value from public.watch_progress'),[7]);
  await db.exec(`update public.watch_progress set episodes_watched='{2}';
    insert into public.watch_progress(user_id,content_id,status)
      select '${a}',title,'watched' from unnest(array['iron-man-2008','the-incredible-hulk-2008',
        'iron-man-2-2010','thor-2011','captain-america-the-first-avenger-2011','the-avengers-2012',
        'iron-man-3-2013']) as title;`);
  const original = (await db.query('select content_id,status,episodes_watched,updated_at from public.watch_progress order by content_id')).rows;
  assert.equal(original.length,8);
  // Rehearse all DDL, grants and imports with a rollback before permitting any clients.
  assert.match(migration,/commit;\s*$/);
  await db.exec(migration.replace(/commit;\s*$/,'rollback;'));
  assert.deepEqual((await db.query('select content_id,status,episodes_watched,updated_at from public.watch_progress order by content_id')).rows,original);
  assert.equal(await query("select to_regnamespace('nexus_private') as value"),null);
  assert.equal(await query("select has_table_privilege('authenticated','public.watch_progress','SELECT') as value"),true);
  await db.exec(migration);
  const limits = readFileSync(new URL('../supabase/migrations/202612160001_catalog_limits.sql',import.meta.url),'utf8');
  const extended = () => query('select nexus_private.valid_progress($1) as value',
    [{'spider-noir-s1':{status:'watching',updatedAt:'2026-12-16T00:00:00Z',episodesWatched:[8]}}]);
  assert.equal(await extended(),false);
  await db.exec(limits.replace('commit;', 'rollback;'));
  assert.equal(await extended(),false);
  await db.exec(limits);
  const parity = readFileSync(new URL('../supabase/review/production_import_check.sql',import.meta.url),'utf8');
  await db.exec("begin read only; set local timezone = 'UTC'");
  assert.deepEqual((await db.query(parity)).rows,[{utc_session:true,legacy_rows:8,legacy_plans:0,imported_owners:1,mismatched_owners:0}]);
  await db.exec(`rollback; begin; set local timezone = 'UTC';
    update nexus_private.accounts set payload=jsonb_set(payload,'{epoch}','"changed"');`);
  assert.equal((await db.query(parity)).rows[0].mismatched_owners,1);
  await db.exec('rollback');
  const permissions = readFileSync(new URL('../supabase/review/staging_permissions.sql',import.meta.url),'utf8');
  const checks = (await db.query(permissions)).rows[0];
  for (const [name,ok] of Object.entries(checks)) assert.equal(ok,true,name);
  assert.equal(await extended(),true);
  const sync = (owner,rev=null,data=null) => query('select public.nexus_sync($1,$2,$3) as value',[owner,rev,data]);
  const remove = (owner,confirmation='DELETE') => query('select public.nexus_delete($1,$2) as value',[owner,confirmation]);
  await db.exec('set role anon');
  await assert.rejects(sync(a),/permission denied/);
  await assert.rejects(remove(a),/permission denied/);
  await assert.rejects(query('select public.nexus_export($1)',[a]),/permission denied/);
  await db.exec('set role authenticated');
  assert.equal(await query('select count(*)::int as value from public.profiles'),1);
  assert.equal(await query('select user_id as value from public.profiles'),a);
  assert.equal(await query('with changed as (update public.profiles set display_name=$1 where user_id=$2 returning *) select count(*)::int as value from changed',['blocked',b]),0);
  const exported = await query('select public.nexus_export($1) as value',[a]);
  assert.equal(exported.profile.user_id,a);
  assert.deepEqual(exported.profile.preferences,{region:'IN'});
  assert.equal(exported.legacyProgress.length,8);
  await assert.rejects(query('select * from public.watch_progress'),/permission denied/);
  await assert.rejects(query('select * from nexus_private.accounts'),/permission denied/);
  await assert.rejects(sync(b),/Account mismatch/);
  await assert.rejects(sync(null),/Account mismatch/);
  await assert.rejects(query('select public.nexus_export($1)',[b]),/Account mismatch/);
  await db.exec("reset role; update auth.sessions set not_after=now(); set role authenticated");
  await assert.rejects(sync(a),/Account unavailable/);
  await db.exec("reset role; update auth.sessions set not_after=null; set role authenticated");
  const before = await sync(a);
  assert.equal(Object.keys(before.data.progress.entries).length,8);
  for (const row of original) {
    const entry = before.data.progress.entries[row.content_id];
    assert.equal(entry.status,row.status);
    assert.deepEqual(entry.episodesWatched,row.episodes_watched);
    assert.equal(Date.parse(entry.updatedAt),new Date(row.updated_at).getTime());
  }
  assert.deepEqual(before.data.progress.entries['loki-s1'].episodesWatched,[2]);
  assert.equal((await sync(a,before.revision)).unchanged,true);
  const corrupt = structuredClone(before.data);
  corrupt.progress.entries['loki-s1'].episodesWatched = [-1];
  await assert.rejects(sync(a,before.revision,corrupt),/Invalid progress/);
  for (const invalid of [[7],[1,1],['1'],[1.25],null]) {
    corrupt.progress.entries['loki-s1'].episodesWatched = invalid;
    await assert.rejects(sync(a,before.revision,corrupt),/Invalid progress/);
  }
  corrupt.progress.entries['loki-s1'] = { status:'watched',updatedAt:'2026-02-31T00:00:00Z' };
  await assert.rejects(sync(a,before.revision,corrupt),/Invalid progress/);
  assert.deepEqual(await sync(a),before);
  const edited = structuredClone(before.data);
  edited.progress.entries['loki-s1'].episodesWatched = [1,2];
  edited.plan = {
    title:'fixture',savedAt:new Date().toISOString(),
    plan:{
      budgetMinutes:90,scheduledMinutes:30,remainingMinutes:60,
      items:[{id:'iron-man-2008',title:'Iron Man',minutes:30,priority:'essential',kind:'direct',reason:'fixture'}],
      days:[{day:1,entries:[{itemId:'iron-man-2008',title:'Iron Man',minutes:30}],minutes:30}],
      skipped:[],incompleteSeries:[],warnings:[],approximateIds:[],
      coverage:{percent:10,essentialCovered:1,essentialTotal:10},algorithm:'fixture',
      schedule:{mode:'strict',days:1,minutes:90,roadmapId:'secret-wars'},
    },
  };
  edited.planStamp = 'saved';
  const saved = await sync(a,before.revision,edited);
  assert.deepEqual(saved.data,edited);

  const goodPlan = edited.plan;
  const badPlans = [
    ['missing savedAt',({...goodPlan,savedAt:undefined})],
    ['missing nested coverage',({...goodPlan,plan:(()=>{const p=structuredClone(goodPlan.plan);delete p.coverage;return p;})()})],
    ['items has the wrong type',({...goodPlan,plan:{...goodPlan.plan,items:{}}})],
    ['item is not an object',({...goodPlan,plan:{...goodPlan.plan,items:[null]}})],
    ['item is missing required fields',({...goodPlan,plan:{...goodPlan.plan,items:[{title:'Iron Man'}]}})],
    ['item minutes has the wrong type',({...goodPlan,plan:{...goodPlan.plan,items:[{...goodPlan.plan.items[0],minutes:'30'}]}})],
    ['days has the wrong type',({...goodPlan,plan:{...goodPlan.plan,days:{}}})],
    ['day is missing entries',({...goodPlan,plan:{...goodPlan.plan,days:[{day:1,minutes:30}]}})],
    ['entries has the wrong type',({...goodPlan,plan:{...goodPlan.plan,days:[{day:1,entries:'bad',minutes:30}]}})],
    ['entry minutes has the wrong type',({...goodPlan,plan:{...goodPlan.plan,days:[{day:1,entries:[{itemId:'iron-man-2008',title:'Iron Man',minutes:'30'}],minutes:30}]}})],
    ['episode has the wrong type',({...goodPlan,plan:{...goodPlan.plan,days:[{day:1,entries:[{itemId:'loki-s1',title:'Loki',minutes:30,episode:'1'}],minutes:30}]}})],
    ['episode is outside the catalog season',({...goodPlan,plan:{...goodPlan.plan,days:[{day:1,entries:[{itemId:'loki-s1',title:'Loki',minutes:30,episode:99}],minutes:30}]}})],
    ['unknown item id',({...goodPlan,plan:{...goodPlan.plan,items:[{...goodPlan.plan.items[0],id:'unknown-title'}]}})],
    ['unknown approximate id',({...goodPlan,plan:{...goodPlan.plan,approximateIds:['unknown-title']}})],
    ['unknown roadmap id',({...goodPlan,plan:{...goodPlan.plan,schedule:{...goodPlan.plan.schedule,roadmapId:'unknown-roadmap'}}})],
  ];
  for(const [label,plan] of badPlans){
    await assert.rejects(sync(a,saved.revision,{...saved.data,plan,planStamp:'invalid'}),/Invalid plan/,label);
    assert.deepEqual(await sync(a),saved,`${label} must not replace the saved plan`);
  }
  const evidence = readFileSync(new URL('../supabase/review/staging_results.sql',import.meta.url),'utf8');
  await db.exec('reset role; begin read only');
  const summary = (await db.query(evidence)).rows[0];
  assert.equal(summary.accounts_with_plan,1);
  assert.equal(summary.invalid_histories,0);
  await db.exec('rollback; set role authenticated');
  assert.deepEqual(await sync(a,before.revision,before.data),saved);
  const next = { ...before.data, epoch:'reset', progress:{schemaVersion:1,entries:{}} };
  const after = await sync(a,saved.revision,next);
  assert.notEqual(before.revision,after.revision);
  assert.deepEqual(after.data,next);
  assert.deepEqual(await sync(a,before.revision,{ ...before.data, epoch:'stale' }),after);
  assert.deepEqual(await sync(a,after.revision,next),after);
  await assert.rejects(sync(a,after.revision,{
    progress:{schemaVersion:2,entries:{}},plan:null,planStamp:'',epoch:'',
  }),/bounded_snapshot/);
  assert.deepEqual((await query('select public.nexus_export($1) as value',[a])).cloud,next);
  await assert.rejects(remove(b),/Confirmation/);
  await assert.rejects(remove(a,'delete'),/Confirmation/);
  await assert.rejects(remove(a,null),/Confirmation/);
  await db.exec(`reset role; update auth.sessions set user_id='${b}' where id='${a}'; set role authenticated`);
  await assert.rejects(remove(a),/Confirmation/);
  await db.exec('reset role; update auth.sessions set user_id=id; set role authenticated');
  await db.exec(`reset role; update auth.sessions set created_at=now()-interval '1 hour'; set role authenticated`);
  await assert.rejects(remove(a),/Confirmation/);
  await db.exec('reset role; update auth.sessions set created_at=now(); set role authenticated');
  assert.equal(await remove(a),true);
  await assert.rejects(query('select public.nexus_export($1) as value',[a]),/Account unavailable/);
  await assert.rejects(remove(a),/Confirmation/);
  await assert.rejects(sync(a),/Account unavailable/);
  await db.exec('reset role');
  for (const table of ['nexus_private.accounts','public.watch_progress']) {
    assert.equal(await query('select count(*)::int as value from '+table),0);
  }
  assert.equal(await query('select id as value from auth.users'),b);
  assert.equal(await query('select user_id as value from public.profiles'),b);
  console.log('PASS: migration gate, legacy import, grants, owner checks, CAS, replay, validation, export, recent-session deletion and isolation');
} finally { await db.close(); }
