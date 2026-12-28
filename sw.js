const CACHE_NAME = 'flappy-sky-v25';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;
  // Network-first with 3s timeout so slow/offline reopens fall back to cache immediately
  event.respondWith(
    (() => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3000);
      return fetch(event.request, { signal: controller.signal })
        .then((resp) => {
          clearTimeout(timer);
          if (resp && resp.status === 200) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return resp;
        })
        .catch(() => {
          clearTimeout(timer);
          return caches.match(event.request).then((c) => c || caches.match('./index.html'));
        });
    })()
  );
});
