import { CATALOG_BY_ID } from '../data';
import { EVENT_DATES } from '../data/events';
import { isRegion, regionalRelease, REGION_KEY, zonedMidnight } from '../data/regions';
import type { ContentItem } from '../types/content';
import type { ProgressEntry, ProgressState, WatchStatus } from '../types/progress';
import { itemMinutes, unitsOf } from '../algorithms/packer';

export const STORAGE_KEY = 'marvel-nexus:progress:v1';
export const BACKUP_KEY = 'marvel-nexus:progress:backup:v1';
export const RECOVERY_KEY = 'marvel-nexus:progress:recovery:v1';
export const WATCH_STATUSES: WatchStatus[] = ['unwatched', 'watching', 'watched', 'skipped', 'want-to-watch'];
export const STATUS_LABEL: Record<WatchStatus, string> = {
  unwatched: 'Unwatched',
  watching: 'Watching',
  watched: 'Watched',
  skipped: 'Skipped',
  'want-to-watch': 'Want to watch',
};

export const emptyProgress = (): ProgressState => ({ schemaVersion: 1, entries: {} });

// A scheduled premiere alone never unlocks tracking. Require editorial release
// confirmation and, for regional events, the local public release window.
export function canTrack(item: ContentItem | undefined, at = Date.now()) {
  if (!item) return true;
  if (item.releaseStatus !== 'released') return false;
  if (!EVENT_DATES[item.id]) return true;
  let preference: unknown;
  try { preference = localStorage.getItem(REGION_KEY); } catch { /* default region */ }
  const { date, zone } = regionalRelease(item.id, item.releaseDate, isRegion(preference) ? preference : 'IN');
  return !!date && at >= zonedMidnight(date, zone);
}

export function allowedStatus(id: string, status: WatchStatus) {
  return (status !== 'watched' && status !== 'watching') || canTrack(CATALOG_BY_ID.get(id));
}

export function statusOf(state: ProgressState, id: string): WatchStatus {
  const entry = state.entries[id];
  if (!entry || !allowedStatus(id, entry.status)) return 'unwatched';
  if ((entry.status === 'watched' || entry.status === 'watching') &&
      EVENT_DATES[id] && !canTrack(CATALOG_BY_ID.get(id), Date.parse(entry.updatedAt))) return 'unwatched';
  return entry.status;
}

export function setStatus(state: ProgressState, id: string, status: WatchStatus, now = new Date()): ProgressState {
  return setMany(state, [id], status, now);
}

export function setMany(state: ProgressState, ids: readonly string[], status: WatchStatus, now = new Date()): ProgressState {
  const entries = { ...state.entries };
  for (const id of ids) {
    if (!allowedStatus(id, status)) continue;
    if (status === 'unwatched') delete entries[id];
    else entries[id] = { ...(status === 'watching' ? entries[id] : {}), status, updatedAt: now.toISOString() };
  }
  return { ...state, entries };
}

/** Episode numbers are derived from the curated season, not remote metadata. */
export function episodeNumbers(item: ContentItem): number[] {
  if (item.contentType !== 'season' || item.releaseStatus !== 'released') return [];
  const count = item.episodeRuntimes?.length || item.episodeCount || 0;
  return Number.isSafeInteger(count) && count > 0 ? Array.from({ length: count }, (_, i) => i + 1) : [];
}

export function watchedEpisodes(state: ProgressState, item: ContentItem): number[] {
  const numbers = episodeNumbers(item);
  const entry = state.entries[item.id];
  return entry?.status === 'watched' ? numbers : numbers.filter(n => entry?.episodesWatched?.includes(n));
}

export function toggleEpisode(state: ProgressState, item: ContentItem, episode: number, now = new Date()): ProgressState {
  const numbers = episodeNumbers(item);
  if (!numbers.includes(episode)) return state;
  const seen = new Set(watchedEpisodes(state, item));
  if (seen.has(episode)) seen.delete(episode); else seen.add(episode);
  if (!seen.size) return setStatus(state, item.id, 'unwatched', now);
  return { ...state, entries: { ...state.entries, [item.id]: {
    status: seen.size === numbers.length ? 'watched' : 'watching',
    updatedAt: now.toISOString(), episodesWatched: [...seen].sort((a,b) => a-b),
  } } };
}

export function watchedIds(state: ProgressState): string[] {
  return Object.keys(state.entries).filter((id) => statusOf(state,id) === 'watched');
}

export function serializeProgress(state: ProgressState): string {
  return JSON.stringify(state, null, 2);
}

/** Validates imported JSON. Throws an Error with a readable message on bad input. */
export function parseProgress(json: string): ProgressState {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new Error('That file is not valid JSON.');
  }
  if (typeof raw !== 'object' || raw === null) throw new Error('Progress file must contain an object.');
  const obj = raw as { schemaVersion?: unknown; entries?: unknown };
  if (obj.schemaVersion !== 1) throw new Error('Unsupported progress file version.');
  if (typeof obj.entries !== 'object' || obj.entries === null || Array.isArray(obj.entries)) throw new Error('Progress file has no entries.');
  const entries: Record<string, ProgressEntry> = {};
  for (const [id, value] of Object.entries(obj.entries as Record<string, unknown>)) {
    if (['__proto__', 'constructor', 'prototype'].includes(id)) throw new Error('Invalid content ID.');
    const e = value as Partial<ProgressEntry> | null;
    if (!e || !WATCH_STATUSES.includes(e.status as WatchStatus) || typeof e.updatedAt !== 'string' || !Number.isFinite(Date.parse(e.updatedAt))) {
      throw new Error(`Entry "${id}" is invalid.`);
    }
    entries[id] = {
      status: e.status as WatchStatus,
      updatedAt: e.updatedAt,
      ...(Array.isArray(e.episodesWatched) ? { episodesWatched: [...new Set(e.episodesWatched.filter((n) => Number.isInteger(n) && n > 0))].sort((a, b) => a - b) } : {}),
    };
  }
  return { schemaVersion: 1, entries };
}

type ReadStore = Pick<Storage, 'getItem'>;
type WriteStore = Pick<Storage, 'setItem'>;

export interface ProgressSnapshot {
  state: ProgressState;
  healthy: boolean;
}

export function readProgress(storage: ReadStore | null): ProgressSnapshot {
  if (!storage) return { state: emptyProgress(), healthy: false };
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) {
      const backup = storage.getItem(BACKUP_KEY);
      return backup === null
        ? { state: emptyProgress(), healthy: true }
        : { state: parseProgress(backup), healthy: false };
    }
    return { state: parseProgress(raw), healthy: true };
  } catch {
    try {
      const backup = storage.getItem(BACKUP_KEY);
      if (backup !== null) return { state: parseProgress(backup), healthy: false };
    } catch { /* Preserve unreadable storage. */ }
    return { state: emptyProgress(), healthy: false };
  }
}

export function loadProgress(storage: ReadStore | null): ProgressState {
  return readProgress(storage).state;
}

/** Explicit replacement may repair a corrupt primary, but only after preserving its raw value. */
export function saveProgress(storage: WriteStore & Partial<ReadStore> | null, state: ProgressState, replace = false): boolean {
  if (!storage) return false;
  try {
    const json = serializeProgress(state);
    parseProgress(json);
    if (storage.getItem) {
      const raw = storage.getItem(STORAGE_KEY);
      const snapshot = readProgress({ getItem: (key) => storage.getItem!(key) });
      if (!snapshot.healthy) {
        if (!replace) return false;
        if (raw !== null) storage.setItem(RECOVERY_KEY, raw);
      }
    }
    storage.setItem(STORAGE_KEY, json);
    // Primary is authoritative. A failed redundant backup must not undo a successful write.
    try { storage.setItem(BACKUP_KEY, json); } catch { /* Best effort. */ }
    return true;
  } catch {
    return false;
  }
}

export interface ProgressStats {
  releasedTotal: number;
  watched: number;
  percent: number;
  watchedMinutes: number;
  remainingMinutes: number;
}

/** Counts only released titles. Skipped titles are excluded from remaining time. Unknown runtimes add 0 minutes. */
export function computeStats(state: ProgressState, items: readonly ContentItem[]): ProgressStats {
  const released = items.filter((i) => i.releaseStatus === 'released');
  let watched = 0;
  let watchedMinutes = 0;
  let remainingMinutes = 0;
  for (const it of released) {
    const status = statusOf(state, it.id);
    const mins = itemMinutes(it) ?? 0;
    if (status === 'watched') {
      watched++;
      watchedMinutes += mins;
    } else {
      const seen = watchedEpisodes(state, it);
      const partial = unitsOf(it).filter(u => u.episode !== undefined && seen.includes(u.episode)).reduce((sum,u) => sum + u.minutes, 0);
      watchedMinutes += partial;
      if (status !== 'skipped') remainingMinutes += Math.max(0, mins - partial);
    }
  }
  return {
    releasedTotal: released.length,
    watched,
    percent: released.length === 0 ? 0 : Math.round((watched / released.length) * 100),
    watchedMinutes,
    remainingMinutes,
  };
}

export function idsWithStatus(state: ProgressState, status: WatchStatus, items: readonly ContentItem[]): ContentItem[] {
  return items.filter((i) => statusOf(state, i.id) === status);
}

export function recentlyWatched(state: ProgressState, items: readonly ContentItem[], limit: number): ContentItem[] {
  return idsWithStatus(state, 'watched', items)
    .sort((a, b) => state.entries[b.id]!.updatedAt.localeCompare(state.entries[a.id]!.updatedAt))
    .slice(0, limit);
}
