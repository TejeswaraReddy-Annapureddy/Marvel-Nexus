import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID } from '../data';
import { CONTENT } from '../data/content';
import {
  toggleEpisode, watchedEpisodes, computeStats, emptyProgress, loadProgress, parseProgress, recentlyWatched, saveProgress,
  serializeProgress, setMany, setStatus, statusOf, STORAGE_KEY, BACKUP_KEY, RECOVERY_KEY, readProgress,
} from '../utils/progress';

const t = (s: string) => new Date(s);

describe('progress', () => {
  it('sets and clears status', () => {
    let s = setStatus(emptyProgress(), 'iron-man-2008', 'watched', t('2026-01-01T00:00:00Z'));
    expect(statusOf(s, 'iron-man-2008')).toBe('watched');
    s = setStatus(s, 'iron-man-2008', 'unwatched');
    expect(statusOf(s, 'iron-man-2008')).toBe('unwatched');
    expect(Object.keys(s.entries)).toHaveLength(0);
  });

  it('does not mutate the previous state', () => {
    const a = emptyProgress();
    setStatus(a, 'x', 'watched');
    expect(Object.keys(a.entries)).toHaveLength(0);
  });

  it('computes stats on released titles only and excludes skipped from remaining', () => {
    const released = CONTENT.filter((c) => c.releaseStatus === 'released');
    let s = setStatus(emptyProgress(), 'iron-man-2008', 'watched');
    s = setStatus(s, 'thor-2011', 'skipped');
    const st = computeStats(s, CONTENT);
    expect(st.releasedTotal).toBe(released.length);
    expect(st.watched).toBe(1);
    expect(st.watchedMinutes).toBe(126);
    const total = released.reduce((a, c) => a + (c.runtimeMinutes ?? 0), 0);
    expect(st.remainingMinutes).toBe(total - 126 - 115);
  });

  it('round-trips through JSON and rejects bad input', () => {
    const s = setMany(emptyProgress(), ['a', 'b'], 'watching', t('2026-01-01T00:00:00Z'));
    expect(parseProgress(serializeProgress(s))).toEqual(s);
    expect(() => parseProgress('nope')).toThrow();
    expect(() => parseProgress('{"schemaVersion":2,"entries":{}}')).toThrow();
    expect(() => parseProgress('{"schemaVersion":1,"entries":{"a":{"status":"bogus","updatedAt":"x"}}}')).toThrow();
  });

  it('survives storage failures and corrupt data', () => {
    expect(loadProgress(null)).toEqual(emptyProgress());
    expect(loadProgress({ getItem: () => '{broken' })).toEqual(emptyProgress());
    expect(saveProgress({ setItem: () => { throw new Error('quota'); } }, emptyProgress())).toBe(false);
    const mem = new Map<string, string>();
    const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    const s = setStatus(emptyProgress(), 'thor-2011', 'watched');
    expect(saveProgress(store, s)).toBe(true);
    expect(mem.has(STORAGE_KEY)).toBe(true);
    expect(loadProgress(store)).toEqual(s);
  });

  it('orders recently watched newest first', () => {
    let s = setStatus(emptyProgress(), 'iron-man-2008', 'watched', t('2026-01-01T00:00:00Z'));
    s = setStatus(s, 'thor-2011', 'watched', t('2026-02-01T00:00:00Z'));
    expect(recentlyWatched(s, CONTENT, 5).map((c) => c.id)).toEqual(['thor-2011', 'iron-man-2008']);
  });
});

describe('safe progress persistence', () => {
  const memory = () => {
    const values = new Map<string, string>();
    return { getItem: (k: string) => values.get(k) ?? null, setItem: (k: string, v: string) => void values.set(k, v) };
  };
  it('backs up successful writes and recovers a corrupt primary without overwriting it', () => {
    const store = memory();
    const state = setStatus(emptyProgress(), 'iron-man-2008', 'watched');
    expect(saveProgress(store, state)).toBe(true);
    expect(store.getItem(BACKUP_KEY)).toBe(serializeProgress(state));
    store.setItem(STORAGE_KEY, '{broken');
    expect(readProgress(store)).toEqual({ state, healthy: false });
    expect(saveProgress(store, emptyProgress())).toBe(false);
    expect(store.getItem(STORAGE_KEY)).toBe('{broken');
    expect(saveProgress(store, state, true)).toBe(true);
    expect(store.getItem(RECOVERY_KEY)).toBe('{broken');
    expect(readProgress(store)).toEqual({ state, healthy: true });
  });
  it('protects unsupported schema versions', () => {
    const store = memory();
    const raw = '{"schemaVersion":2,"entries":{}}';
    store.setItem(STORAGE_KEY, raw);
    expect(saveProgress(store, emptyProgress())).toBe(false);
    expect(store.getItem(STORAGE_KEY)).toBe(raw);
  });
  it('rejects arrays, invalid timestamps and prototype keys', () => {
    expect(() => parseProgress('{"schemaVersion":1,"entries":[]}')).toThrow();
    expect(() => parseProgress('{"schemaVersion":1,"entries":{"a":{"status":"watched","updatedAt":"bad"}}}')).toThrow();
    expect(() => parseProgress('{"schemaVersion":1,"entries":{"__proto__":{"status":"watched","updatedAt":"2026-01-01"}}}')).toThrow();
  });
  it('normalizes episode numbers', () => {
    const state = parseProgress('{"schemaVersion":1,"entries":{"a":{"status":"watching","updatedAt":"2026-01-01","episodesWatched":[3,1,3,0,-1,1.5]}}}');
    expect(state.entries.a?.episodesWatched).toEqual([1,3]);
  });
  it('does not claim persistence when storage is unavailable', () => {
    expect(readProgress(null).healthy).toBe(false);
    expect(saveProgress(null, emptyProgress())).toBe(false);
  });
});

describe('episode progress', () => {
  const loki = CATALOG_BY_ID.get('loki-s1')!;
  it('tracks partial episodes and round trips without a schema change', () => {
    const state = toggleEpisode(emptyProgress(), loki, 1);
    expect(statusOf(state, loki.id)).toBe('watching');
    expect(watchedEpisodes(state, loki)).toEqual([1]);
    expect(parseProgress(serializeProgress(state))).toEqual(state);
    const stats = computeStats(state, [loki]);
    expect(stats.watchedMinutes).toBeGreaterThan(0);
    expect(stats.watchedMinutes + stats.remainingMinutes).toBe(computeStats(emptyProgress(), [loki]).remainingMinutes);
  });
  it('completes and reopens a season', () => {
    let state = emptyProgress();
    for (let n = 1; n <= 6; n++) state = toggleEpisode(state, loki, n);
    expect(statusOf(state, loki.id)).toBe('watched');
    state = toggleEpisode(state, loki, 3);
    expect(statusOf(state, loki.id)).toBe('watching');
    expect(watchedEpisodes(state, loki)).toEqual([1,2,4,5,6]);
    expect(watchedEpisodes(setStatus(state,loki.id,'unwatched'),loki)).toEqual([]);
  });
  it('ignores invalid episode numbers', () => {
    const state = emptyProgress();
    expect(toggleEpisode(state,loki,0)).toBe(state);
    expect(toggleEpisode(state,loki,7)).toBe(state);
  });
});
