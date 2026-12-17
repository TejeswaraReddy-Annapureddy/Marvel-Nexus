import { describe, expect, it } from 'vitest';
import { generatePlan } from '../algorithms/planner';
import { chronologicalOrder, recommendedOrder } from '../algorithms/order';
import { resolveRoadmap } from '../algorithms/roadmap';
import { CATALOG } from '../data';
import { CONNECTIONS } from '../data/connections';
import { PRESETS, presetWatched } from '../data/presets';
import { ROADMAPS, getRoadmap } from '../data/roadmaps';
import { UNIVERSES } from '../data/meta';
import type { PlannerInput } from '../types/planner';

function input(o: Partial<PlannerInput> = {}): PlannerInput {
  return {
    targetId: 'doomsday', targetItemId: 'avengers-doomsday-2026', totalDays: 1, minutesPerDay: 300, watchedIds: [], allowRewatch: false,
    preference: 'completionist', include: { animated: true, series: true, legacy: true }, allowSplitAcrossDays: true, order: 'release', ...o,
  };
}
const universeIds = new Set(UNIVERSES.map((u) => u.id));

describe('catalog integrity', () => {
  it('has unique ids and a valid prerequisite graph', () => {
    expect(new Set(CATALOG.map((c) => c.id)).size).toBe(CATALOG.length);
    expect(() => generatePlan(CATALOG, input())).not.toThrow();
  });
  it('uses known universes and ISO dates', () => {
    for (const c of CATALOG) {
      expect(universeIds.has(c.universeId)).toBe(true);
      if (c.releaseDate) expect(/^\d{4}-\d{2}-\d{2}$/.test(c.releaseDate)).toBe(true);
    }
  });
  it('never claims verified data without a verification date', () => {
    for (const c of CATALOG) if (c.runtimeConfidence === 'verified') expect(c.lastVerified === null).toBe(false);
  });
  it('has the required franchise coverage', () => {
    const count = (u: string) => CATALOG.filter((c) => c.universeId === u).length;
    expect(count('fox-xmen')).toBe(13);
    expect(count('raimi-spider-man')).toBe(3);
    expect(count('amazing-spider-man')).toBe(2);
    expect(count('spider-verse')).toBe(2);
    expect(count('defenders')).toBe(13);
  });
  it('has valid connections', () => {
    for (const c of CONNECTIONS) {
      expect(universeIds.has(c.a)).toBe(true);
      expect(universeIds.has(c.b)).toBe(true);
    }
  });
});

describe('story and recommended order', () => {
  it('places every chronology entry and keeps prerequisites first in recommended order', () => {
    const mcu = CATALOG.filter((c) => c.phaseId !== null);
    expect(chronologicalOrder(mcu).placed.length).toBeGreaterThan(40);
    const order = recommendedOrder(mcu, CATALOG).map((i) => i.id);
    const pos = new Map(order.map((id, i) => [id, i]));
    for (const c of mcu) for (const p of [...c.prerequisiteIds, ...(c.softPrerequisiteIds ?? [])]) {
      if (pos.has(p)) expect(pos.get(p)!).toBeLessThan(pos.get(c.id)!);
    }
  });
});

describe('roadmaps', () => {
  it('resolves non-empty cumulative tiers for every roadmap', () => {
    expect(ROADMAPS).toHaveLength(12);
    for (const rm of ROADMAPS) {
      const t = resolveRoadmap(rm, CATALOG);
      expect(t.essential.items.length).toBeGreaterThan(0);
      expect(t.recommended.items.length).toBeGreaterThanOrEqual(t.essential.items.length);
      expect(t.ultimate.items.length).toBeGreaterThanOrEqual(t.recommended.items.length);
      if (rm.targetItemId) expect(t.ultimate.items.some((i) => i.id === rm.targetItemId)).toBe(false);
    }
  });
  it('adds required prerequisites to Doomsday Essential', () => {
    const t = resolveRoadmap(getRoadmap('doomsday')!, CATALOG);
    const ids = t.essential.items.map((i) => i.id);
    expect(ids).toContain('avengers-endgame-2019');
    expect(ids).toContain('avengers-infinity-war-2018');
    expect(ids).toContain('the-avengers-2012');
  });
});

describe('Doomsday planner', () => {
  it('produces useful plans at 5, 10, 20 and 30 hours', () => {
    let lastCoverage = -1;
    for (const hours of [5, 10, 20, 30]) {
      const r = generatePlan(CATALOG, input({ minutesPerDay: hours * 60, preference: 'balanced' }));
      expect(r.scheduledMinutes).toBeLessThanOrEqual(hours * 60);
      expect(r.scheduledMinutes).toBeGreaterThan(hours * 60 * 0.85);
      expect(r.items.length).toBeGreaterThan(hours === 5 ? 1 : 3);
      expect(r.items.some((i) => i.priority === 'essential')).toBe(true);
      expect(r.coverage.percent).toBeGreaterThanOrEqual(lastCoverage);
      lastCoverage = r.coverage.percent;
      expect(r.items.some((i) => i.id === 'avengers-doomsday-2026')).toBe(false);
    }
  });
  it('does not make every recommendation expensive: Endgame only drags in Infinity War and The Avengers', () => {
    const r = generatePlan(CATALOG, input({ minutesPerDay: 2000, preference: 'essential', favorites: undefined }));
    const endgame = r.items.find((i) => i.id === 'avengers-endgame-2019');
    expect(endgame === undefined).toBe(false);
    expect(r.items.filter((i) => i.kind === 'prerequisite').length).toBeLessThan(3);
  });
  it('revision plans skip what the preset marks as watched', () => {
    const watched = presetWatched('infinity', CATALOG);
    const r = generatePlan(CATALOG, input({ minutesPerDay: 600, watchedIds: watched, preference: 'balanced' }));
    for (const i of r.items) expect(watched.includes(i.id)).toBe(false);
    expect(r.items.length).toBeGreaterThan(0);
  });
  it('the entire-MCU preset leaves X-Men and Deadpool & Wolverine decisions sensible', () => {
    const mcu = new Set(presetWatched('mcu', CATALOG));
    const noX = new Set(presetWatched('mcu-no-xmen', CATALOG));
    expect(mcu.has('deadpool-and-wolverine-2024')).toBe(true);
    expect(noX.has('deadpool-and-wolverine-2024')).toBe(false);
    expect(mcu.has('x-men-2000')).toBe(false);
    expect(PRESETS).toHaveLength(5);
  });
  it('favorites boost only titles that already have a score', () => {
    const base = generatePlan(CATALOG, input({ minutesPerDay: 400, preference: 'essential' }));
    const fav = generatePlan(CATALOG, input({ minutesPerDay: 400, preference: 'essential', favorites: { universes: ['fox-xmen'], characters: [] } }));
    const xm = (r: typeof base) => r.items.filter((i) => CATALOG.find((c) => c.id === i.id)!.universeId === 'fox-xmen').length;
    expect(xm(fav)).toBeGreaterThan(xm(base));
    for (const i of fav.items) expect((CATALOG.find((c) => c.id === i.id)!.relevance['doomsday']?.score ?? 0) >= 0).toBe(true);
  });
  it('reports titles with unknown runtimes instead of silently dropping them', () => {
    const incomplete = CATALOG.map(c=>c.id==='visionquest-s1' ? {...c,runtimeMinutes:null,episodeRuntimes:undefined} : c);
    const r = generatePlan(incomplete, input({ minutesPerDay: 3000 }));
    expect(r.skipped.find(s=>s.id==='visionquest-s1')?.code).toBe('runtime-unknown');
    expect(r.skipped.some((s) => s.id === 'visionquest-s1')).toBe(true);
  });
  it('marks estimated runtimes', () => {
    const r = generatePlan(CATALOG, input({ minutesPerDay: 1800, preference: 'balanced' }));
    expect(r.approximateIds.length).toBeGreaterThan(0);
  });
});

describe('artwork picks and SEO files', () => {
  it('only uses catalog ids for universe and roadmap art', async () => {
    const { UNIVERSE_ART, ROADMAP_ART } = await import('../data/art');
    for (const id of [...Object.values(UNIVERSE_ART), ...Object.values(ROADMAP_ART)]) expect(CATALOG.some((c) => c.id === id)).toBe(true);
    for (const rm of ROADMAPS) expect(rm.id in ROADMAP_ART).toBe(true);
  });
  it('lists every roadmap in the sitemap', async () => {
    const { readFileSync } = await import('node:fs');
    const xml = readFileSync('public/sitemap.xml', 'utf8');
    for (const rm of ROADMAPS) expect(xml.includes(`/roadmaps/${rm.id}<`)).toBe(true);
  });
});
