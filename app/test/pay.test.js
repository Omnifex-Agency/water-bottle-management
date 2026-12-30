// Deposit, orders in the delivery list, and the sandbox payment.
import test from 'node:test';
import assert from 'node:assert/strict';
import { start, shop, addC, joinC } from './helpers.js';

test('a customer pays the plan deposit, also when the deposit was set after they joined', async () => {
  const T = await start('2027-01-01', 10); T.env.DEMO = '1'; try {
    const { v } = await shop(T), cid = await addC(v), c = await joinC(T, v, cid), left = async () => (await c.get('customer/board?id=' + cid)).depositLeft, seen = () => v.get('vendor/customer?id=' + cid);
    assert.equal(await left(), 0); await v.post('vendor/setting', { key: 'deposit', value: 15000 }); assert.equal(await left(), 0, 'old customers keep their terms'); assert.equal((await seen()).depositRate, 30000);
    assert.equal((await v.post('vendor/customer/deposit', { id: cid, amount: 30000 })).left, 30000); assert.equal(await left(), 30000); assert.match((await c.get('notices?app=customer')).list[0].en, /deposit of ₹300/);
    const pay = (o) => c.try('POST', 'customer/pay/test', { customer: cid, amount: 10000, kind: 'deposit', way: 'upi', ref: 'TESTAAAABBBB', result: 'ok', ...o });
    assert.equal((await pay({ amount: 30001 })).code, 'too_much'); assert.equal((await pay({ result: 'fail' })).paid, false); assert.equal(await left(), 30000);
    assert.equal((await pay()).paid, true); assert.equal((await pay()).paid, true, 'a second tap is safe'); assert.equal(await left(), 20000); assert.equal((await seen()).deposit, 10000); assert.match((await v.get('notices?app=vendor')).list[0].en, /paid ₹100 deposit/);
    await c.post('customer/pay', { customer: cid, amount: 20000, kind: 'deposit', ref: 'REF1234567' }); assert.equal(await left(), 0, 'being checked'); const p = (await v.get('vendor/money')).upi[0]; assert.equal(p.kind, 'deposit'); await v.post('vendor/payment/decide', { id: p.id, ok: true }); assert.equal((await seen()).deposit, 30000);
    assert.equal((await pay({ kind: 'water', amount: 4000, ref: 'TESTCCCCDDDD', way: 'card' })).paid, true); assert.equal((await seen()).money.credit, 4000);
    T.env.DEMO = '0'; assert.equal((await pay({ ref: 'TESTEEEEFFFF' })).status, 404, 'no test money in the real service');
  } finally { await T.stop(); }
});
test('an order shows in the delivery list before and after the vendor says yes', async () => {
  const T = await start('2027-01-01', 10); try {
    const { v } = await shop(T), cid = await addC(v), c = await joinC(T, v, cid), day = (d) => v.get('vendor/day' + (d ? '?date=' + d : ''));
    await c.post('customer/extra', { customer: cid, qty: 3, date: '2027-01-09' }); await c.post('customer/order/ask', { customer: cid, event: 'Wedding', date: '2027-01-20', time: '9 am', place: 'Hall', contact: 'A', contact_phone: '9800000033', qty: 90 });
    let d = await day(); assert.equal(d.waiting.requests[0].qty, 3); assert.equal(d.waiting.orders[0].event, 'Wedding'); assert.equal(d.later.length, 0);
    await v.post('vendor/request/decide', { id: d.waiting.requests[0].id, ok: true }); d = await day(); assert.equal(d.waiting.requests.length, 0); assert.deepEqual(d.later.map((x) => [x.date, x.qty]), [['2027-01-09', 3]]); assert.equal((await day('2027-01-09')).deliveries.find((x) => x.kind === 'extra').qty, 3);
    assert.ok(T.most() <= 50, 'queries ' + T.most());
  } finally { await T.stop(); }
});
