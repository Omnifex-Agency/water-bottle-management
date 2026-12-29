import { db, fail, now, today, int, sha } from './lib.js';
import * as K from './core.js';
import { stop } from './vendor.js';
import { tell, says } from './notify.js';

export async function load(env, me, id) { const r = await db(env).one(`SELECT * FROM riders WHERE id=? AND user_id=? AND active=1`, String(id || ''), me.id); if (!r) fail('removed', 'You are not a rider for this vendor', 403); return { r, v: await db(env).one('SELECT * FROM vendors WHERE id=?', r.vendor_id) }; }
export async function board(env, { r, v }) {
  const D = db(env), day = today(env), s = K.settingsOf(v); await K.ensure(env, v.id, day);
  const run = await D.one(`SELECT * FROM runs WHERE rider_id=? AND (date=? OR status<>'Closed') ORDER BY date LIMIT 1`, r.id, day), d = run?.date ?? day;
  const base = { today: day, date: d, rider: { id: r.id, name: r.name }, vendor: { name: v.name, phone: v.phone, upiId: s.upiId }, ways: s.ways, proof: s.proof, leave: s.leave, run: run && { id: run.id, loaded: run.loaded, confirmed: run.confirmed, c_loaded: run.c_loaded, c_confirmed: run.c_confirmed, c_missing: run.c_missing, status: run.status, missing: run.missing, cash_due: run.cash_due, cash_got: run.cash_got } };
  if (d >= day && K.canChange(env, s, d)) return { ...base, stops: [], wait: true };
  const ds = await D.all(`SELECT * FROM deliveries WHERE rider_id=? AND date=? AND status NOT IN ('Skipped','Cancelled') ORDER BY seq, slot, id`, r.id, d); if (!ds.length) return { ...base, stops: [] };
  const [cs, held, all, os, t, ps] = await Promise.all([D.all('SELECT * FROM customers WHERE vendor_id=? AND id IN (SELECT customer_id FROM deliveries WHERE rider_id=? AND date=?)', v.id, r.id, d), K.holdings(env, v.id, 'AND c.id IN (SELECT customer_id FROM deliveries WHERE rider_id=? AND date=?)', r.id, d), s.riderCollect ? K.moneyAll(env, v.id) : new Map(), D.all(`SELECT * FROM orders WHERE vendor_id=? AND status='Confirmed'`, v.id), K.termsOf(env, v.id),
    run ? D.all(`SELECT delivery_id,kind,method,amount FROM payments WHERE run_id=? AND status IN ('Confirmed','Being checked')`, run.id) : []]);
  const om = await K.ordersMoney(env, v.id, os), C = new Map(cs.map((c) => [c.id, c])), O = new Map(os.map((o) => [o.id, o]));
  return { ...base, cold: K.coldOn(s, t, d), stops: await Promise.all(ds.map(async (x) => {
    const c = C.get(x.customer_id), o = O.get(x.order_id), h = held.get(c.id), done = !K.OPEN.includes(x.status), need = x.kind !== 'pickup' && (o || s.proof === 'code');
    return { id: x.id, kind: x.kind, qty: x.qty, c_qty: x.c_qty, status: x.status, slot: x.slot, seq: x.seq, name: o ? `${o.event}: ${o.contact}` : c.name, phone: o ? o.contact_phone : c.phone, address: o ? o.place : c.address, landmark: o ? '' : c.landmark, floor: o ? 0 : c.floor, leave: s.leave && !!c.leave_ok && !o, holding: h.jars - (done ? x.given - x.taken : 0), c_holding: h.c_jars - (done ? x.c_given - x.c_taken : 0),
      empties: x.kind === 'pickup' ? (o ? om.get(o.id).out : h.jars) : o ? 0 : Math.max(0, Math.min(x.qty, h.jars)), c_empties: x.kind === 'pickup' ? (o ? om.get(o.id).c_out : h.c_jars) : o ? 0 : Math.max(0, Math.min(x.c_qty, h.c_jars)), many: (h.jars > c.qty * s.tooMany || h.c_jars > c.c_qty * s.tooMany) && c.plan === 'Active', collect: K.toCollect(s, t, c, x, { deposit: h.deposit, due: all.get(c.id)?.due ?? 0, order: o, orderMoney: o && om.get(o.id) }),
      needCode: !!need && !!x.code, codeHash: need && x.code ? await sha(`${x.id}:${x.code}`) : null, given: x.given, taken: x.taken, c_given: x.c_given, c_taken: x.c_taken, c_broken: x.c_broken, broken: x.broken, other: x.other, reason: x.reason, paid: ps.filter((p) => p.delivery_id === x.id) };
  })) };
}
export async function start(env, { r, v }, b) {
  const D = db(env), run = await D.one(`SELECT * FROM runs WHERE rider_id=? AND status<>'Closed' ORDER BY date LIMIT 1`, r.id); if (!run) fail('no_load', 'Your vendor has not given you jars yet', 409); if (run.loaded === run.confirmed && run.c_loaded === run.c_confirmed) fail('state', 'This load is already counted', 409);
  if (int(b.n ?? 0, 'full jars', 0, 2000) !== run.loaded - run.confirmed || int(b.c_n ?? 0, 'full cold jars', 0, 2000) !== run.c_loaded - run.c_confirmed) fail('count', 'Your count and the vendor’s count are different. Count again together', 409);
  await D.batch([D.q(`UPDATE runs SET confirmed=loaded, c_confirmed=c_loaded, status='Out' WHERE id=?`, run.id), D.q(`UPDATE deliveries SET status=CASE kind WHEN 'pickup' THEN 'Out for pickup' ELSE 'Out for delivery' END WHERE rider_id=? AND date=? AND status='Scheduled'`, r.id, run.date)]);
  await tell(env, (await D.all(`SELECT DISTINCT c.user_id FROM deliveries d JOIN customers c ON c.id=d.customer_id WHERE d.rider_id=? AND d.date=? AND d.status='Out for delivery' AND c.user_id IS NOT NULL`, r.id, run.date)).map((c) => says.coming(v, c))); return {};
}
// Each entry has its own ID made on the phone, so sending it twice is safe.
export async function sync(env, { r, v }, b) {
  const D = db(env), list = Array.isArray(b.entries) ? b.entries.slice(0, 2) : fail('bad_entries', 'Nothing to send'), out = [];
  for (const e of list) {
    const id = String(e.id || ''); if (!/^[A-Za-z0-9-]{16,40}$/.test(id)) { out.push({ id, ok: false, error: 'Bad entry' }); continue; }
    try {
      if (await D.one('SELECT id FROM entries WHERE id=?', id)) { out.push({ id, ok: true, again: true }); continue; }
      const d = await D.one('SELECT * FROM deliveries WHERE id=? AND vendor_id=?', String(e.delivery), v.id); if (!d) fail('not_found', 'This stop was not found', 404);
      const run = await D.one(`SELECT * FROM runs WHERE rider_id=? AND date=?`, r.id, d.date);
      if (!run || run.status !== 'Out') fail('no_run', run?.status === 'Closed' ? 'This day is already closed. Tell your vendor' : 'Count and start the trip first', 409); if (d.rider_id !== r.id) fail('moved', 'This stop was given to another rider. Tell your vendor', 409); if (d.status === 'Cancelled' || d.status === 'Skipped') fail('stopped', 'The vendor stopped this delivery. Tell your vendor', 409);
      const x = await K.record(env, v, d, stop(e), { rider: r.id, run: run.id, entry: id }); out.push({ id, ok: true, ...x });
      const c = await D.one('SELECT name,user_id FROM customers WHERE id=?', d.customer_id), left = await D.one(`SELECT COUNT(*) n FROM deliveries WHERE rider_id=? AND date=? AND status IN ('Scheduled','Out for delivery','Out for pickup')`, r.id, d.date), paid = e.method === 'upi' ? (e.money || 0) + (e.deposit || 0) : 0;
      await tell(env, says.stop(v, c, d, x), paid > 0 && says.upi(v, c, paid), !left.n && K.OPEN.includes(d.status) && says.riderDone(v, r)).catch((y) => console.error(y.stack || y));
    } catch (x) { if (/UNIQUE/.test(x.message)) out.push({ id, ok: true, again: true }); else if (x.status && x.status < 500) out.push({ id, ok: false, code: x.code, error: x.message }); else throw x; }
  }
  return { results: out };
}
