import { AgeGroup, NUTRIENTS, NUTRIENT_BY_ID } from '../data/nutrients';
import { Ingredient, NutrientMap, RecipeItem } from '../types';

export function totalsFor(items: RecipeItem[], ingredients: Record<string, Ingredient>): NutrientMap {
  const out: Record<string, number> = {};
  for (const it of items) {
    const ing = ingredients[it.ingredientId];
    if (!ing) continue;
    for (const [k, v] of Object.entries(ing.perUnit)) {
      out[k] = (out[k] ?? 0) + (v ?? 0) * it.amount;
    }
  }
  return out;
}

export function addMaps(...maps: NutrientMap[]): NutrientMap {
  const out: Record<string, number> = {};
  for (const m of maps) for (const [k, v] of Object.entries(m)) out[k] = (out[k] ?? 0) + (v ?? 0);
  return out;
}

export type Level = 'none' | 'low' | 'ok' | 'high' | 'aboveUL';

export interface NutrientRow {
  id: string;
  name: string;
  unit: string;
  group: string;
  amount: number;
  rda?: number;
  ul?: number;
  pctRda?: number;
  level: Level;
  ulNote?: string;
}

export function nutrientRows(totals: NutrientMap, age: AgeGroup, includeEmpty = false): NutrientRow[] {
  return NUTRIENTS.map((n) => {
    const amount = totals[n.id] ?? 0;
    const rda = n.rda?.[age];
    const ul = n.ul?.[age];
    const pctRda = rda ? (amount / rda) * 100 : undefined;
    let level: Level = 'none';
    if (amount > 0) {
      if (ul && amount > ul) level = 'aboveUL';
      else if (pctRda === undefined) level = 'ok';
      else if (pctRda < 50) level = 'low';
      else if (pctRda <= 300) level = 'ok';
      else level = 'high';
    }
    return { id: n.id, name: n.name, unit: n.unit, group: n.group, amount, rda, ul, pctRda, level, ulNote: n.ulNote };
  }).filter((r) => includeEmpty || r.amount > 0 || r.rda !== undefined);
}

export function fmtAmount(v: number, unitId?: string): string {
  const unit = unitId ? (NUTRIENT_BY_ID[unitId]?.unit ?? '') : '';
  const n = v >= 100 ? Math.round(v).toLocaleString() : v >= 10 ? v.toFixed(1) : v.toFixed(2).replace(/\.?0+$/, '');
  return unit ? `${n} ${unit}` : n;
}
