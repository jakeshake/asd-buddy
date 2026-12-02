import { MILESTONE_ITEM_BY_ID, SKILL_ITEM_IDS } from '../data/milestones';
import { ISODate, MilestoneEvent, MilestoneProgress, MilestoneState } from '../types';
import { addDays, parseISODate } from './dates';

export const NEXT_STATE: Record<'none' | MilestoneState, MilestoneState | null> = { none: 'emerging', emerging: 'mastered', mastered: null };

export function summary(progress: Record<string, MilestoneProgress>) {
  let mastered = 0;
  let emerging = 0;
  for (const id of SKILL_ITEM_IDS) {
    const st = progress[id]?.status;
    if (st === 'mastered') mastered++;
    else if (st === 'emerging') emerging++;
  }
  return { mastered, emerging, total: SKILL_ITEM_IDS.length };
}

/** Monday of the week containing `date`. */
export function weekStart(date: ISODate): ISODate {
  const dow = (parseISODate(date).getDay() + 6) % 7; // Mon = 0
  return addDays(date, -dow);
}

export interface MonthReview {
  month: string; // YYYY-MM
  mastered: string[]; // item ids whose last change this month was "mastered"
  emerging: string[];
}

/** Monthly review built from the change log: skills mastered and emerging in each month. */
export function monthlyReviews(log: MilestoneEvent[], currentMonth: string): MonthReview[] {
  if (!log.length) return [{ month: currentMonth, mastered: [], emerging: [] }];
  const months = new Set<string>([currentMonth, ...log.map((e) => e.date.slice(0, 7))]);
  return [...months]
    .sort((a, b) => b.localeCompare(a))
    .map((month) => {
      const last = new Map<string, MilestoneEvent>();
      for (const e of log.filter((x) => x.date.startsWith(month)).sort((a, b) => a.date.localeCompare(b.date))) last.set(e.itemId, e);
      const pick = (st: MilestoneState) => [...last.values()].filter((e) => e.status === st && MILESTONE_ITEM_BY_ID[e.itemId]).map((e) => e.itemId);
      return { month, mastered: pick('mastered'), emerging: pick('emerging') };
    });
}

export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString([], { month: 'long', year: 'numeric' });
}
