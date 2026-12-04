import { BowelEntry, ChildProfile, Ingredient, IntakeEntry, ISODate, FluidEntry, VitalsEntry } from '../types';
import { lifeStageFor, LifeStage } from '../data/nutrients';
import { addDays, toISODate } from './dates';
import { isStool, portionOf } from './gi';

// Hydration and constipation factors.
// Drink goals are the U.S. Adequate Intakes for beverages including water (National Academies, 2004).
// Fibre uses the "age + 5 g" rule of thumb as a floor. Everything here depends on what was logged,
// so a day only counts toward fluids when drinks were actually being tracked that day.

const DRINK_GOAL_OZ: Record<LifeStage, number | null> = {
  '0-6m': null,
  '7-12m': null,
  '1-3': 30,
  '4-8': 40,
  'M9-13': 61,
  'F9-13': 54,
  'M14-18': 88,
  'F14-18': 61,
  'M19+': 101,
  'F19+': 74,
};

/** below this share of the goal, fluids are flagged as a possible contributor */
export const LOW_FLUID = 0.75;
const LOW_FIBER = 0.7;
/** binding servings per day at which they are worth mentioning */
const MANY_BINDING = 3;
/** a day needs this many foods with fibre data before its fibre total means anything */
const MIN_FIBER_ITEMS = 3;

export interface HydrationData {
  profile: ChildProfile;
  fluids: FluidEntry[];
  vitals: VitalsEntry[];
  intake: IntakeEntry[];
  ingredients: Ingredient[];
}

export function fluidGoal(profile: ChildProfile): number | null {
  if (profile.fluidGoalOz) return profile.fluidGoalOz;
  return DRINK_GOAL_OZ[lifeStageFor(profile.birthDate, profile.sex)];
}

export function fiberGoal(profile: ChildProfile, today = new Date()): number | null {
  if (!profile.birthDate) return 10;
  const years = Math.floor((today.getTime() - new Date(profile.birthDate + 'T12:00:00').getTime()) / (365.25 * 86400000));
  return years < 1 ? null : Math.min(years + 5, 25);
}

export interface DayIntake {
  date: ISODate;
  waterOz: number;
  /** fluid from drinks logged as food or in smoothies */
  otherOz: number;
  totalOz: number;
  /** drinks were being logged this day */
  tracked: boolean;
  fiberG: number;
  fiberItems: number;
  binding: number;
  bindingNames: string[];
}

export function dayIntake(d: HydrationData, date: ISODate, byId = indexOf(d.ingredients)): DayIntake {
  const on = (ts: string) => toISODate(new Date(ts)) === date;
  const water = d.fluids.filter((f) => on(f.ts));
  // the old single "water today" box under Vitals still counts for days without water entries
  const legacy = water.length ? 0 : Math.max(0, ...d.vitals.filter((v) => on(v.ts)).map((v) => v.waterOz ?? 0));
  const waterOz = water.reduce((a, f) => a + f.oz, 0) + legacy;
  let otherOz = 0;
  let fiberG = 0;
  let fiberItems = 0;
  let binding = 0;
  let drinkEntry = false;
  const bindingNames: string[] = [];
  for (const e of d.intake.filter((x) => on(x.ts))) {
    const measured = e.nutrients.fiber; // smoothies carry their own nutrient totals
    if (measured !== undefined) {
      fiberG += measured;
      fiberItems += e.items.length;
    }
    for (const it of e.items) {
      const ing = it.ingredientId ? byId[it.ingredientId] : undefined;
      if (!ing) continue;
      const portion = it.portion ?? portionOf(ing, it.amount);
      if (ing.fluidOz) {
        otherOz += ing.fluidOz * portion;
        if (e.label === 'Drink') drinkEntry = true;
      }
      if (measured === undefined && ing.fiberG !== undefined) {
        fiberG += ing.fiberG * portion;
        fiberItems += 1;
      }
      if (ing.binding) {
        binding += portion;
        bindingNames.push(ing.name);
      }
    }
  }
  return {
    date,
    waterOz: round1(waterOz),
    otherOz: round1(otherOz),
    totalOz: round1(waterOz + otherOz),
    tracked: water.length > 0 || legacy > 0 || drinkEntry,
    fiberG: round1(fiberG),
    fiberItems,
    binding: round1(binding),
    bindingNames,
  };
}

export type Level = 'flag' | 'ok' | 'unknown';
export interface Factor {
  id: 'fluid' | 'fiber' | 'binding';
  level: Level;
  text: string;
}

/** What the logs say about the usual diet-related suspects in the 3 days before `date`. */
export function constipationFactors(d: HydrationData, date: ISODate = toISODate()): Factor[] {
  const byId = indexOf(d.ingredients);
  const days = [1, 2, 3].map((n) => dayIntake(d, addDays(date, -n), byId));
  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const out: Factor[] = [];

  const goal = fluidGoal(d.profile);
  if (goal) {
    const tracked = days.filter((x) => x.tracked);
    if (!tracked.length) {
      out.push({ id: 'fluid', level: 'unknown', text: 'Fluids: no drinks tracked in the 3 days before, so dehydration can’t be judged.' });
    } else {
      const oz = avg(tracked.map((x) => x.totalOz));
      const low = oz < goal * LOW_FLUID;
      out.push({
        id: 'fluid',
        level: low ? 'flag' : 'ok',
        text: `${low ? 'Low fluids may be contributing' : 'Fluids look reasonable'}: about ${Math.round(oz)} oz a day logged (goal ${goal} oz, ${tracked.length} day${tracked.length > 1 ? 's' : ''}).`,
      });
    }
  }

  const fGoal = fiberGoal(d.profile);
  const fed = days.filter((x) => x.fiberItems >= MIN_FIBER_ITEMS);
  if (fGoal) {
    if (!fed.length) out.push({ id: 'fiber', level: 'unknown', text: 'Fiber: not enough food logged to estimate.' });
    else {
      const g = avg(fed.map((x) => x.fiberG));
      const low = g < fGoal * LOW_FIBER;
      out.push({
        id: 'fiber',
        level: low ? 'flag' : 'ok',
        text: `${low ? 'Fiber looks low' : 'Fiber looks reasonable'}: roughly ${Math.round(g)} g a day from logged foods (aim at least ${fGoal} g).`,
      });
    }
  }

  const eaten = days.filter((x) => x.fiberItems > 0 || x.binding > 0);
  if (eaten.length && avg(eaten.map((x) => x.binding)) >= MANY_BINDING) {
    const counts = new Map<string, number>();
    for (const n of eaten.flatMap((x) => x.bindingNames)) counts.set(n, (counts.get(n) ?? 0) + 1);
    const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n]) => n.toLowerCase());
    out.push({ id: 'binding', level: 'flag', text: `Lots of low-fiber or binding foods lately, mostly ${top.join(', ')}.` });
  }
  return out;
}

/** The day to look back from: the day of the last stool if it was hard, otherwise today. */
export function factorDate(bowel: BowelEntry[], now = new Date()): ISODate {
  const last = bowel.filter(isStool).sort((a, b) => b.ts.localeCompare(a.ts))[0];
  const recent = last && last.bristol <= 2 && now.getTime() - new Date(last.ts).getTime() < 48 * 3600000;
  return toISODate(recent ? new Date(last.ts) : now);
}

export interface HydrationSplit {
  low: { stools: number; hard: number };
  ok: { stools: number; hard: number };
}

/** Compare stools that followed two low-fluid days with stools that followed better-hydrated days. */
export function hydrationVsStools(d: HydrationData, stools: BowelEntry[]): HydrationSplit | null {
  const goal = fluidGoal(d.profile);
  if (!goal) return null;
  const byId = indexOf(d.ingredients);
  const out: HydrationSplit = { low: { stools: 0, hard: 0 }, ok: { stools: 0, hard: 0 } };
  for (const s of stools.filter(isStool)) {
    const date = toISODate(new Date(s.ts));
    const days = [1, 2].map((n) => dayIntake(d, addDays(date, -n), byId)).filter((x) => x.tracked);
    if (!days.length) continue;
    const oz = days.reduce((a, x) => a + x.totalOz, 0) / days.length;
    const group = oz < goal * LOW_FLUID ? out.low : out.ok;
    group.stools += 1;
    if (s.bristol <= 2) group.hard += 1;
  }
  return out;
}

export const DEHYDRATION_SIGNS =
  'Call your child’s doctor promptly for signs of dehydration: much less pee or far fewer wet diapers than usual, dry mouth, no tears when crying, or unusual sleepiness.';

const indexOf = (list: Ingredient[]) => Object.fromEntries(list.map((i) => [i.id, i]));
const round1 = (x: number) => Math.round(x * 10) / 10;
