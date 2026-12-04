import { Ingredient } from '../types';

const ORDER = ['Breakfast', 'Kid meals', 'Protein', 'Grains', 'Fruit', 'Vegetables', 'Dairy', 'Snacks', 'Sweets', 'Drinks', 'Spreads', 'Added by you', 'Smoothie ingredients', 'Supplements'];

export const foodCategory = (f: Ingredient) => {
  const c = f.category ?? (f.kind === 'supplement' ? 'Supplements' : 'Smoothie ingredients');
  return c === 'My foods' ? 'Added by you' : c;
};

const rank = (c: string) => (ORDER.indexOf(c) < 0 ? ORDER.length : ORDER.indexOf(c));

export const loggable = (all: Ingredient[]) => all.filter((i) => i.gi || i.kind === 'food');

/** Foods grouped by category, in menu order, alphabetical inside each. */
export function groupFoods(foods: Ingredient[]): { category: string; foods: Ingredient[] }[] {
  const m = new Map<string, Ingredient[]>();
  for (const f of foods) m.set(foodCategory(f), [...(m.get(foodCategory(f)) ?? []), f]);
  return [...m]
    .sort((a, b) => rank(a[0]) - rank(b[0]))
    .map(([category, list]) => ({ category, foods: list.sort((a, b) => a.name.localeCompare(b.name)) }));
}

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Name search; foods on the child's menu come first. */
export function searchFoods(foods: Ingredient[], query: string, menu: string[] = []): Ingredient[] {
  const q = squash(query);
  if (!q) return [];
  const score = (f: Ingredient) => (menu.includes(f.id) ? 0 : 2) + (squash(f.name).startsWith(q) ? 0 : 1);
  return foods.filter((f) => squash(f.name).includes(q)).sort((a, b) => score(a) - score(b) || a.name.localeCompare(b.name));
}
