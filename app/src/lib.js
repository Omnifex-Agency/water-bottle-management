export class Fail extends Error { constructor(code, msg, status = 400) { super(msg); this.code = code; this.status = status; } }
export const fail = (code, msg, status) => { throw new Fail(code, msg, status); };
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const enc = new TextEncoder();
export const uid = () => hex(crypto.getRandomValues(new Uint8Array(10)));
export const token = () => hex(crypto.getRandomValues(new Uint8Array(32)));
export const digits = (n) => { let s = ''; while (s.length < n) { const b = crypto.getRandomValues(new Uint8Array(1))[0]; if (b < 250) s += b % 10; } return s; };
export const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
export async function keyed(env, s) {
  if (!env.PEPPER) fail('setup', 'Server secret is missing', 500);
  const k = await crypto.subtle.importKey('raw', enc.encode(env.PEPPER), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(s)));
}
export async function pinHash(env, pin, salt) {
  const k = await crypto.subtle.importKey('raw', enc.encode(await keyed(env, 'pin:' + pin)), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 20000 }, k, 256));
}
export function same(a, b) { if (!a || !b || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

// India time. env.NOW is only used by the tests.
export const now = (env) => (env.NOW ? Number(env.NOW) : Date.now());
const IST = 5.5 * 3600e3, DAY = 864e5;
export const dateOf = (ms) => new Date(ms + IST).toISOString().slice(0, 10);
export const today = (env) => dateOf(now(env));
export const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
export const weekday = (d) => new Date(d + 'T00:00:00Z').getUTCDay();
export const at = (d, hour) => Date.parse(d + 'T00:00:00Z') - IST + hour * 3600e3;
export const monthStart = (d) => d.slice(0, 8) + '01';
export const monthEnd = (d) => { const [y, m] = d.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); };

export const text = (v, name, max = 120, min = 1) => { const s = typeof v === 'string' ? v.trim() : ''; if (s.length < min || s.length > max) fail('bad_' + name, `Check: ${name}`); return s; };
export const optText = (v, name, max = 200) => (v == null || v === '' ? '' : text(v, name, max));
export const int = (v, name, min = 0, max = 1e9) => { if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max) fail('bad_' + name, `Check: ${name}`); return v; };
export const oneOf = (v, name, list) => { if (!list.includes(v)) fail('bad_' + name, `Check: ${name}`); return v; };
export const date = (v, name = 'date') => { if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(v) || Number.isNaN(Date.parse(v)) || new Date(v).toISOString().slice(0, 10) !== v) fail('bad_' + name, `Check: ${name}`); return v; };
export const phone = (v) => { const s = String(v ?? '').replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, ''); if (!/^[6-9]\d{9}$/.test(s)) fail('bad_phone', 'Enter a 10 digit mobile number'); return s; };
export const pin = (v) => { if (typeof v !== 'string' || !/^\d{6}$/.test(v)) fail('bad_pin', 'PIN must be 6 numbers'); if (/^(\d)\1{5}$/.test(v) || '0123456789'.includes(v) || '9876543210'.includes(v)) fail('weak_pin', 'This PIN is too easy to guess'); return v; };

export const db = (env) => ({
  one: (q, ...a) => env.DB.prepare(q).bind(...a).first(),
  all: async (q, ...a) => (await env.DB.prepare(q).bind(...a).all()).results,
  run: (q, ...a) => env.DB.prepare(q).bind(...a).run(),
  q: (q, ...a) => env.DB.prepare(q).bind(...a),
  batch: async (list) => { const l = list.filter(Boolean); return l.length ? env.DB.batch(l) : []; },
});
export const own = async (env, v, table, id) => (await db(env).one(`SELECT * FROM ${table} WHERE id=? AND vendor_id=?`, String(id), v.id)) || fail('not_found', 'Not found', 404);
