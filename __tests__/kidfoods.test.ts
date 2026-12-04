/// <reference types="jest" />
import { DEFAULT_INGREDIENTS } from '../src/data/ingredients';
import { groupFoods, loggable, searchFoods } from '../src/lib/foodList';
import { constipationFactors, dayIntake, fiberGoal, fluidGoal, HydrationData, hydrationVsStools } from '../src/lib/hydration';
import { merge3 } from '../src/lib/sync/merge';
import { initialData, withDefaults } from '../src/store';
import { BowelEntry, IntakeEntry } from '../src/types';

jest.mock('../src/lib/storage', () => ({ storage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));

const at = (day: number, hour = 12) => new Date(2026, 5, day, hour).toISOString();
const born = '2022-01-15';
const meal = (day: number, ids: string[], label = 'Lunch'): IntakeEntry => ({
  id: `${day}-${ids.join()}`,
  ts: at(day),
  label,
  items: ids.map((id) => ({ name: id, ingredientId: id, portion: 1 })),
  nutrients: {},
});
const data = (p: Partial<HydrationData>): HydrationData => ({
  profile: { name: 'A', birthDate: born },
  fluids: [],
  vitals: [],
  intake: [],
  ingredients: DEFAULT_INGREDIENTS,
  ...p,
});
const water = (day: number, oz: number) => ({ id: `w${day}-${oz}`, ts: at(day, 9), oz });

describe('food library', () => {
  test('ids are unique, scores are sane, kid staples are there', () => {
    const ids = DEFAULT_INGREDIENTS.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const f of DEFAULT_INGREDIENTS.filter((i) => i.id.startsWith('gi-'))) {
      expect(f.gi!.points).toBeGreaterThanOrEqual(0);
      expect(f.gi!.points).toBeLessThanOrEqual(10);
      expect(f.gi!.endH).toBeGreaterThan(f.gi!.onsetH);
      expect(f.fiberG).toBeDefined();
    }
    for (const q of ['nugget', 'french fries', 'pizza', 'mac and cheese', 'goldfish', 'apple juice', 'ice cream'])
      expect([q, searchFoods(loggable(DEFAULT_INGREDIENTS), q === 'goldfish' ? 'cheese crackers' : q).length > 0]).toEqual([q, true]);
  });

  test('menu foods sort first in search; custom foods are grouped as added by you', () => {
    const foods = loggable(DEFAULT_INGREDIENTS);
    expect(searchFoods(foods, 'pizza', ['gi-pizza-rolls'])[0].id).toBe('gi-pizza-rolls');
    const custom = { ...foods[0], id: 'custom-1', category: 'My foods' };
    expect(groupFoods([custom])[0].category).toBe('Added by you');
  });

  test('an update adds new foods and fields but keeps a parent’s score', () => {
    const edited = { ...DEFAULT_INGREDIENTS.find((i) => i.id === 'gi-apple')!, fiberG: undefined, edited: true, gi: { points: 2, onsetH: 1, endH: 5 } };
    const old = { ...initialData(), libraryVersion: 6, ingredients: [edited] } as ReturnType<typeof initialData>;
    delete (old as Partial<typeof old>).fluids;
    delete (old as Partial<typeof old>).myFoods;
    const next = withDefaults(old);
    const apple = next.ingredients.find((i) => i.id === 'gi-apple')!;
    expect(apple.gi!.points).toBe(2);
    expect(apple.fiberG).toBe(3.6);
    expect(next.ingredients.some((i) => i.id === 'gi-nuggets')).toBe(true);
    expect([next.fluids, next.myFoods]).toEqual([[], []]);
  });

  test('menu picks from two devices both survive sync', () => {
    expect(merge3(['a', 'b'], ['a', 'b', 'c'], ['b', 'd'], 'remote').sort()).toEqual(['b', 'c', 'd']);
  });
});

describe('hydration', () => {
  test('goals follow age and can be overridden', () => {
    expect(fluidGoal({ name: '' })).toBe(40);
    expect(fluidGoal({ name: '', fluidGoalOz: 50 })).toBe(50);
    expect(fiberGoal({ name: '', birthDate: born }, new Date(2026, 5, 10))).toBeGreaterThanOrEqual(9);
  });

  test('water, drinks and the old vitals box add up without double counting', () => {
    const d = data({ fluids: [water(9, 8)], intake: [meal(9, ['gi-apple-juice', 'gi-popsicle'], 'Drink')], vitals: [{ id: 'v', ts: at(9), waterOz: 30 }] });
    expect(dayIntake(d, '2026-06-09')).toMatchObject({ waterOz: 8, otherOz: 6, totalOz: 14, tracked: true });
    expect(dayIntake(data({ vitals: d.vitals }), '2026-06-09').totalOz).toBe(30);
    // milk with lunch alone does not mean drinks were being tracked
    expect(dayIntake(data({ intake: [meal(9, ['gi-cow-milk'])] }), '2026-06-09').tracked).toBe(false);
  });

  test('flags low fluids, low fiber and binding foods; says unknown without data', () => {
    const junk = ['gi-nuggets', 'gi-fries', 'gi-string-cheese', 'gi-goldfish'];
    const d = data({ fluids: [water(8, 10), water(9, 12)], intake: [meal(8, junk), meal(9, junk)] });
    const f = Object.fromEntries(constipationFactors(d, '2026-06-10').map((x) => [x.id, x.level]));
    expect(f).toEqual({ fluid: 'flag', fiber: 'flag', binding: 'flag' });
    const none = constipationFactors(data({}), '2026-06-10');
    expect(none.map((x) => x.level)).toEqual(['unknown', 'unknown']);
    const good = data({ fluids: [water(9, 44)], intake: [meal(9, ['gi-pear', 'gi-beans', 'gi-oatmeal'])] });
    expect(constipationFactors(good, '2026-06-10').map((x) => x.level)).toEqual(['ok', 'ok']);
  });

  test('compares hard stools after low and better days', () => {
    const stool = (day: number, bristol: BowelEntry['bristol']): BowelEntry => ({ id: `s${day}`, ts: at(day, 18), bristol, color: 'brown', size: 'small', flags: [] });
    const d = data({ fluids: [water(1, 10), water(2, 10), water(5, 45), water(6, 45)] });
    expect(hydrationVsStools(d, [stool(3, 1), stool(7, 4), stool(20, 1)])).toEqual({ low: { stools: 1, hard: 1 }, ok: { stools: 1, hard: 0 } });
  });
});
