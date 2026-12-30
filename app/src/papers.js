// Licence papers. The vendor sends a number and a photo of each one. Only admins can open the photos.
import { db, fail, now } from './lib.js';
export const KINDS = ['fssai', 'municipal'], MAX = 900000;
const kindOf = (k) => (KINDS.includes(k) ? k : fail('bad_kind', 'Check: licence'));
export const papersOf = (env, vendorId) => db(env).all('SELECT kind,number,at FROM vendor_docs WHERE vendor_id=? ORDER BY kind', vendorId);
export async function save(env, me, req, url) {
  const D = db(env), v = await D.one('SELECT id,status FROM vendors WHERE owner_id=?', me.id); if (!v || v.status === 'Closed') fail('not_vendor', 'This number has no vendor account', 403);
  const kind = kindOf(url.searchParams.get('kind')); let number = ''; try { number = decodeURIComponent(req.headers.get('x-number') || '').trim(); } catch { /* checked below */ }
  if (kind === 'fssai') { number = number.replace(/[\s-]/g, ''); if (!/^\d{14}$/.test(number)) fail('bad_fssai', 'The FSSAI number has 14 numbers'); } else if (number.length < 3 || number.length > 40) fail('bad_licence', 'Check: municipal licence number');
  if (Number(req.headers.get('content-length')) > MAX) fail('too_big', 'This photo is too big', 413);
  const a = new Uint8Array(await req.arrayBuffer()); if (a.length > MAX) fail('too_big', 'This photo is too big', 413); if (a.length < 100 || a[0] !== 0xff || a[1] !== 0xd8 || a[2] !== 0xff) fail('bad_photo', 'Add a photo of the licence');
  await D.run('INSERT INTO vendor_docs(vendor_id,kind,number,photo,at) VALUES(?1,?2,?3,?4,?5) ON CONFLICT(vendor_id,kind) DO UPDATE SET number=?3, photo=?4, at=?5', v.id, kind, number, a.buffer, now(env));
}
export async function photo(env, q) {
  const x = await db(env).one('SELECT photo FROM vendor_docs WHERE vendor_id=? AND kind=?', String(q.get('id')), kindOf(q.get('kind'))); if (!x) fail('not_found', 'Not found', 404);
  return new Response(new Uint8Array(x.photo), { headers: { 'content-type': 'image/jpeg', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'" } });
}
