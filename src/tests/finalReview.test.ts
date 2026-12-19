import { expect, it, vi } from 'vitest';
import { CATALOG, CATALOG_BY_ID, MCU_ITEMS } from '../data';
import { EVENT_DATES, eventFields } from '../data/events';
import { REGION_KEY } from '../data/regions';
import { WATCHER_IDS } from '../data/watcher';
import { exchange, type Cache, type Data } from '../utils/accountSync';
import { achievements } from '../utils/achievements';
import { badgeArt } from '../utils/badgeArt';
import { timelineItems } from '../utils/timeline';
import { allowedStatus, canTrack, emptyProgress, readProgress, saveProgress, setMany, setStatus, statusOf, watchedIds } from '../utils/progress';
import { recommendedOrder } from '../algorithms/order';

const end = 'avengers-doomsday-2026';
const future = 'avengers-secret-wars-2027';

it('keeps phase filters stable across recommendation ordering',()=>{
  expect(timelineItems(CATALOG,'Complete MCU')).toEqual(MCU_ITEMS);
  const main = timelineItems(MCU_ITEMS,'Main MCU');
  expect(main.length).toBe(MCU_ITEMS.length-7);
  expect(main.some(item=>item.contentType==='special')).toBe(true);
  expect(main.some(item=>item.seriesId==='i-am-groot')).toBe(false);
  const movies = timelineItems(MCU_ITEMS,'Movies only');
  expect(movies).toEqual(main.filter(item=>item.contentType==='movie'));
  expect(new Set(recommendedOrder(movies,CATALOG))).toEqual(new Set(movies));
});

it('does not credit early imported entries or a premiere date alone',()=>{
  const state = setMany(emptyProgress(),[future],'watched');
  expect(state.entries).toEqual({});
  state.entries[future] = {status:'watched',updatedAt:'2027-12-20T00:00:00Z'};
  expect(statusOf(state,future)).toBe('unwatched');
  expect(watchedIds(state)).toEqual([]);
  expect(allowedStatus(future,'watched')).toBe(false);
  expect(canTrack(CATALOG_BY_ID.get(future), Date.parse('2028-01-01'))).toBe(false);
  expect(state.entries[future].status).toBe('watched');

  // Released event titles still reject pre-release imported timestamps.
  state.entries[end] = {status:'watched',updatedAt:'2026-12-10T00:00:00Z'};
  expect(statusOf(state,end)).toBe('unwatched');
  expect(canTrack(CATALOG_BY_ID.get(end), Date.parse('2026-12-16T18:29:59.000Z'))).toBe(false);
  expect(canTrack(CATALOG_BY_ID.get(end), Date.parse('2026-12-16T18:30:00.000Z'))).toBe(true);
  expect(state.entries[end].status).toBe('watched');

  // Postponed overrides released if both are ever set.
  EVENT_DATES.testPostponed = { US:'2026-12-18', postponed:true, released:true };
  try {
    expect(eventFields('testPostponed').releaseStatus).toBe('tentative');
  } finally {
    delete EVENT_DATES.testPostponed;
  }
});

it('allows tracking Doomsday across regions, persistence and cloud sync',async()=>{
  const mem = new Map<string,string>();
  const storage = { getItem:(k:string)=>mem.get(k) ?? null, setItem:(k:string,v:string)=>{ mem.set(k,v); } };
  vi.stubGlobal('localStorage', storage);
  try {
    const item = CATALOG_BY_ID.get(end)!;
    expect(item.releaseStatus).toBe('released');
    for (const [region, before, after] of [
      ['IN', '2026-12-16T18:29:59.000Z', '2026-12-16T18:30:00.000Z'],
      ['GB', '2026-12-15T23:59:59.000Z', '2026-12-16T00:00:00.000Z'],
      ['US', '2026-12-18T04:59:59.000Z', '2026-12-18T05:00:00.000Z'],
      ['OTHER', '2026-12-18T04:59:59.000Z', '2026-12-18T05:00:00.000Z'],
    ] as const) {
      mem.set(REGION_KEY, region);
      expect(canTrack(item, Date.parse(before))).toBe(false);
      expect(canTrack(item, Date.parse(after))).toBe(true);
    }

    mem.set(REGION_KEY, 'IN');
    const now = new Date('2026-12-19T15:51:00.000Z');
    const saved = setStatus(emptyProgress(), end, 'watched', now);
    expect(statusOf(saved, end)).toBe('watched');
    expect(saveProgress(storage, saved)).toBe(true);
    const reloaded = readProgress(storage);
    expect(reloaded.healthy).toBe(true);
    expect(statusOf(reloaded.state, end)).toBe('watched');

    const base: Data = { progress:emptyProgress(), plan:null, epoch:'', planStamp:'' };
    const local: Data = { ...base, progress:reloaded.state };
    const pending: Cache = { revision:'rev-1', base, local };
    const send = vi.fn(async (owner:string, _rev:string|null, proposed:Data|null) => ({
      owner, revision:'rev-2', data:proposed ?? base,
    }));
    const synced = await exchange('user-1', pending, send);
    expect(send).toHaveBeenCalledWith('user-1', 'rev-1', local);
    expect(synced.conflicts).toEqual([]);
    expect(statusOf(synced.cache.local.progress, end)).toBe('watched');
  } finally {
    vi.unstubAllGlobals();
  }
});

it('requires Doomsday and freezes the threshold even when the catalog grows',()=>{
  const item = CATALOG_BY_ID.get(end)!;
  expect(new Set(WATCHER_IDS).size).toBe(135);
  expect(WATCHER_IDS).toContain(end);
  expect(WATCHER_IDS).not.toContain(future);
  expect(WATCHER_IDS.every(id=>CATALOG_BY_ID.has(id))).toBe(true);
  const history = setMany(emptyProgress(),WATCHER_IDS.filter(id=>id!==end),'watched');
  const watcher = ()=>achievements(history,[...CATALOG,{...item,id:'new-title',releaseStatus:'released'}]).find(b=>b.id==='watcher')!;
  expect(watcher().current).toBe(134);
  expect(watcher().unlocked).toBe(false);
  vi.useFakeTimers();
  try {
    vi.setSystemTime(new Date('2026-12-19T15:51:00.000Z'));
    history.entries[end]={status:'watched',updatedAt:'2026-12-01T00:00:00Z'};
    expect(watcher().unlocked).toBe(false);
    history.entries[end].updatedAt=new Date().toISOString();
    expect(watcher().current).toBe(135);
    expect(watcher().unlocked).toBe(true);
  } finally { vi.useRealTimers(); }
});

it('uses different dies for every medal and a separate locked finish',()=>{
  const badges = achievements(emptyProgress(),CATALOG);
  const art = badges.map(b=>badgeArt(b.id,true));
  expect(new Set(art).size).toBe(badges.length);
  badges.forEach((b,i)=>expect(badgeArt(b.id,false)).not.toEqual(art[i]));
});
