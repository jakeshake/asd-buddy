// Core data types for ASD Buddy. Everything is stored on-device.

export type ISODate = string; // YYYY-MM-DD (local calendar day)
export type ISODateTime = string; // full ISO timestamp

export interface ChildProfile {
  name: string;
  birthDate?: ISODate;
  /** used for DRI values from age 9 */
  sex?: 'male' | 'female';
  weightLb?: number;
  /** nightly sleep goal in hours */
  sleepGoalH?: number;
  /** daily drink goal in fl oz (e.g. from a clinician); otherwise set by age */
  fluidGoalOz?: number;
  notes?: string;
  /** a clinician advised limiting methyl donors (shows the methyl-load warnings) */
  limitMethyl?: boolean;
}

export interface SleepEntry {
  id: string;
  night: ISODate; // the evening the night started
  bedtime: ISODateTime;
  wakeTime: ISODateTime;
  wakings: number;
  minutesAwake: number;
  napMinutes?: number;
  quality: 1 | 2 | 3 | 4 | 5;
  notes?: string;
}

export interface VitalsEntry {
  id: string;
  ts: ISODateTime;
  weightLb?: number;
  heightIn?: number;
  tempF?: number;
  heartRate?: number;
  spo2?: number;
  systolic?: number;
  diastolic?: number;
  waterOz?: number;
  /** how cooperative the child was during the reading */
  compliance?: 'full' | 'partial' | 'none';
  notes?: string;
}

/** A drink of plain water. Other drinks are logged as food so they also count toward gut load. */
export interface FluidEntry {
  id: string;
  ts: ISODateTime;
  oz: number;
}

export type StoolColor = 'brown' | 'yellow' | 'green' | 'black' | 'red' | 'pale' | 'other';
export type StoolSize = 'small' | 'medium' | 'large';
export type StoolFlag = 'mucus' | 'undigested' | 'greasy' | 'foulOdor' | 'straining' | 'pain' | 'accident';

export type Bristol = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface BowelEntry {
  id: string;
  ts: ISODateTime;
  /** 'leak' = wet fart / small liquid leak without a full stool. Missing = 'stool'. */
  kind?: 'stool' | 'leak';
  /** leak severity 1 (barely) – 5 (large) */
  severity?: number;
  bristol: Bristol;
  color: StoolColor;
  size: StoolSize;
  flags: StoolFlag[];
  notes?: string;
}

export type CheckInTag =
  | 'irritable'
  | 'hyperactive'
  | 'stimming'
  | 'meltdown'
  | 'aggression'
  | 'lethargic'
  | 'redEars'
  | 'rash'
  | 'bloating'
  | 'gas'
  | 'refusedFood'
  | 'dieOff'
  | 'newWords'
  | 'goodFocus'
  | 'calm';

export interface CheckInEntry {
  id: string;
  date: ISODate;
  mood: 1 | 2 | 3 | 4 | 5;
  tags: CheckInTag[];
  notes?: string;
}

/** Nutrient amounts keyed by nutrient id (see data/nutrients.ts). */
export type NutrientMap = Partial<Record<string, number>>;

export interface Ingredient {
  id: string;
  name: string;
  kind: 'food' | 'supplement';
  /** unit the amount is expressed in, e.g. "g", "scoop", "drop", "softgel" */
  unit: string;
  /** nutrients per 1 unit (per 1 g for foods) */
  perUnit: NutrientMap;
  /** handy presets, e.g. { label: "1 medium", amount: 118 } */
  portions?: { label: string; amount: number }[];
  /** gut-load score for one standard portion (the first preset) and when it tends to act */
  gi?: GiProfile;
  /** food-log category, e.g. "Fruit" */
  category?: string;
  /** rough fibre (g) and drinkable fluid (fl oz) in one standard portion */
  fiberG?: number;
  fluidOz?: number;
  /** low-fibre, processed, meat or dairy food that can firm stools */
  binding?: boolean;
  source?: string;
  custom?: boolean;
  /** a built-in item the parent changed (kept when the library updates) */
  edited?: boolean;
}

export interface GiProfile {
  /** points per standard portion (0 = gentle, ~10 = very likely to loosen stools) */
  points: number;
  /** hours after eating when the effect window opens / closes */
  onsetH: number;
  endH: number;
  /** true when the score is a built-in estimate the parent hasn't adjusted */
  estimate?: boolean;
}

export interface RecipeItem {
  ingredientId: string;
  amount: number;
}

export interface Recipe {
  id: string;
  name: string;
  items: RecipeItem[];
}

export interface IntakeEntry {
  id: string;
  ts: ISODateTime;
  label: string; // "Morning smoothie", "Lunch"...
  /** portion = multiple of the ingredient's standard portion (used for gut load) */
  items: { name: string; ingredientId?: string; amount?: number; unit?: string; portion?: number }[];
  nutrients: NutrientMap;
  notes?: string;
}

// ---------- Supplements ----------

export interface TitrationWeek {
  week: number;
  am: string | null;
  pm: string | null;
  total: string | null;
  mgPerKgPerDay?: number;
}

export interface Supplement {
  id: string;
  /** ingredient with this product's nutrient panel (for daily totals) */
  ingredientId?: string;
  name: string;
  product?: string | null;
  serving?: string | null;
  targetRange?: string | null;
  fromMultivitamin?: string | null;
  supplementalTarget?: string | null;
  titration: TitrationWeek[];
  watchFor: string[];
  tips: string[];
  category?: string;
  /** optional weight-based range used to compute per-child amounts */
  weightRule?: { minMgPerKg: number; maxMgPerKg: number; label?: string };
  /** dosed with Clark's rule (child weight ÷ 150 lb × adult dose) — shows the calculator */
  rateEditable?: boolean;
  /** adult daily dose in mg that Clark's rule scales (defaults to the label serving; the parent can change it) */
  clarkAdultMg?: number;
  /** size of one capsule/tablet in mg, to turn an amount into capsules */
  unitMg?: { mg: number; one: string; many: string };
  custom?: boolean;
  /** a built-in item the parent changed (kept when the library updates) */
  edited?: boolean;
}

export interface RegimenItem {
  supplementId: string;
  startDate: ISODate;
  active: boolean;
  /** user-set dose text if not following the titration table */
  doseOverride?: string;
}

// ---------- Protocols ----------

export type DoseCategory = 'antimicrobial' | 'binder' | 'probiotic' | 'nutrition' | 'support';

/** How a dose is worked out for a particular child. The numbers are for the reference child and are scaled by body weight. */
export interface DoseScale {
  /** singular unit label, e.g. "drop", "cap", "mg" */
  unit: string;
  plural?: string;
  /** amount (or low end of a range) for the reference child at the full dose */
  ref: number;
  /** high end of a range */
  refHigh?: number;
  /** 'weight' = scale by body weight from the reference child; 'flat' = same for every child */
  scale: 'weight' | 'flat';
  /** round to this step (e.g. 1 drop, 0.5 cap, 50 mg) */
  step: number;
  /** smallest practical amount */
  min: number;
  /** text added after the amount, e.g. " in 4 oz water" */
  suffix?: string;
  /** fraction of the full dose by day of phase (titration) */
  ramp?: { fromDay: number; fraction: number }[];
}

/** Daily time anchors the schedule is built around (HH:MM, 24 h). */
export interface ScheduleAnchors {
  /** when the child wakes up — morning empty-stomach doses start here */
  wake: string;
  /** when the evening empty-stomach doses start (at least 2 h after the last snack, before dinner) */
  eve: string;
  /** bedtime */
  bed: string;
}

export interface DoseItem {
  id: string;
  time: string; // "HH:MM" 24h — default time (for the default anchors)
  /** time relative to one of the daily anchors; when set it replaces `time` */
  rel?: { anchor: 'wake' | 'eve' | 'bed'; min: number };
  /** weight-scaled dose; when set it replaces `amount` / `titration` */
  dosing?: DoseScale;
  /** shopping-list key and product description */
  shop?: { key: string; name: string; product: string };
  name: string;
  amount: string;
  instructions?: string;
  category: DoseCategory;
  /** In pulse phases: 'on' = only ON days, 'daily' = every day. Continuous phases ignore this. */
  schedule: 'on' | 'daily';
  /** Optional day-based titration within the phase (1-based day of phase). */
  titration?: { fromDay: number; amount: string }[];
}

export interface ProtocolPhase {
  id: string;
  label: string; // "A"
  name: string;
  startWeek: number;
  endWeek: number;
  mode: 'continuous' | 'pulse';
  pulse?: { on: number; off: number };
  summary: string;
  doses: DoseItem[];
}

export interface LabMarker {
  key: string;
  name: string;
  unit: string;
  /** values above this are flagged */
  flagAbove?: number;
  note?: string;
}

export interface ProtocolTemplate {
  id: string;
  name: string;
  shortName: string;
  description: string;
  caution: string;
  phases: ProtocolPhase[];
  spacingRules: string[];
  administrationNotes: string[];
  milestones: { week: number; title: string; detail: string; /** only show for these protocol lengths (weeks) */ lengths?: number[] }[];
  labMarkers: LabMarker[];
  /** protocol lengths (weeks) the family can choose from */
  lengthOptions?: number[];
  defaultWeeks?: number;
  /** what each length means, shown when choosing */
  lengthNotes?: Record<number, string>;
  /** equipment and supplies that are not supplements */
  gear?: string[];
  /** the reference child the doses were written for */
  referenceWeightLb?: number;
}

export interface ProtocolRun {
  id: string;
  templateId: string;
  startDate: ISODate;
  /** manual ON/OFF overrides per date */
  overrides: Record<ISODate, 'on' | 'off'>;
  /** checked doses per date -> doseId -> ISO time checked */
  checks: Record<ISODate, Record<string, ISODateTime>>;
  remindersEnabled: boolean;
  /** notify this many minutes before each dose (default 0) */
  leadMin?: number;
  /** protocol length in weeks (defaults to the template's default) */
  weeks?: number;
  /** daily time anchors (defaults to wake 07:30, evening 17:00, bed 21:00) */
  anchors?: ScheduleAnchors;
  endedOn?: ISODate;
}

export interface LabResult {
  id: string;
  date: ISODate;
  values: Record<string, number>;
  notes?: string;
}

// ---------- Milestones ----------

export type MilestoneState = 'emerging' | 'mastered';

export interface MilestoneProgress {
  status: MilestoneState;
  /** day it was last changed */
  since: ISODate;
}

export interface MilestoneEvent {
  id: string;
  itemId: string;
  /** null = cleared */
  status: MilestoneState | null;
  date: ISODate;
}

export interface MilestoneNote {
  id: string;
  /** any day in the week the note is for */
  date: ISODate;
  wins?: string;
  support?: string;
  behaviors?: string;
  questions?: string;
}
