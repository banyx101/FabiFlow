// Tiny JSON document store.
// On Vercel: a private Vercel Blob store (BLOB_READ_WRITE_TOKEN), one JSON file per document.
// Locally (no token): plain JSON files in ./.data, so `npm run dev` works offline.
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';

const useBlob = !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
const LOCAL_DIR = path.resolve(process.env.FABIFLOW_DATA_DIR || '.data');
const PREFIX = 'fabiflow/';

export class Conflict extends Error {}

async function blobApi() { return import('@vercel/blob'); }

/** Read a JSON document. Returns { data, etag } with data = null when missing. */
export async function readJSON(name) {
  if (useBlob) {
    const { get } = await blobApi();
    let r = null;
    try { r = await get(PREFIX + name, { access: 'private', useCache: false }); }
    catch (e) { if (/not.?found/i.test(String(e && (e.name + e.message)))) r = null; else throw e; }
    if (!r || r.statusCode !== 200 || !r.stream) return { data: null, etag: null };
    const txt = await new Response(r.stream).text();
    // get() can report a weak etag (W/"...") when the blob was served compressed; ifMatch needs the strong form.
    return { data: JSON.parse(txt), etag: r.blob.etag ? String(r.blob.etag).replace(/^W\//, '') : null };
  }
  try {
    const txt = await fs.readFile(path.join(LOCAL_DIR, name), 'utf8');
    return { data: JSON.parse(txt), etag: createHash('sha1').update(txt).digest('hex') };
  } catch (e) {
    if (e.code === 'ENOENT') return { data: null, etag: null };
    throw e;
  }
}

/** Write a JSON document. With etag, fails with Conflict if it changed since it was read. */
export async function writeJSON(name, data, etag) {
  const txt = JSON.stringify(data);
  if (useBlob) {
    const { put } = await blobApi();
    try {
      await put(PREFIX + name, txt, { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json', ...(etag ? { ifMatch: etag } : {}) });
    } catch (e) {
      if (/precondition/i.test(String(e && (e.name + e.message)))) throw new Conflict('changed');
      throw e;
    }
    return;
  }
  const file = path.join(LOCAL_DIR, name);
  await fs.mkdir(path.dirname(file), { recursive: true });
  if (etag) {
    const cur = await readJSON(name);
    if (cur.etag && cur.etag !== etag) throw new Conflict('changed');
  }
  await fs.writeFile(file, txt);
}

export async function removeJSON(name) {
  if (useBlob) {
    const { del } = await blobApi();
    try { await del(PREFIX + name); } catch (e) { /* already gone */ }
    return;
  }
  try { await fs.unlink(path.join(LOCAL_DIR, name)); } catch (e) { /* already gone */ }
}

/** Read-modify-write with retries on concurrent changes. fn(data) returns the new data. */
export async function updateJSON(name, fn, tries = 4) {
  for (let i = 0; i < tries; i++) {
    const { data, etag } = await readJSON(name);
    const next = await fn(data);
    if (next === undefined) return data;
    try { await writeJSON(name, next, etag); return next; }
    catch (e) { if (!(e instanceof Conflict) || i === tries - 1) throw e; }
  }
}

/** Binary files (exercise clips). Returns { body, type, size } or null when missing. */
export async function readBin(name) {
  if (useBlob) {
    const { get } = await blobApi();
    let r = null;
    try { r = await get(PREFIX + name, { access: 'private', useCache: false }); }
    catch (e) { if (/not.?found/i.test(String(e && (e.name + e.message)))) r = null; else throw e; }
    if (!r || r.statusCode !== 200 || !r.stream) return null;
    return { body: r.stream, type: r.blob.contentType || 'application/octet-stream', size: r.blob.size };
  }
  try {
    const file = path.join(LOCAL_DIR, name);
    const [buf, type] = await Promise.all([fs.readFile(file), fs.readFile(file + '.type', 'utf8').catch(() => 'application/octet-stream')]);
    return { body: buf, type, size: buf.length };
  } catch (e) {
    if (e.code === 'ENOENT') return null;
    throw e;
  }
}
export async function writeBin(name, buf, type) {
  if (useBlob) {
    const { put } = await blobApi();
    await put(PREFIX + name, buf, { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: type });
    return;
  }
  const file = path.join(LOCAL_DIR, name);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, buf); await fs.writeFile(file + '.type', type);
}
export async function removeBin(name) {
  await removeJSON(name);
  if (!useBlob) try { await fs.unlink(path.join(LOCAL_DIR, name + '.type')); } catch (e) { /* gone */ }
}
