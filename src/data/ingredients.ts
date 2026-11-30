import { Ingredient, NutrientMap } from '../types';

// Food values are approximate per-100 g figures from USDA FoodData Central (raw/plain forms).
// Brands vary (especially plant milks) — users can edit or add their own ingredients.
const per100 = (m: NutrientMap): NutrientMap =>
  Object.fromEntries(Object.entries(m).map(([k, v]) => [k, (v ?? 0) / 100]));

const food = (
  id: string,
  name: string,
  n: NutrientMap,
  portions: { label: string; amount: number }[],
): Ingredient => ({
  id,
  name,
  kind: 'food',
  unit: 'g',
  perUnit: per100(n),
  portions,
  source: 'USDA FoodData Central (approx.)',
});

export const FOODS: Ingredient[] = [
  food('banana', 'Banana', { kcal: 89, protein: 1.1, fat: 0.3, carbs: 22.8, fiber: 2.6, sugar: 12.2, vitC: 8.7, vitA: 3, vitK: 0.5, folate: 20, b6: 0.37, potassium: 358, magnesium: 27, iron: 0.26, calcium: 5, zinc: 0.15 }, [{ label: '1 medium', amount: 118 }, { label: '½ medium', amount: 59 }]),
  food('strawberries', 'Strawberries', { kcal: 32, protein: 0.7, fat: 0.3, carbs: 7.7, fiber: 2.0, sugar: 4.9, vitC: 58.8, vitA: 1, vitK: 2.2, folate: 24, potassium: 153, magnesium: 13, iron: 0.41, calcium: 16, zinc: 0.14 }, [{ label: '½ cup', amount: 76 }, { label: '1 cup', amount: 152 }]),
  food('blueberries', 'Blueberries', { kcal: 57, protein: 0.7, fat: 0.3, carbs: 14.5, fiber: 2.4, sugar: 10, vitC: 9.7, vitA: 3, vitK: 19.3, folate: 6, potassium: 77, magnesium: 6, iron: 0.28, calcium: 6, zinc: 0.16 }, [{ label: '½ cup', amount: 74 }, { label: '1 cup', amount: 148 }]),
  food('raspberries', 'Raspberries', { kcal: 52, protein: 1.2, fat: 0.7, carbs: 11.9, fiber: 6.5, sugar: 4.4, vitC: 26.2, vitA: 2, vitK: 7.8, folate: 21, potassium: 151, magnesium: 22, iron: 0.69, calcium: 25, zinc: 0.42 }, [{ label: '½ cup', amount: 62 }, { label: '1 cup', amount: 123 }]),
  food('mango', 'Mango', { kcal: 60, protein: 0.8, fat: 0.4, carbs: 15, fiber: 1.6, sugar: 13.7, vitC: 36.4, vitA: 54, vitK: 4.2, folate: 43, potassium: 168, magnesium: 10, iron: 0.16, calcium: 11, zinc: 0.09 }, [{ label: '½ cup', amount: 83 }, { label: '1 cup', amount: 165 }]),
  food('pineapple', 'Pineapple', { kcal: 50, protein: 0.5, fat: 0.1, carbs: 13.1, fiber: 1.4, sugar: 9.9, vitC: 47.8, vitA: 3, vitK: 0.7, folate: 18, potassium: 109, magnesium: 12, iron: 0.29, calcium: 13, zinc: 0.12 }, [{ label: '½ cup', amount: 83 }, { label: '1 cup', amount: 165 }]),
  food('avocado', 'Avocado', { kcal: 160, protein: 2, fat: 14.7, carbs: 8.5, fiber: 6.7, sugar: 0.7, vitC: 10, vitA: 7, vitK: 21, vitE: 2.07, folate: 81, b5: 1.39, b6: 0.26, potassium: 485, magnesium: 29, iron: 0.55, calcium: 12, zinc: 0.64 }, [{ label: '¼ fruit', amount: 50 }, { label: '½ fruit', amount: 100 }]),
  food('spinach', 'Spinach (raw)', { kcal: 23, protein: 2.9, fat: 0.4, carbs: 3.6, fiber: 2.2, sugar: 0.4, vitC: 28.1, vitA: 469, vitK: 483, vitE: 2.03, folate: 194, potassium: 558, magnesium: 79, iron: 2.71, calcium: 99, zinc: 0.53 }, [{ label: '½ cup', amount: 15 }, { label: '1 cup', amount: 30 }]),
  food('kale', 'Kale (raw)', { kcal: 35, protein: 2.9, fat: 1.5, carbs: 4.4, fiber: 4.1, sugar: 1, vitC: 93.4, vitA: 241, vitK: 390, folate: 62, potassium: 348, magnesium: 33, iron: 1.6, calcium: 254, zinc: 0.39 }, [{ label: '½ cup', amount: 11 }, { label: '1 cup', amount: 21 }]),
  food('dates', 'Medjool dates', { kcal: 277, protein: 1.8, fat: 0.2, carbs: 75, fiber: 6.7, sugar: 66, potassium: 696, magnesium: 54, iron: 0.9, calcium: 64, zinc: 0.44 }, [{ label: '1 date', amount: 24 }]),
  food('oat-milk', 'Oat milk (fortified, typical)', { kcal: 50, protein: 1.25, fat: 2.1, carbs: 6.7, fiber: 0.8, sugar: 2.9, calcium: 146, vitD: 60, potassium: 162 }, [{ label: '½ cup', amount: 120 }, { label: '1 cup', amount: 240 }]),
  food('coconut-water', 'Coconut water', { kcal: 19, protein: 0.7, fat: 0.2, carbs: 3.7, fiber: 1.1, sugar: 2.6, vitC: 2.4, potassium: 250, magnesium: 25, calcium: 24, sodium: 105 }, [{ label: '½ cup', amount: 120 }, { label: '1 cup', amount: 240 }]),
  food('chia', 'Chia seeds', { kcal: 486, protein: 16.5, fat: 30.7, carbs: 42.1, fiber: 34.4, folate: 49, potassium: 407, magnesium: 335, iron: 7.72, calcium: 631, zinc: 4.58, ala: 17830 }, [{ label: '1 tsp', amount: 4 }, { label: '1 tbsp', amount: 12 }]),
  food('flax', 'Ground flaxseed', { kcal: 534, protein: 18.3, fat: 42.2, carbs: 28.9, fiber: 27.3, sugar: 1.6, b1: 1.64, folate: 87, potassium: 813, magnesium: 392, iron: 5.73, calcium: 255, zinc: 4.34, ala: 22810 }, [{ label: '1 tsp', amount: 2.5 }, { label: '1 tbsp', amount: 7 }]),
  food('hemp', 'Hemp hearts', { kcal: 553, protein: 31.6, fat: 48.8, carbs: 8.7, fiber: 4, sugar: 1.5, folate: 110, potassium: 1200, magnesium: 700, iron: 7.95, calcium: 70, zinc: 9.9, ala: 8700, la: 27400 }, [{ label: '1 tsp', amount: 3.3 }, { label: '1 tbsp', amount: 10 }]),
  food('sunbutter', 'Sunflower seed butter', { kcal: 617, protein: 17.3, fat: 55.2, carbs: 23.3, fiber: 5.7, sugar: 10.4, vitE: 22.9, folate: 238, potassium: 576, magnesium: 311, iron: 4.1, calcium: 64, zinc: 5.3 }, [{ label: '1 tsp', amount: 5.3 }, { label: '1 tbsp', amount: 16 }]),
  food('almond-butter', 'Almond butter', { kcal: 614, protein: 21, fat: 55.5, carbs: 18.8, fiber: 10.3, sugar: 4.4, vitE: 24.2, folate: 53, potassium: 748, magnesium: 279, iron: 3.5, calcium: 347, zinc: 3.3 }, [{ label: '1 tsp', amount: 5.3 }, { label: '1 tbsp', amount: 16 }]),
];

// Supplement/powder values come from the parent's supplement guide (label figures).
const supp = (
  id: string,
  name: string,
  unit: string,
  perUnit: NutrientMap,
  portions: { label: string; amount: number }[],
  source: string,
): Ingredient => ({ id, name, kind: 'supplement', unit, perUnit, portions, source });

export const SUPPLEMENT_INGREDIENTS: Ingredient[] = [
  supp('spectrum-needs', 'SpectrumNeeds (NeuroNeeds)', 'scoop', {
    vitC: 150, vitD: 150, vitE: 12.5, b1: 6.27, b2: 6.27, b3: 6.27, b6: 5, folate: 832.5, b12: 125,
    biotin: 250, b5: 75, choline: 15, calcium: 15, iodine: 25, magnesium: 50, zinc: 3, selenium: 12.5,
    potassium: 12.5, carnitine: 125, coq10: 62.5, creatine: 312.5,
  }, [{ label: '½ scoop', amount: 0.5 }, { label: '1 scoop', amount: 1 }, { label: '1½ scoops', amount: 1.5 }], 'Label (per level scoop)'),
  supp('collagen', 'Collagen peptides (Vital Proteins)', 'tbsp', { kcal: 17.5, protein: 4.5, sodium: 27.5, glycine: 930 }, [{ label: '1 tbsp', amount: 1 }, { label: '2 tbsp', amount: 2 }], 'Label (2 tbsp = 10 g)'),
  supp('naked-seed', 'Seed protein (Naked Seed)', 'scoop', { kcal: 50, protein: 10, fat: 0.75, carbs: 2.5, fiber: 2.5, sodium: 85, iron: 3.84, potassium: 209, glycine: 473 }, [{ label: '1 scoop', amount: 1 }, { label: '1½ scoops', amount: 1.5 }], 'Label (2 scoops = 30 g)'),
  supp('d3k2-drops', 'Vitamin D3 + K2 drops (Seeking Health)', 'drop', { vitD: 500, vitK: 50 }, [{ label: '2 drops', amount: 2 }, { label: '4 drops', amount: 4 }], 'Label (per drop)'),
  supp('b12-drops', 'Methyl-B12 liquid (Pure Encapsulations)', 'drop', { b12: 250 }, [{ label: '1 drop', amount: 1 }, { label: '5 drops', amount: 5 }], 'Label (per drop)'),
  supp('barleans', "Fish oil (Barlean's Omega Swirl)", 'tsp', { epa: 303.5, dha: 196.5 }, [{ label: '1 tsp', amount: 1 }, { label: '2 tsp', amount: 2 }], 'Label (per tsp)'),
  supp('nordic-dha', 'Nordic Naturals DHA Xtra', 'softgel', { dha: 480, epa: 205 }, [{ label: '1 softgel', amount: 1 }], 'Label (per softgel)'),
  supp('bodybio-pc', 'BodyBio PC', 'softgel', { phospholipids: 650, choline: 50 }, [{ label: '1 softgel', amount: 1 }, { label: '2 softgels', amount: 2 }], 'Label (2 softgels = 1,300 mg)'),
  supp('balance-oil', 'BodyBio Balance Oil', 'softgel', { la: 700, ala: 175 }, [{ label: '1 softgel', amount: 1 }], 'Label (per softgel)'),
  supp('alcar', 'Acetyl-L-carnitine powder (NOW)', '⅛ tsp', { carnitine: 310 }, [{ label: '⅛ tsp', amount: 1 }, { label: '¼ tsp', amount: 2 }], 'Label (½ tsp = 1,240 mg)'),
  supp('qneeds', 'Ubiquinol CoQ10 (QNeeds)', 'softgel', { coq10: 100 }, [{ label: '1 softgel', amount: 1 }, { label: '2 softgels', amount: 2 }], 'Label (per softgel)'),
  supp('sunbutyrate', 'Butyrate (SunButyrate-TG)', '¼ tsp', { butyrate: 220 }, [{ label: '⅛ tsp', amount: 0.5 }, { label: '¼ tsp', amount: 1 }], 'Label (¼ tsp ≈ 220 mg)'),
  supp('calcium-citrate', 'Calcium citrate powder (NOW)', 'serving', { calcium: 600 }, [{ label: '1 serving', amount: 1 }], 'Label (per serving)'),
];

export const DEFAULT_INGREDIENTS: Ingredient[] = [...FOODS, ...SUPPLEMENT_INGREDIENTS];
