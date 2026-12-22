// The practice log: one JSON document { sessions: [...], prefs: {...} }.
import { json, body, need } from '../lib/auth.js';
import { readJSON, updateJSON } from '../lib/store.js';

const DOC = 'progress.json';
const MODES = ['morning', 'evening', 'med', 'breath'];
const FEEL = ['good', 'ok', 'bad'];
const n = (v, max) => (typeof v === 'number' && isFinite(v) ? Math.max(0, Math.min(max, Math.round(v))) : 0);

function clean(x) {
  if (!x || typeof x !== 'object') return null;
  if (typeof x.id !== 'string' || !/^[A-Za-z0-9_-]{6,40}$/.test(x.id)) return null;
  if (typeof x.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(x.day)) return null;
  if (!MODES.includes(x.mode)) return null;
  return {
    id: x.id, day: x.day, mode: x.mode,
    planned: n(x.planned, 86400), done: n(x.done, 86400), full: !!x.full,
    at: typeof x.at === 'string' ? x.at.slice(0, 30) : new Date().toISOString(),
    ...(x.friend ? { friend: true } : {}),
    ...(typeof x.p === 'string' && /^[a-z]{2,8}$/.test(x.p) ? { p: x.p } : {}),
    ...(FEEL.includes(x.feel) ? { feel: x.feel } : {})
  };
}

const empty = () => ({ sessions: [], prefs: { reminders: true, updated: 0 } });

export async function GET(req) {
  const s = await need(req, 'o');
  if (s instanceof Response) return s;
  const { data } = await readJSON(DOC);
  return json(data || empty());
}

// { add: [session...], prefs?: { reminders, updated } }  → merged document
export async function POST(req) {
  const s = await need(req, 'o');
  if (s instanceof Response) return s;
  const b = await body(req);
  if (!b) return json({ error: 'bad request' }, 400);
  const add = (Array.isArray(b.add) ? b.add : []).slice(0, 500).map(clean).filter(Boolean);
  const prefs = b.prefs && typeof b.prefs === 'object' ? { reminders: b.prefs.reminders !== false, updated: n(b.prefs.updated, 9e15) } : null;
  const out = await updateJSON(DOC, d => {
    d = d || empty();
    const have = new Map(d.sessions.map(x => [x.id, x]));
    let changed = false;
    for (const x of add) {
      const old = have.get(x.id);
      if (!old) { d.sessions.push(x); have.set(x.id, x); changed = true; }
      else if (x.feel && old.feel !== x.feel) { old.feel = x.feel; changed = true; }   // the optional comfort rating comes after the session
    }
    if (prefs && prefs.updated > (d.prefs.updated || 0)) { d.prefs = prefs; changed = true; }
    if (!changed) return undefined;
    d.sessions.sort((a, c) => (a.at < c.at ? -1 : 1));
    if (d.sessions.length > 20000) d.sessions = d.sessions.slice(-20000);
    return d;
  });
  return json(out || empty());
}
