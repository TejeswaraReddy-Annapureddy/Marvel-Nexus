function ymdInZone(date: Date, timeZone: string): { y: number; m: number; d: number } {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const pick = (t: string): number => Number(parts.find((p) => p.type === t)!.value);
  return { y: pick('year'), m: pick('month'), d: pick('day') };
}

/** Whole calendar days from today (in `timeZone`) to `targetDate` (YYYY-MM-DD). Negative if past. */
export function calendarDaysUntil(targetDate: string, now: Date, timeZone: string): number {
  const today = ymdInZone(now, timeZone);
  const [ty, tm, td] = targetDate.split('-').map(Number) as [number, number, number];
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(today.y, today.m - 1, today.d)) / 86_400_000);
}

/** Days available for watching: today up to, but not including, the target day. */
export function availableDays(targetDate: string, now: Date, timeZone: string): number {
  return Math.max(0, calendarDaysUntil(targetDate, now, timeZone));
}

/** Countdown to local midnight at the start of the release date (device timezone). */
export function countdownTo(targetDate: string, now: Date): { days: number; hours: number; minutes: number; seconds: number; isPast: boolean } {
  const [y, m, d] = targetDate.split('-').map(Number) as [number, number, number];
  const ms = new Date(y, m - 1, d).getTime() - now.getTime();
  const abs = Math.abs(ms);
  return {
    days: Math.floor(abs / 86_400_000),
    hours: Math.floor(abs / 3_600_000) % 24,
    minutes: Math.floor(abs / 60_000) % 60,
    seconds: Math.floor(abs / 1000) % 60,
    isPast: ms <= 0,
  };
}
