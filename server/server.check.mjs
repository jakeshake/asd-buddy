import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { createServer } from './server.mjs';

const KEY = 'test-key-123456';

async function start(t) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'buddy-'));
  const webDir = path.join(dir, 'web');
  await mkdir(webDir);
  await writeFile(path.join(webDir, 'index.html'), '<p>app</p>');
  await writeFile(path.join(dir, 'secret.txt'), 'secret');
  const server = await createServer({ dataDir: path.join(dir, 'data'), webDir, syncKey: KEY, log: () => {} });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(async () => {
    server.closeAllConnections();
    server.close();
    await rm(dir, { recursive: true, force: true });
  });
  const url = `http://127.0.0.1:${server.address().port}`;
  const call = (init = {}, key = KEY) => fetch(`${url}/api/state`, { ...init, headers: { Authorization: `Bearer ${key}` } });
  return { dir, url, call };
}

const data = (name) => ({ profile: { name }, sleep: [], bowel: [] });
const put = (baseRev, d) => ({ method: 'PUT', body: JSON.stringify({ baseRev, data: d }) });

test('needs the key, throttles guessing, never locks out the right key', async (t) => {
  const { call } = await start(t);
  assert.equal((await call({}, 'wrong')).status, 401);
  for (let i = 0; i < 25; i++) await call({}, 'wrong');
  assert.equal((await call({}, 'wrong')).status, 429);
  assert.equal((await call()).status, 200);
});

test('saves with revision checks and keeps restorable backups', async (t) => {
  const { dir, call } = await start(t);
  assert.equal((await call(put(0, data('a')))).status, 200);
  assert.equal((await call(put(0, data('stale')))).status, 409);
  assert.equal((await call(put(1, { nope: true }))).status, 400);
  assert.equal((await call({ method: 'PUT', body: '{' })).status, 400);
  assert.equal((await call(put(1, data('b')))).status, 200);
  const state = await (await call()).json();
  assert.equal(state.rev, 2);
  assert.equal(state.data.profile.name, 'b');
  const backups = await readdir(path.join(dir, 'data', 'backups'));
  const saved = JSON.parse(await readFile(path.join(dir, 'data', 'backups', backups.find((n) => n.startsWith('daily-'))), 'utf8'));
  assert.equal(saved.format, 'buddy-tracker-backup');
  assert.equal(saved.data.profile.name, 'a');
});

test('serves the app and nothing outside it', async (t) => {
  const { url } = await start(t);
  assert.equal(await (await fetch(`${url}/log/bowel`)).text(), '<p>app</p>');
  for (const p of ['/..%2fsecret.txt', '/%2e%2e%2fsecret.txt', '/..%2fdata%2fstate.json']) {
    const body = await (await fetch(url + p)).text();
    assert.ok(!body.includes('secret') && !body.includes('serverId'), p);
  }
});
