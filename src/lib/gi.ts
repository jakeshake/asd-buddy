import { BowelEntry, Ingredient, IntakeEntry } from '../types';

// Gut-load model (mirrors the Home Assistant GI tracker):
//  - every logged food/supplement contributes points × portion
//  - rolling loads over the last 4 / 6 / 12 / 24 hours
//  - each item has an effect window (onset → end hours after eating); items whose window is open now are "active"
//  - risk level from the 4 h and 24 h loads
//  - a leak (wet fart) within 48 h after a hard stool (Bristol 1–2) suggests overflow around retained stool

const H = 3600000;

export const LOAD_THRESHOLDS = {
  4: { moderate: 24, high: 50, max: 100 },
  24: { moderate: 70, high: 130, max: 240 },
} as const;

export type Risk = 'Low' | 'Moderate' | 'High';

export interface GiEvent {
  name: string;
  ts: number; // ms
  points: number;
  windowStart: number; // ms
  windowEnd: number; // ms
}

export const isLeak = (b: BowelEntry) => b.kind === 'leak';
export const isStool = (b: BowelEntry) => b.kind !== 'leak';

/** Flatten intake into scored events using the ingredient library. */
export function giEvents(intake: IntakeEntry[], ingredients: Record<string, Ingredient>): GiEvent[] {
  const out: GiEvent[] = [];
  for (const e of intake) {
    const ts = new Date(e.ts).getTime();
    for (const it of e.items) {
      const ing = it.ingredientId ? ingredients[it.ingredientId] : undefined;
      if (!ing?.gi) continue;
      const portion = it.portion ?? portionOf(ing, it.amount);
      out.push({
        name: it.name,
        ts,
        points: ing.gi.points * portion,
        windowStart: ts + ing.gi.onsetH * H,
        windowEnd: ts + ing.gi.endH * H,
      });
    }
  }
  return out;
}

/** Convert an amount in the ingredient's unit to a multiple of its standard portion. */
export function portionOf(ing: Ingredient, amount: number | undefined): number {
  if (amount === undefined) return 1;
  const std = ing.portions?.[0]?.amount ?? 1;
  return std > 0 ? amount / std : 1;
}

export function loadOver(events: GiEvent[], now: number, hours: number): number {
  return round1(events.filter((e) => e.ts <= now && e.ts > now - hours * H).reduce((a, e) => a + e.points, 0));
}

export function riskFor(load4: number, load24: number): Risk {
  if (load4 >= LOAD_THRESHOLDS[4].high || load24 >= LOAD_THRESHOLDS[24].high) return 'High';
  if (load4 >= LOAD_THRESHOLDS[4].moderate || load24 >= LOAD_THRESHOLDS[24].moderate) return 'Moderate';
  return 'Low';
}

export interface GiStatus {
  load4: number;
  load6: number;
  load12: number;
  load24: number;
  risk: Risk;
  /** items whose effect window is open now, strongest first */
  active: GiEvent[];
  /** items whose window opens within the next 12 h */
  upcoming: GiEvent[];
  hoursSinceLeak: number | null;
  lastLeak: BowelEntry | null;
  overflow: boolean;
  overflowNote?: string;
}

export function giStatus(
  intake: IntakeEntry[],
  bowel: BowelEntry[],
  ingredients: Record<string, Ingredient>,
  now: number = Date.now(),
): GiStatus {
  const ev = giEvents(intake, ingredients);
  const load4 = loadOver(ev, now, 4);
  const load24 = loadOver(ev, now, 24);
  const active = ev.filter((e) => e.points > 0 && e.windowStart <= now && e.windowEnd > now).sort((a, b) => b.points - a.points);
  const upcoming = ev
    .filter((e) => e.points > 0 && e.windowStart > now && e.windowStart <= now + 12 * H)
    .sort((a, b) => a.windowStart - b.windowStart);

  const sorted = [...bowel].sort((a, b) => a.ts.localeCompare(b.ts));
  const leaks = sorted.filter(isLeak);
  const lastLeak = leaks[leaks.length - 1] ?? null;
  const hoursSinceLeak = lastLeak ? round1((now - new Date(lastLeak.ts).getTime()) / H) : null;

  // overflow: any leak in the last 7 days preceded within 48 h by a hard stool
  let overflow = false;
  let overflowNote: string | undefined;
  for (const leak of leaks) {
    const t = new Date(leak.ts).getTime();
    if (now - t > 7 * 24 * H) continue;
    const hard = sorted.find((b) => isStool(b) && b.bristol <= 2 && new Date(b.ts).getTime() < t && t - new Date(b.ts).getTime() <= 48 * H);
    if (hard) {
      overflow = true;
      overflowNote = `Leak after a Bristol ${hard.bristol} stool — this pattern can mean overflow around hard stool rather than true diarrhea.`;
    }
  }

  return {
    load4,
    load6: loadOver(ev, now, 6),
    load12: loadOver(ev, now, 12),
    load24,
    risk: riskFor(load4, load24),
    active,
    upcoming,
    hoursSinceLeak,
    lastLeak,
    overflow,
    overflowNote,
  };
}

const round1 = (x: number) => Math.round(x * 10) / 10;
