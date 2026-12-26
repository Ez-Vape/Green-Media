const C = 'gm-v8', F = ['./', 'index.html', 'fitur.js', 'ui.js', 'file.js', 'manifest.json', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// Internet dulu supaya pembaruan langsung masuk, cache dipakai saat offline
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const s = r.clone(); caches.open(C).then(c => c.put(e.request, s)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
