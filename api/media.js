// Exercise clips (GIF or short MP4/WebM) that replace the animated figure for one move,
// and the owner's own backdrop pictures (ids bg-morning, bg-evening: JPEG, PNG or WebP).
// GET ?ex=<id>   owner or guest (a friend sees the same clips)
// POST ?ex=<id>  owner; the raw file as the body (max 4 MB: Vercel functions take at most 4.5 MB)
// DELETE ?ex=<id> owner
import { json, need } from '../lib/auth.js';
import { readBin, writeBin, removeBin } from '../lib/store.js';

const TYPES = ['image/gif', 'video/mp4', 'video/webm'], PICS = ['image/jpeg', 'image/png', 'image/webp'];
const isBg = id => /^bg-/.test(id);
const MAX = 4 * 1024 * 1024;
const exId = req => { const v = new URL(req.url).searchParams.get('ex') || ''; return /^[a-z]{2,8}-\d{1,2}$/.test(v) || /^bg-(morning|evening)$/.test(v) ? v : null; };

export async function GET(req) {
  const s = await need(req);
  if (s instanceof Response) return s;
  const id = exId(req); if (!id) return json({ error: 'bad request' }, 400);
  const f = await readBin('media/' + id);
  if (!f) return json({ error: 'not found' }, 404);
  return new Response(f.body, { headers: { 'content-type': f.type, 'cache-control': 'private, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
}

export async function POST(req) {
  const s = await need(req, 'o');
  if (s instanceof Response) return s;
  const id = exId(req); if (!id) return json({ error: 'bad request' }, 400);
  const type = (req.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (isBg(id) ? !PICS.includes(type) : !TYPES.includes(type)) return json({ error: isBg(id) ? 'Use a JPEG, PNG or WebP picture.' : 'Use a GIF, MP4 or WebM file.' }, 415);
  if (+(req.headers.get('content-length') || 0) > MAX) return json({ error: 'The file is larger than 4 MB.' }, 413);
  const buf = Buffer.from(await req.arrayBuffer());
  if (!buf.length) return json({ error: 'empty file' }, 400);
  if (buf.length > MAX) return json({ error: 'The file is larger than 4 MB.' }, 413);
  await writeBin('media/' + id, buf, type);
  return json({ ok: true, type, size: buf.length });
}

export async function DELETE(req) {
  const s = await need(req, 'o');
  if (s instanceof Response) return s;
  const id = exId(req); if (!id) return json({ error: 'bad request' }, 400);
  await removeBin('media/' + id);
  return json({ ok: true });
}
