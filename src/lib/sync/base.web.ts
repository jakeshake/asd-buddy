/**
 * Browser: the last-synced copy is saved in the same record as the data. Two open tabs share storage, and
 * keeping the pair together means a stale tab can never mistake another tab's new entries for deletions.
 */
import { DataState, useStore } from '../../store';
import { Base } from './engine';

type WithBase = { syncBase?: Base<DataState> | null };

export async function loadBase(): Promise<Base<DataState> | null> {
  return (useStore.getState() as unknown as WithBase).syncBase ?? null;
}

export async function saveBase(base: Base<DataState> | null): Promise<void> {
  await (useStore.setState({ syncBase: base } as never) as unknown as Promise<void>);
}
