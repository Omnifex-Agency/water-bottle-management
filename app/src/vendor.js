import { db, fail, uid, now, today, addDays, text, optText, int, oneOf, date, phone, monthStart, own } from './lib.js';
import * as K from './core.js';
import { invite } from './auth.js';
import * as B from './books.js';
import { tell, says } from './notify.js';

const mark = (env, c, status) => db(env).q('INSERT INTO plan_log(vendor_id,customer_id,status,date) VALUES(?,?,?,?)', c.vendor_id, c.id, status, today(env));
const boxes = (b) => ({ name: text(b.name, 'name', 60), address: optText(b.address, 'address'), landmark: optText(b.landmark, 'landmark'), floor: int(b.floor ?? 0, 'floor', 0, 100), lift: b.lift ? 1 : 0, leave_ok: b.leave_ok === false ? 0 : 1 });
export const two = (b, cold, max = 200, min = 1) => { const qty = int(b.qty ?? 0, 'jars', 0, max), c_qty = int(b.c_qty ?? 0, 'cold jars', 0, max); if (qty + c_qty < min) fail('no_qty', 'Choose at least one jar'); if (c_qty && !cold) fail('no_cold', 'This vendor does not sell cold jars', 409); return { qty, c_qty }; };
export const hasPrice = (t, day, c, p) => { if ((p.qty && t.on('price', day) == null && c?.own_price == null) || (p.c_qty && t.on('coldPrice', day) == null && c?.c_own_price == null)) fail('no_price', 'The price per jar is not set yet', 409); };
export const planBoxes = (env, b, s, cold) => ({ ...two(b, cold), days: int(b.days, 'days', 1, 127), slot: oneOf(b.slot ?? s.slots[0], 'time', s.slots), start: date(b.start ?? addDays(today(env), 1), 'start date') });
const DONE_Q = `status IN ('Delivered','Partly delivered')`;

export const get = {
  ...B.get,
  async home(env, v) {
    const D = db(env), day = today(env); await K.expireOrders(env, v.id); await K.ensure(env, v.id, day);
    const [d, m, cash, held, all, st, riders, needs, cs, tasks, owe, promised] = await Promise.all([
      D.one(`SELECT COALESCE(SUM(given+c_given),0) jars, COALESCE(SUM(c_given),0) cold, COALESCE(SUM(CASE WHEN status NOT IN ('Skipped','Cancelled') AND kind<>'pickup' THEN qty+c_qty ELSE 0 END),0) plan, COALESCE(SUM(taken+c_taken),0) empties, COALESCE(SUM(status='Failed'),0) failed FROM deliveries WHERE vendor_id=? AND date=?`, v.id, day),
      D.one(`SELECT COALESCE(SUM(amount),0) n FROM payments WHERE vendor_id=? AND date=? AND kind='water' AND status='Confirmed'`, v.id, day),
      D.one(`SELECT COALESCE((SELECT SUM(p.amount) FROM payments p JOIN runs r ON r.id=p.run_id WHERE p.vendor_id=? AND p.method='cash' AND p.status='Confirmed' AND r.status<>'Closed'),0) n`, v.id),
      K.holdings(env, v.id), K.moneyAll(env, v.id), K.stock(env, v),
      D.all(`SELECT r.name, COUNT(*) n, SUM(d.status IN ('Delivered','Partly delivered','Failed','Collected','Partly collected')) done FROM deliveries d JOIN riders r ON r.id=d.rider_id WHERE d.vendor_id=? AND d.date=? AND d.status NOT IN ('Skipped','Cancelled') GROUP BY r.id`, v.id, day),
      D.one(`SELECT (SELECT COUNT(*) FROM customers WHERE vendor_id=?1 AND plan='Pending approval') plans, (SELECT COUNT(*) FROM orders WHERE vendor_id=?1 AND status='Requested') orders, (SELECT COUNT(*) FROM payments WHERE vendor_id=?1 AND status='Being checked') upi, (SELECT COUNT(*) FROM disputes WHERE vendor_id=?1 AND status='Waiting') disputes, (SELECT COUNT(*) FROM requests WHERE vendor_id=?1 AND status='Waiting') requests, (SELECT COUNT(*) FROM deliveries WHERE vendor_id=?1 AND status IN ('Scheduled','Out for delivery','Out for pickup') AND date<?2) late, (SELECT COUNT(*) FROM runs WHERE vendor_id=?1 AND status<>'Closed' AND date<?2) runs`, v.id, day),
      D.all(`SELECT id,name,qty,c_qty FROM customers WHERE vendor_id=? AND plan='Active'`, v.id), D.one(`SELECT (SELECT COUNT(*) FROM customers WHERE vendor_id=?1) c, (SELECT COUNT(*) FROM riders WHERE vendor_id=?1 AND active=1) r`, v.id), B.riderMoney(env, v.id), D.all('SELECT id FROM customers WHERE vendor_id=? AND promise<=?', v.id, day)]);
    needs.promised = promised.filter((c) => all.get(c.id)?.due > 0).length;
    const s = K.settingsOf(v), t = await K.termsOf(env, v.id);
    return { day, ...d, money: m.n, cashOut: cash.n + owe.reduce((a, r) => a + Math.max(0, Math.min(r.short, -r.owe)), 0), overdue: [...all.values()].reduce((a, x) => a + x.overdue, 0), stock: st, riders, needs, tooMany: K.tooMany(held, cs, s),
      setup: { price: t.on('price', day) != null, upi: !!s.upiId, customers: tasks.c > 0, riders: tasks.r > 0, stock: st.owned + st.cold.owned > 0 } };
  },
  month: (env, v, q) => K.kpis(env, v, /^\d{4}-(0[1-9]|1[0-2])$/.test(q.get('m') || '') ? q.get('m') : today(env).slice(0, 7)),
  async customers(env, v) {
    const [cs, held, all] = await Promise.all([db(env).all('SELECT id,name,phone,address,qty,c_qty,days,slot,plan,rider_id,own_price,pay_when,pause_from,pause_to,user_id IS NOT NULL app FROM customers WHERE vendor_id=? ORDER BY name COLLATE NOCASE', v.id), K.holdings(env, v.id), K.moneyAll(env, v.id)]);
    return { customers: cs.map((c) => ({ ...c, ...held.get(c.id), due: all.get(c.id)?.due ?? 0, overdue: all.get(c.id)?.overdue ?? 0 })) };
  },
  async customer(env, v, q) {
    const D = db(env), c = await own(env, v, 'customers', q.get('id'));
    const [h, m, ds, ps, lost, t] = await Promise.all([K.holding(env, c.id), K.money(env, c.id), D.all('SELECT * FROM deliveries WHERE customer_id=? AND date<=? ORDER BY date DESC, done_at DESC LIMIT 60', c.id, addDays(today(env), 7)), D.all('SELECT * FROM payments WHERE customer_id=? ORDER BY at DESC LIMIT 40', c.id), D.all('SELECT * FROM lost_jars WHERE customer_id=? ORDER BY id DESC LIMIT 20', c.id), K.termsOf(env, v.id)]);
    delete c.invite_hash;
    return { depositLeft: await K.depositLeft(env, c, h.deposit), depositRate: K.depositFor(t, today(env), c.qty, c.c_qty), customer: { ...c, app: !!c.user_id }, ...h, money: m, deliveries: ds, payments: ps, lost, price: K.priceFor(c, t, today(env)), lostCharge: t.on('lostCharge', today(env)) ?? 0, coldPrice: K.coldPriceFor(c, t, today(env)), coldLostCharge: t.on('coldLostCharge', today(env)) ?? 0, cold: K.coldOn(K.settingsOf(v), t, today(env)) };
  },
  async riders(env, v) {
    const [l, m] = await Promise.all([db(env).all('SELECT id,name,phone,capacity,active,user_id IS NOT NULL app FROM riders WHERE vendor_id=? ORDER BY active DESC, name', v.id), B.riderMoney(env, v.id)]), M = new Map(m.map((r) => [r.id, r]));
    return { riders: l.map((r) => ({ ...r, short: M.get(r.id).short, owe: M.get(r.id).owe })) };
  },
  async day(env, v, q) {
    const D = db(env), d = date(q.get('date') || today(env)), s = K.settingsOf(v); await K.ensure(env, v.id, d <= addDays(today(env), 7) ? d : today(env));
    const [ds, riders, runs, late] = await Promise.all([
      D.all(`SELECT d.*, c.name, c.address, c.landmark, c.floor, c.phone, o.event FROM deliveries d JOIN customers c ON c.id=d.customer_id LEFT JOIN orders o ON o.id=d.order_id WHERE d.vendor_id=? AND d.date=? ORDER BY d.rider_id, d.seq, d.slot, c.address, c.name`, v.id, d),
      D.all('SELECT id,name,capacity FROM riders WHERE vendor_id=? AND active=1 ORDER BY name', v.id),
      D.all(`SELECT r.*, COALESCE((SELECT SUM(amount) FROM payments p WHERE p.run_id=r.id AND p.method='cash' AND p.status='Confirmed'),0) cash, COALESCE((SELECT SUM(given) FROM deliveries x WHERE x.run_id=r.id),0) given, COALESCE((SELECT SUM(taken+other) FROM deliveries x WHERE x.run_id=r.id),0) taken, COALESCE((SELECT SUM(c_given) FROM deliveries x WHERE x.run_id=r.id),0) c_given, COALESCE((SELECT SUM(c_taken) FROM deliveries x WHERE x.run_id=r.id),0) c_taken FROM runs r WHERE r.vendor_id=? AND (r.date=? OR (r.status<>'Closed' AND r.date<?))`, v.id, d, today(env)),
      D.all(`SELECT DISTINCT date FROM deliveries WHERE vendor_id=? AND status IN ('Scheduled','Out for delivery','Out for pickup') AND date<? ORDER BY date LIMIT 5`, v.id, today(env))]);
    // Orders that still wait for a yes are not deliveries yet, but the vendor looks for them here.
    const [inbox, asked, later] = await Promise.all([get.inbox(env, v), D.all(`SELECT id,event,date,qty,c_qty FROM orders WHERE vendor_id=? AND status='Requested' ORDER BY date`, v.id), D.all(`SELECT date, COUNT(*) n, SUM(qty) qty, SUM(c_qty) c_qty FROM deliveries WHERE vendor_id=? AND kind IN ('extra','event') AND status='Scheduled' AND date>? GROUP BY date ORDER BY date LIMIT 8`, v.id, addDays(today(env), 2))]);
    return { waiting: { plans: inbox.plans, requests: inbox.requests, orders: asked }, later, date: d, today: today(env), locked: !K.canChange(env, s, d), deliveries: ds, riders, runs, late: late.map((x) => x.date), full: v.jars_full, c_full: v.c_full, cold: await sells(env, v) };
  },
  async stock(env, v) { return { cold: await sells(env, v), stock: await K.stock(env, v), log: await db(env).all('SELECT * FROM stock_log WHERE vendor_id=? ORDER BY id DESC LIMIT 30', v.id) }; },
  async money(env, v) {
    const D = db(env), day = today(env), [all, cs, upi, refunds, unbilled] = await Promise.all([K.moneyAll(env, v.id), D.all('SELECT id,name,phone FROM customers WHERE vendor_id=?', v.id),
      D.all(`SELECT p.*, c.name FROM payments p JOIN customers c ON c.id=p.customer_id WHERE p.vendor_id=? AND p.status='Being checked' ORDER BY p.at`, v.id),
      D.all(`SELECT p.*, c.name FROM payments p JOIN customers c ON c.id=p.customer_id WHERE p.vendor_id=? AND p.kind IN ('refund','deposit_refund') ORDER BY p.at DESC LIMIT 15`, v.id),
      D.one(`SELECT COUNT(DISTINCT customer_id) n, COALESCE(SUM(amount),0) amount FROM deliveries WHERE vendor_id=? AND bill_id IS NULL AND kind IN ('plan','extra') AND ${DONE_Q} AND date<?`, v.id, monthStart(day))]);
    const name = new Map(cs.map((c) => [c.id, c])), bills = [];
    for (const [id, x] of all) for (const b of x.bills) if (b.status !== 'Paid') bills.push({ ...b, name: name.get(id)?.name, phone: name.get(id)?.phone });
    bills.sort((a, b) => (a.due_date < b.due_date ? -1 : 1));
    return { bills, dues: await B.dues(env, v, all), upi, refunds, unbilled, upiId: K.settingsOf(v).upiId, autoBill: K.settingsOf(v).autoBill, today: day };
  },
  async inbox(env, v) {
    const D = db(env);
    const [plans, requests, disputes] = await Promise.all([D.all(`SELECT * FROM customers WHERE vendor_id=? AND plan='Pending approval' ORDER BY created`, v.id),
      D.all(`SELECT r.*, c.name, c.qty plan_qty, c.c_qty plan_c_qty FROM requests r JOIN customers c ON c.id=r.customer_id WHERE r.vendor_id=? AND r.status='Waiting' ORDER BY r.date`, v.id),
      D.all(`SELECT x.*, c.name, d.date, d.given was_given, d.taken was_taken, d.c_given was_c_given, d.c_taken was_c_taken, d.qty, d.c_qty, r.name rider FROM disputes x JOIN customers c ON c.id=x.customer_id JOIN deliveries d ON d.id=x.delivery_id LEFT JOIN riders r ON r.id=d.rider_id WHERE x.vendor_id=? AND x.status='Waiting' ORDER BY x.at`, v.id)]);
    return { plans: plans.map(({ invite_hash, ...p }) => p), requests, disputes };
  },
  async orders(env, v) {
    await K.expireOrders(env, v.id);
    const D = db(env), os = await D.all('SELECT o.*, c.name, c.phone FROM orders o JOIN customers c ON c.id=o.customer_id WHERE o.vendor_id=? ORDER BY o.created DESC LIMIT 60', v.id);
    const [m, ds, st, t] = await Promise.all([K.ordersMoney(env, v.id, os), D.all(`SELECT id,order_id,kind,date,qty,given,taken,c_qty,c_given,c_taken,status,code,seq FROM deliveries WHERE vendor_id=? AND order_id IS NOT NULL ORDER BY seq`, v.id), K.stock(env, v), K.termsOf(env, v.id)]);
    const d = today(env);
    return { orders: os.map((o) => ({ ...o, money: m.get(o.id), deliveries: ds.filter((x) => x.order_id === o.id) })), stock: st, settings: K.settingsOf(v), terms: { price: t.on('price', d), deposit: t.on('deposit', d) ?? 0, lostCharge: t.on('lostCharge', d) ?? 0, coldPrice: t.on('coldPrice', d), coldDeposit: t.on('coldDeposit', d) ?? 0, coldLostCharge: t.on('coldLostCharge', d) ?? 0 }, today: d };
  },
  async settings(env, v) {
    const D = db(env), t = await K.termsOf(env, v.id), d = today(env);
    const [log, n] = await Promise.all([D.all('SELECT key,old,new,from_date,at FROM settings_log WHERE vendor_id=? ORDER BY id DESC LIMIT 40', v.id),
      D.one(`SELECT SUM(plan='Active' AND own_price IS NULL) follow, SUM(plan='Active' AND own_price IS NOT NULL) own, SUM(plan='Active' AND c_qty>0 AND c_own_price IS NULL) c_follow, SUM(plan='Active' AND c_own_price IS NOT NULL) c_own, (SELECT COUNT(*) FROM orders WHERE vendor_id=?1 AND status='Confirmed') orders FROM customers WHERE vendor_id=?1`, v.id)]);
    return { vendor: { name: v.name, city: v.city, phone: v.phone, code: v.code }, settings: K.settingsOf(v), terms: Object.fromEntries(K.TERMS.map((k) => [k, t.on(k, d)])), coming: t.rows.filter((r) => r.from_date > d), log, cold: K.coldOn(K.settingsOf(v), t, d), counts: { follow: n.follow || 0, own: n.own || 0, c_follow: n.c_follow || 0, c_own: n.c_own || 0, orders: n.orders }, today: d };
  },
};

const RULES = {
  upiId: (x) => (x === '' ? '' : /^[\w.\-]{2,}@[A-Za-z][\w.]{1,}$/.test(x) ? x : fail('bad_upi', 'This UPI ID does not look right')), payWhen: (x) => oneOf(x, 'payment time', ['after', 'before', 'each']), payDays: (x) => int(x, 'days', 0, 60),
  ways: (x) => { const l = ['upi', 'cash', 'bank'].filter((w) => Array.isArray(x) && x.includes(w)); return l.length ? l : fail('bad_ways', 'Keep at least one payment way'); }, riderDeposit: Boolean, riderCollect: Boolean, tooMany: (x) => int(x, 'number', 1, 20),
  slots: (x) => (Array.isArray(x) && x.length > 0 && x.length < 7 ? [...new Set(x.map((y) => text(y, 'time', 30)))] : fail('bad_slots', 'Add at least one time')), cutoffHour: (x) => int(x, 'time', 0, 23), cutoffDay: (x) => oneOf(x, 'day', ['before', 'same']),
  changeRule: (x) => oneOf(x, 'rule', ['never', 'above', 'always']), changeTimes: (x) => int(x, 'number', 1, 20), autoApprove: Boolean, proof: (x) => oneOf(x, 'proof', ['count', 'code']), leave: Boolean, disputeDays: (x) => int(x, 'days', 0, 30), extra: Boolean,
  bigMin: (x) => int(x, 'jars', 1, 1000), advance: (x) => int(x, 'advance', 0, 100), bigBalance: (x) => oneOf(x, 'balance', ['before', 'after']), quoteDays: (x) => int(x, 'days', 1, 60), noticeDays: (x) => int(x, 'days', 0, 90), floorFrom: (x) => int(x, 'floor', 1, 50),
  refund: (x) => (Array.isArray(x) && x.length <= 3 ? x.map((r) => [int(r[0], 'days', 0, 365), int(r[1], 'percent', 0, 100)]).sort((a, b) => b[0] - a[0]) : fail('bad_refund', 'Up to 3 steps')), source: (x) => oneOf(x, 'source', ['fill', 'buy', 'both']), fillPerDay: (x) => int(x, 'jars', 0, 100000), whatsapp: Boolean, cold: Boolean, autoBill: Boolean, autoRemind: Boolean, dailyNews: Boolean,
};

export const post = {
  ...B.post,
  async setting(env, v, b, me) {
    const D = db(env), day = today(env), key = String(b.key);
    if (K.TERMS.includes(key)) {
      const val = int(b.value, 'amount', key === 'price' || key === 'coldPrice' ? 1 : 0, 1e7), t = await K.termsOf(env, v.id), old = t.on(key, day);
      const from = old == null || (old === 0 && !['price', 'coldPrice'].includes(key) && !(await D.one(`SELECT id FROM customers WHERE vendor_id=? AND plan='Active' LIMIT 1`, v.id))) ? '2000-01-01' : addDays(day, K.settingsOf(v).noticeDays);
      await D.batch([D.q('DELETE FROM terms WHERE vendor_id=? AND key=? AND from_date>?', v.id, key, day), old !== val && D.q('INSERT INTO terms(vendor_id,key,value,from_date) VALUES(?,?,?,?)', v.id, key, val, from),
        D.q('INSERT INTO settings_log(vendor_id,key,old,new,from_date,user_id,at) VALUES(?,?,?,?,?,?,?)', v.id, key, old == null ? null : String(old), String(val), from < day ? day : from, me.id, now(env))]);
      if ((key === 'price' || key === 'coldPrice') && old != null && old !== val) await tell(env, (await D.all(`SELECT user_id FROM customers WHERE vendor_id=? AND plan='Active' AND user_id IS NOT NULL AND ${key === 'price' ? 'qty>0 AND own_price' : 'c_qty>0 AND c_own_price'} IS NULL LIMIT 1000`, v.id)).map((c) => says.price(c, v, val, from, key === 'coldPrice')));
      return { from: from < day ? day : from };
    }
    if (!Object.hasOwn(RULES, key)) fail('bad_setting', 'This setting cannot be changed');
    if (key === 'cold' && !b.value && (await D.one(`SELECT id FROM customers WHERE vendor_id=? AND c_qty>0 AND plan IN ('Active','Pending approval') LIMIT 1`, v.id))) fail('cold_used', 'Some customers have cold jars in their plan. Change their plan first', 409);
    const val = RULES[key](b.value), raw = JSON.parse(v.settings), old = K.settingsOf(v)[key]; raw[key] = val;
    await D.batch([D.q('UPDATE vendors SET settings=? WHERE id=?', JSON.stringify(raw), v.id), D.q('INSERT INTO settings_log(vendor_id,key,old,new,from_date,user_id,at) VALUES(?,?,?,?,?,?,?)', v.id, key, JSON.stringify(old), JSON.stringify(val), day, me.id, now(env))]);
    return {};
  },
  async profile(env, v, b) { await db(env).run('UPDATE vendors SET name=?, city=? WHERE id=?', text(b.name, 'business name', 60), text(b.city, 'city', 60), v.id); return {}; },
  // How much deposit this customer should give in all. Needed when the deposit price was set after they joined.
  async 'customer/deposit'(env, v, b) {
    const c = await own(env, v, 'customers', b.id), n = int(b.amount, 'deposit', 0, 1e9); if (c.plan !== 'Active') fail('state', 'This plan is not active', 409);
    await db(env).run('UPDATE customers SET deposit_due=? WHERE id=?', n, c.id); const left = await K.depositLeft(env, { ...c, deposit_due: n }, (await K.holding(env, c.id)).deposit); if (left) await tell(env, says.askDeposit(v, c, left)); return { left };
  },
  async 'customer/add'(env, v, b) {
    const D = db(env), x = boxes(b), ph = phone(b.phone), day = today(env), id = uid(), s = K.settingsOf(v), t = await K.termsOf(env, v.id), cold = K.coldOn(s, t, day), plan = b.qty || b.c_qty ? planBoxes(env, b, s, cold) : null, jars = int(b.jars ?? 0, 'jars they have', 0, 1000), cjars = int(b.c_jars ?? 0, 'cold jars they have', 0, 1000), due = int(b.due ?? 0, 'money they owe', 0, 1e9), dep = int(b.deposit ?? 0, 'deposit', 0, 1e9);
    if (await D.one('SELECT id FROM customers WHERE vendor_id=? AND phone=?', v.id, ph)) fail('exists', 'This number is already your customer', 409);
    const rider = b.rider_id ? (await own(env, v, 'riders', b.rider_id)).id : (await D.all('SELECT id FROM riders WHERE vendor_id=? AND active=1 LIMIT 2', v.id)).map((r) => r.id).filter((_, i, a) => a.length === 1)[0] ?? null;
    const want = plan && !jars && !cjars ? K.depositFor(t, day, plan.qty, plan.c_qty) : dep;
    await D.batch([
      D.q(`INSERT INTO customers(id,vendor_id,name,phone,address,landmark,floor,lift,leave_ok,rider_id,qty,c_qty,days,slot,plan,start_date,opening_jars,c_opening,deposit_due,created) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, id, v.id, x.name, ph, x.address, x.landmark, x.floor, x.lift, x.leave_ok, rider, plan?.qty ?? 0, plan?.c_qty ?? 0, plan?.days ?? 0, plan?.slot ?? '', plan ? 'Active' : 'None', plan?.start ?? null, jars, cjars, want, now(env)),
      plan && mark(env, { id, vendor_id: v.id }, 'Active'), due && D.q(`INSERT INTO charges(vendor_id,customer_id,kind,amount,note,date) VALUES(?,?,'opening',?,'',?)`, v.id, id, due, day),
      dep && D.q(`INSERT INTO payments(id,vendor_id,customer_id,kind,method,amount,status,note,date,at) VALUES(?,?,?,'deposit','opening',?,'Confirmed','opening',?,?)`, uid(), v.id, id, dep, day, now(env))]);
    const c = await D.one('SELECT * FROM customers WHERE id=?', id);
    if (due) await K.makeBill(env, s, t, c, 'now');
    if (plan) await K.ensure(env, v.id, addDays(day, 7), id);
    return { id };
  },
  async 'customer/save'(env, v, b) {
    const D = db(env), c = await own(env, v, 'customers', b.id), x = boxes(b), s = K.settingsOf(v), t = await K.termsOf(env, v.id), rider = b.rider_id ? (await own(env, v, 'riders', b.rider_id)).id : null;
    const price = b.own_price == null ? null : int(b.own_price, 'price', 1, 1e7), cprice = b.c_own_price == null ? null : int(b.c_own_price, 'cold price', 1, 1e7), pay = b.pay_when ? oneOf(b.pay_when, 'payment time', ['after', 'before', 'each']) : null, plan = c.plan === 'Active' ? planBoxes(env, { ...b, start: c.start_date }, s, K.coldOn(s, t, today(env))) : null;
    if (plan) hasPrice(t, today(env), { own_price: price, c_own_price: cprice }, plan);
    const change = plan && (await K.changePlan(env, t, c, plan));
    await D.batch([D.q('UPDATE customers SET name=?,address=?,landmark=?,floor=?,lift=?,leave_ok=?,rider_id=?,own_price=?,c_own_price=?,pay_when=? WHERE id=?', x.name, x.address, x.landmark, x.floor, x.lift, x.leave_ok, rider, price, cprice, pay, c.id),
      rider !== c.rider_id && D.q(`UPDATE deliveries SET rider_id=? WHERE customer_id=? AND status='Scheduled' AND run_id IS NULL AND kind<>'event'`, rider, c.id), change, plan && D.q('UPDATE customers SET days=?,slot=? WHERE id=?', plan.days, plan.slot, c.id)]);
    if (plan) await K.replan(env, s, await D.one('SELECT * FROM customers WHERE id=?', c.id));
    return {};
  },
  async 'customer/plan'(env, v, b) {
    const D = db(env), c = await own(env, v, 'customers', b.id), s = K.settingsOf(v), day = today(env), t = await K.termsOf(env, v.id), act = oneOf(b.action, 'action', ['approve', 'refuse', 'start', 'pause', 'resume', 'end']);
    if (act === 'approve' || act === 'start') {
      if (act === 'approve' ? c.plan !== 'Pending approval' : !['None', 'Ended'].includes(c.plan)) fail('state', 'This plan has already changed', 409);
      const p = act === 'start' ? planBoxes(env, b, s, K.coldOn(s, t, day)) : { qty: c.qty, c_qty: c.c_qty, days: c.days, slot: c.slot, start: c.start_date > day ? c.start_date : addDays(day, 1) }, h = await K.holding(env, c.id); hasPrice(t, day, c, p);
      await D.batch([D.q(`UPDATE customers SET plan='Active',plan_reason=NULL,end_date=NULL,pause_from=NULL,pause_to=NULL,qty=?,c_qty=?,days=?,slot=?,start_date=?,deposit_due=?,rider_id=COALESCE(?,rider_id) WHERE id=?`, p.qty, p.c_qty, p.days, p.slot, p.start, h.jars || h.c_jars ? c.deposit_due : K.depositFor(t, day, p.qty, p.c_qty), b.rider_id ? (await own(env, v, 'riders', b.rider_id)).id : null, c.id), mark(env, c, 'Active')]);
      await K.ensure(env, v.id, addDays(day, 7), c.id); if (act === 'approve') await tell(env, says.planOk(v, c, true));
    } else if (act === 'refuse') {
      if (c.plan !== 'Pending approval') fail('state', 'This plan has already changed', 409);
      await D.run(`UPDATE customers SET plan='Ended', plan_reason=? WHERE id=?`, text(b.reason, 'reason', 120), c.id); await tell(env, says.planOk(v, c, false, b.reason));
    } else await planAct(env, v, c, act, b);
    return {};
  },
  async 'customer/invite'(env, v, b) { const c = await own(env, v, 'customers', b.id); return { code: await invite(env, 'customers', c), phone: c.phone, name: c.name }; },
  async 'customer/lost'(env, v, b) {
    const D = db(env), c = await own(env, v, 'customers', b.id), n = int(b.n, 'jars', 1, 500), h = await K.holding(env, c.id), charge = int(b.charge, 'charge', 0, 1e7) * n, day = today(env);
    if (n > (b.cold ? h.c_jars : h.jars)) fail('too_many', 'This customer does not have that many jars', 409);
    const use = Math.min(h.deposit, charge);
    await D.batch([D.q('INSERT INTO lost_jars(vendor_id,customer_id,n,c_n,charge,note,date) VALUES(?,?,?,?,?,?,?)', v.id, c.id, b.cold ? 0 : n, b.cold ? n : 0, charge, optText(b.note, 'note'), day),
      use && D.q(`INSERT INTO payments(id,vendor_id,customer_id,kind,method,amount,status,note,date,at) VALUES(?,?,?,'deposit_use','deposit',?,'Confirmed','lost',?,?)`, uid(), v.id, c.id, use, day, now(env)),
      charge > use && D.q(`INSERT INTO charges(vendor_id,customer_id,kind,amount,note,date) VALUES(?,?,'lost',?,?,?)`, v.id, c.id, charge - use, String(n), day)]);
    return { used: use, billed: charge - use };
  },
  async 'rider/add'(env, v, b, me) {
    const D = db(env), ph = b.self ? me.phone : phone(b.phone), name = b.self ? me.name : text(b.name, 'name', 60), old = await D.one('SELECT * FROM riders WHERE vendor_id=? AND phone=?', v.id, ph), id = old?.id ?? uid(), cap = int(b.capacity ?? 16, 'jars on the vehicle', 1, 500);
    if (old?.active) fail('exists', 'This number is already your rider', 409);
    if (old) await D.run('UPDATE riders SET active=1,name=?,capacity=?,user_id=? WHERE id=?', name, cap, b.self ? me.id : null, id);
    else await D.run('INSERT INTO riders(id,vendor_id,user_id,name,phone,capacity) VALUES(?,?,?,?,?,?)', id, v.id, b.self ? me.id : null, name, ph, cap);
    return { id, code: b.self ? null : await invite(env, 'riders', { id }) };
  },
  async 'rider/invite'(env, v, b) { const r = await own(env, v, 'riders', b.id); return { code: await invite(env, 'riders', r), phone: r.phone, name: r.name }; },
  async 'rider/remove'(env, v, b) {
    const D = db(env), r = await own(env, v, 'riders', b.id);
    if (await D.one(`SELECT id FROM runs WHERE rider_id=? AND status<>'Closed'`, r.id)) fail('open_run', 'Close this rider’s day first', 409);
    await D.batch([D.q('UPDATE riders SET active=0,user_id=NULL,invite_hash=NULL WHERE id=?', r.id), D.q(`UPDATE deliveries SET rider_id=NULL WHERE rider_id=? AND status='Scheduled'`, r.id), D.q('UPDATE customers SET rider_id=NULL WHERE rider_id=?', r.id), D.q('UPDATE repeats SET active=0 WHERE vendor_id=? AND rider_id=?', v.id, r.id)]);
    return {};
  },
  async 'day/assign'(env, v, b) {
    const ids = Array.isArray(b.ids) && b.ids.length && b.ids.length <= 90 ? b.ids.map(String) : fail('bad_ids', 'Pick at least one stop'), r = b.rider ? (await own(env, v, 'riders', b.rider)).id : null;
    await db(env).run(`UPDATE deliveries SET rider_id=? WHERE vendor_id=? AND status='Scheduled' AND id IN (${ids.map(() => '?')})`, r, v.id, ...ids); return {};
  },
  async 'day/order'(env, v, b) { const ids = (Array.isArray(b.ids) ? b.ids : []).slice(0, 200), D = db(env); await D.batch(ids.map((id, i) => D.q(`UPDATE deliveries SET seq=? WHERE id=? AND vendor_id=? AND kind<>'event'`, i + 1, String(id), v.id))); return {}; },
  async 'day/load'(env, v, b) {
    const D = db(env), r = await own(env, v, 'riders', b.rider), day = today(env), n = int(b.n ?? 0, 'full jars', 0, 1000), k = int(b.c_n ?? 0, 'full cold jars', 0, 1000), s = K.settingsOf(v);
    if (n + k < 1) fail('no_qty', 'Choose at least one jar');
    if (!K.canChange(env, s, day)) { /* the list for today is final */ } else fail('early', 'Customers can still change today’s jars. Load after the last time to change', 409);
    if (n > v.jars_full) fail('no_jars', `Only ${v.jars_full} full jars are in your store`, 409); if (k > v.c_full) fail('no_jars', `Only ${v.c_full} full cold jars are in your store`, 409);
    const run = await D.one('SELECT * FROM runs WHERE rider_id=? AND date=?', r.id, day);
    if (run?.status === 'Closed') fail('closed', 'This rider’s day is already closed', 409);
    const riding = run ? (await D.one('SELECT COALESCE(SUM(given+c_given),0) g FROM deliveries WHERE run_id=?', run.id)) : { g: 0 };
    if ((run ? run.loaded + run.c_loaded : 0) - riding.g + n + k > r.capacity) fail('too_heavy', `This vehicle can carry ${r.capacity} full jars`, 409);
    await D.batch([run ? D.q('UPDATE runs SET loaded=loaded+?, c_loaded=c_loaded+? WHERE id=?', n, k, run.id) : D.q('INSERT INTO runs(id,vendor_id,rider_id,date,loaded,c_loaded) VALUES(?,?,?,?,?,?)', uid(), v.id, r.id, day, n, k), D.q('UPDATE vendors SET jars_full=jars_full-?, c_full=c_full-? WHERE id=?', n, k, v.id)]);
    await tell(env, says.load(r, n, k)); return {};
  },
  async 'day/unload'(env, v, b) {
    const D = db(env), run = await own(env, v, 'runs', b.run), n = run.loaded - run.confirmed, k = run.c_loaded - run.c_confirmed;
    if (n + k <= 0 || run.status === 'Closed') fail('state', 'The rider already confirmed this load', 409);
    await D.batch([run.confirmed + run.c_confirmed ? D.q('UPDATE runs SET loaded=confirmed, c_loaded=c_confirmed WHERE id=?', run.id) : D.q('DELETE FROM runs WHERE id=?', run.id), D.q('UPDATE vendors SET jars_full=jars_full+?, c_full=c_full+? WHERE id=?', n, k, v.id)]); return {};
  },
  // The vendor enters a stop by hand. Jars come from and go back to the store, unless the rider has an open run.
  async 'day/record'(env, v, b) {
    const D = db(env), d = await own(env, v, 'deliveries', b.id);
    if (d.date > today(env)) fail('future', 'This day has not come yet', 409);
    if (['Skipped', 'Cancelled'].includes(d.status)) fail('state', 'This stop is skipped or cancelled', 409);
    const e = stop(b), run = d.run_id ? await D.one('SELECT * FROM runs WHERE id=?', d.run_id) : d.rider_id ? await D.one(`SELECT * FROM runs WHERE rider_id=? AND date=? AND status='Out'`, d.rider_id, d.date) : null;
    if (run && run.status !== 'Closed') return told(env, v, d, await K.record(env, v, d, { ...e, code: d.code }, { rider: run.rider_id, run: run.id }));
    if (run) fail('closed', 'This day is closed. Correct the count from the customer page', 409);
    const redo = K.DONE.includes(d.status), g = e.given - (redo ? d.given : 0), k = e.taken - (redo ? d.taken : 0), cg = e.c_given - (redo ? d.c_given : 0), ck = e.c_taken - (redo ? d.c_taken : 0);
    if (g > v.jars_full) fail('no_jars', `Only ${v.jars_full} full jars are in your store`, 409); if (cg > v.c_full) fail('no_jars', `Only ${v.c_full} full cold jars are in your store`, 409);
    const r = await K.record(env, v, d, { ...e, code: d.code }, {});
    await D.run('UPDATE vendors SET jars_full=jars_full-?, jars_empty=jars_empty+?, c_full=c_full-?, c_empty=c_empty+? WHERE id=?', g, k, cg, ck, v.id);
    return told(env, v, d, r);
  },
  async 'day/skip'(env, v, b) {
    const D = db(env), d = await own(env, v, 'deliveries', b.id), act = oneOf(b.action, 'action', ['skip', 'undo', 'cancel', 'move', 'qty']);
    if (act === 'move') {
      if (!['Failed', 'Scheduled'].includes(d.status) || d.moved_from === 'moved') fail('state', 'This stop cannot be moved', 409);
      const to = date(b.date); if (to < today(env)) fail('past', 'Pick today or a later day');
      await D.batch([D.q(`UPDATE deliveries SET moved_from='moved', status=CASE status WHEN 'Scheduled' THEN 'Cancelled' ELSE status END WHERE id=?`, d.id), D.q(`INSERT INTO deliveries(id,vendor_id,customer_id,order_id,kind,date,slot,qty,c_qty,custom,rider_id,seq,code,moved_from) VALUES(?,?,?,?,?,?,?,?,?,1,?,?,?,?)`, uid(), v.id, d.customer_id, d.order_id, d.kind === 'plan' ? 'extra' : d.kind, to, d.slot, d.qty, d.c_qty, d.rider_id, d.seq, d.code, d.id)]);
      return {};
    }
    if (act === 'undo' ? d.status !== 'Skipped' : d.status !== 'Scheduled') fail('state', 'This stop has already changed', 409);
    if (act === 'qty') { const q = two(b, await sells(env, v), 500); await D.run('UPDATE deliveries SET qty=?, c_qty=?, custom=1 WHERE id=?', q.qty, q.c_qty, d.id); }
    else await D.run('UPDATE deliveries SET status=?, custom=1 WHERE id=?', { skip: 'Skipped', undo: 'Scheduled', cancel: 'Cancelled' }[act], d.id);
    return {};
  },
  async 'day/close'(env, v, b) {
    const D = db(env), run = await own(env, v, 'runs', b.run);
    if (run.status === 'Closed') fail('closed', 'This day is already closed', 409);
    if (run.confirmed !== run.loaded || run.c_confirmed !== run.c_loaded) fail('loading', 'The rider has not confirmed the load yet', 409);
    const open = await D.one(`SELECT COUNT(*) n FROM deliveries WHERE rider_id=? AND date=? AND status IN ('Scheduled','Out for delivery','Out for pickup')`, run.rider_id, run.date);
    if (open.n) fail('open_stops', `${open.n} stops are not finished yet`, 409);
    const f = int(b.full, 'full jars', 0, 5000), e = int(b.empty, 'empty jars', 0, 5000), x = int(b.broken ?? 0, 'broken jars', 0, 5000), o = int(b.other ?? 0, 'other brand jars', 0, 5000), cf = int(b.c_full ?? 0, 'full cold jars', 0, 5000), ce = int(b.c_empty ?? 0, 'empty cold jars', 0, 5000), cx = int(b.c_broken ?? 0, 'broken cold jars', 0, 5000), cash = int(b.cash, 'cash', 0, 1e9);
    const [j, m] = await Promise.all([D.one('SELECT COALESCE(SUM(given),0) g, COALESCE(SUM(taken+other),0) t, COALESCE(SUM(c_given),0) cg, COALESCE(SUM(c_taken),0) ct FROM deliveries WHERE run_id=?', run.id), D.one(`SELECT COALESCE(SUM(amount),0) n FROM payments WHERE run_id=? AND method='cash' AND status='Confirmed'`, run.id)]);
    const missing = run.loaded + j.t - j.g - (f + e + x + o), cmiss = run.c_loaded + j.ct - j.cg - (cf + ce + cx), note = optText(b.note, 'reason');
    if ((missing || cmiss || cash !== m.n) && !note) fail('need_note', 'The jars or cash do not match. Write the reason', 409);
    await D.batch([D.q(`UPDATE runs SET status='Closed',back_full=?,back_empty=?,back_broken=?,back_other=?,missing=?,c_back_full=?,c_back_empty=?,c_back_broken=?,c_missing=?,cash_due=?,cash_got=?,note=?,closed=? WHERE id=?`, f, e, x, o, missing, cf, ce, cx, cmiss, m.n, cash, note, now(env), run.id), D.q('UPDATE vendors SET jars_full=jars_full+?, jars_empty=jars_empty+?, c_full=c_full+?, c_empty=c_empty+? WHERE id=?', f, e, cf, ce, v.id)]);
    return { missing, c_missing: cmiss, short: m.n - cash };
  },
  async stock(env, v, b) {
    const D = db(env), kind = oneOf(b.kind, 'action', ['fill', 'new', 'broken', 'count']), cold = !!b.cold, hf = cold ? v.c_full : v.jars_full, he = cold ? v.c_empty : v.jars_empty; let f = 0, e = 0;
    if (kind === 'count') { f = int(b.full, 'full jars', 0, 100000) - hf; e = int(b.empty, 'empty jars', 0, 100000) - he; }
    else { const n = int(b.n, 'jars', 1, 100000), full = b.where !== 'empty'; if (kind === 'fill') { f = n; e = -n; } else if (kind === 'new') full ? (f = n) : (e = n); else full ? (f = -n) : (e = -n); }
    if (hf + f < 0 || he + e < 0) fail('no_jars', 'You do not have that many jars in your store', 409);
    await D.batch([D.q(`UPDATE vendors SET ${cold ? 'c_full=c_full+?, c_empty=c_empty+?' : 'jars_full=jars_full+?, jars_empty=jars_empty+?'} WHERE id=?`, f, e, v.id), D.q('INSERT INTO stock_log(vendor_id,kind,jars_full,jars_empty,c_full,c_empty,note,date) VALUES(?,?,?,?,?,?,?,?)', v.id, kind, cold ? 0 : f, cold ? 0 : e, cold ? f : 0, cold ? e : 0, optText(b.note, 'note'), today(env))]); return {};
  },
  // Works on a few customers at a time, so one request stays small. The app calls again until nothing is left.
  async 'bills/make'(env, v, b) {
    const D = db(env), s = K.settingsOf(v), t = await K.termsOf(env, v.id), after = String(b.after || ''), one = b.id ? await own(env, v, 'customers', b.id) : null;
    const cs = one ? [one] : await D.all('SELECT * FROM customers WHERE vendor_id=? AND id>? ORDER BY id LIMIT 7', v.id, after); let made = 0;
    const news = []; for (const c of cs) { const x = await K.makeBill(env, s, t, c, one ? 'now' : 'month'); if (x) { made++; if (x.amount > 0) news.push(says.bill(v, c, x)); } } await tell(env, news);
    return { made, next: !one && cs.length === 7 ? cs[6].id : null };
  },
  async 'payment/add'(env, v, b) {
    const c = await own(env, v, 'customers', b.id), kind = oneOf(b.kind, 'kind', ['water', 'deposit', 'refund', 'deposit_refund']), amount = int(b.amount, 'amount', 1, 1e9), o = b.order ? await own(env, v, 'orders', b.order) : null;
    if (o && (o.customer_id !== c.id || kind === 'deposit_refund')) fail('bad_order', 'Check the order');
    if (!o && kind === 'deposit_refund' && amount > (await K.holding(env, c.id)).deposit) fail('too_much', 'This is more than the deposit held', 409);
    if (!o && kind === 'refund' && amount > (await K.money(env, c.id)).credit) fail('too_much', 'This is more than the credit', 409);
    if (o && kind === 'refund' && amount > (await K.orderMoney(env, o)).net) fail('too_much', 'This is more than the money to return', 409);
    await db(env).run(`INSERT INTO payments(id,vendor_id,customer_id,order_id,kind,method,amount,status,ref,date,at) VALUES(?,?,?,?,?,?,?,'Confirmed',?,?,?)`, uid(), v.id, c.id, o?.id ?? null, kind, oneOf(b.method, 'method', ['cash', 'upi', 'bank']), amount, optText(b.ref, 'reference', 40), today(env), now(env));
    if (kind === 'water' && c.promise) await db(env).run('UPDATE customers SET promise=NULL WHERE id=?', c.id);
    await tell(env, /refund/.test(kind) ? says.back(v, c, amount) : says.payOk(v, c, true, amount));
    if (o) await confirmIfPaid(env, o.id); return {};
  },
  async 'payment/decide'(env, v, b) {
    const D = db(env), p = await own(env, v, 'payments', b.id); if (p.status !== 'Being checked') fail('state', 'This payment is already decided', 409);
    await D.run('UPDATE payments SET status=?, date=? WHERE id=?', b.ok === true ? 'Confirmed' : 'Not found', b.ok === true ? today(env) : p.date, p.id); await tell(env, says.payOk(v, await own(env, v, 'customers', p.customer_id), b.ok === true, p.amount));
    if (p.order_id && b.ok === true) await confirmIfPaid(env, p.order_id); return {};
  },
  async 'request/decide'(env, v, b) {
    const D = db(env), r = await own(env, v, 'requests', b.id); if (r.status !== 'Waiting') fail('state', 'This is already decided', 409);
    if (b.ok === true) {
      if (r.kind !== 'plan' && r.date < today(env)) fail('past', 'This day has passed', 409);
      const c = await D.one('SELECT * FROM customers WHERE id=?', r.customer_id);
      if (r.kind === 'extra') await D.run(`INSERT INTO deliveries(id,vendor_id,customer_id,kind,date,slot,qty,c_qty,custom,rider_id) VALUES(?,?,?,'extra',?,?,?,?,1,?)`, uid(), v.id, c.id, r.date, c.slot, r.qty, r.c_qty, c.rider_id);
      if (r.kind === 'change') { const x = await D.run(`UPDATE deliveries SET qty=?, c_qty=?, custom=1 WHERE customer_id=? AND date=? AND kind='plan' AND status='Scheduled'`, r.qty, r.c_qty, c.id, r.date); if (!x.meta.changes) fail('state', 'This delivery has already gone out', 409); }
      if (r.kind === 'plan') { await D.batch([await K.changePlan(env, await K.termsOf(env, v.id), c, r)]); await K.replan(env, K.settingsOf(v), { ...c, qty: r.qty, c_qty: r.c_qty }); }
    }
    await D.run('UPDATE requests SET status=?, reason=? WHERE id=?', b.ok === true ? 'Accepted' : 'Declined', b.ok === true ? null : text(b.reason, 'reason', 120), r.id); await tell(env, says.wantOk(v, await own(env, v, 'customers', r.customer_id), b.ok === true, b.reason)); return {};
  },
  async 'dispute/decide'(env, v, b) {
    const D = db(env), x = await own(env, v, 'disputes', b.id); if (x.status !== 'Waiting') fail('state', 'This is already decided', 409);
    if (b.ok === true) await K.correct(env, v, await own(env, v, 'deliveries', x.delivery_id), counts({ given: b.given ?? x.given, taken: b.taken ?? x.taken, c_given: b.c_given ?? x.c_given, c_taken: b.c_taken ?? x.c_taken }));
    await D.run('UPDATE disputes SET status=?, reason=? WHERE id=?', b.ok === true ? 'Accepted' : 'Refused', b.ok === true ? null : text(b.reason, 'reason', 120), x.id); await tell(env, says.wrongOk(v, await own(env, v, 'customers', x.customer_id), b.ok === true, b.reason)); return {};
  },
  async 'delivery/correct'(env, v, b) { await K.correct(env, v, await own(env, v, 'deliveries', b.id), counts(b)); return {}; },

  async 'order/quote'(env, v, b) {
    const D = db(env), o = await own(env, v, 'orders', b.id), s = K.settingsOf(v); if (!['Requested', 'Quoted', 'Expired'].includes(o.status) || o.accepted) fail('state', 'This order has already changed', 409);
    const price = o.qty ? int(b.price, 'price', 1, 1e7) : 0, dep = o.qty ? int(b.deposit, 'deposit', 0, 1e7) : 0, lost = o.qty ? int(b.lost, 'lost jar charge', 0, 1e7) : 0, cp = o.c_qty ? int(b.c_price, 'cold price', 1, 1e7) : 0, cd = o.c_qty ? int(b.c_deposit ?? 0, 'cold deposit', 0, 1e7) : 0, cl = o.c_qty ? int(b.c_lost ?? 0, 'lost cold jar charge', 0, 1e7) : 0, adv = int(b.advance, 'advance', 0, 100), pick = date(b.pickup, 'pickup date'), trips = int(b.trips ?? 1, 'trips', 1, Math.min(20, Math.max(o.qty, o.c_qty))), st = await K.stock(env, v), short = Math.max(0, o.qty - Math.max(0, st.free)) + Math.max(0, o.c_qty - Math.max(0, st.cold.free));
    if (o.date <= today(env)) fail('past', 'The event day has come', 409); if (pick < o.date) fail('bad_pickup', 'Pickup must be on or after the event day');
    if (short > 0 && !optText(b.short, 'reason')) fail('short', `You are ${short} jars short. Write how you will get them`, 409);
    const limit = Date.parse(addDays(o.date, -2) + 'T12:30:00Z'), wish = now(env) + (b.hours ? int(b.hours, 'hours', 1, 240) : s.quoteDays * 24) * 36e5, until = b.hours ? Math.min(wish, Date.parse(o.date + 'T00:00:00Z') - 5.5 * 36e5) : Math.min(wish, limit);
    if (until <= now(env)) fail('need_hours', 'The event is very soon. Pick for how many hours the quote is valid', 409);
    await D.run(`UPDATE orders SET status='Quoted',price=?,deposit=?,lost_charge=?,c_price=?,c_deposit=?,c_lost_charge=?,advance_pct=?,balance_when=?,pickup_date=?,trips=?,quote_until=?,refund=?,short_reason=? WHERE id=?`, price, dep, lost, cp, cd, cl, adv, s.bigBalance, pick, trips, until, JSON.stringify(s.refund), optText(b.short, 'reason') || null, o.id); await tell(env, says.quote(v, await own(env, v, 'customers', o.customer_id), o)); return { until };
  },
  async 'order/decline'(env, v, b) { const o = await own(env, v, 'orders', b.id); if (!['Requested', 'Quoted'].includes(o.status) || o.accepted) fail('state', 'This order has already changed', 409); await db(env).run(`UPDATE orders SET status='Declined', reason=? WHERE id=?`, text(b.reason, 'reason', 120), o.id); await tell(env, says.eventNo(v, await own(env, v, 'customers', o.customer_id), o, b.reason)); return {}; },
  async 'order/cancel'(env, v, b) { const o = await own(env, v, 'orders', b.id); await cancelOrder(env, o, 100, 'Vendor: ' + text(b.reason, 'reason', 120)); await tell(env, says.eventNo(v, await own(env, v, 'customers', o.customer_id), o, b.reason)); return {}; },
  async 'order/lost'(env, v, b) {
    const D = db(env), o = await own(env, v, 'orders', b.id), m = await K.orderMoney(env, o), n = int(b.n ?? 0, 'jars', 0, 1000), k = int(b.c_n ?? 0, 'cold jars', 0, 1000); if (o.status !== 'Confirmed' || m.open || n + k < 1 || n > m.out || k > m.c_out) fail('state', 'Count the jars that came back first', 409);
    await D.batch([D.q('UPDATE orders SET lost=lost+?, c_lost=c_lost+? WHERE id=?', n, k, o.id), D.q('INSERT INTO lost_jars(vendor_id,customer_id,order_id,n,c_n,charge,note,date) VALUES(?,?,?,?,?,?,?,?)', v.id, o.customer_id, o.id, n, k, n * o.lost_charge + k * o.c_lost_charge, 'event', today(env))]); return {};
  },
  async 'order/complete'(env, v, b) {
    const D = db(env), o = await own(env, v, 'orders', b.id), m = await K.orderMoney(env, o); if (o.status !== 'Confirmed') fail('state', 'This order is not running', 409);
    if (m.open) fail('open', 'Some jars are not delivered yet', 409); if (m.out || m.c_out) fail('jars_out', `${m.out + m.c_out} jars are still not back or charged`, 409); if (m.net) fail('money', m.net > 0 ? 'Return the money first' : 'The customer still has to pay', 409);
    await D.batch([D.q(`UPDATE orders SET status='Completed' WHERE id=?`, o.id), D.q(`UPDATE deliveries SET status='Cancelled' WHERE order_id=? AND status IN ('Scheduled','Out for pickup')`, o.id)]); return {};
  },
};
const told = async (env, v, d, r) => { await tell(env, says.stop(v, await own(env, v, 'customers', d.customer_id), d, r)); return r; };
const sells = async (env, v) => K.coldOn(K.settingsOf(v), await K.termsOf(env, v.id), today(env));
const counts = (b) => ({ given: int(b.given, 'full jars', 0, 500), taken: int(b.taken, 'empty jars', 0, 500), ...(b.c_given == null ? {} : { c_given: int(b.c_given, 'full cold jars', 0, 500), c_taken: int(b.c_taken ?? 0, 'empty cold jars', 0, 500) }) });
export const stop = (b) => ({ c_given: int(b.c_given ?? 0, 'full cold jars', 0, 500), c_taken: int(b.c_taken ?? 0, 'empty cold jars', 0, 500), c_broken: int(b.c_broken ?? 0, 'broken cold jars', 0, 500), given: int(b.given, 'full jars', 0, 500), taken: int(b.taken, 'empty jars', 0, 500), broken: int(b.broken ?? 0, 'broken jars', 0, 500), other: int(b.other ?? 0, 'other brand jars', 0, 500), money: int(b.money ?? 0, 'money', 0, 1e8), deposit: int(b.deposit ?? 0, 'deposit', 0, 1e8), method: oneOf(b.method ?? 'cash', 'method', ['cash', 'upi']), reason: b.reason ? text(b.reason, 'reason', 60) : null, code: b.code == null ? null : String(b.code).slice(0, 8) });

export async function confirmIfPaid(env, id) { const o = await db(env).one('SELECT * FROM orders WHERE id=?', id), m = await K.orderMoney(env, o); if (o.status === 'Quoted' && o.accepted && m.paid >= m.advance) await K.confirmOrder(env, o); }
export async function cancelOrder(env, o, pct, reason) {
  const D = db(env), m = await K.orderMoney(env, o); if (!['Requested', 'Quoted', 'Confirmed'].includes(o.status) || m.given) fail('state', 'This order cannot be cancelled now', 409);
  await D.batch([D.q(`UPDATE orders SET status='Cancelled', reason=?, cancel_due=? WHERE id=?`, reason, Math.round((m.paid * pct) / 100), o.id), D.q(`UPDATE deliveries SET status='Cancelled' WHERE order_id=? AND status='Scheduled'`, o.id)]);
}
// Pause, resume and end are the same for the vendor and the customer.
export async function planAct(env, v, c, act, b) {
  const D = db(env), s = K.settingsOf(v), day = today(env); if (c.plan !== 'Active') fail('state', 'This plan is not active', 409);
  if (act === 'pause') {
    const from = b.from ? date(b.from, 'start date') : addDays(day, 1), to = b.to ? date(b.to, 'end date') : null; if (from < day || (to && to < from)) fail('bad_dates', 'Check the dates');
    await D.run('UPDATE customers SET pause_from=?, pause_to=? WHERE id=?', from, to, c.id); await K.replan(env, s, { ...c, pause_from: from, pause_to: to }, true);
  } else if (act === 'resume') { await D.run('UPDATE customers SET pause_from=NULL, pause_to=NULL WHERE id=?', c.id); await K.replan(env, s, { ...c, pause_from: null, pause_to: null }); }
  else {
    const sql = [D.q(`UPDATE customers SET plan='Ended', end_date=? WHERE id=?`, day, c.id), mark(env, c, 'Ended'), D.q(`UPDATE deliveries SET status='Cancelled' WHERE customer_id=? AND status='Scheduled' AND order_id IS NULL`, c.id), D.q(`UPDATE requests SET status='Declined', reason='Plan ended' WHERE customer_id=? AND status='Waiting'`, c.id)], h = await K.holding(env, c.id);
    if (h.jars > 0 || h.c_jars > 0) sql.push(D.q(`INSERT INTO deliveries(id,vendor_id,customer_id,kind,date,slot,qty,c_qty,custom,rider_id) VALUES(?,?,?,'pickup',?,?,?,?,1,?)`, uid(), v.id, c.id, addDays(day, 1), c.slot, Math.max(0, h.jars), Math.max(0, h.c_jars), c.rider_id));
    await D.batch(sql); const x = await K.makeBill(env, s, await K.termsOf(env, v.id), { ...c, plan: 'Ended' }, 'final'); if (x?.amount > 0) await tell(env, says.bill(v, c, x));
  }
}
