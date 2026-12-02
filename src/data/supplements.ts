import { PLAY } from '../edition';
import { Supplement } from '../types';
import titration from './titration.generated.json';

// Titration tables are generated from the parent-compiled supplement guide
// (tools/gen_supps.py). Child-specific numbers were removed; weight-based
// ranges are recomputed from the profile weight in the app.

const WEIGHT_RULES: Record<string, Supplement['weightRule'] & { category: string }> = {
  'acetyl-l-carnitine-alcar': { minMgPerKg: 50, maxMgPerKg: 100, label: 'ALCAR per day', category: 'Mitochondrial' },
  'coq10-q-needs': { minMgPerKg: 10, maxMgPerKg: 10, label: 'ubiquinol per dose, twice daily', category: 'Mitochondrial' },
  pqq: { minMgPerKg: 0.2, maxMgPerKg: 0.3, label: 'PQQ per day', category: 'Mitochondrial' },
  'folinic-acid': { minMgPerKg: 0.5, maxMgPerKg: 2.0, label: 'Folinic acid per day (Rx)', category: 'Folate' },
};

const CATEGORY: Record<string, string> = {
  'bodybio-pc-phospholipids': 'Lipids & myelin',
  'bodybio-balance-oil': 'Lipids & myelin',
  'omega-3s-fish-oil': 'Lipids & myelin',
  prodromeglia: 'Lipids & myelin',
  's-acetyl-glutathione-sag': 'Antioxidant',
  butyrate: 'Gut',
  'smidge-probiotic': 'Gut',
  'spectrum-needs': 'Foundation',
};

/** Product changes since the guide was exported (the family's current brands). */
const PATCHES: Record<string, Partial<Supplement>> = {
  'coq10-q-needs': {
    name: 'CoQ10 — Ubiquinol (Jarrow QH-absorb)',
    product: 'Jarrow Formulas Ubiquinol QH-absorb, 100 mg softgels',
    serving: '1 softgel = 100 mg ubiquinol (Kaneka QH)',
    fromMultivitamin: '62.5 mg CoQ10 per scoop of Spectrum Needs (187.5 mg in 3 scoops)',
    tips: [
      'Ubiquinol is the reduced (active) form of CoQ10 and is better absorbed than ubiquinone',
      'Give with a meal that has some fat',
      'Target blood CoQ10 level: ≥3–4 mg/L',
      'Give the afternoon dose before 3 pm to avoid sleep issues',
      'Softgels can be pierced and squeezed into food; small particles inside are normal',
    ],
  },
  'omega-3s-fish-oil': {
    name: "Omega-3s — Barlean's Omega Swirl",
    product: "Barlean's Omega Swirl (citrus), optionally with Nordic Naturals DHA Xtra softgels",
    tips: [
      "Barlean's mixes well into smoothies (citrus flavor)",
      'Nordic Naturals DHA Xtra adds concentrated DHA — see its own entry',
      'Give with a meal that contains fat',
      'DHA is a structural fat in myelin and neuronal membranes',
    ],
  },
  prodromeglia: {
    name: 'ProdromeGlia Plasmalogens',
    serving: '1 softgel = 450 mg; 2 softgels = 900 mg (full adult serving)',
    targetRange: '1 softgel (450 mg) daily — whole softgels only',
    supplementalTarget: 'Whole softgels only. Add one softgel at a time, and only with your clinician.',
    titration: [
      { week: 1, am: '1 softgel every other day', pm: null, total: '1 softgel (450 mg) per dose, about 3–4 doses this week' },
      { week: 2, am: '1 softgel', pm: null, total: '1 softgel/day (450 mg) — usual target' },
      { week: 3, am: '1 softgel', pm: null, total: '1 softgel/day (450 mg)' },
      { week: 4, am: '1 softgel', pm: null, total: '1 softgel/day (450 mg) — maintenance' },
    ],
    watchFor: [
      'Bio-identical oil; usually very well tolerated',
      'Greasy stools — go back to every other day',
      'Make sure fat digestion is supported (lipase/bile) if stools are greasy',
    ],
    tips: [
      'Doses go up in whole softgels (1 → 2). The full adult serving is 2 softgels, so larger children are the ones who may need a second softgel',
      'Puncture the softgel and mix the contents into a smoothie or yogurt (mild oily taste)',
      'Give with food for best lipid absorption',
      'Synergistic with BodyBio PC for myelin repair',
      'Phase 2 supplement — start after mito stabilization',
    ],
  },
  'spectrum-needs': {
    name: 'Spectrum Needs',
    serving: '2 heaping scoops (4.4 g) = 1 label serving',
    tips: [
      'Weight-based dosing (Dr. Boles): 22–44 lb 3 scoops/day · 44–66 lb 4 · 66–88 lb 5 · 88–110 lb 6, split AM/PM',
      'Start at about half and ramp up over several days',
      'Mixes into smoothies — mild lemon or berry taste',
      'Contains no calcium beyond 15 mg/scoop by design; check calcium in Daily totals',
      'Folate is methylfolate + folinic acid (not folic acid)',
    ],
  },
};

/** Supplement → ingredient with its nutrient panel. */
const INGREDIENT_LINK: Record<string, string> = {
  'spectrum-needs': 'spectrum-needs',
  'coq10-q-needs': 'jarrow-ubiquinol',
  'omega-3s-fish-oil': 'barleans',
  'acetyl-l-carnitine-alcar': 'alcar',
  'bodybio-pc-phospholipids': 'bodybio-pc',
  'bodybio-balance-oil': 'balance-oil',
  butyrate: 'sunbutyrate',
  'vitamin-d3-k2': 'd3k2-drops',
  'methyl-b12': 'b12-drops',
  'calcium-citrate': 'calcium-citrate',
  pqq: 'pqq',
  'cdp-citicoline': 'cdp-choline',
  apigenin: 'apigenin',
  iodine: 'iodine',
  'nordic-dha-xtra': 'nordic-dha',
  'folinic-acid': 'folinic-acid-liquid',
  'skh-kids-mv-mf': 'skh-kids-mv-mf',
  'hydroxo-b12': 'hydroxo-b12',
  'choline-bitartrate': 'choline-bitartrate',
  zinc: 'zinc-gummy',
  'iron-gummy': 'iron-gummy',
  'copper-gummy': 'copper-gummy',
  'mg-glycinate-gummy': 'mg-glycinate-gummy',
  'mg-theanine-gummy': 'mg-theanine-gummy',
  'mg-threonate': 'magnesium-threonate',
};

const RATE_EDITABLE: Record<string, Supplement['unitMg']> = {
  'cdp-citicoline': { mg: 300, one: 'capsule', many: 'capsules' },
  apigenin: { mg: 75, one: 'capsule', many: 'capsules' },
};
/** Adult daily dose for Clark's rule = the label serving (1 capsule). */
const CLARK_ADULT_MG: Record<string, number> = { 'cdp-citicoline': 300, apigenin: 75 };

const fromGuide: Supplement[] = (titration as Supplement[]).map((s) => {
  const rule = WEIGHT_RULES[s.id];
  return {
    ...s,
    ...PATCHES[s.id],
    category: rule?.category ?? CATEGORY[s.id] ?? 'Other',
    weightRule: rule ? { minMgPerKg: rule.minMgPerKg, maxMgPerKg: rule.maxMgPerKg, label: rule.label } : undefined,
  };
});

const simple = (
  id: string,
  name: string,
  category: string,
  product: string,
  serving: string,
  notes: string[],
  watchFor: string[] = [],
): Supplement => ({
  id,
  name,
  category,
  product,
  serving,
  titration: [],
  watchFor,
  tips: notes,
});

const extras: Supplement[] = [
  simple('vitamin-d3-k2', 'Vitamin D3 + K2', 'Foundation', 'Seeking Health D3 + K2 drops', '1 drop = 500 IU D3 + 50 mcg K2', [
    'Split AM/PM if giving several drops',
    'Ask for a 25-OH vitamin D blood level to guide dosing',
  ]),
  simple('methyl-b12', 'Vitamin B12 (methylcobalamin)', 'Folate', 'Pure Encapsulations liquid', '1 drop ≈ 250 mcg', [
    'Activated form of B12',
    'Some protocols prefer adenosyl/hydroxy B12 to limit methyl-donor load — discuss with your practitioner',
  ]),
  simple('calcium-citrate', 'Calcium citrate', 'Foundation', 'NOW Calcium Citrate powder', 'per label', [
    'Give at least 2 hours apart from iron',
    'Some multivitamins leave calcium out on purpose — check totals in the Smoothie tab',
  ]),
  simple('zinc', 'Zinc', 'Minerals', 'Zinc citrate gummies', 'per label', [
    'Give apart from iron and copper',
    'Count zinc already in the multivitamin before adding more',
  ]),
  simple('l-carnosine', 'L-Carnosine', 'Neuro support', 'Powder or capsule', '200–400 mg', ['Titrate up slowly']),
  simple('lions-mane', "Lion's Mane", 'Neuro support', 'Whole-biomass tablets', 'per label', []),
  simple('sulforaphane', 'Sulforaphane (Avmacol)', 'Neuro support', 'Avmacol', 'per label', ['Studied in ASD (Singh et al., 2014)']),
  simple('taurine', 'Taurine', 'Neuro support', 'Powder', 'per label', ['Also supports bile acids for fat absorption']),
  simple('r5p', 'Riboflavin-5-phosphate (R5P)', 'Mitochondrial', 'Capsule or powder', 'per label', [
    'Activated B2; often guided by organic acid test results',
  ]),
  simple('nac', 'N-Acetyl Cysteine (NAC)', 'Gut', 'NAC capsule/powder', 'per protocol', [
    'Biofilm disruption + glutathione precursor',
    'Usually given on an empty stomach',
  ]),
  simple(
    'biocidin',
    'Biocidin (liquid / LSF)',
    'Antimicrobial',
    'Bio-Botanical Research',
    'drops / pumps per protocol',
    ['Hide the taste: a dollop of honey on a spoon with the drops on top', 'Keep binders 2+ hours away'],
    ['Die-off: irritability, rash, fatigue, loose stools'],
  ),
  simple(
    'allimax',
    'Allimax (allicin)',
    'Antimicrobial',
    'Allimax capsules',
    '1 capsule per dose',
    ['Open the capsule and mix with a little honey into a paste, then a splash of juice; give by oral syringe'],
    ['Garlic breath, stomach upset'],
  ),
  simple('black-seed-oil', 'Black seed oil (thymoquinone)', 'Antimicrobial', 'Nigella sativa oil', '10–20 drops per dose', [
    'Mixes well into the Allimax honey paste',
    'Start low (~10 drops) and work up',
  ]),
  simple('neem', 'Neem Plus', 'Antimicrobial', 'Neem Plus', 'per label', [
    'Very bitter — hard to hide for kids; one family swapped it for black seed oil',
  ]),
  simple(
    'gi-detox',
    'GI Detox+ (binder)',
    'Binder',
    'Biocidin Botanicals GI Detox+',
    '½–1 capsule',
    ['Give 2+ hours away from antimicrobials, supplements and medicines'],
    ['Constipation — increase fluids'],
  ),
  simple('s-boulardii', 'Saccharomyces boulardii', 'Gut', 'S. boulardii', '250 mg', [
    'Beneficial yeast — survives antimicrobials, so it can run through the whole protocol',
  ]),
  simple('culturelle-lgg', 'Culturelle (L. rhamnosus GG)', 'Gut', 'Culturelle Kids', '1 packet', ['Give in cool (not hot) food or drink']),
  simple(
    'nordic-dha-xtra',
    'Nordic Naturals DHA Xtra',
    'Lipids & myelin',
    'Nordic Naturals DHA Xtra softgels',
    '2 softgels = 410 mg EPA + 960 mg DHA (1,660 mg total omega-3s)',
    [
      'Serving size on the label is 2 softgels (45 servings per bottle) — 1 softgel = 205 mg EPA + 480 mg DHA',
      'Softgels can be pierced and squeezed into a smoothie',
      'Freezing softgels can reduce fishy burps',
      'There is no RDA for EPA or DHA — Daily totals just adds them up',
    ],
  ),
  simple('cdp-citicoline', 'CDP-choline (citicoline)', 'Neuro support', 'CDP Choline (Citicoline) 300 mg capsules', '1 capsule = 300 mg (60 per bottle)', [
    'No set pediatric dose, so it is dosed with Clark’s rule: your child’s weight ÷ 150 lb × the adult dose (the label serving, which you can change)',
    'Open the capsule and mix the powder into a smoothie for part-capsule doses',
    'About 20% of citicoline is choline — it counts toward the choline RDA/UL in Daily totals, together with Spectrum Needs and BodyBio PC',
    'The label suggests the morning; late doses can interfere with sleep for some children',
  ], ['Headache, stomach upset, loose stools or trouble sleeping (reduce or move earlier)']),
  simple('apigenin', 'Apigenin', 'Neuro support', 'Apigenin 75 mg vegetarian capsules (Renue By Science)', '1 capsule = 75 mg (90 per bottle)', [
    'No set pediatric dose, so it is dosed with Clark’s rule: your child’s weight ÷ 150 lb × the adult dose (the label serving, which you can change)',
    'No RDA or UL exists for apigenin, so there is no age/weight reference to compare against — the app only shows the amount',
    'Open the capsule and mix the powder into food for part-capsule doses',
  ], ['Drowsiness or morning grogginess (reduce or stop)']),
  simple('iodine', 'Iodine', 'Minerals', 'Nascent iodine drops (Liquid Health Organics)', '4 drops = 250 mcg, so 1 drop = 62.5 mcg', [
    'Spectrum Needs already supplies 25 mcg iodine per scoop — Daily totals counts all sources against the RDA and upper limit for your child’s age',
    'One drop is already about half the RDA for ages 1–3 (90 mcg) at 62.5 mcg — check Daily totals before adding drops',
    'Iodine affects the thyroid in both directions (too little and too much). Check thyroid labs with your clinician before going above the RDA',
  ], ['Thyroid symptoms, rash or metallic taste (stop and call your clinician)']),
  simple('skh-kids-mv-mf', 'Seeking Health Kids MV Chewable MF', 'Foundation', 'Seeking Health Kids Multivitamin Chewable MF (60 tablets)', 'Label serving = 2 tablets; many families give 1', [
    'Methyl-free: contains folinic acid and hydroxo/adenosyl B12, not methylfolate or methyl-B12 — used when a clinician advises limiting methyl donors',
    'For ages 1–3 the brand suggests ½ tablet; ages 4+ 1–2 tablets with breakfast',
    'Not within about 5 hours of bedtime (can disturb sleep)',
    'Counts toward iron, zinc, copper, selenium, iodine, vitamin A and D in Daily totals',
  ]),
  simple('hydroxo-b12', 'Vitamin B12 (hydroxocobalamin)', 'Folate', 'Hydroxocobalamin drops', '10 drops ≈ 500 mcg (check your bottle)', [
    'A non-methyl form of B12: the body adds the methyl group only as it needs it',
    'High folate use needs enough B12 alongside it',
  ]),
  simple('choline-bitartrate', 'Choline bitartrate', 'Neuro support', 'Choline bitartrate powder', '300 mg ≈ 120 mg choline', [
    'Choline donates methyl groups, so some protocols keep it near the adequate intake instead of higher',
    'Counts toward the choline RDA/UL in Daily totals with CDP-choline and BodyBio PC',
  ]),
  simple('iron-gummy', 'Iron bisglycinate gummy', 'Minerals', 'Iron bisglycinate gummies', 'per label', [
    'Give only when labs (ferritin, transferrin saturation) call for it',
    'Keep 2+ hours from calcium and zinc',
    'Check Daily totals — iron has a tolerable upper limit',
  ], ['Constipation, dark stools, stomach upset']),
  simple('copper-gummy', 'Copper gummy', 'Minerals', 'Copper gummies', 'per label', [
    'Zinc and copper compete for absorption — keep them balanced (zinc : copper around 10 : 1 is often used)',
    'Some families use extra copper during the Clostridia protocol when dopamine looks low (HPHPA-type clostridia lower dopamine)',
  ]),
  simple('mg-glycinate-gummy', 'Magnesium glycinate gummies', 'Minerals', 'Magnesium glycinate gummies', '25 mg per gummy', [
    'Calming; often given with dinner or in the evening',
    'Counts toward the supplemental magnesium limit in Daily totals',
  ]),
  simple('mg-theanine-gummy', 'Magnesium L-theanine gummies (night)', 'Minerals', 'Magnesium L-theanine gummies', 'per label', [
    'Good at night for winding down',
    'Magnesium L-threonate is the daytime form for the smoothie',
  ]),
  simple('mg-threonate', 'Magnesium L-threonate (daytime)', 'Minerals', 'Magtein / magnesium L-threonate capsules', 'per label', [
    'Reaches the brain; give in the morning smoothie or with the afternoon meal',
    'Often a different form than the bedtime magnesium',
  ]),
  simple('nac-gummy', 'NAC gummies', 'Gut', 'NAC gummies', 'per label', [
    'Gummies are easier than powder for most kids; the Clostridia protocol can count NAC doses in gummies',
    'Usually given on an empty stomach',
  ]),
  simple('accentrate', 'LPC-DHA/EPA (Accentrate)', 'Lipids & myelin', 'Accentrate', 'per label', [
    'Lysophosphatidylcholine form of omega-3 (uses the Mfsd2a transporter)',
  ]),
];

/**
 * Play edition: the library only identifies products. Serving suggestions, titration tables, target ranges,
 * "watch for" and tips are removed, and the parent types in whatever their clinician directs.
 */
const trackerOnly = (x: Supplement): Supplement => ({
  ...x,
  serving: null,
  targetRange: null,
  fromMultivitamin: null,
  supplementalTarget: null,
  titration: [],
  watchFor: [],
  tips: [],
  weightRule: undefined,
  rateEditable: false,
  clarkAdultMg: undefined,
});

export const DEFAULT_SUPPLEMENTS: Supplement[] = [...fromGuide, ...extras]
  .map((s) => (RATE_EDITABLE[s.id] ? { ...s, rateEditable: true, unitMg: RATE_EDITABLE[s.id], clarkAdultMg: CLARK_ADULT_MG[s.id] } : s))
  .map((s) => (INGREDIENT_LINK[s.id] ? { ...s, ingredientId: INGREDIENT_LINK[s.id] } : s))
  .map((s) => (PLAY ? trackerOnly(s) : s))
  .sort((a, b) => a.name.localeCompare(b.name));
