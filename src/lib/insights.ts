import { BowelEntry, CheckInEntry, IntakeEntry, ISODate, RegimenItem, SleepEntry } from '../types';
import { addDays, toISODate } from './dates';
import { isStool } from './gi';

/** Bristol 1–2 (hard) or 6–7 (loose/liquid) counts as an "off" stool. */
export const isOffStool = (b: BowelEntry) => b.bristol <= 2 || b.bristol >= 6;

const H = 3600000;

export interface TriggerResult {
  item: string;
  exposures: number;
  /** stools that followed this item within the window */
  after: number;
  offRateAfter: number; // 0..1
  /** stools not preceded by this item */
  other: number;
  offRateOther: number;
  /** offRateAfter - offRateOther */
  lift: number;
}

export interface TriggerOptions {
  windowStartH?: number;
  windowEndH?: number;
  minExposures?: number;
  minStools?: number;
}

/**
 * For every food/supplement logged, compare how often stools in the following window were "off"
 * versus stools that were not preceded by that item. This shows associations, not causes.
 */
export function findTriggers(intake: IntakeEntry[], stools: BowelEntry[], opts: TriggerOptions = {}): TriggerResult[] {
  const { windowStartH = 6, windowEndH = 48, minExposures = 3, minStools = 3 } = opts;
  stools = stools.filter(isStool);
  if (!stools.length) return [];
  const exposures = new Map<string, number[]>();
  for (const e of intake) {
    const t = new Date(e.ts).getTime();
    const names = new Set(e.items.map((i) => i.name.trim().toLowerCase()).filter(Boolean));
    for (const n of names) exposures.set(n, [...(exposures.get(n) ?? []), t]);
  }
  const stoolTimes = stools.map((s) => ({ s, t: new Date(s.ts).getTime() }));
  const results: TriggerResult[] = [];
  for (const [item, times] of exposures) {
    if (times.length < minExposures) continue;
    const afterIdx = new Set<number>();
    stoolTimes.forEach(({ t }, i) => {
      if (times.some((x) => t - x >= windowStartH * H && t - x <= windowEndH * H)) afterIdx.add(i);
    });
    const after = stoolTimes.filter((_, i) => afterIdx.has(i));
    const other = stoolTimes.filter((_, i) => !afterIdx.has(i));
    if (after.length < minStools) continue;
    const rate = (arr: typeof stoolTimes) => (arr.length ? arr.filter(({ s }) => isOffStool(s)).length / arr.length : 0);
    const offRateAfter = rate(after);
    const offRateOther = rate(other);
    results.push({
      item,
      exposures: times.length,
      after: after.length,
      offRateAfter,
      other: other.length,
      offRateOther,
      lift: offRateAfter - offRateOther,
    });
  }
  return results.sort((a, b) => b.lift - a.lift);
}

export interface StoolSummary {
  count: number;
  avgBristol: number | null;
  offRate: number | null;
}

export function summarizeStools(all: BowelEntry[]): StoolSummary {
  const stools = all.filter(isStool);
  if (!stools.length) return { count: 0, avgBristol: null, offRate: null };
  return {
    count: stools.length,
    avgBristol: stools.reduce((a, s) => a + s.bristol, 0) / stools.length,
    offRate: stools.filter(isOffStool).length / stools.length,
  };
}

export interface BeforeAfter {
  supplementId: string;
  startDate: ISODate;
  before: StoolSummary & { avgMood: number | null };
  after: StoolSummary & { avgMood: number | null };
}

/** Compare the `days` before and after each supplement start date. */
export function beforeAfterStarts(regimen: RegimenItem[], stools: BowelEntry[], checkIns: CheckInEntry[], days = 14): BeforeAfter[] {
  const dateOf = (iso: string) => toISODate(new Date(iso));
  const mood = (from: ISODate, to: ISODate) => {
    const xs = checkIns.filter((c) => c.date >= from && c.date < to);
    return xs.length ? xs.reduce((a, c) => a + c.mood, 0) / xs.length : null;
  };
  return regimen.map((r) => {
    const beforeFrom = addDays(r.startDate, -days);
    const afterTo = addDays(r.startDate, days);
    const b = stools.filter((s) => dateOf(s.ts) >= beforeFrom && dateOf(s.ts) < r.startDate);
    const a = stools.filter((s) => dateOf(s.ts) >= r.startDate && dateOf(s.ts) < afterTo);
    return {
      supplementId: r.supplementId,
      startDate: r.startDate,
      before: { ...summarizeStools(b), avgMood: mood(beforeFrom, r.startDate) },
      after: { ...summarizeStools(a), avgMood: mood(r.startDate, afterTo) },
    };
  });
}

export function sleepHours(s: SleepEntry): number {
  const ms = new Date(s.wakeTime).getTime() - new Date(s.bedtime).getTime();
  return Math.max(0, ms / H - s.minutesAwake / 60);
}

/** Average of a numeric series per calendar day over the last `days` days (null where no data). */
export function dailySeries<T>(
  rows: T[],
  dayOf: (r: T) => ISODate,
  value: (r: T) => number,
  days: number,
  today: ISODate = toISODate(),
  agg: 'avg' | 'sum' | 'count' = 'avg',
): { date: ISODate; value: number | null }[] {
  const start = addDays(today, -(days - 1));
  const buckets = new Map<ISODate, number[]>();
  for (const r of rows) {
    const d = dayOf(r);
    if (d < start || d > today) continue;
    buckets.set(d, [...(buckets.get(d) ?? []), value(r)]);
  }
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(start, i);
    const xs = buckets.get(date);
    if (!xs?.length) return { date, value: agg === 'avg' ? null : 0 };
    if (agg === 'count') return { date, value: xs.length };
    const sum = xs.reduce((a, b) => a + b, 0);
    return { date, value: agg === 'sum' ? sum : sum / xs.length };
  });
}

export interface SleepStats {
  last: SleepEntry | null;
  lastHours: number | null;
  pctOfGoal: number | null;
  avg4: number | null;
  avg8: number | null;
}

/** Last night plus rolling averages over the most recent 4 and 8 logged nights. */
export function sleepStats(sleep: SleepEntry[], goalH: number): SleepStats {
  const sorted = [...sleep].sort((a, b) => b.night.localeCompare(a.night));
  const avg = (n: number) => {
    const xs = sorted.slice(0, n);
    return xs.length ? xs.reduce((a, s) => a + sleepHours(s), 0) / xs.length : null;
  };
  const last = sorted[0] ?? null;
  const lastHours = last ? sleepHours(last) : null;
  return { last, lastHours, pctOfGoal: lastHours !== null && goalH ? (lastHours / goalH) * 100 : null, avg4: avg(4), avg8: avg(8) };
}
