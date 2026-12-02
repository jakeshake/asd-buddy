import { PLAY } from '../edition';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { DataState, snapshot, useStore } from '../store';
import { toISODate } from './dates';

// kept from the original name so older backups still restore
const MAGIC = 'buddy-tracker-backup';

export async function exportBackup(): Promise<void> {
  const payload = JSON.stringify({ format: MAGIC, exportedAt: new Date().toISOString(), data: snapshot() }, null, 2);
  const file = new File(Paths.cache, `${PLAY ? 'asd-companion' : 'asd-buddy'}-backup-${toISODate()}.json`);
  if (file.exists) file.delete();
  file.create();
  file.write(payload);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Save or send backup' });
  }
}

const csvCell = (v: unknown) => {
  const s = v === undefined || v === null ? '' : Array.isArray(v) ? v.join('; ') : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

function toCsv(rows: Record<string, unknown>[]): string {
  const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  return [cols.join(','), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(','))].join('\n');
}

/** Export one log as CSV (for spreadsheets or sharing with a clinician). */
export async function exportCsv(kind: 'sleep' | 'vitals' | 'bowel' | 'checkIns' | 'intake'): Promise<void> {
  const s = useStore.getState();
  const rows = (s[kind] as unknown as Record<string, unknown>[]).map((r) =>
    kind === 'intake' ? { ...r, items: (r.items as { name: string }[]).map((i) => i.name), nutrients: undefined } : r,
  );
  const file = new File(Paths.cache, `asd-buddy-${kind}-${toISODate()}.csv`);
  if (file.exists) file.delete();
  file.create();
  file.write(toCsv(rows));
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri, { mimeType: 'text/csv' });
}

export function parseBackup(text: string): DataState {
  const parsed = JSON.parse(text);
  if (parsed?.format !== MAGIC || typeof parsed.data !== 'object') {
    throw new Error('This file is not a backup from this app.');
  }
  const d = parsed.data as DataState;
  for (const key of ['sleep', 'vitals', 'bowel', 'checkIns', 'intake', 'runs'] as const) {
    if (d[key] !== undefined && !Array.isArray(d[key])) throw new Error(`Backup field "${key}" is malformed.`);
  }
  return d;
}

/** Let the user pick a backup file. Returns the parsed data, or null if cancelled. */
export async function pickBackup(): Promise<DataState | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true });
  if (res.canceled || !res.assets?.[0]) return null;
  const text = await new File(res.assets[0].uri).text();
  return parseBackup(text);
}
