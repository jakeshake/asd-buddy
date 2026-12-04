/**
 * Three-way merge for syncing app data between devices.
 *
 * `base` is what this device and the server agreed on at the last sync, `local` is this device now and
 * `remote` is the server now. Comparing both sides to the base tells an addition from a deletion without
 * needing timestamps or tombstones in the stored data.
 *
 * Rules: a change on one side wins over no change. Changes to different records, or different fields of the
 * same record, are all kept. If both changed the same field, `prefer` picks. If one side deleted a record
 * the other edited, the edit is kept (losing a log entry is worse than seeing it come back).
 */
export type Prefer = 'local' | 'remote';

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => same(x, b[i]));
  if (isObj(a) && isObj(b)) {
    const ka = Object.keys(a).filter((k) => a[k] !== undefined);
    const kb = Object.keys(b).filter((k) => b[k] !== undefined);
    return ka.length === kb.length && ka.every((k) => same(a[k], b[k]));
  }
  return false;
}

/** Fields that identify a record inside a list. */
const ID_FIELDS = ['id', 'supplementId', 'ingredientId'] as const;

function idField(lists: unknown[][]): string | null {
  const all = lists.flat();
  if (!all.length || !all.every(isObj)) return null;
  return (
    ID_FIELDS.find((f) =>
      lists.every((list) => {
        const ids = (list as Obj[]).map((x) => x[f]);
        return ids.every((i) => typeof i === 'string') && new Set(ids).size === ids.length;
      }),
    ) ?? null
  );
}

const isStringSet = (lists: unknown[][]) => lists.every((l) => l.every((x) => typeof x === 'string') && new Set(l).size === l.length);

export function merge3<T>(base: T, local: T, remote: T, prefer: Prefer): T {
  return mergeValue(base, local, remote, prefer) as T;
}

function mergeValue(base: unknown, local: unknown, remote: unknown, prefer: Prefer): unknown {
  if (same(local, remote)) return remote;
  if (same(local, base)) return remote;
  if (same(remote, base)) return local;

  // deleted on one side, edited on the other: keep the edit
  if (local === undefined) return remote;
  if (remote === undefined) return local;

  if (Array.isArray(local) && Array.isArray(remote)) {
    const b = Array.isArray(base) ? base : [];
    const field = idField([b, local, remote]);
    if (field) return mergeList(b as Obj[], local as Obj[], remote as Obj[], field, prefer);
    if (isStringSet([b, local, remote])) return mergeList(b, local, remote, null, prefer);
  } else if (isObj(local) && isObj(remote)) {
    const b = isObj(base) ? base : {};
    const out: Obj = {};
    for (const k of new Set([...Object.keys(remote), ...Object.keys(local)])) {
      const v = mergeValue(b[k], local[k], remote[k], prefer);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  return prefer === 'local' ? local : remote;
}

function mergeList(base: unknown[], local: unknown[], remote: unknown[], field: string | null, prefer: Prefer): unknown[] {
  const key = (x: unknown) => (field ? ((x as Obj)[field] as string) : (x as string));
  const index = (list: unknown[]) => new Map(list.map((x) => [key(x), x]));
  const b = index(base);
  const l = index(local);
  const r = index(remote);
  const merged = new Map<string, unknown>();
  for (const k of new Set([...r.keys(), ...l.keys()])) {
    const v = mergeValue(b.get(k), l.get(k), r.get(k), prefer);
    if (v !== undefined) merged.set(k, v);
  }
  // keep the server's order; slot records only this device has next to the neighbor they followed here
  const order = remote.map(key).filter((k) => merged.has(k));
  const placed = new Set(order);
  let prev: string | null = null;
  for (const item of local) {
    const k = key(item);
    if (!merged.has(k)) continue;
    if (!placed.has(k)) {
      order.splice(prev === null ? 0 : order.indexOf(prev) + 1, 0, k);
      placed.add(k);
    }
    prev = k;
  }
  return order.map((k) => merged.get(k));
}
