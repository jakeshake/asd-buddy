import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { DEFAULT_INGREDIENTS } from './data/ingredients';
import { PROTOCOL_TEMPLATES } from './data/protocols';
import { DEFAULT_SUPPLEMENTS } from './data/supplements';
import { toISODate, uid } from './lib/dates';
import {
  BowelEntry,
  CheckInEntry,
  ChildProfile,
  Ingredient,
  IntakeEntry,
  ISODate,
  LabResult,
  ProtocolRun,
  ProtocolTemplate,
  Recipe,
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
}

type Collection = 'sleep' | 'vitals' | 'bowel' | 'checkIns' | 'intake' | 'recipes' | 'labs' | 'ingredients' | 'supplements';
type ItemOf<K extends Collection> = DataState[K] extends (infer T)[] ? T : never;

interface Actions {
  acceptDisclaimer: () => void;
  setProfile: (p: Partial<ChildProfile>) => void;
  upsert: <K extends Collection>(key: K, item: ItemOf<K>) => void;
  remove: (key: Collection, id: string) => void;
  setRegimen: (item: RegimenItem) => void;
  removeRegimen: (supplementId: string) => void;
  toggleRegimenCheck: (date: ISODate, key: string) => void;
  startRun: (templateId: string, startDate: ISODate) => string;
  updateRun: (id: string, patch: Partial<ProtocolRun>) => void;
  endRun: (id: string) => void;
  toggleDose: (runId: string, date: ISODate, doseId: string) => void;
  setOverride: (runId: string, date: ISODate, value: 'on' | 'off' | null) => void;
  replaceAll: (data: DataState) => void;
  resetLibrary: () => void;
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
  ingredients: DEFAULT_INGREDIENTS,
  recipes: [],
  supplements: DEFAULT_SUPPLEMENTS,
  regimen: [],
  regimenChecks: {},
  templates: PROTOCOL_TEMPLATES,
  runs: [],
  labs: [],
});

/** Add any built-in library items that are missing (new app versions ship more). */
export function withDefaults(d: DataState): DataState {
  const addMissing = <T extends { id: string }>(have: T[], defaults: T[]) => {
    const ids = new Set(have.map((x) => x.id));
    return [...have, ...defaults.filter((x) => !ids.has(x.id))];
  };
  return {
    ...initialData(),
    ...d,
    ingredients: addMissing(d.ingredients ?? [], DEFAULT_INGREDIENTS).map((i) => {
      // older backups: fill in gut-load estimates the parent hasn't set yet
      const def = !i.gi ? DEFAULT_INGREDIENTS.find((x) => x.id === i.id) : undefined;
      return def?.gi ? { ...i, gi: def.gi, category: i.category ?? def.category } : i;
    }),
    supplements: addMissing(d.supplements ?? [], DEFAULT_SUPPLEMENTS),
    templates: addMissing(d.templates ?? [], PROTOCOL_TEMPLATES),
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
      startRun: (templateId, startDate) => {
        const run: ProtocolRun = { id: uid(), templateId, startDate, overrides: {}, checks: {}, remindersEnabled: false };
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
      setOverride: (runId, date, value) => {
        const run = get().runs.find((r) => r.id === runId);
        if (!run) return;
        const overrides = { ...run.overrides };
        if (value) overrides[date] = value;
        else delete overrides[date];
        get().updateRun(runId, { overrides });
      },
      replaceAll: (data) => set({ ...withDefaults(data), schemaVersion: SCHEMA_VERSION }),
      resetLibrary: () => set({ ingredients: DEFAULT_INGREDIENTS, supplements: DEFAULT_SUPPLEMENTS, templates: PROTOCOL_TEMPLATES }),
    }),
    {
      name: 'buddy-tracker-data',
      version: SCHEMA_VERSION,
      storage: createJSONStorage(() => AsyncStorage),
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
  return run && template ? { run, template } : null;
}
