/**
 * Planner regression suite for Marvel Nexus.
 * Place at: src/tests/planner-regression.test.ts   (vitest, node environment, no new dependencies)
 *
 * Groups
 *  1. Invariants        deterministic fuzz: budget, hard prerequisites, duplicates, exclusions, day limits, immutability
 *  2. Scenarios         the 16 user situations, asserting behaviour that is correct TODAY
 *  3. Graph validation  duplicate ids, unknown prerequisites, cycles
 *  4. Robustness        NaN / negative / fractional / huge inputs, scale
 *  5. KNOWN DEFECTS     written with it.fails(): they PASS while the defect exists and turn RED when it is fixed.
 *                       When you fix a defect, change `it.fails` to `it` (the test already asserts the desired behaviour).
 */
import { describe, expect, it } from 'vitest';
import { itemMinutes, packDays } from '../algorithms/packer';
import { generatePlan } from '../algorithms/planner';
import { buildIndex, validateGraph } from '../algorithms/graph';
import { CATALOG, CATALOG_BY_ID } from '../data';
import { CHRONOLOGY } from '../data/chronology';
import { PRESETS, presetWatched } from '../data/presets';
import { ROADMAPS } from '../data/roadmaps';
import type { ContentItem } from '../types/content';
import type { PlanResult, PlannerInput } from '../types/planner';
import { availableDays, calendarDaysUntil } from '../utils/dates';

// ---------- helpers ----------
const DOOMSDAY = 'avengers-doomsday-2026';
const SPINE = ['the-avengers-2012', 'avengers-infinity-war-2018', 'avengers-endgame-2019'];
const released = CATALOG.filter((c) => c.releaseStatus === 'released');

const DEFAULTS: PlannerInput = {
  targetId: 'doomsday', targetItemId: DOOMSDAY, totalDays: 1, minutesPerDay: 600, watchedIds: [],
  allowRewatch: false, preference: 'balanced', include: { animated: true, series: true, legacy: true },
  allowSplitAcrossDays: true, order: 'release',
};
const input = (o: Partial<PlannerInput> = {}): PlannerInput => ({ ...DEFAULTS, ...o, include: { ...DEFAULTS.include, ...(o.include ?? {}) } });
const hours = (h: number, o: Partial<PlannerInput> = {}): PlannerInput => input({ totalDays: 1, minutesPerDay: h * 60, ...o });
const plan = (o: Partial<PlannerInput> = {}, catalog: readonly ContentItem[] = CATALOG): PlanResult => generatePlan(catalog, input(o));
const ids = (p: PlanResult): string[] => p.items.map((i) => i.id);

/** Everything a valid plan must satisfy. Returns human-readable violations. */
function violations(p: PlanResult, raw: Partial<PlannerInput>): string[] {
  const inp = input(raw);
  const bad: string[] = [];
  const watched = new Set(inp.watchedIds);
  const order = ids(p);
  const pos = new Map(order.map((id, i) => [id, i]));
  if (p.scheduledMinutes > p.budgetMinutes) bad.push('over budget');
  if (new Set(order).size !== order.length) bad.push('duplicate title');
  for (const id of order) {
    const it = CATALOG_BY_ID.get(id)!;
    if (it.releaseStatus !== 'released') bad.push(`unreleased ${id}`);
    if (itemMinutes(it) === null) bad.push(`unknown runtime ${id}`);
    if (watched.has(id) && !inp.allowRewatch) bad.push(`watched title recommended ${id}`);
    if (!inp.include.animated && it.animated) bad.push(`animated ${id}`);
    if (!inp.include.series && it.contentType === 'season') bad.push(`series ${id}`);
    if (!inp.include.legacy && ['legacy-universe', 'alternate-universe', 'disputed'].includes(it.canon)) bad.push(`legacy ${id}`);
    for (const pre of it.prerequisiteIds) {
      if (watched.has(pre)) continue;
      if (!pos.has(pre)) bad.push(`missing prerequisite ${pre} for ${id}`);
      else if (pos.get(pre)! >= pos.get(id)!) bad.push(`prerequisite ${pre} after ${id}`);
    }
  }
  if (p.days.length > Math.max(0, Math.floor(inp.totalDays))) bad.push('more days than available');
  for (const d of p.days) if (d.minutes > Math.floor(inp.minutesPerDay)) bad.push(`day ${d.day} over daily limit`);
  if (p.days.reduce((s, d) => s + d.minutes, 0) !== p.scheduledMinutes) bad.push('day minutes do not add up');
  if (p.remainingMinutes !== p.budgetMinutes - p.scheduledMinutes) bad.push('remaining minutes wrong');
  return bad;
}

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}

// ---------- 1. invariants ----------
describe('invariants (deterministic fuzz)', () => {
  it('holds for 1,500 random inputs across every roadmap, preset and option', () => {
    const rnd = lcg(20261212);
    const pick = <T,>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)]!;
    const before = JSON.stringify(CATALOG);
    for (let r = 0; r < 1500; r++) {
      const rm = pick(ROADMAPS);
      const density = pick([0, 0.2, 0.5, 0.9]);
      const o: Partial<PlannerInput> = {
        targetId: rm.id, ...(rm.targetItemId ? { targetItemId: rm.targetItemId } : {}),
        totalDays: Math.floor(rnd() * 40), minutesPerDay: pick([0, 30, 45, 60, 90, 120, 150, 180, 240, 480]),
        watchedIds: rnd() < 0.3 ? presetWatched(pick(PRESETS).id, CATALOG) : released.filter(() => rnd() < density).map((c) => c.id),
        allowRewatch: rnd() < 0.2, preference: pick(['essential', 'balanced', 'completionist'] as const),
        include: { animated: rnd() < 0.7, series: rnd() < 0.7, legacy: rnd() < 0.7 },
        allowSplitAcrossDays: rnd() < 0.5, order: pick(['release', 'chronological'] as const),
      };
      const bad = violations(plan(o), o);
      expect(bad, JSON.stringify({ r, rm: rm.id, o: { ...o, watchedIds: [...(o.watchedIds ?? [])].length } })).toEqual([]);
    }
    expect(JSON.stringify(CATALOG)).toBe(before); // the planner never mutates the catalog
  });

  it('is deterministic', () => {
    const o = hours(20, { preference: 'completionist' });
    expect(plan(o)).toEqual(plan(o));
  });
});

// ---------- 2. scenarios ----------
describe('scenario 1-2: newcomer at 5, 10, 20, 30, 50 and 100 hours', () => {
  it('respects every budget and keeps prerequisites', () => {
    for (const h of [5, 10, 20, 30, 50, 100]) {
      const p = plan(hours(h));
      expect(violations(p, hours(h))).toEqual([]);
      expect(p.scheduledMinutes).toBeGreaterThan(h * 60 * 0.9); // uses at least 90% of the time offered
    }
  });
  it('5 hours: starts the Infinity Saga spine (Avengers then Infinity War)', () => {
    expect(ids(plan(hours(5))).slice(0, 2)).toEqual(['the-avengers-2012', 'avengers-infinity-war-2018']);
  });
  it('10 hours: includes the whole spine', () => {
    const got = ids(plan(hours(10)));
    for (const id of SPINE) expect(got).toContain(id);
  });
  it('essential coverage never goes DOWN as time grows', () => {
    let last = -1;
    for (let m = 120; m <= 3600; m += 30) {
      const c = plan({ minutesPerDay: m }).coverage.essentialCovered;
      expect(c).toBeGreaterThanOrEqual(last);
      last = c;
    }
  });
  it('30 hours covers all essentials; 100 hours covers nearly everything relevant', () => {
    expect(plan(hours(30)).coverage.essentialCovered).toBe(plan(hours(30)).coverage.essentialTotal);
    expect(plan(hours(100)).coverage.percent).toBeGreaterThan(90);
  });
});

describe('scenario 3-7: viewing history', () => {
  it('3. Infinity Saga watched: no Infinity Saga film is recommended', () => {
    const watched = presetWatched('infinity', CATALOG);
    const p = plan(hours(10, { watchedIds: watched }));
    expect(ids(p).filter((id) => watched.includes(id))).toEqual([]);
    expect(p.items.length).toBeGreaterThan(0);
  });
  it('4. entire MCU watched: only non-MCU (legacy) titles remain', () => {
    const watched = presetWatched('mcu', CATALOG);
    const p = plan(hours(10, { watchedIds: watched }));
    expect(p.items.length).toBeGreaterThan(0);
    for (const i of p.items) expect(CATALOG_BY_ID.get(i.id)!.phaseId).toBe(null);
  });
  it('4b. "MCU but not X-Men" leaves Deadpool & Wolverine to watch', () => {
    const p = plan(hours(10, { watchedIds: presetWatched('mcu-no-xmen', CATALOG) }));
    expect(ids(p)).toContain('deadpool-and-wolverine-2024');
  });
  it('5. only Spider-Man watched: Spider-Man titles are not repeated', () => {
    const watched = CATALOG.filter((c) => ['raimi-spider-man', 'amazing-spider-man', 'spider-verse'].includes(c.universeId)).map((c) => c.id);
    expect(ids(plan(hours(15, { watchedIds: watched }))).filter((id) => watched.includes(id))).toEqual([]);
  });
  it('6. all X-Men watched: none is recommended again', () => {
    const watched = CATALOG.filter((c) => c.universeId === 'fox-xmen').map((c) => c.id);
    expect(ids(plan(hours(15, { watchedIds: watched }))).filter((id) => watched.includes(id))).toEqual([]);
  });
  it('7. everything released watched: empty plan, no time used; rewatch re-enables titles', () => {
    const all = released.map((c) => c.id);
    const none = plan(hours(10, { watchedIds: all }));
    expect(none.items).toEqual([]);
    expect(none.scheduledMinutes).toBe(0);
    const again = plan(hours(10, { watchedIds: all, allowRewatch: true }));
    expect(again.items.length).toBeGreaterThan(0);
    expect(again.items.every((i) => i.kind === 'rewatch' || i.kind === 'prerequisite')).toBe(true);
  });
});

describe('scenario 8-11: tight and impossible time', () => {
  it('8. one day left: a 10 hour day fits Avengers, Infinity War and Endgame', () => {
    const got = ids(plan({ totalDays: 1, minutesPerDay: 600, allowSplitAcrossDays: false }));
    for (const id of SPINE) expect(got).toContain(id);
  });
  it('9. a passed deadline gives 0 available days and an empty, explained plan', () => {
    const now = new Date('2026-12-13T10:00:00Z');
    expect(availableDays('2026-12-10', now, 'Asia/Kolkata')).toBe(0);
    expect(calendarDaysUntil('2026-12-10', now, 'Asia/Kolkata')).toBe(-3); // available to the UI for a "date has passed" message
    const p = plan({ totalDays: 0, minutesPerDay: 240 });
    expect(p.items).toEqual([]);
    expect(p.warnings.some((w) => /no viewing time/i.test(w))).toBe(true);
  });
  it('10a. 30 min/day with splitting ON spreads titles over days and never exceeds 30 min a day', () => {
    const o = input({ totalDays: 30, minutesPerDay: 30, allowSplitAcrossDays: true });
    const p = generatePlan(CATALOG, o);
    expect(violations(p, o)).toEqual([]);
    expect(p.items.length).toBeGreaterThan(0);
    expect(Math.max(...p.days.map((d) => d.minutes))).toBeLessThan(31);
  });
  it('10b. 30 min/day with splitting OFF schedules no film and explains why per title', () => {
    const p = plan({ totalDays: 30, minutesPerDay: 30, allowSplitAcrossDays: false });
    expect(p.items.filter((i) => CATALOG_BY_ID.get(i.id)!.contentType === 'movie')).toEqual([]);
    expect(p.skipped.some((s) => s.code === 'exceeds-daily-limit')).toBe(true);
  });
  it('11. too little time for a prerequisite is reported with minutes needed and minutes left', () => {
    const p = plan({ minutesPerDay: 200 });
    expect(ids(p)).toEqual(['the-avengers-2012']);
    const iw = p.skipped.find((s) => s.id === 'avengers-infinity-war-2018')!;
    expect(iw.code).toBe('not-enough-time');
    expect(iw.detail).toContain('149');
    expect(iw.detail).toContain('57 min left');
  });
  it('11b. a hard prerequisite is never dropped silently: nothing is scheduled without its prerequisites', () => {
    for (const m of [100, 143, 200, 292, 300, 473]) expect(violations(plan({ minutesPerDay: m }), { minutesPerDay: m })).toEqual([]);
  });
});

describe('scenario 12-14: seasons, estimates, chronology', () => {
  it('12a. seasons are scheduled episode by episode and in order', () => {
    const o = input({ totalDays: 12, minutesPerDay: 100, allowSplitAcrossDays: false, targetId: 'loki-tva', targetItemId: undefined as never });
    const days = packDays([CATALOG_BY_ID.get('loki-s1')!], 100, false);
    const eps = days.flatMap((d) => d.entries.map((e) => e.episode));
    expect(eps).toEqual([1, 2, 3, 4, 5, 6]);
    expect(days.reduce((s, d) => s + d.minutes, 0)).toBe(itemMinutes(CATALOG_BY_ID.get('loki-s1')!));
    expect(violations(generatePlan(CATALOG, o), o)).toEqual([]);
  });
  it('12b. an incomplete series is reported', () => {
    const p = plan(hours(30));
    expect(p.incompleteSeries.some((s) => s.seriesId === 'loki')).toBe(true);
  });
  it('13a. estimated runtimes are flagged on the plan', () => {
    const p = plan(hours(30));
    expect(p.approximateIds).toContain('loki-s1');
    expect(p.approximateIds).toContain('falcon-winter-soldier-s1');
  });
  it('13b. titles with no runtime or no release are never scheduled and are listed as skipped', () => {
    // Reproduce the original incomplete listings even after the seasons gain runtimes.
    const incomplete = CATALOG.map(c => ['daredevil-born-again-s2','visionquest-s1','x-men-97-s2'].includes(c.id)
      ? {...c,runtimeMinutes:null,episodeRuntimes:undefined} : c);
    const p = plan(hours(300, { preference: 'completionist' }),incomplete);
    for (const id of ['daredevil-born-again-s2', 'visionquest-s1', 'x-men-97-s2', 'avengers-secret-wars-2027']) expect(ids(p)).not.toContain(id);
    expect(p.skipped.some((s) => s.id === 'visionquest-s1')).toBe(true);
  });
  it('14a. story order keeps every hard prerequisite first', () => {
    const o = hours(100, { order: 'chronological', preference: 'completionist' });
    expect(violations(generatePlan(CATALOG, o), o)).toEqual([]);
  });
  it('14b. story order and release order really differ', () => {
    expect(ids(plan(hours(30, { order: 'chronological' })))).not.toEqual(ids(plan(hours(30))));
  });
});

describe('scenario 15-16: shortest plan and Secret Wars', () => {
  it('15. the three-film spine needs exactly its own runtime', () => {
    const need = SPINE.reduce((s, id) => s + itemMinutes(CATALOG_BY_ID.get(id)!)!, 0);
    expect(need).toBe(473);
    const got = ids(plan({ minutesPerDay: need, preference: 'essential' }));
    for (const id of SPINE) expect(got).toContain(id);
  });
  it('16a. the target itself is never scheduled', () => {
    const o = hours(20, { targetId: 'secret-wars', targetItemId: 'avengers-secret-wars-2027' });
    expect(ids(generatePlan(CATALOG, o))).not.toContain('avengers-secret-wars-2027');
    expect(ids(plan(hours(300)))).not.toContain(DOOMSDAY);
  });
  it('16b. everything watched (including Doomsday) leaves nothing for Secret Wars', () => {
    const o = hours(10, { targetId: 'secret-wars', targetItemId: 'avengers-secret-wars-2027', watchedIds: [...released.map((c) => c.id), DOOMSDAY] });
    expect(generatePlan(CATALOG, o).items).toEqual([]);
  });
});

// ---------- 3. graph validation ----------
function stub(id: string, pre: string[] = [], soft: string[] = []): ContentItem {
  return {
    id, title: id, releaseDate: '2020-01-01', releaseDatePrecision: 'day', releaseYear: 2020, releaseStatus: 'released', contentType: 'movie',
    runtimeMinutes: 100, runtimeConfidence: 'reported', universeId: 'mcu', sagaId: null, phaseId: null, canon: 'mcu-canon', animated: false,
    posterRef: null, backdropRef: null, synopsis: '', characters: [], prerequisiteIds: pre, softPrerequisiteIds: soft,
    relevance: { t: { score: 90, note: 'n' } }, sources: [], lastVerified: null,
  };
}
describe('graph validation', () => {
  it('rejects duplicate ids, unknown prerequisites and cycles (hard or soft)', () => {
    expect(() => buildIndex([stub('a'), stub('a')])).toThrow();
    expect(() => validateGraph(buildIndex([stub('a', ['zzz'])]))).toThrow();
    expect(() => validateGraph(buildIndex([stub('a', ['b']), stub('b', ['a'])]))).toThrow();
    expect(() => validateGraph(buildIndex([stub('a', [], ['b']), stub('b', ['a'])]))).toThrow();
  });
  it('generatePlan surfaces a cycle instead of looping', () => {
    expect(() => generatePlan([stub('a', ['b']), stub('b', ['a'])], input({ targetId: 't', targetItemId: undefined as never }))).toThrow();
  });
});

// ---------- 4. robustness ----------
describe('input robustness', () => {
  it('never throws and never schedules on nonsense numbers', () => {
    for (const [d, m] of [[-5, 60], [3, -10], [2.9, 120.9], [0, 0], [1e6, 1]] as const) {
      const p = plan({ totalDays: d, minutesPerDay: m, allowSplitAcrossDays: true });
      expect(p.scheduledMinutes).toBeLessThan(p.budgetMinutes + 1);
      if (!(d >= 1 && m >= 1)) expect(p.items).toEqual([]);
    }
    expect(() => plan({ totalDays: Number.NaN, minutesPerDay: 60 })).not.toThrow();
  });
  it('favourites boost only titles that already score for the goal', () => {
    const base = plan(hours(10));
    const fav = plan(hours(10, { favorites: { universes: ['spider-verse'], characters: [] } }));
    for (const i of fav.items) expect(CATALOG_BY_ID.get(i.id)!.relevance['doomsday'] === undefined && i.kind !== 'prerequisite').toBe(false);
    expect(violations(fav, hours(10))).toEqual([]);
    expect(base.items.length).toBeGreaterThan(0);
  });
  it('stays fast on a catalog four times larger (508 titles)', () => {
    const big: ContentItem[] = [];
    for (let c = 0; c < 4; c++) {
      const s = c === 0 ? '' : `~${c}`;
      for (const it of CATALOG) big.push({ ...it, id: it.id + s, prerequisiteIds: it.prerequisiteIds.map((p) => p + s), softPrerequisiteIds: (it.softPrerequisiteIds ?? []).map((p) => p + s), ...(it.seriesId ? { seriesId: it.seriesId + s } : {}) });
    }
    const t = Date.now();
    const p = generatePlan(big, input({ minutesPerDay: 18000, preference: 'completionist' }));
    expect(Date.now() - t).toBeLessThan(3000);
    expect(p.items.length).toBeGreaterThan(50);
  });
});

// ---------- 5. KNOWN DEFECTS (it.fails: green while broken, red once fixed) ----------
describe('KNOWN DEFECTS: change it.fails to it when fixed', () => {
  it('D1 quick budgets with splitting enabled include Avengers', () => {
    // Quick budgets enable splitting in the UI.
    for (const [days, h] of [[5, 1], [5, 2], [10, 2], [10, 3]] as const) {
      const got = ids(plan({ totalDays: days, minutesPerDay: h * 60, allowSplitAcrossDays: true }));
      expect(got).toContain('the-avengers-2012');
    }
  });
  it('D2 when no title fits the daily limit the plan carries one clear top-level hint about splitting', () => {
    const p = plan({ totalDays: 30, minutesPerDay: 30, allowSplitAcrossDays: false });
    expect(p.warnings.some((w) => /next day|split|daily limit/i.test(w))).toBe(true);
  });
  it('D3 skipped titles can be excluded from plans (planner input has no excludedIds yet)', () => {
    const o = hours(30, { excludedIds: ['falcon-winter-soldier-s1'] } as Partial<PlannerInput>);
    expect(ids(generatePlan(CATALOG, o))).not.toContain('falcon-winter-soldier-s1');
  });
  it('D4 partially watched seasons: only the remaining episodes are scheduled', () => {
    const o = hours(30, { episodesWatched: { 'loki-s1': [1, 2, 3] } } as Partial<PlannerInput>);
    const p = generatePlan(CATALOG, o);
    const loki = p.days.flatMap((d) => d.entries).filter((e) => e.itemId === 'loki-s1');
    expect(loki.map((e) => e.episode)).toEqual([4, 5, 6]);
  });
  it('D5 coverage reaches 100% when nothing watchable is left', () => {
    expect(plan(hours(10, { watchedIds: released.map((c) => c.id) })).coverage.percent).toBe(100);
  });
  it('D6 the spine (Avengers, Infinity War, Endgame) is included at every budget from 473 minutes up', () => {
    for (let m = 473; m <= 1500; m += 10) for (const id of SPINE) expect(ids(plan({ minutesPerDay: m }))).toContain(id);
  });
  it('D7 story order never contradicts the chronology list (soft prerequisite on an unplaced title)', () => {
    const p = generatePlan(CATALOG, input({ targetId: 'complete-mcu', targetItemId: undefined as never, minutesPerDay: 60000, preference: 'completionist', order: 'chronological' }));
    const rank = new Map(CHRONOLOGY.map((id, i) => [id, i]));
    const placed = ids(p).filter((id) => rank.has(id)).map((id) => rank.get(id)!);
    expect(placed).toEqual([...placed].sort((a, b) => a - b));
  });
  it('D8 a skipped title never claims "needs X min; Y min left" when X <= Y', () => {
    const p = plan({ totalDays: 4, minutesPerDay: 90, preference: 'essential', allowSplitAcrossDays: false });
    for (const s of p.skipped) {
      const m = s.detail.match(/Needs (\d+) min.*; (\d+) min left/);
      if (m) expect(Number(m[1])).toBeGreaterThan(Number(m[2]));
    }
  });
  it('D9 after Doomsday is released it becomes part of the Secret Wars roadmap', () => {
    const flipped = CATALOG.map((c) => (c.id === DOOMSDAY ? { ...c, releaseStatus: 'released' as const, runtimeMinutes: 165, runtimeConfidence: 'reported' as const } : c));
    const p = generatePlan(flipped, hours(20, { targetId: 'secret-wars', targetItemId: 'avengers-secret-wars-2027' }));
    expect(ids(p)).toContain(DOOMSDAY);
  });
  it('D11 NaN days or minutes give a finite budget of 0 (currently budgetMinutes is NaN)', () => {
    const p = plan({ totalDays: Number.NaN, minutesPerDay: 60 });
    expect(Number.isFinite(p.budgetMinutes)).toBe(true);
    expect(p.budgetMinutes).toBe(0);
  });
  it('D10 X2 requires the original X-Men unless already watched', () => {
    for (const h of [5, 10, 20, 30]) {
      const p = plan(hours(h, { watchedIds: presetWatched('mcu', CATALOG) }));
      const selected = ids(p);
      if (selected.includes('x2-2003')) {
        expect(selected).toContain('x-men-2000');
        expect(selected.indexOf('x-men-2000')).toBeLessThan(selected.indexOf('x2-2003'));
      }
    }
    expect(CATALOG_BY_ID.get('x2-2003')?.prerequisiteIds).toContain('x-men-2000');
  });
});
