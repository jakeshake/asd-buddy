import { DoseItem, ISODate, ProtocolPhase, ProtocolRun, ProtocolTemplate } from '../types';
import { addDays, daysBetween } from './dates';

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

export function resolveAmount(dose: DoseItem, dayOfPhase: number): string {
  if (!dose.titration?.length) return dose.amount;
  const step = [...dose.titration].sort((a, b) => b.fromDay - a.fromDay).find((s) => dayOfPhase >= s.fromDay);
  return step?.amount ?? dose.titration[0].amount;
}

/** Doses due on a given date (sorted by time). */
export function dosesForDate(t: ProtocolTemplate, run: ProtocolRun, date: ISODate): ScheduledDose[] {
  const s = dayStatus(t, run, date);
  if (!s.phase || (s.mode !== 'continuous' && s.mode !== 'pulse')) return [];
  return s.phase.doses
    .filter((dose) => s.mode === 'continuous' || dose.schedule === 'daily' || s.isOn)
    .map((dose) => ({ ...dose, resolvedAmount: resolveAmount(dose, s.dayOfPhase) }))
    .sort((a, b) => a.time.localeCompare(b.time));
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
