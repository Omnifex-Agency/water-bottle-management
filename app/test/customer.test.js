import test from 'node:test';
import assert from 'node:assert/strict';
import { start, shop, addC, joinC, id } from './helpers.js';

test('customer skips before the last time only, and big changes need the vendor', async (t) => {
  const T = await start('2027-01-01', 12); t.after(T.stop); const { v } = await shop(T); const cid = await addC(v), c = await joinC(T, v, cid); let b = await c.get('customer/board?id=' + cid); assert.equal(b.next.date, '2027-01-02'); assert.ok(b.next.canChange);
  await c.post('customer/delivery/change', { customer: cid, id: b.next.id, action: 'skip' }); assert.equal((await c.get('customer/board?id=' + cid)).next.status, 'Skipped'); await c.post('customer/delivery/change', { customer: cid, id: b.next.id, action: 'undo' });
  assert.equal((await c.post('customer/delivery/change', { customer: cid, id: b.next.id, action: 'qty', qty: 4 })).asked, undefined); assert.equal((await c.post('customer/delivery/change', { customer: cid, id: b.next.id, action: 'qty', qty: 6 })).asked, true); assert.equal((await c.get('customer/board?id=' + cid)).next.qty, 4);
  await v.post('vendor/request/decide', { id: (await v.get('vendor/inbox')).requests[0].id, ok: true }); assert.equal((await c.get('customer/board?id=' + cid)).next.qty, 6);
  T.at('2027-01-01', 19.99); await c.post('customer/delivery/change', { customer: cid, id: b.next.id, action: 'skip' }); T.at('2027-01-01', 20); assert.equal((await c.try('POST', 'customer/delivery/change', { customer: cid, id: b.next.id, action: 'undo' })).code, 'late');
  await c.post('customer/plan/act', { customer: cid, action: 'pause', from: '2027-01-03', to: '2027-01-05' }); b = await c.get('customer/board?id=' + cid); assert.equal(b.next.date, '2027-01-06'); await c.post('customer/plan/act', { customer: cid, action: 'resume' }); assert.equal((await c.get('customer/board?id=' + cid)).next.date, '2027-01-03');
});
test('UPI waits for the vendor; disputes keep the first count', async (t) => {
  const T = await start('2027-01-02', 9); t.after(T.stop); const { v } = await shop(T, { payWhen: 'each', upiId: 'abc@upi' }); const cid = await addC(v, { start: '2027-01-02' }), c = await joinC(T, v, cid); const s = (await v.get('vendor/day')).deliveries[0]; await v.post('vendor/day/record', { id: s.id, given: 2, taken: 0 });
  let b = await c.get('customer/board?id=' + cid); assert.equal(b.money.due, 4000); await c.post('customer/pay', { customer: cid, amount: 4000, ref: '123456789012' }); assert.equal((await c.get('customer/board?id=' + cid)).money.due, 4000); assert.equal((await v.get('vendor/home')).money, 0); assert.equal((await c.try('POST', 'customer/pay', { customer: cid, amount: 4000, ref: '123456789012' })).code, 'ref_used');
  await v.post('vendor/payment/decide', { id: (await v.get('vendor/money')).upi[0].id, ok: true }); assert.equal((await v.get('vendor/home')).money, 4000); assert.equal((await c.get('customer/board?id=' + cid)).money.due, 0);
  await c.post('customer/dispute', { customer: cid, id: s.id, given: 1, taken: 0 }); await v.post('vendor/dispute/decide', { id: (await v.get('vendor/inbox')).disputes[0].id, ok: true }); b = await c.get('customer/board?id=' + cid); assert.equal(b.jars, 1); const d = b.deliveries.find((x) => x.id === s.id); assert.equal(d.first_given, 2); assert.equal(d.given, 1);
  await v.post('vendor/bills/make', { id: cid }); assert.equal((await c.get('customer/board?id=' + cid)).money.credit, 2000);
});
test('ending a plan makes the last bill and a pickup; lost jars use the deposit first', async (t) => {
  const T = await start('2027-01-02', 9); t.after(T.stop); const { v } = await shop(T, { deposit: 15000 }); const cid = await addC(v, { start: '2027-01-02' }), c = await joinC(T, v, cid); const s = (await v.get('vendor/day')).deliveries[0]; await v.post('vendor/day/record', { id: s.id, given: 2, taken: 0, deposit: 30000 });
  assert.equal((await v.post('vendor/customer/lost', { id: cid, n: 1, charge: 15000 })).billed, 0); await c.post('customer/plan/act', { customer: cid, action: 'end' }); const b = await c.get('customer/board?id=' + cid); assert.equal(b.customer.plan, 'Ended'); assert.equal(b.money.due, 4000); assert.equal(b.next.kind, 'pickup'); assert.equal(b.deposit, 15000);
  assert.equal((await v.try('POST', 'vendor/payment/add', { id: cid, kind: 'deposit_refund', method: 'cash', amount: 15001 })).code, 'too_much'); await c.post('account/delete'); assert.equal((await c.try('GET', 'me')).status, 401); assert.equal((await v.get('vendor/customer?id=' + cid)).customer.name, 'Deleted customer');
});
