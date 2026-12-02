import { ChildProfile, DoseScale } from '../types';
import { ageInYears } from '../data/nutrients';

/** The protocol's doses were written for a child of about this weight. */
export const REFERENCE_WEIGHT_LB = 40;
/** Doses stop scaling up above an adult weight. */
export const ADULT_WEIGHT_LB = 150;

/** Approximate 50th-percentile weight by age (CDC growth charts), used only when no weight has been entered. */
const MEDIAN_LB: [number, number][] = [
  [1, 22], [2, 27], [3, 31], [4, 36], [5, 41], [6, 46], [7, 51], [8, 57], [9, 64], [10, 72], [11, 81],
  [12, 93], [13, 106], [14, 119], [15, 130], [16, 139], [17, 146], [18, 150],
];

export function estimateWeightLb(birthDate?: string): number | null {
  const y = ageInYears(birthDate);
  if (y === null) return null;
  if (y <= 1) return 22;
  for (let i = 1; i < MEDIAN_LB.length; i++) {
    const [y1, w1] = MEDIAN_LB[i];
    const [y0, w0] = MEDIAN_LB[i - 1];
    if (y <= y1) return Math.round(w0 + ((w1 - w0) * (y - y0)) / (y1 - y0));
  }
  return ADULT_WEIGHT_LB;
}

export interface ChildWeight {
  lb: number;
  /** true when taken from age rather than entered */
  estimated: boolean;
  /** true when neither weight nor birth date is known and the reference child is assumed */
  assumed: boolean;
}

export function childWeight(profile: Pick<ChildProfile, 'weightLb' | 'birthDate'>): ChildWeight {
  if (profile.weightLb) return { lb: profile.weightLb, estimated: false, assumed: false };
  const est = estimateWeightLb(profile.birthDate);
  if (est) return { lb: est, estimated: true, assumed: false };
  return { lb: REFERENCE_WEIGHT_LB, estimated: false, assumed: true };
}

const roundTo = (x: number, step: number) => Math.round(x / step) * step;

export function fmtQty(n: number): string {
  const whole = Math.floor(n + 1e-9);
  const frac = n - whole;
  const f = (x: number) => (Math.abs(x - 0.25) < 0.01 ? '¼' : Math.abs(x - 0.5) < 0.01 ? '½' : Math.abs(x - 0.75) < 0.01 ? '¾' : '');
  const fr = f(frac);
  if (fr) return whole ? `${whole}${fr}` : fr;
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
}

export interface ScaledDose {
  qty: number;
  qtyHigh?: number;
  text: string;
}

/** Work out one dose for a child. `dayOfPhase` applies the titration ramp. `weightLb` omitted = the reference child. */
export function scaleDose(d: DoseScale, weightLb?: number, dayOfPhase?: number): ScaledDose {
  const w = d.scale === 'weight' && weightLb ? Math.min(weightLb, ADULT_WEIGHT_LB) / REFERENCE_WEIGHT_LB : 1;
  let fraction = 1;
  if (d.ramp?.length && dayOfPhase !== undefined) {
    const step = [...d.ramp].sort((a, b) => b.fromDay - a.fromDay).find((r) => dayOfPhase >= r.fromDay);
    fraction = step?.fraction ?? d.ramp[0].fraction;
  }
  const calc = (x: number) => Math.max(d.min, roundTo(x * w * fraction, d.step));
  const qty = calc(d.ref);
  const qtyHigh = d.refHigh !== undefined ? calc(d.refHigh) : undefined;
  const unit = (n: number) => (n === 1 || !d.plural ? d.unit : d.plural);
  const text =
    qtyHigh !== undefined && qtyHigh !== qty
      ? `${fmtQty(qty)}–${fmtQty(qtyHigh)} ${unit(qtyHigh)}`
      : `${fmtQty(qty)} ${unit(qty)}`;
  return { qty, qtyHigh, text: text + (d.suffix ?? '') };
}
