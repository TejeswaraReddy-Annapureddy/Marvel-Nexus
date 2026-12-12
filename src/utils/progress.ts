import type { ContentItem } from '../types/content';
import type { ProgressEntry, ProgressState, WatchStatus } from '../types/progress';
import { itemMinutes } from '../algorithms/packer';

export const STORAGE_KEY = 'marvel-nexus:progress:v1';
export const WATCH_STATUSES: WatchStatus[] = ['unwatched', 'watching', 'watched', 'skipped', 'want-to-watch'];
export const STATUS_LABEL: Record<WatchStatus, string> = {
  unwatched: 'Unwatched',
  watching: 'Watching',
  watched: 'Watched',
  skipped: 'Skipped',
  'want-to-watch': 'Want to watch',
};

export const emptyProgress = (): ProgressState => ({ schemaVersion: 1, entries: {} });

export function statusOf(state: ProgressState, id: string): WatchStatus {
  return state.entries[id]?.status ?? 'unwatched';
}

export function setStatus(state: ProgressState, id: string, status: WatchStatus, now = new Date()): ProgressState {
  return setMany(state, [id], status, now);
}

export function setMany(state: ProgressState, ids: readonly string[], status: WatchStatus, now = new Date()): ProgressState {
  const entries = { ...state.entries };
  for (const id of ids) {
    if (status === 'unwatched') delete entries[id];
    else entries[id] = { ...entries[id], status, updatedAt: now.toISOString() };
  }
  return { ...state, entries };
}

export function watchedIds(state: ProgressState): string[] {
  return Object.keys(state.entries).filter((id) => state.entries[id]!.status === 'watched');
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
  if (typeof obj.entries !== 'object' || obj.entries === null) throw new Error('Progress file has no entries.');
  const entries: Record<string, ProgressEntry> = {};
  for (const [id, value] of Object.entries(obj.entries as Record<string, unknown>)) {
    const e = value as Partial<ProgressEntry> | null;
    if (!e || !WATCH_STATUSES.includes(e.status as WatchStatus) || typeof e.updatedAt !== 'string') {
      throw new Error(`Entry "${id}" is invalid.`);
    }
    entries[id] = {
      status: e.status as WatchStatus,
      updatedAt: e.updatedAt,
      ...(Array.isArray(e.episodesWatched) ? { episodesWatched: e.episodesWatched.filter((n) => Number.isInteger(n)) } : {}),
    };
  }
  return { schemaVersion: 1, entries };
}

type ReadStore = Pick<Storage, 'getItem'>;
type WriteStore = Pick<Storage, 'setItem'>;

export function loadProgress(storage: ReadStore | null): ProgressState {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    return raw ? parseProgress(raw) : emptyProgress();
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(storage: WriteStore | null, state: ProgressState): boolean {
  try {
    storage?.setItem(STORAGE_KEY, serializeProgress(state));
    return storage !== null;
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
    } else if (status !== 'skipped') {
      remainingMinutes += mins;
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
