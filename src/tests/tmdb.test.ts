import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { clearCache, createRateLimiter, handleChunk, handleDetail, normalizeTitle, safeImagePath, titlesMatch, yearsMatch } from '../../api/_lib/tmdb.js';
import { CATALOG_BY_ID } from '../data';
import {
  CHUNK_COUNT,
  CHUNK_SIZE,
  MAPPED_IDS,
  TMDB_REFS,
  chunkIds,
  chunkOf,
} from '../data/tmdb-ids';
import type { ChunkResponse, DetailResponse } from '../types/tmdb';

const TOKEN = 'test-secret-token-123';

/** Fake TMDB. `wrong` ids return a different title so the mismatch guard can be exercised. */
function fakeTmdb(opts: { wrong?: string[]; fail?: boolean } = {}) {
  const calls: Array<{ url: string; auth: string | null }> = [];
  const byTmdb = new Map<number, { id: string; ref: (typeof TMDB_REFS)[string] }>();
  for (const [id, ref] of Object.entries(TMDB_REFS)) if (!byTmdb.has(ref.tmdbId)) byTmdb.set(ref.tmdbId, { id, ref });
  const impl = (async (url: string, init?: { headers?: Record<string, string> }) => {
    calls.push({ url, auth: init?.headers?.['Authorization'] ?? null });
    if (opts.fail) return new Response('nope', { status: 500 });
    const u = new URL(url);
    const m = u.pathname.match(/^\/3\/(movie|tv)\/(\d+)(?:\/season\/(\d+))?$/);
    if (!m) return new Response('bad', { status: 404 });
    const hit = byTmdb.get(Number(m[2]));
    if (!hit) return new Response('missing', { status: 404 });
    const wrong = opts.wrong?.includes(hit.id);
    const credits = { cast: [{ name: 'Actor One', character: 'Role One' }, { name: 'Actor Two', character: 'Role Two' }] };
    if (m[1] === 'movie') {
      return Response.json({ title: wrong ? 'Completely Different Film' : hit.ref.title, release_date: `${hit.ref.year}-05-01`, poster_path: '/abcde12345.jpg', backdrop_path: '/fghij67890.jpg', overview: 'An overview.', runtime: 123, credits });
    }
    if (m[3]) return Response.json({ air_date: `${hit.ref.year}-03-01`, poster_path: '/season123456.jpg', overview: 'Season overview.', episodes: [{ runtime: 40 }, { runtime: 50 }] });
    return Response.json({ name: wrong ? 'Completely Different Show' : hit.ref.title, first_air_date: `${hit.ref.year}-01-01`, poster_path: '/series12345.jpg', backdrop_path: '/backdrop123.jpg', overview: 'Series overview.', credits });
  }) as unknown as typeof fetch;
  return { impl, calls };
}

let ipN = 0;
const req = (path: string) => new Request(`https://example.test${path}`, { headers: { 'x-forwarded-for': `10.0.0.${++ipN}` } });
const chunkJson = async (r: Response) => (await r.json()) as ChunkResponse;

describe('TMDB id map', () => {
    it('partitions all mapped titles into stable chunks', () => {
    const allIds = Array.from(
      { length: CHUNK_COUNT },
      (_, n) => chunkIds(n)
    ).flat();

    expect(allIds).toEqual(MAPPED_IDS);
    expect(new Set(allIds).size).toBe(MAPPED_IDS.length);
    expect(CHUNK_COUNT).toBe(
      Math.ceil(MAPPED_IDS.length / CHUNK_SIZE)
    );

    for (let n = 0; n < CHUNK_COUNT; n++) {
      const ids = chunkIds(n);

      expect(ids.length).toBeGreaterThan(0);
      expect(ids.length).toBeLessThanOrEqual(CHUNK_SIZE);

      for (const id of ids) {
        expect(chunkOf(id)).toBe(n);
      }
    }

    expect(chunkOf('unknown-title')).toBeUndefined();
  });
  it('only references catalog titles with matching years', () => {
  for (const [id, ref] of Object.entries(TMDB_REFS)) {
    const item = CATALOG_BY_ID.get(id);

    expect(item, `Missing catalog item: ${id}`).toBeDefined();

    if (!item) continue;

    if (item.releaseYear != null) {
      expect(
        Math.abs(item.releaseYear - ref.year),
        `${id}: Catalog year=${item.releaseYear}, TMDB year=${ref.year}`
      ).toBeLessThanOrEqual(1);
    }

    if (ref.kind === 'tv') {
      expect(item.contentType).toBe('season');
      expect(item.seasonNumber).toBe(ref.season);
    }
  }
});
});

describe('validation helpers', () => {
    it('correctly validates The Marvels', () => {
    expect(normalizeTitle('The Marvels')).toBe('marvels');
    expect(titlesMatch('The Marvels', 'The Marvels')).toBe(true);
    expect(titlesMatch('The Marvels', 'Loot')).toBe(false);
  });

  it('preserves Marvel television branding compatibility', () => {
    expect(titlesMatch("Marvel's Daredevil", 'Daredevil')).toBe(true);
    expect(titlesMatch("Marvel's Agent Carter", 'Agent Carter')).toBe(true);
  });
  it('matches titles loosely but not unrelated ones', () => {
    expect(normalizeTitle("Marvel's Agents of S.H.I.E.L.D.")).toBe('agents of s h i e l d');
    expect(titlesMatch('Thunderbolts*', 'Thunderbolts*')).toBe(true);
    expect(titlesMatch("Marvel's Daredevil", 'Daredevil')).toBe(true);
    expect(titlesMatch('Iron Man', 'Completely Different Film')).toBe(false);
    expect(titlesMatch('Iron Man', null)).toBe(false);
  });
  it('allows one year of slack', () => {
    expect(yearsMatch(2021, '2021-07-09')).toBe(true);
    expect(yearsMatch(2021, '2022-01-01')).toBe(true);
    expect(yearsMatch(2021, '2024-01-01')).toBe(false);
    expect(yearsMatch(2021, null)).toBe(false);
  });
  it('accepts only well-formed image paths', () => {
    expect(safeImagePath('/abcde12345.jpg')).toBe('/abcde12345.jpg');
    expect(safeImagePath('/../../etc/passwd')).toBe(null);
    expect(safeImagePath('https://evil.test/x.jpg')).toBe(null);
    expect(safeImagePath(null)).toBe(null);
  });
  it('rate limiter blocks after the limit and resets after the window', () => {
    let t = 0;
    const lim = createRateLimiter(2, 1000, () => t);
    expect(lim('a').ok).toBe(true);
    expect(lim('a').ok).toBe(true);
    expect(lim('a').ok).toBe(false);
    expect(lim('b').ok).toBe(true);
    t = 1500;
    expect(lim('a').ok).toBe(true);
  });
});

describe('/api/titles', () => {
  it('degrades gracefully with no token and never calls TMDB', async () => {
    clearCache();
    const f = fakeTmdb();
    const r = await handleChunk(req('/api/titles?chunk=0'), { token: undefined, fetchImpl: f.impl });
    const body = await chunkJson(r);
    expect(r.status).toBe(200);
    expect(body.available).toBe(false);
    expect(body.reason).toBe('not-configured');
    expect(f.calls.length).toBe(0);
    expect(r.headers.get('cache-control')).toBe('no-store');
  });
  it('rejects invalid chunk values', async () => {
    for (const bad of ['', 'abc', '-1', '9999', '1.5', '0;drop']) {
      const r = await handleChunk(req(`/api/titles?chunk=${encodeURIComponent(bad)}`), { token: TOKEN, fetchImpl: fakeTmdb().impl });
      expect(r.status).toBe(400);
    }
  });
  it('fetches mapped titles with the bearer token and never leaks it', async () => {
    clearCache();
    const f = fakeTmdb();
    const r = await handleChunk(req('/api/titles?chunk=0'), { token: TOKEN, fetchImpl: f.impl });
    const text = await r.text();
    expect(text.includes(TOKEN)).toBe(false);
    const body = JSON.parse(text) as ChunkResponse;
    expect(body.available).toBe(true);
    expect(Object.keys(body.items).sort()).toEqual([...chunkIds(0)].sort());
    expect(Object.keys(body.items).length).toBe(chunkIds(0).length);
    expect(f.calls.length).toBeGreaterThan(0);
    for (const c of f.calls) { expect(c.auth).toBe(`Bearer ${TOKEN}`); expect(c.url.startsWith('https://api.themoviedb.org/3/')).toBe(true); }
    expect(r.headers.get('cache-control')?.includes('s-maxage')).toBe(true);
    const first = Object.values(body.items)[0]!;
    expect(first.status).toBe('ok');
    expect(typeof first.posterPath).toBe('string');
  });
  it('serves repeat requests from cache instead of calling TMDB again', async () => {
    clearCache();
    const f = fakeTmdb();
    await handleChunk(req('/api/titles?chunk=1'), { token: TOKEN, fetchImpl: f.impl });
    const n = f.calls.length;
    await handleChunk(req('/api/titles?chunk=1'), { token: TOKEN, fetchImpl: f.impl });
    expect(f.calls.length).toBe(n);
  });
  it('hides artwork when TMDB returns a different title (wrong id guard)', async () => {
    clearCache();
    const target = chunkIds(2)[0]!;
    const f = fakeTmdb({ wrong: [target] });
    const body = await chunkJson(await handleChunk(req('/api/titles?chunk=2'), { token: TOKEN, fetchImpl: f.impl }));
    const meta = body.items[target]!;
    expect(meta.status).toBe('mismatch');
    expect(meta.posterPath === undefined).toBe(true);
    expect(meta.overview === undefined).toBe(true);
  });
  it('reports upstream failure without caching it at the CDN', async () => {
    clearCache();
    const r = await handleChunk(req('/api/titles?chunk=3'), { token: TOKEN, fetchImpl: fakeTmdb({ fail: true }).impl });
    const body = await chunkJson(r);
    expect(body.available).toBe(false);
    expect(body.reason).toBe('upstream-error');
    expect(r.headers.get('cache-control')).toBe('no-store');
  });
  it('rate limits a single client', async () => {
    clearCache();
    const f = fakeTmdb();
    let last = 200;
    for (let i = 0; i < 45; i++) {
      const r = await handleChunk(new Request('https://example.test/api/titles?chunk=0', { headers: { 'x-forwarded-for': '203.0.113.9' } }), { token: TOKEN, fetchImpl: f.impl });
      last = r.status;
    }
    expect(last).toBe(429);
  });
});

describe('/api/title', () => {
  it('rejects unknown or malformed ids, including path tricks', async () => {
    for (const bad of ['', 'nope', '../etc/passwd', 'iron-man-2008/../x', 'IRON-MAN', 'a'.repeat(200)]) {
      const r = await handleDetail(req(`/api/title?id=${encodeURIComponent(bad)}`), { token: TOKEN, fetchImpl: fakeTmdb().impl });
      expect(r.status).toBe(404);
    }
  });
  it('returns cast for a mapped title', async () => {
    clearCache();
    const r = await handleDetail(req('/api/title?id=iron-man-2008'), { token: TOKEN, fetchImpl: fakeTmdb().impl });
    const body = (await r.json()) as DetailResponse;
    expect(body.available).toBe(true);
    expect(body.item?.cast?.length).toBe(2);
    expect(body.item?.runtimeMinutes).toBe(123);
  });
  it('sums episode runtimes for a season and reports no token gracefully', async () => {
    clearCache();
    const r = await handleDetail(req('/api/title?id=wandavision-s1'), { token: TOKEN, fetchImpl: fakeTmdb().impl });
    expect(((await r.json()) as DetailResponse).item?.runtimeMinutes).toBe(90);
    const none = await handleDetail(req('/api/title?id=iron-man-2008'), { token: undefined });
    expect(((await none.json()) as DetailResponse).reason).toBe('not-configured');
  });
});

describe('credential hygiene', () => {
  it('never references the TMDB token anywhere in browser code or VITE_ variables', () => {
    const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
      const p = `${dir}/${f}`;
      return statSync(p).isDirectory() ? walk(p) : [p];
    });
    for (const file of walk('src').filter((f) => /\.(ts|tsx|css)$/.test(f) && !f.includes('/tests/'))) {
      const txt = readFileSync(file, 'utf8');
      expect(txt.includes('TMDB_READ_ACCESS_TOKEN')).toBe(false);
      expect(txt.includes('VITE_TMDB')).toBe(false);
    }
    expect(readFileSync('.env.example', 'utf8').includes('VITE_TMDB_')).toBe(false);
  });
});
