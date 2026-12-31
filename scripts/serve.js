// Tiny local server for development. No dependencies. Listens on this computer only.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { localDb } from './local-db.js';
import { onRequestPost as read } from '../functions/api/read.js';
import { onRequestPost as count } from '../functions/api/count.js';
import { onRequestPost as numbers } from '../functions/api/numbers.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = Number(process.env.PORT) || 4173;
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
};

const api = { '/api/read': read, '/api/count': count, '/api/numbers': numbers };
// There is no AI on this computer, so the page falls back to the basic check.
// The totals live in memory and this password works only here.
const env = { DB: await localDb().catch(() => null), TOTALS_PASSWORD: 'only-for-local-testing' };

createServer(async (req, res) => {
  try {
    if (req.method === 'POST' && api[req.url]) {
      const parts = [];
      for await (const part of req) parts.push(part);
      const body = Buffer.concat(parts);
      const answer = await api[req.url]({ request: new Request(`http://${req.headers.host}${req.url}`, { method: 'POST', body, headers: { Origin: req.headers.origin ?? '' } }), env });
      res.writeHead(answer.status, { 'Content-Type': 'application/json' });
      res.end(await answer.text());
      return;
    }
    let path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = normalize(join(root, path));
    if (!file.startsWith(root.endsWith(sep) ? root : root + sep)) throw new Error('outside root');
    const body = await readFile(file);
    const headers = { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes' };
    // Browsers ask for video in pieces so they can seek.
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '');
    if (range && Number(range[1]) < body.length) {
      const from = Number(range[1]);
      const to = Math.min(range[2] ? Number(range[2]) : Infinity, body.length - 1);
      res.writeHead(206, { ...headers, 'Content-Range': `bytes ${from}-${to}/${body.length}` });
      res.end(body.subarray(from, to + 1));
      return;
    }
    res.writeHead(200, headers);
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`RentSabi is running at http://localhost:${port}`));
