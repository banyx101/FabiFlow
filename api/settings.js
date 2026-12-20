// The owner's last settings (order, timings, moves switched off, clips, Spotify link), shared by all owner devices.
// One JSON document { settings, updated }; the newer copy wins.
import { json, body, need } from '../lib/auth.js';
import { readJSON, updateJSON } from '../lib/store.js';

const DOC = 'settings.json';

export async function GET(req) {
  const s = await need(req, 'o');
  if (s instanceof Response) return s;
  const { data } = await readJSON(DOC);
  return json(data || { settings: null, updated: 0 });
}

// { settings: {...}, updated: <ms> } → the stored document (the newer of the two)
export async function POST(req) {
  const s = await need(req, 'o');
  if (s instanceof Response) return s;
  const b = await body(req);
  const upd = b && typeof b.updated === 'number' && isFinite(b.updated) ? Math.round(b.updated) : 0;
  if (!b || !b.settings || typeof b.settings !== 'object' || Array.isArray(b.settings) || !upd) return json({ error: 'bad request' }, 400);
  if (JSON.stringify(b.settings).length > 200000) return json({ error: 'too large' }, 413);
  const out = await updateJSON(DOC, d => {
    if (d && d.updated >= upd) return undefined;
    return { settings: b.settings, updated: upd };
  });
  return json(out);
}
