const CACHE_NAME = "persona-stickers-web-v1";
const PRECACHE_ASSETS = [
  "./",
  "./index.html",
  "./style.css?v=52",
  "./main.js?v=52",
  "./favicon.svg",
  "./manifest.json"
];

// Install Service Worker and precache structural resources
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

// Activate Service Worker and prune obsolete caches
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Cache-first strategy with dynamic network caching fallback
self.addEventListener("fetch", (e) => {
  // Only cache local requests (avoid failures on cross-origin API syncs)
  if (e.request.url.startsWith(self.location.origin)) {
    e.respondWith(
      caches.match(e.request).then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }
        return fetch(e.request).then((response) => {
          // Cache successful asset fetches dynamically (on-the-fly)
          if (response && response.status === 200 && response.type === "basic") {
            const responseToCache = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(e.request, responseToCache);
            });
          }
          return response;
        });
      })
    );
  }
});
