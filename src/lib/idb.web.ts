/** A tiny string key-value store on IndexedDB. */
let db: Promise<IDBDatabase> | null = null;

function open() {
  db ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('asd-buddy', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return db;
}

async function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const tx = (await open()).transaction('kv', mode);
  const req = work(tx.objectStore('kv'));
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = tx.onerror = () => reject(tx.error);
  });
}

export const idb = {
  getItem: async (k: string) => ((await run<unknown>('readonly', (s) => s.get(k))) as string | undefined) ?? null,
  setItem: async (k: string, v: string) => void (await run('readwrite', (s) => s.put(v, k))),
  removeItem: async (k: string) => void (await run('readwrite', (s) => s.delete(k))),
};
