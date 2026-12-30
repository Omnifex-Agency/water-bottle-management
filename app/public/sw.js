// Keeps the app files on the phone, so the rider app opens without network. Never keeps /api answers.
const NAME = 'water-v5';
const FILES = ['/lib/ui.js', '/lib/preact.js', '/lib/qr.js', '/lib/qrcode.js', '/lib/style.css', '/lib/anek-devanagari-latin-wght-normal.woff2', '/lib/anek-devanagari-devanagari-wght-normal.woff2', '/lib/anek-devanagari-latin-ext-wght-normal.woff2', '/rider/', '/rider/app.js', '/customer/', '/customer/app.js', '/vendor/', '/vendor/app.js', '/vendor/money.js', '/vendor/papers.js'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('water-') && k !== NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !FILES.includes(u.pathname)) return;
  const net = fetch(e.request).then((r) => { if (r.ok && !r.redirected) { const c = r.clone(); e.waitUntil(caches.open(NAME).then((k) => k.put(u.pathname, c))); } return r; });
  const slow = new Promise((ok) => setTimeout(ok, 3000)).then(() => caches.match(u.pathname));
  e.respondWith(Promise.race([net, slow.then((r) => r || net)]).catch(() => caches.match(u.pathname).then((r) => r || Response.error())));
});
// An alert carries no text. The phone asks our own server what is new, then shows it.
self.addEventListener('push', (e) => e.waitUntil((async () => {
  const sub = await self.registration.pushManager.getSubscription(); let list = [], lang = 'en';
  try { const r = await fetch('/api/push/new', { method: 'POST', headers: { 'content-type': 'application/json', 'x-app': '1' }, body: JSON.stringify({ endpoint: sub.endpoint }) }), j = await r.json(); list = j.list || []; lang = j.lang || 'en'; } catch { /* no network: a short line below */ }
  for (const c of await self.clients.matchAll({ type: 'window' })) c.postMessage('news');
  const names = { vendor: ['Water vendor', 'पानी वेंडर'], customer: ['Water', 'पानी'], rider: ['Water rider', 'पानी राइडर'] };
  if (!list.length) { if ((await self.registration.getNotifications()).length) return; return self.registration.showNotification('Water', { body: 'Open the app to see what is new.', tag: 'news', icon: '/icons/customer-192.png', data: '/customer/' }); }
  await Promise.all(list.map((n) => self.registration.showNotification(names[n.app][lang === 'hi' ? 1 : 0], { body: n.text, lang, tag: 'n' + n.id, icon: `/icons/${n.app}-192.png`, data: `/${n.app}/?open=${n.page}` })));
})()));
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil((async () => {
  const to = e.notification.data, app = '/' + to.split('/')[1] + '/', c = (await self.clients.matchAll({ type: 'window' })).find((x) => new URL(x.url).pathname === app);
  if (c) { await c.focus(); return c.navigate(to); } return self.clients.openWindow(to);
})()); });
