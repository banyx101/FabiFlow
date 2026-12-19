import { json, need } from '../lib/auth.js';

export async function GET(req) {
  const s = await need(req);
  if (s instanceof Response) return s;
  return json({ role: s.r === 'o' ? 'owner' : 'guest', room: s.room || null, now: Date.now() });
}
