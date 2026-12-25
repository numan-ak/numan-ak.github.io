// Önce ağ, olmazsa önbellek: güncel sürüm hemen gelir, bağlantı kopunca oyun sürer.
const C = 'nefs-18';
const FILES = ['./', 'style.css', 'manifest.webmanifest', 'icons/192.png', 'snd/foley.mp3', 'snd/ney.mp3', 'snd/gecmis.mp3', 'snd/soz.mp3', 'snd/ek.mp3', 'snd/ms.mp3', 'snd/son.mp3', 'fonts/amiri-quran-arabic-400-normal.woff2', ...[0, 1, 2, 3].map((k) => `snd/m${k}.mp3`), ...[...Array(10).keys()].flatMap((k) => [`snd/b${k}.mp3`, `snd/g${k}.mp3`, `snd/a${k}.mp3`]), ...['main', 'foley', 'soz', 'ekran', 'level', 'sim', 'render', 'post', 'art', 'girl', 'audio', 'input', 'net', 'epilogue', 'menu', 'dil', 'hayvan', 'ev', 'welcome'].map((f) => `js/${f}.js`), ...['alumni-sans-latin-400', 'alumni-sans-latin-ext-400', 'alumni-sans-latin-600', 'alumni-sans-latin-ext-600', 'alumni-sans-pinstripe-latin-400', 'alumni-sans-pinstripe-latin-ext-400'].map((f) => `fonts/${f}-normal.woff2`)];
self.addEventListener('install', (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('nefs-') && n !== C).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return;
  if (/\/(snd|fonts|icons)\//.test(u.pathname)) { e.respondWith(caches.open(C).then(async (c) => (await c.match(e.request)) || fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }))); return; } // ses ve yazı değişmez: önce önbellek
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); caches.open(C).then((c) => c.put(e.request, k)); } return r; }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});
