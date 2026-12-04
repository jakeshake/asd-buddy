/** Phone: the last-synced copy lives in its own file (AsyncStorage has a size cap on Android). */
import { File, Paths } from 'expo-file-system';
import { DataState } from '../../store';
import { Base } from './engine';

const file = () => new File(Paths.document, 'sync-base.json');

export async function loadBase(): Promise<Base<DataState> | null> {
  const f = file();
  return f.exists ? JSON.parse(await f.text()) : null;
}

export async function saveBase(base: Base<DataState> | null): Promise<void> {
  const f = file();
  if (f.exists) f.delete();
  if (!base) return;
  f.create();
  f.write(JSON.stringify(base));
}
