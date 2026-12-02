import { ISODate, RegimenItem, Supplement, TitrationWeek } from '../types';
import { daysBetween } from './dates';

export interface RegimenToday {
  item: RegimenItem;
  supplement: Supplement;
  week: number; // 1-based, 0 = not started
  step: TitrationWeek | null;
  atTarget: boolean;
  am: string | null;
  pm: string | null;
  total: string | null;
}

export const lbToKg = (lb: number) => lb * 0.45359237;

export function regimenToday(item: RegimenItem, supplement: Supplement, today: ISODate, weightLb?: number): RegimenToday {
  const days = daysBetween(item.startDate, today);
  const week = days < 0 ? 0 : Math.floor(days / 7) + 1;
  const steps = supplement.titration;
  const step = week === 0 || !steps.length ? null : steps[Math.min(week, steps.length) - 1];
  const atTarget = !!steps.length && week >= steps.length;
  let total = step?.total ?? null;
  if (step?.mgPerKgPerDay && weightLb) {
    const mg = step.mgPerKgPerDay * lbToKg(weightLb);
    total = `${step.mgPerKgPerDay} mg/kg/day ≈ ${mg.toFixed(1)} mg/day`;
  }
  if (item.doseOverride) {
    return { item, supplement, week, step, atTarget, am: item.doseOverride, pm: null, total: null };
  }
  return { item, supplement, week, step, atTarget, am: step?.am ?? null, pm: step?.pm ?? null, total };
}

export function weightRange(s: Supplement, weightLb?: number): string | null {
  if (!s.weightRule || !weightLb) return null;
  const kg = lbToKg(weightLb);
  const lo = s.weightRule.minMgPerKg * kg;
  const hi = s.weightRule.maxMgPerKg * kg;
  const f = (x: number) => (x >= 100 ? Math.round(x).toLocaleString() : x.toFixed(1));
  const range = lo === hi ? `${f(lo)} mg` : `${f(lo)}–${f(hi)} mg`;
  return `${range}${s.weightRule.label ? ` (${s.weightRule.label})` : ''} at ${weightLb} lb`;
}

/** Clark's rule: child dose = child weight (lb) ÷ 150 lb × adult dose. Weight above 150 lb counts as adult. */
export const clarkFraction = (weightLb: number) => Math.min(weightLb, 150) / 150;

/** A child's daily amount by Clark's rule, in mg and in capsules (nearest quarter). */
export function dailyAmount(s: Supplement, weightLb?: number): { mg: number; fraction: number; units: number | null; unitLabel: string } | null {
  if (!s.clarkAdultMg || !weightLb) return null;
  const fraction = clarkFraction(weightLb);
  const mg = s.clarkAdultMg * fraction;
  if (!s.unitMg) return { mg, fraction, units: null, unitLabel: '' };
  const units = Math.round((mg / s.unitMg.mg) * 4) / 4;
  return { mg, fraction, units, unitLabel: units === 1 ? s.unitMg.one : s.unitMg.many };
}
