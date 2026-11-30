// Core data types for Buddy Tracker. Everything is stored on-device.

export type ISODate = string; // YYYY-MM-DD (local calendar day)
export type ISODateTime = string; // full ISO timestamp

export interface ChildProfile {
  name: string;
  birthDate?: ISODate;
  weightLb?: number;
  notes?: string;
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
  notes?: string;
}

export type StoolColor = 'brown' | 'yellow' | 'green' | 'black' | 'red' | 'pale' | 'other';
export type StoolSize = 'small' | 'medium' | 'large';
export type StoolFlag =
  | 'mucus'
  | 'undigested'
  | 'greasy'
  | 'foulOdor'
  | 'straining'
  | 'pain'
  | 'accident';

export interface BowelEntry {
  id: string;
  ts: ISODateTime;
  bristol: 1 | 2 | 3 | 4 | 5 | 6 | 7;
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
  source?: string;
  custom?: boolean;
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
  items: { name: string; ingredientId?: string; amount?: number; unit?: string }[];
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
  custom?: boolean;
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

export interface DoseItem {
  id: string;
  time: string; // "HH:MM" 24h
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
  milestones: { week: number; title: string; detail: string }[];
  labMarkers: LabMarker[];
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
  endedOn?: ISODate;
}

export interface LabResult {
  id: string;
  date: ISODate;
  values: Record<string, number>;
  notes?: string;
}
