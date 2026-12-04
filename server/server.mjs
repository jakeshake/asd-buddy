// ASD Buddy home server: serves the web app and holds the synced copy of the data.
// No dependencies. One family per container.
import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { chmod, mkdir, readdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const MAX_BODY = 25 * 1024 * 1024;
const KEEP_RECENT = 30;
const KEEP_DAILY = 60;
const MIN_KEY = 12;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
};

async function writeAtomic(file, text) {
  const tmp = `${file}.tmp`;
  await writeFile(tmp, text, { mode: 0o600, flush: true });
  await rename(tmp, file);
}

async function readOptional(file) {
  try {
    return await readFile(file, 'utf8');
  } catch (e) {
    if (e.code === 'ENOENT') return null;
    throw e;
  }
}

async function loadKey(dataDir, fromEnv, log) {
  if (fromEnv) {
    if (fromEnv.length < MIN_KEY) throw new Error(`SYNC_KEY must be at least ${MIN_KEY} characters.`);
    return fromEnv;
  }
  const file = path.join(dataDir, 'sync-key.txt');
  const saved = (await readOptional(file))?.trim();
  if (saved) {
    log(`Sync key: see ${file}`);
    return saved;
  }
  const key = randomBytes(18).toString('base64url');
  await writeAtomic(file, `${key}\n`);
  await chmod(file, 0o600);
  log(`\n  New sync key (also saved in ${file}):\n\n    ${key}\n`);
  return key;
}

async function loadState(dataDir) {
  const file = path.join(dataDir, 'state.json');
  const text = await readOptional(file);
  // a damaged file stops the server instead of being treated as empty
  if (text !== null) return JSON.parse(text);
  const fresh = { serverId: randomUUID(), rev: 0, data: null };
  await writeAtomic(file, JSON.stringify(fresh));
  return fresh;
}

/** Backups use the app's own backup format, so any of them can be restored from Backup & export. */
async function backup(dataDir, state, now = new Date()) {
  if (!state.data) return;
  const dir = path.join(dataDir, 'backups');
  await mkdir(dir, { recursive: true });
  const body = JSON.stringify({ format: 'buddy-tracker-backup', exportedAt: now.toISOString(), data: { ...state.data, disclaimerAccepted: true } });
  const stamp = now.toISOString().replace(/[:.]/g, '-');
  await writeAtomic(path.join(dir, `recent-${stamp}-rev${state.rev}.json`), body);
  const daily = path.join(dir, `daily-${now.toISOString().slice(0, 10)}.json`);
  if ((await readOptional(daily)) === null) await writeAtomic(daily, body);
  const names = await readdir(dir);
  for (const [prefix, keep] of [['recent-', KEEP_RECENT], ['daily-', KEEP_DAILY]]) {
    const old = names.filter((n) => n.startsWith(prefix) && n.endsWith('.json')).sort().slice(0, -keep);
    await Promise.all(old.map((n) => unlink(path.join(dir, n))));
  }
}

const digest = (s) => createHash('sha256').update(s).digest();

export async function createServer({ dataDir, webDir, syncKey, log = console.log }) {
  await mkdir(dataDir, { recursive: true });
  const key = await loadKey(dataDir, syncKey, log);
  const wanted = digest(`Bearer ${key}`);
  let state = await loadState(dataDir);
  let queue = Promise.resolve();
  // wrong-key throttle; global, because behind a tunnel every request comes from the same address
  let failures = [];

  const send = (req, res, status, body, headers = {}) => {
    let payload = Buffer.from(JSON.stringify(body));
    const out = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers };
    if (payload.length > 2048 && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '')) {
      payload = gzipSync(payload);
      out['Content-Encoding'] = 'gzip';
    }
    res.writeHead(status, out).end(payload);
  };

  const readBody = (req) =>
    new Promise((resolve, reject) => {
      const chunks = [];
      let size = 0;
      req.on('data', (c) => {
        size += c.length;
        if (size > MAX_BODY) {
          reject(Object.assign(new Error('too large'), { status: 413 }));
          req.destroy();
        } else chunks.push(c);
      });
      req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
      req.on('error', reject);
    });

  async function api(req, res, pathname) {
    if (pathname === '/api/health') return send(req, res, 200, { app: 'asd-buddy' });
    if (pathname !== '/api/state') return send(req, res, 404, { error: 'not found' });

    // the right key always gets in, so someone guessing can't lock the family out
    if (!timingSafeEqual(digest(req.headers.authorization ?? ''), wanted)) {
      const now = Date.now();
      failures = failures.filter((t) => now - t < 5 * 60000);
      if (failures.length >= 20) return send(req, res, 429, { error: 'too many attempts' });
      failures.push(now);
      return send(req, res, 401, { error: 'unauthorized' });
    }
    if (req.method === 'GET') return send(req, res, 200, state);
    if (req.method !== 'PUT') return send(req, res, 405, { error: 'method not allowed' });

    const body = JSON.parse(await readBody(req));
    const d = body?.data;
    if (!Number.isInteger(body?.baseRev) || !d || typeof d !== 'object' || !d.profile || !Array.isArray(d.sleep) || !Array.isArray(d.bowel)) {
      return send(req, res, 400, { error: 'not app data' });
    }
    // saves are applied one at a time
    const task = queue.then(async () => {
      if (body.baseRev !== state.rev) return send(req, res, 409, { rev: state.rev });
      await backup(dataDir, state);
      const next = { serverId: state.serverId, rev: state.rev + 1, data: d };
      await writeAtomic(path.join(dataDir, 'state.json'), JSON.stringify(next));
      state = next;
      send(req, res, 200, { rev: state.rev });
    });
    queue = task.catch(() => {});
    await task;
  }

  async function files(req, res, pathname) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
    const root = path.resolve(webDir);
    let file = path.join(root, path.normalize(decodeURIComponent(pathname)));
    const isFile = async (f) => (await stat(f).catch(() => null))?.isFile();
    if (!file.startsWith(root + path.sep) || !(await isFile(file))) {
      // every app screen is served by index.html; a missing asset stays missing
      if (path.extname(pathname)) return res.writeHead(404).end();
      file = path.join(root, 'index.html');
      if (!(await isFile(file))) return res.writeHead(404).end('Web app not built.');
    }
    const hashed = pathname.startsWith('/_expo/') || pathname.startsWith('/assets/');
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream',
      'Cache-Control': hashed ? 'public, max-age=31536000, immutable' : 'no-cache',
    });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
  }

  return http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    try {
      const { pathname } = new URL(req.url, 'http://x');
      if (pathname.startsWith('/api/')) await api(req, res, pathname);
      else await files(req, res, pathname);
    } catch (e) {
      const status = e.status ?? (e instanceof SyntaxError || e instanceof URIError ? 400 : 500);
      if (status === 500) log(`Error: ${e.stack ?? e}`);
      if (!res.headersSent && !res.destroyed) send(req, res, status, { error: 'request failed' });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const port = Number(process.env.PORT || 8420);
  const server = await createServer({
    dataDir: process.env.DATA_DIR || path.join(here, 'data'),
    webDir: process.env.WEB_DIR || path.join(here, '..', 'dist'),
    syncKey: process.env.SYNC_KEY?.trim() || undefined,
  });
  server.listen(port, () => console.log(`ASD Buddy server listening on port ${port}`));
  for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => server.close(() => process.exit(0)) && server.closeAllConnections());
}
