import { DoseItem, ProtocolPhase, ProtocolTemplate } from '../types';

// Example template built from one family's practitioner-guided Clostridia protocol
// (a hybrid of Dr. Kurt Woeller's pulse approach with NAC, Allimax and black seed oil).
// Doses are examples for one child — every family must confirm doses with their own clinician.

type DoseOpts = {
  rel?: DoseItem['rel'];
  dosing?: DoseItem['dosing'];
  shop?: DoseItem['shop'];
  titration?: DoseItem['titration'];
};

const d = (
  id: string,
  time: string,
  name: string,
  amount: string,
  category: DoseItem['category'],
  schedule: DoseItem['schedule'],
  instructions?: string,
  o: DoseOpts = {},
): DoseItem => ({ id, time, name, amount, category, schedule, instructions, ...o });

// Times are built from three daily anchors the family sets (wake, evening dose, bedtime), so the
// binder always stays 2 h from antimicrobials and vitamins. Default anchors: 7:30 / 5:00 pm / 9:00 pm.
const wake = (min: number) => ({ anchor: 'wake' as const, min });
const eve = (min: number) => ({ anchor: 'eve' as const, min });
const bed = (min: number) => ({ anchor: 'bed' as const, min });

const SHOP = {
  nac: { key: 'nac', name: 'NAC (N-acetyl cysteine)', product: 'NAC capsules or powder (check the mg on the label)' },
  biocidin: { key: 'biocidin', name: 'Biocidin liquid', product: 'Biocidin liquid (Bio-Botanical Research)' },
  lsf: { key: 'lsf', name: 'Biocidin LSF', product: 'Biocidin LSF liposomal spray (Bio-Botanical Research)' },
  allimax: { key: 'allimax', name: 'Allimax', product: 'Allimax allicin capsules' },
  bso: { key: 'bso', name: 'Black seed oil', product: 'Cold-pressed black seed (Nigella sativa) oil with a dropper' },
  binder: { key: 'binder', name: 'GI Detox+ (binder)', product: 'Biocidin Botanicals GI Detox+ capsules' },
  sb: { key: 'sb', name: 'S. boulardii', product: 'S. boulardii (250 mg capsules or powder)' },
  collagen: { key: 'collagen', name: 'Collagen protein', product: 'Collagen peptides powder' },
  smidge: { key: 'smidge', name: 'Smidge probiotic', product: 'Smidge probiotic powder' },
  lgg: { key: 'lgg', name: 'Culturelle LGG', product: 'Culturelle Kids packets (L. rhamnosus GG)' },
};

/** Doses below are for the reference child (~40 lb) and are scaled by body weight in the app. */
const scale = (unit: string, plural: string | undefined, ref: number, step: number, min: number, extra: Partial<NonNullable<DoseItem['dosing']>> = {}) =>
  ({ unit, plural, ref, step, min, scale: 'weight' as const, ...extra });
const flat = (unit: string, plural: string | undefined, ref: number, extra: Partial<NonNullable<DoseItem['dosing']>> = {}) =>
  ({ unit, plural, ref, step: 0.5, min: 0.5, scale: 'flat' as const, ...extra });

// Every-day items (continue on OFF days)
const support: DoseItem[] = [
  d('vit-am', '08:45', 'Vitamins', 'Morning set', 'nutrition', 'daily', 'In the morning smoothie (from your Daily supplements)', { rel: wake(75) }),
  d('collagen-am', '08:45', 'Collagen protein', '1–2 scoops', 'nutrition', 'daily', 'In the morning smoothie', {
    rel: wake(75),
    dosing: flat('scoop', 'scoops', 1, { refHigh: 2, step: 1, min: 1 }),
    shop: SHOP.collagen,
  }),
  d('sb-am', '08:45', 'S. boulardii', '250 mg', 'probiotic', 'daily', 'Mix into the smoothie, a pouch or any meal', {
    rel: wake(75),
    dosing: flat('mg', undefined, 250, { step: 250, min: 250 }),
    shop: SHOP.sb,
  }),
  d('binder-am', '10:45', 'GI Detox+ (binder)', '½–1 cap', 'binder', 'daily', '2+ hours from every antimicrobial and from vitamins', {
    rel: wake(195),
    dosing: scale('cap', 'caps', 0.5, 0.5, 0.5, { refHigh: 1 }),
    shop: SHOP.binder,
  }),
  d('vit-pm', '14:30', 'Vitamins', 'Afternoon set', 'nutrition', 'daily', 'With the afternoon pouch or snack', { rel: wake(420) }),
  d('sb-snack', '15:30', 'S. boulardii', '250 mg', 'probiotic', 'daily', 'With the afternoon snack', {
    rel: wake(480),
    dosing: flat('mg', undefined, 250, { step: 250, min: 250 }),
    shop: SHOP.sb,
  }),
  d('sb-dinner', '18:15', 'S. boulardii', '250 mg', 'probiotic', 'daily', 'With dinner', {
    rel: eve(75),
    dosing: flat('mg', undefined, 250, { step: 250, min: 250 }),
    shop: SHOP.sb,
  }),
  d('binder-pm', '20:00', 'GI Detox+ (binder)', '½–1 cap', 'binder', 'daily', '2+ hours from every antimicrobial and from vitamins', {
    rel: eve(180),
    dosing: scale('cap', 'caps', 0.5, 0.5, 0.5, { refHigh: 1 }),
    shop: SHOP.binder,
  }),
];

const nacDose = scale('mg', undefined, 300, 50, 100);
const nac = [
  d('nac-am', '07:45', 'NAC', '300 mg', 'antimicrobial', 'on', 'Empty stomach', { rel: wake(15), dosing: nacDose, shop: SHOP.nac }),
  d('nac-pm', '17:00', 'NAC', '300 mg', 'antimicrobial', 'on', 'Empty stomach', { rel: eve(0), dosing: nacDose, shop: SHOP.nac }),
];

const biocidinRamp = scale('drop', 'drops', 4, 1, 1, {
  ramp: [
    { fromDay: 1, fraction: 0.25 },
    { fromDay: 3, fraction: 0.5 },
    { fromDay: 5, fraction: 0.75 },
    { fromDay: 7, fraction: 1 },
  ],
});
const biocidinFullDose = scale('drop', 'drops', 4, 1, 1);
const BIO_HOW = 'Empty stomach, 30 min after NAC. Drops on a dollop of honey on a spoon.';

const biocidinTitrating = [
  d('biocidin-am', '08:15', 'Biocidin liquid', '4 drops', 'antimicrobial', 'on', BIO_HOW, { rel: wake(45), dosing: biocidinRamp, shop: SHOP.biocidin }),
  d('biocidin-pm', '17:30', 'Biocidin liquid', '4 drops', 'antimicrobial', 'on', BIO_HOW, { rel: eve(30), dosing: biocidinRamp, shop: SHOP.biocidin }),
];

const lsfDose = scale('pump', 'pumps', 1, 1, 1, { suffix: ' in 4 oz water' });
const biocidinFull = [
  d('biocidin-am', '08:15', 'Biocidin liquid', '4 drops', 'antimicrobial', 'on', BIO_HOW, { rel: wake(45), dosing: biocidinFullDose, shop: SHOP.biocidin }),
  d('lsf-am', '08:15', 'Biocidin LSF', '1 pump in 4 oz water', 'antimicrobial', 'on', 'Sip slowly', { rel: wake(45), dosing: lsfDose, shop: SHOP.lsf }),
  d('biocidin-pm', '17:30', 'Biocidin liquid', '4 drops', 'antimicrobial', 'on', BIO_HOW, { rel: eve(30), dosing: biocidinFullDose, shop: SHOP.biocidin }),
  d('lsf-pm', '17:30', 'Biocidin LSF', '1 pump in 4 oz water', 'antimicrobial', 'on', 'Sip slowly', { rel: eve(30), dosing: lsfDose, shop: SHOP.lsf }),
];

const allimaxDose = scale('cap', 'caps', 1, 0.5, 0.5);
const allimax = [
  d('allimax-am', '08:30', 'Allimax', '1 cap', 'antimicrobial', 'on', '15 min after Biocidin, still on an empty stomach', {
    rel: wake(60),
    dosing: allimaxDose,
    shop: SHOP.allimax,
  }),
  d('allimax-pm', '17:45', 'Allimax', '1 cap', 'antimicrobial', 'on', '15 min after Biocidin, still on an empty stomach', {
    rel: eve(45),
    dosing: allimaxDose,
    shop: SHOP.allimax,
  }),
];

const BSO_HOW =
  'Open the Allimax capsule into a shot glass, mix with a few drops of honey into a paste, stir in the black seed oil, add a splash of juice and give by oral syringe. 15 min after Biocidin.';
const bsoDose = scale('drop', 'drops', 10, 5, 5, { refHigh: 20 });
const allimaxBso = [
  d('allimax-am', '08:30', 'Allimax + black seed oil', '1 cap + 10–20 drops', 'antimicrobial', 'on', BSO_HOW, {
    rel: wake(60),
    dosing: allimaxDose,
    shop: SHOP.allimax,
  }),
  d('bso-am', '08:30', 'Black seed oil (mixed with the Allimax)', '10–20 drops', 'antimicrobial', 'on', 'Stirred into the Allimax paste above — one syringe.', {
    rel: wake(60),
    dosing: bsoDose,
    shop: SHOP.bso,
  }),
  d('allimax-pm', '17:45', 'Allimax + black seed oil', '1 cap + 10–20 drops', 'antimicrobial', 'on', BSO_HOW, {
    rel: eve(45),
    dosing: allimaxDose,
    shop: SHOP.allimax,
  }),
  d('bso-pm', '17:45', 'Black seed oil (mixed with the Allimax)', '10–20 drops', 'antimicrobial', 'on', 'Stirred into the Allimax paste above — one syringe.', {
    rel: eve(45),
    dosing: bsoDose,
    shop: SHOP.bso,
  }),
];

const bedtimeProbiotics = [
  d('smidge', '21:00', 'Smidge probiotic', '1 spoon', 'probiotic', 'daily', 'Bedtime, in cool food or drink. Every day — not pulsed.', {
    rel: bed(0),
    dosing: flat('spoon', 'spoons', 1, { step: 1, min: 1 }),
    shop: SHOP.smidge,
  }),
  d('culturelle', '21:00', 'Culturelle LGG', '1 packet', 'probiotic', 'daily', 'Bedtime, in cool food or drink. Every day — not pulsed.', {
    rel: bed(0),
    dosing: flat('packet', 'packets', 1, { step: 1, min: 1 }),
    shop: SHOP.lgg,
  }),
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
  name: 'Clostridia — Hybrid Pulse Protocol',
  shortName: 'Clostridia pulse',
  description:
    'Two continuous weeks (Biocidin titration + NAC, then Allimax), followed by a Woeller-style pulse: 1 day ON, 2 days OFF, with black seed oil added. Probiotics, binder and nutrition continue every day. Runs 8 to 12 weeks — you choose. Targets HPHPA and 4-cresol on organic acid testing.',
  lengthOptions: [8, 9, 10, 11, 12],
  defaultWeeks: 10,
  referenceWeightLb: 40,
  lengthNotes: {
    8: 'Shortest course. Ends with the week-8 organic acid (OAT) retest, the checkpoint the original plan uses.',
    10: 'The plan as originally written: retest at week 8, final assessment at week 10.',
    12: 'The full twelve weeks, for families who want to give clearing the Clostridia every chance. The pulse continues to week 12 with retest windows at weeks 8, 10 and 12.',
  },
  gear: [
    'Small plastic food/oral syringes (1–3 mL) for the Allimax + black seed oil mix',
    'Shot glass or small cup for mixing, and a small spoon',
    'Honey (never for babies under 12 months) and a little juice',
    'A 4 oz cup for the Biocidin LSF water',
    'A pill organizer or small containers to set up the day',
    'A phone alarm or this app’s reminders for the empty-stomach doses',
  ],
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
      summary: 'Biocidin titrated up to the full dose over the week, plus NAC twice daily. Biofilm disruption + glutathione foundation.',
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
      title: 'OAT retest — final assessment',
      detail: 'Normalizing → discuss taper and maintenance. Markers still high → discuss next steps (a longer course or prescription options) with your clinician.',
      lengths: [8],
    },
    {
      week: 8,
      title: 'OAT retest',
      detail:
        'Normalizing → discuss taper. HPHPA still >200 or 4-cresol persisting → continue the course or discuss prescription options (e.g. vancomycin) with your clinician.',
      lengths: [9, 10, 11, 12],
    },
    { week: 9, title: 'Final assessment', detail: 'Retest if not done at week 8. Plan maintenance.', lengths: [9] },
    { week: 10, title: 'Final assessment', detail: 'Retest if not done at week 8. Plan maintenance.', lengths: [10] },
    { week: 10, title: 'Optional second retest', detail: 'A good point to retest if week 8 was still high.', lengths: [11, 12] },
    { week: 11, title: 'Final assessment', detail: 'Retest if not done recently. Plan maintenance.', lengths: [11] },
    { week: 12, title: 'Final assessment', detail: 'Final retest. If markers have cleared, plan maintenance (probiotics) and taper antimicrobials with your clinician.', lengths: [12] },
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
