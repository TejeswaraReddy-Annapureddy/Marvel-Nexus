/**
 * Server-side TMDB access. The read-access token is passed in by the handler (from process.env) and is
 * never returned to clients, logged, or embedded in responses.
 *
 * Restrictions: callers can only ask for catalog ids that exist in TMDB_REFS. TMDB paths are built here from
 * the mapped numeric ids; nothing client-supplied is ever interpolated into an upstream URL.
 */
import type { CastMember, ChunkResponse, DetailResponse, TitleMeta } from '../../src/types/tmdb.js';
import { CHUNK_COUNT, TMDB_REFS, chunkIds, type TmdbRef } from '../../src/data/tmdb-ids.js';
import {
  titlesMatch,
  yearsMatch,
  safeImagePath,
} from '../../src/data/tmdb-validation.js';

export {
  normalizeTitle,
  titlesMatch,
  yearsMatch,
  safeImagePath,
} from '../../src/data/tmdb-validation.js';

const API_BASE = 'https://api.themoviedb.org/3';
const TIMEOUT_MS = 6000;
const CONCURRENCY = 5;
const OK_TTL_MS = 6 * 60 * 60 * 1000;
const ERR_TTL_MS = 60 * 1000;

export interface Deps {
  token: string | undefined;
  fetchImpl?: typeof fetch;
  now?: () => number;
}

// ---------- validation helpers ----------

const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v : null);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});

export function parseCast(credits: unknown, limit = 10): CastMember[] {
  const cast = obj(credits)['cast'];
  if (!Array.isArray(cast)) return [];
  return cast
    .map((c) => obj(c))
    .filter((c) => typeof c['name'] === 'string')
    .slice(0, limit)
    .map((c) => ({ name: String(c['name']), character: typeof c['character'] === 'string' ? c['character'] : '' }));
}

// ---------- upstream ----------
class UpstreamError extends Error {}

async function tmdbGet(path: string, deps: Deps): Promise<Record<string, unknown>> {
  const f = deps.fetchImpl ?? fetch;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const res = await f(`${API_BASE}${path}`, {
      headers: { Authorization: `Bearer ${deps.token?.trim()}`, accept: 'application/json' },
      signal: ctl.signal,
    });
    if (!res.ok) throw new UpstreamError(`TMDB responded ${res.status}`);
    return obj(await res.json());
  } catch (e) {
    throw e instanceof UpstreamError ? e : new UpstreamError('TMDB request failed');
  } finally {
    clearTimeout(timer);
  }
}

// Paths are built only from mapped numeric ids.
const moviePath = (r: TmdbRef, credits: boolean) => `/movie/${r.tmdbId}?language=en-US${credits ? '&append_to_response=credits' : ''}`;
const tvPath = (r: TmdbRef, credits: boolean) => `/tv/${r.tmdbId}?language=en-US${credits ? '&append_to_response=credits' : ''}`;
const seasonPath = (r: TmdbRef) => `/tv/${r.tmdbId}/season/${r.season}?language=en-US`;

export async function buildMeta(id: string, ref: TmdbRef, deps: Deps, withCast: boolean): Promise<TitleMeta> {
  const base = { id, tmdbId: ref.tmdbId, kind: ref.kind } as const;
  if (ref.kind === 'movie') {
    const d = await tmdbGet(moviePath(ref, withCast), deps);
    if (!titlesMatch(ref.title, str(d['title'])) && !titlesMatch(ref.title, str(d['original_title']))) return { ...base, status: 'mismatch' };
    if (!yearsMatch(ref.year, str(d['release_date']))) return { ...base, status: 'mismatch' };
    return {
      ...base, status: 'ok', title: str(d['title']) ?? ref.title,
      posterPath: safeImagePath(d['poster_path']), backdropPath: safeImagePath(d['backdrop_path']),
      overview: str(d['overview']), releaseDate: str(d['release_date']), runtimeMinutes: num(d['runtime']),
      ...(withCast ? { cast: parseCast(d['credits']) } : {}),
    };
  }
  const series = await tmdbGet(tvPath(ref, withCast), deps);
  if (!titlesMatch(ref.title, str(series['name'])) && !titlesMatch(ref.title, str(series['original_name']))) return { ...base, status: 'mismatch' };
let season: Record<string, unknown> = {};

if (ref.season !== undefined) {
  season = await tmdbGet(seasonPath(ref), deps);
}

const air =
  ref.season !== undefined
    ? str(season['air_date'])
    : str(series['first_air_date']);
  if (!yearsMatch(ref.year, air)) return { ...base, status: 'mismatch' };
  const eps = Array.isArray(season['episodes']) ? (season['episodes'] as unknown[]).map((e) => num(obj(e)['runtime'])) : [];
  const runtime = eps.length > 0 && eps.every((r): r is number => r !== null) ? eps.reduce((a, b) => a + b, 0) : null;
  return {
    ...base, status: 'ok', title: str(series['name']) ?? ref.title,
    posterPath: safeImagePath(season['poster_path']) ?? safeImagePath(series['poster_path']),
    backdropPath: safeImagePath(series['backdrop_path']),
    overview: str(season['overview']) ?? str(series['overview']), releaseDate: air, runtimeMinutes: runtime,
    ...(withCast ? { cast: parseCast(series['credits']) } : {}),
  };
}

// ---------- cache (per server instance; the CDN caches whole responses on top of this) ----------
const cache = new Map<string, { exp: number; value: TitleMeta }>();
const inflight = new Map<string, Promise<TitleMeta>>();
export const clearCache = (): void => { cache.clear(); inflight.clear(); };

export async function getMeta(id: string, deps: Deps, withCast = false): Promise<TitleMeta> {
  const ref = TMDB_REFS[id];
  if (!ref) throw new Error('unmapped');
  const now = (deps.now ?? Date.now)();
  const key = `${id}|${withCast ? 'full' : 'lite'}`;
  const hit = cache.get(key);
  if (hit && hit.exp > now) return hit.value;
  const pending = inflight.get(key);
  if (pending) return pending;
  const p = buildMeta(id, ref, deps, withCast)
    .then((value) => {
  const ttl = value.status === 'ok'
    ? OK_TTL_MS
    : ERR_TTL_MS;

  cache.set(key, {
    exp: (deps.now ?? Date.now)() + ttl,
    value,
  });

  return value; })
    .catch((): TitleMeta => {
      const value: TitleMeta = { id, status: 'error', tmdbId: ref.tmdbId, kind: ref.kind };
      cache.set(key, { exp: now + ERR_TTL_MS, value });
      return value;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    for (let i = next++; i < items.length; i = next++) out[i] = await fn(items[i] as T);
  });
  await Promise.all(workers);
  return out;
}

// ---------- rate limiting (best effort: in-memory per instance) ----------
export function createRateLimiter(max: number, windowMs: number, now: () => number = Date.now) {
  const hits = new Map<string, { n: number; reset: number }>();
  return (key: string): { ok: boolean; retryAfter: number } => {
    const t = now();
    const h = hits.get(key);
    if (!h || h.reset <= t) {
      if (hits.size > 5000) hits.clear();
      hits.set(key, { n: 1, reset: t + windowMs });
      return { ok: true, retryAfter: 0 };
    }
    h.n += 1;
    return h.n <= max ? { ok: true, retryAfter: 0 } : { ok: false, retryAfter: Math.ceil((h.reset - t) / 1000) };
  };
}
const limiter = createRateLimiter(40, 60_000);
export const resetLimiterForTests = (): void => { /* limiter state is module-scoped; tests use fresh ips */ };

// ---------- HTTP handlers (pure: Request in, Response out) ----------
const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8', 'x-content-type-options': 'nosniff' };
const CDN_OK = 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800';

function json(body: unknown, status: number, cache: string, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, 'cache-control': cache, ...extra } });
}

function clientKey(req: Request): string {
  return (req.headers.get('x-forwarded-for') ?? 'unknown').split(',')[0]!.trim().slice(0, 64) || 'unknown';
}

export async function handleChunk(req: Request, deps: Deps): Promise<Response> {
  const gate = limiter(clientKey(req));
  if (!gate.ok) return json({ error: 'rate-limited' }, 429, 'no-store', { 'retry-after': String(gate.retryAfter) });
  const raw = new URL(req.url).searchParams.get('chunk') ?? '';
  if (!/^\d{1,3}$/.test(raw) || Number(raw) >= CHUNK_COUNT) return json({ error: 'bad-chunk' }, 400, 'no-store');
  const chunk = Number(raw);
  const token = deps.token?.trim();
  if (!token) {
    const body: ChunkResponse = { available: false, reason: 'not-configured', chunk, chunks: CHUNK_COUNT, items: {} };
    return json(body, 200, 'no-store');
  }
  const metas = await mapLimit(chunkIds(chunk), CONCURRENCY, (id) => getMeta(id, { ...deps, token }));
  const items: Record<string, TitleMeta> = {};
  for (const m of metas) items[m.id] = m;
  const failed = metas.filter((m) => m.status === 'error').length;
const incomplete = metas.some((m) => m.status !== 'ok');
const allFailed = failed === metas.length && metas.length > 0;

const body: ChunkResponse = {
  available: !allFailed,
  ...(allFailed ? { reason: 'upstream-error' as const } : {}),
  chunk,
  chunks: CHUNK_COUNT,
  items
};

return json(
  body,
  200,
  allFailed
    ? 'no-store'
    : incomplete
      ? 'public, max-age=0, s-maxage=60'
      : CDN_OK
);
}

export async function handleDetail(req: Request, deps: Deps): Promise<Response> {
  const gate = limiter(clientKey(req));
  if (!gate.ok) return json({ error: 'rate-limited' }, 429, 'no-store', { 'retry-after': String(gate.retryAfter) });
  const id = new URL(req.url).searchParams.get('id') ?? '';
  if (!/^[a-z0-9-]{1,80}$/.test(id) || !Object.prototype.hasOwnProperty.call(TMDB_REFS, id)) return json({ error: 'unknown-id' }, 404, 'no-store');
  const token = deps.token?.trim();
  if (!token) {
    const body: DetailResponse = { available: false, reason: 'not-configured', item: null };
    return json(body, 200, 'no-store');
  }
  const item = await getMeta(id, { ...deps, token }, true);
  if (item.status === 'error') {
    const body: DetailResponse = { available: false, reason: 'upstream-error', item: null };
    return json(body, 200, 'no-store');
  }
  const body: DetailResponse = { available: true, item };

return json(
  body,
  200,
  item.status === 'ok'
    ? CDN_OK
    : 'no-store'
);
}
