import { db, fail, uid, token, digits, sha, keyed, pinHash, same, now, today, text, phone, pin, int } from './lib.js';
import { settingsOf } from './core.js';
import { papersOf } from './papers.js';
import { tell, says } from './notify.js';

const LIFE = 90 * 864e5;
// Each app keeps its own sign-in, so one phone can hold a vendor, a rider and a customer with different numbers.
// 'wj' is the older sign-in that all apps shared. An app uses it until it gets its own. '0' means signed out of this app.
const NAMES = { vendor: 'wj_v', customer: 'wj_c', rider: 'wj_r' };
const cookieOf = (req, name) => new RegExp(`(?:^|;\\s*)${name}=([a-f0-9]{64}|0)(?:;|$)`).exec(req.headers.get('cookie') || '')?.[1];
const tokenOf = (req, app) => { const t = (NAMES[app] && cookieOf(req, NAMES[app])) || cookieOf(req, 'wj'); return t === '0' ? null : t; };
const ownerOf = async (env, t) => (t ? db(env).one('SELECT u.id,u.phone,u.name FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires>?', await sha(t), now(env)) : null);
export const appOf = (req) => { const a = req.headers.get('x-for'); return Object.hasOwn(NAMES, a) ? a : null; };
export const userOf = (env, req) => ownerOf(env, tokenOf(req, env.app));
// Every person signed in on this phone, in any app. 'but' leaves one app out.
export async function everyone(env, req, but) {
  const ts = [...new Set(Object.keys(NAMES).filter((a) => a !== but).map((a) => tokenOf(req, a)).filter(Boolean))], us = await Promise.all(ts.map((t) => ownerOf(env, t)));
  return [...new Set(us.filter(Boolean).map((u) => u.id))];
}
async function open(env, userId) {
  const t = token();
  await db(env).batch([db(env).q('DELETE FROM sessions WHERE expires<?', now(env)), db(env).q('INSERT INTO sessions(token_hash,user_id,expires) VALUES(?,?,?)', await sha(t), userId, now(env) + LIFE)]);
  return `${NAMES[env.app] || 'wj'}=${t}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${LIFE / 1000}`;
}
export async function close(env, req) {
  const own = NAMES[env.app], t = own ? cookieOf(req, own) : cookieOf(req, 'wj');
  if (t && t !== '0') await db(env).run('DELETE FROM sessions WHERE token_hash=?', await sha(t));
  if (own) return `${own}=0; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${LIFE / 1000}`;
  return 'wj=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0';
}
async function check(env, u, p) {
  const D = db(env);
  if (u.locked_until > now(env)) fail('locked', 'Too many wrong tries. Wait 15 minutes', 429);
  if (same(await pinHash(env, p, u.pin_salt), u.pin_hash)) { if (u.fails) await D.run('UPDATE users SET fails=0 WHERE id=?', u.id); return u; }
  const lock = u.fails + 1 >= 5;
  await D.run('UPDATE users SET fails=?, locked_until=? WHERE id=?', lock ? 0 : u.fails + 1, lock ? now(env) + 9e5 : 0, u.id);
  return fail('wrong_login', 'Wrong mobile number or PIN', 401);
}
const byPhone = (env, ph) => db(env).one('SELECT * FROM users WHERE phone=?', ph);
export async function login(env, b) {
  const ph = phone(b.phone), u = await byPhone(env, ph);
  if (!u) { await pinHash(env, String(b.pin), 'none'); fail('wrong_login', 'Wrong mobile number or PIN', 401); }
  await check(env, u, String(b.pin));
  return open(env, u.id);
}
// One mobile number is one login. If it exists already, the old PIN is needed.
async function getOrMake(env, me, b, name) {
  const ph = phone(b.phone);
  if (me) { if (me.phone !== ph) fail('other_phone', 'You are signed in with a different mobile number', 409); return { user: me, cookie: null }; }
  const old = await byPhone(env, ph);
  if (old) { await check(env, old, String(b.pin)).catch((e) => { if (e.code === 'wrong_login') fail('has_login', 'This number already has a PIN. Enter that PIN', 409); throw e; }); return { user: old, cookie: await open(env, old.id) }; }
  const salt = token(), id = uid(), h = await pinHash(env, pin(b.pin), salt);
  await db(env).run('INSERT INTO users(id,phone,name,pin_hash,pin_salt,created) VALUES(?,?,?,?,?,?)', id, ph, name, h, salt, now(env));
  return { user: { id, phone: ph, name }, cookie: await open(env, id) };
}
export async function apply(env, me, b) {
  const D = db(env), name = text(b.name, 'name', 60), biz = text(b.business, 'business name', 60), city = text(b.city, 'city', 60), size = int(b.size ?? 0, 'number of customers', 0, 100000);
  if (b.agree !== true) fail('agree', 'Please confirm the licence line', 400);
  const { user, cookie } = await getOrMake(env, me, b, name);
  if (await D.one('SELECT id FROM vendors WHERE owner_id=?', user.id)) return { cookie, already: true };
  let code; do code = biz.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase().padEnd(3, 'W') + digits(4); while (await D.one('SELECT id FROM vendors WHERE code=?', code));
  await D.run('INSERT INTO vendors(id,owner_id,name,city,phone,size,code,created) VALUES(?,?,?,?,?,?,?,?)', uid(), user.id, biz, city, user.phone, size, code, now(env));
  return { cookie };
}
export async function invite(env, table, row) {
  const code = digits(6);
  await db(env).run(`UPDATE ${table} SET invite_hash=?, invite_fails=0 WHERE id=?`, await keyed(env, `inv:${row.id}:${code}`), row.id);
  return code;
}
// role: 'customer' or 'rider'. The vendor added the number and shared a 6-digit code.
export async function joinInvite(env, me, b, role) {
  const D = db(env), ph = phone(b.phone), code = String(b.code || '').replace(/\D/g, ''), table = role === 'rider' ? 'riders' : 'customers';
  const rows = await D.all(`SELECT x.*, v.status vstatus FROM ${table} x JOIN vendors v ON v.id=x.vendor_id WHERE x.phone=? AND x.invite_hash IS NOT NULL AND x.invite_fails<5 ${role === 'rider' ? 'AND x.active=1' : ''}`, ph);
  let hit = null;
  for (const r of rows) if (same(await keyed(env, `inv:${r.id}:${code}`), r.invite_hash)) hit = r;
  if (!hit) { if (rows.length) await D.run(`UPDATE ${table} SET invite_fails=invite_fails+1 WHERE phone=? AND invite_hash IS NOT NULL`, ph); fail('bad_invite', 'This number and code do not match. Ask your vendor for a new code', 401); }
  const { user, cookie } = await getOrMake(env, me, b, hit.name);
  await D.run(`UPDATE ${table} SET user_id=?, invite_hash=NULL WHERE id=?`, user.id, hit.id);
  return { cookie, id: hit.id };
}
export async function joinVendor(env, me, b) {
  const D = db(env), v = await D.one(`SELECT * FROM vendors WHERE code=? AND status='Active'`, String(b.vendor || '').trim().toUpperCase());
  if (!v) fail('no_vendor', 'Code not found. Ask your vendor', 404);
  const ph = phone(b.phone), name = text(b.name, 'name', 60);
  const old = await D.one('SELECT * FROM customers WHERE vendor_id=? AND phone=?', v.id, ph);
  if (old && !(me && old.user_id === me.id)) fail('use_invite', 'Your vendor already added this number. Ask them for your 6-digit join code', 409);
  const { user, cookie } = await getOrMake(env, me, b, name);
  if (old) return { cookie, id: old.id };
  const id = uid();
  await D.run('INSERT INTO customers(id,vendor_id,user_id,name,phone,created,leave_ok) VALUES(?,?,?,?,?,?,?)', id, v.id, user.id, name, user.phone, now(env), settingsOf(v).leave ? 1 : 0); await tell(env, says.joined(v, name));
  return { cookie, id };
}
export async function resetPin(env, b) {
  const D = db(env), ph = phone(b.phone), u = await byPhone(env, ph), p = pin(b.pin);
  if (!u || !u.reset_hash || u.locked_until > now(env)) fail('bad_reset', 'This number and code do not match', 401);
  const [until, h] = u.reset_hash.split(':');
  if (Number(until) < now(env) || !same(await keyed(env, `rst:${u.id}:${b.code}`), h)) {
    const lock = u.fails + 1 >= 5; await D.run('UPDATE users SET fails=?, locked_until=? WHERE id=?', lock ? 0 : u.fails + 1, lock ? now(env) + 9e5 : 0, u.id); fail('bad_reset', 'This number and code do not match', 401);
  }
  const salt = token();
  await D.batch([D.q('UPDATE users SET pin_hash=?, pin_salt=?, reset_hash=NULL, fails=0, locked_until=0 WHERE id=?', await pinHash(env, p, salt), salt, u.id), D.q('DELETE FROM sessions WHERE user_id=?', u.id)]);
  return open(env, u.id);
}
export async function roles(env, u) {
  const D = db(env);
  const [v, c, r] = await Promise.all([D.one('SELECT id,name,status,reason,code FROM vendors WHERE owner_id=?', u.id),
    D.all('SELECT c.id, v.name vendor, v.status FROM customers c JOIN vendors v ON v.id=c.vendor_id WHERE c.user_id=?', u.id), D.all('SELECT r.id, v.name vendor FROM riders r JOIN vendors v ON v.id=r.vendor_id WHERE r.user_id=? AND r.active=1', u.id)]);
  if (v) v.docs = await papersOf(env, v.id);
  return { user: u, vendor: v, customers: c, riders: r, today: today(env) };
}
