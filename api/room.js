// Practice together: the owner opens a room, a friend joins with the link and the room PIN,
// and the friend's screen follows the owner's player.
import { randomInt } from 'node:crypto';
import { json, body, need, hashPin } from '../lib/auth.js';
import { readJSON, writeJSON, removeJSON } from '../lib/store.js';

const LIFE = 12 * 3600e3;
const ABC = 'abcdefghjkmnpqrstuvwxyz23456789';
const codeOk = c => typeof c === 'string' && /^[a-z0-9]{6,12}$/.test(c);
const roomDoc = c => `rooms/${c}.json`, seenDoc = c => `rooms/${c}-seen.json`;

async function closeRoom(code) {
  await removeJSON(roomDoc(code)); await removeJSON(seenDoc(code));
}

export async function GET(req) {
  const s = await need(req);
  if (s instanceof Response) return s;
  const url = new URL(req.url);
  let code = url.searchParams.get('code');
  if (s.r === 'g') code = s.room;
  if (!code) {
    // Owner: which room is open (shared across the owner's devices)?
    const { data: cur } = await readJSON('room.json');
    if (!cur || cur.expires < Date.now()) return json({ room: null, now: Date.now() });
    const { data: seen } = await readJSON(seenDoc(cur.code));
    return json({ room: cur, seenAt: seen ? seen.at : 0, now: Date.now() });
  }
  if (!codeOk(code)) return json({ error: 'bad code' }, 400);
  const { data: room } = await readJSON(roomDoc(code));
  if (!room || room.expires < Date.now()) return json({ error: 'ended', now: Date.now() }, 404);
  if (s.r === 'g' && url.searchParams.get('seen')) await writeJSON(seenDoc(code), { at: Date.now() });
  const out = { v: room.v, sat: room.sat, state: room.state, now: Date.now() };
  if (s.r === 'o') { const { data: seen } = await readJSON(seenDoc(code)); out.seenAt = seen ? seen.at : 0; }
  return json(out);
}

export async function POST(req) {
  const s = await need(req, 'o');
  if (s instanceof Response) return s;
  const b = await body(req);
  if (!b) return json({ error: 'bad request' }, 400);

  if (b.action === 'create') {
    const { data: old } = await readJSON('room.json');
    if (old && old.code) await closeRoom(old.code);
    let code = ''; for (let i = 0; i < 8; i++) code += ABC[randomInt(ABC.length)];
    const pin = String(randomInt(10000)).padStart(4, '0');
    const expires = Date.now() + LIFE;
    await writeJSON(roomDoc(code), { code, pin: hashPin(pin), created: Date.now(), expires, v: 0, sat: Date.now(), state: { scr: 'idle' } });
    const cur = { code, pin, expires };
    await writeJSON('room.json', cur);
    return json({ room: cur, now: Date.now() });
  }

  if (!codeOk(b.code)) return json({ error: 'bad code' }, 400);

  if (b.action === 'state') {
    const { data: room } = await readJSON(roomDoc(b.code));
    if (!room || room.expires < Date.now()) return json({ error: 'ended' }, 404);
    const st = b.state && typeof b.state === 'object' ? b.state : { scr: 'idle' };
    if (JSON.stringify(st).length > 20000) return json({ error: 'too big' }, 413);
    room.v = (room.v || 0) + 1; room.sat = Date.now(); room.state = st;
    await writeJSON(roomDoc(b.code), room);
    const { data: seen } = await readJSON(seenDoc(b.code));
    return json({ ok: true, v: room.v, seenAt: seen ? seen.at : 0, now: Date.now() });
  }

  if (b.action === 'close') {
    await closeRoom(b.code);
    const { data: cur } = await readJSON('room.json');
    if (cur && cur.code === b.code) await removeJSON('room.json');
    return json({ ok: true });
  }
  return json({ error: 'unknown action' }, 400);
}
