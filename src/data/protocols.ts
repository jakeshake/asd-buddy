import { DoseItem, ProtocolPhase, ProtocolTemplate } from '../types';

// Example template built from one family's practitioner-guided Clostridia protocol
// (a hybrid of Dr. Kurt Woeller's pulse approach with NAC, Allimax and black seed oil).
// Doses are examples for one child — every family must confirm doses with their own clinician.

const d = (
  id: string,
  time: string,
  name: string,
  amount: string,
  category: DoseItem['category'],
  schedule: DoseItem['schedule'],
  instructions?: string,
  titration?: DoseItem['titration'],
): DoseItem => ({ id, time, name, amount, category, schedule, instructions, titration });

// Every-day items (continue on OFF days)
const support: DoseItem[] = [
  d('vit-am', '08:30', 'Vitamins', 'Morning set', 'nutrition', 'daily', 'In the morning smoothie'),
  d('collagen-am', '08:30', 'Collagen protein', '1–2 scoops', 'nutrition', 'daily', 'In the morning smoothie'),
  d('sb-am', '08:30', 'S. boulardii', '250 mg', 'probiotic', 'daily', 'Mix into smoothie, pouch or any meal'),
  d('binder-am', '10:30', 'GI Detox+ (binder)', '½–1 cap', 'binder', 'daily', '2+ hours from all antimicrobials and vitamins'),
  d('vit-pm', '14:30', 'Vitamins', 'Afternoon set', 'nutrition', 'daily', 'With afternoon pouch'),
  d('sb-snack', '15:30', 'S. boulardii', '250 mg', 'probiotic', 'daily', 'With afternoon snack'),
  d('sb-dinner', '18:00', 'S. boulardii', '250 mg', 'probiotic', 'daily', 'With dinner'),
  d('binder-pm', '20:00', 'GI Detox+ (binder)', '½–1 cap', 'binder', 'daily', '2+ hours from all antimicrobials and vitamins'),
];

const nac = [
  d('nac-am', '07:45', 'NAC', '300 mg', 'antimicrobial', 'on', 'Empty stomach'),
  d('nac-pm', '17:00', 'NAC', '300 mg', 'antimicrobial', 'on', 'Empty stomach'),
];

const biocidinTitrating = [
  d('biocidin-am', '08:15', 'Biocidin liquid', '4 drops', 'antimicrobial', 'on', 'Empty stomach. Drops on a dollop of honey on a spoon.', [
    { fromDay: 1, amount: '1 drop' },
    { fromDay: 3, amount: '2 drops' },
    { fromDay: 5, amount: '3 drops' },
    { fromDay: 7, amount: '4 drops' },
  ]),
  d('biocidin-pm', '17:30', 'Biocidin liquid', '4 drops', 'antimicrobial', 'on', 'Empty stomach. Drops on a dollop of honey on a spoon.', [
    { fromDay: 1, amount: '1 drop' },
    { fromDay: 3, amount: '2 drops' },
    { fromDay: 5, amount: '3 drops' },
    { fromDay: 7, amount: '4 drops' },
  ]),
];

const biocidinFull = [
  d('biocidin-am', '08:15', 'Biocidin liquid', '4 drops', 'antimicrobial', 'on', 'Empty stomach. Drops on a dollop of honey on a spoon.'),
  d('lsf-am', '08:15', 'Biocidin LSF', '1 pump in 4 oz water', 'antimicrobial', 'on', 'Sip slowly'),
  d('biocidin-pm', '17:30', 'Biocidin liquid', '4 drops', 'antimicrobial', 'on', 'Empty stomach. Drops on a dollop of honey on a spoon.'),
  d('lsf-pm', '17:30', 'Biocidin LSF', '1 pump in 4 oz water', 'antimicrobial', 'on', 'Sip slowly'),
];

const allimax = [
  d('allimax-am', '08:30', 'Allimax', '1 cap', 'antimicrobial', 'on', '15 min after Biocidin, still on an empty stomach'),
  d('allimax-pm', '17:45', 'Allimax', '1 cap', 'antimicrobial', 'on', '15 min after Biocidin, still on an empty stomach'),
];

const allimaxBso = [
  d(
    'allimax-am',
    '08:30',
    'Allimax + black seed oil',
    '1 cap + 10–20 drops',
    'antimicrobial',
    'on',
    'Open cap into a shot glass, mix with a few drops of honey into a paste, stir in the oil, add a splash of juice and give by oral syringe. 15 min after Biocidin.',
  ),
  d(
    'allimax-pm',
    '17:45',
    'Allimax + black seed oil',
    '1 cap + 10–20 drops',
    'antimicrobial',
    'on',
    'Same mix as the morning. 15 min after Biocidin.',
  ),
];

const bedtimeProbiotics = [
  d('smidge', '21:00', 'Smidge probiotic', '1 spoon', 'probiotic', 'daily', 'Bedtime, in cool food or drink. Every day — not pulsed.'),
  d('culturelle', '21:00', 'Culturelle LGG', '1 packet', 'probiotic', 'daily', 'Bedtime, in cool food or drink. Every day — not pulsed.'),
];

const sortDoses = (doses: DoseItem[]) => [...doses].sort((a, b) => a.time.localeCompare(b.time));

const pulsePhase = (
  id: string,
  label: string,
  name: string,
  startWeek: number,
  endWeek: number,
  summary: string,
  extra: DoseItem[] = [],
): ProtocolPhase => ({
  id,
  label,
  name,
  startWeek,
  endWeek,
  mode: 'pulse',
  pulse: { on: 1, off: 2 },
  summary,
  doses: sortDoses([...nac, ...biocidinFull, ...allimaxBso, ...support, ...extra]),
});

export const CLOSTRIDIA_HYBRID: ProtocolTemplate = {
  id: 'clostridia-hybrid-pulse',
  name: 'Clostridia — Hybrid Pulse Protocol (10 weeks)',
  shortName: 'Clostridia pulse',
  description:
    'Two continuous weeks (Biocidin titration + NAC, then Allimax), followed by a Woeller-style pulse: 1 day ON, 2 days OFF, with black seed oil added. Probiotics, binder and nutrition continue every day. Targets HPHPA and 4-cresol on organic acid testing.',
  caution:
    "This is one family's practitioner-guided protocol, included as an example. It is not medical advice. Confirm every product and dose with your child's clinician before starting, and edit the doses to match what they prescribe.",
  phases: [
    {
      id: 'A',
      label: 'A',
      name: 'Continuous — titration',
      startWeek: 1,
      endWeek: 1,
      mode: 'continuous',
      summary: 'Biocidin titrated 1 → 4 drops twice daily, plus NAC 300 mg twice daily. Biofilm disruption + glutathione foundation.',
      doses: sortDoses([...nac, ...biocidinTitrating, ...support]),
    },
    {
      id: 'B',
      label: 'B',
      name: 'Continuous + Allimax',
      startWeek: 2,
      endWeek: 2,
      mode: 'continuous',
      summary: 'Biocidin at 4 drops + LSF, NAC, and Allimax added 15 minutes after Biocidin (inhibits 4-cresol production).',
      doses: sortDoses([...nac, ...biocidinFull, ...allimax, ...support]),
    },
    pulsePhase(
      'C',
      'C',
      'Pulse — triple threat begins',
      3,
      4,
      'Pulse 1 ON / 2 OFF. ON days: Biocidin, NAC, Allimax and black seed oil. OFF days: hold all four; binder, vitamins, collagen and S. boulardii continue.',
    ),
    pulsePhase(
      'D',
      'D',
      'Pulse + probiotics',
      5,
      6,
      'Pulse continues. Smidge + Culturelle LGG added at bedtime every day (not pulsed). Completes the standard 6 weeks — retest is an option.',
      bedtimeProbiotics,
    ),
    pulsePhase(
      'E',
      'E',
      'Extended pulse + retest',
      7,
      8,
      'Extended pulse. Organic acid test (OAT) retest at week 8. If normalizing, discuss tapering. If HPHPA stays high, discuss next steps with your clinician.',
      bedtimeProbiotics,
    ),
    pulsePhase(
      'F',
      'F',
      'Final assessment',
      9,
      10,
      'Final two weeks. If markers have cleared: maintenance (probiotics) and taper antimicrobials per your clinician. Retest at week 10 if not done at week 8.',
      bedtimeProbiotics,
    ),
  ],
  spacingRules: [
    'Binder (GI Detox+): 2+ hours away from ALL antimicrobials and from vitamins. Every day.',
    'NAC: empty stomach. Biocidin: empty stomach, 30 min after NAC. Allimax: 15 min after Biocidin, still on an empty stomach.',
    'Black seed oil: mixed into the Allimax dose.',
    'S. boulardii: in smoothies, pouches or any meal. Smidge/Culturelle: bedtime, in cool food or drink.',
    'OFF days: hold Biocidin, NAC, Allimax and black seed oil. Everything else continues.',
  ],
  administrationNotes: [
    'Biocidin (liquid and LSF): put a dollop of honey on a small spoon, add the drops on top and give straight from the spoon.',
    'Allimax + black seed oil: open the capsule into a shot glass, mix with a couple of drops of honey into a paste, stir in the oil (~10 drops, working up to ~20), add a little juice, draw up with an oral syringe and give.',
    'Neem Plus was dropped from the original plan because the bitter taste could not be hidden — black seed oil replaced it. Neem has its own anti-Clostridial activity if you find a way to give it.',
  ],
  milestones: [
    { week: 2, title: 'Add Allimax', detail: '15 minutes after each Biocidin dose.' },
    { week: 3, title: 'Pulse begins', detail: '1 day ON, 2 days OFF. Add black seed oil on ON days.' },
    { week: 5, title: 'Add bedtime probiotics', detail: 'Smidge + Culturelle LGG every night.' },
    { week: 6, title: 'Optional OAT retest', detail: 'Standard 6-week course complete.' },
    {
      week: 8,
      title: 'OAT retest',
      detail:
        'Normalizing → discuss taper. HPHPA still >200 or 4-cresol persisting → continue to week 10 or discuss prescription options (e.g. vancomycin) with your clinician.',
    },
    { week: 10, title: 'Final assessment', detail: 'Retest if not done at week 8. Plan maintenance.' },
  ],
  labMarkers: [
    {
      key: 'hphpa',
      name: 'HPHPA',
      unit: 'mmol/mol creatinine',
      note: 'Compare against the reference range on your lab report. The original protocol used >200 at week 8 as the point to discuss stronger options.',
    },
    { key: 'cresol4', name: '4-Cresol', unit: 'mmol/mol creatinine', note: 'Compare against the reference range on your lab report.' },
    { key: 'other', name: 'Other marker', unit: '', note: 'Any extra marker you want to follow.' },
  ],
};

export const PROTOCOL_TEMPLATES: ProtocolTemplate[] = [CLOSTRIDIA_HYBRID];
