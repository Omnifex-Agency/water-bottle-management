// Runs every minute. It sends waiting alerts, then does a small part of one vendor's morning work, so it stays inside the free limits.
import { db, now, today, addDays, dateOf } from './lib.js';
import * as K from './core.js';
import { dues } from './books.js';
import { tell, says, send } from './notify.js';

export async function tick(env) {
  await send(env);
  const D = db(env), day = today(env), hour = new Date(now(env) + 5.5 * 36e5).getUTCHours(); if (hour < 5) return null;
  const v = await D.one(`SELECT * FROM vendors WHERE status='Active' AND job_day<? ORDER BY job_day, id LIMIT 1`, day); if (!v) return null;
  let job = JSON.parse(v.job); if (job.day !== day) job = { day, step: 'start' };
  const s = K.settingsOf(v), month = day.slice(0, 7), save = (j) => D.run('UPDATE vendors SET job=? WHERE id=?', JSON.stringify(j), v.id);
  if (job.step === 'start') {
    await D.run('DELETE FROM notices WHERE at<?', now(env) - 60 * 864e5); await K.ensure(env, v.id, addDays(day, 1));
    const rep = await D.all('SELECT p.*, COALESCE(s.name, r.name) name FROM repeats p LEFT JOIN suppliers s ON s.id=p.supplier_id LEFT JOIN riders r ON r.id=p.rider_id WHERE p.vendor_id=? AND p.active=1 AND p.last<? AND p.dom<=? LIMIT 40', v.id, month, +day.slice(8));
    const bills = s.autoBill && v.auto_month && v.auto_month < month;
    // The cost and its "done for this month" mark are saved together, so a cost is never written twice.
    await D.batch([...rep.flatMap((p) => [D.q('INSERT INTO costs(vendor_id,date,type,note,amount,method,supplier_id,rider_id,repeat_id) SELECT ?,?,?,?,?,?,?,?,id FROM repeats WHERE id=? AND last<?', v.id, `${month}-${String(p.dom).padStart(2, '0')}`, p.type, p.note, p.amount, p.method, p.supplier_id, p.rider_id, p.id, month), D.q('UPDATE repeats SET last=? WHERE id=?', month, p.id)]), !bills && D.q('UPDATE vendors SET auto_month=? WHERE id=?', month, v.id)]);
    if (rep.length) await tell(env, says.costs(v, rep.map((p) => ({ note: p.note || p.name || p.type, amount: p.amount }))));
    await save({ day, step: bills ? 'bills' : 'dues', after: '', made: 0, sum: 0 }); return job.step;
  }
  if (job.step === 'bills') {
    const t = await K.termsOf(env, v.id), cs = await D.all('SELECT * FROM customers WHERE vendor_id=? AND id>? ORDER BY id LIMIT 8', v.id, job.after), news = [];
    for (const c of cs) try { const b = await K.makeBill(env, s, t, c, 'month'); if (b) { job.made++; job.sum += b.amount; if (b.amount > 0) news.push(says.bill(v, c, b)); } } catch (e) { console.error(e.stack || e); }
    if (cs.length < 8) { await D.run('UPDATE vendors SET auto_month=? WHERE id=?', month, v.id); if (job.made) news.push(says.billsMade(v, job.made, job.sum)); }
    await save(cs.length < 8 ? { day, step: 'dues' } : { ...job, after: cs[7].id }); await tell(env, news); return 'bills';
  }
  await D.run('UPDATE vendors SET job_day=? WHERE id=?', day, v.id);
  const all = await K.moneyAll(env, v.id), list = await dues(env, v, all), news = [];
  if (s.autoRemind) {
    const U = new Map((await D.all('SELECT id,user_id FROM customers WHERE vendor_id=? AND user_id IS NOT NULL', v.id)).map((c) => [c.id, c])), soon = addDays(day, 2), was = addDays(day, -1), told = [];
    for (const c of list) { const u = U.get(c.id), bs = all.get(c.id)?.bills.filter((b) => b.left > 0) ?? []; if (!u || (c.promise && c.promise >= day)) continue; if (bs.some((b) => b.due_date === was)) { news.push(says.late(v, u, all.get(c.id).overdue)); told.push(c.id); } else if (bs.some((b) => b.due_date === soon)) news.push(says.dueSoon(v, u, c.bills, soon)); }
    for (let i = 0; i < told.length; i += 90) await D.run(`UPDATE customers SET reminded_at=? WHERE id IN (${told.slice(i, i + 90).map(() => '?')})`, now(env), ...told.slice(i, i + 90));
  }
  if (s.dailyNews) { const late = list.filter((c) => c.overdue > 0), p = list.filter((c) => c.promise === day && c.due > 0).map((c) => c.name); if (late.length || p.length) news.push(says.daily(v, late.length, late.reduce((a, c) => a + c.overdue, 0), p)); }
  await tell(env, news); return 'dues';
}
