import { GiProfile, Ingredient } from '../types';

// Everyday foods for the food log, each with a starting gut-load estimate.
// Scores follow FODMAP content (excess fructose, sorbitol/polyols, lactose, GOS/fructans):
//   0 = gentle, 2–3 = low, 4–6 = moderate, 7+ = high for a sensitive gut.
// Windows: sugars and polyols act within hours (osmotic); fibres and oligosaccharides ferment later.
// These are starting points — parents should adjust scores to what they see in their own child.

const OSMOTIC = { onsetH: 2, endH: 10 };
const FERMENT = { onsetH: 6, endH: 24 };
const QUICK = { onsetH: 1, endH: 8 };

const g = (points: number, w: { onsetH: number; endH: number }): GiProfile => ({ points, ...w, estimate: true });

const item = (id: string, name: string, category: string, gi: GiProfile, portion = '1 serving'): Ingredient => ({
  id: `gi-${id}`,
  name,
  kind: 'food',
  unit: 'serving',
  perUnit: {},
  portions: [{ label: portion, amount: 1 }],
  gi,
  category,
});

export const GI_FOODS: Ingredient[] = [
  // Fruit
  item('apple', 'Apple', 'Fruit', g(8, OSMOTIC), '1 small apple'),
  item('pear', 'Pear', 'Fruit', g(8, OSMOTIC), '½ pear'),
  item('cherries', 'Cherries', 'Fruit', g(6, OSMOTIC), '½ cup'),
  item('watermelon', 'Watermelon', 'Fruit', g(7, OSMOTIC), '½ cup'),
  item('peach', 'Peach / nectarine', 'Fruit', g(5, OSMOTIC), '½ fruit'),
  item('banana-ripe', 'Banana (ripe)', 'Fruit', g(4, FERMENT), '½ banana'),
  item('kiwi', 'Kiwi', 'Fruit', g(2, OSMOTIC), '1 kiwi'),
  item('orange', 'Orange / grapes', 'Fruit', g(2, OSMOTIC), '½ cup'),
  item('berries', 'Berry mix (black/raspberry)', 'Fruit', g(3, FERMENT), '½ cup'),
  item('blueberries', 'Blueberries / strawberries', 'Fruit', g(2, OSMOTIC), '½ cup'),
  item('mango', 'Mango', 'Fruit', g(6, OSMOTIC), '½ cup'),
  item('avocado-half', 'Avocado', 'Fruit', g(4, FERMENT), '½ avocado'),
  item('fruit-pouch', 'Fruit & oat pouch', 'Fruit', g(4, OSMOTIC), '1 pouch'),
  // Grains & starches
  item('rice', 'White rice', 'Grains', g(0, FERMENT), '½ cup'),
  item('potato', 'Potato', 'Grains', g(1, FERMENT), '½ potato'),
  item('gf-bread', 'Gluten-free bread', 'Grains', g(2, FERMENT), '1 slice'),
  item('gf-pasta', 'Gluten-free pasta / gnocchi', 'Grains', g(1, FERMENT), '½ cup'),
  item('oat-cereal', 'Oat cereal', 'Grains', g(3, FERMENT), '½ cup'),
  // Snacks
  item('snack-bar', 'Snack bar (oat / nut)', 'Snacks', g(4, FERMENT), '1 bar'),
  item('cashews', 'Cashews', 'Snacks', g(6, FERMENT), 'small handful'),
  item('almond-crackers', 'Almond-flour crackers', 'Snacks', g(3, FERMENT), '10 crackers'),
  // Dairy
  item('yogurt', 'Yogurt (cow)', 'Dairy', g(4, QUICK), '½ cup'),
  item('goat-milk', 'Goat milk', 'Dairy', g(3, QUICK), '½ cup'),
  item('goat-cheese', 'Goat cheese', 'Dairy', g(1, QUICK), '1 oz'),
  item('homemade-yogurt', 'Homemade probiotic yogurt', 'Dairy', g(1, QUICK), '2 tbsp'),
  // Protein
  item('chicken', 'Chicken', 'Protein', g(0, FERMENT), '1 serving'),
  item('beef', 'Beef / meatballs', 'Protein', g(0, FERMENT), '1 serving'),
  item('pork', 'Pork', 'Protein', g(0, FERMENT), '1 serving'),
  item('fish', 'Fish / salmon', 'Protein', g(0, FERMENT), '1 serving'),
  item('eggs', 'Eggs', 'Protein', g(0, FERMENT), '1 egg'),
  item('hot-dog', 'Hot dog / meat stick', 'Protein', g(1, FERMENT), '1'),
  item('bacon', 'Bacon', 'Protein', g(1, FERMENT), '2 slices'),
  // Vegetables
  item('broccoli', 'Broccoli', 'Vegetables', g(4, FERMENT), '½ cup'),
  item('carrot', 'Carrot', 'Vegetables', g(1, FERMENT), '½ cup'),
  item('corn', 'Corn', 'Vegetables', g(4, FERMENT), '½ cup'),
  item('spinach-cooked', 'Spinach (cooked / frozen)', 'Vegetables', g(1, FERMENT), '¼ cup'),
  // Spreads & sauces
  item('ketchup', 'Ketchup', 'Spreads', g(2, OSMOTIC), '1 tbsp'),
  item('peanut-butter', 'Peanut butter', 'Spreads', g(2, FERMENT), '1 tbsp'),
  item('seed-butter', 'Sunflower seed butter', 'Spreads', g(2, FERMENT), '1 tbsp'),
  item('fruit-spread', 'Fruit spread / jam', 'Spreads', g(3, OSMOTIC), '1 tbsp'),
];

/** Starting gut-load estimates for smoothie ingredients and supplements (by ingredient id). */
export const GI_DEFAULTS: Record<string, GiProfile> = {
  banana: g(4, FERMENT),
  strawberries: g(2, OSMOTIC),
  blueberries: g(2, OSMOTIC),
  raspberries: g(3, FERMENT),
  mango: g(6, OSMOTIC),
  pineapple: g(2, OSMOTIC),
  avocado: g(4, FERMENT),
  spinach: g(1, FERMENT),
  kale: g(1, FERMENT),
  dates: g(6, OSMOTIC),
  'oat-milk': g(2, FERMENT),
  'coconut-water': g(3, OSMOTIC),
  chia: g(3, FERMENT),
  flax: g(4, FERMENT),
  hemp: g(1, FERMENT),
  sunbutter: g(2, FERMENT),
  'almond-butter': g(3, FERMENT),
  'goat-milk': g(3, QUICK),
  'cow-yogurt': g(4, QUICK),
  'coconut-yogurt': g(2, FERMENT),
  alcar: g(2, QUICK),
  'bodybio-pc': g(2, FERMENT),
  'balance-oil': g(2, FERMENT),
  barleans: g(1, FERMENT),
  sunbutyrate: g(1, FERMENT),
  'magnesium-threonate': g(3, OSMOTIC),
  'magnesium-glycinate': g(3, OSMOTIC),
  'magnesium-citrate': g(6, OSMOTIC),
};
