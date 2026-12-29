// Dues, costs, the cash book and the monthly profit.
import { db, fail, uid, now, today, at, addDays, daysBetween, dateOf, monthEnd, text, optText, int, oneOf, date, phone, own } from './lib.js';
import * as K from './core.js';
import { tell, says } from './notify.js';

export const COSTS = ['water', 'rider', 'fuel', 'rent', 'power', 'repair', 'jars', 'other'];
const month = (env, q) => (/^\d{4}-(0[1-9]|1[0-2])$/.test(q.get('m') || '') ? q.get('m') : today(env).slice(0, 7));
const next = (m) => addDays(monthEnd(m + '-01'), 1);
const cost = (v) => `costs WHERE vendor_id=${v} AND cancelled=0`;

// Money in the cash box and in the bank, before a day. Cash that a rider holds counts only after the day is closed.
export async function balance(env, vendorId, before = '9000-01-01') {
  const r = await db(env).one(`SELECT COALESCE(SUM(cash),0) cash, COALESCE(SUM(bank),0) bank FROM (
    SELECT SUM(CASE WHEN method='cash' THEN n ELSE 0 END) cash, SUM(CASE WHEN method<>'cash' THEN n ELSE 0 END) bank FROM (SELECT method, SUM(CASE WHEN kind IN ('water','deposit') THEN amount ELSE -amount END) n FROM payments WHERE vendor_id=?1 AND date<?2 AND status='Confirmed' AND method IN ('cash','upi','bank') AND kind IN ('water','deposit','refund','deposit_refund') AND (run_id IS NULL OR method<>'cash') GROUP BY method)
    UNION ALL SELECT SUM(cash_got), 0 FROM runs WHERE vendor_id=?1 AND status='Closed' AND closed<?3
    UNION ALL SELECT -SUM(CASE method WHEN 'cash' THEN amount ELSE 0 END), -SUM(CASE method WHEN 'bank' THEN amount ELSE 0 END) FROM ${cost('?1')} AND date<?2
    UNION ALL SELECT SUM(cash), SUM(bank) FROM moves WHERE vendor_id=?1 AND cancelled=0 AND date<?2)`, vendorId, before, at(before, 0));
  return { cash: r.cash, bank: r.bank };
}
// One number for each rider. Above zero: you still pay them. Below zero: an advance, or cash that was short.
export async function riderMoney(env, vendorId) {
  const l = await db(env).all(`SELECT r.id, r.name, r.active, COALESCE((SELECT SUM(amount) FROM ${cost('r.vendor_id')} AND rider_id=r.id AND method='due'),0) pay, COALESCE((SELECT SUM(CASE kind WHEN 'rider_pay' THEN amount ELSE -amount END) FROM moves WHERE vendor_id=r.vendor_id AND rider_id=r.id AND cancelled=0),0) paid, COALESCE((SELECT SUM(cash_due-cash_got) FROM runs x WHERE x.rider_id=r.id AND x.status='Closed'),0) short FROM riders r WHERE r.vendor_id=? ORDER BY r.active DESC, r.name`, vendorId);
  return l.map((r) => ({ ...r, owe: r.pay - r.paid - r.short }));
}
export const supplierMoney = (env, vendorId) => db(env).all(`SELECT s.id, s.name, s.phone, COALESCE((SELECT SUM(amount) FROM ${cost('s.vendor_id')} AND supplier_id=s.id AND method='due'),0) - COALESCE((SELECT SUM(amount) FROM moves WHERE vendor_id=s.vendor_id AND supplier_id=s.id AND cancelled=0),0) owe FROM suppliers s WHERE s.vendor_id=? ORDER BY s.name`, vendorId);

// What each customer owes in all: bills, finished event orders, and jars not on a bill yet.
export async function dues(env, v, known) {
  const D = db(env), day = today(env), [all, cs, un, os] = await Promise.all([known ?? K.moneyAll(env, v.id), D.all('SELECT id,name,phone,user_id IS NOT NULL app,reminded_at,promise FROM customers WHERE vendor_id=?', v.id),
    D.all(`SELECT customer_id id, SUM(amount) n FROM deliveries WHERE vendor_id=? AND bill_id IS NULL AND kind IN ('plan','extra') AND status IN ('Delivered','Partly delivered') GROUP BY customer_id`, v.id), D.all(`SELECT * FROM orders WHERE vendor_id=? AND status='Confirmed' AND date<=?`, v.id, day)]);
  const om = await K.ordersMoney(env, v.id, os), U = new Map(un.map((x) => [x.id, x.n])), E = new Map(); for (const o of os) { const m = om.get(o.id); if (!m.open && m.net < 0) E.set(o.customer_id, (E.get(o.customer_id) || 0) - m.net); }
  return cs.map((c) => { const m = all.get(c.id), late = m?.bills.filter((b) => b.status === 'Overdue').map((b) => b.due_date).sort()[0], event = E.get(c.id) || 0; return { ...c, bills: m?.due ?? 0, event, due: (m?.due ?? 0) + event, overdue: (m?.overdue ?? 0) + event, days: late ? daysBetween(late, day) : 0, unbilled: U.get(c.id) || 0 }; }).filter((c) => c.due > 0 || c.unbilled > 0);
}
// The full account of one customer: bills go up, payments go down. Event orders and deposits do not mix in.
export async function ledger(env, c, from) {
  const D = db(env), [bills, ps] = await Promise.all([D.all('SELECT id,from_date,to_date,jars,c_jars,amount,due_date,created FROM bills WHERE customer_id=?', c.id), D.all(`SELECT id,kind,method,amount,note,ref,date,at FROM payments WHERE customer_id=? AND order_id IS NULL AND status='Confirmed'`, c.id)]);
  const rows = [...bills.map((b) => ({ t: 'bill', at: b.created, date: dateOf(b.created), n: b.amount, from: b.from_date, to: b.to_date, jars: b.jars, c_jars: b.c_jars })), ...ps.map((p) => ({ t: p.kind, at: p.at, date: p.date, method: p.method, ref: p.ref, note: p.note, n: ['deposit', 'deposit_refund', 'deposit_use'].includes(p.kind) ? 0 : p.kind === 'refund' ? p.amount : -p.amount, amount: p.amount }))].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.at - b.at));
  let sum = 0, start = 0; const out = []; for (const r of rows) { sum += r.n; if (r.date < from) start = sum; else out.push({ ...r, left: sum }); }
  return { from, start, rows: out, left: sum, deposit: (await K.holding(env, c.id)).deposit, name: c.name, phone: c.phone };
}
export const ledgerFrom = (env, q) => (q.get('from') ? date(q.get('from')) : addDays(today(env).slice(0, 8) + '01', -62));

async function entries(env, v, m) {
  const D = db(env), a = m + '-01', b = next(m), [ps, rs, cs, ms] = await Promise.all([
    D.all(`SELECT p.date, p.at, p.kind, p.method, p.amount, p.ref, c.name FROM payments p JOIN customers c ON c.id=p.customer_id WHERE p.vendor_id=? AND p.date>=? AND p.date<? AND p.status='Confirmed' AND p.method IN ('cash','upi','bank') AND p.kind IN ('water','deposit','refund','deposit_refund') AND (p.run_id IS NULL OR p.method<>'cash') ORDER BY p.at DESC LIMIT 1500`, v.id, a, b),
    D.all(`SELECT x.closed, x.date day, x.cash_got, r.name FROM runs x JOIN riders r ON r.id=x.rider_id WHERE x.vendor_id=? AND x.status='Closed' AND x.closed>=? AND x.closed<? AND x.cash_got>0`, v.id, at(a, 0), at(b, 0)),
    D.all(`SELECT k.id, k.date, k.type, k.note, k.method, k.amount, COALESCE(s.name, r.name) name FROM costs k LEFT JOIN suppliers s ON s.id=k.supplier_id LEFT JOIN riders r ON r.id=k.rider_id WHERE k.vendor_id=? AND k.cancelled=0 AND k.date>=? AND k.date<? AND k.method IN ('cash','bank')`, v.id, a, b),
    D.all(`SELECT m.id, m.date, m.at, m.kind, m.cash, m.bank, m.note, COALESCE(s.name, r.name) name FROM moves m LEFT JOIN suppliers s ON s.id=m.supplier_id LEFT JOIN riders r ON r.id=m.rider_id WHERE m.vendor_id=? AND m.cancelled=0 AND m.date>=? AND m.date<?`, v.id, a, b)]);
  const side = (method, n) => (method === 'cash' ? { cash: n, bank: 0 } : { cash: 0, bank: n });
  const rows = [...ps.map((p) => ({ k: p.kind, date: p.date, at: p.at, name: p.name, note: p.ref || '', ...side(p.method, /refund/.test(p.kind) ? -p.amount : p.amount) })), ...rs.map((r) => ({ k: 'rider_cash', date: dateOf(r.closed), at: r.closed, name: r.name, note: '', cash: r.cash_got, bank: 0 })),
    ...cs.map((c) => ({ k: 'cost', type: c.type, date: c.date, at: at(c.date, 12), name: c.name, note: c.note, ...side(c.method, -c.amount) })), ...ms.map((x) => ({ k: x.kind, id: x.id, date: x.date, at: x.at, name: x.name, note: x.note, cash: x.cash, bank: x.bank }))];
  return { rows: rows.sort((x, y) => (x.date > y.date ? -1 : x.date < y.date ? 1 : y.at - x.at)), cut: ps.length === 1500 };
}

export const get = {
  async ledger(env, v, q) { return ledger(env, await own(env, v, 'customers', q.get('id')), ledgerFrom(env, q)); },
  async costs(env, v, q) {
    const D = db(env), m = month(env, q), [costs, repeats, suppliers, riders] = await Promise.all([D.all('SELECT k.*, COALESCE(s.name, r.name) name FROM costs k LEFT JOIN suppliers s ON s.id=k.supplier_id LEFT JOIN riders r ON r.id=k.rider_id WHERE k.vendor_id=? AND k.date>=? AND k.date<? ORDER BY k.date DESC, k.id DESC', v.id, m + '-01', next(m)),
      D.all('SELECT p.*, COALESCE(s.name, r.name) name FROM repeats p LEFT JOIN suppliers s ON s.id=p.supplier_id LEFT JOIN riders r ON r.id=p.rider_id WHERE p.vendor_id=? AND p.active=1 ORDER BY p.dom', v.id), supplierMoney(env, v.id), riderMoney(env, v.id)]);
    return { month: m, costs, repeats, suppliers, riders: riders.filter((r) => r.active || r.owe), today: today(env) };
  },
  async book(env, v, q) {
    const m = month(env, q), [start, end, now, e, out] = await Promise.all([balance(env, v.id, m + '-01'), balance(env, v.id, next(m)), balance(env, v.id), entries(env, v, m), db(env).one(`SELECT COALESCE(SUM(p.amount),0) n FROM payments p JOIN runs r ON r.id=p.run_id WHERE p.vendor_id=? AND p.method='cash' AND p.status='Confirmed' AND r.status<>'Closed'`, v.id)]);
    return { month: m, start, end, now, ...e, withRiders: out.n, today: today(env) };
  },
  async report(env, v, q) {
    const D = db(env), m = month(env, q), a = m + '-01', b = next(m), before = addDays(a, -1).slice(0, 8) + '01';
    const sums = (x, y) => D.one(`SELECT (SELECT COALESCE(SUM(amount),0) FROM deliveries WHERE vendor_id=?1 AND date>=?2 AND date<?3) sales, (SELECT COALESCE(SUM(amount),0) FROM ${cost('?1')} AND date>=?2 AND date<?3) costs, (SELECT COALESCE(SUM(amount),0) FROM payments WHERE vendor_id=?1 AND date>=?2 AND date<?3 AND status='Confirmed' AND kind IN ('discount','writeoff')) off`, v.id, x, y);
    const [s, prev, jars, types, got, lost, all, held, suppliers, riders, os] = await Promise.all([sums(a, b), sums(before, a), D.one('SELECT COALESCE(SUM(given),0) n, COALESCE(SUM(c_given),0) c, COALESCE(SUM(CASE WHEN order_id IS NOT NULL THEN amount ELSE 0 END),0) event FROM deliveries WHERE vendor_id=? AND date>=? AND date<?', v.id, a, b),
      D.all(`SELECT type, SUM(amount) n FROM ${cost('?1')} AND date>=?2 AND date<?3 GROUP BY type ORDER BY n DESC`, v.id, a, b), D.all(`SELECT kind, method, SUM(amount) n FROM payments WHERE vendor_id=? AND date>=? AND date<? AND status='Confirmed' GROUP BY kind, method`, v.id, a, b), D.one('SELECT COALESCE(SUM(charge),0) n FROM lost_jars WHERE vendor_id=? AND date>=? AND date<?', v.id, a, b),
      K.moneyAll(env, v.id), K.holdings(env, v.id), supplierMoney(env, v.id), riderMoney(env, v.id), D.all(`SELECT * FROM orders WHERE vendor_id=? AND status IN ('Confirmed','Cancelled')`, v.id)]);
    const om = await K.ordersMoney(env, v.id, os), pick = (...k) => got.filter((g) => k.includes(g.kind)).reduce((x, g) => x + g.n, 0), way = (w) => got.filter((g) => g.kind === 'water' && g.method === w).reduce((x, g) => x + g.n, 0), plus = (l) => l.reduce((x, r) => x + Math.max(0, r), 0), due = await dues(env, v, all);
    const deposits = [...held.values()].reduce((x, h) => x + h.deposit, 0) + os.reduce((x, o) => { const y = om.get(o.id); return x + Math.max(0, Math.min(y.deposit, y.net)); }, 0);
    return { month: m, sales: s.sales, event: jars.event, jars: jars.n, coldJars: jars.c, discount: pick('discount'), writeoff: pick('writeoff'), costs: s.costs, types, profit: s.sales - s.off - s.costs, prev: { sales: prev.sales, profit: prev.sales - prev.off - prev.costs, any: prev.sales + prev.costs > 0 },
      got: { cash: way('cash'), upi: way('upi'), bank: way('bank'), back: pick('refund') }, deposits, depositIn: pick('deposit'), depositOut: pick('deposit_refund'), lost: lost.n, toGet: plus(due.map((c) => c.due)), unbilled: plus(due.map((c) => c.unbilled)), extra: plus([...all.values()].map((x) => x.credit)), toSuppliers: plus(suppliers.map((x) => x.owe)), toRiders: plus(riders.map((x) => x.owe)), fromRiders: plus(riders.map((x) => -x.owe)), today: today(env) };
  },
};

const past = (env, x) => { const d = date(x ?? today(env)); if (d > today(env)) fail('future', 'This day has not come yet', 409); if (d < addDays(today(env), -400)) fail('far', 'This date is too old'); return d; };
export const post = {
  async 'due/remind'(env, v, b) {
    const c = await own(env, v, 'customers', b.id), m = await K.money(env, c.id), old = c.reminded_at && now(env) - c.reminded_at < 72e6; await db(env).run('UPDATE customers SET reminded_at=? WHERE id=?', now(env), c.id);
    if (m.due > 0 && !old) await tell(env, says.late(v, c, m.due)); return {};
  },
  // Reminds everyone who is late and has the app. Nobody gets it twice in 3 days.
  async 'due/remind-all'(env, v) {
    const all = await K.moneyAll(env, v.id), cs = (await db(env).all('SELECT * FROM customers WHERE vendor_id=? AND user_id IS NOT NULL AND (reminded_at IS NULL OR reminded_at<?)', v.id, now(env) - 3 * 864e5)).filter((c) => all.get(c.id)?.overdue > 0).slice(0, 400);
    for (let i = 0; i < cs.length; i += 90) await db(env).run(`UPDATE customers SET reminded_at=? WHERE id IN (${cs.slice(i, i + 90).map(() => '?')})`, now(env), ...cs.slice(i, i + 90).map((c) => c.id));
    await tell(env, cs.map((c) => says.late(v, c, all.get(c.id).overdue))); return { sent: cs.length };
  },
  async 'due/promise'(env, v, b) { const c = await own(env, v, 'customers', b.id), d = b.date ? date(b.date) : null; if (d && (d < today(env) || d > addDays(today(env), 120))) fail('past', 'Pick today or a later day'); await db(env).run('UPDATE customers SET promise=? WHERE id=?', d, c.id); return {}; },
  // A discount, or money that will never come. No money moves, but the customer owes less.
  async 'due/forgive'(env, v, b) {
    const c = await own(env, v, 'customers', b.id), kind = oneOf(b.kind, 'kind', ['discount', 'writeoff']), amount = int(b.amount, 'amount', 1, 1e9); if (amount > (await K.money(env, c.id)).due) fail('too_much', 'This is more than the unpaid bills', 409);
    await db(env).run(`INSERT INTO payments(id,vendor_id,customer_id,kind,method,amount,status,note,date,at) VALUES(?,?,?,?,'none',?,'Confirmed',?,?,?)`, uid(), v.id, c.id, kind, amount, text(b.reason, 'reason', 120), today(env), now(env)); return {};
  },
  // For an entry the vendor typed by mistake. It stays in the list as cancelled.
  async 'payment/cancel'(env, v, b) {
    const p = await own(env, v, 'payments', b.id), h = await K.holding(env, p.customer_id); if (p.status !== 'Confirmed' || p.order_id || p.run_id || p.delivery_id || p.method === 'opening' || p.kind === 'deposit_use') fail('state', 'This entry cannot be cancelled', 409); if (p.kind === 'deposit' && p.amount > h.deposit) fail('too_much', 'This deposit is already used or returned', 409);
    await db(env).run(`UPDATE payments SET status='Cancelled', note=? WHERE id=? AND status='Confirmed'`, text(b.reason, 'reason', 120), p.id); return {};
  },
  async 'cost/add'(env, v, b) {
    const D = db(env), type = oneOf(b.type ?? 'other', 'type', COSTS), d = past(env, b.date), amount = int(b.amount, 'amount', 1, 1e9), method = oneOf(b.method ?? 'cash', 'method', ['cash', 'bank', 'due']), note = b.note ? text(b.note, 'what it was for', 80) : type === 'other' ? fail('bad_note', 'Write what it was for') : '', rider = b.rider_id ? (await own(env, v, 'riders', b.rider_id)).id : null, supplier = b.supplier_id && !rider ? (await own(env, v, 'suppliers', b.supplier_id)).id : null;
    if (method === 'due' && !rider && !supplier) fail('who', 'Choose who you will pay later');
    let rep = null; if (b.repeat === true) rep = (await D.one('INSERT INTO repeats(vendor_id,type,note,amount,method,supplier_id,rider_id,dom,last) VALUES(?,?,?,?,?,?,?,?,?) RETURNING id', v.id, type, note, amount, method, supplier, rider, Math.min(28, +d.slice(8)), today(env).slice(0, 7))).id;
    await D.run('INSERT INTO costs(vendor_id,date,type,note,amount,method,supplier_id,rider_id,repeat_id) VALUES(?,?,?,?,?,?,?,?,?)', v.id, d, type, note, amount, method, supplier, rider, rep); return {};
  },
  async 'cost/remove'(env, v, b) { await db(env).run('UPDATE costs SET cancelled=1 WHERE id=? AND vendor_id=?', int(b.id, 'cost'), v.id); return {}; },
  async 'repeat/stop'(env, v, b) { await db(env).run('UPDATE repeats SET active=0 WHERE id=? AND vendor_id=?', int(b.id, 'cost'), v.id); return {}; },
  async 'supplier/add'(env, v, b) { const id = uid(); if ((await db(env).one('SELECT COUNT(*) n FROM suppliers WHERE vendor_id=?', v.id)).n >= 100) fail('many', 'You already have 100 suppliers', 409); await db(env).run('INSERT INTO suppliers(id,vendor_id,name,phone) VALUES(?,?,?,?)', id, v.id, text(b.name, 'name', 60), b.phone ? phone(b.phone) : ''); return { id }; },
  async 'move/add'(env, v, b) {
    const kind = oneOf(b.kind, 'kind', ['rider_pay', 'rider_return', 'supplier_pay', 'owner_in', 'owner_out', 'to_bank', 'to_cash']), amount = int(b.amount, 'amount', 1, 1e9), d = past(env, b.date), way = oneOf(b.method ?? 'cash', 'method', ['cash', 'bank']), sign = { rider_return: 1, owner_in: 1 }[kind] ?? -1;
    const rider = kind.startsWith('rider') ? (await own(env, v, 'riders', b.rider_id)).id : null, supplier = kind === 'supplier_pay' ? (await own(env, v, 'suppliers', b.supplier_id)).id : null, [cash, bank] = kind === 'to_bank' ? [-amount, amount] : kind === 'to_cash' ? [amount, -amount] : way === 'cash' ? [sign * amount, 0] : [0, sign * amount];
    await db(env).run('INSERT INTO moves(vendor_id,date,kind,amount,cash,bank,supplier_id,rider_id,note,at) VALUES(?,?,?,?,?,?,?,?,?,?)', v.id, d, kind, amount, cash, bank, supplier, rider, optText(b.note, 'note', 80), now(env)); return {};
  },
  async 'move/remove'(env, v, b) { await db(env).run('UPDATE moves SET cancelled=1 WHERE id=? AND vendor_id=?', int(b.id, 'entry'), v.id); return {}; },
  // The vendor counts the real money. The difference is written as its own line. The first count is the starting money.
  async 'book/count'(env, v, b) {
    const was = await balance(env, v.id), cash = int(b.cash, 'cash', -1e10, 1e10) - was.cash, bank = int(b.bank, 'bank money', -1e10, 1e10) - was.bank;
    if (cash || bank) await db(env).run(`INSERT INTO moves(vendor_id,date,kind,amount,cash,bank,note,at) VALUES(?,?,'count',?,?,?,?,?)`, v.id, today(env), Math.abs(cash) + Math.abs(bank), cash, bank, optText(b.note, 'note', 80), now(env)); return { cash, bank };
  },
};
