import { PLAY } from '../edition';
import { DataState, snapshot, useStore } from '../store';
import { toISODate } from './dates';
import { pickText, saveText } from './files';

// kept from the original name so older backups still restore
const MAGIC = 'buddy-tracker-backup';

export async function exportBackup(): Promise<void> {
  const payload = JSON.stringify({ format: MAGIC, exportedAt: new Date().toISOString(), data: snapshot() }, null, 2);
  await saveText(`${PLAY ? 'asd-companion' : 'asd-buddy'}-backup-${toISODate()}.json`, payload, 'application/json', 'Save or send backup');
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
export async function exportCsv(kind: 'sleep' | 'vitals' | 'bowel' | 'checkIns' | 'intake' | 'fluids'): Promise<void> {
  const s = useStore.getState();
  const rows = (s[kind] as unknown as Record<string, unknown>[]).map((r) =>
    kind === 'intake' ? { ...r, items: (r.items as { name: string }[]).map((i) => i.name), nutrients: undefined } : r,
  );
  await saveText(`asd-buddy-${kind}-${toISODate()}.csv`, toCsv(rows), 'text/csv');
}

export function parseBackup(text: string): DataState {
  const parsed = JSON.parse(text);
  if (parsed?.format !== MAGIC || typeof parsed.data !== 'object') {
    throw new Error('This file is not a backup from this app.');
  }
  const d = parsed.data as DataState;
  for (const key of ['sleep', 'vitals', 'bowel', 'checkIns', 'intake', 'runs', 'fluids', 'myFoods'] as const) {
    if (d[key] !== undefined && !Array.isArray(d[key])) throw new Error(`Backup field "${key}" is malformed.`);
  }
  return d;
}

/** Let the user pick a backup file. Returns the parsed data, or null if cancelled. */
export async function pickBackup(): Promise<DataState | null> {
  const text = await pickText();
  return text === null ? null : parseBackup(text);
}
