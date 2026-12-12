export type WatchStatus = 'unwatched' | 'watching' | 'watched' | 'skipped' | 'want-to-watch';

export interface ProgressEntry {
  status: WatchStatus;
  updatedAt: string; // ISO timestamp
  /** Episode numbers watched, where episode data exists. */
  episodesWatched?: number[];
}

export interface ProgressState {
  schemaVersion: 1;
  entries: Record<string, ProgressEntry>; // keyed by ContentItem.id
}
