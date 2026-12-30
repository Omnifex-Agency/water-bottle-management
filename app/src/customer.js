import { db, fail, uid, now, today, addDays, daysBetween, text, optText, int, oneOf, date, phone, monthStart } from './lib.js';
import * as K from './core.js';
import { planBoxes, planAct, cancelOrder, two, hasPrice, confirmIfPaid } from './vendor.js';
import { tell, says } from './notify.js';

export async function load(env, me, id) {
  const c = await db(env).one('SELECT * FROM customers WHERE id=? AND user_id=?', String(id || ''), me.id); if (!c) fail('not_found', 'Not found', 404);
  return { c, v: await db(env).one('SELECT * FROM vendors WHERE id=?', c.vendor_id) };
}
const needsOk = (s, c, q) => s.changeRule === 'always' || (s.changeRule === 'above' && (q.qty > c.qty * s.changeTimes || q.c_qty > c.c_qty * s.changeTimes));
const cold = async (env, v) => K.coldOn(K.settingsOf(v), await K.termsOf(env, v.id), today(env));
const want = async (env, v, c, b, max) => { const t = await K.termsOf(env, v.id), q = two(b, K.coldOn(K.settingsOf(v), t, today(env)), max); hasPrice(t, today(env), c, q); return { ...q, t }; };
const active = (v) => { if (v.status !== 'Active') fail('vendor_off', 'This vendor is not active now', 409); };

export async function board(env, { c, v }) {
  const D = db(env), day = today(env), s = K.settingsOf(v); await K.ensure(env, v.id, addDays(day, 7), c.id); await K.expireOrders(env, v.id);
  const [t, h, m, ds, ps, reqs, os, dis, un, lost] = await Promise.all([K.termsOf(env, v.id), K.holding(env, c.id), K.money(env, c.id),
    D.all('SELECT id,kind,date,slot,qty,c_qty,status,given,taken,c_given,c_taken,first_given,first_taken,c_first_given,c_first_taken,amount,reason,done_at,code,order_id FROM deliveries WHERE customer_id=? AND date>=? ORDER BY date, done_at', c.id, addDays(monthStart(day), -31)),
    D.all('SELECT id,kind,method,amount,status,ref,ack,date,order_id FROM payments WHERE customer_id=? ORDER BY at DESC LIMIT 30', c.id), D.all('SELECT * FROM requests WHERE customer_id=? ORDER BY at DESC LIMIT 10', c.id),
    D.all('SELECT * FROM orders WHERE customer_id=? ORDER BY created DESC LIMIT 10', c.id), D.all('SELECT delivery_id,status,reason,given,taken,c_given,c_taken FROM disputes WHERE customer_id=?', c.id),
    D.one(`SELECT COALESCE(SUM(given),0) n, COALESCE(SUM(c_given),0) c, COALESCE(SUM(amount),0) amount FROM deliveries WHERE customer_id=? AND bill_id IS NULL AND kind IN ('plan','extra') AND status IN ('Delivered','Partly delivered')`, c.id), D.all('SELECT n,c_n,charge,date FROM lost_jars WHERE customer_id=? ORDER BY id DESC LIMIT 10', c.id)]);
  const depositLeft = await K.depositLeft(env, c, h.deposit), om = await K.ordersMoney(env, v.id, os), next = ds.find((d) => d.date >= day && ['plan', 'extra', 'pickup'].includes(d.kind) && ['Scheduled', 'Skipped', 'Out for delivery', 'Out for pickup'].includes(d.status) && (d.status !== 'Skipped' || K.canChange(env, s, d.date)));
  const pub = ({ upiId, payWhen, ways, slots, cutoffHour, cutoffDay, leave, disputeDays, extra, bigMin, refund, noticeDays, proof, changeRule, changeTimes, floorFrom }) => ({ upiId, payWhen, ways, slots, cutoffHour, cutoffDay, leave, disputeDays, extra, bigMin, refund, noticeDays, proof, changeRule, changeTimes, floorFrom });
  return { today: day, vendor: { name: v.name, phone: v.phone, status: v.status, code: v.code }, rules: pub(s), terms: { price: K.priceFor(c, t, day), deposit: t.on('deposit', day) ?? 0, lostCharge: t.on('lostCharge', day) ?? 0, floorCharge: K.floorFor(c, t, s, day), coldPrice: K.coldPriceFor(c, t, day), coldDeposit: t.on('coldDeposit', day) ?? 0, coldLostCharge: t.on('coldLostCharge', day) ?? 0 }, cold: K.coldOn(s, t, day),
    coming: t.rows.filter((r) => r.from_date > day && !(r.key === 'price' && c.own_price != null) && !(r.key === 'coldPrice' && c.c_own_price != null) && (s.cold || !r.key.startsWith('cold'))), payWhen: K.payWhen(c, s),
    customer: { id: c.id, name: c.name, phone: c.phone, address: c.address, landmark: c.landmark, floor: c.floor, lift: c.lift, leave_ok: c.leave_ok, qty: c.qty, c_qty: c.c_qty, days: c.days, slot: c.slot, plan: c.plan, plan_reason: c.plan_reason, start_date: c.start_date, pause_from: c.pause_from, pause_to: c.pause_to },
    ...h, depositLeft, money: m, unbilled: un, deliveries: ds.map((d) => ({ ...d, code: ['Scheduled', 'Out for delivery'].includes(d.status) ? d.code : null })), next: next ? { ...next, canChange: next.kind === 'plan' && K.canChange(env, s, next.date) } : null,
    payments: ps, requests: reqs, disputes: dis, lost, orders: os.map((o) => ({ ...o, money: om.get(o.id) })) };
}
const mine = async (env, c, table, id) => (await db(env).one(`SELECT * FROM ${table} WHERE id=? AND customer_id=?`, String(id), c.id)) || fail('not_found', 'Not found', 404);

// What a payment is for: an event order, the deposit of the plan, or water.
async function payFor(env, c, b) {
  const o = b.order ? await mine(env, c, 'orders', b.order) : null, kind = b.kind === 'deposit' ? 'deposit' : 'water';
  if (o && !(o.status === 'Confirmed' || (o.status === 'Quoted' && o.accepted))) fail('state', 'This order cannot be paid now', 409);
  if (!o && kind === 'deposit' && b.amount > (await K.depositLeft(env, c, (await K.holding(env, c.id)).deposit))) fail('too_much', 'This is more than the deposit you have to give', 409);
  return { o, kind };
}
export const post = {
  async profile(env, { c }, b) { await db(env).run('UPDATE customers SET name=?,address=?,landmark=?,floor=?,lift=?,leave_ok=? WHERE id=?', text(b.name, 'name', 60), text(b.address, 'address', 200), optText(b.landmark, 'landmark'), int(b.floor ?? 0, 'floor', 0, 100), b.lift ? 1 : 0, b.leave_ok ? 1 : 0, c.id); return {}; },
  async 'plan/ask'(env, { c, v }, b) {
    active(v); if (!['None', 'Ended'].includes(c.plan)) fail('state', 'You already have a plan', 409); if (!c.address) fail('need_address', 'Add your address first', 409);
    const D = db(env), s = K.settingsOf(v), t = await K.termsOf(env, v.id), day = today(env), p = planBoxes(env, b, s, K.coldOn(s, t, day)), h = await K.holding(env, c.id); if (p.start <= day) fail('bad_start', 'Pick tomorrow or a later day'); hasPrice(t, day, c, p);
    await D.batch([D.q('UPDATE customers SET plan=?,plan_reason=NULL,end_date=NULL,pause_from=NULL,pause_to=NULL,qty=?,c_qty=?,days=?,slot=?,start_date=?,deposit_due=? WHERE id=?', s.autoApprove ? 'Active' : 'Pending approval', p.qty, p.c_qty, p.days, p.slot, p.start, h.jars || h.c_jars ? c.deposit_due : K.depositFor(t, day, p.qty, p.c_qty), c.id), s.autoApprove && D.q(`INSERT INTO plan_log(vendor_id,customer_id,status,date) VALUES(?,?,'Active',?)`, v.id, c.id, day)]); await tell(env, says.plan(v, c, p, s.autoApprove)); return {};
  },
  async 'plan/act'(env, { c, v }, b) { await planAct(env, v, c, oneOf(b.action, 'action', ['pause', 'resume', 'end']), b); await tell(env, says.planGone(v, c, b.action)); return {}; },
  async 'plan/qty'(env, { c, v }, b) {
    const D = db(env), s = K.settingsOf(v), q = await want(env, v, c, b); if (c.plan !== 'Active') fail('state', 'This plan is not active', 409);
    if (needsOk(s, c, q)) { await D.batch([D.q(`UPDATE requests SET status='Declined', reason='Replaced' WHERE customer_id=? AND kind='plan' AND status='Waiting'`, c.id), D.q(`INSERT INTO requests(id,vendor_id,customer_id,kind,date,qty,c_qty,at) VALUES(?,?,?,'plan',?,?,?,?)`, uid(), v.id, c.id, today(env), q.qty, q.c_qty, now(env))]); await tell(env, says.want(v, c, q)); return { asked: true }; }
    await D.batch([await K.changePlan(env, q.t, c, q)]); await K.replan(env, s, { ...c, qty: q.qty, c_qty: q.c_qty }); return {};
  },
  async 'delivery/change'(env, { c, v }, b) {
    const D = db(env), s = K.settingsOf(v), d = await mine(env, c, 'deliveries', b.id), act = oneOf(b.action, 'action', ['skip', 'undo', 'qty']);
    if (d.kind !== 'plan' || !['Scheduled', 'Skipped'].includes(d.status) || !K.canChange(env, s, d.date)) fail('late', 'The time to change this delivery has passed. Call your vendor', 409);
    if (act !== 'qty') { await D.run('UPDATE deliveries SET status=?, custom=1 WHERE id=?', act === 'skip' ? 'Skipped' : 'Scheduled', d.id); return {}; }
    const q = await want(env, v, c, b);
    if (needsOk(s, c, q)) { await D.batch([D.q(`UPDATE requests SET status='Declined', reason='Replaced' WHERE customer_id=? AND kind='change' AND date=? AND status='Waiting'`, c.id, d.date), D.q(`INSERT INTO requests(id,vendor_id,customer_id,kind,date,qty,c_qty,at) VALUES(?,?,?,'change',?,?,?,?)`, uid(), v.id, c.id, d.date, q.qty, q.c_qty, now(env))]); await tell(env, says.want(v, c, q, d.date)); return { asked: true }; }
    await D.run(`UPDATE deliveries SET qty=?, c_qty=?, status='Scheduled', custom=1 WHERE id=?`, q.qty, q.c_qty, d.id); return {};
  },
  async extra(env, { c, v }, b) {
    active(v); const s = K.settingsOf(v), q = await want(env, v, c, b, 1000), d = date(b.date); if (!s.extra) fail('off', 'This vendor does not take extra jars', 409); if (q.qty + q.c_qty >= s.bigMin) fail('big', 'For this many jars, send an event order', 409); if (d < today(env)) fail('past', 'Pick today or a later day'); if (!c.address) fail('need_address', 'Add your address first', 409);
    await db(env).run(`INSERT INTO requests(id,vendor_id,customer_id,kind,date,qty,c_qty,at) VALUES(?,?,?,'extra',?,?,?,?)`, uid(), v.id, c.id, d, q.qty, q.c_qty, now(env)); await tell(env, says.want(v, c, q, d)); return {};
  },
  async dispute(env, { c, v }, b) {
    const D = db(env), d = await mine(env, c, 'deliveries', b.id), s = K.settingsOf(v); if (!K.DONE.includes(d.status) || daysBetween(d.date, today(env)) > s.disputeDays) fail('late', 'The time to report this count has passed', 409);
    if (await D.one('SELECT id FROM disputes WHERE delivery_id=?', d.id)) fail('exists', 'You already reported this', 409);
    await D.run('INSERT INTO disputes(id,vendor_id,customer_id,delivery_id,given,taken,c_given,c_taken,note,at) VALUES(?,?,?,?,?,?,?,?,?,?)', uid(), v.id, c.id, d.id, int(b.given, 'full jars', 0, 500), int(b.taken, 'empty jars', 0, 500), int(b.c_given ?? d.c_given, 'full cold jars', 0, 500), int(b.c_taken ?? d.c_taken, 'empty cold jars', 0, 500), optText(b.note, 'note'), now(env)); await tell(env, says.wrong(v, c, d)); return {};
  },
  // Sandbox: a pretend online payment, only while the whole service is a demo. It answers like a real payment company would, and the money is written at once.
  async 'pay/test'(env, { c, v }, b) {
    if (env.DEMO !== '1') fail('not_found', 'Not found', 404);
    const D = db(env), way = oneOf(b.way, 'payment way', ['upi', 'card', 'netbanking']), ref = String(b.ref || ''), { o, kind } = await payFor(env, c, b), amount = int(b.amount, 'amount', 1, 1e9); if (!/^TEST[A-Z0-9]{8,20}$/.test(ref)) fail('bad_ref', 'Try again');
    if (b.result !== 'ok') return { paid: false };
    const x = await D.run(`INSERT INTO payments(id,vendor_id,customer_id,order_id,kind,method,amount,status,ref,note,date,at) SELECT ?1,?2,?3,?4,?5,?6,?7,'Confirmed',?8,'Test payment',?9,?10 WHERE NOT EXISTS (SELECT 1 FROM payments WHERE vendor_id=?2 AND ref=?8)`, uid(), v.id, c.id, o?.id ?? null, kind, way === 'upi' ? 'upi' : 'bank', amount, ref, today(env), now(env));
    if (x.meta.changes) { if (kind === 'water' && c.promise) await D.run('UPDATE customers SET promise=NULL WHERE id=?', c.id); if (o) await confirmIfPaid(env, o.id); await tell(env, says.paid(v, c, amount, kind)); }
    return { paid: true };
  },
  async pay(env, { c, v }, b) {
    const D = db(env), ref = String(b.ref || '').trim(), { o, kind } = await payFor(env, c, b), s = K.settingsOf(v); if (!/^[A-Za-z0-9]{6,30}$/.test(ref)) fail('bad_ref', 'Enter the reference number from your payment app'); const method = oneOf(b.method ?? 'upi', 'method', ['upi', 'bank']); if (!s.ways.includes(method)) fail('way', 'This vendor does not take this payment way', 409);
    if (await D.one(`SELECT id FROM payments WHERE vendor_id=? AND ref=? AND status<>'Not found'`, v.id, ref)) fail('ref_used', 'This reference number is already used', 409);
    await D.run(`INSERT INTO payments(id,vendor_id,customer_id,order_id,kind,method,amount,status,ref,date,at) VALUES(?,?,?,?,?,?,?,'Being checked',?,?,?)`, uid(), v.id, c.id, o?.id ?? null, kind, method, int(b.amount, 'amount', 1, 1e9), ref, today(env), now(env)); await tell(env, says.upi(v, c, b.amount)); return {};
  },
  async ack(env, { c }, b) { const p = await mine(env, c, 'payments', b.id); if (!['refund', 'deposit_refund'].includes(p.kind)) fail('state', 'Not a refund', 409); await db(env).run('UPDATE payments SET ack=? WHERE id=?', b.ok === true ? 'Received' : 'Not received', p.id); return {}; },
  async 'order/ask'(env, { c, v }, b) {
    active(v); const s = K.settingsOf(v), d = date(b.date), q = two(b, await cold(env, v), 5000); if (q.qty + q.c_qty < s.bigMin) fail('small', `An event order starts at ${s.bigMin} jars`, 409); if (d <= today(env)) fail('past', 'Pick tomorrow or a later day'); if (d > addDays(today(env), 400)) fail('far', 'This date is too far');
    await db(env).run('INSERT INTO orders(id,vendor_id,customer_id,event,date,time,place,contact,contact_phone,qty,c_qty,created) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)', uid(), v.id, c.id, text(b.event, 'event', 60), d, text(b.time, 'time', 30), text(b.place, 'place', 200), text(b.contact, 'contact name', 60), phone(b.contact_phone), q.qty, q.c_qty, now(env)); await tell(env, says.event(v, c, { event: b.event.trim(), date: d, ...q })); return {};
  },
  async 'order/act'(env, { c, v }, b) {
    const D = db(env), o = await mine(env, c, 'orders', b.id), act = oneOf(b.action, 'action', ['accept', 'decline', 'cancel']);
    if (act === 'cancel') { const n = daysBetween(today(env), o.date), step = JSON.parse(o.refund || '[]').find((r) => n >= r[0]); await cancelOrder(env, o, step ? step[1] : 0, 'Customer cancelled'); await tell(env, says.eventAct(v, c, o, act)); return {}; }
    if (o.status !== 'Quoted' || o.accepted || o.quote_until < now(env)) fail('state', 'This quote is not open any more', 409);
    if (act === 'decline') await D.run(`UPDATE orders SET status='Declined', reason='Customer said no' WHERE id=?`, o.id);
    else { await D.run('UPDATE orders SET accepted=? WHERE id=?', now(env), o.id); if (!o.advance_pct) await K.confirmOrder(env, o); } await tell(env, says.eventAct(v, c, o, act)); return {};
  },
};
export async function removeAccount(env, me) {
  const D = db(env); if (await D.one(`SELECT id FROM vendors WHERE owner_id=? AND status<>'Closed'`, me.id)) fail('vendor', 'A vendor account is closed by us. Send a request from the website', 409);
  const cs = await D.all('SELECT * FROM customers WHERE user_id=?', me.id); if (cs.some((c) => ['Active', 'Pending approval'].includes(c.plan))) fail('plan', 'End your plan first', 409);
  if (await D.one(`SELECT o.id FROM orders o JOIN customers c ON c.id=o.customer_id WHERE c.user_id=? AND o.status IN ('Quoted','Confirmed')`, me.id)) fail('order', 'You have an open event order', 409);
  if (await D.one(`SELECT x.id FROM runs x JOIN riders r ON r.id=x.rider_id WHERE r.user_id=? AND x.status<>'Closed'`, me.id)) fail('open_run', 'Your vendor must close your day first', 409);
  await D.batch([D.q(`UPDATE customers SET user_id=NULL,name='Deleted customer',phone='x'||id,address='',landmark='' WHERE user_id=?`, me.id), D.q(`UPDATE orders SET contact='',contact_phone='',place='' WHERE customer_id IN (${cs.map(() => '?').join(',') || "''"})`, ...cs.map((c) => c.id)), D.q(`UPDATE riders SET user_id=NULL,active=0,name='Deleted rider',phone='x'||id WHERE user_id=?`, me.id), D.q('DELETE FROM sessions WHERE user_id=?', me.id), D.q('DELETE FROM push_subs WHERE user_id=?', me.id), D.q('DELETE FROM notices WHERE user_id=?', me.id),
    D.q(`UPDATE users SET phone='x'||id,name='Deleted',pin_hash='',pin_salt='' WHERE id=?`, me.id)]);
}
