// The admin site. Each admin signs in with a user name or mobile number, and a password. Both are kept in admins.phone.
// The admin key makes the first admin, and sets a new password when someone forgot theirs.
import { papersOf, photo, KINDS } from './papers.js';
import { tell, says } from './notify.js';
import { fail, db, now, today, digits, keyed, pinHash, uid, token, sha, phone, text, same, addDays, monthStart } from './lib.js';

const DAYS = 30, TRIES = 5, LOCK = 15 * 6e4, cookie = (v, age) => `wa=${v}; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;
const right = async (env, k) => env.ADMIN_KEY && env.ADMIN_KEY.length >= 24 && same(await keyed(env, 'a' + k), await keyed(env, 'a' + env.ADMIN_KEY));
const passOf = (req) => /(?:^|;\s*)wa=([0-9a-f]{64})(?:;|$)/.exec(req.headers.get('cookie') || '')?.[1];
const password = (v) => { if (typeof v !== 'string' || v.length < 10 || v.length > 100) fail('weak', 'Use 10 letters or more in the password'); if (/^(.)\1+$/.test(v) || v.replace(/admin|password|qwerty|\d/gi, '').length < 4) fail('weak', 'This password is too easy to guess. Mix words and numbers'); return v; };
const login = (v) => { const s = String(v ?? '').trim().toLowerCase(); return /^[a-z][a-z0-9._-]{2,29}$/.test(s) ? s : phone(v); };
const hash = (env, p, salt) => pinHash(env, 'admin:' + p, salt);
async function open(env, id) {
  const t = token(), D = db(env); await D.batch([D.q('DELETE FROM admin_sessions WHERE expires<?', now(env)), D.q('INSERT INTO admin_sessions(token_hash,admin_id,expires) VALUES(?,?,?)', await sha(t), id, now(env) + DAYS * 864e5)]);
  return cookie(t, DAYS * 86400);
}
// Counts the try first, so many tries at the same moment cannot pass the limit.
async function tryOnce(env, a) {
  const D = db(env), t = now(env); if (a.locked_until > t) fail('locked', 'Too many wrong tries. Wait 15 minutes', 429);
  await D.run('UPDATE admins SET locked_until=CASE WHEN fails+1>=?1 THEN ?2 ELSE locked_until END, fails=CASE WHEN fails+1>=?1 THEN 0 ELSE fails+1 END WHERE id=?3', TRIES, t + LOCK, a.id);
}
const DO = { approve: ['Applied', 'Active'], refuse: ['Applied', 'Closed'], suspend: ['Active', 'Suspended'], resume: ['Suspended', 'Active'], close: ['Suspended', 'Closed'] };

// Returns { body, cookie }. limit() stops people who guess.
export async function admin(env, req, path, b, limit) {
  const D = db(env), day = today(env), t = passOf(req); let me = null;
  if (path === 'logout') { if (t) await D.run('DELETE FROM admin_sessions WHERE token_hash=?', await sha(t)); return { body: {}, cookie: cookie('', 0) }; }
  if (path === 'login') {
    await limit(); const a = await D.one('SELECT * FROM admins WHERE phone=?', login(b.phone)), p = typeof b.password === 'string' ? b.password.slice(0, 100) : '';
    if (a) await tryOnce(env, a); const h = await hash(env, p, a?.pass_salt || 'none'); if (!a?.pass_hash || !same(h, a.pass_hash)) fail('wrong_login', 'Wrong user name or password', 401);
    await D.run('UPDATE admins SET fails=0, locked_until=0 WHERE id=?', a.id); return { body: {}, cookie: await open(env, a.id) };
  }
  // First admin or forgotten password: with the admin key. A person another admin added: with their code.
  if (path === 'setup') {
    await limit(); const ph = login(b.phone), a = await D.one('SELECT * FROM admins WHERE phone=?', ph), k = String(b.key ?? '').trim(), byKey = await right(env, k), bad = () => fail('admin', 'Wrong user name, key or code', 401);
    if (!byKey) { if (!a) bad(); await tryOnce(env, a); if (!a.code_hash || a.code_until < now(env) || !same(await keyed(env, `adc:${a.id}:${k}`), a.code_hash)) bad(); }
    const name = text(b.name, 'name', 60), salt = token(), h = await hash(env, password(b.password), salt), id = a?.id || uid();
    await D.batch([D.q('INSERT INTO admins(id,name,phone,pass_hash,pass_salt,created) VALUES(?1,?2,?3,?4,?5,?6) ON CONFLICT(phone) DO UPDATE SET name=?2, pass_hash=?4, pass_salt=?5, code_hash=NULL, code_until=0, fails=0, locked_until=0', id, name, ph, h, salt, now(env)),
      D.q('DELETE FROM admin_sessions WHERE admin_id=?', id), D.q('INSERT INTO admin_log(at,by_name,action,who) VALUES(?,?,?,?)', now(env), name, a?.pass_hash ? 'password' : 'joined', name)]);
    return { body: {}, cookie: await open(env, id) };
  }
  if (t) me = await D.one('SELECT a.id,a.name FROM admin_sessions s JOIN admins a ON a.id=s.admin_id WHERE s.token_hash=? AND s.expires>?', await sha(t), now(env));
  if (!me) { const k = req.headers.get('x-admin-key'); if (!k) fail('admin', 'Please sign in', 401); await limit(); if (!(await right(env, k))) fail('admin', 'Wrong admin key', 401); me = { id: '', name: 'Admin key' }; }
  const log = (action, who, note = null) => D.q('INSERT INTO admin_log(at,by_name,action,who,note) VALUES(?,?,?,?,?)', now(env), me.name, action, who, note);
  if (path === 'doc') return photo(env, b);
  if (path === 'list') { const docs = await D.all('SELECT vendor_id,kind,number,at FROM vendor_docs ORDER BY kind'); return { body: { vendors: (await D.all(`SELECT v.id,v.name,v.city,v.phone,v.size,v.code,v.status,v.reason,v.created,v.active_from,u.name owner,(SELECT COUNT(*) FROM customers c WHERE c.vendor_id=v.id) customers,(SELECT COUNT(*) FROM riders r WHERE r.vendor_id=v.id AND active=1) riders,(SELECT MAX(date) FROM deliveries d WHERE d.vendor_id=v.id AND d.given>0) last,(SELECT COALESCE(SUM(given),0) FROM deliveries d WHERE d.vendor_id=v.id AND d.date>=?) jars FROM vendors v JOIN users u ON u.id=v.owner_id ORDER BY v.created DESC LIMIT 500`, monthStart(day))).map((v) => ({ ...v, docs: docs.filter((x) => x.vendor_id === v.id) })), deletions: await D.all('SELECT * FROM deletion_requests WHERE done=0 ORDER BY id'), me: me.id, name: me.name, admins: await D.all('SELECT id,name,phone,pass_hash IS NOT NULL ready FROM admins ORDER BY created'), log: await D.all('SELECT at,by_name,action,who,note FROM admin_log ORDER BY id DESC LIMIT 50'), today: day, week: addDays(day, -7), two: addDays(day, -14) } }; }
  if (path === 'vendor') {
    const v = await D.one('SELECT * FROM vendors WHERE id=?', String(b.id)), to = Object.hasOwn(DO, b.action) && DO[b.action]; if (!v || !to || v.status !== to[0]) fail('state', 'This vendor has already changed', 409);
    if (b.action === 'approve' && (await papersOf(env, v.id)).length < KINDS.length) fail('papers', 'Both licences are needed before you approve', 409);
    const on = to[1] === 'Active', why = on ? null : text(b.reason, 'reason', 200);
    const [r] = await D.batch([D.q('UPDATE vendors SET status=?, reason=?, active_from=COALESCE(active_from,?) WHERE id=? AND status=?', to[1], why, on ? now(env) : null, v.id, to[0]), log(b.action, v.name, why)]);
    if (!r.meta.changes) fail('state', 'This vendor has already changed', 409); const say = { approve: says.open, suspend: says.stopped, resume: says.again }[b.action]; if (say) await tell(env, say(v, why)); if (b.action === 'refuse') await D.run('DELETE FROM vendor_docs WHERE vendor_id=?', v.id); return { body: {} };
  }
  if (path === 'reset') { const u = await D.one('SELECT id FROM users WHERE phone=?', phone(b.phone)); if (!u) fail('not_found', 'No login with this number', 404); const code = digits(8); await D.batch([D.q('UPDATE users SET reset_hash=? WHERE id=?', `${now(env) + 864e5}:${await keyed(env, `rst:${u.id}:${code}`)}`, u.id), log('reset', phone(b.phone))]); return { body: { code } }; }
  if (path === 'deletion') { const x = await D.one('SELECT * FROM deletion_requests WHERE id=? AND done=0', Number(b.id) || 0); if (!x) fail('state', 'This is already done', 409); await D.batch([D.q('UPDATE deletion_requests SET done=1 WHERE id=?', x.id), log('deletion', x.phone)]); return { body: {} }; }
  if (path === 'add') {
    const name = text(b.name, 'name', 60), ph = login(b.phone), a = await D.one('SELECT * FROM admins WHERE phone=?', ph); if (a?.pass_hash) fail('state', 'This user is already an admin', 409);
    const id = a?.id || uid(), code = digits(8);
    await D.batch([D.q('INSERT INTO admins(id,name,phone,code_hash,code_until,created) VALUES(?1,?2,?3,?4,?5,?6) ON CONFLICT(phone) DO UPDATE SET name=?2, code_hash=?4, code_until=?5, fails=0, locked_until=0 WHERE pass_hash IS NULL', id, name, ph, await keyed(env, `adc:${id}:${code}`), now(env) + 864e5, now(env)), log('add', name)]);
    return { body: { code } };
  }
  if (path === 'remove') { const a = await D.one('SELECT * FROM admins WHERE id=?', String(b.id)); if (!a) fail('state', 'This admin is already removed', 409); if (a.id === me.id) fail('self', 'You cannot remove yourself', 409); await D.batch([D.q('DELETE FROM admin_sessions WHERE admin_id=?', a.id), D.q('DELETE FROM admins WHERE id=?', a.id), log('remove', a.name)]); return { body: {} }; }
  return fail('not_found', 'Not found', 404);
}
