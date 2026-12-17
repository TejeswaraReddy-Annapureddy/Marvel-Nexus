export type PreferenceLevel = 'essential' | 'balanced' | 'completionist';
export type Priority = 'essential' | 'recommended' | 'optional';
export type ViewingOrder = 'release' | 'chronological';

export interface PlannerInput {
  /** Roadmap/target key used to read ContentItem.relevance. */
  targetId: string;
  /** The target title itself (never scheduled), if it exists in the catalog. */
  targetItemId?: string;
  totalDays: number;
  minutesPerDay: number;
  watchedIds: Iterable<string>;
  episodesWatched?: Readonly<Record<string, readonly number[]>>;
  excludedIds?: Iterable<string>;
  allowRewatch: boolean;
  preference: PreferenceLevel;
  include: { animated: boolean; series: boolean; legacy: boolean };
  allowSplitAcrossDays: boolean;
  flexibleDays?: boolean;
  order: ViewingOrder;
  /** Boosts relevance of matching titles that already have a score for the target. Never adds unrelated titles. */
  favorites?: { universes: string[]; characters: string[] };
}

export type SkipCode =
  | 'not-enough-time'
  | 'time-fragmentation'
  | 'user-excluded'
  | 'category-excluded'
  | 'blocked-prerequisite'
  | 'below-preference'
  | 'already-watched'
  | 'unreleased'
  | 'runtime-unknown'
  | 'exceeds-daily-limit';

export interface PlannedItem {
  id: string;
  title: string;
  minutes: number;
  priority: Priority;
  kind: 'direct' | 'prerequisite' | 'rewatch';
  reason: string;
  boosted?: boolean;
}

export interface DayEntry {
  itemId: string;
  title: string;
  minutes: number;
  episode?: number;
  part?: { index: number; of: number };
}

export interface DayPlan {
  day: number;
  entries: DayEntry[];
  minutes: number;
}

export interface SkippedItem {
  id: string;
  title: string;
  code: SkipCode;
  detail: string;
}

export interface IncompleteSeries {
  seriesId: string;
  scheduled: string[];
  missing: string[];
}

export interface PlanResult {
  budgetMinutes: number;
  /** Older saved plans only recorded the total budget. */
  schedule?: { mode: 'whole' | 'strict'; days: number; minutes: number; roadmapId: string };
  scheduledMinutes: number;
  remainingMinutes: number;
  items: PlannedItem[]; // in viewing order
  days: DayPlan[];
  skipped: SkippedItem[];
  incompleteSeries: IncompleteSeries[];
  warnings: string[];
  /** Scheduled titles whose runtime is an estimate. */
  approximateIds: string[];
  coverage: { percent: number; essentialCovered: number; essentialTotal: number };
  algorithm: string;
}
