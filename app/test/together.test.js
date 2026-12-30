// The four sides on one phone and through one day: admin, vendor, rider and customer.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { start, shop, addC } from './helpers.js';

// One phone: all the apps share one cookie jar, as in a real browser.
const phoneOf = (T) => {
  const jar = new Map();
  return (app) => async (path, body) => {
    const r = await worker.fetch(new Request('https://x.test/api/' + path, { method: body ? 'POST' : 'GET', headers: { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; '), 'x-app': '1', ...(app ? { 'x-for': app } : {}) }, body: body && JSON.stringify(body) }), T.env);
    const c = r.headers.get('set-cookie'); if (c) { const [k, v] = c.split(';')[0].split('='); if (/Max-Age=0/.test(c)) jar.delete(k); else jar.set(k, v); }
    return { status: r.status, ...(await r.json()) };
  };
};
test('three apps on one phone keep their own sign-in and their own alerts', async () => {
  const T = await start('2027-01-01', 10);
  try {
    const { v } = await shop(T), cid = await addC(v), code = (await v.post('vendor/customer/invite', { id: cid })).code;
    const on = phoneOf(T), V = on('vendor'), R = on('rider'), C = on('customer'), sw = on(''), who = async (a) => (await a('me')).user?.phone;
    assert.equal((await V('auth/login', { phone: '9800000001', pin: '482913' })).status, 200);
    assert.equal((await R('auth/login', { phone: '9800000002', pin: '739102' })).status, 200);
    assert.equal((await C('auth/invite', { role: 'customer', phone: '9800000010', code, pin: '640182' })).status, 200);
    assert.deepEqual([await who(V), await who(R), await who(C)], ['9800000001', '9800000002', '9800000010']);
    // One phone has one alert address. All three get their news on it.
    const endpoint = 'https://fcm.googleapis.com/fcm/send/one-phone'; for (const a of [V, R, C]) assert.equal((await a('push/on', { endpoint, lang: 'en' })).status, 200);
    await T.sql(`INSERT INTO notices(user_id,app,page,en,hi,at) SELECT id,'vendor','day','for vendor','x',? FROM users WHERE phone='9800000001'`, T.env.NOW); await T.sql(`INSERT INTO notices(user_id,app,page,en,hi,at) SELECT id,'customer','home','for customer','x',? FROM users WHERE phone='9800000010'`, T.env.NOW);
    assert.deepEqual((await sw('push/new', { endpoint })).list.map((n) => n.text).sort(), ['for customer', 'for vendor']);
    // Signing out of one app leaves the others alone.
    assert.equal((await R('push/off', { endpoint })).left, 2); await R('auth/logout', {});
    assert.equal((await R('me')).status, 401); assert.deepEqual([await who(V), await who(C)], ['9800000001', '9800000010']);
    assert.equal((await phoneOf(T)('')('push/new', { endpoint })).status, 401);
  } finally { await T.stop(); }
});
