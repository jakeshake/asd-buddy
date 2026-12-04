/**
 * Sync with a self-hosted ASD Buddy server. Off until the parent enters a server address and key.
 * The app keeps working offline; changes are merged the next time the server can be reached.
 */
import { AppState } from 'react-native';
import { create } from 'zustand';
import { PLAY } from '../../edition';
import { DataState, snapshot, useStore } from '../../store';
import { storage } from '../storage';
import { loadBase, saveBase } from './base';
import { Local, syncOnce } from './engine';
import { httpTransport, normalizeUrl } from './http';
import { same } from './merge';
import { emptyShared, toDevice, toShared, upgradeShared } from './shape';

const CONFIG_KEY = 'asd-buddy-sync';
const POLL_MS = 20000;
const DEBOUNCE_MS = 2500;

export interface SyncConfig {
  url: string;
  key: string;
}

interface SyncStatus {
  ready: boolean;
  config: SyncConfig | null;
  busy: boolean;
  lastSyncAt?: string;
  error?: string;
}

export const useSync = create<SyncStatus>(() => ({ ready: false, config: null, busy: false }));

/** bumped on connect/disconnect so a round that is still in flight can't write after it */
let generation = 0;
let running: Promise<void> | null = null;
let again = false;

function localFor(gen: number): Local<DataState> {
  const check = () => {
    if (gen !== generation) throw new Error('Sync settings changed.');
  };
  return {
    read: () => toShared(snapshot()),
    write: async (data) => {
      check();
      // wait until the data is on disk before the new base is saved
      await (useStore.setState(toDevice(data, snapshot())) as unknown as Promise<void>);
    },
    loadBase,
    saveBase: async (base) => {
      check();
      await saveBase(base);
    },
  };
}

async function round() {
  const config = useSync.getState().config;
  if (!config) return;
  const gen = generation;
  useSync.setState({ busy: true });
  try {
    await syncOnce(httpTransport(config.url, config.key), localFor(gen), { empty: emptyShared, upgrade: upgradeShared });
    if (gen === generation) useSync.setState({ lastSyncAt: new Date().toISOString(), error: undefined });
  } catch (e) {
    if (gen === generation) useSync.setState({ error: e instanceof Error ? e.message : String(e) });
  } finally {
    useSync.setState({ busy: false });
  }
}

/** Sync now. Calls made while a round is running are folded into one more round afterwards. */
export function syncNow(): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    do {
      again = false;
      await round();
    } while (again);
  })().finally(() => {
    running = null;
  });
  return running;
}

/** Check the address and key, then save them and do the first merge. */
export async function connect(url: string, key: string): Promise<void> {
  const config = { url: normalizeUrl(url), key: key.trim() };
  if (!config.url || !config.key) throw new Error('Enter both the server address and the sync key.');
  const server = await httpTransport(config.url, config.key).pull();
  if (server.data) upgradeShared(server.data);
  generation++;
  await saveBase(null);
  await storage.setItem(CONFIG_KEY, JSON.stringify(config));
  useSync.setState({ config, error: undefined, lastSyncAt: undefined });
  await running;
  await syncNow();
  const error = useSync.getState().error;
  if (error) throw new Error(error);
}

/** Stop syncing. Data on this device and on the server is left as it is. */
export async function disconnect(): Promise<void> {
  generation++;
  useSync.setState({ config: null, error: undefined, lastSyncAt: undefined });
  await storage.removeItem(CONFIG_KEY);
  await saveBase(null);
}

let started = false;

/** Load saved settings, then sync on launch, on return to the app, after edits and on a timer. */
export async function startSync(): Promise<void> {
  if (PLAY || started) return;
  started = true;
  try {
    const text = await storage.getItem(CONFIG_KEY);
    useSync.setState({ config: text ? JSON.parse(text) : null });
  } finally {
    useSync.setState({ ready: true });
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  useStore.subscribe((state, prev) => {
    if (!useSync.getState().config) return;
    const changed = Object.keys(emptyShared()).some((k) => state[k as keyof DataState] !== prev[k as keyof DataState]);
    if (!changed) return;
    // writes made by sync itself leave nothing new to send
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const base = await loadBase();
      if (!base || !same(base.data, toShared(snapshot()))) await syncNow();
    }, DEBOUNCE_MS);
  });
  AppState.addEventListener('change', () => void syncNow());
  setInterval(() => {
    if (AppState.currentState === 'active') void syncNow();
  }, POLL_MS);
  await syncNow();
}
