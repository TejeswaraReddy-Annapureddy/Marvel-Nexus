import { describe, it, expect } from 'vitest';
import { CATALOG, CATALOG_BY_ID } from '../data';
import { EXPANSION } from '../data/expansion';
import { EVENT_DATES, FEATURED_EVENT, eventFields } from '../data/events';
import { getRoadmap } from '../data/roadmaps';
import { regionalRelease } from '../data/regions';
import { TMDB_REFS } from '../data/tmdb-ids';
import { REALITIES } from '../data/realities';
import { validateData } from '../utils/accountSync';
import { itemMinutes, unitsOf } from '../algorithms/packer';
import { generatePlan } from '../algorithms/planner';

describe('December release candidate',()=>{
  it('keeps a mapped, schedulable catalog with roadmap coverage',()=>{
    expect(CATALOG_BY_ID.size).toBe(136);
    expect(CATALOG.length).toBe(CATALOG_BY_ID.size);
    for (const {id} of EXPANSION) {
      const item = CATALOG_BY_ID.get(id)!;
      expect(TMDB_REFS[id]?.tmdbId).toBeGreaterThan(0);
      expect(itemMinutes(item)).toBeGreaterThan(0);
      expect(Object.keys(item.relevance),id).not.toHaveLength(0);
      if (item.phaseId) expect(item.chronoIndex).toBeGreaterThan(0);
    }
  });
  it('schedules the newly timed seasons using reported episodes',()=>{
    const schedule = (targetId:string) => generatePlan(CATALOG,{
      targetId,totalDays:365,minutesPerDay:600,watchedIds:[],
      allowRewatch:false,preference:'completionist',include:{animated:true,series:true,legacy:true},
      allowSplitAcrossDays:true,order:'release',
    });
    const mcu = schedule("complete-mcu");
    const mutants = schedule("xmen");
    for(const id of ['visionquest-s1','daredevil-born-again-s2','x-men-97-s2','i-am-groot-s1','i-am-groot-s2']){
      const item=CATALOG_BY_ID.get(id)!;
      expect(item.releaseStatus).toBe('released');
      expect(unitsOf(item).map(u=>u.minutes)).toEqual(item.episodeRuntimes);
      const plan = id === 'x-men-97-s2' ? mutants : mcu;
      expect(plan.items.map(i=>i.id)).toContain(id);
    }
  });
  it('uses Prime Video listed runtimes for Spider-Noir watch planning',()=>{
    const noir=CATALOG_BY_ID.get('spider-noir-s1')!;
    expect(noir.episodeRuntimes).toEqual([47,43,47,49,50,43,43,48]);
    expect(noir.runtimeMinutes).toBe(370);
    expect(noir.sources?.some(s=>s.url?.includes('primevideo.com/detail/0TPA7F48GEJVGD8KKM1NC6QQ9Q')===true)).toBe(true);
  });
  it('rejects invalid new episode data and duplicate numbers',()=>{
    const data=(episodesWatched:number[])=>validateData({plan:null,planStamp:'',epoch:'',
      progress:{schemaVersion:1,entries:{'i-am-groot-s1':{status:'watching',updatedAt:'2026-12-16T00:00:00Z',episodesWatched}}}});
    expect(()=>data([1,5])).not.toThrow();
    for (const values of [[6],[1,1],[0],[1.5]]) expect(()=>data(values)).toThrow();
  });
  it('connects the featured roadmap to a single reference event',()=>{
    expect(getRoadmap(FEATURED_EVENT.roadmapId)?.targetItemId).toBe(FEATURED_EVENT.contentId);
    expect(CATALOG_BY_ID.get(FEATURED_EVENT.contentId)?.releaseDate).toBe(EVENT_DATES[FEATURED_EVENT.contentId]?.US);
    expect(regionalRelease(FEATURED_EVENT.contentId,null,'GB').zone).toBe('America/New_York');
  });
  it('suppresses stale catalog and regional dates during postponement',()=>{
    EVENT_DATES.test={US:'2026-01-01',IN:'2026-01-02',postponed:true};
    try {
      expect(eventFields('test')).toMatchObject({releaseDate:null,releaseYear:null,regionalReleases:[]});
      expect(regionalRelease('test','2026-01-03','IN').date).toBeNull();
    } finally {delete EVENT_DATES.test;}
  });
  it('does not give the entire Fox collection a single Earth',()=>{
    expect(REALITIES['fox-xmen']?.label).not.toMatch(/\d/);
    expect(REALITIES['raimi-spider-man']?.kind).toBe('Alternate');
  });
});
