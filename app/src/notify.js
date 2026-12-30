// Notices inside the apps, and alerts on the phone (Web Push).
// The alert itself carries no text. The phone wakes up and asks our server for it, so push companies never see names or money.
import { db, fail, now, sha, dateOf, text } from './lib.js';

const MON = [['Jan', 'जन'], ['Feb', 'फ़र'], ['Mar', 'मार्च'], ['Apr', 'अप्रैल'], ['May', 'मई'], ['Jun', 'जून'], ['Jul', 'जुल'], ['Aug', 'अग'], ['Sep', 'सित'], ['Oct', 'अक्टू'], ['Nov', 'नव'], ['Dec', 'दिस']];
export const dm = (d) => MON[+d.slice(5, 7) - 1].map((m) => `${+d.slice(8)} ${m}`);
export const rs = (p) => (p < 0 ? '−' : '') + '₹' + (Math.abs(p) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const raw = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const keys = (env) => { try { const k = JSON.parse(env.VAPID); return { ...k, pub: b64(new Uint8Array([4, ...raw(k.x), ...raw(k.y)])) }; } catch { return null; } };
export const pushKey = (env) => keys(env)?.pub ?? null;
// No alerts at night. They wait for the morning.
const quiet = (env) => { const h = new Date(now(env) + 5.5 * 36e5).getUTCHours(); return h < 7 || h >= 22; };

// Each item: user, app ('vendor', 'customer' or 'rider'), page to open, and the text in English and Hindi.
export async function tell(env, ...items) {
  const D = db(env), l = items.flat().filter((x) => x && x.user); if (!l.length) return;
  for (let i = 0; i < l.length; i += 80) await D.batch(l.slice(i, i + 80).map((x) => D.q('INSERT INTO notices(user_id,app,page,en,hi,at) VALUES(?,?,?,?,?,?)', x.user, x.app, x.page, x.en, x.hi, now(env))));
  const go = send(env, [...new Set(l.map((x) => x.user))].slice(0, 20)).catch((e) => console.error(e.stack || e));
  if (env.wait) env.wait(go); else await go;
}
// Wakes up the phones that have something new. The rest is sent by the next run of the clock.
export async function send(env, users) {
  const k = keys(env); if (!k || quiet(env)) return 0;
  const D = db(env), fresh = now(env) - 864e5;
  const rows = users ? await D.all(`SELECT DISTINCT user_id FROM notices WHERE pushed=0 AND at>? AND user_id IN (${users.map(() => '?')})`, fresh, ...users) : await D.all('SELECT DISTINCT user_id FROM notices WHERE pushed=0 AND at>? LIMIT 20', fresh);
  if (!rows.length) { if (!users) await D.run('UPDATE notices SET pushed=1 WHERE pushed=0 AND at<=?', fresh); return 0; }
  const ids = rows.map((r) => r.user_id), marks = ids.map(() => '?');
  const subs = await D.all(`SELECT DISTINCT endpoint FROM push_subs WHERE user_id IN (${marks}) LIMIT 40`, ...ids);
  await D.run(`UPDATE notices SET pushed=1 WHERE pushed=0 AND user_id IN (${marks})`, ...ids);
  if (!subs.length) return 0;
  const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', d: k.d, x: k.x, y: k.y }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']), enc = new TextEncoder(), pass = new Map(), gone = [];
  for (const o of new Set(subs.map((s) => new URL(s.endpoint).origin))) {
    const body = b64(enc.encode('{"typ":"JWT","alg":"ES256"}')) + '.' + b64(enc.encode(JSON.stringify({ aud: o, exp: Math.floor(Date.now() / 1000) + 43200, sub: env.SITE })));
    pass.set(o, `vapid t=${body}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(body)))}, k=${k.pub}`);
  }
  await Promise.all(subs.map(async (s) => {
    try { const r = await (env.FETCH || fetch)(s.endpoint, { method: 'POST', headers: { authorization: pass.get(new URL(s.endpoint).origin), ttl: '86400', urgency: 'high', 'content-length': '0' } }); if (r.status === 404 || r.status === 410) gone.push(s.endpoint); else if (r.status >= 400) console.error('push', r.status); await r.body?.cancel(); } catch (e) { console.error('push', e.message); }
  }));
  if (gone.length) await D.run(`DELETE FROM push_subs WHERE endpoint IN (${gone.map(() => '?')})`, ...gone);
  return subs.length;
}
// Only the real push services of browsers. The server never calls any other address.
const HOSTS = /^(fcm\.googleapis\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*push\.services\.mozilla\.com|([\w-]+\.)*notify\.windows\.com)$/;
export const get = {
  async notices(env, me, q) { const app = String(q.get('app')), D = db(env); return { list: await D.all('SELECT id,page,en,hi,at,seen FROM notices WHERE user_id=? AND app=? ORDER BY id DESC LIMIT 40', me.id, app) }; },
  async 'push/key'(env) { return { key: pushKey(env) }; },
};
export const post = {
  async 'notices/seen'(env, me, b) { await db(env).run('UPDATE notices SET seen=1 WHERE user_id=? AND app=? AND seen=0 AND id<=?', me.id, String(b.app), Number(b.id) || 0); return {}; },
  async 'push/on'(env, me, b) {
    const e = text(b.endpoint, 'endpoint', 1000), D = db(env); let u; try { u = new URL(e); } catch { fail('bad_endpoint', 'Alerts do not work on this phone'); } if (u.protocol !== 'https:' || u.port || !HOSTS.test(u.hostname)) fail('bad_endpoint', 'Alerts do not work on this phone');
    const id = await sha(`${e}|${me.id}`), here = [me.id, ...(await env.everyone())], lang = b.lang === 'hi' ? 'hi' : 'en', last = (await D.one('SELECT COALESCE(MAX(id),0) n FROM notices WHERE user_id=?', me.id)).n;
    await D.batch([D.q('INSERT INTO push_subs(id,user_id,endpoint,lang,last_id,at) VALUES(?1,?2,?3,?4,?5,?6) ON CONFLICT(id) DO UPDATE SET lang=?4, at=?6', id, me.id, e, lang, last, now(env)), D.q('DELETE FROM push_subs WHERE user_id=?1 AND id NOT IN (SELECT id FROM push_subs WHERE user_id=?1 ORDER BY at DESC LIMIT 5)', me.id),
      D.q('DELETE FROM push_subs WHERE endpoint=? AND id<>? AND (user_id=? OR user_id NOT IN (' + here.map(() => '?') + '))', e, id, me.id, ...here)]);
    return { id };
  },
  // Signing out of one app. 'left' says how many people on this phone still want alerts.
  async 'push/off'(env, me, b) { const D = db(env), e = String(b.endpoint), us = env.app ? await env.everyone(env.app) : []; if (!us.includes(me.id)) await D.run('DELETE FROM push_subs WHERE endpoint=? AND user_id=?', e, me.id); return { left: us.length ? (await D.one(`SELECT COUNT(*) n FROM push_subs WHERE endpoint=? AND user_id IN (${us.map(() => '?')})`, e, ...us)).n : 0 }; },
};
export async function fresh(env, us, b) {
  const D = db(env), rows = await D.all(`SELECT * FROM push_subs WHERE endpoint=? AND user_id IN (${us.map(() => '?')})`, String(b.endpoint), ...us), all = [];
  for (const s of rows) {
    const l = await D.all('SELECT id,app,page,en,hi FROM notices WHERE user_id=? AND id>? AND at>? ORDER BY id DESC LIMIT 3', s.user_id, s.last_id, now(env) - 2 * 864e5);
    if (l.length) { await D.run('UPDATE push_subs SET last_id=MAX(last_id,?) WHERE id=?', l[0].id, s.id); all.push(...l.map((n) => ({ id: n.id, app: n.app, page: n.page, text: n[s.lang] }))); }
  }
  return { lang: rows[0]?.lang ?? 'en', list: all.sort((a, z) => a.id - z.id) };
}

// What each notice says.
const V = (v, page, en, hi) => ({ user: v.owner_id, app: 'vendor', page, en, hi }), C = (c, page, en, hi) => ({ user: c.user_id, app: 'customer', page, en, hi });
const n2 = (n, c) => (c ? (n ? [`${n} normal + ${c} cold jars`, `${n} सादे + ${c} ठंडे जार`] : [`${c} cold ${c === 1 ? 'jar' : 'jars'}`, `${c} ठंडे जार`]) : [`${n} ${n === 1 ? 'jar' : 'jars'}`, `${n} जार`]);
export const says = {
  open: (v) => V(v, 'board', `${v.name} is approved. Your app is open now.`, `${v.name} को मंज़ूरी मिल गई। आपका ऐप अब खुला है।`),
  stopped: (v, why) => V(v, 'board', `Your account is stopped: ${why}`, `आपका अकाउंट रोका गया है: ${why}`),
  again: (v) => V(v, 'board', `${v.name} is open again.`, `${v.name} फिर से चालू है।`),
  joined: (v, name) => V(v, 'people', `${name} joined with your code.`, `${name} आपके कोड से जुड़े।`),
  paid: (v, c, amount, kind) => V(v, kind === 'deposit' ? 'people' : 'money', `${c.name} paid ${rs(amount)}${kind === 'deposit' ? ' deposit' : ''} online (test).`, `${c.name} ने ${rs(amount)}${kind === 'deposit' ? ' जमा राशि' : ''} ऑनलाइन दिए (टेस्ट)।`),
  askDeposit: (v, c, amount) => C(c, 'home', `${v.name} asks for a deposit of ${rs(amount)}.`, `${v.name} ने ${rs(amount)} जमा राशि माँगी है।`),
  upi: (v, c, amount) => V(v, 'money', `${c.name} says they paid ${rs(amount)}. Check your bank.`, `${c.name} ने बताया: ${rs(amount)} दे दिए। बैंक में देखें।`),
  plan: (v, c, q, auto) => { const j = n2(q.qty, q.c_qty); return V(v, auto ? 'people' : 'inbox', `${c.name} ${auto ? 'started a' : 'asks for a'} plan: ${j[0]}.`, `${c.name} ${auto ? 'ने प्लान शुरू किया' : 'को प्लान चाहिए'}: ${j[1]}।`); },
  want: (v, c, q, d) => { const j = n2(q.qty, q.c_qty); return V(v, 'inbox', `${c.name} asks for ${j[0]}${d ? ` on ${dm(d)[0]}` : ' each time'}.`, `${c.name} को ${d ? dm(d)[1] + ' को ' : 'हर बार '}${j[1]} चाहिए।`); },
  wrong: (v, c, d) => V(v, 'inbox', `${c.name} says the count on ${dm(d.date)[0]} is wrong.`, `${c.name} कहते हैं ${dm(d.date)[1]} की गिनती गलत है।`),
  planGone: (v, c, act) => V(v, 'people', `${c.name} ${act === 'end' ? 'ended' : act === 'pause' ? 'paused' : 'started'} their plan${act === 'resume' ? ' again' : ''}.`, `${c.name} ने प्लान ${act === 'end' ? 'बंद किया' : act === 'pause' ? 'रोका' : 'फिर शुरू किया'}।`),
  event: (v, c, o) => { const j = n2(o.qty, o.c_qty); return V(v, 'orders', `${c.name} asks a price for ${o.event}: ${j[0]}, ${dm(o.date)[0]}.`, `${c.name} ने ${o.event} का दाम पूछा: ${j[1]}, ${dm(o.date)[1]}।`); },
  eventAct: (v, c, o, act) => V(v, 'orders', `${c.name} ${{ accept: 'accepted your quote for', decline: 'said no to your quote for', cancel: 'cancelled' }[act]} ${o.event}.`, `${c.name} ने ${o.event} ${{ accept: 'का दाम मान लिया', decline: 'का दाम मना किया', cancel: 'रद्द किया' }[act]}।`),
  riderDone: (v, r) => V(v, 'day', `${r.name} finished all stops. Close the day and count the cash.`, `${r.name} के सब स्टॉप पूरे हुए। दिन बंद करें और पैसे गिनें।`),
  billsMade: (v, n, amount) => V(v, 'money', `${n} ${n === 1 ? 'bill' : 'bills'} made, ${rs(amount)} in all.`, `${n} बिल बने, कुल ${rs(amount)}।`),
  daily: (v, n, amount, p) => V(v, 'money', `${n ? `${n} ${n === 1 ? 'customer is' : 'customers are'} late: ${rs(amount)}.` : ''}${p.length ? ` ${p.slice(0, 3).join(', ')}${p.length > 3 ? ` and ${p.length - 3} more` : ''} said they will pay today.` : ''}`.trim(), `${n ? `${n} ग्राहकों के ${rs(amount)} देर से बाकी हैं।` : ''}${p.length ? ` ${p.slice(0, 3).join(', ')}${p.length > 3 ? ` और ${p.length - 3}` : ''} ने आज पैसे देने को कहा है।` : ''}`.trim()),
  costs: (v, l) => V(v, 'costs', `Written in your costs: ${l.map((x) => `${x.note} ${rs(x.amount)}`).join(', ')}. Cancel it if this is wrong.`, `खर्च में लिखा: ${l.map((x) => `${x.note} ${rs(x.amount)}`).join(', ')}। गलत हो तो रद्द करें।`),
  planOk: (v, c, ok, why) => C(c, 'home', ok ? `${v.name} said yes to your plan.` : `${v.name} said no to your plan: ${why}`, ok ? `${v.name} ने आपका प्लान मान लिया।` : `${v.name} ने प्लान मना किया: ${why}`),
  wantOk: (v, c, ok, why) => C(c, 'home', ok ? `${v.name} said yes to the jars you asked for.` : `${v.name} said no to the jars you asked for: ${why}`, ok ? `${v.name} ने आपकी जार की माँग मान ली।` : `${v.name} ने जार की माँग मना की: ${why}`),
  wrongOk: (v, c, ok, why) => C(c, 'history', ok ? `${v.name} corrected the jar count.` : `${v.name} did not change the jar count: ${why}`, ok ? `${v.name} ने जार की गिनती ठीक की।` : `${v.name} ने गिनती नहीं बदली: ${why}`),
  payOk: (v, c, ok, amount) => C(c, 'bills', ok ? `${v.name} got your ${rs(amount)}.` : `${v.name} did not find your ${rs(amount)}. Check the number, or call them.`, ok ? `${v.name} को आपके ${rs(amount)} मिल गए।` : `${v.name} को आपके ${rs(amount)} नहीं मिले। नंबर जाँचें या फ़ोन करें।`),
  back: (v, c, amount) => C(c, 'bills', `${v.name} returned ${rs(amount)}. Tell us if you got it.`, `${v.name} ने ${rs(amount)} लौटाए। मिले या नहीं, बताएँ।`),
  coming: (v, c) => C(c, 'home', 'Your water is on the way.', 'आपका पानी रास्ते में है।'),
  stop: (v, c, d, r) => { const j = n2(r.given, r.c_given), k = n2(r.taken, r.c_taken); return C(c, 'history', d.kind === 'pickup' ? `${k[0]} collected.` : r.status === 'Failed' ? 'Your water could not be delivered today.' : `${j[0]} delivered, ${k[0]} taken back. Wrong? Tell us in the app.`, d.kind === 'pickup' ? `${k[1]} खाली वापस लिए।` : r.status === 'Failed' ? 'आज आपका पानी नहीं पहुँच सका।' : `${j[1]} पहुँचे, ${k[1]} खाली वापस लिए। गलत है? ऐप में बताएँ।`); },
  bill: (v, c, b) => C(c, 'bills', `Your water bill is ready: ${rs(b.amount)}. Pay by ${dm(b.due)[0]}.`, `पानी का बिल बन गया: ${rs(b.amount)}। आखिरी तारीख ${dm(b.due)[1]}।`),
  dueSoon: (v, c, amount, d) => C(c, 'bills', `${rs(amount)} to pay to ${v.name} by ${dm(d)[0]}.`, `${v.name} को ${dm(d)[1]} तक ${rs(amount)} देने हैं।`),
  late: (v, c, amount) => C(c, 'bills', `${rs(amount)} is still to pay to ${v.name}.`, `${v.name} के ${rs(amount)} अभी बाकी हैं।`),
  quote: (v, c, o) => C(c, 'events', `${v.name} sent the price for ${o.event}.`, `${v.name} ने ${o.event} का दाम भेजा।`),
  eventNo: (v, c, o, why) => C(c, 'events', `${v.name} cannot do ${o.event}: ${why}`, `${v.name} ${o.event} नहीं कर पाएँगे: ${why}`),
  load: (r, n, k) => { const j = n2(n, k); return { user: r.user_id, app: 'rider', page: 'home', en: `Count your load: ${j[0]}.`, hi: `अपने जार गिनें: ${j[1]}।` }; },
  price: (c, v, amount, d, cold) => C(c, 'home', `${v.name}: new price${cold ? ' for a cold jar' : ' per jar'} ${rs(amount)} from ${dm(d)[0]}.`, `${v.name}: ${dm(d)[1]} से एक ${cold ? 'ठंडे ' : ''}जार का दाम ${rs(amount)}।`),
};
