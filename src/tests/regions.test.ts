import { describe,it,expect } from 'vitest';
import { regionalRelease,zonedMidnight,regionalCountdown } from '../data/regions';
describe('regional releases',()=>{
 it('uses India and UK dates',()=>{expect(regionalRelease('avengers-doomsday-2026',undefined,'IN').date).toBe('2026-12-17');expect(regionalRelease('avengers-doomsday-2026',undefined,'GB').date).toBe('2026-12-16');});
 it('labels unverified local dates',()=>{expect(regionalRelease('avengers-secret-wars-2027',undefined,'IN').label).toContain('unverified');});
 it('handles India midnight',()=>{expect(new Date(zonedMidnight('2026-12-17','Asia/Kolkata')).toISOString()).toBe('2026-12-16T18:30:00.000Z');});
 it('handles US daylight saving',()=>{expect(new Date(zonedMidnight('2027-07-01','America/New_York')).toISOString()).toBe('2027-07-01T04:00:00.000Z');});
 it('clamps expired countdown',()=>{expect(regionalCountdown('2026-12-17',new Date('2026-12-18'),'Asia/Kolkata')).toEqual({days:0,hours:0,minutes:0,seconds:0,isPast:true});});
});
