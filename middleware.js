// PIN gate: every page needs a valid session cookie; otherwise the PIN screen is shown.
// The API functions check the cookie themselves.
import { next } from '@vercel/functions';
import { session } from './lib/token.js';
import { pinPage } from './lib/pinpage.js';

export const config = { matcher: ['/((?!api/).*)'] };

export default async function middleware(req) {
  const s = await session(req);
  const url = new URL(req.url);
  const join = (url.searchParams.get('join') || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 12);
  // A guest session only works for its own room; a new join link asks for that room's PIN.
  const ok = s && (s.r === 'o' || !join || s.room === join);
  if (ok) return next({ headers: { 'cache-control': 'private, no-store' } });
  return new Response(pinPage(join), {
    status: 401,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }
  });
}
