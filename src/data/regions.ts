import { EVENT_DATES } from './events';
export const REGIONS = [
  { id: 'IN', name: 'India', zone: 'Asia/Kolkata' },
  { id: 'US', name: 'United States (Eastern)', zone: 'America/New_York' },
  { id: 'GB', name: 'United Kingdom', zone: 'Europe/London' },
  { id: 'OTHER', name: 'Other country (US reference)', zone: 'America/New_York' },
] as const;
export type RegionId = typeof REGIONS[number]['id'];
export const REGION_KEY = 'marvel-nexus:region:v1';
export const isRegion = (value: unknown): value is RegionId => REGIONS.some(r => r.id === value);
export const regionInfo = (id: RegionId) => REGIONS.find(r => r.id === id)!;
// Verified 2026-12-14: Marvel India official ticket trailer, Disney US, Disney UK press profile.
export const RELEASE_SOURCES = {
  IN: 'https://www.youtube.com/watch?v=YNtg5ZWXts0',
  US: 'https://movies.disney.com/avengers-doomsday',
  GB: 'https://lumiere-a.akamaihd.net/v1/documents/avengers_doomsday_uk_project_profile_updated_4b024a7e.pdf',
  secretWars: 'https://au.variety.com/2025/film/news/avengers-delayed-doomsday-secret-wars-december-2-22910/',
};
export function regionalRelease(id: string, date: string | null | undefined, region: RegionId) {
  const event = EVENT_DATES[id];
  if (event?.postponed) return {date:null,zone:regionInfo(region).zone,label:'Postponed · New date pending'};
  const local = region === 'OTHER' ? null : event?.[region];
  const reference = event ? event.US : date;
  return { date: local ?? reference, zone: local ? regionInfo(region).zone : 'America/New_York', label: local ? regionInfo(region).name : event?.US ? 'US reference (local date unverified)' : 'Catalog reference (local date unverified)' };
}
export function zonedMidnight(date: string, zone: string): number {
  const [y,m,d] = date.split('-').map(Number) as [number,number,number];
  const target = Date.UTC(y,m-1,d);
  let guess = target;
  const fmt = new Intl.DateTimeFormat('en-GB', {timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  for(let i=0;i<4;i++) {
    const p = fmt.formatToParts(new Date(guess));
    const n = (k:string) => Number(p.find(x=>x.type===k)?.value);
    const delta = target-Date.UTC(n('year'),n('month')-1,n('day'),n('hour'),n('minute'),n('second'));
    guess += delta;
    if(!delta) break;
  }
  return guess;
}
export function regionalCountdown(date:string, now:Date, zone:string) {
  const ms = zonedMidnight(date,zone)-now.getTime();
  const s = Math.ceil(Math.max(0,ms)/1000);
  return {days:Math.floor(s/86400),hours:Math.floor(s/3600)%24,minutes:Math.floor(s/60)%60,seconds:s%60,isPast:ms<=0};
}
