import { Ingredient } from '../types';

/** One line of a ready-made smoothie. `ingredientId` is a library ingredient; `name`/`unit` build a plain serving if it is missing. */
export interface PresetItem {
  ingredientId: string;
  amount: number;
  name?: string;
  unit?: string;
}

export interface SmoothiePreset {
  id: string;
  name: string;
  description: string;
  items: PresetItem[];
}

const plain = (id: string, name: string, amount: number, unit = 'serving'): PresetItem => ({ ingredientId: `sup-${id}`, amount, name, unit });

/**
 * A methyl-donor-limiting template: folinic acid and hydroxo-B12 instead of methylfolate/methyl-B12,
 * choline kept near the adequate intake, and minerals (zinc, copper, iron) balanced as a set.
 * Amounts are written for roughly a 40 lb child — change every amount to fit your child and clinician.
 */
export const SMOOTHIE_PRESETS: SmoothiePreset[] = [
  {
    id: 'preset-methyl-limit-morning',
    name: 'Methyl-limiting · morning smoothie',
    description: 'For families whose clinician advised limiting methyl donors. Folinic acid and hydroxo-B12 instead of methyl forms, a reduced choline dose, and zinc kept low.',
    items: [
      { ingredientId: 'spectrum-needs', amount: 1.5 },
      { ingredientId: 'skh-kids-mv-mf', amount: 1 },
      { ingredientId: 'folinic-acid-liquid', amount: 3 },
      plain('sulforaphane', 'Sulforaphane (Avmacol)', 1, 'tablet'),
      { ingredientId: 'jarrow-ubiquinol', amount: 2 },
      { ingredientId: 'alcar', amount: 1 },
      { ingredientId: 'sunbutyrate', amount: 1 },
      { ingredientId: 'hydroxo-b12', amount: 10 },
      { ingredientId: 'd3k2-drops', amount: 1 },
      { ingredientId: 'barleans', amount: 2 },
      { ingredientId: 'bodybio-pc', amount: 2 },
      { ingredientId: 'balance-oil', amount: 1 },
      plain('prodromeglia', 'ProdromeGlia Plasmalogens', 2, 'softgel'),
      { ingredientId: 'pqq', amount: 5 },
      plain('s-acetyl-glutathione-sag', 'S-Acetyl Glutathione', 1, 'capsule'),
      plain('taurine', 'Taurine', 1, 'serving'),
      plain('lions-mane', "Lion's Mane", 0.5, 'scoop'),
      { ingredientId: 'collagen', amount: 1 },
      { ingredientId: 'choline-bitartrate', amount: 300 },
      { ingredientId: 'zinc-gummy', amount: 0.25 },
    ],
  },
  {
    id: 'preset-methyl-limit-afternoon',
    name: 'Methyl-limiting · afternoon pouch',
    description: 'Second dose of CoQ10, omega-3s, calcium and daytime magnesium (threonate). Keep calcium away from iron and zinc.',
    items: [
      { ingredientId: 'jarrow-ubiquinol', amount: 1 },
      { ingredientId: 'nordic-dha', amount: 1 },
      plain('accentrate', 'LPC-DHA/EPA (Accentrate)', 1, 'capsule'),
      { ingredientId: 'calcium-citrate', amount: 1 },
      { ingredientId: 'magnesium-threonate', amount: 1.5 },
    ],
  },
  {
    id: 'preset-methyl-limit-dinner',
    name: 'Methyl-limiting · dinner minerals',
    description: 'Iron (only when labs call for it), copper and magnesium glycinate gummies — separated from calcium and zinc.',
    items: [
      { ingredientId: 'iron-gummy', amount: 5 },
      { ingredientId: 'copper-gummy', amount: 0.8 },
      { ingredientId: 'mg-glycinate-gummy', amount: 2 },
    ],
  },
];

/** A ready-to-store plain supplement for a preset line whose ingredient is not in the library yet. */
export const presetFallback = (it: PresetItem): Ingredient => ({
  id: it.ingredientId,
  name: it.name ?? it.ingredientId,
  kind: 'supplement',
  unit: it.unit ?? 'serving',
  perUnit: {},
  portions: [{ label: `1 ${it.unit ?? 'serving'}`, amount: 1 }],
  source: 'No nutrient panel',
  custom: true,
});
