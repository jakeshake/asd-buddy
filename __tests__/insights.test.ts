/// <reference types="jest" />
import { DEFAULT_INGREDIENTS } from '../src/data/ingredients';
import { DEFAULT_SUPPLEMENTS } from '../src/data/supplements';
import { beforeAfterStarts, findTriggers, sleepHours } from '../src/lib/insights';
import { nutrientRows, totalsFor } from '../src/lib/nutrition';
import { regimenToday, weightRange } from '../src/lib/regimen';
import { BowelEntry, IntakeEntry } from '../src/types';

const at = (day: number, hour: number) => new Date(Date.UTC(2026, 0, day, hour)).toISOString();
const stool = (day: number, hour: number, bristol: BowelEntry['bristol']): BowelEntry => ({
  id: `${day}-${hour}`,
  ts: at(day, hour),
  bristol,
  color: 'brown',
  size: 'medium',
  flags: [],
});
const meal = (day: number, hour: number, ...names: string[]): IntakeEntry => ({
  id: `${day}-${hour}-${names.join()}`,
  ts: at(day, hour),
  label: 'Lunch',
  items: names.map((name) => ({ name })),
  nutrients: {},
});

describe('findTriggers', () => {
  test('flags a food followed by loose stools', () => {
    const intake: IntakeEntry[] = [];
    const stools: BowelEntry[] = [];
    for (let d = 1; d <= 20; d++) {
      intake.push(meal(d, 12, 'Rice'));
      if (d % 4 === 0) intake.push(meal(d, 12, 'Ice pop'));
      // day after ice pop -> loose stool; otherwise normal
      stools.push(stool(d, 8, (d - 1) % 4 === 0 && d > 1 ? 7 : 4));
    }
    const res = findTriggers(intake, stools);
    expect(res[0].item).toBe('ice pop');
    // 48 h window catches the loose stool the next morning and a normal one the day after
    expect(res[0].lift).toBeGreaterThanOrEqual(0.5);
    const rice = res.find((r) => r.item === 'rice')!;
    expect(rice.lift).toBeLessThan(res[0].lift);
  });

  test('needs enough exposures', () => {
    expect(findTriggers([meal(1, 12, 'Kiwi')], [stool(2, 8, 7)])).toHaveLength(0);
  });
});

describe('beforeAfterStarts', () => {
  test('compares the two windows', () => {
    const stools = [stool(1, 8, 2), stool(3, 8, 2), stool(16, 8, 4), stool(18, 8, 4)];
    const [r] = beforeAfterStarts([{ supplementId: 'x', startDate: '2026-01-15', active: true }], stools, [], 14);
    expect(r.before.avgBristol).toBe(2);
    expect(r.after.avgBristol).toBe(4);
  });
});

describe('sleep', () => {
  test('subtracts time awake', () => {
    expect(
      sleepHours({ id: 's', night: '2026-01-01', bedtime: at(1, 2), wakeTime: at(1, 13), wakings: 1, minutesAwake: 30, quality: 3 }),
    ).toBe(10.5);
  });
});

describe('nutrition', () => {
  const byId = Object.fromEntries(DEFAULT_INGREDIENTS.map((i) => [i.id, i]));
  test('foods are per gram', () => {
    const t = totalsFor([{ ingredientId: 'banana', amount: 118 }], byId);
    expect(t.kcal).toBeCloseTo(105, 0);
    expect(t.potassium).toBeCloseTo(422, 0);
  });
  test('supplements are per unit and flag ULs', () => {
    const t = totalsFor([{ ingredientId: 'spectrum-needs', amount: 3 }], byId);
    expect(t.vitC).toBeCloseTo(450);
    const rows = nutrientRows(t, '1-3');
    expect(rows.find((r) => r.id === 'vitC')!.level).toBe('aboveUL');
    expect(rows.find((r) => r.id === 'calcium')!.level).toBe('low');
  });
});

describe('supplement library', () => {
  test('contains no child-specific doses', () => {
    const text = JSON.stringify(DEFAULT_SUPPLEMENTS);
    expect(text).not.toMatch(/41 ?lb|18\.[46] ?kg|current weight/i);
  });
  test('folinic acid titration scales with weight', () => {
    const fa = DEFAULT_SUPPLEMENTS.find((s) => s.id === 'folinic-acid')!;
    const r = regimenToday({ supplementId: fa.id, startDate: '2026-01-01', active: true }, fa, '2026-01-30', 44.1);
    expect(r.week).toBe(5);
    expect(r.atTarget).toBe(true);
    expect(r.total).toMatch(/≈ 40\.0 mg\/day/);
    expect(weightRange(fa, 44.1)).toMatch(/^10\.0–40\.0 mg/);
  });
});
