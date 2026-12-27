#!/usr/bin/env node
// Tiny static server for dev + tests. Unlike `python3 -m http.server` (listen backlog 5),
// it does not drop connections when several browser pages load at once.
// Usage: node tools/serve.mjs [port]   (default 8080, binds 127.0.0.1)
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { join, normalize, extname, dirname, relative, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const port = +(process.argv[2] || process.env.PORT || 8080);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

const server = createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end('bad request'); return; }
  if (p.endsWith('/')) p += 'index.html';
  const file = normalize(join(root, p));
  // inside the root, and no dot-files or dot-folders (.git, .env, .aws …)
  const rel = relative(root, file);
  if (isAbsolute(rel) || rel.split(sep).some((s) => s.startsWith('.'))) { res.writeHead(403).end(); return; }
  let st; try { st = statSync(file); } catch { res.writeHead(404).end('not found'); return; }
  if (!st.isFile()) { res.writeHead(404).end('not found'); return; }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-store' });
  createReadStream(file).on('error', () => res.destroy()).pipe(res);
});
server.listen({ port, host: '127.0.0.1', backlog: 511 }, () => console.log(`Floor Plan Studio on http://127.0.0.1:${port}/`));
