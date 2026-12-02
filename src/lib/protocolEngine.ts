import { DoseItem, ISODate, ProtocolPhase, ProtocolRun, ProtocolTemplate, ScheduleAnchors } from '../types';
import { addDays, daysBetween, formatTime12 } from './dates';
import { scaleDose } from './dosing';

export const DEFAULT_ANCHORS: ScheduleAnchors = { wake: '07:30', eve: '17:00', bed: '21:00' };

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
export const toHHMM = (min: number) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
const minutesOfIso = (iso: string) => {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes();
};

/** The template at the length the family chose (phases trimmed or the last phase extended). */
export function withLength(t: ProtocolTemplate, weeks?: number): ProtocolTemplate {
  const natural = Math.max(...t.phases.map((p) => p.endWeek));
  const W = weeks ?? t.defaultWeeks ?? natural;
  if (W === natural && !t.milestones.some((m) => m.lengths)) return t;
  const phases = t.phases
    .filter((p) => p.startWeek <= W)
    .map((p) => ({ ...p, endWeek: Math.min(p.endWeek, W) }));
  const last = phases[phases.length - 1];
  if (last && last.endWeek < W) last.endWeek = W;
  return {
    ...t,
    phases,
    milestones: t.milestones.filter((m) => m.week <= W && (!m.lengths || m.lengths.includes(W))),
  };
}

/** Template as it applies to a run (the chosen length). */
export const runTemplate = (t: ProtocolTemplate, run: Pick<ProtocolRun, 'weeks'>) => withLength(t, run.weeks);

/** Clock time of a dose, built from the run's daily anchors. */
export function resolveTime(dose: DoseItem, anchors: ScheduleAnchors = DEFAULT_ANCHORS): string {
  if (!dose.rel) return dose.time;
  return toHHMM(toMin(anchors[dose.rel.anchor]) + dose.rel.min);
}

export interface DayStatus {
  /** 1-based day of the protocol; <1 = not started, > total = finished */
  day: number;
  week: number;
  phase: ProtocolPhase | null;
  /** 1-based day within the phase */
  dayOfPhase: number;
  mode: 'continuous' | 'pulse' | 'notStarted' | 'finished';
  /** for pulse phases: ON or OFF (after overrides); continuous phases count as ON */
  isOn: boolean;
  overridden: boolean;
  /** scheduled pulse state ignoring overrides */
  scheduledOn: boolean;
}

export interface ScheduledDose extends DoseItem {
  resolvedAmount: string;
  /** time on the plan before any shifting for spacing */
  plannedTime: string;
  /** why the time moved (given something else too close) */
  shiftNote?: string;
}

export function totalDays(t: ProtocolTemplate): number {
  return Math.max(...t.phases.map((p) => p.endWeek)) * 7;
}

export function phaseForWeek(t: ProtocolTemplate, week: number): ProtocolPhase | null {
  return t.phases.find((p) => week >= p.startWeek && week <= p.endWeek) ?? null;
}

/** First day (1-based) of the first pulse phase; the pulse cycle is anchored here and runs through all later pulse phases. */
function pulseAnchorDay(t: ProtocolTemplate): number | null {
  const first = t.phases.filter((p) => p.mode === 'pulse').sort((a, b) => a.startWeek - b.startWeek)[0];
  return first ? (first.startWeek - 1) * 7 + 1 : null;
}

export function dayStatus(t: ProtocolTemplate, run: ProtocolRun, date: ISODate): DayStatus {
  const day = daysBetween(run.startDate, date) + 1;
  const total = totalDays(t);
  if (day < 1) {
    return { day, week: 0, phase: null, dayOfPhase: 0, mode: 'notStarted', isOn: false, overridden: false, scheduledOn: false };
  }
  if (day > total || (run.endedOn && date > run.endedOn)) {
    return {
      day,
      week: Math.ceil(day / 7),
      phase: null,
      dayOfPhase: 0,
      mode: 'finished',
      isOn: false,
      overridden: false,
      scheduledOn: false,
    };
  }
  const week = Math.ceil(day / 7);
  const phase = phaseForWeek(t, week);
  const dayOfPhase = phase ? day - (phase.startWeek - 1) * 7 : 0;
  if (!phase || phase.mode === 'continuous') {
    return { day, week, phase, dayOfPhase, mode: 'continuous', isOn: true, overridden: false, scheduledOn: true };
  }
  const anchor = pulseAnchorDay(t) ?? 1;
  const cycle = (phase.pulse?.on ?? 1) + (phase.pulse?.off ?? 2);
  const pos = (((day - anchor) % cycle) + cycle) % cycle;
  const scheduledOn = pos < (phase.pulse?.on ?? 1);
  const ov = run.overrides[date];
  return {
    day,
    week,
    phase,
    dayOfPhase,
    mode: 'pulse',
    isOn: ov ? ov === 'on' : scheduledOn,
    overridden: !!ov && (ov === 'on') !== scheduledOn,
    scheduledOn,
  };
}

export function resolveAmount(dose: DoseItem, dayOfPhase: number, weightLb?: number): string {
  if (dose.dosing) return scaleDose(dose.dosing, weightLb, dayOfPhase).text;
  if (!dose.titration?.length) return dose.amount;
  const step = [...dose.titration].sort((a, b) => b.fromDay - a.fromDay).find((s) => dayOfPhase >= s.fromDay);
  return step?.amount ?? dose.titration[0].amount;
}

/** Doses due on a given date (sorted by time). */
export function dosesForDate(t: ProtocolTemplate, run: ProtocolRun, date: ISODate, weightLb?: number): ScheduledDose[] {
  const s = dayStatus(t, run, date);
  if (!s.phase || (s.mode !== 'continuous' && s.mode !== 'pulse')) return [];
  return s.phase.doses
    .filter((dose) => s.mode === 'continuous' || dose.schedule === 'daily' || s.isOn)
    .map((dose) => {
      const time = resolveTime(dose, run.anchors);
      return { ...dose, time, plannedTime: time, resolvedAmount: resolveAmount(dose, s.dayOfPhase, weightLb) };
    })
    .sort((a, b) => a.time.localeCompare(b.time));
}

/** Minimum minutes between the binder and each kind of dose. */
const BINDER_GAP: Record<string, number> = { antimicrobial: 120, nutrition: 120, probiotic: 60, support: 0, binder: 0 };
const gapFor = (a: DoseItem, b: DoseItem) => {
  if (a.category === 'binder' && b.category !== 'binder') return BINDER_GAP[b.category] ?? 0;
  if (b.category === 'binder' && a.category !== 'binder') return BINDER_GAP[a.category] ?? 0;
  return 0;
};

/**
 * Doses for a date with times moved when something was given late: the binder (and anything
 * else that must stay away from it) is pushed so the gap is kept from what was actually given.
 */
export function scheduleForDate(t: ProtocolTemplate, run: ProtocolRun, date: ISODate, weightLb?: number): ScheduledDose[] {
  const doses = dosesForDate(t, run, date, weightLb);
  const checks = run.checks[date] ?? {};
  const given = doses.filter((d) => checks[d.id]).map((d) => ({ d, min: minutesOfIso(checks[d.id]) }));
  if (!given.length) return doses;
  return doses
    .map((u) => {
      if (checks[u.id]) return u;
      let m = toMin(u.time);
      let cause: { d: DoseItem; min: number } | null = null;
      for (let guard = 0; guard < 20; guard++) {
        let moved = false;
        for (const g of given) {
          const gap = gapFor(u, g.d);
          if (gap > 0 && m - gap < g.min && g.min < m + gap) {
            m = g.min + gap;
            cause = g;
            moved = true;
          }
        }
        if (!moved) break;
      }
      if (!cause || m === toMin(u.time)) return u;
      const gapH = gapFor(u, cause.d) / 60;
      const at = new Date(2000, 0, 1, Math.floor(cause.min / 60), cause.min % 60);
      return {
        ...u,
        time: toHHMM(m),
        shiftNote: `Moved from ${formatTime12(u.plannedTime)} to stay ${gapH} h from ${cause.d.name} (given ${at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })})`,
      };
    })
    .sort((a, b) => a.time.localeCompare(b.time));
}

/** Warnings when the chosen daily times put the binder too close to vitamins, antimicrobials or probiotics. */
export function spacingWarnings(doses: DoseItem[], anchors: ScheduleAnchors = DEFAULT_ANCHORS): string[] {
  const out = new Set<string>();
  for (const b of doses.filter((d) => d.category === 'binder')) {
    for (const o of doses) {
      const gap = gapFor(b, o);
      if (!gap) continue;
      const diff = Math.abs(toMin(resolveTime(b, anchors)) - toMin(resolveTime(o, anchors)));
      if (diff < gap) {
        out.add(
          `${b.name} at ${formatTime12(resolveTime(b, anchors))} is only ${Math.floor(diff / 60)} h ${diff % 60} min from ${o.name} at ${formatTime12(resolveTime(o, anchors))} (needs ${gap / 60} h)`,
        );
      }
    }
  }
  return [...out];
}

/** The unchecked dose that is due next, with minutes until it is due (negative = overdue). */
export function nextDue<T extends { id: string; time: string }>(doses: T[], checks: Record<string, string>, nowMin: number) {
  const open = doses.filter((d) => !checks[d.id]).sort((a, b) => a.time.localeCompare(b.time));
  if (!open.length) return null;
  const time = open[0].time;
  const slot = open.filter((d) => d.time === time);
  const after = open.find((d) => d.time !== time);
  return { time, slot, inMin: toMin(time) - nowMin, then: after ? { time: after.time, items: open.filter((d) => d.time === after.time) } : null };
}

export interface Need {
  key: string;
  name: string;
  product: string;
  unit: string;
  total: number;
  totalHigh?: number;
  days: number;
  /** the dose at full strength, e.g. "4 drops" */
  fullDose: string;
}

/** Everything the family has to buy for this protocol at this length, scaled for the child. */
export function protocolNeeds(t: ProtocolTemplate, weightLb?: number): Need[] {
  const run: ProtocolRun = { id: 'plan', templateId: t.id, startDate: '2030-01-07', overrides: {}, checks: {}, remindersEnabled: false };
  const map = new Map<string, Need & { dayset: Set<number> }>();
  for (let i = 0; i < totalDays(t); i++) {
    const date = addDays(run.startDate, i);
    const st = dayStatus(t, run, date);
    for (const d of dosesForDate(t, run, date, weightLb)) {
      if (!d.shop || !d.dosing) continue;
      const q = scaleDose(d.dosing, weightLb, st.dayOfPhase);
      const cur = map.get(d.shop.key) ?? {
        key: d.shop.key,
        name: d.shop.name,
        product: d.shop.product,
        unit: d.dosing.plural ?? d.dosing.unit,
        total: 0,
        totalHigh: undefined as number | undefined,
        days: 0,
        fullDose: '',
        dayset: new Set<number>(),
      };
      cur.total += q.qty;
      if (q.qtyHigh !== undefined) cur.totalHigh = (cur.totalHigh ?? 0) + q.qtyHigh;
      else if (cur.totalHigh !== undefined) cur.totalHigh += q.qty;
      cur.dayset.add(i);
      cur.fullDose = scaleDose(d.dosing, weightLb).text;
      map.set(d.shop.key, cur);
    }
  }
  return [...map.values()].map(({ dayset, ...n }) => ({ ...n, days: dayset.size }));
}

export interface WeekDay {
  date: ISODate;
  status: DayStatus;
  due: number;
  given: number;
}

/** The 7 days of protocol week `week` (1-based) with how many doses are due and given. */
export function weekDays(t: ProtocolTemplate, run: ProtocolRun, week: number): WeekDay[] {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(run.startDate, (week - 1) * 7 + i);
    const doses = dosesForDate(t, run, date);
    const checks = run.checks[date] ?? {};
    return { date, status: dayStatus(t, run, date), due: doses.length, given: doses.filter((d) => checks[d.id]).length };
  });
}

/** Group doses by time slot. */
export function groupByTime<T extends { time: string }>(doses: T[]): { time: string; items: T[] }[] {
  const map = new Map<string, T[]>();
  for (const d of doses) map.set(d.time, [...(map.get(d.time) ?? []), d]);
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([time, items]) => ({ time, items }));
}

export interface Adherence {
  due: number;
  given: number;
  pct: number; // 0..100
  onDays: number;
  offDays: number;
}

/** Adherence from start date through `through` (inclusive). */
export function adherence(t: ProtocolTemplate, run: ProtocolRun, through: ISODate): Adherence {
  let due = 0;
  let given = 0;
  let onDays = 0;
  let offDays = 0;
  const last = Math.min(daysBetween(run.startDate, through) + 1, totalDays(t));
  for (let i = 0; i < last; i++) {
    const date = addDays(run.startDate, i);
    const s = dayStatus(t, run, date);
    if (s.mode === 'pulse') s.isOn ? onDays++ : offDays++;
    if (s.mode === 'continuous') onDays++;
    const doses = dosesForDate(t, run, date);
    const checks = run.checks[date] ?? {};
    due += doses.length;
    given += doses.filter((d) => checks[d.id]).length;
  }
  return { due, given, pct: due ? Math.round((given / due) * 100) : 0, onDays, offDays };
}

/** Next `n` days' ON/OFF pattern, for the pulse strip. */
export function upcomingPattern(t: ProtocolTemplate, run: ProtocolRun, from: ISODate, n: number) {
  return Array.from({ length: n }, (_, i) => {
    const date = addDays(from, i);
    return { date, status: dayStatus(t, run, date) };
  });
}

export function endDate(t: ProtocolTemplate, run: ProtocolRun): ISODate {
  return addDays(run.startDate, totalDays(t) - 1);
}
