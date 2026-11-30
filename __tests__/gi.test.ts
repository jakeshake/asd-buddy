/// <reference types="jest" />
import { DEFAULT_INGREDIENTS } from '../src/data/ingredients';
import { giStatus, riskFor } from '../src/lib/gi';
import { sleepStats } from '../src/lib/insights';
import { BowelEntry, IntakeEntry } from '../src/types';

const byId = Object.fromEntries(DEFAULT_INGREDIENTS.map((i) => [i.id, i]));
const NOW = Date.UTC(2026, 5, 10, 18);
const ago = (h: number) => new Date(NOW - h * 3600000).toISOString();
const meal = (h: number, ingredientId: string, portion = 1): IntakeEntry => ({
  id: `${h}-${ingredientId}`,
  ts: ago(h),
  label: 'Snack',
  items: [{ name: byId[ingredientId].name, ingredientId, portion }],
  nutrients: {},
});

describe('gut load', () => {
  test('rolling windows sum points × portion', () => {
    const intake = [meal(1, 'gi-apple', 2), meal(5, 'gi-pear'), meal(20, 'gi-cherries'), meal(30, 'gi-mango')];
    const st = giStatus(intake, [], byId, NOW);
    expect(st.load4).toBe(16); // apple 8 × 2
    expect(st.load6).toBe(24); // + pear 8
    expect(st.load24).toBe(30); // + cherries 6 (mango is 30 h ago)
  });

  test('smoothie grams convert to portions of the standard serving', () => {
    const e: IntakeEntry = {
      id: 'x',
      ts: ago(1),
      label: 'Smoothie',
      items: [{ name: 'Banana', ingredientId: 'banana', amount: 236 }],
      nutrients: {},
    };
    expect(giStatus([e], [], byId, NOW).load4).toBe(8); // 2 × 118 g at 4 pts
  });

  test('active and upcoming windows', () => {
    const st = giStatus([meal(3, 'gi-apple'), meal(1, 'gi-broccoli')], [], byId, NOW);
    expect(st.active.map((a) => a.name)).toEqual(['Apple']); // osmotic window 2–10 h is open
    expect(st.upcoming.map((a) => a.name)).toEqual(['Broccoli']); // fermentation window opens at 6 h
  });

  test('risk thresholds', () => {
    expect(riskFor(10, 20)).toBe('Low');
    expect(riskFor(24, 20)).toBe('Moderate');
    expect(riskFor(10, 130)).toBe('High');
  });

  test('overflow: leak within 48 h after a hard stool', () => {
    const hard: BowelEntry = { id: 'a', ts: ago(30), bristol: 1, color: 'brown', size: 'small', flags: [] };
    const leak: BowelEntry = { id: 'b', ts: ago(5), kind: 'leak', severity: 2, bristol: 7, color: 'brown', size: 'small', flags: [] };
    const st = giStatus([], [hard, leak], byId, NOW);
    expect(st.overflow).toBe(true);
    expect(st.hoursSinceLeak).toBe(5);
    expect(giStatus([], [{ ...hard, bristol: 4 }, leak], byId, NOW).overflow).toBe(false);
  });
});

describe('sleep stats', () => {
  test('goal percentage and rolling averages', () => {
    const night = (d: number, hours: number) => ({
      id: String(d),
      night: `2026-06-0${d}`,
      bedtime: new Date(Date.UTC(2026, 5, d, 2)).toISOString(),
      wakeTime: new Date(Date.UTC(2026, 5, d, 2 + hours)).toISOString(),
      wakings: 0,
      minutesAwake: 0,
      quality: 3 as const,
    });
    const st = sleepStats([night(1, 8), night(2, 10), night(3, 10), night(4, 12), night(5, 11)], 11);
    expect(st.lastHours).toBe(11);
    expect(st.pctOfGoal).toBe(100);
    expect(st.avg4).toBe(10.75);
    expect(st.avg8).toBe(10.2);
  });
});
