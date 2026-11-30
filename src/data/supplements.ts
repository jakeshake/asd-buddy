import { Supplement } from '../types';
import titration from './titration.generated.json';

// Titration tables are generated from the parent-compiled supplement guide
// (tools/gen_supps.py). Child-specific numbers were removed; weight-based
// ranges are recomputed from the profile weight in the app.

const WEIGHT_RULES: Record<string, Supplement['weightRule'] & { category: string }> = {
  'acetyl-l-carnitine-alcar': { minMgPerKg: 50, maxMgPerKg: 100, label: 'ALCAR per day', category: 'Mitochondrial' },
  'coq10-q-needs': { minMgPerKg: 10, maxMgPerKg: 10, label: 'CoQ10 per dose (×2 daily)', category: 'Mitochondrial' },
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

const fromGuide: Supplement[] = (titration as Supplement[]).map((s) => {
  const rule = WEIGHT_RULES[s.id];
  return {
    ...s,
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
  simple('zinc', 'Zinc', 'Minerals', 'Zinc citrate', 'per label', [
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
  simple('accentrate', 'LPC-DHA/EPA (Accentrate)', 'Lipids & myelin', 'Accentrate', 'per label', [
    'Lysophosphatidylcholine form of omega-3 (uses the Mfsd2a transporter)',
  ]),
];

export const DEFAULT_SUPPLEMENTS: Supplement[] = [...fromGuide, ...extras].sort((a, b) => a.name.localeCompare(b.name));
