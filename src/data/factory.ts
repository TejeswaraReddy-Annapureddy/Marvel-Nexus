import type { CanonClass, ContentItem, ContentType, DataConfidence, ReleaseStatus, SourceRef } from '../types/content';

/** Fixed "today" used to decide released vs upcoming for seed records. Update when refreshing data. */
export const DATA_AS_OF = '2026-12-12';

export const LISTING_SOURCE: SourceRef = {
  label: 'Release date and runtime from widely published listings (training knowledge). Not checked against an official source.',
  url: null,
};
export const ESTIMATE_SOURCE: SourceRef = {
  label: 'Episode count from memory; runtime estimated as episodes x an assumed average length. Not verified.',
  url: null,
};

/** Phase boundaries follow Marvel Studios' public phase grouping, applied by release date. */
export function phaseForDate(date: string | null): string | null {
  if (!date || date < '2008-01-01') return null;
  if (date <= '2012-12-31') return 'phase-1';
  if (date < '2016-01-01') return 'phase-2';
  if (date <= '2019-12-31') return 'phase-3';
  if (date < '2023-01-01') return 'phase-4';
  if (date < '2025-07-25') return 'phase-5';
  return 'phase-6';
}

interface Common {
  id: string;
  title: string;
  date: string | null;
  u: string;
  mcu?: boolean;
  canon?: CanonClass;
  animated?: boolean;
  chars?: string; // "A|B|C"
  hard?: string[];
  soft?: string[];
  src?: SourceRef[];
  verified?: string | null;
  status?: ReleaseStatus;
  syn?: string;
}

function build(a: Common, type: ContentType, minutes: number | null, conf: DataConfidence, extra: Partial<ContentItem>, defaultSrc: SourceRef): ContentItem {
  const phase = a.mcu ? phaseForDate(a.date) : null;
  const saga = phase === null ? null : ['phase-1', 'phase-2', 'phase-3'].includes(phase) ? 'infinity-saga' : 'multiverse-saga';
  const status: ReleaseStatus = a.status ?? (a.date ? (a.date <= DATA_AS_OF ? 'released' : 'confirmed') : 'unknown');
  return {
    id: a.id,
    title: a.title,
    releaseDate: a.date,
    releaseDatePrecision: a.date ? 'day' : 'unknown',
    releaseYear: a.date ? Number(a.date.slice(0, 4)) : null,
    releaseStatus: status,
    contentType: type,
    runtimeMinutes: minutes,
    runtimeConfidence: minutes === null ? 'unverified' : conf,
    universeId: a.u,
    sagaId: saga,
    phaseId: phase,
    canon: a.canon ?? (a.mcu ? 'mcu-canon' : 'legacy-universe'),
    animated: a.animated ?? false,
    posterRef: null,
    backdropRef: null,
    synopsis: a.syn ?? '',
    characters: a.chars ? a.chars.split('|') : [],
    prerequisiteIds: a.hard ?? [],
    ...(a.soft ? { softPrerequisiteIds: a.soft } : {}),
    relevance: {},
    sources: a.src ?? [defaultSrc],
    lastVerified: a.verified ?? null,
    ...extra,
  };
}

export function movie(a: Common & { min: number | null; type?: ContentType; conf?: DataConfidence }): ContentItem {
  const item = build(a, a.type ?? 'movie', a.min, a.conf ?? 'reported', {}, LISTING_SOURCE);
  if (!item.synopsis) item.synopsis = `${a.title}${item.releaseYear ? ` (${item.releaseYear})` : ''}.`;
  return item;
}

/** A season. Runtime = episodes x average, always marked as an estimate. */
export function season(a: Omit<Common, 'id' | 'title'> & { series: string; st: string; n: number; one?: boolean; eps: number | null; avg: number }): ContentItem {
  const id = `${a.series}-s${a.n}`;
  const hard = [...(a.hard ?? []), ...(a.n > 1 ? [`${a.series}-s${a.n - 1}`] : [])];
  const minutes = a.eps && a.avg > 0 ? Math.round(a.eps * a.avg) : null;
  const title = a.one ? a.st : `${a.st} (Season ${a.n})`;
  const item = build({ ...a, id, title, hard }, 'season', minutes, 'estimated', {
    seriesId: a.series,
    seasonNumber: a.n,
    ...(a.eps ? { episodeCount: a.eps } : {}),
  }, ESTIMATE_SOURCE);
  if (!item.synopsis) item.synopsis = a.one ? `${a.st}.` : `Season ${a.n} of ${a.st}.`;
  return item;
}
