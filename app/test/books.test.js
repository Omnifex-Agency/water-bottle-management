import test from 'node:test';
import assert from 'node:assert/strict';
import { start, shop, addC, joinC } from './helpers.js';

test('dues: one row for each customer, promise, discount, and an entry cancelled', async () => {
  const T = await start('2027-01-01', 21); try {
    const { v } = await shop(T), a = await addC(v, { due: 50000, qty: 0, days: undefined }), b = await addC(v, { name: 'Khan', phone: '9800000011', due: 20000, qty: 0, days: undefined });
    let m = await v.get('vendor/money'); assert.deepEqual(m.dues.map((c) => [c.name, c.due, c.overdue]).sort(), [['Khan', 20000, 0], ['Sharma', 50000, 0]]);
    T.at('2027-01-20', 10); m = await v.get('vendor/money'); const s = m.dues.find((c) => c.id === a); assert.equal(s.overdue, 50000); assert.equal(s.days, 12);
    await v.post('vendor/due/promise', { id: a, date: '2027-01-20' }); assert.equal((await v.get('vendor/home')).needs.promised, 1); assert.equal((await v.try('POST', 'vendor/due/promise', { id: a, date: '2027-01-01' })).code, 'past');
    assert.equal((await v.try('POST', 'vendor/due/forgive', { id: b, kind: 'writeoff', amount: 20001, reason: 'x' })).code, 'too_much');
    await v.post('vendor/due/forgive', { id: b, kind: 'writeoff', amount: 5000, reason: 'Left the city' }); await v.post('vendor/payment/add', { id: b, kind: 'water', method: 'cash', amount: 15000 });
    m = await v.get('vendor/money'); assert.ok(!m.dues.some((c) => c.id === b)); const k = await v.get('vendor/month?m=2027-01'); assert.equal(k.paid, 15000); assert.equal(k.billed, 70000);
    const l = await v.get('vendor/ledger?id=' + b + '&from=2027-01-01'); assert.equal(l.left, 0); assert.deepEqual(l.rows.map((r) => [r.t, r.n, r.left]), [['bill', 20000, 20000], ['writeoff', -5000, 15000], ['water', -15000, 0]]); const late = await v.get('vendor/ledger?id=' + b + '&from=2027-01-10'); assert.equal(late.start, 20000); assert.equal(late.rows.length, 2);
    const p = (await v.get('vendor/customer?id=' + b)).payments.find((x) => x.kind === 'water'); await v.post('vendor/payment/cancel', { id: p.id, reason: 'Wrong customer' }); assert.equal((await v.get('vendor/ledger?id=' + b + '&from=2027-01-01')).left, 15000); assert.equal((await v.try('POST', 'vendor/payment/cancel', { id: p.id, reason: 'x' })).code, 'state');
    await v.post('vendor/payment/add', { id: a, kind: 'water', method: 'upi', amount: 1000 }); assert.equal((await v.get('vendor/money')).dues.find((c) => c.id === a).promise, null); assert.equal((await v.get('vendor/book')).now.bank, 1000); assert.equal((await v.get('vendor/book')).now.cash, 0);
  } finally { await T.stop(); }
});
test('money book: cash, bank, suppliers, riders, deposits and profit', async () => {
  const T = await start('2027-01-04', 21); try {
    const { v, rider, rid } = await shop(T, { deposit: 10000 }), c = await addC(v); T.at('2027-01-05', 8);
    await v.post('vendor/book/count', { cash: 100000, bank: 500000 }); let b = await v.get('vendor/book'); assert.deepEqual(b.now, { cash: 100000, bank: 500000 });
    await v.post('vendor/cost/add', { type: 'fuel', note: 'Diesel', amount: 30000, method: 'cash' }); assert.equal((await v.try('POST', 'vendor/cost/add', { type: 'fuel', amount: 1, date: '2027-01-06' })).code, 'future'); assert.equal((await v.try('POST', 'vendor/cost/add', { type: 'water', amount: 1, method: 'due' })).code, 'who');
    const sup = (await v.post('vendor/supplier/add', { name: 'RO Plant' })).id; await v.post('vendor/cost/add', { type: 'water', note: '50 jars', amount: 50000, method: 'due', supplier_id: sup }); await v.post('vendor/move/add', { kind: 'supplier_pay', supplier_id: sup, amount: 20000, method: 'bank' });
    await v.post('vendor/cost/add', { type: 'rider', note: 'Salary', amount: 80000, method: 'due', rider_id: rid, repeat: true }); await v.post('vendor/move/add', { kind: 'rider_pay', rider_id: rid, amount: 30000 }); await v.post('vendor/move/add', { kind: 'to_bank', amount: 10000 });
    let k = await v.get('vendor/costs'); assert.equal(k.suppliers[0].owe, 30000); assert.equal(k.riders[0].owe, 50000); assert.equal(k.repeats.length, 1);
    // 1000 − 300 diesel − 300 to the rider − 100 to the bank = 300 in cash. 5000 − 200 + 100 = 4900 in the bank.
    assert.deepEqual((await v.get('vendor/book')).now, { cash: 30000, bank: 490000 });
    await v.post('vendor/day/load', { rider: rid, n: 10 }); const board = await rider.get('rider/board?id=' + rid); await rider.post('rider/start', { rider: rid, n: 10 }); await rider.post('rider/sync', { rider: rid, entries: [{ id: crypto.randomUUID(), delivery: board.stops[0].id, given: 2, taken: 0, money: 0, deposit: 20000, method: 'cash' }] });
    b = await v.get('vendor/book'); assert.equal(b.now.cash, 30000, 'cash with the rider is not in the box yet'); assert.equal(b.withRiders, 20000);
    const run = (await v.get('vendor/day')).runs[0]; await v.post('vendor/day/close', { run: run.id, full: 8, empty: 0, cash: 15000, note: 'Lost a note' }); b = await v.get('vendor/book'); assert.equal(b.now.cash, 45000); assert.equal(b.withRiders, 0); assert.ok(b.rows.some((r) => r.k === 'rider_cash' && r.cash === 15000)); assert.equal(b.start.cash, 0); assert.equal(b.end.cash, 45000); assert.equal(b.rows.reduce((a, r) => a + r.cash, 0), 45000); assert.equal(b.rows.reduce((a, r) => a + r.bank, 0), 490000);
    k = await v.get('vendor/costs'); assert.equal(k.riders[0].owe, 45000, 'short cash is taken off the salary'); assert.equal((await v.get('vendor/home')).cashOut, 0);
    const r = await v.get('vendor/report'); assert.equal(r.sales, 4000); assert.equal(r.costs, 160000); assert.equal(r.profit, 4000 - 160000); assert.equal(r.deposits, 20000); assert.equal(r.depositIn, 20000); assert.equal(r.toSuppliers, 30000); assert.equal(r.toRiders, 45000); assert.deepEqual(r.types.map((t) => [t.type, t.n]), [['rider', 80000], ['water', 50000], ['fuel', 30000]]);
    const id = k.costs.find((x) => x.type === 'fuel').id; await v.post('vendor/cost/remove', { id }); k = await v.get('vendor/costs'); assert.equal(k.costs.find((x) => x.id === id).cancelled, 1, 'it stays in the list'); assert.equal((await v.get('vendor/book')).now.cash, 75000); assert.equal((await v.get('vendor/report')).costs, 130000);
    const w = await T.vendor('9811111111', 'XYZ Water'); assert.equal((await w.try('POST', 'vendor/move/add', { kind: 'rider_pay', rider_id: rid, amount: 1 })).code, 'not_found'); assert.equal((await w.try('GET', 'vendor/ledger?id=' + c)).code, 'not_found'); assert.deepEqual((await w.get('vendor/book')).now, { cash: 0, bank: 0 });
    assert.ok(T.most() <= 50);
  } finally { await T.stop(); }
});
