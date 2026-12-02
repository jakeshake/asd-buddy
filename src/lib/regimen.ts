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

/** A child's daily amount from the parent's own mg/kg/day rate, in mg and in capsules. */
export function dailyAmount(s: Supplement, weightLb?: number): { mg: number; units: number | null; unitLabel: string } | null {
  if (!s.weightRule || !weightLb) return null;
  const mg = s.weightRule.minMgPerKg * lbToKg(weightLb);
  if (!s.unitMg) return { mg, units: null, unitLabel: '' };
  const units = Math.round((mg / s.unitMg.mg) * 4) / 4; // nearest quarter capsule
  return { mg, units, unitLabel: units === 1 ? s.unitMg.one : s.unitMg.many };
}
