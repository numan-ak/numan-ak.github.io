/* Offline shell for numanak.com
   pages: network first, cache as fallback · same-origin files: cache, then refresh in the background */
const CACHE = 'numanak-v66';
const SHELL = ['./', './index.html', './en/', './404.html', './assets/portrait.webp', './assets/icon-192.png', './manifest.webmanifest', './assets/site.cccf3fa5.js'];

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
  const own = /^\/(index\.html|en\/.*|404\.html|assets\/.*|cv\/.*|p\/.*|game\.js|manifest\.webmanifest|favicon\.ico|og-image\.png|robots\.txt|sitemap\.xml)?$/.test(url.pathname);
  if (!model && !own) return; // project sites under /<repo>/ have their own workers

  if (/\.(mp4|webm)$/.test(url.pathname)) return; // video: let the browser stream it (range requests)

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req)
      .then(res => {
        if (res.ok && /^\/(index\.html)?$/.test(url.pathname)) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); }
        if (res.ok && /^\/en\/(index\.html)?$/.test(url.pathname)) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./en/', copy)); }
        return res;
      })
      .catch(() => caches.match(/^\/en\//.test(url.pathname) ? './en/' : './index.html').then(hit => hit || caches.match('./index.html'))));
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
