
import {
  CHUNK_COUNT,
  TMDB_CACHE_VERSION,
  TMDB_REFS,
  chunkIds,
  chunkOf,
} from '../data/tmdb-ids';

import type {
  ChunkResponse,
  DetailResponse,
  TitleMeta,
} from '../types/tmdb';

export const IMAGE_BASE = 'https://image.tmdb.org/t/p';

export type ImageSize =
  | 'w185'
  | 'w342'
  | 'w500'
  | 'w780'
  | 'w1280';

export const imageUrl = (
  path: string,
  size: ImageSize
): string => `${IMAGE_BASE}/${size}${path}`;

const TTL_MS = 24 * 60 * 60 * 1000;
const DETAIL_TTL_MS = 60 * 60 * 1000;
const OFF_TTL_MS = 60 * 1000;

const CACHE_PREFIX =
  `marvel-nexus:tmdb:v3:${TMDB_CACHE_VERSION}`;

const KEY = (n: number) =>
  `${CACHE_PREFIX}:chunk:${n}`;

const OFF_KEY = `${CACHE_PREFIX}:off`;

const local = (): Storage | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

const session = (): Storage | null => {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
};

export function isMarkedOff(now = Date.now()): boolean {
  try {
    const v = Number(session()?.getItem(OFF_KEY) ?? 0);

    return v > 0 && now >= v && now - v < OFF_TTL_MS;
  } catch {
    return false;
  }
}

function markOff(): void {
  try {
    session()?.setItem(OFF_KEY, String(Date.now()));
  } catch {
    // Storage may be unavailable.
  }
}

function clearOff(): void {
  try {
    session()?.removeItem(OFF_KEY);
  } catch {
    // Storage may be unavailable.
  }
}

function validMeta(id: string, item: TitleMeta): boolean {
  const ref = TMDB_REFS[id];

  return (
    !!ref &&
    !!item &&
    item.id === id &&
    item.tmdbId === ref.tmdbId &&
    item.kind === ref.kind &&
    ['ok', 'error', 'mismatch'].includes(item.status)
  );
}

function validChunk(
  n: number,
  data: ChunkResponse
): boolean {
  if (
    !data ||
    !data.available ||
    data.chunk !== n ||
    data.chunks !== CHUNK_COUNT ||
    !data.items ||
    typeof data.items !== 'object'
  ) {
    return false;
  }

  const expected = chunkIds(n);

  return (
    Object.keys(data.items).length === expected.length &&
    expected.every((id) =>
      validMeta(id, data.items[id]!)
    )
  );
}

function completeChunk(data: ChunkResponse): boolean {
  return Object.values(data.items).every(
    (item) => item.status === 'ok'
  );
}

const inflight = new Map<
  number,
  Promise<ChunkResponse | null>
>();

/**
 * Loads a fixed catalog chunk.
 * Temporary failures affect only the requested chunk.
 */
export function loadChunk(
  n: number,
  fetchImpl: typeof fetch = fetch
): Promise<ChunkResponse | null> {
  if (
    !Number.isInteger(n) ||
    n < 0 ||
    n >= CHUNK_COUNT
  ) {
    return Promise.resolve(null);
  }

  const cached = (() => {
    try {
      const raw = local()?.getItem(KEY(n));

      if (!raw) return null;

      const { t, d } = JSON.parse(raw) as {
        t: number;
        d: ChunkResponse;
      };

      const age = Date.now() - t;

      if (
        age >= 0 &&
        age < TTL_MS &&
        validChunk(n, d) &&
        completeChunk(d)
      ) {
        return d;
      }

      local()?.removeItem(KEY(n));
      return null;
    } catch {
      return null;
    }
  })();

  if (cached) return Promise.resolve(cached);

  const existing = inflight.get(n);

  if (existing) return existing;

  if (isMarkedOff()) return Promise.resolve(null);

  const p = Promise.resolve()
    .then(() =>
      fetchImpl(
        `/api/titles?chunk=${n}&v=${TMDB_CACHE_VERSION}`
      )
    )
    .then(async (res) => {
      if (!res.ok) return null;

      const data = (await res.json()) as ChunkResponse;

      if (!data?.available) {
        if (data?.reason === 'not-configured') {
          markOff();
        }

        return null;
      }

      if (!validChunk(n, data)) return null;

      clearOff();

      if (completeChunk(data)) {
        try {
          local()?.setItem(
            KEY(n),
            JSON.stringify({
              t: Date.now(),
              d: data,
            })
          );
        } catch {
          // Storage unavailable or quota exceeded.
        }
      }

      return data;
    })
    .catch(() => null)
    .finally(() => inflight.delete(n));

  inflight.set(n, p);

  return p;
}

const details = new Map<
  string,
  { expires: number; value: TitleMeta }
>();

const detailInflight = new Map<
  string,
  Promise<TitleMeta | null>
>();

export function loadDetail(
  id: string,
  fetchImpl: typeof fetch = fetch
): Promise<TitleMeta | null> {
  if (chunkOf(id) === undefined) {
    return Promise.resolve(null);
  }

  const hit = details.get(id);

  if (hit && hit.expires > Date.now()) {
    return Promise.resolve(hit.value);
  }

  details.delete(id);

  const pending = detailInflight.get(id);

  if (pending) return pending;

  if (isMarkedOff()) return Promise.resolve(null);

  const p = Promise.resolve()
    .then(() =>
      fetchImpl(
        `/api/title?id=${encodeURIComponent(id)}&v=${TMDB_CACHE_VERSION}`
      )
    )
    .then(async (res) => {
      if (!res.ok) return null;

      const data = (await res.json()) as DetailResponse;

      if (!data?.available) {
        if (data?.reason === 'not-configured') {
          markOff();
        }

        return null;
      }

      const item = data.item;

      if (
        !item ||
        !validMeta(id, item) ||
        item.status !== 'ok'
      ) {
        return null;
      }

      clearOff();

      details.set(id, {
        expires: Date.now() + DETAIL_TTL_MS,
        value: item,
      });

      return item;
    })
    .catch(() => null)
    .finally(() => detailInflight.delete(id));

  detailInflight.set(id, p);

  return p;
}
