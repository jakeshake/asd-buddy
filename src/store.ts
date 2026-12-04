import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { DEFAULT_INGREDIENTS } from './data/ingredients';
import { PROTOCOL_TEMPLATES } from './data/protocols';
import { DEFAULT_SUPPLEMENTS } from './data/supplements';
import { toISODate, uid } from './lib/dates';
import { runTemplate } from './lib/protocolEngine';
import { storage } from './lib/storage';
import {
  BowelEntry,
  CheckInEntry,
  FluidEntry,
  MilestoneEvent,
  MilestoneNote,
  MilestoneProgress,
  MilestoneState,
  ChildProfile,
  Ingredient,
  IntakeEntry,
  ISODate,
  LabResult,
  ProtocolRun,
  ProtocolTemplate,
  Recipe,
  RecipeItem,
  RegimenItem,
  SleepEntry,
  Supplement,
  VitalsEntry,
} from './types';

export interface DataState {
  schemaVersion: number;
  disclaimerAccepted: boolean;
  profile: ChildProfile;
  sleep: SleepEntry[];
  vitals: VitalsEntry[];
  bowel: BowelEntry[];
  checkIns: CheckInEntry[];
  intake: IntakeEntry[];
  /** plain water drinks */
  fluids: FluidEntry[];
  /** ids of the foods this child eats (the short menu in the food log) */
  myFoods: string[];
  ingredients: Ingredient[];
  recipes: Recipe[];
  supplements: Supplement[];
  regimen: RegimenItem[];
  /** regimen dose checks: date -> "supplementId:am|pm" -> ISO time */
  regimenChecks: Record<ISODate, Record<string, string>>;
  templates: ProtocolTemplate[];
  runs: ProtocolRun[];
  activeRunId?: string;
  labs: LabResult[];
  /** supplements given every day outside of logged smoothies (ingredient + units per day) */
  dailyStack: RecipeItem[];
  /** saved smoothies counted in the "planned day" totals */
  dailyRecipeIds: string[];
  /** version of the built-in library this data was last refreshed with */
  libraryVersion?: number;
  /** milestone tracker: item id -> status */
  milestones: Record<string, MilestoneProgress>;
  milestoneLog: MilestoneEvent[];
  milestoneNotes: MilestoneNote[];
  /** "YYYY-MM" -> focus areas written for that month's review */
  milestoneFocus: Record<string, string>;
  /** folinic acid calculator: start date, chosen mg/kg/day, drop strength and which doses were given */
  folinic: FolinicPlan;
}

export interface FolinicPlan {
  startDate?: ISODate;
  mgPerKg: number;
  mcgPerDrop: number;
  /** "YYYY-MM-DD:am|pm" -> ISO time given */
  given: Record<string, string>;
}

type Collection = 'sleep' | 'vitals' | 'bowel' | 'checkIns' | 'intake' | 'recipes' | 'labs' | 'ingredients' | 'supplements' | 'milestoneNotes' | 'fluids';
type ItemOf<K extends Collection> = DataState[K] extends (infer T)[] ? T : never;

interface Actions {
  acceptDisclaimer: () => void;
  setProfile: (p: Partial<ChildProfile>) => void;
  upsert: <K extends Collection>(key: K, item: ItemOf<K>) => void;
  remove: (key: Collection, id: string) => void;
  setRegimen: (item: RegimenItem) => void;
  removeRegimen: (supplementId: string) => void;
  toggleRegimenCheck: (date: ISODate, key: string) => void;
  startRun: (templateId: string, startDate: ISODate, opts?: Partial<Pick<ProtocolRun, 'weeks' | 'anchors' | 'leadMin'>>) => string;
  setDoseTime: (runId: string, date: ISODate, doseId: string, iso: string) => void;
  updateRun: (id: string, patch: Partial<ProtocolRun>) => void;
  endRun: (id: string) => void;
  toggleDose: (runId: string, date: ISODate, doseId: string) => void;
  setOverride: (runId: string, date: ISODate, value: 'on' | 'off' | null) => void;
  setDailyStack: (items: RecipeItem[]) => void;
  setDailyRecipeIds: (ids: string[]) => void;
  replaceAll: (data: DataState) => void;
  resetLibrary: () => void;
  setMyFood: (ids: string[], on: boolean) => void;
  setMilestone: (itemId: string, status: MilestoneState | null) => void;
  setMilestoneFocus: (month: string, text: string) => void;
  setFolinic: (patch: Partial<FolinicPlan>) => void;
  markFolinic: (key: string, at?: string) => void;
}

export const SCHEMA_VERSION = 1;

export const initialData = (): DataState => ({
  schemaVersion: SCHEMA_VERSION,
  disclaimerAccepted: false,
  profile: { name: '' },
  sleep: [],
  vitals: [],
  bowel: [],
  checkIns: [],
  intake: [],
  fluids: [],
  myFoods: [],
  ingredients: DEFAULT_INGREDIENTS,
  recipes: [],
  supplements: DEFAULT_SUPPLEMENTS,
  regimen: [],
  regimenChecks: {},
  templates: PROTOCOL_TEMPLATES,
  runs: [],
  labs: [],
  dailyStack: [],
  dailyRecipeIds: [],
  libraryVersion: LIBRARY_VERSION,
  milestones: {},
  milestoneLog: [],
  milestoneNotes: [],
  milestoneFocus: {},
  folinic: { mgPerKg: 1, mcgPerDrop: 400, given: {} },
});

/** Add any built-in library items that are missing (new app versions ship more). */
/** Bump when built-in library items change; unedited built-ins are then refreshed on load. */
export const LIBRARY_VERSION = 7;

/** Built-in ingredient ids that were replaced: old id -> new id. */
const RENAMED_INGREDIENTS: Record<string, string> = { qneeds: 'jarrow-ubiquinol', 'nordic-dha-adult': 'nordic-dha' };
/** Built-in supplement ids that were replaced: old id -> new id. */
const RENAMED_SUPPLEMENTS: Record<string, string> = { 'nordic-dha-adult': 'nordic-dha-xtra' };

/** Add missing built-ins, refresh unedited built-ins after a library update, and migrate renamed ids. */
export function withDefaults(d: DataState): DataState {
  const refresh = ((d.libraryVersion ?? 1) as number) < LIBRARY_VERSION;
  const merge = <T extends { id: string; custom?: boolean; edited?: boolean }>(
    have: T[],
    defaults: T[],
    renamed: Record<string, string> = {},
  ) => {
    const defById = new Map(defaults.map((x) => [x.id, x]));
    const kept = have
      .filter((x) => !(refresh && renamed[x.id] && !x.custom && !x.edited))
      .map((x) => (refresh && !x.custom && !x.edited && defById.has(x.id) ? defById.get(x.id)! : x));
    const ids = new Set(kept.map((x) => x.id));
    return [...kept, ...defaults.filter((x) => !ids.has(x.id))];
  };
  const remap = (id: string) => (refresh ? (RENAMED_INGREDIENTS[id] ?? id) : id);
  const base = { ...initialData(), ...d };
  return {
    ...base,
    libraryVersion: LIBRARY_VERSION,
    ingredients: merge(d.ingredients ?? [], DEFAULT_INGREDIENTS, RENAMED_INGREDIENTS).map((i) => {
      // older backups and edited built-ins: fill in estimates added since, without overwriting the parent's
      const def = DEFAULT_INGREDIENTS.find((x) => x.id === i.id);
      if (!def) return i;
      const add: Partial<typeof i> = {};
      if (!i.gi && def.gi) Object.assign(add, { gi: def.gi, category: i.category ?? def.category });
      for (const k of ['fiberG', 'fluidOz', 'binding'] as const)
        if (i.edited && i[k] === undefined && def[k] !== undefined) Object.assign(add, { [k]: def[k] });
      return Object.keys(add).length ? { ...i, ...add } : i;
    }),
    supplements: merge(d.supplements ?? [], DEFAULT_SUPPLEMENTS, RENAMED_SUPPLEMENTS),
    regimen: (base.regimen ?? []).map((r) => (refresh && RENAMED_SUPPLEMENTS[r.supplementId] ? { ...r, supplementId: RENAMED_SUPPLEMENTS[r.supplementId] } : r)),
    templates: merge(d.templates ?? [], PROTOCOL_TEMPLATES),
    recipes: base.recipes.map((r) => ({ ...r, items: r.items.map((it) => ({ ...it, ingredientId: remap(it.ingredientId) })) })),
    dailyStack: base.dailyStack.map((it) => ({ ...it, ingredientId: remap(it.ingredientId) })),
    intake: base.intake.map((e) => ({
      ...e,
      items: e.items.map((it) => (it.ingredientId ? { ...it, ingredientId: remap(it.ingredientId) } : it)),
    })),
  };
}

export const useStore = create<DataState & Actions & { hydrated: boolean }>()(
  persist(
    (set, get) => ({
      ...initialData(),
      hydrated: false,
      acceptDisclaimer: () => set({ disclaimerAccepted: true }),
      setProfile: (p) => set({ profile: { ...get().profile, ...p } }),
      upsert: (key, item) => {
        const list = get()[key] as { id: string }[];
        const idx = list.findIndex((x) => x.id === (item as { id: string }).id);
        const next = idx >= 0 ? list.map((x, i) => (i === idx ? item : x)) : [item, ...list];
        set({ [key]: next } as Partial<DataState>);
      },
      remove: (key, id) => {
        const list = get()[key] as { id: string }[];
        set({ [key]: list.filter((x) => x.id !== id) } as Partial<DataState>);
      },
      setRegimen: (item) => {
        const rest = get().regimen.filter((r) => r.supplementId !== item.supplementId);
        set({ regimen: [...rest, item] });
      },
      removeRegimen: (supplementId) => set({ regimen: get().regimen.filter((r) => r.supplementId !== supplementId) }),
      toggleRegimenCheck: (date, key) => {
        const day = { ...(get().regimenChecks[date] ?? {}) };
        if (day[key]) delete day[key];
        else day[key] = new Date().toISOString();
        set({ regimenChecks: { ...get().regimenChecks, [date]: day } });
      },
      startRun: (templateId, startDate, opts) => {
        const run: ProtocolRun = { id: uid(), templateId, startDate, overrides: {}, checks: {}, remindersEnabled: false, ...opts };
        set({ runs: [run, ...get().runs], activeRunId: run.id });
        return run.id;
      },
      updateRun: (id, patch) => set({ runs: get().runs.map((r) => (r.id === id ? { ...r, ...patch } : r)) }),
      endRun: (id) => {
        get().updateRun(id, { endedOn: toISODate(), remindersEnabled: false });
        if (get().activeRunId === id) set({ activeRunId: undefined });
      },
      toggleDose: (runId, date, doseId) => {
        const run = get().runs.find((r) => r.id === runId);
        if (!run) return;
        const day = { ...(run.checks[date] ?? {}) };
        if (day[doseId]) delete day[doseId];
        else day[doseId] = new Date().toISOString();
        get().updateRun(runId, { checks: { ...run.checks, [date]: day } });
      },
      setDoseTime: (runId, date, doseId, iso) => {
        const run = get().runs.find((r) => r.id === runId);
        if (!run) return;
        get().updateRun(runId, { checks: { ...run.checks, [date]: { ...(run.checks[date] ?? {}), [doseId]: iso } } });
      },
      setOverride: (runId, date, value) => {
        const run = get().runs.find((r) => r.id === runId);
        if (!run) return;
        const overrides = { ...run.overrides };
        if (value) overrides[date] = value;
        else delete overrides[date];
        get().updateRun(runId, { overrides });
      },
      setMilestone: (itemId, status) => {
        const date = toISODate();
        const milestones = { ...get().milestones };
        if (status) milestones[itemId] = { status, since: date };
        else delete milestones[itemId];
        set({ milestones, milestoneLog: [...get().milestoneLog, { id: uid(), itemId, status, date }] });
      },
      setMilestoneFocus: (month, text) => set({ milestoneFocus: { ...get().milestoneFocus, [month]: text } }),
      setFolinic: (patch) => set({ folinic: { ...get().folinic, ...patch } }),
      markFolinic: (key, at) => {
        const given = { ...get().folinic.given };
        if (at) given[key] = at;
        else delete given[key];
        set({ folinic: { ...get().folinic, given } });
      },
      setMyFood: (ids, on) => {
        const rest = get().myFoods.filter((x) => !ids.includes(x));
        set({ myFoods: on ? [...rest, ...ids] : rest });
      },
      setDailyStack: (items) => set({ dailyStack: items }),
      setDailyRecipeIds: (ids) => set({ dailyRecipeIds: ids }),
      replaceAll: (data) => set({ ...withDefaults(data), schemaVersion: SCHEMA_VERSION }),
      resetLibrary: () => set({ ingredients: DEFAULT_INGREDIENTS, supplements: DEFAULT_SUPPLEMENTS, templates: PROTOCOL_TEMPLATES }),
    }),
    {
      // storage key kept from the original name so existing installs keep their data
      name: 'buddy-tracker-data',
      version: SCHEMA_VERSION,
      storage: createJSONStorage(() => storage),
      partialize: ({ hydrated, ...rest }) => {
        const data: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(rest)) if (typeof v !== 'function') data[k] = v;
        return data as unknown as DataState;
      },
      merge: (persisted, current) => ({ ...current, ...withDefaults(persisted as DataState) }),
      onRehydrateStorage: () => () => {
        useStore.setState({ hydrated: true });
      },
    },
  ),
);

/** Pick just the data (no actions) for export. */
export function snapshot(): DataState {
  const s = useStore.getState();
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(initialData())) out[k] = (s as unknown as Record<string, unknown>)[k];
  return out as unknown as DataState;
}

export function activeRun(s: Pick<DataState, 'runs' | 'activeRunId' | 'templates'>) {
  const run = s.runs.find((r) => r.id === s.activeRunId);
  const template = run ? s.templates.find((t) => t.id === run.templateId) : undefined;
  // `template` is already trimmed/extended to the length the family chose
  return run && template ? { run, template: runTemplate(template, run), baseTemplate: template } : null;
}
