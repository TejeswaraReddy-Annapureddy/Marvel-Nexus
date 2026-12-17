import { getRoadmap } from '../data/roadmaps';
import { CATALOG_BY_ID } from '../data';
import type { PlanResult } from '../types/planner';
import type { ProgressState } from '../types/progress';
import { emptyProgress, episodeNumbers, parseProgress, readProgress } from './progress';

export const PLAN_KEY = 'marvel-nexus:saved-plan:v1';
export const prefix = (uid: string) => `marvel-nexus:account:${uid}:`;
export const accountKey = (uid: string) => prefix(uid) + 'sync:v2';
export interface Saved { savedAt: string; title: string; plan: PlanResult }
export interface Data {
  progress: ProgressState;
  plan: Saved | null;
  planStamp: string;
  epoch: string;
}
export interface Cache { revision: string | null; base: Data; local: Data }
export interface Snapshot { owner: string; revision: string; data: Data }

function check(ok: unknown): asserts ok {
  if (!ok) throw Error('Invalid account data');
}
const str = (s: unknown) => typeof s === 'string' && s.length <= 4096;
const date = (s: string) => str(s) && /^\d{4}-\d{2}-\d{2}T/.test(s) && Number.isFinite(Date.parse(s));
const positive = (n: number) => Number.isSafeInteger(n) && n > 0;
const strings = (a: string[]) => Array.isArray(a) && a.every(str);
const id = (s: string) => str(s) && CATALOG_BY_ID.has(s);
const list = <T>(a: T[], valid: (x: T) => boolean) => Array.isArray(a) && a.every(valid);

export function validatePlan(value: unknown): Saved | null {
  if (value === null) return null;
  const s = value as Saved;
  check(date(s.savedAt) && str(s.title) && JSON.stringify(s).length <= 400000);
  const p = s.plan;
  check(str(p.algorithm) && strings(p.warnings) && list(p.approximateIds, id));
  check([p.budgetMinutes,p.scheduledMinutes,p.remainingMinutes,p.coverage.percent,
    p.coverage.essentialCovered,p.coverage.essentialTotal].every(n => Number.isFinite(n) && n >= 0)
    && p.coverage.percent <= 100);
  check(list(p.items, i => id(i.id) && str(i.title) && positive(i.minutes) && str(i.reason)
    && ['direct','prerequisite','rewatch'].includes(i.kind)
    && ['essential','recommended','optional'].includes(i.priority)
    && (i.boosted === undefined || typeof i.boosted === 'boolean')));
  check(list(p.skipped, i => id(i.id) && str(i.title) && str(i.code) && str(i.detail)));
  check(list(p.incompleteSeries, i => str(i.seriesId) && strings(i.scheduled) && strings(i.missing)));
  check(list(p.days, d => positive(d.day) && Number.isFinite(d.minutes) && d.minutes >= 0
    && list(d.entries, e => id(e.itemId) && str(e.title) && positive(e.minutes)
      && (e.episode === undefined || episodeNumbers(CATALOG_BY_ID.get(e.itemId)!).includes(e.episode))
      && (e.part === undefined || (positive(e.part.index) && positive(e.part.of) && e.part.index <= e.part.of)))));
  if (p.schedule !== undefined) {
    const {mode,days,minutes,roadmapId} = p.schedule;
    check((mode === 'whole' || mode === 'strict') && positive(days) && days <= 3650
      && positive(minutes) && minutes <= 1440 && !!getRoadmap(roadmapId)
      && days * minutes === p.budgetMinutes && p.days.length <= days
      && p.days.every((d,i)=>d.day === i+1 && (mode !== 'strict' || d.minutes <= minutes)
        && d.entries.reduce((sum,e)=>sum+e.minutes,0) === d.minutes)
      && p.days.reduce((sum,d)=>sum+d.minutes,0) === p.scheduledMinutes
      && p.scheduledMinutes+p.remainingMinutes === p.budgetMinutes);
  }
  return s;
}

export function validateData(d: Data): Data {
  check(str(d.epoch) && str(d.planStamp));
  const progress = parseProgress(JSON.stringify(d.progress));
  for (const [key,e] of Object.entries(d.progress.entries)) {
    check(id(key) && date(e.updatedAt));
    progress.entries[key]!.updatedAt = new Date(e.updatedAt).toISOString();
    if (e.episodesWatched !== undefined) {
      const valid = episodeNumbers(CATALOG_BY_ID.get(key)!);
      check(list(e.episodesWatched, n => valid.includes(n))
        && new Set(e.episodesWatched).size === e.episodesWatched.length
        && (!e.episodesWatched.length || ['watching','watched'].includes(e.status)));
      if (!e.episodesWatched.length) delete progress.entries[key]!.episodesWatched;
    }
  }
  return { progress, plan: validatePlan(d.plan), planStamp: d.planStamp, epoch: d.epoch };
}

export function snapshot(uid: string, raw: unknown): Snapshot {
  const s = raw as Snapshot;
  check(s.owner === uid && str(s.revision) && !!s.revision);
  return { owner: uid, revision: s.revision, data: validateData(s.data) };
}
export function readCache(storage: Pick<Storage,'getItem'>, uid: string): Cache {
  const raw = storage.getItem(accountKey(uid));
  if (raw !== null) {
    const c: Cache & {owner:string} = JSON.parse(raw);
    check(c.owner === uid);
    check(c.revision === null || (str(c.revision) && !!c.revision));
    return { revision: c.revision, local: validateData(c.local), base: validateData(c.base) };
  }
  const legacy = readProgress({ getItem: k => storage.getItem(prefix(uid)+k) });
  check(legacy.healthy);
  const base = { progress: emptyProgress(), plan: null, planStamp: '', epoch: '' };
  return { revision: null, base, local: validateData({ ...base, progress: legacy.state }) };
}

export function writeCache(storage: Pick<Storage,'setItem'>, uid: string, cache: Cache): Cache {
  check(cache.revision === null || (str(cache.revision) && !!cache.revision));
  const next = {
    revision: cache.revision,
    base: validateData(cache.base),
    local: validateData(cache.local),
  };
  storage.setItem(accountKey(uid), JSON.stringify({ owner: uid, ...next }));
  return next;
}

// JSONB reorders keys. Never use wall clocks or JSON property order to choose a winner.
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  return Object.keys(a).length === Object.keys(b).length
    && Object.entries(a).every(([k,v]) => Object.hasOwn(b,k) && same(v,Reflect.get(b,k)));
}

export function reconcile(cache: Cache, remote: Data, choice?: 'local'|'cloud') {
  const { base, local } = cache;
  const conflicts: string[] = [];
  function pick<T>(key: string, before: T, here: T, there: T): T {
    if (same(here,before)) return there;
    if (same(there,before) || same(here,there)) return here;
    conflicts.push(key);
    return choice === 'cloud' ? there : here;
  }
  const history = (d: Data) => ({ epoch:d.epoch, progress:d.progress });
  const plan = (d: Data) => ({ plan:d.plan, planStamp:d.planStamp });
  let result;
  if (local.epoch !== base.epoch || remote.epoch !== base.epoch) {
    result = pick('reset or import',history(base),history(local),history(remote));
  } else {
    const [a,b,c] = [base.progress.entries,local.progress.entries,remote.progress.entries] as const;
    const progress = emptyProgress();
    for (const key of new Set([...Object.keys(a),...Object.keys(b),...Object.keys(c)])) {
      const entry = pick(key,a[key],b[key],c[key]);
      if (entry) progress.entries[key] = entry;
    }
    result = { epoch: local.epoch, progress };
  }
  return { conflicts, data: { ...result, ...pick('saved plan',plan(base),plan(local),plan(remote)) } };
}

export type RequestSync = (uid: string, revision: string|null, data: Data|null) => Promise<unknown>;
export async function exchange(uid: string, cache: Cache, request: RequestSync) {
  const pending = !same(cache.local,cache.base);
  const submitted = pending && cache.revision ? cache.local : null;
  const raw = await request(uid,cache.revision,submitted);
  if (raw && typeof raw === 'object' && 'unchanged' in raw) {
    const r = raw as Partial<Snapshot> & { unchanged:unknown };
    check(!pending && cache.revision && r.unchanged === true && r.owner === uid && r.revision === cache.revision);
    return { conflicts:[], reply:{owner:uid,revision:cache.revision,data:cache.base}, cache };
  }
  const reply = snapshot(uid,raw);
  const { conflicts, data } = reconcile(cache,reply.data);
  if (conflicts.length) return { conflicts, reply, cache };
  return { conflicts, reply, cache: { revision:reply.revision, base:reply.data, local:data } };
}
