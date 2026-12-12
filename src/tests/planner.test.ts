import { describe, expect, it } from 'vitest';
import type { ContentItem } from '../types/content';
import type { PlannerInput } from '../types/planner';
import { generatePlan } from '../algorithms/planner';
import { CONTENT, INFINITY_MARATHON } from '../data/content';
import { availableDays } from '../utils/dates';

const T = 't';

function mk(id: string, minutes: number | null, score: number, o: Partial<ContentItem> = {}): ContentItem {
  return {
    id, title: id.toUpperCase(), releaseDate: '2020-01-01', releaseDatePrecision: 'day', releaseYear: 2020,
    releaseStatus: 'released', contentType: 'movie', runtimeMinutes: minutes, runtimeConfidence: 'reported',
    universeId: 'mcu', sagaId: null, phaseId: null, canon: 'mcu-canon', animated: false, posterRef: null,
    backdropRef: null, synopsis: '', characters: [], prerequisiteIds: [],
    relevance: score > 0 ? { [T]: { score, note: `note ${id}` } } : {},
    sources: [], lastVerified: null, ...o,
  };
}

function input(o: Partial<PlannerInput> = {}): PlannerInput {
  return {
    targetId: T, totalDays: 1, minutesPerDay: 100, watchedIds: [], allowRewatch: false, preference: 'balanced',
    include: { animated: true, series: true, legacy: true }, allowSplitAcrossDays: false, order: 'release', ...o,
  };
}

const ids = (r: ReturnType<typeof generatePlan>) => r.items.map((i) => i.id);

describe('generatePlan', () => {
  it('prefers a feasible mix over an infeasible top-priority bundle', () => {
    const catalog = [mk('p', 60, 0), mk('a', 60, 90, { prerequisiteIds: ['p'] }), mk('b', 40, 85), mk('c', 50, 70)];
    const r = generatePlan(catalog, input());
    expect(ids(r)).toContain('b');
    expect(ids(r)).toContain('c');
    expect(ids(r)).not.toContain('a');
    expect(r.skipped.find((s) => s.id === 'a')!.code).toBe('not-enough-time');
  });

  it('adds required prerequisites and orders them first', () => {
    const catalog = [mk('p', 30, 0), mk('a', 30, 90, { prerequisiteIds: ['p'] })];
    const r = generatePlan(catalog, input());
    expect(ids(r)).toEqual(['p', 'a']);
    expect(r.items[0]!.kind).toBe('prerequisite');
  });

  it('treats watched prerequisites as satisfied and does not reschedule them', () => {
    const catalog = [mk('p', 60, 0), mk('a', 30, 90, { prerequisiteIds: ['p'] })];
    const r = generatePlan(catalog, input({ watchedIds: ['p'] }));
    expect(ids(r)).toEqual(['a']);
  });

  it('blocks dependents of excluded content and reports it', () => {
    const catalog = [mk('d', 20, 0, { animated: true }), mk('e', 20, 90, { prerequisiteIds: ['d'] })];
    const r = generatePlan(catalog, input({ include: { animated: false, series: true, legacy: true } }));
    expect(r.items).toHaveLength(0);
    expect(r.skipped.find((s) => s.id === 'e')!.code).toBe('blocked-prerequisite');
  });

  it('warns about omitted essential titles when time is short', () => {
    const catalog = [mk('a', 90, 95), mk('b', 90, 90)];
    const r = generatePlan(catalog, input());
    expect(r.items).toHaveLength(1);
    expect(r.warnings.join(' ')).toContain('essential');
    expect(r.skipped).toHaveLength(1);
  });

  it('handles zero available time', () => {
    const r = generatePlan([mk('a', 30, 90)], input({ totalDays: 0 }));
    expect(r.items).toHaveLength(0);
    expect(r.warnings.length).toBeGreaterThan(0);
  });

  it('respects the daily limit unless splitting is allowed', () => {
    const catalog = [mk('big', 200, 95)];
    const no = generatePlan(catalog, input({ totalDays: 2, minutesPerDay: 120 }));
    expect(no.skipped[0]!.code).toBe('exceeds-daily-limit');
    const yes = generatePlan(catalog, input({ totalDays: 2, minutesPerDay: 120, allowSplitAcrossDays: true }));
    expect(yes.days).toHaveLength(2);
    expect(yes.days[0]!.entries[0]!.part).toEqual({ index: 1, of: 2 });
  });

  it('schedules seasons by episode and flags incomplete series', () => {
    const s1 = mk('s1', null, 90, { contentType: 'season', seriesId: 'ser', episodeRuntimes: [40, 40, 40] });
    const s2 = mk('s2', null, 40, { contentType: 'season', seriesId: 'ser', episodeRuntimes: [40, 40], prerequisiteIds: ['s1'] });
    const r = generatePlan([s1, s2], input({ totalDays: 2, minutesPerDay: 100 }));
    expect(ids(r)).toEqual(['s1']);
    expect(r.days.flatMap((d) => d.entries).map((e) => e.episode)).toEqual([1, 2, 3]);
    expect(r.incompleteSeries[0]!.missing).toEqual(['S2']);
  });

  it('is deterministic and has no duplicates', () => {
    const a = generatePlan(CONTENT, input({ targetId: INFINITY_MARATHON, totalDays: 5, minutesPerDay: 240, preference: 'completionist' }));
    const b = generatePlan(CONTENT, input({ targetId: INFINITY_MARATHON, totalDays: 5, minutesPerDay: 240, preference: 'completionist' }));
    expect(a).toEqual(b);
    expect(new Set(ids(a)).size).toBe(ids(a).length);
  });

  it('never exceeds budget and keeps a valid order on the real dataset', () => {
    for (const split of [false, true]) {
      for (let minutes = 0; minutes <= 600; minutes += 37) {
        const r = generatePlan(CONTENT, input({ targetId: INFINITY_MARATHON, totalDays: 3, minutesPerDay: minutes, allowSplitAcrossDays: split, preference: 'completionist' }));
        expect(r.scheduledMinutes).toBeLessThanOrEqual(r.budgetMinutes);
        expect(r.days.length).toBeLessThanOrEqual(3);
        const pos = new Map(ids(r).map((id, i) => [id, i]));
        for (const id of ids(r)) {
          const item = CONTENT.find((c) => c.id === id)!;
          for (const p of item.prerequisiteIds) {
            expect(pos.has(p)).toBe(true);
            expect(pos.get(p)!).toBeLessThan(pos.get(id)!);
          }
        }
      }
    }
  });
});

describe('seed data integrity', () => {
  it('has unique ids and valid prerequisites', () => {
    expect(() => generatePlan(CONTENT, input({ targetId: INFINITY_MARATHON }))).not.toThrow();
  });
  it('never marks unreleased titles as verified without a date', () => {
    for (const c of CONTENT) {
      if (c.runtimeConfidence === 'verified') expect(c.lastVerified === null).toBe(false);
    }
  });
});

describe('availableDays', () => {
  it('counts calendar days in the given timezone', () => {
    const now = new Date('2026-12-12T10:00:00Z');
    expect(availableDays('2026-12-18', now, 'UTC')).toBe(6);
    expect(availableDays('2026-12-01', now, 'UTC')).toBe(0);
  });
});
