import { Fail, fail, db, now, phone } from './lib.js';
import { admin } from './admin.js';
import * as A from './auth.js';
import * as V from './vendor.js';
import * as C from './customer.js';
import * as R from './rider.js';
import * as B from './books.js';
import * as N from './notify.js';
import * as P from './papers.js';
import { tick } from './clock.js';

const json = (o, status = 200, cookie) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...(cookie ? { 'set-cookie': cookie } : {}) } });
async function limit(env, name, req) { if (env.AUTH_LIMIT && !(await env.AUTH_LIMIT.limit({ key: `${name}:${req.headers.get('cf-connecting-ip') || 'x'}` })).success) fail('slow', 'Too many tries. Wait one minute', 429); }

async function api(req, env, url) {
  const p = url.pathname.slice(5), isPost = req.method === 'POST'; let b = {};
  // A licence photo comes as a plain file, not as JSON.
  if (p === 'vendor-paper' && isPost) { if (req.headers.get('x-app') !== '1') fail('bad_request', 'Bad request', 403); await limit(env, 'paper', req); env.app = 'vendor'; const u = await A.userOf(env, req); if (!u) fail('login', 'Please sign in', 401); await P.save(env, u, req, url); return json({ ok: true }); }
  if (isPost) { if (req.headers.get('x-app') !== '1') fail('bad_request', 'Bad request', 403); const raw = await req.text(); if (raw.length > 60000) fail('too_big', 'Too much data', 413); try { b = JSON.parse(raw || '{}'); } catch { fail('bad_json', 'Bad request'); } if (!b || typeof b !== 'object' || Array.isArray(b)) fail('bad_json', 'Bad request'); } else if (req.method !== 'GET') fail('method', 'Not allowed', 405);
  if (p.startsWith('admin/') && (isPost || p === 'admin/list' || p === 'admin/doc')) { const r = await admin(env, req, p.slice(6), isPost ? b : url.searchParams, () => limit(env, 'admin', req)); if (r instanceof Response) return r; return json(r.body, 200, r.cookie); }
  if (p === 'shop' && !isPost) { const v = await db(env).one(`SELECT name,city,code,phone,settings FROM vendors WHERE code=? AND status='Active'`, String(url.searchParams.get('code') || '').toUpperCase()); if (!v) fail('no_vendor', 'Code not found. Ask your vendor', 404); return json({ name: v.name, city: v.city, code: v.code, phone: JSON.parse(v.settings).whatsapp === false ? null : v.phone }); }
  if (p === 'delete-request' && isPost) { await limit(env, 'del', req); await db(env).run('INSERT INTO deletion_requests(phone,at) VALUES(?,?)', phone(b.phone), now(env)); return json({ ok: true }); }
  env.app = A.appOf(req); env.everyone = (but) => A.everyone(env, req, but);
  // The phone asks this when an alert comes. It is for everyone signed in on the phone.
  if (p === 'push/new' && isPost) { const us = await env.everyone(); if (!us.length) fail('login', 'Please sign in', 401); return json(await N.fresh(env, us, b)); }
  const me = await A.userOf(env, req);
  if (p.startsWith('auth/') && isPost) {
    const w = p.slice(5); if (w === 'logout') return json({ ok: true }, 200, await A.close(env, req)); await limit(env, 'auth', req);
    if (w === 'login') return json({ ok: true }, 200, await A.login(env, b)); if (w === 'reset') return json({ ok: true }, 200, await A.resetPin(env, b));
    const r = w === 'apply' ? await A.apply(env, me, b) : w === 'join' ? await A.joinVendor(env, me, b) : w === 'invite' ? await A.joinInvite(env, me, b, b.role === 'rider' ? 'rider' : 'customer') : fail('not_found', 'Not found', 404); return json({ ok: true, id: r.id }, 200, r.cookie);
  }
  if (!me) fail('login', 'Please sign in', 401); if (p === 'me') return json({ ...(await A.roles(env, me)), demo: env.DEMO === '1' });
  if (!isPost && Object.hasOwn(N.get, p)) return json(await N.get[p](env, me, url.searchParams)); if (isPost && Object.hasOwn(N.post, p)) return json({ ok: true, ...(await N.post[p](env, me, b)) }); if (p === 'account/delete' && isPost) { await C.removeAccount(env, me); return json({ ok: true }, 200, await A.close(env, req)); }
  const [area, ...rest] = p.split('/'), name = rest.join('/'), has = (o) => Object.hasOwn(o, name);
  if (area === 'vendor') { const v = await db(env).one('SELECT * FROM vendors WHERE owner_id=?', me.id); if (!v) fail('not_vendor', 'This number has no vendor account', 403); if (!(v.status === 'Active' || (v.status === 'Suspended' && !isPost))) fail('not_active', 'Your account is not active yet', 403); if (!isPost && has(V.get)) return json(await V.get[name](env, v, url.searchParams)); if (isPost && has(V.post)) return json({ ok: true, ...(await V.post[name](env, v, b, me)) }); }
  if (area === 'customer') { const x = await C.load(env, me, isPost ? b.customer : url.searchParams.get('id')); if (!isPost && name === 'board') return json(await C.board(env, x)); if (!isPost && name === 'ledger') return json(await B.ledger(env, x.c, B.ledgerFrom(env, url.searchParams))); if (isPost && has(C.post)) return json({ ok: true, ...(await C.post[name](env, x, b)) }); }
  if (area === 'rider') { const x = await R.load(env, me, isPost ? b.rider : url.searchParams.get('id')); if (!isPost && name === 'board') return json(await R.board(env, x)); if (isPost && name === 'start') return json({ ok: true, ...(await R.start(env, x, b)) }); if (isPost && name === 'sync') return json(await R.sync(env, x, b)); }
  return fail('not_found', 'Not found', 404);
}
export default {
  async scheduled(event, env, ctx) { ctx.waitUntil(tick({ ...env, wait: (p) => ctx.waitUntil(p) })); },
  async fetch(req, bindings, ctx) {
    const env = { ...bindings, wait: ctx && ((p) => ctx.waitUntil(p)) };
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) try { return await api(req, env, url); } catch (e) { if (e instanceof Fail) return json({ error: e.message, code: e.code }, e.status); console.error(e.stack || e); return json({ error: 'Something went wrong. Please try again', code: 'server' }, 500); }
    if (/^\/j\/[A-Za-z0-9]{1,12}\/?$/.test(url.pathname)) return env.ASSETS.fetch(new Request(new URL('/join/', url), req));
    return env.ASSETS.fetch(req);
  },
};
