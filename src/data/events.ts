// A postponement without a replacement date suppresses every previous region.
// A regional null removes just that local date and identifies the reference fallback.
export type EventWindow = {
  US: string | null; IN?: string | null; GB?: string | null;
  postponed?: boolean;
  released?: boolean;
};
export const EVENT_DATES: Record<string, EventWindow> = {
  'avengers-doomsday-2026': { IN:'2026-12-17', US:'2026-12-18', GB:'2026-12-16', released:true },
  'avengers-secret-wars-2027': { US:'2027-12-17' },
};
export function eventFields(id:string) {
  const window = EVENT_DATES[id]!;
  const date = window.postponed ? null : window.US;
  const released = !window.postponed && !!date && window.released === true;
  return {
    releaseDate:date, releaseYear:date ? Number(date.slice(0,4)) : null,
    releaseDatePrecision:date ? 'day' as const : 'unknown' as const,
    releaseStatus:released ? 'released' as const : date ? 'confirmed' as const : 'tentative' as const,
    regionalReleases:window.postponed ? [] : (['IN','GB'] as const).flatMap(region=>
      window[region] ? [{region,date:window[region]}] : []),
  };
}
export const FEATURED_EVENT = {
  roadmapId: 'secret-wars', contentId: 'avengers-secret-wars-2027',
  heroLine1: 'Avengers', heroLine2: 'Secret Wars', countdown:true,
};
