
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { chunkOf } from '../data/tmdb-ids';
import { loadChunk } from '../services/tmdb';
import type { TitleMeta } from '../types/tmdb';

interface TmdbApi {
  metas: Record<string, TitleMeta>;
  available: boolean | null;
  settled: ReadonlySet<number>;
  request: (contentId: string) => void;
}

const Ctx = createContext<TmdbApi | null>(null);

const RETRY_DELAYS = [2000, 10000, 65000];

export function TmdbProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [metas, setMetas] = useState<
    Record<string, TitleMeta>
  >({});

  const [available, setAvailable] =
    useState<boolean | null>(null);

  const [settled, setSettled] = useState<
    ReadonlySet<number>
  >(new Set());

  const requested = useRef(new Set<number>());
  const completed = useRef(new Set<number>());
  const pending = useRef(new Set<number>());

  const attempts = useRef(new Map<number, number>());

  const timers = useRef(
    new Map<number, ReturnType<typeof setTimeout>>()
  );

  const mounted = useRef(true);

  const fetchChunk = useCallback(function run(n: number) {
    if (
      !mounted.current ||
      completed.current.has(n) ||
      pending.current.has(n) ||
      timers.current.has(n)
    ) {
      return;
    }

    pending.current.add(n);

    void loadChunk(n).then((res) => {
      pending.current.delete(n);

      if (!mounted.current) return;

      if (res) {
        setAvailable(true);

        setMetas((previous) => {
          const next = { ...previous };

          for (const [id, item] of Object.entries(res.items)) {
            if (
              item.status === 'ok' ||
              next[id]?.status !== 'ok'
            ) {
              next[id] = item;
            }
          }

          return next;
        });

        const complete = Object.values(res.items).every(
          (item) => item.status !== 'error'
        );

        if (complete) {
          completed.current.add(n);
          attempts.current.delete(n);
        }
      } else {
        setAvailable((previous) =>
          previous === true ? true : false
        );
      }

      setSettled((previous) =>
        new Set([...previous, n])
      );

      if (completed.current.has(n)) return;

      const attempt = attempts.current.get(n) ?? 0;
      const delay = RETRY_DELAYS[attempt];

      if (delay === undefined) return;

      attempts.current.set(n, attempt + 1);

      const timer = setTimeout(() => {
        timers.current.delete(n);
        run(n);
      }, delay);

      timers.current.set(n, timer);
    });
  }, []);

  const request = useCallback(
    (contentId: string) => {
      const n = chunkOf(contentId);

      if (n === undefined || requested.current.has(n)) {
        return;
      }

      requested.current.add(n);
      fetchChunk(n);
    },
    [fetchChunk]
  );

  useEffect(() => {
    mounted.current = true;

    const recover = () => {
      for (const n of requested.current) {
        if (completed.current.has(n)) continue;

        const timer = timers.current.get(n);

        if (timer !== undefined) {
          clearTimeout(timer);
          timers.current.delete(n);
        }

        attempts.current.delete(n);
        fetchChunk(n);
      }
    };

    recover();

    window.addEventListener('online', recover);

    return () => {
      mounted.current = false;

      window.removeEventListener('online', recover);

      for (const timer of timers.current.values()) {
        clearTimeout(timer);
      }

      timers.current.clear();
    };
  }, [fetchChunk]);

  const api = useMemo(
    () => ({
      metas,
      available,
      settled,
      request,
    }),
    [metas, available, settled, request]
  );

  return (
    <Ctx.Provider value={api}>
      {children}
    </Ctx.Provider>
  );
}

export function useTmdb(): TmdbApi {
  const v = useContext(Ctx);

  if (!v) {
    throw new Error(
      'useTmdb must be used inside TmdbProvider'
    );
  }

  return v;
}

/**
 * Metadata for one title.
 * Requests artwork only when the element is active.
 */
export function useTitleMeta(
  contentId: string,
  active = true
): {
  meta: TitleMeta | null;
  loading: boolean;
  mapped: boolean;
} {
  const { metas, settled, request } = useTmdb();

  const chunk = chunkOf(contentId);

  useEffect(() => {
    if (active) request(contentId);
  }, [active, contentId, request]);

  const meta = metas[contentId];

  return {
    meta: meta?.status === 'ok' ? meta : null,
    mapped: chunk !== undefined,
    loading:
      chunk !== undefined &&
      active &&
      !settled.has(chunk),
  };
}
