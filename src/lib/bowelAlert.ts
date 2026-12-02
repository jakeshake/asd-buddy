import { PLAY } from '../edition';
import { BowelEntry } from '../types';

export const CONSTIPATION_TITLE = 'Hard or infrequent stools';

const FULL_TIPS: string[] = [
  'Offer water, pears, prunes, kiwi or other fruit, and movement. Warm baths can help a tense belly.',
  'Magnesium citrate is the form usually used for constipation — it pulls water into the bowel. Dose depends on weight and age, so ask your clinician or pharmacist; adult doses are far too high.',
  'Magnesium glycinate and threonate are gentler and are not usually chosen for constipation. Too much of any supplemental magnesium can loosen stools.',
  'Iron and calcium can firm stools. Check Daily totals if you changed either recently.',
  'Call the doctor for no stool for 3+ days with belly pain, vomiting, a swollen belly, or blood in the stool.',
];

const TRACKER_TIPS: string[] = [
  'Hard or infrequent stools are worth mentioning to your child’s clinician, who can tell you what is appropriate for your child.',
  'Call your child’s doctor for no stool for 3 or more days with belly pain, vomiting, a swollen belly, or blood in the stool.',
];

export const CONSTIPATION_TIPS: string[] = PLAY ? TRACKER_TIPS : FULL_TIPS;
/** The two or three lines shown in the save pop-up and on Today. */
export const CONSTIPATION_SHORT: string[] = PLAY ? TRACKER_TIPS : [FULL_TIPS[0], FULL_TIPS[1], FULL_TIPS[4]];

export type ConstipationSignal = { kind: 'hard' | 'overdue'; text: string } | null;

/** Hard stool (Bristol 1–2) logged most recently, or no stool for 2+ days. Leaks do not count as stools. */
export function constipationSignal(bowel: BowelEntry[], now: Date = new Date()): ConstipationSignal {
  const stools = bowel.filter((b) => b.kind !== 'leak').sort((a, b) => b.ts.localeCompare(a.ts));
  if (!stools.length) return null;
  const last = stools[0];
  const hoursSince = (now.getTime() - new Date(last.ts).getTime()) / 36e5;
  if (hoursSince > 24 * 14) return null;
  if (hoursSince >= 48) return { kind: 'overdue', text: `No stool logged for ${Math.floor(hoursSince / 24)} days.` };
  if (last.bristol <= 2) return { kind: 'hard', text: 'The last stool was hard (type 1–2).' };
  return null;
}
