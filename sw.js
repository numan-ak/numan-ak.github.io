/* Offline shell for numan-ak.github.io
   pages: network first, cache as fallback · same-origin files: cache, then refresh in the background */
const CACHE = 'numanak-v55';
const SHELL = ['./', './index.html', './404.html', './assets/portrait.webp', './assets/icon-192.png', './manifest.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('numanak-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const model = url.pathname === '/gozcu/model.json'; // the lab's detector: cache it, refresh in the background
  if (!model && (url.pathname.startsWith('/gozcu/') || url.pathname.startsWith('/kalkan/') || url.pathname.startsWith('/paket/') || url.pathname.startsWith('/iluh/') || url.pathname.startsWith('/nefs/') || url.pathname.startsWith('/kod-adi-marti/') || url.pathname.startsWith('/ufuk/'))) return; // other project sites (each has its own worker)

  if (/\.(mp4|webm)$/.test(url.pathname)) return; // video: let the browser stream it (range requests)

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req)
      .then(res => {
        if (res.ok && /^\/(index\.html)?$/.test(url.pathname)) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); }
        return res;
      })
      .catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
