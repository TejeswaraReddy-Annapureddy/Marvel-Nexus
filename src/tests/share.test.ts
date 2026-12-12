import { describe, expect, it } from 'vitest';
import { generatePlan } from '../algorithms/planner';
import { CONTENT, INFINITY_MARATHON } from '../data/content';
import { planToText, splitForMessages } from '../utils/share';

describe('splitForMessages', () => {
  it('keeps every message under 1000 characters and loses no text', () => {
    const text = Array.from({ length: 120 }, (_, i) => `Line number ${i} with some padding text`).join('\n');
    const parts = splitForMessages(text);
    expect(parts.length).toBeGreaterThan(1);
    for (const p of parts) expect(p.length).toBeLessThan(1000);
    const joined = parts.map((p) => p.replace(/^\(\d+\/\d+\) /, '')).join('\n');
    expect(joined.replace(/\s+/g, ' ')).toBe(text.replace(/\s+/g, ' '));
  });
  it('splits a single overlong line', () => {
    const parts = splitForMessages('x'.repeat(2500));
    for (const p of parts) expect(p.length).toBeLessThan(1000);
    expect(parts.map((p) => p.replace(/^\(\d+\/\d+\) /, '')).join('')).toBe('x'.repeat(2500));
  });
  it('does not number a single message', () => {
    expect(splitForMessages('short')).toEqual(['short']);
  });
});

describe('planToText', () => {
  it('includes titles, days and the disclaimer', () => {
    const plan = generatePlan(CONTENT, {
      targetId: INFINITY_MARATHON, totalDays: 2, minutesPerDay: 300, watchedIds: [], allowRewatch: false,
      preference: 'essential', include: { animated: true, series: true, legacy: true }, allowSplitAcrossDays: false, order: 'release',
    });
    const text = planToText(plan, 'Test plan');
    expect(text).toContain('Day 1');
    expect(text).toContain('Iron Man');
    expect(text).toContain('Unofficial fan-made');
  });
});
