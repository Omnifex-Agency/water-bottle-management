// Keeps the app files on the phone, so the rider app opens without network. Never keeps /api answers.
const NAME = 'water-v2';
const FILES = ['/lib/ui.js', '/lib/preact.js', '/lib/qr.js', '/lib/qrcode.js', '/lib/style.css', '/lib/anek-devanagari-latin-wght-normal.woff2', '/lib/anek-devanagari-devanagari-wght-normal.woff2', '/lib/anek-devanagari-latin-ext-wght-normal.woff2', '/rider/', '/rider/app.js', '/customer/', '/customer/app.js', '/vendor/', '/vendor/app.js'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('water-') && k !== NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !FILES.includes(u.pathname)) return;
  const net = fetch(e.request).then((r) => { if (r.ok && !r.redirected) { const c = r.clone(); e.waitUntil(caches.open(NAME).then((k) => k.put(u.pathname, c))); } return r; });
  const slow = new Promise((ok) => setTimeout(ok, 3000)).then(() => caches.match(u.pathname));
  e.respondWith(Promise.race([net, slow.then((r) => r || net)]).catch(() => caches.match(u.pathname).then((r) => r || Response.error())));
});
