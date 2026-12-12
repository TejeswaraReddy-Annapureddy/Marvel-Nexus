export type ContentType = 'movie' | 'season' | 'special' | 'short';
export type ReleaseStatus = 'released' | 'confirmed' | 'tentative' | 'unknown';
export type DatePrecision = 'day' | 'month' | 'year' | 'unknown';

/** How much to trust a data point. 'verified' requires a source in `sources` and a `lastVerified` date. */
export type DataConfidence = 'verified' | 'reported' | 'estimated' | 'unverified';

export type CanonClass =
  | 'mcu-canon'
  | 'legacy-universe'
  | 'alternate-universe'
  | 'non-canon'
  | 'disputed';

export interface SourceRef {
  label: string;
  url: string | null;
}

export interface RelevanceScore {
  /** Editorial score 0-100 for one roadmap/target. Not a prediction of unreleased plots. */
  score: number;
  /** Spoiler-free reason shown in the planner. */
  note: string;
}

export interface RegionalRelease {
  region: string; // ISO 3166-1 alpha-2
  date: string; // YYYY-MM-DD
}

export interface ContentItem {
  /** Stable forever. Progress is keyed on this, so never rename or reuse an id. */
  id: string;
  title: string;
  releaseDate: string | null; // YYYY-MM-DD
  releaseDatePrecision: DatePrecision;
  releaseYear: number | null;
  releaseStatus: ReleaseStatus;
  regionalReleases?: RegionalRelease[];
  contentType: ContentType;
  /** Total minutes. For seasons this is null and derived from episodeRuntimes. */
  runtimeMinutes: number | null;
  runtimeConfidence: DataConfidence;
  episodeRuntimes?: number[];
  /** With runtimeMinutes, lets the planner split a season into equal estimated episodes. */
  episodeCount?: number;
  seasonNumber?: number;
  /** Groups seasons of one series so the planner can flag partial series. */
  seriesId?: string;
  universeId: string;
  sagaId: string | null;
  phaseId: string | null;
  canon: CanonClass;
  animated: boolean;
  posterRef: string | null;
  backdropRef: string | null;
  /** Spoiler-free. */
  synopsis: string;
  characters: string[];
  /** Editorial hard prerequisites. Everything listed must be watched first. */
  prerequisiteIds: string[];
  /** Recommended background: used only to order titles that are both scheduled. Never forces inclusion. */
  softPrerequisiteIds?: string[];
  /** Keyed by roadmap/target id. */
  relevance: Record<string, RelevanceScore>;
  /** Editorial in-universe order. Chronology is debated; this is one defensible ordering. */
  chronoIndex?: number;
  sources: SourceRef[];
  lastVerified: string | null; // YYYY-MM-DD
}
