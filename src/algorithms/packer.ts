import type { ContentItem } from '../types/content';
import type { DayEntry, DayPlan } from '../types/planner';

/** Total minutes for an item, or null when unknown. Seasons sum their episodes. */
export function itemMinutes(item: ContentItem): number | null {
  const total = item.episodeRuntimes?.length
    ? item.episodeRuntimes.reduce((a, b) => a + b, 0)
    : item.runtimeMinutes;
  return total !== null && Number.isFinite(total) && total > 0 ? total : null;
}

/** Scheduling units: one per episode for seasons, one per title otherwise. */
function allUnits(item: ContentItem): { minutes: number; episode?: number }[] {
  if (item.episodeRuntimes?.length) {
    return item.episodeRuntimes.map((minutes, i) => ({ minutes, episode: i + 1 }));
  }
  const total = itemMinutes(item) ?? 0;
  const n = item.episodeCount && item.episodeCount > 1 ? item.episodeCount : 0;
  if (n > 0 && total >= n) {
    const base = Math.floor(total / n);
    const extra = total - base * n;
    return Array.from({ length: n }, (_, i) => ({ minutes: base + (i < extra ? 1 : 0), episode: i + 1 }));
  }
  return [{ minutes: total }];
}

export function unitsOf(item: ContentItem, seen: readonly number[] = []): { minutes: number; episode?: number }[] {
  return allUnits(item).filter(u => u.episode === undefined || !seen.includes(u.episode));
}

export function maxUnitMinutes(item: ContentItem, seen: readonly number[] = []): number {
  return Math.max(0, ...unitsOf(item, seen).map((u) => u.minutes));
}

/**
 * Packs items into days in the given order (never reorders, so dependencies stay valid).
 * Without splitting, a unit that does not fit starts a new day. With splitting,
 * a unit may continue on the next day.
 */
export function packDays(items: readonly ContentItem[], minutesPerDay: number, allowSplit: boolean, seen: Readonly<Record<string, readonly number[]>> = {}): DayPlan[] {
  const days: DayPlan[] = [];
  const startDay = (): DayPlan => {
    const day: DayPlan = { day: days.length + 1, entries: [], minutes: 0 };
    days.push(day);
    return day;
  };
  if (minutesPerDay <= 0) return days;
  let cur = startDay();

  for (const item of items) {
    for (const unit of unitsOf(item, seen[item.id])) {
      const base = { itemId: item.id, title: item.title, ...(unit.episode ? { episode: unit.episode } : {}) };
      if (!allowSplit) {
        if (cur.minutes > 0 && cur.minutes + unit.minutes > minutesPerDay) cur = startDay();
        cur.entries.push({ ...base, minutes: unit.minutes });
        cur.minutes += unit.minutes;
        continue;
      }
      let left = unit.minutes;
      const pieces: DayEntry[] = [];
      while (left > 0) {
        if (cur.minutes >= minutesPerDay) cur = startDay();
        const take = Math.min(left, minutesPerDay - cur.minutes);
        const entry: DayEntry = { ...base, minutes: take };
        cur.entries.push(entry);
        cur.minutes += take;
        pieces.push(entry);
        left -= take;
      }
      if (pieces.length > 1) pieces.forEach((p, i) => (p.part = { index: i + 1, of: pieces.length }));
    }
  }
  return days.filter((d) => d.entries.length > 0);
}

/** Find the smallest whole-unit daily ceiling that fits the available days. */
export function packFlexibleDays(items: readonly ContentItem[], days: number, seen: Readonly<Record<string, readonly number[]>> = {}): DayPlan[] {
  if (days <= 0 || !items.length) return [];
  let low = Math.max(1, ...items.map(item => maxUnitMinutes(item, seen[item.id])));
  let high = Math.max(low, items.reduce((sum, item) => sum + unitsOf(item, seen[item.id]).reduce((n,u) => n + u.minutes, 0), 0));
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (packDays(items, mid, false, seen).length <= days) high = mid; else low = mid + 1;
  }
  return packDays(items, low, false, seen);
}
