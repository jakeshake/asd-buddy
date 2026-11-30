import { CheckInTag } from '../types';

export const BRISTOL = [
  { n: 1, title: 'Separate hard lumps', hint: 'Severe constipation' },
  { n: 2, title: 'Lumpy sausage', hint: 'Mild constipation' },
  { n: 3, title: 'Sausage with cracks', hint: 'Normal' },
  { n: 4, title: 'Smooth, soft sausage', hint: 'Ideal' },
  { n: 5, title: 'Soft blobs, clear edges', hint: 'Lacking fiber' },
  { n: 6, title: 'Mushy, ragged edges', hint: 'Mild diarrhea' },
  { n: 7, title: 'Watery, no solid pieces', hint: 'Diarrhea' },
] as const;

export const CHECKIN_TAGS: { value: CheckInTag; label: string; good?: boolean }[] = [
  { value: 'calm', label: 'Calm', good: true },
  { value: 'goodFocus', label: 'Good focus', good: true },
  { value: 'newWords', label: 'New words / speech', good: true },
  { value: 'irritable', label: 'Irritable' },
  { value: 'hyperactive', label: 'Hyperactive' },
  { value: 'stimming', label: 'More stimming' },
  { value: 'meltdown', label: 'Meltdown' },
  { value: 'aggression', label: 'Aggression' },
  { value: 'lethargic', label: 'Tired / lethargic' },
  { value: 'redEars', label: 'Red ears / cheeks' },
  { value: 'rash', label: 'Rash' },
  { value: 'bloating', label: 'Bloating' },
  { value: 'gas', label: 'Gas' },
  { value: 'refusedFood', label: 'Refused food' },
  { value: 'dieOff', label: 'Possible die-off' },
];

export const MOODS = ['😣', '🙁', '😐', '🙂', '😄'];
