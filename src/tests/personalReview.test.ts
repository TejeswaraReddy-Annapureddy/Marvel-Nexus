import type { DayPlan } from '../types/planner';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { CATALOG, CATALOG_BY_ID } from '../data';
import { FEATURED_EVENT } from '../data/events';
import { WATCHER_IDS } from '../data/watcher';
import { getRoadmap } from '../data/roadmaps';
import { resolveRoadmap } from '../algorithms/roadmap';
import { eventPriority, eventScore } from '../utils/priority';
import { scheduleView } from '../utils/scheduleView';
import { computeStats, emptyProgress, setStatus, toggleEpisode } from '../utils/progress';

it('changes the priority pool, target exclusion and ranking with the selected event',()=>{
  const pools = [FEATURED_EVENT.roadmapId,'doomsday'].map(event=>{
    const roadmap = getRoadmap(event)!;
    const items = CATALOG.filter(c=>eventPriority(c,event)==='essential');
    const essential = resolveRoadmap(roadmap,CATALOG).essential;
    expect(new Set(items.map(x=>x.id))).toEqual(new Set(essential.items.filter(c=>!essential.requiredIds.has(c.id)).map(x=>x.id)));
    expect(eventPriority(CATALOG_BY_ID.get(roadmap.targetItemId!)!,event)).toBe('none');
    for (const item of CATALOG) {
      const score = eventScore(item,event);
      expect(eventPriority(item,event)).toBe(score>=80?'essential':score>=50?'recommended':score>0?'optional':'none');
    }
    return items.map(c=>c.id);
  });
  expect(pools[0]).not.toEqual(pools[1]);
});

it('uses partial episode history to reduce remaining preparation time',()=>{
  const items = resolveRoadmap(getRoadmap('secret-wars')!,CATALOG).essential.items;
  const before = computeStats(emptyProgress(),items);
  const season = items.find(i=>i.contentType==='season')!;
  const after = computeStats(toggleEpisode(emptyProgress(),season,1),items);
  expect(after.remainingMinutes).toBeLessThan(before.remainingMinutes);
  expect(after.watched).toBe(0);
  expect(after.releasedTotal).toBe(before.releasedTotal);
});

it('groups without mutating, losing or double-counting split episodes and multi-title days',()=>{
  const season = CATALOG_BY_ID.get('loki-s1')!;
  const episode = {itemId:season.id,title:season.title,minutes:20,episode:1};
  const movie = {itemId:'iron-man-2008',title:'Iron Man',minutes:126};
  const days: DayPlan[] = Array.from({length:15},(_,i)=>({day:i+1,entries:[{...episode,episode:2}],minutes:20}));
  days[0]={day:1,entries:[movie,{...episode,part:{index:1,of:2}}],minutes:146};
  days[1]={day:2,entries:[{...episode,part:{index:2,of:2}}],minutes:20};
  const original=structuredClone(days);
  const state=toggleEpisode(setStatus(emptyProgress(),movie.itemId,'watched'),season,1);
  const result=scheduleView(days,state);
  expect(result.minutes).toBe(166);
  expect(result.weeks.map(w=>w.length)).toEqual([7,7,1]);
  expect(result.weeks.flat()).toEqual(original);
  expect(scheduleView(days,emptyProgress()).minutes).toBe(0);
  expect(days).toEqual(original);
});

it('retains the release catalog and the separate fixed collection',()=>{
  const baseline = readFileSync('supabase/migrations/202612160001_catalog_limits.sql','utf8');
  const ids = Object.keys(JSON.parse(baseline.match(/limits constant jsonb := '([^']+)'/)![1]!));
  expect(ids).toHaveLength(136);
  expect(ids.every(id=>CATALOG_BY_ID.has(id))).toBe(true);
  expect(new Set(WATCHER_IDS)).toEqual(new Set(ids.filter(id=>id!=='avengers-secret-wars-2027')));
});
