import { readFileSync, readdirSync } from 'node:fs';
import { getPlatformProxy } from 'wrangler';
import worker from '../src/index.js';
export async function start(day = '2027-01-01', hour = 21) {
  const p = await getPlatformProxy({ configPath: new URL('../wrangler.jsonc', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'), persist: false });
  const dir = new URL('../migrations/', import.meta.url), sql = readdirSync(dir).sort().flatMap((f) => readFileSync(new URL(f, dir), 'utf8').replace(/^--.*$/gm, '').split(/;[ \t]*\r?\n/)).map((s) => s.trim()).filter(Boolean);
  await p.env.DB.batch(sql.map((s) => p.env.DB.prepare(s)));
  let queries = 0, most = 0;
  const count = (st) => new Proxy(st, { get: (t, k) => (k === 'bind' ? (...a) => count(t.bind(...a)) : ['first', 'all', 'run'].includes(k) ? (...a) => { queries++; return t[k](...a); } : k === 'raw_' ? t : typeof t[k] === 'function' ? t[k].bind(t) : t[k]) });
  const DB = { prepare: (q) => count(p.env.DB.prepare(q)), batch: (l) => { queries++; return p.env.DB.batch(l.map((s) => s.raw_)); } };
  const env = { DB, PEPPER: 'test-pepper', ADMIN_KEY: 'test-admin-key-test-admin-key', NOW: 0 };
  const T = {
    env, stop: () => p.dispose(), sql: (q, ...a) => p.env.DB.prepare(q).bind(...a).all().then((r) => r.results), most: () => most,
    at: (d, h) => { env.NOW = Date.parse(d + 'T00:00:00Z') - 5.5 * 36e5 + h * 36e5; },
    app: () => {
      let cookie = '';
      const go = (method, path, body, headers = {}) => { queries = 0; return worker.fetch(new Request('https://x.test/api/' + path, { method, headers: { cookie, 'x-app': '1', ...headers }, body: body && JSON.stringify(body) }), env).then(async (r) => { most = Math.max(most, queries); const c = r.headers.get('set-cookie'); if (c) cookie = c.split(';')[0]; return { ...(await r.json()), status: r.status }; }); };
      const must = async (r) => { const x = await r; if (x.status !== 200) throw new Error(`${x.status} ${x.code}: ${x.error}`); return x; };
      return { get: (p) => must(go('GET', p)), post: (p, b = {}, h) => must(go('POST', p, b, h)), try: (m, p, b, h) => go(m, p, b, h) };
    },
  };
  T.at(day, hour);
  // Both licences, as if the vendor had sent them.
  T.papers = (ph) => T.sql(`INSERT INTO vendor_docs(vendor_id,kind,number,photo,at) SELECT id,k.column1,'12345678901234',x'ffd8ff',0 FROM vendors, (VALUES('fssai'),('municipal')) k WHERE phone=?`, ph);
  T.vendor = async (phone = '9800000001', business = 'ABC Water') => {
    const v = T.app(); await v.post('auth/apply', { phone, pin: '482913', name: 'Asha', business, city: 'Pune', size: 100, agree: true }); await T.papers(phone);
    const a = T.app(), h = { 'x-admin-key': env.ADMIN_KEY }, l = await a.try('GET', 'admin/list', null, h), row = l.vendors.find((x) => x.name === business); await a.post('admin/vendor', { id: row.id, action: 'approve' }, h); v.code = row.code; return v;
  };
  return T;
}
export const ALL = 127;
export const id = () => crypto.randomUUID();
export async function shop(T, set = {}) {
  const v = await T.vendor(); await v.post('vendor/setting', { key: 'price', value: 2000 }); for (const [key, value] of Object.entries(set)) await v.post('vendor/setting', { key, value });
  await v.post('vendor/stock', { kind: 'new', n: 100, where: 'full' }); const r = await v.post('vendor/rider/add', { name: 'Raju', phone: '9800000002', capacity: 60 }); const rider = T.app(); await rider.post('auth/invite', { role: 'rider', phone: '9800000002', code: r.code, pin: '739102' }); return { v, rider, rid: r.id };
}
export const addC = (v, o = {}) => v.post('vendor/customer/add', { name: 'Sharma', phone: '9800000010', address: 'Flat 302', qty: 2, days: ALL, ...o }).then((x) => x.id);
export const joinC = async (T, v, cid, phone = '9800000010') => { const c = T.app(), { code } = await v.post('vendor/customer/invite', { id: cid }); await c.post('auth/invite', { role: 'customer', phone, code, pin: '640182' }); return c; };
