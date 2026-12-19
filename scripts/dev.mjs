// Local stand-in for Vercel: runs middleware.js and api/*.js and serves the static files.
// Data goes to ./.data as JSON files.   APP_PIN=1234 npm run dev   →  http://localhost:3000
import http from 'node:http';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
process.chdir(root);
process.env.SESSION_SECRET ||= randomBytes(24).toString('hex');
if (!process.env.APP_PIN) console.warn('APP_PIN is not set: the owner PIN will not work.');
const PORT = +process.env.PORT || 3000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.pdf': 'application/pdf', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
const PUBLIC = new Set(['index.html', 'FabiFlow-printout-A3.pdf']);
const { default: middleware } = await import(pathToFileURL(path.join(root, 'middleware.js')));

async function toWeb(req) {
  const chunks = []; for await (const c of req) chunks.push(c);
  const b = Buffer.concat(chunks);
  return new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : b });
}
async function send(res, r) {
  const h = {}; r.headers.forEach((v, k) => { if (k !== 'x-middleware-next') h[k] = v; });
  res.writeHead(r.status, h); res.end(Buffer.from(await r.arrayBuffer()));
}

http.createServer(async (req, res) => {
  try {
    const wreq = await toWeb(req), url = new URL(wreq.url);
    if (url.pathname.startsWith('/api/')) {
      const name = url.pathname.slice(5).replace(/[^a-z]/g, '');
      const mod = await import(pathToFileURL(path.join(root, 'api', name + '.js'))).catch(() => null);
      const fn = mod && mod[req.method];
      return send(res, fn ? await fn(wreq) : new Response('Not found', { status: 404 }));
    }
    const m = await middleware(wreq);
    if (!m.headers.get('x-middleware-next')) return send(res, m);
    const file = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    if (!PUBLIC.has(file)) return send(res, new Response('Not found', { status: 404 }));
    const data = await fs.readFile(path.join(root, file));
    const h = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' };
    m.headers.forEach((v, k) => { if (k !== 'x-middleware-next') h[k] = v; });
    res.writeHead(200, h); res.end(data);
  } catch (e) { console.error(e); res.writeHead(500); res.end('Server error'); }
}).listen(PORT, () => console.log(`FabiFlow dev server on http://localhost:${PORT}`));
