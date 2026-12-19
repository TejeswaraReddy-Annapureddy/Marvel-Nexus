import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { CATALOG, CATALOG_BY_ID } from '../data';
import { generatePlan } from '../algorithms/planner';
import { guardAccountRequest, resolveAccountSyncMode } from '../config/accountSyncMode';
import { classifyRpcError } from '../hooks/useAccountSync';
import { accountKey, exchange, PLAN_KEY, prefix, readCache, reconcile, same, snapshot,
  validatePlan, writeCache, type Cache, type Data, type Saved } from '../utils/accountSync';
import { mergeProgress, withTombstones } from '../utils/cloudProgress';
import { emptyProgress, episodeNumbers, setStatus, STORAGE_KEY, toggleEpisode } from '../utils/progress';

const loki = CATALOG_BY_ID.get('loki-s1')!;
const movie = CATALOG.find(x=>x.contentType === 'movie')!.id;
const date = new Date('2026-12-01T00:00:00Z');
const empty:Data = { progress:emptyProgress(), plan:null, epoch:'', planStamp:'' };
const partial = { ...empty, progress:toggleEpisode(empty.progress,loki,2,date) };
const watched = { ...empty, progress:setStatus(empty.progress,movie,'watched',date) };
const saved:Saved = {
  title:'Test schedule', savedAt:date.toISOString(),
  plan:generatePlan(CATALOG,{targetId:'secret-wars',totalDays:60,minutesPerDay:90,watchedIds:[],
    allowRewatch:false,preference:'completionist',include:{series:true,animated:true,legacy:true},
    allowSplitAcrossDays:true,order:'release'}),
};
const planned = { ...empty, plan:saved, planStamp:'first' };
const cache = (local:Data,base=empty):Cache => ({revision:'1',local,base});
const reply = (data:Data) => ({owner:'A',revision:'2',data});

describe('account cache and consent',()=>{
  it('defaults to local account storage unless cloud mode is explicitly selected',()=>{
    expect(resolveAccountSyncMode(undefined)).toBe('local');
    expect(resolveAccountSyncMode('preview')).toBe('local');
    expect(resolveAccountSyncMode('cloud')).toBe('cloud');
  });
  it('does not call the cloud request boundary in local mode',async()=>{
    const rpc = vi.fn(async()=>({owner:'A',revision:'2',data:empty}));
    const request = guardAccountRequest('local',rpc);
    await expect(request('A',null,null)).rejects.toThrow('local-only mode');
    expect(rpc).not.toHaveBeenCalled();
  });
  it('preserves the cloud request path for explicit post-migration enablement',async()=>{
    const rpc = vi.fn(async()=>({owner:'A',revision:'2',data:empty}));
    const request = guardAccountRequest('cloud',rpc);
    await expect(request('A',null,null)).resolves.toEqual({owner:'A',revision:'2',data:empty});
    expect(rpc).toHaveBeenCalledOnce();
  });
  it('persists authenticated progress and plans in the owning browser cache only',()=>{
    const values = new Map<string,string>([
      [STORAGE_KEY,JSON.stringify(watched.progress)],
      [PLAN_KEY,JSON.stringify(saved)],
      [prefix('A')+STORAGE_KEY,JSON.stringify(partial.progress)],
    ]);
    const storage = {
      getItem:(key:string)=>values.get(key) ?? null,
      setItem:(key:string,value:string)=>{values.set(key,value);},
    };
    const before = readCache(storage,'A');
    const local = {
      ...before.local,
      progress:toggleEpisode(before.local.progress,loki,3,date),
      plan:saved,
      planStamp:'local-only-plan',
    };
    writeCache(storage,'A',{...before,local});

    expect(readCache(storage,'A').local).toEqual(local);
    expect(readCache(storage,'B').local).toEqual(empty);
    expect(values.get(STORAGE_KEY)).toBe(JSON.stringify(watched.progress));
    expect(values.get(PLAN_KEY)).toBe(JSON.stringify(saved));
    expect(values.get(prefix('A')+STORAGE_KEY)).toBe(JSON.stringify(partial.progress));
    expect(JSON.parse(values.get(accountKey('A'))!).owner).toBe('A');
  });
  it('keeps the preflight and database episode limits aligned with every permanent catalog ID',()=>{
    const expected = Object.fromEntries(CATALOG.map(item=>[item.id,episodeNumbers(item).length]));
    const sql = (path:string) => readFileSync(new URL('../../supabase/'+path,import.meta.url),'utf8');
    const preflight = sql('review/phase2_read_only.sql');
    const original = sql('migrations/202612150001_nexus_sync.sql');
    const migration = sql('migrations/202612160001_catalog_limits.sql');
    const previous = JSON.parse(original.match(/limits constant jsonb := '([^']+)'/)![1]!);
    expect(Object.keys(previous)).toHaveLength(127);
    for (const [id,n] of Object.entries(previous)) expect(expected[id]).toBeGreaterThanOrEqual(Number(n));
    expect(JSON.parse(preflight.match(/jsonb_each_text\(\s*'([^']+)'/)![1]!)).toEqual(expected);
    expect(JSON.parse(migration.match(/limits constant jsonb := '([^']+)'/)![1]!)).toEqual(expected);
  });
  it('does not adopt the guest plan, guest history or another account on first load',()=>{
    const entries = new Map([[PLAN_KEY,JSON.stringify(saved)],[STORAGE_KEY,JSON.stringify(watched.progress)],
      [prefix('A')+STORAGE_KEY,JSON.stringify(partial.progress)]]);
    const store = {getItem:(k:string)=>entries.get(k) ?? null};
    expect(readCache(store,'B').local).toEqual(empty);
    expect(readCache(store,'A').local).toEqual(partial);
    expect(mergeProgress(watched.progress,partial.progress).entries).toEqual({
      ...watched.progress.entries,...partial.progress.entries,
    });
    expect(entries.size).toBe(3);
  });
  it('will not replay a foreign or unreadable cache',()=>{
    expect(()=>readCache({getItem:()=>JSON.stringify({owner:'B',...cache(planned)})},'A')).toThrow();
    expect(()=>readCache({getItem:()=>'{bad'},'A')).toThrow();
  });
  it('rejects responses after account switching',async()=>{
    await expect(exchange('B',cache(empty),async()=>reply(partial))).rejects.toThrow();
  });
  it('pulls before sending unversioned changes',async()=>{
    const send = vi.fn(async()=>reply(watched));
    const result = await exchange('A',{...cache(partial),revision:null},send);
    expect(send).toHaveBeenCalledWith('A',null,null);
    expect(result.cache.local.progress.entries[loki.id]?.episodesWatched).toEqual([2]);
    expect(result.cache.local.progress.entries[movie]?.status).toBe('watched');
  });
});

describe('concurrent changes and recovery',()=>{
  it('retains the offline edit across reload and retries against its original revision',async()=>{
    const pending = cache({...partial,plan:saved,planStamp:'first'});
    const raw = JSON.stringify({owner:'A',...pending});
    await expect(exchange('A',pending,async()=>{throw Error('offline');})).rejects.toThrow('offline');
    const restored = readCache({getItem:k=>k===accountKey('A') ? raw : null},'A');
    const send = vi.fn(async()=>reply(restored.local));
    const result = await exchange('A',restored,send);
    expect(send).toHaveBeenCalledWith('A','1',pending.local);
    expect(result.cache.base).toEqual(pending.local);
    await exchange('A',result.cache,send);
    expect(send).toHaveBeenLastCalledWith('A','2',null);
  });
  it('trusts an unchanged response only for the same clean revision and owner',async()=>{
    const read = async()=>({owner:'A',revision:'1',unchanged:true});
    expect((await exchange('A',cache(planned,planned),read)).cache.local).toEqual(planned);
    await expect(exchange('B',cache(empty),read)).rejects.toThrow();
    await expect(exchange('A',cache(watched),read)).rejects.toThrow();
    await expect(exchange('A',{...cache(empty),revision:'2'},read)).rejects.toThrow();
  });
  it('accepts a committed response lost in transit without a duplicate',async()=>{
    const result = await exchange('A',cache(partial),async()=>reply(partial));
    expect(result.conflicts).toEqual([]);
    expect(result.cache.local).toEqual(result.cache.base);
  });
  it('flags simultaneous episodes even with identical timestamps',()=>{
    const other = { ...empty,progress:toggleEpisode(empty.progress,loki,1,date) };
    const pending = cache(partial);
    expect(reconcile(pending,other).conflicts).toEqual([loki.id]);
    expect(reconcile(pending,other,'cloud').data).toEqual(other);
    expect(reconcile(pending,other,'local').data).toEqual(partial);
  });
  it('keeps unwatched tombstones when a stale browser reconnects',()=>{
    const removed = { ...empty,progress:withTombstones(partial.progress,empty.progress) };
    expect(reconcile(cache(partial,partial),removed).data).toEqual(removed);
    expect(reconcile(cache(partial),removed).conflicts).toContain(loki.id);
  });
  it('protects a full reset against unrelated offline additions while retaining plan changes',()=>{
    const reset = {...empty,epoch:'reset'};
    const local = {...planned,progress:watched.progress};
    expect(reconcile(cache(local),reset).conflicts).toEqual(['reset or import']);
    expect(reconcile(cache(local),reset,'cloud').data).toEqual({...planned,epoch:'reset'});
    expect(reconcile(cache(reset),watched).conflicts).toHaveLength(1);
  });
  it('handles plan creation, replacement and deletion without resurrection',()=>{
    const deleted = {...empty,planStamp:'deleted'};
    const replaced = {...planned,planStamp:'new',plan:{...saved,title:'New'}};
    expect(reconcile(cache(empty),planned).data).toEqual(planned);
    expect(reconcile(cache(planned,planned),deleted).data).toEqual(deleted);
    expect(reconcile(cache(replaced,planned),deleted).conflicts).toEqual(['saved plan']);
    expect(reconcile(cache(deleted,planned),replaced,'cloud').data).toEqual(replaced);
  });
  it('compares JSONB structurally and normalizes legacy timestamps',()=>{
    expect(same({a:1,b:2},{b:2,a:1})).toBe(true);
    const old = structuredClone(watched);
    old.progress.entries[movie]!.updatedAt = '2026-12-01T00:00:00+00:00';
    expect(snapshot('A',reply(old)).data).toEqual(watched);
  });
});

describe('untrusted cloud data',()=>{
  it('accepts a generated plan but rejects invalid nested day entries',()=>{
    expect(saved.plan.days.length).toBeGreaterThan(0);
    expect(validatePlan(saved)).toEqual(saved);
    const invalid = structuredClone(saved);
    invalid.plan.days[0]!.entries[0]!.itemId = '__proto__';
    expect(()=>validatePlan(invalid)).toThrow();
    expect(()=>validatePlan({...saved,plan:{...saved.plan,coverage:null}})).toThrow();
  });
  it.each([[7],[0],[1,1],[1.2]])('rejects invalid episode lists starting with %s',(...numbers)=>{
    const invalid = structuredClone(partial);
    invalid.progress.entries[loki.id]!.episodesWatched = numbers;
    expect(()=>snapshot('A',reply(invalid))).toThrow();
  });
  it('does not accept missing fields, unknown titles or invalid statuses',()=>{
    expect(()=>snapshot('A',{owner:'A',data:empty})).toThrow();
    const invalid = structuredClone(watched);
    invalid.progress.entries.unknown = invalid.progress.entries[movie]!;
    expect(()=>snapshot('A',reply(invalid))).toThrow();
    expect(()=>snapshot('A',JSON.parse(JSON.stringify(reply(watched)).replace('"watched"','"bad"')))).toThrow();
  });
});

it('restores both classic and new schedules and rejects inconsistent budgets',()=>{
  expect(validatePlan(saved)).toEqual(saved);
  const schedule = {mode:'strict',days:60,minutes:90,roadmapId:'secret-wars'};
  const next = {...saved,plan:{...saved.plan,schedule}};
  expect(validatePlan(next)).toEqual(next);
  const inflated = structuredClone(next);
  inflated.plan.days[0]!.minutes = 0;
  expect(()=>validatePlan(inflated)).toThrow();
  schedule.days = 1;
  expect(()=>validatePlan(next)).toThrow();
});

it('classifies RPC errors into session, validation, and transient categories',()=>{
  expect(classifyRpcError({code:'P0001',message:'Account mismatch'})).toBe('session');
  expect(classifyRpcError({code:'P0001',message:'Account unavailable'})).toBe('session');
  expect(classifyRpcError({code:'P0001',message:'Invalid plan'})).toBe('validation');
  expect(classifyRpcError({code:'P0001',message:'Invalid progress'})).toBe('validation');
  expect(classifyRpcError({code:'P0001',message:'Snapshot too large'})).toBe('validation');
  expect(classifyRpcError({code:'23514',message:'new row violates check constraint "bounded_snapshot"'})).toBe('validation');
  expect(classifyRpcError({code:'08006',message:'connection failure'})).toBe('transient');
  expect(classifyRpcError(null)).toBe('transient');
});

it('aligns saved-plan validation with SQL valid_saved_plan bounds',()=>{
  const badCoverage = structuredClone(saved);
  badCoverage.plan.coverage.essentialCovered = badCoverage.plan.coverage.essentialTotal + 1;
  expect(()=>validatePlan(badCoverage)).toThrow();

  const badLegacySum = structuredClone(saved);
  badLegacySum.plan.scheduledMinutes += 1;
  expect(()=>validatePlan(badLegacySum)).toThrow();

  const floatMinutes = structuredClone(saved);
  floatMinutes.plan.budgetMinutes = 90.5;
  expect(()=>validatePlan(floatMinutes)).toThrow();

  const badSkipCode = structuredClone(saved);
  badSkipCode.plan.skipped = [{id:movie,title:'Test',code:'unknown-code' as Saved['plan']['skipped'][number]['code'],detail:'x'}];
  expect(()=>validatePlan(badSkipCode)).toThrow();

  const emptyWarning = structuredClone(saved);
  emptyWarning.plan.warnings = [''];
  expect(()=>validatePlan(emptyWarning)).toThrow();

  const badSavedAt = structuredClone(saved);
  badSavedAt.savedAt = '2026-12-01T00:00';
  expect(()=>validatePlan(badSavedAt)).toThrow();

  const badUtf8 = structuredClone(saved);
  // 100 warnings x 1,500 emojis = 300,000 UTF-16 code units (<400k), 600,000 UTF-8 bytes (>400k)
  badUtf8.plan.warnings = Array.from({length:100}, () => '😀'.repeat(1500));
  expect(JSON.stringify(badUtf8).length).toBeLessThan(400000);
  expect(()=>validatePlan(badUtf8)).toThrow();
});
