import { json, body, need, isPin, checkOwnerPin, setOwnerPin, lockedFor, noteFailure, clearFailures } from '../lib/auth.js';

// Change the owner PIN: { current, next }
export async function POST(req) {
  const s = await need(req, 'o');
  if (s instanceof Response) return s;
  const b = await body(req);
  if (!b || !isPin(b.current) || !isPin(b.next)) return json({ error: 'Both PINs must be 4 digits.' }, 400);
  const wait = await lockedFor(req);
  if (wait) return json({ error: 'locked', wait }, 429);
  if (!(await checkOwnerPin(b.current))) {
    await noteFailure(req);
    return json({ error: 'The current PIN is wrong.' }, 401);
  }
  await clearFailures(req);
  await setOwnerPin(b.next);
  return json({ ok: true });
}
