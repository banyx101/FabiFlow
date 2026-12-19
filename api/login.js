import { json, body, isPin, checkOwnerPin, checkHash, lockedFor, noteFailure, clearFailures } from '../lib/auth.js';
import { sign, cookieHeader } from '../lib/token.js';
import { readJSON } from '../lib/store.js';

const DAY = 864e5;

export async function POST(req) {
  const b = await body(req);
  if (!b || !isPin(b.pin)) return json({ error: 'Enter 4 digits.' }, 400);
  const wait = await lockedFor(req);
  if (wait) return json({ error: 'locked', wait }, 429);

  let payload = null, maxAge = null;
  if (b.join) {
    const code = String(b.join).replace(/[^A-Za-z0-9]/g, '').slice(0, 12);
    const { data: room } = await readJSON(`rooms/${code}.json`);
    if (room && room.expires > Date.now() && checkHash(b.pin, room.pin)) {
      payload = { r: 'g', room: code, exp: room.expires };
      maxAge = Math.floor((room.expires - Date.now()) / 1000);
    } else if (room && room.expires <= Date.now()) {
      return json({ error: 'This invite has expired. Ask for a new link.' }, 410);
    }
  } else if (await checkOwnerPin(b.pin)) {
    const life = b.remember ? 365 * DAY : 12 * 3600e3;
    payload = { r: 'o', exp: Date.now() + life };
    maxAge = b.remember ? Math.floor(life / 1000) : null; // not remembered: cookie ends with the browser session
  }

  if (!payload) {
    const w = await noteFailure(req);
    return json(w ? { error: 'locked', wait: w } : { error: 'Wrong PIN, try again.' }, w ? 429 : 401);
  }
  await clearFailures(req);
  return json({ ok: true, role: payload.r }, 200, { 'set-cookie': cookieHeader(req, await sign(payload), maxAge) });
}
