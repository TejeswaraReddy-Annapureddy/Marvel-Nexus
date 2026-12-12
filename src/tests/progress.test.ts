import { describe, expect, it } from 'vitest';
import { CONTENT } from '../data/content';
import {
  computeStats, emptyProgress, loadProgress, parseProgress, recentlyWatched, saveProgress,
  serializeProgress, setMany, setStatus, statusOf, STORAGE_KEY,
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
