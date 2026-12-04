import { DataState } from '../../store';
import { ServerState, Transport } from './engine';

export class SyncError extends Error {}

/** "192.168.1.10:8420" or "https://buddy.example.com/" -> a clean base URL */
export function normalizeUrl(input: string): string {
  const t = input.trim().replace(/\/+$/, '');
  if (!t) return '';
  return /^https?:\/\//i.test(t) ? t : `http://${t}`;
}

async function request(url: string, key: string, init: RequestInit = {}) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 20000);
  try {
    const res = await fetch(`${url}/api/state`, {
      ...init,
      signal: abort.signal,
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    });
    if (res.status === 401) throw new SyncError('The server did not accept the sync key.');
    if (res.status === 429) throw new SyncError('Too many wrong keys. Wait a few minutes, then try again.');
    if (res.status !== 409 && !res.ok) throw new SyncError(`The server answered with error ${res.status}.`);
    if (!res.headers.get('content-type')?.includes('application/json')) {
      throw new SyncError('That address is not an ASD Buddy server (or a sign-in page is in front of it).');
    }
    return { status: res.status, body: await res.json() };
  } catch (e) {
    if (e instanceof SyncError) throw e;
    throw new SyncError('Could not reach the server.');
  } finally {
    clearTimeout(timer);
  }
}

export function httpTransport(url: string, key: string): Transport<DataState> {
  return {
    async pull() {
      const { body } = await request(url, key);
      return body as ServerState<DataState>;
    },
    async push(baseRev, data) {
      const { status, body } = await request(url, key, { method: 'PUT', body: JSON.stringify({ baseRev, data }) });
      return status === 409 ? null : (body as { rev: number });
    },
  };
}
