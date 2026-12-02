import { PLAY } from '../edition';
import { LifeStage, NUTRIENTS, NUTRIENT_BY_ID, referenceFor } from '../data/nutrients';
import { Ingredient, NutrientMap, RecipeItem } from '../types';

export function totalsFor(items: RecipeItem[], ingredients: Record<string, Ingredient>): NutrientMap {
  return breakdown(
    items.map((i) => ({ ...i, source: '' })),
    ingredients,
  ).total;
}

export function addMaps(...maps: NutrientMap[]): NutrientMap {
  const out: Record<string, number> = {};
  for (const m of maps) for (const [k, v] of Object.entries(m)) out[k] = (out[k] ?? 0) + (v ?? 0);
  return out;
}

export interface Contribution {
  name: string;
  source: string;
  amount: number;
  supplement: boolean;
}

export interface Breakdown {
  total: NutrientMap;
  /** supplement-sourced part only (for ULs that cover supplements only) */
  supplemental: NutrientMap;
  /** per nutrient: who contributed how much, largest first */
  contributions: Record<string, Contribution[]>;
}

/** Total nutrients from ingredient amounts, keeping track of where each amount came from. */
export function breakdown(items: (RecipeItem & { source: string })[], ingredients: Record<string, Ingredient>): Breakdown {
  const total: Record<string, number> = {};
  const supplemental: Record<string, number> = {};
  const contributions: Record<string, Contribution[]> = {};
  for (const it of items) {
    const ing = ingredients[it.ingredientId];
    if (!ing) continue;
    const supp = ing.kind === 'supplement';
    for (const [k, v] of Object.entries(ing.perUnit)) {
      const amt = (v ?? 0) * it.amount;
      if (!amt) continue;
      total[k] = (total[k] ?? 0) + amt;
      if (supp) supplemental[k] = (supplemental[k] ?? 0) + amt;
      (contributions[k] ??= []).push({ name: ing.name, source: it.source, amount: amt, supplement: supp });
    }
  }
  for (const k of Object.keys(contributions)) contributions[k].sort((a, b) => b.amount - a.amount);
  return { total, supplemental, contributions };
}

export type Level = 'none' | 'low' | 'partial' | 'met' | 'high' | 'aboveUL' | 'info' | 'belowTarget' | 'inTarget' | 'aboveTarget';

export interface NutrientRow {
  id: string;
  name: string;
  unit: string;
  group: string;
  amount: number;
  rda?: number;
  isAI: boolean;
  rdaBasis?: string;
  pctRda?: number;
  /** amount above the RDA/AI (0 if below) */
  overRda: number;
  ul?: number;
  /** the part of intake the UL is compared against, when the UL applies */
  ulCompared?: number;
  ulApplied: boolean;
  overUl: number;
  pctUl?: number;
  therapeutic?: { min: number; max: number; label: string; source: string };
  level: Level;
  note?: string;
}

export interface RowOptions {
  includeEmpty?: boolean;
  weightKg?: number;
  /** supplement-sourced amounts, for supplement-only ULs */
  supplemental?: NutrientMap;
}

export function nutrientRows(totals: NutrientMap, stage: LifeStage, opts: RowOptions | boolean = {}): NutrientRow[] {
  const o: RowOptions = typeof opts === 'boolean' ? { includeEmpty: opts } : opts;
  const supp = o.supplemental ?? totals;
  return NUTRIENTS.map((n): NutrientRow => {
    const amount = totals[n.id] ?? 0;
    const ref = referenceFor(n, stage, o.weightKg);
    const pctRda = ref.rda ? (amount / ref.rda) * 100 : undefined;
    let ulCompared: number | undefined;
    if (ref.ul !== undefined && ref.ulScope !== 'folicAcid') {
      ulCompared = ref.ulScope === 'supplemental' || ref.ulScope === 'preformed' ? (supp[n.id] ?? 0) : amount;
    }
    const ulApplied = ulCompared !== undefined;
    const overUl = ulApplied && ref.ul !== undefined ? Math.max(0, ulCompared! - ref.ul) : 0;
    let level: Level = 'none';
    if (amount > 0) {
      if (overUl > 0) level = 'aboveUL';
      else if (ref.therapeutic && !PLAY)
        level = amount < ref.therapeutic.min ? 'belowTarget' : amount > ref.therapeutic.max ? 'aboveTarget' : 'inTarget';
      else if (pctRda === undefined) level = 'info';
      else if (pctRda < 50) level = 'low';
      else if (pctRda < 100) level = 'partial';
      else if (pctRda <= 200) level = 'met';
      else level = 'high';
    }
    return {
      id: n.id,
      name: n.name,
      unit: n.unit,
      group: n.group,
      amount,
      rda: ref.rda,
      isAI: ref.isAI,
      rdaBasis: ref.basis,
      pctRda,
      overRda: ref.rda ? Math.max(0, amount - ref.rda) : 0,
      ul: ref.ul,
      ulCompared,
      ulApplied,
      overUl,
      pctUl: ulApplied && ref.ul ? (ulCompared! / ref.ul) * 100 : undefined,
      therapeutic: PLAY ? undefined : ref.therapeutic,
      level,
      note: n.note,
    };
  }).filter((r) => o.includeEmpty || r.amount > 0 || r.rda !== undefined);
}

export function fmtNum(v: number): string {
  if (v === 0) return '0';
  if (v >= 100) return Math.round(v).toLocaleString();
  if (v >= 10) return v.toFixed(1).replace(/\.0$/, '');
  return v.toFixed(2).replace(/\.?0+$/, '');
}

export function fmtAmount(v: number, unitId?: string): string {
  const unit = unitId ? (NUTRIENT_BY_ID[unitId]?.unit ?? '') : '';
  return unit ? `${fmtNum(v)} ${unit}` : fmtNum(v);
}

/** "2.4× the RDA" / "85% of the RDA" */
export function multipleLabel(pct: number | undefined, isAI: boolean): string {
  if (pct === undefined) return '';
  const ref = isAI ? 'AI' : 'RDA';
  return pct >= 150 ? `${(pct / 100).toFixed(pct >= 1000 ? 0 : 1)}× the ${ref}` : `${Math.round(pct)}% of the ${ref}`;
}
