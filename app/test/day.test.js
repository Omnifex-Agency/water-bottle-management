import test from 'node:test';
import assert from 'node:assert/strict';
import { start, shop, addC, joinC, id } from './helpers.js';

test('a full day: load, deliver, jars, cash, handover and bill', async (t) => {
  const T = await start(); t.after(T.stop); const { v, rider, rid } = await shop(T, { deposit: 15000 }); const cid = await addC(v), old = await addC(v, { name: 'Old', phone: '9800000011', jars: 3, due: 10000, deposit: 20000, qty: 1 });
  let o = await v.get('vendor/customer?id=' + old); assert.equal(o.jars, 3); assert.equal(o.money.due, 10000); assert.equal(o.deposit, 20000);
  T.at('2027-01-02', 7); assert.equal((await v.try('POST', 'vendor/day/load', { rider: rid, n: 61 })).code, 'too_heavy'); await v.post('vendor/day/load', { rider: rid, n: 10 }); assert.equal((await rider.try('POST', 'rider/start', { rider: rid, n: 9 })).code, 'count'); await rider.post('rider/start', { rider: rid, n: 10 });
  const b = await rider.get('rider/board?id=' + rid); assert.equal(b.stops.length, 2); const s1 = b.stops.find((x) => x.name === 'Sharma'), s2 = b.stops.find((x) => x.name === 'Old'); assert.equal(s1.collect.deposit, 30000); assert.equal(s2.collect.deposit, 0);
  const e = { id: id(), delivery: s1.id, given: 2, taken: 0, deposit: 30000, method: 'cash' }; const first = await rider.post('rider/sync', { rider: rid, entries: [e] }); assert.equal(first.results[0].status, 'Delivered'); assert.equal((await rider.post('rider/sync', { rider: rid, entries: [e] })).results[0].again, true);
  await rider.post('rider/sync', { rider: rid, entries: [{ id: id(), delivery: s2.id, given: 1, taken: 2, money: 10000, method: 'cash' }] });
  assert.equal((await v.get('vendor/home')).cashOut, 40000); const h = await v.get('vendor/home'); assert.equal(h.jars, 3); assert.equal(h.money, 10000); assert.equal(h.stock.owned, 100 + 3); assert.equal(h.stock.riders, 9);
  const run = (await v.get('vendor/day?date=2027-01-02')).runs[0]; assert.equal((await v.try('POST', 'vendor/day/close', { run: run.id, full: 7, empty: 1, cash: 40000 })).code, 'need_note'); assert.deepEqual((({ missing, short }) => ({ missing, short }))(await v.post('vendor/day/close', { run: run.id, full: 7, empty: 2, cash: 40000 })), { missing: 0, short: 0 });
  o = await v.get('vendor/customer?id=' + old); assert.equal(o.jars, 2); assert.equal(o.money.due, 0); assert.equal((await v.get('vendor/customer?id=' + cid)).deposit, 30000);
  T.at('2027-02-01', 9); let next = ''; let made = 0; while (next !== null) { const r = await v.post('vendor/bills/make', { after: next }); made += r.made; next = r.next; } assert.equal(made, 2); const c = await v.get('vendor/customer?id=' + cid); assert.equal(c.money.due, 4000); assert.equal(c.money.bills[0].due_date, '2027-02-08'); assert.equal((await v.post('vendor/bills/make', {})).made, 0);
  const k = await v.get('vendor/month?m=2027-01'); assert.equal(k.jars, 3); assert.equal(k.sales, 6000); assert.equal(k.success, 100); assert.equal(k.profit, null);
  assert.ok(T.most() <= 50, 'queries in one request: ' + T.most());
});
test('price change waits for the notice; old bills stay', async (t) => {
  const T = await start(); t.after(T.stop); const { v } = await shop(T); const cid = await addC(v); assert.equal((await v.post('vendor/setting', { key: 'price', value: 2200 })).from, '2027-01-16');
  for (const [d, amt] of [['2027-01-15', 4000], ['2027-01-16', 4400]]) { T.at(d, 9); const s = (await v.get('vendor/day?date=' + d)).deliveries.find((x) => x.status === 'Scheduled'); assert.equal((await v.post('vendor/day/record', { id: s.id, given: 2, taken: 2 })).amount, amt); } assert.equal((await v.get('vendor/customer?id=' + cid)).jars, 0);
});
test('a count corrected after the day is closed shows as a missing jar', async (t) => {
  const T = await start(); t.after(T.stop); const { v, rider, rid } = await shop(T); const cid = await addC(v); T.at('2027-01-02', 7);
  await v.post('vendor/day/load', { rider: rid, n: 5 }); await rider.post('rider/start', { rider: rid, n: 5 }); const s = (await rider.get('rider/board?id=' + rid)).stops[0];
  await rider.post('rider/sync', { rider: rid, entries: [{ id: id(), delivery: s.id, given: 2, taken: 0 }] }); const run = (await v.get('vendor/day')).runs[0]; await v.post('vendor/day/close', { run: run.id, full: 3, empty: 0, cash: 0 });
  assert.equal((await v.get('vendor/home')).stock.owned, 100); await v.post('vendor/delivery/correct', { id: s.id, given: 1, taken: 0 });
  assert.equal((await v.get('vendor/day')).runs[0].missing, 1); assert.equal((await v.get('vendor/home')).stock.owned, 99); const k = await v.get('vendor/month'); assert.equal(k.lost, 1); assert.equal(k.owned, 100);
  assert.equal((await v.get('vendor/customer?id=' + cid)).jars, 1);
});
