// The business rules shared by all apps.
import { db, fail, uid, digits, now, today, addDays, daysBetween, weekday, at, monthStart, monthEnd } from './lib.js';

export const DEFAULTS = {
  upiId: '', payWhen: 'after', payDays: 7, ways: ['upi', 'cash'], riderDeposit: true, tooMany: 2, slots: ['7-9 am', '5-7 pm'], cutoffHour: 20, cutoffDay: 'before',
  changeRule: 'above', changeTimes: 2, autoApprove: false, proof: 'count', leave: true, disputeDays: 2, extra: true, bigMin: 20, advance: 50, bigBalance: 'before', quoteDays: 3,
  refund: [[7, 100], [2, 50]], noticeDays: 15, riderCollect: false, floorFrom: 2, source: 'fill', fillPerDay: 0, whatsapp: true, cold: true,
  autoBill: true, autoRemind: true, dailyNews: true,
};
export const TERMS = ['price', 'deposit', 'lostCharge', 'floorCharge', 'coldPrice', 'coldDeposit', 'coldLostCharge'];
export const settingsOf = (v) => ({ ...DEFAULTS, ...JSON.parse(v.settings || '{}') });
export async function termsOf(env, vendorId) {
  const rows = await db(env).all('SELECT key, value, from_date FROM terms WHERE vendor_id=? ORDER BY from_date, id', vendorId);
  return { rows, on: (key, d) => { let v = null; for (const r of rows) if (r.key === key && r.from_date <= d) v = r.value; return v; } };
}
// Changes the jars in a running plan. A kind of jar that is new for the customer adds its deposit; one they stop before getting any removes it.
export async function changePlan(env, t, c, p) {
  const h = await holding(env, c.id), day = today(env), step = (was, will, held, key) => (held || !!was === !!will ? 0 : (t.on(key, day) ?? 0) * (will - was));
  const more = step(c.qty, p.qty, h.jars, 'deposit') + step(c.c_qty, p.c_qty, h.c_jars, 'coldDeposit');
  return db(env).q('UPDATE customers SET qty=?, c_qty=?, deposit_due=MAX(0, deposit_due+?) WHERE id=?', p.qty, p.c_qty, more, c.id);
}
export const priceFor = (c, t, d) => c.own_price ?? t.on('price', d) ?? 0;
export const coldPriceFor = (c, t, d) => c.c_own_price ?? t.on('coldPrice', d) ?? 0;
// A vendor sells cold jars once a cold price is set and the setting is on.
export const coldOn = (s, t, d) => !!s.cold && t.on('coldPrice', d) != null;
export const depositFor = (t, d, qty, cold) => (t.on('deposit', d) ?? 0) * qty + (t.on('coldDeposit', d) ?? 0) * cold;
// The deposit a customer still has to give for their plan. Money the vendor is checking now counts as given.
export async function depositLeft(env, c, held) { if (c.plan !== 'Active') return 0; const p = await db(env).one(`SELECT COALESCE(SUM(amount),0) n FROM payments WHERE customer_id=? AND order_id IS NULL AND kind='deposit' AND status='Being checked'`, c.id); return Math.max(0, c.deposit_due - held - p.n); }
export const floorFor = (c, t, s, d) => (!c.lift && c.floor >= s.floorFrom ? t.on('floorCharge', d) ?? 0 : 0);
export const canChange = (env, s, d) => now(env) < at(s.cutoffDay === 'before' ? addDays(d, -1) : d, s.cutoffHour);
export const DONE = ['Delivered', 'Partly delivered', 'Collected', 'Partly collected'];
export const OPEN = ['Scheduled', 'Out for delivery', 'Out for pickup'];
const inPause = (c, d) => c.pause_from && d >= c.pause_from && (!c.pause_to || d <= c.pause_to);
export const planOn = (c, d) => c.plan === 'Active' && c.qty + c.c_qty > 0 && c.start_date && d >= c.start_date && (!c.end_date || d <= c.end_date) && !inPause(c, d) && ((c.days >> weekday(d)) & 1) === 1;

// Makes the planned deliveries for the coming days. Safe to call again and again.
export async function ensure(env, vendorId, to, customerId) {
  const D = db(env), from = today(env);
  if (to < from) return;
  const v = await D.one('SELECT status FROM vendors WHERE id=?', vendorId);
  if (v?.status !== 'Active') return;
  const cs = await D.all(`SELECT * FROM customers WHERE vendor_id=? AND plan='Active'${customerId ? ' AND id=?' : ''}`, vendorId, ...(customerId ? [customerId] : []));
  const have = new Set((await D.all(`SELECT customer_id||date k FROM deliveries WHERE vendor_id=? AND kind='plan' AND date BETWEEN ? AND ?`, vendorId, from, to)).map((r) => r.k));
  const list = [];
  for (const c of cs) for (let d = from; d <= to; d = addDays(d, 1)) if (planOn(c, d) && !have.has(c.id + d))
    list.push(D.q(`INSERT OR IGNORE INTO deliveries(id,vendor_id,customer_id,kind,date,slot,qty,c_qty,rider_id) VALUES(?,?,?,'plan',?,?,?,?,?)`, uid(), vendorId, c.id, d, c.slot, c.qty, c.c_qty, c.rider_id));
  for (let i = 0; i < list.length; i += 80) await D.batch(list.slice(i, i + 80));
}
// After a plan changes: drop the untouched future deliveries, then make them again.
export async function replan(env, s, c, dropCustom = false) {
  const D = db(env); let from = today(env);
  while (!canChange(env, s, from)) from = addDays(from, 1);
  await D.run(`DELETE FROM deliveries WHERE customer_id=? AND kind='plan' AND status='Scheduled' AND date>=? ${dropCustom ? '' : 'AND custom=0'}`, c.id, from);
  await ensure(env, c.vendor_id, addDays(today(env), 7), c.id);
}

const HOLD = `SELECT c.id, c.opening_jars + c.moved_jars jars, c.c_opening + c.c_moved c_jars,
 COALESCE((SELECT SUM(CASE kind WHEN 'deposit' THEN amount ELSE -amount END) FROM payments p WHERE p.customer_id=c.id AND p.order_id IS NULL AND p.status='Confirmed' AND p.kind IN ('deposit','deposit_refund','deposit_use')),0) deposit FROM customers c`;
export const holding = (env, id) => db(env).one(`${HOLD} WHERE c.id=?`, id);
export const holdings = async (env, vendorId, only = '', ...a) => new Map((await db(env).all(`${HOLD} WHERE c.vendor_id=? ${only}`, vendorId, ...a)).map((r) => [r.id, r]));

// Payments always clear the oldest bill first. A bill below zero is credit.
// off is money the vendor let go. It lowers the bill, but it does not count as paid.
export function allocate(bills, paid, day, off = 0) {
  let pool = paid; const out = [];
  for (const b of bills) if (b.amount < 0) pool -= b.amount;
  for (const b of [...bills].sort((x, y) => (x.due_date + x.created < y.due_date + y.created ? -1 : 1))) {
    const p = b.amount > 0 ? Math.min(pool, b.amount) : 0; pool -= p;
    const o = b.amount > 0 ? Math.min(off, b.amount - p) : 0; off -= o;
    const left = Math.max(0, b.amount) - p - o;
    out.push({ ...b, paid: p, off: o, left, status: left === 0 ? 'Paid' : b.due_date < day ? 'Overdue' : p + o > 0 ? 'Part paid' : 'Unpaid' });
  }
  return { bills: out, credit: pool, due: out.reduce((a, b) => a + b.left, 0), overdue: out.reduce((a, b) => a + (b.status === 'Overdue' ? b.left : 0), 0) };
}
const PAID = `SUM(CASE kind WHEN 'water' THEN amount WHEN 'refund' THEN -amount ELSE 0 END)`, OFF = `SUM(CASE WHEN kind IN ('discount','writeoff') THEN amount ELSE 0 END)`;
export async function money(env, customerId) {
  const D = db(env);
  const [bills, p] = await Promise.all([D.all('SELECT * FROM bills WHERE customer_id=?', customerId), D.one(`SELECT COALESCE(${PAID},0) n, COALESCE(${OFF},0) o FROM payments WHERE customer_id=? AND order_id IS NULL AND status='Confirmed'`, customerId)]);
  return allocate(bills, p.n, today(env), p.o);
}
export async function moneyAll(env, vendorId) {
  const D = db(env), day = today(env), by = new Map();
  const [bills, ps] = await Promise.all([D.all('SELECT * FROM bills WHERE vendor_id=?', vendorId), D.all(`SELECT customer_id, ${PAID} n, ${OFF} o FROM payments WHERE vendor_id=? AND order_id IS NULL AND status='Confirmed' GROUP BY customer_id`, vendorId)]);
  for (const p of ps) by.set(p.customer_id, { bills: [], paid: p.n, off: p.o });
  for (const b of bills) { if (!by.has(b.customer_id)) by.set(b.customer_id, { bills: [], paid: 0, off: 0 }); by.get(b.customer_id).bills.push(b); }
  return new Map([...by].map(([k, x]) => [k, allocate(x.bills, x.paid, day, x.off)]));
}
export const payWhen = (c, s) => c.pay_when || s.payWhen;

// Makes one bill for one customer. mode: 'month' (up to the end of last month), 'now' (everything), 'final' (plan ended).
export async function makeBill(env, s, t, c, mode) {
  const D = db(env), day = today(env), when = payWhen(c, s);
  const upto = mode === 'month' && when === 'after' ? addDays(monthStart(day), -1) : day;
  const [ds, cs, old] = await Promise.all([
    D.all(`SELECT * FROM deliveries WHERE customer_id=? AND bill_id IS NULL AND kind IN ('plan','extra') AND status IN ('Delivered','Partly delivered') AND date<=? ORDER BY date`, c.id, upto),
    D.all('SELECT * FROM charges WHERE customer_id=? AND bill_id IS NULL AND date<=?', c.id, upto),
    D.all('SELECT * FROM bills WHERE customer_id=? AND prepaid=1 AND settled=0', c.id)]);
  const id = uid(), lines = [], sql = []; let jars = 0, cold = 0, amount = 0, from = null, to = upto, prepaid = 0;
  if (ds.length) {
    const n = ds.reduce((a, d) => a + d.given, 0), k = ds.reduce((a, d) => a + d.c_given, 0), m = ds.reduce((a, d) => a + d.amount, 0);
    jars += n; cold += k; amount += m; from = ds[0].date; to = ds[ds.length - 1].date; lines.push({ k: 'delivered', n, cold: k, amount: m });
  }
  for (const x of cs) { amount += x.amount; lines.push({ k: x.kind, note: x.note, amount: x.amount }); from = from && from < x.date ? from : x.date; }
  for (const b of old) if (b.to_date < day || mode === 'final') {
    const r = await D.one(`SELECT COALESCE(SUM(amount),0) m, COALESCE(SUM(given),0) n FROM deliveries WHERE bill_id=?`, b.id);
    const plan = JSON.parse(b.lines).find((l) => l.k === 'planned');
    if (r.m !== plan.amount) { amount += r.m - plan.amount; lines.push({ k: 'prepaid_diff', n: r.n - plan.n, amount: r.m - plan.amount }); }
    sql.push(D.q('UPDATE bills SET settled=1 WHERE id=?', b.id));
  }
  if (when === 'before' && mode !== 'final' && c.plan === 'Active') {
    const covered = old.reduce((a, b) => (b.to_date > a ? b.to_date : a), addDays(day, -1));
    const start = addDays(covered, 1), end = monthEnd(Number(day.slice(8)) >= 25 ? addDays(monthEnd(day), 1) : day);
    let n = 0, k = 0, m = 0;
    if (start <= end) {
      const made = new Map((await D.all(`SELECT * FROM deliveries WHERE customer_id=? AND kind='plan' AND date BETWEEN ? AND ?`, c.id, start, end)).map((d) => [d.date, d]));
      for (let d = start; d <= end; d = addDays(d, 1)) {
        const x = made.get(d), src = x ? (x.status === 'Scheduled' ? x : null) : planOn(c, d) ? c : null, q = src?.qty ?? 0, z = src?.c_qty ?? 0, fl = floorFor(c, t, s, d);
        n += q; k += z; m += q * (priceFor(c, t, d) + fl) + z * (coldPriceFor(c, t, d) + fl);
      }
      if (n + k) { jars += n; cold += k; amount += m; prepaid = 1; from ??= start; to = end; lines.push({ k: 'planned', n, cold: k, amount: m, from: start }); }
    }
  }
  if (!lines.length) { if (sql.length) await D.batch(sql); return null; }
  const due = when === 'each' ? day : addDays(day, s.payDays);
  // Two people can ask for the same bill at the same moment (the vendor and the clock). Only the first one is saved.
  const [first] = await D.batch([
    D.q(`INSERT INTO bills(id,vendor_id,customer_id,from_date,to_date,jars,c_jars,amount,prepaid,lines,due_date,created) SELECT ?,?,?,?,?,?,?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM deliveries WHERE id=? AND bill_id IS NOT NULL) AND NOT EXISTS (SELECT 1 FROM charges WHERE id=? AND bill_id IS NOT NULL) AND NOT EXISTS (SELECT 1 FROM bills WHERE customer_id=? AND ?=1 AND prepaid=1 AND settled=0 AND to_date>=?)`, id, c.vendor_id, c.id, from ?? day, to, jars, cold, amount, prepaid, JSON.stringify(lines), due, now(env), ds[0]?.id ?? '', cs[0]?.id ?? 0, c.id, prepaid, to),
    ...ds.map((d) => D.q('UPDATE deliveries SET bill_id=?1 WHERE id=?2 AND bill_id IS NULL AND EXISTS (SELECT 1 FROM bills WHERE id=?1)', id, d.id)), ...cs.map((x) => D.q('UPDATE charges SET bill_id=?1 WHERE id=?2 AND bill_id IS NULL AND EXISTS (SELECT 1 FROM bills WHERE id=?1)', id, x.id)), ...sql]);
  return first.meta.changes ? { id, amount, due } : null;
}
async function prepaidBill(env, c, d) {
  const rows = await db(env).all('SELECT * FROM bills WHERE customer_id=? AND prepaid=1 AND settled=0 AND to_date>=?', c.id, d);
  return rows.find((b) => (JSON.parse(b.lines).find((l) => l.k === 'planned')?.from ?? b.from_date) <= d)?.id ?? null;
}

// What to collect at the door. x has the numbers already read: jars and deposit held, order money, bills.
export function toCollect(s, t, c, d, x) {
  if (d.order_id) {
    const o = x.order, m = x.orderMoney, first = d.kind === 'event' && d.seq === 0;
    return { rate: 0, c_rate: 0, water: first && o.balance_when === 'before' ? Math.max(0, m.total - m.paid) : 0, deposit: first ? Math.max(0, m.depositDue - m.deposit) : 0 };
  }
  const fl = floorFor(c, t, s, d.date), pickup = d.kind === 'pickup', each = !pickup && payWhen(c, s) === 'each';
  return { rate: each ? priceFor(c, t, d.date) + fl : 0, c_rate: each ? coldPriceFor(c, t, d.date) + fl : 0, water: s.riderCollect ? x.due : 0, deposit: !pickup && s.riderDeposit ? Math.max(0, c.deposit_due - x.deposit) : 0 };
}

// Saves what happened at a stop. Used by the rider app and by the vendor.
export async function record(env, vendor, d, e, who) {
  const D = db(env), s = settingsOf(vendor), t = await termsOf(env, vendor.id), day = today(env);
  const c = await D.one('SELECT * FROM customers WHERE id=?', d.customer_id), o = d.order_id ? await D.one('SELECT * FROM orders WHERE id=?', d.order_id) : null;
  const pickup = d.kind === 'pickup', failed = !!e.reason && !e.given && !e.c_given, none = pickup || failed, given = none ? 0 : e.given, cg = none ? 0 : e.c_given, taken = e.taken, ct = e.c_taken;
  if (!pickup && !failed && given + cg === 0) fail('need_reason', 'Pick a reason when no jar was given');
  if (!pickup && !failed && (o || s.proof === 'code')) { if (d.code && String(e.code ?? '') !== d.code) fail('bad_code', 'The 4-digit code is wrong'); }
  const redo = DONE.includes(d.status) || d.status === 'Failed';
  if (redo && d.bill_id && (await D.one('SELECT prepaid FROM bills WHERE id=?', d.bill_id))?.prepaid === 0 && payWhen(c, s) !== 'each') fail('billed', 'This delivery is already on a bill. Use an adjustment', 409);
  const h = await holding(env, c.id), before = h.jars - (redo ? d.given - d.taken : 0), coldBefore = h.c_jars - (redo ? d.c_given - d.c_taken : 0), fl = floorFor(c, t, s, d.date);
  const rate = o ? o.price : priceFor(c, t, d.date) + fl, crate = o ? o.c_price : coldPriceFor(c, t, d.date) + fl, amount = given * rate + cg * crate;
  const status = pickup ? (taken + ct === 0 ? 'Failed' : taken < Math.min(d.qty, before) || ct < Math.min(d.c_qty, coldBefore) ? 'Partly collected' : 'Collected') : failed ? 'Failed' : given < d.qty || cg < d.c_qty ? 'Partly delivered' : 'Delivered';
  const flag = taken > before + given || ct > coldBefore + cg ? 'more_empties' : given > d.qty || cg > d.c_qty ? 'more_full' : null;
  const bill = given + cg && !o ? d.bill_id ?? (await prepaidBill(env, c, d.date)) : null;
  const pay = (kind, method, amt) => amt > 0 && D.q(`INSERT INTO payments(id,vendor_id,customer_id,order_id,delivery_id,run_id,rider_id,kind,method,amount,status,date,at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    uid(), vendor.id, c.id, d.order_id, d.id, who.run ?? null, who.rider ?? null, kind, method, amt, method === 'upi' && who.rider ? 'Being checked' : 'Confirmed', day, now(env));
  await D.batch([
    who.entry && D.q('INSERT INTO entries(id,rider_id,delivery_id,body,at) VALUES(?,?,?,?,?)', who.entry, who.rider, d.id, JSON.stringify(e), now(env)),
    redo && D.q(`UPDATE payments SET status='Replaced' WHERE delivery_id=? AND status IN ('Confirmed','Being checked') AND kind IN ('water','deposit')`, d.id),
    D.q(`UPDATE deliveries SET status=?,given=?,taken=?,broken=?,other=?,first_given=COALESCE(first_given,?),first_taken=COALESCE(first_taken,?),c_given=?,c_taken=?,c_broken=?,c_first_given=COALESCE(c_first_given,?),c_first_taken=COALESCE(c_first_taken,?),price=?,c_price=?,amount=?,reason=?,flag=?,bill_id=?,run_id=COALESCE(?,run_id),done_at=? WHERE id=?`,
      status, given, taken, e.broken || 0, e.other || 0, redo ? d.given : null, redo ? d.taken : null, cg, ct, e.c_broken || 0, redo ? d.c_given : null, redo ? d.c_taken : null, rate, crate, amount, e.reason || null, flag, bill, who.run ?? null, now(env), d.id),
    pay('water', e.method === 'upi' ? 'upi' : 'cash', e.money || 0), pay('deposit', e.method === 'upi' ? 'upi' : 'cash', e.deposit || 0)]);
  if (!o && payWhen(c, s) === 'each' && !bill && given + cg) await makeBill(env, s, t, c, 'now');
  else if (redo && d.bill_id && payWhen(c, s) === 'each') {
    const b = await D.one('SELECT * FROM bills WHERE id=?', d.bill_id);
    if (!b.prepaid && amount !== d.amount) await D.run(`INSERT INTO charges(vendor_id,customer_id,kind,amount,note,date) VALUES(?,?,'correction',?,?,?)`, vendor.id, c.id, amount - d.amount, d.date, day);
    if (!b.prepaid && amount !== d.amount) await makeBill(env, s, t, c, 'now');
  }
  return { status, given, taken, c_given: cg, c_taken: ct, amount, flag };
}

// Fixes a count after a dispute or by the vendor. The first numbers stay visible.
export async function correct(env, vendor, d, { given, taken, c_given: cg = d.c_given, c_taken: ct = d.c_taken }) {
  const D = db(env), day = today(env);
  if (!DONE.includes(d.status) && d.status !== 'Failed') fail('not_done', 'This delivery is not finished yet', 409);
  const b = d.bill_id && (await D.one('SELECT prepaid,settled FROM bills WHERE id=?', d.bill_id));
  let price = d.price, cp = d.c_price;
  if (price == null || (cg && cp == null)) { const c = await D.one('SELECT * FROM customers WHERE id=?', d.customer_id), t = await termsOf(env, vendor.id), s = settingsOf(vendor); fl = floorFor(c, t, s, d.date); price ??= priceFor(c, t, d.date) + fl; cp ??= coldPriceFor(c, t, d.date) + fl; }
  const amount = given * price + cg * (cp ?? 0), diff = amount - d.amount;
  // The jars must still add up: a closed day gets the difference as missing jars, a hand entry changes the store.
  const dg = given - d.given, dt = taken - d.taken, xg = cg - d.c_given, xt = ct - d.c_taken, run = d.run_id && (await D.one('SELECT status FROM runs WHERE id=?', d.run_id));
  await D.batch([
    run?.status === 'Closed' && D.q('UPDATE runs SET missing=missing+?, c_missing=c_missing+? WHERE id=?', dt - dg, xt - xg, d.run_id),
    !d.run_id && D.q('UPDATE vendors SET jars_full=MAX(0,jars_full-?), jars_empty=MAX(0,jars_empty+?), c_full=MAX(0,c_full-?), c_empty=MAX(0,c_empty+?) WHERE id=?', dg, dt, xg, xt, vendor.id),
    D.q('UPDATE deliveries SET first_given=COALESCE(first_given,given), first_taken=COALESCE(first_taken,taken), c_first_given=COALESCE(c_first_given,c_given), c_first_taken=COALESCE(c_first_taken,c_taken), given=?, taken=?, c_given=?, c_taken=?, price=?, c_price=?, amount=?, status=? WHERE id=?', given, taken, cg, ct, price, cp, amount,
      d.kind === 'pickup' ? (taken + ct ? 'Collected' : 'Failed') : given + cg === 0 ? 'Failed' : given < d.qty || cg < d.c_qty ? 'Partly delivered' : 'Delivered', d.id),
    b && (!b.prepaid || b.settled) && diff && D.q(`INSERT INTO charges(vendor_id,customer_id,kind,amount,note,date) VALUES(?,?,'correction',?,?,?)`, vendor.id, d.customer_id, diff, d.date, day)]);
}

export async function ordersMoney(env, vendorId, orders) {
  if (!orders.length) return new Map();
  const D = db(env);
  const [ps, ds] = await Promise.all([
    D.all(`SELECT order_id, SUM(CASE WHEN kind='water' THEN amount ELSE 0 END) paid, SUM(CASE WHEN kind='deposit' THEN amount ELSE 0 END) deposit, SUM(CASE WHEN kind='refund' THEN amount ELSE 0 END) refunded FROM payments WHERE vendor_id=? AND order_id IS NOT NULL AND status='Confirmed' GROUP BY order_id`, vendorId),
    D.all(`SELECT order_id, SUM(given) given, SUM(taken) taken, SUM(c_given) c_given, SUM(c_taken) c_taken, SUM(amount) value, SUM(kind='event' AND status IN ('Scheduled','Out for delivery')) open FROM deliveries WHERE vendor_id=? AND order_id IS NOT NULL GROUP BY order_id`, vendorId)]);
  const P = new Map(ps.map((x) => [x.order_id, x])), G = new Map(ds.map((x) => [x.order_id, x]));
  return new Map(orders.map((o) => {
    const { paid, deposit, refunded } = P.get(o.id) ?? { paid: 0, deposit: 0, refunded: 0 }, d = G.get(o.id) ?? { given: 0, taken: 0, c_given: 0, c_taken: 0, value: 0, open: 0 };
    const lost = o.lost * (o.lost_charge ?? 0) + o.c_lost * o.c_lost_charge, total = o.qty * (o.price ?? 0) + o.c_qty * o.c_price, depositDue = o.qty * (o.deposit ?? 0) + o.c_qty * o.c_deposit, advance = Math.round((total * (o.advance_pct ?? 0)) / 100);
    const value = o.status === 'Cancelled' ? Math.max(0, paid - (o.cancel_due ?? 0)) : d.value;
    return [o.id, { paid, deposit, refunded, depositDue, given: d.given + d.c_given, taken: d.taken + d.c_taken, value, open: d.open, total, advance, lost, out: d.given - d.taken - o.lost, c_out: d.c_given - d.c_taken - o.c_lost, net: paid + deposit - refunded - value - lost }];
  }));
}
export const orderMoney = async (env, o) => (await ordersMoney(env, o.vendor_id, [o])).get(o.id);
export async function confirmOrder(env, o) {
  const D = db(env), sql = [D.q(`UPDATE orders SET status='Confirmed' WHERE id=? AND status='Quoted'`, o.id)];
  const n = o.trips || 1, part = (q, i) => Math.floor(q / n) + (i < q % n ? 1 : 0);
  for (let i = 0; i < n; i++) sql.push(D.q(`INSERT INTO deliveries(id,vendor_id,customer_id,order_id,kind,date,slot,qty,c_qty,seq,code) VALUES(?,?,?,?,'event',?,?,?,?,?,?)`, uid(), o.vendor_id, o.customer_id, o.id, o.date, o.time, part(o.qty, i), part(o.c_qty, i), i, digits(4)));
  sql.push(D.q(`INSERT INTO deliveries(id,vendor_id,customer_id,order_id,kind,date,qty,c_qty,seq) VALUES(?,?,?,?,'pickup',?,?,?,99)`, uid(), o.vendor_id, o.customer_id, o.id, o.pickup_date, o.qty, o.c_qty));
  await D.batch(sql);
}
export async function expireOrders(env, vendorId) { await db(env).run(`UPDATE orders SET status='Expired' WHERE vendor_id=? AND status='Quoted' AND accepted IS NULL AND quote_until<?`, vendorId, now(env)); }

export async function stock(env, v, known) {
  const D = db(env), day = today(env);
  const [cs, riders, promised, held] = await Promise.all([
    D.all(`SELECT * FROM customers WHERE vendor_id=? AND plan='Active'`, v.id),
    D.one(`SELECT COALESCE(SUM(r.loaded + COALESCE((SELECT SUM(taken+other-given) FROM deliveries d WHERE d.run_id=r.id),0)),0) n, COALESCE(SUM(r.c_loaded + COALESCE((SELECT SUM(c_taken-c_given) FROM deliveries d WHERE d.run_id=r.id),0)),0) c FROM runs r WHERE r.vendor_id=? AND r.status<>'Closed'`, v.id),
    D.one(`SELECT COALESCE(SUM(o.qty - COALESCE((SELECT SUM(given) FROM deliveries d WHERE d.order_id=o.id),0)),0) n, COALESCE(SUM(o.c_qty - COALESCE((SELECT SUM(c_given) FROM deliveries d WHERE d.order_id=o.id),0)),0) c FROM orders o WHERE o.vendor_id=? AND o.status='Confirmed' AND o.date>=?`, v.id, day), known ?? holdings(env, v.id)]);
  let need = 0, cneed = 0;
  for (const c of cs) { let k = 0; for (let i = 0; i < 7; i++) k += (c.days >> i) & 1; need += (c.qty * k) / 7; cneed += (c.c_qty * k) / 7; }
  const sum = (k) => [...held.values()].reduce((a, h) => a + h[k], 0);
  const part = (full, empty, ride, out, need, promised) => ({ full, empty, riders: ride, customers: out, owned: full + empty + ride + out, need, keep: need * 2, promised, free: full + empty - need * 2 - promised });
  return { ...part(v.jars_full, v.jars_empty, riders.n, sum('jars'), Math.ceil(need), promised.n), cold: part(v.c_full, v.c_empty, riders.c, sum('c_jars'), Math.ceil(cneed), promised.c) };
}

export async function kpis(env, v, month) {
  const D = db(env), day = today(env), a = month + '-01', b = monthEnd(a), s = settingsOf(v);
  await expireOrders(env, v.id);
  const [m, prev, stops, riders, all, held, st, lost, logs, runs, costs, orders, plans, active] = await Promise.all([
    D.one(`SELECT COALESCE(SUM(given+c_given),0) jars, COALESCE(SUM(c_given),0) cold, COALESCE(SUM(amount),0) sales, COALESCE(SUM(CASE WHEN kind='event' THEN given+c_given ELSE 0 END),0) event, COALESCE(SUM(broken),0) broken FROM deliveries WHERE vendor_id=? AND date BETWEEN ? AND ?`, v.id, a, b),
    D.one(`SELECT COALESCE(SUM(given+c_given),0) jars FROM deliveries WHERE vendor_id=? AND date BETWEEN ? AND ?`, v.id, monthStart(addDays(a, -1)), addDays(a, -1)),
    D.one(`SELECT SUM(status='Delivered') ok, SUM(status IN ('Delivered','Partly delivered','Failed')) n, SUM(status='Failed') bad FROM deliveries WHERE vendor_id=? AND kind<>'pickup' AND date BETWEEN ? AND ?`, v.id, a, b),
    D.all(`SELECT r.id, r.name, SUM(d.status='Delivered') ok, SUM(d.status IN ('Delivered','Partly delivered','Failed')) n, SUM(d.given+d.c_given) given, SUM(d.taken+d.c_taken) taken, SUM(d.first_given IS NOT NULL) fixed,
      (SELECT COALESCE(SUM(cash_due-cash_got),0) FROM runs x WHERE x.rider_id=r.id AND x.status='Closed' AND x.date BETWEEN ? AND ?) short FROM riders r JOIN deliveries d ON d.rider_id=r.id WHERE r.vendor_id=? AND d.kind<>'pickup' AND d.date BETWEEN ? AND ? GROUP BY r.id`, a, b, v.id, a, b),
    moneyAll(env, v.id), holdings(env, v.id), stock(env, v),
    D.one('SELECT COALESCE(SUM(n+c_n),0) n FROM lost_jars WHERE vendor_id=? AND date BETWEEN ? AND ?', v.id, a, b),
    D.one(`SELECT COALESCE(SUM(CASE WHEN kind='broken' THEN -(jars_full+jars_empty+c_full+c_empty) ELSE 0 END),0) broken, COALESCE(SUM(CASE WHEN kind='new' THEN jars_full+jars_empty ELSE 0 END),0) added FROM stock_log WHERE vendor_id=? AND date BETWEEN ? AND ?`, v.id, a, b),
    D.one(`SELECT COALESCE(SUM(MAX(missing,0)+MAX(c_missing,0)),0) missing, COALESCE(SUM(back_broken+c_back_broken),0) broken FROM runs WHERE vendor_id=? AND status='Closed' AND date BETWEEN ? AND ?`, v.id, a, b),
    D.one('SELECT COALESCE(SUM(amount),0) n, COUNT(*) k FROM costs WHERE vendor_id=? AND cancelled=0 AND date BETWEEN ? AND ?', v.id, a, b),
    D.all(`SELECT * FROM orders WHERE vendor_id=? AND status IN ('Confirmed','Completed')`, v.id),
    D.all('SELECT customer_id, status, date FROM plan_log WHERE vendor_id=? AND date BETWEEN ? AND ?', v.id, a, b),
    D.one(`SELECT COUNT(*) n FROM customers WHERE vendor_id=? AND plan='Active'`, v.id)]);
  let billed = 0, paid = 0, overdue = 0; const ages = [0, 0, 0];
  for (const x of all.values()) for (const l of x.bills) {
    if (l.due_date >= a && l.due_date <= b && l.amount > 0) { billed += l.amount; paid += l.paid; }
    if (l.status === 'Overdue') { overdue += l.left; const g = daysBetween(l.due_date, day); ages[g <= 30 ? 0 : g <= 60 ? 1 : 2] += l.left; }
  }
  const om = await ordersMoney(env, v.id, orders);
  for (const o of orders) {
    const x = om.get(o.id);
    if (o.date >= a && o.date <= b) { billed += x.value; paid += Math.min(x.paid, x.value); }
    if (o.date < day && x.value > x.paid) { overdue += x.value - x.paid; ages[0] += x.value - x.paid; }
  }
  const gone = lost.n + logs.broken + runs.missing + runs.broken, start = st.owned + st.cold.owned + gone;
  return { month, jars: m.jars, coldJars: m.cold, eventJars: m.event, prevJars: prev.jars, sales: m.sales, billed, paid, collected: billed ? Math.round((paid * 100) / billed) : null, overdue, ages,
    overduePct: m.sales ? Math.round((overdue * 100) / m.sales) : null, withCustomers: st.customers + st.cold.customers, active: active.n, lost: gone, owned: start, lostPct: start > 0 ? Math.round((gone * 10000) / start) / 100 : null,
    stops: stops.n || 0, failed: stops.bad || 0, success: stops.n ? Math.round((stops.ok * 100) / stops.n) : null, gained: plans.filter((p) => p.status === 'Active').length, left: plans.filter((p) => p.status === 'Ended').length,
    riders, costs: costs.n, profit: costs.k && m.jars ? Math.round((m.sales - costs.n) / m.jars) : null, tooMany: tooMany(held, await D.all(`SELECT id,name,qty,c_qty FROM customers WHERE vendor_id=? AND plan='Active'`, v.id), s) };
}
export const tooMany = (held, cs, s) => cs.filter((c) => (held.get(c.id)?.jars ?? 0) > c.qty * s.tooMany || (held.get(c.id)?.c_jars ?? 0) > c.c_qty * s.tooMany).map((c) => ({ id: c.id, name: c.name, jars: held.get(c.id).jars }));
