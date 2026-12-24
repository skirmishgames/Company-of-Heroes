// Network first, cache as fallback, so updates show up and saved pages work offline.
const CACHE = 'coh-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const image = /\.(webp|woff2|pdf)$/.test(new URL(req.url).pathname);
  const fromNet = () => fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  });
  e.respondWith(image
    ? caches.match(req).then(hit => hit || fromNet())
    : fromNet().catch(() => caches.match(req, { ignoreSearch: true })));
});
