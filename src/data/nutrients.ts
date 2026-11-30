// Nutrient definitions with pediatric reference intakes.
// RDA/AI and UL values: NIH Office of Dietary Supplements / National Academies DRIs.
// Age groups: 1-3, 4-8, 9-13 years (9-13 uses male values where they differ).
// ULs for niacin, magnesium, folate and vitamin E apply to supplemental/synthetic forms only.

export type AgeGroup = '1-3' | '4-8' | '9-13';

export interface NutrientDef {
  id: string;
  name: string;
  unit: string;
  group: 'Macros' | 'Vitamins' | 'Minerals' | 'Fats & lipids' | 'Other';
  rda?: Record<AgeGroup, number>;
  ul?: Record<AgeGroup, number>;
  ulNote?: string;
}

export const NUTRIENTS: NutrientDef[] = [
  { id: 'kcal', name: 'Calories', unit: 'kcal', group: 'Macros' },
  { id: 'protein', name: 'Protein', unit: 'g', group: 'Macros', rda: { '1-3': 13, '4-8': 19, '9-13': 34 } },
  { id: 'fat', name: 'Fat', unit: 'g', group: 'Macros' },
  { id: 'carbs', name: 'Carbohydrate', unit: 'g', group: 'Macros' },
  { id: 'fiber', name: 'Fiber', unit: 'g', group: 'Macros', rda: { '1-3': 19, '4-8': 25, '9-13': 31 } },
  { id: 'sugar', name: 'Sugars', unit: 'g', group: 'Macros' },

  {
    id: 'vitA',
    name: 'Vitamin A',
    unit: 'mcg RAE',
    group: 'Vitamins',
    rda: { '1-3': 300, '4-8': 400, '9-13': 600 },
    ul: { '1-3': 600, '4-8': 900, '9-13': 1700 },
    ulNote: 'UL is for preformed vitamin A (retinol)',
  },
  {
    id: 'vitC',
    name: 'Vitamin C',
    unit: 'mg',
    group: 'Vitamins',
    rda: { '1-3': 15, '4-8': 25, '9-13': 45 },
    ul: { '1-3': 400, '4-8': 650, '9-13': 1200 },
  },
  {
    id: 'vitD',
    name: 'Vitamin D',
    unit: 'IU',
    group: 'Vitamins',
    rda: { '1-3': 600, '4-8': 600, '9-13': 600 },
    ul: { '1-3': 2500, '4-8': 3000, '9-13': 4000 },
  },
  {
    id: 'vitE',
    name: 'Vitamin E',
    unit: 'mg',
    group: 'Vitamins',
    rda: { '1-3': 6, '4-8': 7, '9-13': 11 },
    ul: { '1-3': 200, '4-8': 300, '9-13': 600 },
    ulNote: 'UL applies to supplemental forms',
  },
  { id: 'vitK', name: 'Vitamin K', unit: 'mcg', group: 'Vitamins', rda: { '1-3': 30, '4-8': 55, '9-13': 60 } },
  { id: 'b1', name: 'Thiamin (B1)', unit: 'mg', group: 'Vitamins', rda: { '1-3': 0.5, '4-8': 0.6, '9-13': 0.9 } },
  { id: 'b2', name: 'Riboflavin (B2)', unit: 'mg', group: 'Vitamins', rda: { '1-3': 0.5, '4-8': 0.6, '9-13': 0.9 } },
  {
    id: 'b3',
    name: 'Niacin (B3)',
    unit: 'mg',
    group: 'Vitamins',
    rda: { '1-3': 6, '4-8': 8, '9-13': 12 },
    ul: { '1-3': 10, '4-8': 15, '9-13': 20 },
    ulNote: 'UL applies to supplemental niacin/niacinamide',
  },
  { id: 'b5', name: 'Pantothenic acid (B5)', unit: 'mg', group: 'Vitamins', rda: { '1-3': 2, '4-8': 3, '9-13': 4 } },
  {
    id: 'b6',
    name: 'Vitamin B6',
    unit: 'mg',
    group: 'Vitamins',
    rda: { '1-3': 0.5, '4-8': 0.6, '9-13': 1.0 },
    ul: { '1-3': 30, '4-8': 40, '9-13': 60 },
  },
  {
    id: 'folate',
    name: 'Folate',
    unit: 'mcg DFE',
    group: 'Vitamins',
    rda: { '1-3': 150, '4-8': 200, '9-13': 300 },
    ulNote: 'The folate UL applies to folic acid only, not food folate, methylfolate or folinic acid',
  },
  { id: 'b12', name: 'Vitamin B12', unit: 'mcg', group: 'Vitamins', rda: { '1-3': 0.9, '4-8': 1.2, '9-13': 1.8 } },
  { id: 'biotin', name: 'Biotin', unit: 'mcg', group: 'Vitamins', rda: { '1-3': 8, '4-8': 12, '9-13': 20 } },
  {
    id: 'choline',
    name: 'Choline',
    unit: 'mg',
    group: 'Vitamins',
    rda: { '1-3': 200, '4-8': 250, '9-13': 375 },
    ul: { '1-3': 1000, '4-8': 1000, '9-13': 2000 },
  },

  {
    id: 'calcium',
    name: 'Calcium',
    unit: 'mg',
    group: 'Minerals',
    rda: { '1-3': 700, '4-8': 1000, '9-13': 1300 },
    ul: { '1-3': 2500, '4-8': 2500, '9-13': 3000 },
  },
  {
    id: 'iron',
    name: 'Iron',
    unit: 'mg',
    group: 'Minerals',
    rda: { '1-3': 7, '4-8': 10, '9-13': 8 },
    ul: { '1-3': 40, '4-8': 40, '9-13': 40 },
  },
  { id: 'magnesium', name: 'Magnesium', unit: 'mg', group: 'Minerals', rda: { '1-3': 80, '4-8': 130, '9-13': 240 } },
  {
    id: 'zinc',
    name: 'Zinc',
    unit: 'mg',
    group: 'Minerals',
    rda: { '1-3': 3, '4-8': 5, '9-13': 8 },
    ul: { '1-3': 7, '4-8': 12, '9-13': 23 },
  },
  { id: 'potassium', name: 'Potassium', unit: 'mg', group: 'Minerals', rda: { '1-3': 2000, '4-8': 2300, '9-13': 2500 } },
  { id: 'sodium', name: 'Sodium', unit: 'mg', group: 'Minerals' },
  {
    id: 'iodine',
    name: 'Iodine',
    unit: 'mcg',
    group: 'Minerals',
    rda: { '1-3': 90, '4-8': 90, '9-13': 120 },
    ul: { '1-3': 200, '4-8': 300, '9-13': 600 },
  },
  {
    id: 'selenium',
    name: 'Selenium',
    unit: 'mcg',
    group: 'Minerals',
    rda: { '1-3': 20, '4-8': 30, '9-13': 40 },
    ul: { '1-3': 90, '4-8': 150, '9-13': 280 },
  },

  { id: 'epa', name: 'EPA', unit: 'mg', group: 'Fats & lipids' },
  { id: 'dha', name: 'DHA', unit: 'mg', group: 'Fats & lipids' },
  { id: 'ala', name: 'ALA (omega-3)', unit: 'mg', group: 'Fats & lipids' },
  { id: 'la', name: 'Linoleic acid (omega-6)', unit: 'mg', group: 'Fats & lipids' },
  { id: 'phospholipids', name: 'Phospholipids', unit: 'mg', group: 'Fats & lipids' },

  { id: 'carnitine', name: 'Carnitine (L + acetyl)', unit: 'mg', group: 'Other' },
  { id: 'coq10', name: 'CoQ10', unit: 'mg', group: 'Other' },
  { id: 'creatine', name: 'Creatine', unit: 'mg', group: 'Other' },
  { id: 'butyrate', name: 'Butyrate', unit: 'mg', group: 'Other' },
  { id: 'glycine', name: 'Glycine', unit: 'mg', group: 'Other' },
];

export const NUTRIENT_BY_ID: Record<string, NutrientDef> = Object.fromEntries(NUTRIENTS.map((n) => [n.id, n]));

export function ageGroupFor(birthDate: string | undefined, today = new Date()): AgeGroup {
  if (!birthDate) return '4-8';
  const b = new Date(birthDate + 'T00:00:00');
  const years = (today.getTime() - b.getTime()) / (365.25 * 24 * 3600 * 1000);
  if (years < 4) return '1-3';
  if (years < 9) return '4-8';
  return '9-13';
}
