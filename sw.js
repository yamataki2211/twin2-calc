const CACHE_NAME = 'twin2-calc-v2';
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(
        PRECACHE_URLS.map((url) =>
          fetch(new Request(url, { cache: 'no-cache' }))
            .then((res) => {
              if (!res.ok) throw new Error(`Precache failed: ${url}`);
              return cache.put(url, res);
            })
        )
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cachedResponse) => {
      const networkFetch = fetch(new Request(request, { cache: 'no-cache' }))
        .then((networkResponse) => {
          if (
            networkResponse &&
            networkResponse.status === 200 &&
            networkResponse.type === 'basic'
          ) {
            const responseClone = networkResponse.clone();
            return caches.open(CACHE_NAME)
              .then((cache) => cache.put(request, responseClone))
              .then(() => networkResponse);
          }
          return networkResponse;
        })
        .catch(() => {
          if (request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return undefined;
        });

      if (cachedResponse) {
        event.waitUntil(networkFetch);
        return cachedResponse;
      }
      return networkFetch;
    })
  );
});
