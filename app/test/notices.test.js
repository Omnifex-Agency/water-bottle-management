import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { start, shop, addC, joinC } from './helpers.js';

const b64 = (b) => Buffer.from(b).toString('base64url');
async function phones(T) {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), j = await crypto.subtle.exportKey('jwk', k.privateKey), calls = [];
  T.env.VAPID = JSON.stringify({ d: j.d, x: j.x, y: j.y }); T.env.SITE = 'https://x.test'; T.env.FETCH = async (url, o) => { calls.push({ url, ...o }); return new Response(null, { status: url.endsWith('gone') ? 410 : 201 }); };
  return { calls, check: async (c) => { const [, t, pub] = /^vapid t=(.+), k=(.+)$/.exec(c.headers.authorization), [h, p, s] = t.split('.'); assert.equal(pub.length, 87); assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k.publicKey, Buffer.from(s, 'base64url'), Buffer.from(h + '.' + p))); return JSON.parse(Buffer.from(p, 'base64url')); } };
}
const clock = async (T, max = 40) => { let n = 0, x = []; const go = () => worker.scheduled({}, T.env, { waitUntil: (p) => x.push(p) }); while (n++ < max) { await go(); while (x.length) await x.shift(); if (!(await T.sql(`SELECT 1 FROM vendors WHERE status='Active' AND job_day<'${new Date(T.env.NOW + 198e5).toISOString().slice(0, 10)}'`)).length) break; } };

test('alerts: the phone wakes up, asks for the text, and dead phones are removed', async () => {
  const T = await start('2027-01-01', 21); try {
    const P = await phones(T), { v } = await shop(T), cid = await addC(v, { due: 5000 }), c = await joinC(T, v, cid); assert.equal((await v.get('push/key')).key.length, 87);
    for (const e of ['https://evil.example/x', 'http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.evil.com/x', 'https://127.0.0.1/']) assert.equal((await v.try('POST', 'push/on', { endpoint: e })).code, 'bad_endpoint');
    const e1 = 'https://fcm.googleapis.com/fcm/send/abc', e2 = 'https://web.push.apple.com/gone'; await v.post('push/on', { endpoint: e1, lang: 'hi' }); await v.post('push/on', { endpoint: e2 });
    await c.post('customer/pay', { customer: cid, amount: 5000, ref: 'REF1234567' }); assert.equal(P.calls.length, 2); const jwt = await P.check(P.calls[0]); assert.equal(jwt.aud, new URL(P.calls[0].url).origin); assert.equal(jwt.sub, 'https://x.test'); assert.equal(P.calls[0].body, undefined, 'no names or money go to the push company');
    assert.equal((await T.sql('SELECT id FROM push_subs')).length, 1); let n = await v.post('push/new', { endpoint: e1 }); assert.equal(n.lang, 'hi'); assert.equal(n.list.length, 1); assert.match(n.list[0].text, /Sharma/); assert.equal(n.list[0].page, 'money'); assert.equal((await v.post('push/new', { endpoint: e1 })).list.length, 0);
    assert.equal((await c.post('push/new', { endpoint: e1 })).list.length, 0, 'another person cannot read it');
    let l = (await v.get('notices?app=vendor')).list; assert.equal(l[0].seen, 0); await v.post('notices/seen', { app: 'vendor', id: l[0].id }); assert.equal((await v.get('notices?app=vendor')).list[0].seen, 1);
    await v.post('vendor/payment/decide', { id: (await v.get('vendor/money')).upi[0].id, ok: true }); assert.match((await c.get('notices?app=customer')).list[0].en, /got your ₹50/);
    // At night nothing rings. It comes in the morning.
    T.at('2027-01-01', 23); const was = P.calls.length; await c.post('customer/extra', { customer: cid, qty: 1, date: '2027-01-03' }); assert.equal(P.calls.length, was); T.at('2027-01-02', 7.1); await clock(T); assert.ok(P.calls.length > was); assert.equal((await v.post('push/new', { endpoint: e1 })).list.length, 1);
    await v.post('push/off', { endpoint: e1 }); assert.equal((await T.sql('SELECT id FROM push_subs')).length, 0);
  } finally { await T.stop(); }
});
test('the clock makes bills on the 1st, once, and reminds before and after the last date', async () => {
  const T = await start('2027-01-10', 21); try {
    const { v, rid } = await shop(T), ids = []; for (let i = 0; i < 10; i++) ids.push(await addC(v, { name: 'C' + i, phone: '98000001' + String(i).padStart(2, '0') })); const c = await joinC(T, v, ids[3], '9800000103');
    T.at('2027-01-11', 9); await clock(T); assert.equal((await T.sql('SELECT id FROM bills')).length, 0, 'nothing in the middle of a month');
    for (const d of (await v.get('vendor/day')).deliveries) await v.post('vendor/day/record', { id: d.id, given: 2, taken: 0 });
    await v.post('vendor/cost/add', { type: 'rent', note: 'Store rent', amount: 500000, method: 'bank', repeat: true });
    T.at('2027-02-01', 4); await clock(T, 3); assert.equal((await T.sql('SELECT id FROM bills')).length, 0, 'too early in the morning'); T.at('2027-02-01', 9); await clock(T); await clock(T);
    const bills = await T.sql('SELECT * FROM bills'); assert.equal(bills.length, 10); assert.ok(bills.every((b) => b.amount === 4000 && b.due_date === '2027-02-08')); assert.match((await v.get('notices?app=vendor')).list.map((n) => n.en).join(), /10 bills made, ₹400 in all/); assert.match((await c.get('notices?app=customer')).list[0].en, /bill is ready: ₹40\. Pay by 8 Feb/);
    T.at('2027-02-06', 9); await clock(T); assert.match((await c.get('notices?app=customer')).list[0].en, /₹40 to pay to ABC Water by 8 Feb/);
    T.at('2027-02-09', 9); await clock(T); await clock(T); let l = (await c.get('notices?app=customer')).list; assert.match(l[0].en, /₹40 is still to pay/); assert.equal(l.length, 4); assert.match((await v.get('notices?app=vendor')).list[0].en, /10 customers are late: ₹400/); assert.equal((await v.post('vendor/due/remind-all')).sent, 0, 'already reminded today');
    T.at('2027-02-13', 9); assert.equal((await v.post('vendor/due/remind-all')).sent, 1); assert.equal((await v.post('vendor/due/remind-all')).sent, 0);
    const rents = async () => (await T.sql(`SELECT date FROM costs WHERE type='rent' ORDER BY date`)).map((x) => x.date); assert.deepEqual(await rents(), ['2027-01-11', '2027-02-11'].slice(0, 1)); await clock(T); assert.deepEqual(await rents(), ['2027-01-11', '2027-02-11']); assert.match((await v.get('notices?app=vendor')).list.map((n) => n.en).join(), /Store rent ₹5,000/); await v.post('vendor/repeat/stop', { id: (await v.get('vendor/costs')).repeats[0].id }); T.at('2027-03-15', 9); await clock(T); assert.equal((await rents()).length, 2);
    await v.post('vendor/setting', { key: 'autoBill', value: false });
  } finally { await T.stop(); }
});
test('two people ask for the same bill at the same moment: only one bill', async () => {
  const T = await start('2027-01-10', 21); try {
    const { v } = await shop(T), id = await addC(v); T.at('2027-01-11', 9); const d = (await v.get('vendor/day')).deliveries[0]; await v.post('vendor/day/record', { id: d.id, given: 2, taken: 0 });
    await Promise.all([1, 2, 3].map(() => v.post('vendor/bills/make', { id }))); const bills = await T.sql('SELECT * FROM bills'); assert.equal(bills.length, 1); assert.equal((await T.sql('SELECT bill_id FROM deliveries WHERE bill_id IS NOT NULL'))[0].bill_id, bills[0].id);
  } finally { await T.stop(); }
});
