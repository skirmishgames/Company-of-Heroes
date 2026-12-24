// Network first, cache as fallback, so updates show up and saved pages work offline.
const CACHE = 'coh-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Safari asks for audio in byte ranges, so cut the range from the saved file.
  const range = /bytes=(\d+)-(\d*)/.exec(req.headers.get('range') || '');
  if (range) {
    e.respondWith(caches.match(req.url).then(async hit => {
      if (!hit) return fetch(req);
      const all = await hit.arrayBuffer();
      const from = Number(range[1]), to = range[2] ? Number(range[2]) : all.byteLength - 1;
      return new Response(all.slice(from, to + 1), { status: 206, headers: {
        'Content-Type': hit.headers.get('Content-Type') || 'audio/mpeg',
        'Content-Range': `bytes ${from}-${to}/${all.byteLength}` } });
    }));
    return;
  }
  const image = /\.(webp|woff2|pdf)$/.test(new URL(req.url).pathname);
  const fromNet = () => fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  });
  e.respondWith(image
    ? caches.match(req).then(hit => hit || fromNet())
    : fromNet().catch(() => caches.match(req, { ignoreSearch: true })));
});
