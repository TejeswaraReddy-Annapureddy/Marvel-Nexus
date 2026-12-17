/**
 * Browser-service regression tests for src/services/tmdb.ts.
 * Place at: src/tests/tmdb-service.test.ts
 *
 * - Uses only vitest built-ins (describe/it/expect/vi.resetModules). No jsdom, no Testing Library.
 * - The vitest environment stays "node": each scenario installs a fake `window` with in-memory storages.
 * - Every test imports a FRESH copy of the service so its module-level maps (in-flight and detail caches)
 *   cannot leak between tests.
 * - Cases marked CHARACTERIZATION pin down current behaviour that the review recommends changing.
 *   When you apply the fix, flip the assertion (the comment says how).
 */
import { describe, expect, it, vi } from 'vitest';
import type { ChunkResponse, DetailResponse, TitleMeta } from '../types/tmdb';

// ---------- fakes ----------
class FakeStorage {
  map = new Map<string, string>();
  throwOnGet = false;
  throwOnSet = false;
  getItem(k: string): string | null { if (this.throwOnGet) throw new Error('blocked'); return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { if (this.throwOnSet) throw new Error('quota'); this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}

const HOUR = 3600_000;
const DAY = 24 * HOUR;

function setup(opts: { noWindow?: boolean } = {}) {
  const local = new FakeStorage();
  const session = new FakeStorage();
  if (opts.noWindow) Reflect.deleteProperty(globalThis, 'window');
  else Reflect.set(globalThis, 'window', { localStorage: local, sessionStorage: session });
  const realNow = Date.now;
  let clock = 1_800_000_000_000;
  Object.defineProperty(Date, 'now', { configurable: true, writable: true, value: () => clock });
  return {
    local, session,
    advance(ms: number) { clock += ms; },
    get now() { return clock; },
    teardown() {
      Reflect.deleteProperty(globalThis, 'window');
      Object.defineProperty(Date, 'now', { configurable: true, writable: true, value: realNow });
    },
  };
}

async function fresh() {
  vi.resetModules();
  const svc = await import('../services/tmdb');
  const ids = await import('../data/tmdb-ids');
  return { ...svc, ...ids };
}

type Ids = Awaited<ReturnType<typeof fresh>>;

function meta(ids: Ids, id: string, status: TitleMeta['status'] = 'ok'): TitleMeta {
  const ref = ids.TMDB_REFS[id]!;
  return {
    id, status, tmdbId: ref.tmdbId, kind: ref.kind,
    ...(status === 'ok' ? { title: ref.title, posterPath: '/abcde12345.jpg', backdropPath: '/fghij67890.jpg', overview: 'x', releaseDate: `${ref.year}-01-01`, runtimeMinutes: 100 } : {}),
  };
}

function chunkBody(ids: Ids, n: number, patch: Partial<ChunkResponse> = {}, statuses: Record<string, TitleMeta['status']> = {}): ChunkResponse {
  const items: Record<string, TitleMeta> = {};
  for (const id of ids.chunkIds(n)) items[id] = meta(ids, id, statuses[id] ?? 'ok');
  return { available: true, chunk: n, chunks: ids.CHUNK_COUNT, items, ...patch };
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

/** Scripted fetch. Each call consumes the next responder (the last one repeats). `gate` holds responses until released. */
function scriptedFetch(...responders: Array<(url: string) => Response | Promise<Response>>) {
  const calls: string[] = [];
  let release: () => void = () => {};
  const gate = new Promise<void>((r) => { release = r; });
  let gated = false;
  const impl = (async (url: string) => {
    calls.push(String(url));
    const r = responders[Math.min(calls.length - 1, responders.length - 1)]!;
    if (gated) await gate;
    return r(String(url));
  }) as unknown as typeof fetch;
  return { impl, calls, hold() { gated = true; }, release };
}

const scenario = (name: string, run: (env: ReturnType<typeof setup>, s: Ids) => Promise<void>, opts: { noWindow?: boolean } = {}) =>
  it(name, async () => {
    const env = setup(opts);
    try { await run(env, await fresh()); } finally { env.teardown(); }
  });

const cacheKey = (s: Ids, n: number) => `marvel-nexus:tmdb:v3:${s.TMDB_CACHE_VERSION}:chunk:${n}`;
const offKey = (s: Ids) => `marvel-nexus:tmdb:v3:${s.TMDB_CACHE_VERSION}:off`;

// ---------- loadChunk ----------
describe('loadChunk: requests and validation', () => {
  scenario('builds a versioned URL and returns validated data', async (_env, s) => {
    const f = scriptedFetch(() => json(chunkBody(s, 0)));
    const res = await s.loadChunk(0, f.impl);
    expect(res?.chunk).toBe(0);
    expect(f.calls).toEqual([`/api/titles?chunk=0&v=${s.TMDB_CACHE_VERSION}`]);
  });

  scenario('rejects invalid chunk numbers without touching the network', async (_env, s) => {
    const f = scriptedFetch(() => json({}));
    for (const bad of [-1, 1.5, Number.NaN, s.CHUNK_COUNT, 9999]) expect(await s.loadChunk(bad, f.impl)).toBeNull();
    expect(f.calls).toHaveLength(0);
  });

  scenario('rejects malformed or mismatched responses and never caches them', async (env, s) => {
    const good = chunkBody(s, 2);
    const first = s.chunkIds(2)[0]!;
    const cases: Array<[string, Response]> = [
      ['available:false', json({ ...good, available: false })],
      ['wrong chunk number', json({ ...good, chunk: 5 })],
      ['wrong chunk count', json({ ...good, chunks: s.CHUNK_COUNT + 1 })],
      ['missing items', json({ ...good, items: {} })],
      ['item id mismatch', json({ ...good, items: { ...good.items, [first]: { ...good.items[first]!, id: 'other' } } })],
      ['tmdbId mismatch', json({ ...good, items: { ...good.items, [first]: { ...good.items[first]!, tmdbId: 1 } } })],
      ['unknown status', json({ ...good, items: { ...good.items, [first]: { ...good.items[first]!, status: 'weird' } } })],
      ['not json', new Response('<html>oops</html>', { status: 200 })],
      ['http 500', json({}, 500)],
      ['http 429', json({}, 429)],
    ];
    for (const [label, response] of cases) {
      const f = scriptedFetch(() => response.clone());
      expect(await s.loadChunk(2, f.impl), label).toBeNull();
      expect(env.local.map.has(cacheKey(s, 2)), `${label} must not be cached`).toBe(false);
    }
  });

  scenario('a network rejection resolves to null and does not poison later calls', async (_env, s) => {
    const boom = scriptedFetch(() => { throw new Error('offline'); });
    expect(await s.loadChunk(0, boom.impl)).toBeNull();
    const ok = scriptedFetch(() => json(chunkBody(s, 0)));
    expect((await s.loadChunk(0, ok.impl))?.chunk).toBe(0); // in-flight entry was cleaned up
    expect(ok.calls).toHaveLength(1);
  });
});

describe('loadChunk: deduplication and cache', () => {
  scenario('concurrent calls for one chunk share a single request', async (_env, s) => {
    const f = scriptedFetch(() => json(chunkBody(s, 1)));
    f.hold();
    const a = s.loadChunk(1, f.impl);
    const b = s.loadChunk(1, f.impl);
    f.release();
    const [ra, rb] = await Promise.all([a, b]);
    expect(f.calls).toHaveLength(1);
    expect(ra).toBe(rb);
  });

  scenario('different chunks load independently and in parallel', async (_env, s) => {
    const f = scriptedFetch((url) => json(chunkBody(s, Number(new URL(url, 'http://x').searchParams.get('chunk')))));
    const [a, b] = await Promise.all([s.loadChunk(0, f.impl), s.loadChunk(1, f.impl)]);
    expect(a?.chunk).toBe(0);
    expect(b?.chunk).toBe(1);
    expect(f.calls).toHaveLength(2);
  });

  scenario('a complete chunk is cached in localStorage and reused without a request', async (env, s) => {
    const f = scriptedFetch(() => json(chunkBody(s, 3)));
    await s.loadChunk(3, f.impl);
    expect(env.local.map.has(cacheKey(s, 3))).toBe(true);
    const again = scriptedFetch(() => json({}, 500));
    expect((await s.loadChunk(3, again.impl))?.chunk).toBe(3);
    expect(again.calls).toHaveLength(0);
  });

  scenario('expires the cache after 24 hours and refetches', async (env, s) => {
    await s.loadChunk(3, scriptedFetch(() => json(chunkBody(s, 3))).impl);
    env.advance(DAY - HOUR);
    const still = scriptedFetch(() => json({}, 500));
    expect(await s.loadChunk(3, still.impl)).not.toBeNull();
    expect(still.calls).toHaveLength(0);
    env.advance(2 * HOUR);
    const refetch = scriptedFetch(() => json(chunkBody(s, 3)));
    await s.loadChunk(3, refetch.impl);
    expect(refetch.calls).toHaveLength(1);
  });

  scenario('rejects cache entries dated in the future (clock changes)', async (env, s) => {
    env.local.setItem(cacheKey(s, 4), JSON.stringify({ t: env.now + HOUR, d: chunkBody(s, 4) }));
    const f = scriptedFetch(() => json(chunkBody(s, 4)));
    await s.loadChunk(4, f.impl);
    expect(f.calls).toHaveLength(1);
  });

  scenario('recovers from corrupted JSON in the cache', async (env, s) => {
    env.local.setItem(cacheKey(s, 5), '{not json');
    const f = scriptedFetch(() => json(chunkBody(s, 5)));
    expect((await s.loadChunk(5, f.impl))?.chunk).toBe(5);
    expect(JSON.parse(env.local.map.get(cacheKey(s, 5))!).d.chunk).toBe(5); // overwritten with good data
  });

  scenario('discards structurally invalid cache entries and removes them', async (env, s) => {
    const bad = chunkBody(s, 6, { chunk: 7 });
    env.local.setItem(cacheKey(s, 6), JSON.stringify({ t: env.now, d: bad }));
    const f = scriptedFetch(() => json({}, 500)); // upstream down, so the removal is observable
    expect(await s.loadChunk(6, f.impl)).toBeNull();
    expect(env.local.map.has(cacheKey(s, 6))).toBe(false);
  });

  scenario('CHARACTERIZATION: a chunk with a transient error is returned but not cached', async (env, s) => {
    const id = s.chunkIds(8)[0]!;
    const f = scriptedFetch(() => json(chunkBody(s, 8, {}, { [id]: 'error' })));
    const res = await s.loadChunk(8, f.impl);
    expect(res?.items[id]?.status).toBe('error'); // usable by the UI
    expect(env.local.map.has(cacheKey(s, 8))).toBe(false); // correct: do not cache transient errors
  });

  scenario('CHARACTERIZATION: a chunk with a permanent mismatch is also not cached (see review, finding H3)', async (env, s) => {
    const id = s.chunkIds(9)[0]!;
    await s.loadChunk(9, scriptedFetch(() => json(chunkBody(s, 9, {}, { [id]: 'mismatch' }))).impl);
    // Current behaviour. After treating 'mismatch' as final, flip to: toBe(true)
    expect(env.local.map.has(cacheKey(s, 9))).toBe(false);
  });
});

describe('loadChunk: not-configured cooldown', () => {
  scenario('not-configured sets a 60 s cooldown that blocks every chunk', async (env, s) => {
    const off = scriptedFetch(() => json({ available: false, reason: 'not-configured', chunk: 0, chunks: s.CHUNK_COUNT, items: {} }));
    expect(await s.loadChunk(0, off.impl)).toBeNull();
    expect(env.session.map.has(offKey(s))).toBe(true);
    expect(s.isMarkedOff(env.now + 30_000)).toBe(true);

    const other = scriptedFetch(() => json(chunkBody(s, 1)));
    expect(await s.loadChunk(1, other.impl)).toBeNull();
    expect(other.calls).toHaveLength(0);

    env.advance(61_000);
    expect(s.isMarkedOff()).toBe(false);
    expect((await s.loadChunk(1, other.impl))?.chunk).toBe(1);
    expect(env.session.map.has(offKey(s))).toBe(false); // success clears the flag
  });

  scenario('upstream-error does NOT start the cooldown, so the next call retries', async (env, s) => {
    const f = scriptedFetch(() => json({ available: false, reason: 'upstream-error', chunk: 0, chunks: s.CHUNK_COUNT, items: {} }));
    expect(await s.loadChunk(0, f.impl)).toBeNull();
    expect(env.session.map.has(offKey(s))).toBe(false);
    await s.loadChunk(0, f.impl);
    expect(f.calls).toHaveLength(2);
  });

  scenario('ignores a cooldown timestamp from the future', async (env, s) => {
    env.session.setItem(offKey(s), String(env.now + DAY));
    expect(s.isMarkedOff()).toBe(false);
  });

  scenario('a cache hit still works during the cooldown', async (env, s) => {
    await s.loadChunk(2, scriptedFetch(() => json(chunkBody(s, 2))).impl);
    env.session.setItem(offKey(s), String(env.now));
    expect((await s.loadChunk(2, scriptedFetch(() => json({}, 500)).impl))?.chunk).toBe(2);
  });
});

describe('loadChunk: storage failures', () => {
  scenario('works when localStorage reads and writes throw', async (env, s) => {
    env.local.throwOnGet = true;
    env.local.throwOnSet = true;
    const f = scriptedFetch(() => json(chunkBody(s, 0)));
    expect((await s.loadChunk(0, f.impl))?.chunk).toBe(0);
  });

  scenario('works when sessionStorage throws (cooldown cannot be recorded)', async (env, s) => {
    env.session.throwOnGet = true;
    env.session.throwOnSet = true;
    const f = scriptedFetch(() => json({ available: false, reason: 'not-configured', chunk: 0, chunks: s.CHUNK_COUNT, items: {} }));
    expect(await s.loadChunk(0, f.impl)).toBeNull();
    expect(s.isMarkedOff()).toBe(false);
  });

  scenario('works when there is no window at all (SSR or blocked storage)', async (_env, s) => {
    const f = scriptedFetch(() => json(chunkBody(s, 0)));
    expect((await s.loadChunk(0, f.impl))?.chunk).toBe(0);
  }, { noWindow: true });
});

describe('loadChunk: independent recovery', () => {
  scenario('a failed chunk does not affect others and succeeds on a later retry', async (_env, s) => {
    const f = scriptedFetch((url) => {
      const n = Number(new URL(url, 'http://x').searchParams.get('chunk'));
      return n === 0 ? json({}, 503) : json(chunkBody(s, n));
    });
    expect(await s.loadChunk(0, f.impl)).toBeNull();
    expect((await s.loadChunk(1, f.impl))?.chunk).toBe(1);
    const healed = scriptedFetch(() => json(chunkBody(s, 0)));
    expect((await s.loadChunk(0, healed.impl))?.chunk).toBe(0);
  });
});

// ---------- loadDetail ----------
const ID = 'iron-man-2008';
const detailBody = (s: Ids, patch: Partial<DetailResponse> = {}, item: Partial<TitleMeta> = {}): DetailResponse => ({
  available: true, item: { ...meta(s, ID), cast: [{ name: 'A', character: 'B' }], ...item }, ...patch,
});

describe('loadDetail', () => {
  scenario('returns null for unmapped ids without a request', async (_env, s) => {
    const f = scriptedFetch(() => json(detailBody(s)));
    expect(await s.loadDetail('not-a-title', f.impl)).toBeNull();
    expect(f.calls).toHaveLength(0);
  });

  scenario('encodes the id, sends the version and returns the item', async (_env, s) => {
    const f = scriptedFetch(() => json(detailBody(s)));
    const item = await s.loadDetail(ID, f.impl);
    expect(item?.cast?.[0]?.name).toBe('A');
    expect(f.calls).toEqual([`/api/title?id=${ID}&v=${s.TMDB_CACHE_VERSION}`]);
  });

  scenario('dedupes concurrent calls and caches in memory for one hour', async (env, s) => {
    const f = scriptedFetch(() => json(detailBody(s)));
    f.hold();
    const a = s.loadDetail(ID, f.impl);
    const b = s.loadDetail(ID, f.impl);
    f.release();
    await Promise.all([a, b]);
    expect(f.calls).toHaveLength(1);
    await s.loadDetail(ID, f.impl);
    expect(f.calls).toHaveLength(1); // memory hit
    env.advance(HOUR + 1000);
    await s.loadDetail(ID, f.impl);
    expect(f.calls).toHaveLength(2); // expired
  });

  scenario('rejects non-ok, mismatched or unavailable payloads and does not cache them', async (_env, s) => {
    const bad: Response[] = [
      json(detailBody(s, {}, { status: 'mismatch' })),
      json(detailBody(s, {}, { status: 'error' })),
      json(detailBody(s, {}, { tmdbId: 1 })),
      json(detailBody(s, {}, { kind: 'tv' })),
      json(detailBody(s, { available: false, item: null })),
      json({}, 500),
    ];
    for (const r of bad) expect(await s.loadDetail(ID, scriptedFetch(() => r.clone()).impl)).toBeNull();
    const good = scriptedFetch(() => json(detailBody(s)));
    expect(await s.loadDetail(ID, good.impl)).not.toBeNull(); // nothing bad was cached
  });

  scenario('not-configured starts the cooldown and blocks further detail calls', async (env, s) => {
    const f = scriptedFetch(() => json({ available: false, reason: 'not-configured', item: null }));
    expect(await s.loadDetail(ID, f.impl)).toBeNull();
    expect(env.session.map.has(offKey(s))).toBe(true);
    const next = scriptedFetch(() => json(detailBody(s)));
    expect(await s.loadDetail('thor-2011', next.impl)).toBeNull();
    expect(next.calls).toHaveLength(0);
  });

  scenario('a failed request is not remembered', async (_env, s) => {
    expect(await s.loadDetail(ID, scriptedFetch(() => { throw new Error('offline'); }).impl)).toBeNull();
    expect(await s.loadDetail(ID, scriptedFetch(() => json(detailBody(s))).impl)).not.toBeNull();
  });
});

describe('imageUrl', () => {
  scenario('composes TMDB CDN URLs', async (_env, s) => {
    expect(s.imageUrl('/abc.jpg', 'w342')).toBe('https://image.tmdb.org/t/p/w342/abc.jpg');
  });
});
