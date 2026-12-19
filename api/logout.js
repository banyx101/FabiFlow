import { json } from '../lib/auth.js';
import { cookieHeader } from '../lib/token.js';

export async function POST(req) {
  return json({ ok: true }, 200, { 'set-cookie': cookieHeader(req, '', 0) });
}
