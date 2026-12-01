/// <reference types="jest" />
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: async () => null,
  setItem: async () => {},
  removeItem: async () => {},
}));

import { DEFAULT_INGREDIENTS } from '../src/data/ingredients';
import { lifeStageFor, NUTRIENT_BY_ID, referenceFor } from '../src/data/nutrients';
import { DEFAULT_SUPPLEMENTS } from '../src/data/supplements';
import { breakdown, nutrientRows } from '../src/lib/nutrition';
import { initialData, withDefaults } from '../src/store';
import { Ingredient } from '../src/types';

const byId = Object.fromEntries(DEFAULT_INGREDIENTS.map((i) => [i.id, i]));

describe('DRI reference values', () => {
  test('life stage uses age and sex', () => {
    const now = new Date('2026-12-01T12:00:00');
    expect(lifeStageFor('2022-06-01', undefined, now)).toBe('4-8');
    expect(lifeStageFor('2024-06-01', undefined, now)).toBe('1-3');
    expect(lifeStageFor('2015-06-01', 'female', now)).toBe('F9-13');
    expect(lifeStageFor('2015-06-01', undefined, now)).toBe('M9-13');
    expect(lifeStageFor(undefined)).toBe('4-8');
  });

  test('protein RDA is weight-based when weight is known', () => {
    expect(referenceFor(NUTRIENT_BY_ID.protein, '4-8').rda).toBe(19);
    expect(referenceFor(NUTRIENT_BY_ID.protein, '4-8', 20).rda).toBeCloseTo(19);
    expect(referenceFor(NUTRIENT_BY_ID.protein, '1-3', 14).rda).toBeCloseTo(14.7);
  });

  test('therapeutic ranges scale with weight and respect caps', () => {
    const c = referenceFor(NUTRIENT_BY_ID.carnitine, '4-8', 18.6).therapeutic!;
    expect(c.min).toBeCloseTo(930);
    expect(c.max).toBeCloseTo(1860);
    expect(referenceFor(NUTRIENT_BY_ID.coq10, 'M19+', 80).therapeutic).toMatchObject({ min: 600, max: 600 });
  });
});

describe('daily totals', () => {
  const stack = (items: [string, number][]) =>
    breakdown(
      items.map(([ingredientId, amount]) => ({ ingredientId, amount, source: 'test' })),
      byId,
    );

  test('Spectrum Needs 3 scoops for a 4–8 year old', () => {
    const bd = stack([['spectrum-needs', 3]]);
    const rows = Object.fromEntries(nutrientRows(bd.total, '4-8', { supplemental: bd.supplemental, weightKg: 18.6 }).map((r) => [r.id, r]));
    // vitamin C 450 mg vs RDA 25 / UL 650
    expect(rows.vitC.overRda).toBeCloseTo(425);
    expect(rows.vitC.level).toBe('high');
    // B6 15 mg vs UL 40 -> under UL
    expect(rows.b6.overUl).toBe(0);
    // niacinamide 18.75 mg vs supplemental UL 15 -> over
    expect(rows.b3.level).toBe('aboveUL');
    expect(rows.b3.overUl).toBeCloseTo(3.75);
    // magnesium 150 mg supplemental vs UL 110
    expect(rows.magnesium.overUl).toBeCloseTo(40);
    // folate UL is for folic acid only — not applied to methylfolate/folinic acid
    expect(rows.folate.ulApplied).toBe(false);
    expect(rows.folate.level).toBe('high');
    // calcium stays low by design
    expect(rows.calcium.level).toBe('low');
    // CoQ10 187.5 mg vs 186–372 mg therapeutic range at 18.6 kg
    expect(rows.coq10.level).toBe('inTarget');
  });

  test('magnesium from food does not count toward its supplement-only UL', () => {
    const bd = stack([
      ['spinach', 200],
      ['hemp', 30],
    ]);
    const mg = nutrientRows(bd.total, '1-3', { supplemental: bd.supplemental }).find((r) => r.id === 'magnesium')!;
    expect(mg.amount).toBeGreaterThan(65);
    expect(mg.ulCompared).toBe(0);
    expect(mg.level).not.toBe('aboveUL');
  });

  test('contributions are tracked per product', () => {
    const bd = stack([
      ['spectrum-needs', 3],
      ['jarrow-ubiquinol', 4],
    ]);
    expect(bd.contributions.coq10.map((c) => c.name)).toEqual(['Ubiquinol CoQ10 (Jarrow QH-absorb 100 mg)', 'Spectrum Needs (NeuroNeeds)']);
    expect(bd.total.coq10).toBeCloseTo(587.5);
  });

  test('Nordic DHA formulas use label values', () => {
    expect(byId['nordic-dha-adult'].perUnit).toMatchObject({ epa: 102.5, dha: 240 });
    expect(byId['nordic-dha'].perUnit).toMatchObject({ epa: 205, dha: 480 });
  });
});

describe('library migration', () => {
  test('old QNeeds data moves to Jarrow and unedited built-ins refresh', () => {
    const old = initialData();
    const qneeds: Ingredient = {
      id: 'qneeds',
      name: 'Ubiquinol CoQ10 (QNeeds)',
      kind: 'supplement',
      unit: 'softgel',
      perUnit: { coq10: 100 },
    };
    const staleSpectrum = { ...byId['spectrum-needs'], name: 'SpectrumNeeds (NeuroNeeds)' };
    const edited = { ...byId.banana, name: 'My banana', edited: true };
    const d = withDefaults({
      ...old,
      libraryVersion: 1,
      ingredients: [qneeds, staleSpectrum, edited],
      recipes: [{ id: 'r', name: 'AM', items: [{ ingredientId: 'qneeds', amount: 2 }] }],
      supplements: [{ ...DEFAULT_SUPPLEMENTS.find((x) => x.id === 'coq10-q-needs')!, name: 'CoQ10 (Q Needs)', ingredientId: undefined }],
    });
    expect(d.ingredients.find((i) => i.id === 'qneeds')).toBeUndefined();
    expect(d.ingredients.find((i) => i.id === 'spectrum-needs')!.name).toBe('Spectrum Needs (NeuroNeeds)');
    expect(d.ingredients.find((i) => i.id === 'banana')!.name).toBe('My banana');
    expect(d.recipes[0].items[0].ingredientId).toBe('jarrow-ubiquinol');
    expect(d.supplements.find((s) => s.id === 'coq10-q-needs')!.name).toMatch(/Jarrow/);
    expect(d.libraryVersion).toBe(2);
  });
});
