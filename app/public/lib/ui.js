import { html, render, useState, useEffect, useRef, useCallback } from './preact.js';
export { html, render, useState, useEffect, useRef, useCallback };
const saved = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
export const store = { get: (k, d = null) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }, del: (k) => localStorage.removeItem(k) };
let hi = (saved('lang') || (navigator.language?.startsWith('hi') ? 'hi' : 'en')) === 'hi', redraw = () => {};
document.documentElement.lang = hi ? 'hi' : 'en';
export const T = (en, h) => (hi ? h : en);
export const isHindi = () => hi;
export const setLang = (x) => { hi = x; localStorage.setItem('lang', x ? 'hi' : 'en'); document.documentElement.lang = x ? 'hi' : 'en'; redraw(); refreshAlerts(); };
export const LangButton = () => html`<button onClick=${() => setLang(!hi)} lang=${T('hi', 'en')}>${T('हिंदी', 'English')}</button>`;

const ERR = {
  login: 'कृपया लॉगिन करें', wrong_login: 'मोबाइल नंबर या PIN गलत है', locked: 'कई बार गलत PIN डाला। 15 मिनट रुकें', slow: 'एक मिनट रुककर फिर कोशिश करें', has_login: 'इस नंबर का PIN पहले से है। वही PIN डालें', bad_phone: '10 अंकों का मोबाइल नंबर डालें', bad_pin: 'PIN में 6 अंक होने चाहिए', weak_pin: 'यह PIN बहुत आसान है', bad_invite: 'नंबर और कोड मेल नहीं खाते। वेंडर से नया कोड लें', no_vendor: 'कोड नहीं मिला। वेंडर से पूछें', use_invite: 'वेंडर ने आपका नंबर जोड़ा है। उनसे 6 अंकों का कोड लें', bad_reset: 'नंबर और कोड मेल नहीं खाते',
  exists: 'यह पहले से है', state: 'यह पहले ही बदल चुका है', late: 'समय निकल गया। वेंडर को फ़ोन करें', early: 'ग्राहक अभी बदल सकते हैं। समय खत्म होने के बाद जार दें', no_jars: 'गोदाम में इतने जार नहीं हैं', too_heavy: 'इस गाड़ी में इतने जार नहीं आते', count: 'आपकी और वेंडर की गिनती अलग है। साथ में फिर गिनें', no_load: 'वेंडर ने अभी जार नहीं दिए', open_stops: 'कुछ स्टॉप बाकी हैं', loading: 'राइडर ने अभी जार की गिनती नहीं की', need_note: 'जार या पैसे मेल नहीं खाते। कारण लिखें', closed: 'यह दिन बंद हो चुका है', bad_code: '4 अंकों का कोड गलत है', need_reason: 'कारण चुनें', no_price: 'पहले एक जार का दाम डालें', too_much: 'रकम ज़्यादा है', ref_used: 'यह नंबर पहले इस्तेमाल हो चुका है', bad_ref: 'पेमेंट ऐप का रेफरेंस नंबर डालें', short: 'जार कम हैं। कैसे लाएँगे, लिखें', need_hours: 'इवेंट बहुत पास है। घंटे चुनें', jars_out: 'कुछ जार वापस नहीं आए', money: 'पैसे का हिसाब बाकी है', open: 'कुछ जार अभी पहुँचे नहीं', small: 'इवेंट ऑर्डर के लिए जार कम हैं', big: 'इतने जार के लिए इवेंट ऑर्डर भेजें', past: 'आज या आगे की तारीख चुनें', need_address: 'पहले अपना पता डालें', plan: 'पहले अपना प्लान बंद करें', offline: 'नेटवर्क नहीं है', server: 'कुछ गड़बड़ हुई। फिर कोशिश करें', billed: 'यह बिल में आ चुका है', no_qty: 'कम से कम एक जार चुनें', no_cold: 'यह वेंडर ठंडे जार नहीं देता', future: 'यह दिन अभी नहीं आया', far: 'यह तारीख बहुत दूर है', who: 'बाद में किसे देंगे, चुनें', cold_used: 'कुछ ग्राहकों के प्लान में ठंडे जार हैं। पहले उनका प्लान बदलें',
};
export class ApiError extends Error { constructor(code, msg, status) { super((hi && ERR[code]) || (hi && code?.startsWith('bad_') ? 'यह जाँचें: ' + msg.replace('Check: ', '') : msg)); this.code = code; this.status = status; } }
export async function api(path, body) {
  let r;
  const mine = { 'x-for': location.pathname.split('/')[1] };
  try { r = await fetch('/api/' + path, body ? { method: 'POST', headers: { 'content-type': 'application/json', 'x-app': '1', ...mine }, body: JSON.stringify(body) } : { headers: mine }); } catch { throw new ApiError('offline', 'No network. Try again', 0); }
  const j = await r.json().catch(() => ({ error: 'Something went wrong. Please try again', code: 'server' }));
  if (!r.ok) throw new ApiError(j.code, j.error, r.status); return j;
}
let say = () => {}; export const toast = (m) => say(m);
export const rs = (p) => (p < 0 ? '−' : '') + '₹' + (Math.abs(p) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const MON = [['Jan', 'जन'], ['Feb', 'फ़र'], ['Mar', 'मार्च'], ['Apr', 'अप्रैल'], ['May', 'मई'], ['Jun', 'जून'], ['Jul', 'जुल'], ['Aug', 'अग'], ['Sep', 'सित'], ['Oct', 'अक्टू'], ['Nov', 'नव'], ['Dec', 'दिस']], DAY = [['Sun', 'रवि'], ['Mon', 'सोम'], ['Tue', 'मंगल'], ['Wed', 'बुध'], ['Thu', 'गुरु'], ['Fri', 'शुक्र'], ['Sat', 'शनि']];
export const dayName = (i) => DAY[i][+hi], monName = (d) => MON[+d.slice(5, 7) - 1][+hi] + ' ' + d.slice(0, 4), wd = (d) => new Date(d + 'T00:00:00Z').getUTCDay();
export const dt = (d, full = true) => (d ? `${full ? dayName(wd(d)) + ' ' : ''}${+d.slice(8)} ${MON[+d.slice(5, 7) - 1][+hi]}` : '');
export const plus = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const hour = (h) => (hi ? (h < 12 ? 'सुबह' : h < 17 ? 'दोपहर' : h < 20 ? 'शाम' : 'रात') + ' ' + (h % 12 || 12) + ' बजे' : (h % 12 || 12) + (h < 12 ? ' am' : ' pm'));
// Text for a pair of counts: normal jars and cold jars.
export const jars2 = (n, c) => (!c ? jars(n) : n ? T(`${n} normal + ${c} cold`, `${n} ${n === 1 ? 'सादा' : 'सादे'} + ${c} ${c === 1 ? 'ठंडा' : 'ठंडे'}`) : T(`${c} cold ${c === 1 ? 'jar' : 'jars'}`, `${c} ${c === 1 ? 'ठंडा' : 'ठंडे'} जार`));
export const moves = (d) => { const n = T(`${d.given} full given, ${d.taken} empty taken`, `${d.given} भरे दिए, ${d.taken} खाली लिए`), c = T(`Cold: ${d.c_given} full given, ${d.c_taken} empty taken`, `ठंडे: ${d.c_given} भरे दिए, ${d.c_taken} खाली लिए`), has = d.c_qty || d.c_given || d.c_taken; return !has ? n : d.qty || d.given || d.taken ? `${n}. ${c}` : c; };
export const jars = (n) => `${n} ${T(n === 1 ? 'jar' : 'jars', 'जार')}`;
export const daysText = (m) => (m === 127 ? T('every day', 'रोज़') : [1, 2, 3, 4, 5, 6, 0].filter((i) => (m >> i) & 1).map(dayName).join(' '));
const ST = { Scheduled: 'तय', Skipped: 'छोड़ा', Cancelled: 'रद्द', 'Out for delivery': 'रास्ते में', 'Out for pickup': 'रास्ते में', Delivered: 'पहुँचा', 'Partly delivered': 'कम पहुँचा', Failed: 'नहीं हुआ', Collected: 'जार लिए', 'Partly collected': 'कुछ जार लिए', Unpaid: 'बाकी', 'Part paid': 'कुछ दिया', Paid: 'चुकाया', Overdue: 'देर हो गई', 'Being checked': 'जाँच हो रही है', Confirmed: 'पक्का', 'Not found': 'नहीं मिला', Replaced: 'बदला गया', Requested: 'माँगा', Quoted: 'दाम भेजा', Completed: 'पूरा', Declined: 'मना', Expired: 'समय खत्म', Waiting: 'इंतज़ार', Accepted: 'मान लिया', Refused: 'मना', Active: 'चालू', 'Pending approval': 'हाँ का इंतज़ार', Ended: 'बंद', None: 'प्लान नहीं', Paused: 'रुका' };
export const st = (s) => (hi ? ST[s] || s : s === 'None' ? 'No plan' : s);
export const Tag = ({ s }) => html`<span class="tag ${/Overdue|Failed|Not found|Refused|Declined/.test(s) ? 'r' : /Waiting|checked|Pending|Skipped|Part|Requested|Paused|Unpaid/.test(s) ? 'y' : /Delivered|Paid|Confirmed|Active|Completed|Collected|Accepted/.test(s) ? 'g' : ''}">${st(s)}</span>`;
let demo = false; export const isDemo = () => demo;
const P = 'M8 1h6v4l3.6 2.8A3.6 3.6 0 0 1 19 10.6V24a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V10.6a3.6 3.6 0 0 1 1.4-2.8L8 5z';
const CP = 'M6 2h10v4h2a2 2 0 0 1 2 2v17a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2z';
export const Jar = ({ full, cold, h = 36 }) => cold ? html`<svg width=${(h * 22) / 28} height=${h} viewBox="0 0 22 28" aria-hidden="true" style="flex:none"><path d=${CP} fill=${full ? '#0B6675' : 'none'} stroke=${full ? '#0B6675' : '#0E2233'} stroke-width="1.6"/><path d="M11 11.5v10M6.7 14l8.6 5M15.3 14l-8.6 5" stroke=${full ? '#fff' : '#0E2233'} stroke-width="1.5" stroke-linecap="round"/></svg>` : html`<svg width=${(h * 22) / 28} height=${h} viewBox="0 0 22 28" aria-hidden="true" style="flex:none"><path d=${P} fill=${full ? '#0A5AA8' : 'none'} stroke=${full ? '#0A5AA8' : '#0E2233'} stroke-width="1.6"/><path d="M3 14.5h16M3 19.5h16" stroke=${full ? '#fff' : '#0E2233'} stroke-width="1.3"/></svg>`;
// Other people change things while this screen is open. So it looks again by itself.
const fresh = new Set(), LIVE = /^(vendor\/(home|day|inbox|orders|riders|jars)|customer\/board)\b/;
export function useFresh(f, always) { const r = useRef(); r.current = f; useEffect(() => { const x = { go: () => r.current(), always }; fresh.add(x); return () => fresh.delete(x); }, [always]); }
const lookAgain = (all) => fresh.forEach((x) => (all || x.always) && x.go());
export function useLoad(path) {
  const [s, set] = useState({}), n = useRef(0);
  const reload = useCallback(async () => { const k = ++n.current; if (!path) return; try { const data = await api(path); if (k === n.current) set({ data }); } catch (err) { if (k === n.current) set((o) => ({ ...o, err })); } }, [path]);
  useEffect(() => { set({}); reload(); }, [reload]); useFresh(reload, LIVE.test(path || '')); return { ...s, reload };
}
export const Wait = ({ x, children }) => (x.data ? children(x.data) : x.err ? html`<div class="card warn"><p>${x.err.message}</p><button class="btn" onClick=${x.reload}>${T('Try again', 'फिर कोशिश करें')}</button></div>` : html`<p class="mut" role="status">${T('Loading', 'खुल रहा है')}</p>`);
// A button that waits for its job, and shows the error if it fails.
export function Btn({ go, kind = '', children, disabled, ...p }) { const [busy, set] = useState(false); return html`<button type="button" class="btn ${kind}" disabled=${disabled || busy} onClick=${async () => { set(true); try { await go(); } catch (e) { toast(e.message); } set(false); }} ...${p}>${children}</button>`; }
export function Step({ v, set, min = 0, max = 999, name }) { const c = (n) => set(Math.max(min, Math.min(max, n || 0))); return html`<div class="step"><button type="button" aria-label=${T('Less: ', 'कम: ') + name} onClick=${() => c(v - 1)}>−</button><input inputmode="numeric" aria-label=${name} value=${v} onFocus=${(e) => e.target.select()} onInput=${(e) => c(parseInt(e.target.value.replace(/\D/g, ''), 10))}/><button type="button" aria-label=${T('More: ', 'ज़्यादा: ') + name} onClick=${() => c(v + 1)}>+</button></div>`; }
export const Field = ({ label, hint, v, set, area, ...p }) => html`<label class="f">${label}${area ? html`<textarea rows="2" value=${v} onInput=${(e) => set(e.target.value)} ...${p}></textarea>` : html`<input value=${v} onInput=${(e) => set(e.target.value)} ...${p}/>`}${hint && html`<small>${hint}</small>`}</label>`;
// Rupees on screen, paise inside.
export const Money = ({ label, hint, v, set }) => { const [t, setT] = useState(v == null ? '' : String(v / 100)); return html`<${Field} label=${label} hint=${hint} inputmode="decimal" placeholder="₹" v=${t} set=${(x) => { const y = x.replace(/[^\d.]/g, ''); setT(y); set(y === '' ? null : Math.round(parseFloat(y) * 100) || 0); }}/>`; };
export const Tick = ({ label, v, set }) => html`<label class="tick"><input type="checkbox" checked=${v} onChange=${(e) => set(e.target.checked)}/>${label}</label>`;
export const Pick = ({ v, set, list, label }) => html`<div class="pick" role="group" aria-label=${label}>${list.map(([k, t]) => html`<button type="button" class=${k === v ? 'on' : ''} aria-pressed=${k === v} onClick=${() => set(k)}>${t}</button>`)}</div>`;
export const Days = ({ v, set }) => html`<div class="days" role="group" aria-label=${T('Days', 'दिन')}>${[1, 2, 3, 4, 5, 6, 0].map((i) => html`<button type="button" class=${(v >> i) & 1 ? 'on' : ''} aria-pressed=${!!((v >> i) & 1)} onClick=${() => set(v ^ (1 << i))}>${dayName(i)}</button>`)}</div>`;
export function Sheet({ title, close, children }) {
  const r = useRef(); useEffect(() => { const old = document.activeElement; r.current.focus(); const k = (e) => { if (e.key === 'Escape') close(); }; addEventListener('keydown', k); return () => { removeEventListener('keydown', k); old?.focus?.(); }; }, []);
  return html`<div class="over" onClick=${(e) => e.target === e.currentTarget && close()}><div class="sheet" role="dialog" aria-modal="true" aria-label=${title} tabindex="-1" ref=${r}><div class="row mid"><h1>${title}</h1><button class="link" onClick=${close}>${T('Close', 'बंद करें')}</button></div>${children}</div></div>`;
}
export const wa = (phone, text) => `https://wa.me/91${phone}?text=${encodeURIComponent(text)}`;
export const Bar = ({ title, sub, back, children }) => html`<header class="bar">${back && html`<button class="back" aria-label=${T('Back', 'पीछे')} onClick=${back}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>`}<div><h1>${title}</h1>${sub && html`<small>${sub}</small>`}</div>${children}</header>`;

let prompt = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; redraw(); });
export function Install() {
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) return null; const ios = /iPhone|iPad/.test(navigator.userAgent);
  const android = /Android/.test(navigator.userAgent); if (!prompt && !ios && !android) return null;
  return html`<div class="card warn"><h2>${T('Put this app on your phone', 'यह ऐप फ़ोन में लगाएँ')}</h2>${prompt ? html`<${Btn} kind="pri" go=${async () => { prompt.prompt(); await prompt.userChoice; prompt = null; redraw(); }}>${T('Install', 'इंस्टॉल करें')}<//>` : html`<p>${android ? T('Open the browser menu (three dots), then tap “Install app” or “Add to Home screen”.', 'ब्राउज़र मेन्यू (तीन बिंदु) खोलें, फिर “Install app” या “Add to Home screen” दबाएँ।') : T('Tap the Share button, then “Add to Home Screen”.', 'Share बटन दबाएँ, फिर “Add to Home Screen” चुनें।')}</p>`}</div>`;
}
export function Login({ role, done }) {
  const q = new URLSearchParams(location.search), [mode, setMode] = useState(q.get('invite') ? 'invite' : q.get('code') && role === 'customer' ? 'join' : 'login'), [f, setF] = useState({ phone: q.get('phone') || '', pin: '', code: q.get('invite') || '', vendor: q.get('code') || '', name: '' });
  const up = (k) => (v) => setF((o) => ({ ...o, [k]: v })), title = { customer: T('Water customer', 'पानी ग्राहक'), vendor: T('Water vendor', 'पानी वेंडर'), rider: T('Water rider', 'पानी राइडर') }[role], newPin = mode !== 'login';
  const go = async () => { await api('auth/' + mode, { ...f, role }); history.replaceState(null, '', location.pathname); await done(); };
  return html`<div class="app ${role === 'rider' ? 'rider' : ''}"><${Bar} title=${title}><${LangButton}/><//><main class="main"><${Install}/><form class="card" onSubmit=${(e) => { e.preventDefault(); go().catch((x) => toast(x.message)); }}>
  <h2>${{ login: T('Sign in', 'लॉगिन'), invite: T('Join with your 6-digit code', '6 अंकों के कोड से जुड़ें'), join: T('Join your vendor', 'अपने वेंडर से जुड़ें'), reset: T('Set a new PIN', 'नया PIN बनाएँ') }[mode]}</h2>
  ${mode === 'join' && html`<${Field} label=${T('Vendor code', 'वेंडर कोड')} v=${f.vendor} set=${up('vendor')} autocapitalize="characters" required/><${Field} label=${T('Your name', 'आपका नाम')} v=${f.name} set=${up('name')} autocomplete="name" required/>`}
  <${Field} label=${T('Mobile number', 'मोबाइल नंबर')} v=${f.phone} set=${up('phone')} type="tel" autocomplete="tel-national" required/>
  ${(mode === 'invite' || mode === 'reset') && html`<${Field} label=${mode === 'reset' ? T('Reset code', 'रीसेट कोड') : T('Code from your vendor', 'वेंडर से मिला कोड')} v=${f.code} set=${up('code')} inputmode="numeric" autocomplete="one-time-code" required/>`}
  <${Field} label=${newPin ? T('Choose a 6-number PIN', '6 अंकों का PIN चुनें') : 'PIN'} hint=${newPin && T('Do not use your bank or UPI PIN. If you already have a PIN here, enter that one.', 'बैंक या UPI का PIN न डालें। यहाँ पहले से PIN है तो वही डालें।')} v=${f.pin} set=${up('pin')} type="password" inputmode="numeric" maxlength="6" autocomplete=${newPin ? 'new-password' : 'current-password'} required/>
  <button class="btn pri">${T('Continue', 'आगे बढ़ें')}</button></form>
  <div class="card">${mode !== 'login' && html`<button class="link" onClick=${() => setMode('login')}>${T('I already have a PIN', 'मेरा PIN पहले से है')}</button>`}${role === 'vendor' ? html`<a class="btn" href="/#join">${T('New vendor? Ask to join', 'नए वेंडर? जुड़ने के लिए भेजें')}</a>` : mode !== 'invite' && html`<button class="btn" onClick=${() => setMode('invite')}>${T('I have a 6-digit code', 'मेरे पास 6 अंकों का कोड है')}</button>`}${role === 'customer' && mode !== 'join' && html`<button class="btn" onClick=${() => setMode('join')}>${T('I have a vendor code', 'मेरे पास वेंडर कोड है')}</button>`}${role === 'rider' && html`<p class="mut">${T('No code? Ask your vendor to add your number.', 'कोड नहीं है? वेंडर से अपना नंबर जुड़वाएँ।')}</p>`}${mode !== 'reset' && html`<button class="link" onClick=${() => setMode('reset')}>${T('Forgot PIN? I have a reset code', 'PIN भूल गए? मेरे पास रीसेट कोड है')}</button>`}</div></main></div>`;
}
// For a person who is signed in already and joins one more vendor.
export function JoinMore({ role, me, done }) {
  const q = new URLSearchParams(location.search), [six, setSix] = useState(role === 'rider' || !!q.get('invite')), [code, setCode] = useState(q.get('invite') || q.get('code') || '');
  return html`<section class="card"><h2>${six ? T('Join with your 6-digit code', '6 अंकों के कोड से जुड़ें') : T('Join a vendor', 'वेंडर से जुड़ें')}</h2><${Field} label=${six ? T('Code from your vendor', 'वेंडर से मिला कोड') : T('Vendor code', 'वेंडर कोड')} v=${code} set=${setCode}/><${Btn} kind="pri" disabled=${!code.trim()} go=${async () => { const b = { phone: me.user.phone, name: me.user.name }; const r = await api(six ? 'auth/invite' : 'auth/join', six ? { ...b, role, code } : { ...b, vendor: code }); history.replaceState(null, '', location.pathname); await done(r.id); }}>${T('Join', 'जुड़ें')}<//>${role === 'customer' && html`<button class="link" onClick=${() => { setSix(!six); setCode(''); }}>${six ? T('I have a vendor code', 'मेरे पास वेंडर कोड है') : T('I have a 6-digit code', 'मेरे पास 6 अंकों का कोड है')}</button>`}</section>`;
}
export const signOut = async () => { await alertsOff(); await api('auth/logout', {}); location.reload(); };
// Alerts on the phone, and the list of news inside the app.
let news = [], opener = () => {}, showNews = () => {};
export const onOpen = (go) => { opener = go; };
const canAlert = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function alertsOn(ask) {
  const p = ask ? await Notification.requestPermission() : Notification.permission; if (p !== 'granted') return p;
  const { key } = await api('push/key'); if (!key) throw new ApiError('server', 'Something went wrong. Please try again', 0);
  const reg = await navigator.serviceWorker.ready; let sub = await reg.pushManager.getSubscription();
  if (sub && sub.options.applicationServerKey && String(new Uint8Array(sub.options.applicationServerKey)) !== String(bytes(key))) { await sub.unsubscribe(); sub = null; }
  sub ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
  await api('push/on', { endpoint: sub.endpoint, lang: hi ? 'hi' : 'en' }); return p;
}
const refreshAlerts = () => { if (canAlert() && Notification.permission === 'granted') alertsOn(false).catch(() => {}); };
async function alertsOff() { if (!canAlert()) return; const reg = await navigator.serviceWorker.getRegistration(), sub = await reg?.pushManager.getSubscription(); if (sub) { const r = await api('push/off', { endpoint: sub.endpoint }).catch(() => null); if (r && !r.left) await sub.unsubscribe().catch(() => {}); } }
const askAlerts = async () => { let p; try { p = await alertsOn(true); } catch (e) { throw e instanceof ApiError ? e : new Error(T('This browser did not allow alerts. Try in Chrome.', 'इस ब्राउज़र ने सूचना की इजाज़त नहीं दी। Chrome में खोलें।')); } toast(p === 'granted' ? T('Alerts are on', 'सूचना चालू है') : T('Alerts are blocked. Allow notifications for this app in your phone settings.', 'सूचना बंद है। फ़ोन की सेटिंग में इस ऐप को इजाज़त दें।')); redraw(); };
export function Alerts() {
  const [no, setNo] = useState(store.get('noalerts', false)); if (no || !canAlert() || Notification.permission !== 'default') return null;
  return html`<section class="card warn"><h2>${T('Get alerts on this phone', 'फ़ोन पर सूचना पाएँ')}</h2><p>${T('We tell you about money and deliveries, even when the app is closed.', 'ऐप बंद हो तब भी पैसे और डिलीवरी की खबर मिलेगी।')}</p><div class="two"><button class="btn" onClick=${() => { store.set('noalerts', true); setNo(true); }}>${T('Not now', 'अभी नहीं')}</button><${Btn} kind="pri" go=${askAlerts}>${T('Turn on', 'चालू करें')}<//></div></section>`;
}
export const Bell = () => { const n = news.filter((x) => !x.seen).length; return html`<button class="bell" aria-label=${n ? T(`News, ${n} new`, `खबरें, ${n} नई`) : T('News', 'खबरें')} onClick=${() => showNews()}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.6 2H4.4zM10 21h4"/></svg>${n > 0 && html`<i>${n > 9 ? '9+' : n}</i>`}</button>`; };
function News({ list, close }) {
  const when = (ms) => new Date(ms).toLocaleString(T('en-IN', 'hi-IN'), { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }), ios = /iPhone|iPad/.test(navigator.userAgent);
  return html`<${Sheet} title=${T('News', 'खबरें')} close=${close}>${!canAlert() ? ios && html`<p class="card warn">${T('For alerts on iPhone, first put this app on your Home Screen. Then open it from there.', 'iPhone पर सूचना के लिए पहले यह ऐप Home Screen पर लगाएँ, फिर वहीं से खोलें।')}</p>` : Notification.permission !== 'granted' && html`<${Btn} kind="pri" go=${askAlerts}>${T('Turn on phone alerts', 'फ़ोन पर सूचना चालू करें')}<//>`}<section class="card"><div class="list">${list.map((n) => html`<button class="item" onClick=${() => { close(); opener(n.page); }}><span class="wrap ${n.seen ? '' : 'b'}">${hi ? n.hi : n.en}<div class="mut">${when(n.at)}</div></span></button>`)}${!list.length && html`<p>${T('No news yet.', 'अभी कोई खबर नहीं।')}</p>`}</div></section><//>`;
}
export function mount(role, App) {
  function Root() {
    const [, tick] = useState(0), [me, setMe] = useState(role === 'rider' ? store.get('me:rider') : null), [err, setErr] = useState(null), [msg, setMsg] = useState(null), [list, setList] = useState(null), timer = useRef(), signedIn = useRef(false), waiting = useRef(false);
    redraw = () => tick((n) => n + 1); say = (m) => { setMsg(m); clearTimeout(timer.current); timer.current = setTimeout(() => setMsg(null), 4500); };
    const getNews = async () => { try { news = (await api('notices?app=' + role)).list; redraw(); } catch { /* the next look gets it */ } };
    showNews = async () => { await getNews(); setList(news); if (news.some((n) => !n.seen)) api('notices/seen', { app: role, id: news[0].id }).then(() => { news = news.map((n) => ({ ...n, seen: 1 })); redraw(); }).catch(() => {}); };
    const load = async (again) => { try { const m = await api('me'); setErr(null); demo = !!m.demo; setMe(m); getNews(); if (!again) refreshAlerts(); if (role === 'rider') store.set('me:rider', m); } catch (e) { if (e.status === 401) { store.del('me:rider'); setMe(false); } else setErr(e); } };
    useEffect(() => {
      if (role === 'rider' && me) demo = !!me.demo;
      load().then(() => { const p = new URLSearchParams(location.search).get('open'); if (p) { history.replaceState(null, '', location.pathname); setTimeout(() => opener(p), 0); } });
      const now = () => { load(true); lookAgain(true); }, see = () => document.visibilityState === 'visible' && now(), hear = (e) => e.data === 'news' && now();
      setInterval(async () => { if (document.visibilityState !== 'visible' || !signedIn.current) return; const top = news[0]?.id; await getNews(); if (news[0]?.id !== top || waiting.current) now(); else lookAgain(false); }, 30000); document.addEventListener('visibilitychange', see); navigator.serviceWorker?.addEventListener('message', hear);
    }, []);
    signedIn.current = !!me; waiting.current = role === 'vendor' && me?.vendor?.status === 'Applied';
    return html`${me?.demo && html`<p class="demo">${T('Demo. No real money.', 'यह डेमो है। असली पैसे नहीं।')}</p>`}${me ? html`<${App} me=${me} refresh=${() => load()}/>` : me === false ? html`<${Login} role=${role} done=${() => load()}/>` : err ? html`<div class="app"><main class="main"><${Wait} x=${{ err, reload: () => load() }}/></main></div>` : html`<div class="app"></div>`}${list && html`<${News} list=${list} close=${() => setList(null)}/>`}${msg && html`<div class="toast" role="alert">${msg}</div>`}`;
  }
  render(html`<${Root}/>`, document.getElementById('root'));
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
}
