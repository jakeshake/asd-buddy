// Folinic acid (leucovorin) dose calculator.
// Liquid is 400 mcg (0.4 mg) per drop. The daily dose is weight (kg) × mg/kg, split morning/evening
// (folinic acid has a ~6 hour half-life). Doses are rounded to whole drops.

export const MG_PER_KG_OPTIONS = [0.5, 1.0, 2.0] as const;
export const DEFAULT_MCG_PER_DROP = 400;
/** Starter titration with the over-the-counter liquid: drops per day on days 1–4, then hold. */
export const STARTER_DROPS = [1, 2, 3, 5] as const;

export interface FolinicDose {
  mgDay: number;
  dropsDay: number;
  am: number;
  pm: number;
  /** actual mg/day after rounding to whole drops */
  actualMgDay: number;
  /** above the usual 50–100 mg/day ceiling quoted for divided dosing */
  highDose: boolean;
}

export function folinicDose(weightKg: number, mgPerKg: number, mcgPerDrop = DEFAULT_MCG_PER_DROP): FolinicDose {
  const mgDay = Math.max(0, weightKg) * mgPerKg;
  const perDropMg = mcgPerDrop / 1000;
  const dropsDay = Math.max(0, Math.round(mgDay / perDropMg));
  const am = Math.ceil(dropsDay / 2);
  const pm = dropsDay - am;
  return { mgDay, dropsDay, am, pm, actualMgDay: dropsDay * perDropMg, highDose: mgDay > 50 };
}

/** Starter-week drops for a 1-based day (day 5 onward holds at the last step). */
export const starterDrops = (day: number): number => STARTER_DROPS[Math.min(Math.max(day, 1), STARTER_DROPS.length) - 1];
