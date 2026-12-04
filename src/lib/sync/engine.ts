/** One sync round, independent of React Native so it can be tested on its own. */
import { merge3, same } from './merge';

export interface ServerState<T> {
  /** changes if the server's data folder is replaced, so an old base is never applied to a new server */
  serverId: string;
  rev: number;
  data: T | null;
}

export interface Transport<T> {
  pull(): Promise<ServerState<T>>;
  /** resolves to null when someone else saved first (the caller pulls again) */
  push(baseRev: number, data: T): Promise<{ rev: number } | null>;
}

export interface Base<T> {
  serverId: string;
  rev: number;
  data: T;
}

export interface Local<T> {
  read(): T;
  write(data: T): Promise<void>;
  loadBase(): Promise<Base<T> | null>;
  saveBase(base: Base<T>): Promise<void>;
}

export interface Options<T> {
  /** a brand-new, empty app: the starting point when two devices have never synced */
  empty(): T;
  /** bring server data up to this app version's shape; throw if it comes from a newer app */
  upgrade(data: T): T;
}

export async function syncOnce<T>(transport: Transport<T>, local: Local<T>, opts: Options<T>): Promise<{ rev: number }> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const server = await transport.pull();
    const stored = await local.loadBase();
    // a replaced or rolled-back server is treated as new: everything is combined, nothing is deleted
    const base = stored && stored.serverId === server.serverId && stored.rev <= server.rev ? stored.data : null;
    const start = local.read();

    let merged = start;
    let rev = server.rev;
    if (server.data !== null) {
      // on the first sync the server's copy wins direct conflicts, so a fresh device can't blank the profile
      merged = merge3(base ?? opts.empty(), start, opts.upgrade(server.data), base ? 'local' : 'remote');
    }
    if (server.data === null || !same(merged, server.data)) {
      const saved = await transport.push(server.rev, merged);
      if (!saved) continue;
      rev = saved.rev;
    }

    // anything entered while the request was in flight is layered back on top
    const now = local.read();
    const next = merge3(start, now, merged, 'local');
    if (!same(next, now)) await local.write(next);
    // the base is saved last: if the app dies before this, the next round simply merges again
    await local.saveBase({ serverId: server.serverId, rev, data: merged });
    return { rev };
  }
  throw new Error('The server data kept changing. Try again in a moment.');
}
