import type { DayEntry, DayPlan } from '../types/planner';
import type { ProgressState } from '../types/progress';
import { CATALOG_BY_ID } from '../data';
import { statusOf, watchedEpisodes } from './progress';

export function sessionComplete(state: ProgressState, entry: DayEntry) {
  const item = CATALOG_BY_ID.get(entry.itemId);
  if (!item) return false;
  return entry.episode === undefined
    ? statusOf(state,entry.itemId) === 'watched'
    : watchedEpisodes(state,item).includes(entry.episode);
}

// Split sessions share their source movie or episode's completion state.
// Each fragment contributes only its own scheduled minutes.
export function scheduleView(days: readonly DayPlan[], state: ProgressState) {
  const weeks: DayPlan[][] = [];
  let minutes = 0;
  for (const [index,day] of days.entries()) {
    if (index % 7 === 0) weeks.push([]);
    weeks[weeks.length-1]!.push(day);
    for (const entry of day.entries) {
      if (sessionComplete(state,entry)) minutes += entry.minutes;
    }
  }
  return { weeks, minutes };
}
