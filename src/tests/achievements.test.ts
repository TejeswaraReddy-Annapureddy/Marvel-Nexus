import { describe, expect, it } from 'vitest';
import { CATALOG } from '../data';
import { achievements } from '../utils/achievements';
import { emptyProgress, setMany } from '../utils/progress';
describe('achievements', () => {
  it('does not unlock badges for empty history', () => expect(achievements(emptyProgress(), CATALOG).every(b => !b.unlocked)).toBe(true));
  it('unlocks first title', () => { const i = CATALOG.find(i => i.releaseStatus === 'released')!; expect(achievements(setMany(emptyProgress(),[i.id],'watched'),CATALOG).find(b=>b.id==='first')?.unlocked).toBe(true); });
  it('excludes upcoming titles from catalog completion', () => { const ids=CATALOG.filter(i=>i.releaseStatus==='released').map(i=>i.id); expect(achievements(setMany(emptyProgress(),ids,'watched'),CATALOG).find(b=>b.id==='all')?.unlocked).toBe(true); });
  it('does not award empty catalog completion', () => expect(achievements(emptyProgress(),[])).toEqual([]));
});
