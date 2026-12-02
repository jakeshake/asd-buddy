/// <reference types="jest" />
import { ALL_MILESTONE_ITEMS, SKILL_ITEM_IDS } from '../src/data/milestones';
import { monthlyReviews, summary, weekStart } from '../src/lib/milestones';
import { MilestoneEvent, MilestoneProgress } from '../src/types';

describe('milestones', () => {
  test('item ids are unique and parent strategies are not counted as skills', () => {
    expect(new Set(ALL_MILESTONE_ITEMS.map((i) => i.id)).size).toBe(ALL_MILESTONE_ITEMS.length);
    expect(SKILL_ITEM_IDS.length).toBeLessThan(ALL_MILESTONE_ITEMS.length);
    expect(SKILL_ITEM_IDS.some((id) => id.startsWith('par.'))).toBe(false);
  });
  test('summary counts and monthly review use the last change in the month', () => {
    const p: Record<string, MilestoneProgress> = {
      'soc.1.1': { status: 'mastered', since: '2026-12-01' },
      'soc.1.2': { status: 'emerging', since: '2026-12-01' },
    };
    expect(summary(p)).toMatchObject({ mastered: 1, emerging: 1 });
    const log: MilestoneEvent[] = [
      { id: '1', itemId: 'soc.1.1', status: 'emerging', date: '2026-11-03' },
      { id: '2', itemId: 'soc.1.1', status: 'mastered', date: '2026-11-20' },
      { id: '3', itemId: 'soc.1.2', status: 'emerging', date: '2026-12-01' },
    ];
    const r = monthlyReviews(log, '2026-12');
    expect(r.map((x) => x.month)).toEqual(['2026-12', '2026-11']);
    expect(r[1].mastered).toEqual(['soc.1.1']);
    expect(r[1].emerging).toEqual([]);
    expect(r[0].emerging).toEqual(['soc.1.2']);
  });
  test('weeks start on Monday', () => {
    expect(weekStart('2026-12-02')).toBe('2026-11-30');
    expect(weekStart('2026-11-30')).toBe('2026-11-30');
  });
});
