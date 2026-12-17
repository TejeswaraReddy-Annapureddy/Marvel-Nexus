/** Shapes shared by the Vercel API functions and the browser. Never contains credentials. */
export type TmdbStatus = 'ok' | 'mismatch' | 'error';

export interface CastMember {
  name: string;
  character: string;
}

export interface TitleMeta {
  /** Marvel Nexus content id (stable). */
  id: string;
  status: TmdbStatus;
  tmdbId: number;
  kind: 'movie' | 'tv';
  /** Only present when status is 'ok'. */
  title?: string;
  posterPath?: string | null;
  backdropPath?: string | null;
  overview?: string | null;
  releaseDate?: string | null;
  /** Runtime reported by TMDB. Shown next to, never instead of, the curated runtime. */
  runtimeMinutes?: number | null;
  cast?: CastMember[];
}

export interface ChunkResponse {
  available: boolean;
  reason?: 'not-configured' | 'upstream-error';
  chunk: number;
  chunks: number;
  items: Record<string, TitleMeta>;
}

export interface DetailResponse {
  available: boolean;
  reason?: 'not-configured' | 'upstream-error';
  item: TitleMeta | null;
}
