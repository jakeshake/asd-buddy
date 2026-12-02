// Dietary Reference Intakes by life stage and sex.
// Source: National Academies DRI tables as summarized by the NIH Office of Dietary Supplements
// (potassium/sodium per the 2019 update). RDA where one exists, otherwise AI (marked).
// Protein also has a weight-based RDA (g/kg), used when the child's weight is known.
// Some ULs only apply to part of the intake (see `ulScope`), which the totals screen respects.

export type LifeStage = '0-6m' | '7-12m' | '1-3' | '4-8' | 'M9-13' | 'F9-13' | 'M14-18' | 'F14-18' | 'M19+' | 'F19+';
export const LIFE_STAGES: LifeStage[] = ['0-6m', '7-12m', '1-3', '4-8', 'M9-13', 'F9-13', 'M14-18', 'F14-18', 'M19+', 'F19+'];

/** Backwards-compatible alias. */
export type AgeGroup = LifeStage;

type V = number | null;
type Row = [V, V, V, V, V, V, V, V, V, V];

const byStage = (r: Row): Partial<Record<LifeStage, number>> =>
  Object.fromEntries(LIFE_STAGES.map((s, i) => [s, r[i]]).filter(([, v]) => v !== null)) as Partial<Record<LifeStage, number>>;

/**
 * Which part of intake the UL applies to.
 * - total: food + supplements
 * - supplemental: supplements/fortificants only (magnesium, niacin, vitamin E)
 * - preformed: preformed vitamin A (retinol) only — approximated here by supplement-sourced vitamin A
 * - folicAcid: synthetic folic acid only; methylfolate and folinic acid are not covered, so it is not applied
 */
export type UlScope = 'total' | 'supplemental' | 'preformed' | 'folicAcid';

export interface TherapeuticRange {
  minPerKg: number;
  maxPerKg: number;
  maxAbs?: number;
  label: string;
  source: string;
}

export interface NutrientDef {
  id: string;
  name: string;
  unit: string;
  group: 'Macros' | 'Vitamins' | 'Minerals' | 'Fats & lipids' | 'Other';
  rda?: Partial<Record<LifeStage, number>>;
  /** stages where the value is an Adequate Intake rather than an RDA */
  ai?: LifeStage[] | 'all';
  ul?: Partial<Record<LifeStage, number>>;
  ulScope?: UlScope;
  note?: string;
  /** weight-based RDA (protein) */
  perKg?: Partial<Record<LifeStage, number>>;
  /** weight-based therapeutic range used in some clinical protocols (not an RDA) */
  therapeutic?: TherapeuticRange;
}

const INFANT: LifeStage[] = ['0-6m', '7-12m'];

export const NUTRIENTS: NutrientDef[] = [
  { id: 'kcal', name: 'Calories', unit: 'kcal', group: 'Macros' },
  {
    id: 'protein',
    name: 'Protein',
    unit: 'g',
    group: 'Macros',
    rda: byStage([9.1, 11, 13, 19, 34, 34, 52, 46, 56, 46]),
    ai: ['0-6m'],
    perKg: {
      '7-12m': 1.2,
      '1-3': 1.05,
      '4-8': 0.95,
      'M9-13': 0.95,
      'F9-13': 0.95,
      'M14-18': 0.85,
      'F14-18': 0.85,
      'M19+': 0.8,
      'F19+': 0.8,
    },
    note: 'With a weight on file, the protein RDA is grams per kg of body weight.',
  },
  { id: 'fat', name: 'Fat', unit: 'g', group: 'Macros' },
  { id: 'carbs', name: 'Carbohydrate', unit: 'g', group: 'Macros' },
  { id: 'fiber', name: 'Fiber', unit: 'g', group: 'Macros', rda: byStage([null, null, 19, 25, 31, 26, 38, 26, 38, 25]), ai: 'all' },
  { id: 'sugar', name: 'Sugars', unit: 'g', group: 'Macros' },

  {
    id: 'vitA',
    name: 'Vitamin A',
    unit: 'mcg RAE',
    group: 'Vitamins',
    rda: byStage([400, 500, 300, 400, 600, 600, 900, 700, 900, 700]),
    ai: INFANT,
    ul: byStage([600, 600, 600, 900, 1700, 1700, 2800, 2800, 3000, 3000]),
    ulScope: 'preformed',
    note: 'The UL applies to preformed vitamin A (retinol). Beta-carotene from fruit and vegetables does not count toward it.',
  },
  {
    id: 'vitC',
    name: 'Vitamin C',
    unit: 'mg',
    group: 'Vitamins',
    rda: byStage([40, 50, 15, 25, 45, 45, 75, 65, 90, 75]),
    ai: INFANT,
    ul: byStage([null, null, 400, 650, 1200, 1200, 1800, 1800, 2000, 2000]),
    ulScope: 'total',
    note: 'Above the UL the usual effect is loose stools or stomach upset.',
  },
  {
    id: 'vitD',
    name: 'Vitamin D',
    unit: 'IU',
    group: 'Vitamins',
    rda: byStage([400, 400, 600, 600, 600, 600, 600, 600, 600, 600]),
    ai: INFANT,
    ul: byStage([1000, 1500, 2500, 3000, 4000, 4000, 4000, 4000, 4000, 4000]),
    ulScope: 'total',
    note: 'Clinicians sometimes dose above the UL to correct a measured deficiency — check a 25-OH vitamin D level.',
  },
  {
    id: 'vitE',
    name: 'Vitamin E',
    unit: 'mg',
    group: 'Vitamins',
    rda: byStage([4, 5, 6, 7, 11, 11, 15, 15, 15, 15]),
    ai: INFANT,
    ul: byStage([null, null, 200, 300, 600, 600, 800, 800, 1000, 1000]),
    ulScope: 'supplemental',
    note: 'The UL applies to supplemental alpha-tocopherol only.',
  },
  {
    id: 'vitK',
    name: 'Vitamin K',
    unit: 'mcg',
    group: 'Vitamins',
    rda: byStage([2, 2.5, 30, 55, 60, 60, 75, 75, 120, 90]),
    ai: 'all',
    note: 'No UL has been set.',
  },
  {
    id: 'b1',
    name: 'Thiamin (B1)',
    unit: 'mg',
    group: 'Vitamins',
    rda: byStage([0.2, 0.3, 0.5, 0.6, 0.9, 0.9, 1.2, 1.0, 1.2, 1.1]),
    ai: INFANT,
    note: 'No UL has been set.',
  },
  {
    id: 'b2',
    name: 'Riboflavin (B2)',
    unit: 'mg',
    group: 'Vitamins',
    rda: byStage([0.3, 0.4, 0.5, 0.6, 0.9, 0.9, 1.3, 1.0, 1.3, 1.1]),
    ai: INFANT,
    note: 'No UL has been set; the excess turns urine bright yellow.',
  },
  {
    id: 'b3',
    name: 'Niacin (B3)',
    unit: 'mg',
    group: 'Vitamins',
    rda: byStage([2, 4, 6, 8, 12, 12, 16, 14, 16, 14]),
    ai: INFANT,
    ul: byStage([null, null, 10, 15, 20, 20, 30, 30, 35, 35]),
    ulScope: 'supplemental',
    note: 'The UL applies to supplemental niacin and niacinamide. It was set from flushing with nicotinic acid; niacinamide does not cause flushing.',
  },
  {
    id: 'b5',
    name: 'Pantothenic acid (B5)',
    unit: 'mg',
    group: 'Vitamins',
    rda: byStage([1.7, 1.8, 2, 3, 4, 4, 5, 5, 5, 5]),
    ai: 'all',
    note: 'No UL has been set.',
  },
  {
    id: 'b6',
    name: 'Vitamin B6',
    unit: 'mg',
    group: 'Vitamins',
    rda: byStage([0.1, 0.3, 0.5, 0.6, 1.0, 1.0, 1.3, 1.2, 1.3, 1.3]),
    ai: INFANT,
    ul: byStage([null, null, 30, 40, 60, 60, 80, 80, 100, 100]),
    ulScope: 'total',
    note: 'Long-term high B6 can cause nerve symptoms (tingling, numbness).',
  },
  {
    id: 'folate',
    name: 'Folate',
    unit: 'mcg DFE',
    group: 'Vitamins',
    rda: byStage([65, 80, 150, 200, 300, 300, 400, 400, 400, 400]),
    ai: INFANT,
    ul: byStage([null, null, 300, 400, 600, 600, 800, 800, 1000, 1000]),
    ulScope: 'folicAcid',
    note: 'The folate UL covers synthetic folic acid only. Methylfolate and folinic acid are not covered by it, so it is not applied here.',
  },
  {
    id: 'b12',
    name: 'Vitamin B12',
    unit: 'mcg',
    group: 'Vitamins',
    rda: byStage([0.4, 0.5, 0.9, 1.2, 1.8, 1.8, 2.4, 2.4, 2.4, 2.4]),
    ai: INFANT,
    note: 'No UL has been set.',
  },
  {
    id: 'biotin',
    name: 'Biotin',
    unit: 'mcg',
    group: 'Vitamins',
    rda: byStage([5, 6, 8, 12, 20, 20, 25, 25, 30, 30]),
    ai: 'all',
    note: 'No UL. High biotin can distort some blood tests (thyroid, troponin) — tell the lab.',
  },
  {
    id: 'choline',
    name: 'Choline',
    unit: 'mg',
    group: 'Vitamins',
    rda: byStage([125, 150, 200, 250, 375, 375, 550, 400, 550, 425]),
    ai: 'all',
    ul: byStage([null, null, 1000, 1000, 2000, 2000, 3000, 3000, 3500, 3500]),
    ulScope: 'total',
  },

  {
    id: 'calcium',
    name: 'Calcium',
    unit: 'mg',
    group: 'Minerals',
    rda: byStage([200, 260, 700, 1000, 1300, 1300, 1300, 1300, 1000, 1000]),
    ai: INFANT,
    ul: byStage([1000, 1500, 2500, 2500, 3000, 3000, 3000, 3000, 2500, 2500]),
    ulScope: 'total',
  },
  {
    id: 'iron',
    name: 'Iron',
    unit: 'mg',
    group: 'Minerals',
    rda: byStage([0.27, 11, 7, 10, 8, 8, 11, 15, 8, 18]),
    ai: ['0-6m'],
    ul: byStage([40, 40, 40, 40, 40, 40, 45, 45, 45, 45]),
    ulScope: 'total',
  },
  {
    id: 'magnesium',
    name: 'Magnesium',
    unit: 'mg',
    group: 'Minerals',
    rda: byStage([30, 75, 80, 130, 240, 240, 410, 360, 400, 310]),
    ai: INFANT,
    ul: byStage([null, null, 65, 110, 350, 350, 350, 350, 350, 350]),
    ulScope: 'supplemental',
    note: 'The UL covers supplemental magnesium only (its effect is loose stools), not magnesium from food.',
  },
  {
    id: 'zinc',
    name: 'Zinc',
    unit: 'mg',
    group: 'Minerals',
    rda: byStage([2, 3, 3, 5, 8, 8, 11, 9, 11, 8]),
    ai: ['0-6m'],
    ul: byStage([4, 5, 7, 12, 23, 23, 34, 34, 40, 40]),
    ulScope: 'total',
    note: 'Long-term zinc above the UL can cause copper deficiency.',
  },
  {
    id: 'copper',
    name: 'Copper',
    unit: 'mcg',
    group: 'Minerals',
    rda: byStage([200, 220, 340, 440, 700, 700, 890, 890, 900, 900]),
    ai: INFANT,
    ul: byStage([null, null, 1000, 3000, 5000, 5000, 8000, 8000, 10000, 10000]),
    ulScope: 'total',
  },
  {
    id: 'potassium',
    name: 'Potassium',
    unit: 'mg',
    group: 'Minerals',
    rda: byStage([400, 860, 2000, 2300, 2500, 2300, 3000, 2300, 3400, 2600]),
    ai: 'all',
  },
  {
    id: 'sodium',
    name: 'Sodium',
    unit: 'mg',
    group: 'Minerals',
    rda: byStage([110, 370, 800, 1000, 1200, 1200, 1500, 1500, 1500, 1500]),
    ai: 'all',
    note: 'Sodium has no UL; intakes above 1,200 mg (1–3 y), 1,500 mg (4–8 y) or 1,800 mg (9–13 y) are worth reducing.',
  },
  {
    id: 'iodine',
    name: 'Iodine',
    unit: 'mcg',
    group: 'Minerals',
    rda: byStage([110, 130, 90, 90, 120, 120, 150, 150, 150, 150]),
    ai: INFANT,
    ul: byStage([null, null, 200, 300, 600, 600, 900, 900, 1100, 1100]),
    ulScope: 'total',
  },
  {
    id: 'selenium',
    name: 'Selenium',
    unit: 'mcg',
    group: 'Minerals',
    rda: byStage([15, 20, 20, 30, 40, 40, 55, 55, 55, 55]),
    ai: INFANT,
    ul: byStage([45, 60, 90, 150, 280, 280, 400, 400, 400, 400]),
    ulScope: 'total',
  },
  {
    id: 'manganese',
    name: 'Manganese',
    unit: 'mg',
    group: 'Minerals',
    rda: byStage([0.003, 0.6, 1.2, 1.5, 1.9, 1.6, 2.2, 1.6, 2.3, 1.8]),
    ai: 'all',
    ul: byStage([null, null, 2, 3, 6, 6, 9, 9, 11, 11]),
    ulScope: 'total',
  },
  {
    id: 'chromium',
    name: 'Chromium',
    unit: 'mcg',
    group: 'Minerals',
    rda: byStage([0.2, 5.5, 11, 15, 25, 21, 35, 24, 35, 25]),
    ai: 'all',
    note: 'No UL has been set.',
  },
  {
    id: 'molybdenum',
    name: 'Molybdenum',
    unit: 'mcg',
    group: 'Minerals',
    rda: byStage([2, 3, 17, 22, 34, 34, 43, 43, 45, 45]),
    ai: INFANT,
    ul: byStage([null, null, 300, 600, 1100, 1100, 1700, 1700, 2000, 2000]),
    ulScope: 'total',
  },
  {
    id: 'phosphorus',
    name: 'Phosphorus',
    unit: 'mg',
    group: 'Minerals',
    rda: byStage([100, 275, 460, 500, 1250, 1250, 1250, 1250, 700, 700]),
    ai: INFANT,
    ul: byStage([null, null, 3000, 3000, 4000, 4000, 4000, 4000, 4000, 4000]),
    ulScope: 'total',
  },

  { id: 'epa', name: 'EPA', unit: 'mg', group: 'Fats & lipids', note: 'No DRI exists for EPA or DHA.' },
  { id: 'dha', name: 'DHA', unit: 'mg', group: 'Fats & lipids', note: 'No DRI exists for EPA or DHA.' },
  {
    id: 'ala',
    name: 'ALA (plant omega-3)',
    unit: 'mg',
    group: 'Fats & lipids',
    rda: byStage([500, 500, 700, 900, 1200, 1000, 1600, 1100, 1600, 1100]),
    ai: 'all',
  },
  {
    id: 'la',
    name: 'Linoleic acid (omega-6)',
    unit: 'mg',
    group: 'Fats & lipids',
    rda: byStage([4400, 4600, 7000, 10000, 12000, 10000, 16000, 11000, 17000, 12000]),
    ai: 'all',
  },
  { id: 'phospholipids', name: 'Phospholipids', unit: 'mg', group: 'Fats & lipids' },

  {
    id: 'carnitine',
    name: 'Carnitine (L + acetyl)',
    unit: 'mg',
    group: 'Other',
    therapeutic: {
      minPerKg: 50,
      maxPerKg: 100,
      maxAbs: 3000,
      label: 'Therapeutic range',
      source: 'Supplement guide: 50–100 mg/kg/day (max 2–3 g)',
    },
    note: 'Not an essential nutrient for healthy children, so there is no RDA. Fishy body odour or loose stools mean the dose is more than the gut absorbs.',
  },
  {
    id: 'coq10',
    name: 'CoQ10 / ubiquinol',
    unit: 'mg',
    group: 'Other',
    therapeutic: {
      minPerKg: 10,
      maxPerKg: 20,
      maxAbs: 600,
      label: 'Therapeutic range',
      source: 'Dr. Boles protocol: 10 mg/kg per dose, twice daily',
    },
    note: 'No RDA. Some clinicians target a plasma level of ≥3–4 mg/L.',
  },
  { id: 'creatine', name: 'Creatine', unit: 'mg', group: 'Other' },
  { id: 'arginine', name: 'L-Arginine', unit: 'mg', group: 'Other' },
  { id: 'akg', name: 'Alpha-ketoglutarate', unit: 'mg', group: 'Other' },
  { id: 'lipoic', name: 'Alpha-lipoic acid', unit: 'mg', group: 'Other' },
  { id: 'inositol', name: 'Inositol', unit: 'mg', group: 'Other' },
  {
    id: 'pqq',
    name: 'PQQ',
    unit: 'mg',
    group: 'Other',
    therapeutic: { minPerKg: 0.2, maxPerKg: 0.3, label: 'Therapeutic range', source: 'Supplement guide: 0.2–0.3 mg/kg/day' },
  },
  {
    id: 'citicoline',
    name: 'CDP-choline (citicoline)',
    unit: 'mg',
    group: 'Other',
    note: 'No RDA or UL exists for citicoline. About 20% of it is choline, which counts toward the choline intake and upper limit above.',
  },
  {
    id: 'apigenin',
    name: 'Apigenin',
    unit: 'mg',
    group: 'Other',
    note: 'No RDA or UL exists for apigenin, and there is no established pediatric dose. Ask your clinician.',
  },
  { id: 'theanine', name: 'L-theanine', unit: 'mg', group: 'Other', note: 'No RDA or UL exists for L-theanine.' },
  {
    id: 'methylb12',
    name: 'Methyl-B12 (part of the B12 above)',
    unit: 'mcg',
    group: 'Other',
    note: 'The methylcobalamin part of total B12. Counted in the Methyl load card in Daily totals.',
  },
  {
    id: 'methylfolate',
    name: 'Methylfolate (part of the folate above)',
    unit: 'mcg',
    group: 'Other',
    note: 'The methylfolate (5-MTHF) part of total folate. Counted in the Methyl load card in Daily totals.',
  },
  { id: 'butyrate', name: 'Butyrate', unit: 'mg', group: 'Other' },
  { id: 'glycine', name: 'Glycine', unit: 'mg', group: 'Other' },
];

export const NUTRIENT_BY_ID: Record<string, NutrientDef> = Object.fromEntries(NUTRIENTS.map((n) => [n.id, n]));

export type Sex = 'male' | 'female';

export function ageInYears(birthDate: string | undefined, today = new Date()): number | null {
  if (!birthDate) return null;
  const b = new Date(birthDate + 'T00:00:00');
  return (today.getTime() - b.getTime()) / (365.25 * 24 * 3600 * 1000);
}

/** DRI life stage. Without a birth date we assume 4–8 years; without sex we use male values (higher for most nutrients). */
export function lifeStageFor(birthDate: string | undefined, sex?: Sex, today = new Date()): LifeStage {
  const y = ageInYears(birthDate, today);
  const f = sex === 'female';
  if (y === null) return '4-8';
  if (y < 0.5) return '0-6m';
  if (y < 1) return '7-12m';
  if (y < 4) return '1-3';
  if (y < 9) return '4-8';
  if (y < 14) return f ? 'F9-13' : 'M9-13';
  if (y < 19) return f ? 'F14-18' : 'M14-18';
  return f ? 'F19+' : 'M19+';
}

/** @deprecated use lifeStageFor */
export const ageGroupFor = (birthDate?: string, today = new Date()) => lifeStageFor(birthDate, undefined, today);

export const STAGE_LABEL: Record<LifeStage, string> = {
  '0-6m': '0–6 months',
  '7-12m': '7–12 months',
  '1-3': '1–3 years',
  '4-8': '4–8 years',
  'M9-13': 'boys 9–13',
  'F9-13': 'girls 9–13',
  'M14-18': 'boys 14–18',
  'F14-18': 'girls 14–18',
  'M19+': 'men 19+',
  'F19+': 'women 19+',
};

export interface Reference {
  rda?: number;
  isAI: boolean;
  ul?: number;
  ulScope?: UlScope;
  therapeutic?: { min: number; max: number; label: string; source: string };
  basis?: string;
}

/** Reference values for one nutrient for this child (life stage + weight). */
export function referenceFor(n: NutrientDef, stage: LifeStage, weightKg?: number): Reference {
  let rda = n.rda?.[stage];
  let basis: string | undefined;
  const perKg = n.perKg?.[stage];
  if (perKg && weightKg) {
    rda = perKg * weightKg;
    basis = `${perKg} g/kg × ${weightKg.toFixed(1)} kg`;
  }
  const isAI = n.ai === 'all' || (Array.isArray(n.ai) && n.ai.includes(stage));
  let therapeutic: Reference['therapeutic'];
  if (n.therapeutic && weightKg) {
    const t = n.therapeutic;
    const cap = (x: number) => (t.maxAbs ? Math.min(x, t.maxAbs) : x);
    therapeutic = { min: cap(t.minPerKg * weightKg), max: cap(t.maxPerKg * weightKg), label: t.label, source: t.source };
  }
  return { rda, isAI, ul: n.ul?.[stage], ulScope: n.ulScope, therapeutic, basis };
}
