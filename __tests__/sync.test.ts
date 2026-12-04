import { Base, Local, syncOnce, Transport } from '../src/lib/sync/engine';
import { merge3 } from '../src/lib/sync/merge';

type Entry = { id: string; note?: string; n?: number };
type Data = { profile: { name: string; weightLb?: number }; logs: Entry[]; checks: Record<string, Record<string, string>>; tags: string[] };

const empty = (): Data => ({ profile: { name: '' }, logs: [], checks: {}, tags: [] });
const data = (p: Partial<Data> = {}): Data => ({ ...empty(), ...p });
const ids = (d: Data) => d.logs.map((l) => l.id);

describe('merge3', () => {
  test('keeps additions from both sides, newest first', () => {
    const base = data({ logs: [{ id: 'a' }] });
    const out = merge3(base, data({ logs: [{ id: 'phone' }, { id: 'a' }] }), data({ logs: [{ id: 'pc' }, { id: 'a' }] }), 'local');
    expect(ids(out).sort()).toEqual(['a', 'pc', 'phone']);
    expect(ids(out)[2]).toBe('a');
  });

  test('a deletion on either side sticks', () => {
    const base = data({ logs: [{ id: 'a' }, { id: 'b' }] });
    expect(ids(merge3(base, data({ logs: [{ id: 'b' }] }), base, 'local'))).toEqual(['b']);
    expect(ids(merge3(base, base, data({ logs: [{ id: 'a' }] }), 'local'))).toEqual(['a']);
  });

  test('an edit beats a deletion', () => {
    const base = data({ logs: [{ id: 'a', note: 'x' }] });
    const out = merge3(base, data(), data({ logs: [{ id: 'a', note: 'edited' }] }), 'local');
    expect(out.logs).toEqual([{ id: 'a', note: 'edited' }]);
  });

  test('different fields of one record combine; the same field follows prefer', () => {
    const base = data({ logs: [{ id: 'a' }] });
    const local = data({ logs: [{ id: 'a', note: 'phone' }] });
    expect(merge3(base, local, data({ logs: [{ id: 'a', n: 2 }] }), 'local').logs[0]).toEqual({ id: 'a', note: 'phone', n: 2 });
    const remote = data({ logs: [{ id: 'a', note: 'pc' }] });
    expect(merge3(base, local, remote, 'local').logs[0].note).toBe('phone');
    expect(merge3(base, local, remote, 'remote').logs[0].note).toBe('pc');
  });

  test('dose checks and tag lists combine', () => {
    const base = data({ checks: { d1: { am: '1' } }, tags: ['x'] });
    const out = merge3(base, data({ checks: { d1: { am: '1', pm: '2' } }, tags: ['x', 'y'] }), data({ checks: { d1: {}, d2: { am: '3' } }, tags: ['z'] }), 'local');
    expect(out.checks).toEqual({ d1: { pm: '2' }, d2: { am: '3' } });
    expect(out.tags.sort()).toEqual(['y', 'z']);
  });
});

function fakeServer(serverId = 's1') {
  const state = { serverId, rev: 0, data: null as Data | null };
  const transport: Transport<Data> = {
    pull: async () => JSON.parse(JSON.stringify(state)),
    push: async (baseRev, d) => {
      if (baseRev !== state.rev) return null;
      state.data = JSON.parse(JSON.stringify(d));
      return { rev: ++state.rev };
    },
  };
  return { state, transport };
}

function device(start: Data = empty()) {
  const d = { data: start, base: null as Base<Data> | null };
  const local: Local<Data> = {
    read: () => d.data,
    write: async (x) => void (d.data = x),
    loadBase: async () => d.base,
    saveBase: async (b) => void (d.base = b),
  };
  return { d, local };
}

const opts = { empty, upgrade: (d: Data) => d };

describe('syncOnce', () => {
  test('phone and computer converge, including deletions', async () => {
    const server = fakeServer();
    const phone = device(data({ profile: { name: 'Sam' }, logs: [{ id: 'a' }] }));
    const pc = device();
    await syncOnce(server.transport, phone.local, opts);
    await syncOnce(server.transport, pc.local, opts);
    expect(pc.d.data).toEqual(phone.d.data);

    pc.d.data = { ...pc.d.data, logs: [{ id: 'b' }] };
    await syncOnce(server.transport, pc.local, opts);
    await syncOnce(server.transport, phone.local, opts);
    expect(ids(phone.d.data)).toEqual(['b']);
    const rev = server.state.rev;
    await syncOnce(server.transport, phone.local, opts);
    await syncOnce(server.transport, pc.local, opts);
    expect(server.state.rev).toBe(rev);
  });

  test('a fresh device does not blank an existing profile', async () => {
    const server = fakeServer();
    await syncOnce(server.transport, device(data({ profile: { name: 'Sam', weightLb: 40 } })).local, opts);
    const other = device(data({ profile: { name: 'Typo' } }));
    await syncOnce(server.transport, other.local, opts);
    expect(other.d.data.profile).toEqual({ name: 'Sam', weightLb: 40 });
  });

  test('a replaced or rolled-back server never causes deletions', async () => {
    const phone = device(data({ logs: [{ id: 'a' }] }));
    const first = fakeServer('s1');
    await syncOnce(first.transport, phone.local, opts);
    const replaced = fakeServer('s2');
    replaced.state.rev = 5;
    replaced.state.data = data({ logs: [{ id: 'other' }] });
    await syncOnce(replaced.transport, phone.local, opts);
    expect(ids(phone.d.data).sort()).toEqual(['a', 'other']);
    replaced.state.rev = 1;
    replaced.state.data = data();
    await syncOnce(replaced.transport, phone.local, opts);
    expect(ids(phone.d.data).sort()).toEqual(['a', 'other']);
  });

  test('retries when another device saves first, and keeps entries typed mid-sync', async () => {
    const server = fakeServer();
    const phone = device();
    await syncOnce(server.transport, phone.local, opts);
    let raced = false;
    const racing: Transport<Data> = {
      pull: server.transport.pull,
      push: async (rev, d) => {
        if (!raced) {
          raced = true;
          await server.transport.push(server.state.rev, data({ logs: [{ id: 'pc' }] }));
          phone.d.data = { ...phone.d.data, logs: [{ id: 'typed' }, ...phone.d.data.logs] };
        }
        return server.transport.push(rev, d);
      },
    };
    phone.d.data = data({ logs: [{ id: 'mine' }] });
    await syncOnce(racing, phone.local, opts);
    expect(ids(phone.d.data).sort()).toEqual(['mine', 'pc', 'typed']);
    await syncOnce(server.transport, phone.local, opts);
    expect(ids(server.state.data!).sort()).toEqual(['mine', 'pc', 'typed']);
  });
});
