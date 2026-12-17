import { expect, it, vi } from 'vitest';
import { CATALOG, CATALOG_BY_ID, MCU_ITEMS } from '../data';
import { WATCHER_IDS } from '../data/watcher';
import { achievements } from '../utils/achievements';
import { badgeArt } from '../utils/badgeArt';
import { timelineItems } from '../utils/timeline';
import { canTrack, emptyProgress, setMany, statusOf, watchedIds } from '../utils/progress';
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
  const state = setMany(emptyProgress(),[end,future],'watched');
  expect(state.entries).toEqual({});
  state.entries[end] = {status:'watched',updatedAt:'2026-12-10T00:00:00Z'};
  expect(statusOf(state,end)).toBe('unwatched');
  expect(watchedIds(state)).toEqual([]);
  expect(canTrack(CATALOG_BY_ID.get(end), Date.parse('2027-01-01'))).toBe(false);
  expect(state.entries[end].status).toBe('watched');
});

it('requires Doomsday and freezes the threshold even when the catalog grows',()=>{
  const item = CATALOG_BY_ID.get(end)!;
  expect(new Set(WATCHER_IDS).size).toBe(135);
  expect(WATCHER_IDS).toContain(end);
  expect(WATCHER_IDS).not.toContain(future);
  expect(WATCHER_IDS.every(id=>CATALOG_BY_ID.has(id))).toBe(true);
  const history = setMany(emptyProgress(),WATCHER_IDS,'watched');
  const watcher = ()=>achievements(history,[...CATALOG,{...item,id:'new-title',releaseStatus:'released'}]).find(b=>b.id==='watcher')!;
  expect(watcher().unlocked).toBe(false);
  const original = item.releaseStatus;
  vi.useFakeTimers();
  try {
    vi.setSystemTime(new Date('2027-01-01'));
    item.releaseStatus='released';
    history.entries[end]={status:'watched',updatedAt:'2026-12-01T00:00:00Z'};
    expect(watcher().unlocked).toBe(false);
    history.entries[end].updatedAt=new Date().toISOString();
    expect(watcher().unlocked).toBe(true);
  } finally { item.releaseStatus=original; vi.useRealTimers(); }
});

it('uses different dies for every medal and a separate locked finish',()=>{
  const badges = achievements(emptyProgress(),CATALOG);
  const art = badges.map(b=>badgeArt(b.id,true));
  expect(new Set(art).size).toBe(badges.length);
  badges.forEach((b,i)=>expect(badgeArt(b.id,false)).not.toEqual(art[i]));
});
