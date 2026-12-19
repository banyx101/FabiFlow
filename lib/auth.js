// PIN checks, PIN changes and a per-IP lockout after repeated wrong PINs.
import { pbkdf2Sync, randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { readJSON, writeJSON, updateJSON } from './store.js';
import { session } from './token.js';

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });

export const isPin = p => typeof p === 'string' && /^\d{4}$/.test(p);

export function hashPin(pin, salt = randomBytes(16).toString('hex')) {
  return { salt, hash: pbkdf2Sync(pin, salt, 120000, 32, 'sha256').toString('hex') };
}
function same(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}
export function checkHash(pin, rec) { return !!rec && !!rec.salt && same(hashPin(pin, rec.salt).hash, rec.hash); }

/** The owner PIN: a stored hash once it was changed in the app, else the APP_PIN environment variable. */
export async function checkOwnerPin(pin) {
  const { data } = await readJSON('auth.json');
  if (data && data.hash) return checkHash(pin, data);
  const env = process.env.APP_PIN;
  return !!env && same(pin, env);
}
export async function setOwnerPin(pin) {
  await writeJSON('auth.json', { ...hashPin(pin), changed: new Date().toISOString() });
}

export function clientIp(req) {
  const f = req.headers.get('x-forwarded-for');
  const ip = (f ? f.split(',')[0] : req.headers.get('x-real-ip')) || 'local';
  return createHash('sha256').update(ip.trim()).digest('hex').slice(0, 16);
}

const MAX_FREE = 5;
/** Seconds this client still has to wait, or 0. */
export async function lockedFor(req) {
  const { data } = await readJSON('attempts.json');
  const a = data && data[clientIp(req)];
  return a && a.until > Date.now() ? Math.ceil((a.until - Date.now()) / 1000) : 0;
}
export async function noteFailure(req) {
  const ip = clientIp(req);
  let wait = 0;
  await updateJSON('attempts.json', d => {
    d = d || {};
    const now = Date.now();
    for (const k of Object.keys(d)) if (d[k].last < now - 864e5) delete d[k];
    const a = d[ip] || { n: 0, until: 0 };
    a.n++; a.last = now;
    if (a.n >= MAX_FREE) { wait = Math.min(3600, 60 * 2 ** (a.n - MAX_FREE)); a.until = now + wait * 1000; }
    d[ip] = a;
    return d;
  });
  return wait;
}
export async function clearFailures(req) {
  const ip = clientIp(req);
  await updateJSON('attempts.json', d => { if (!d || !d[ip]) return undefined; delete d[ip]; return d; });
}

/** Require a session; role 'o' = owner only. Returns the session or a Response. */
export async function need(req, role) {
  const s = await session(req);
  if (!s) return json({ error: 'locked' }, 401);
  if (role === 'o' && s.r !== 'o') return json({ error: 'owner only' }, 403);
  return s;
}

export async function body(req) {
  if (!/application\/json/.test(req.headers.get('content-type') || '')) return null;
  try { return await req.json(); } catch (e) { return null; }
}
