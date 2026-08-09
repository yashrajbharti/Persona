const CACHE_NAME = "persona-cam-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./main.js",
  "./favicon.svg",
  "./manifest.json",
  "./js/stream.js",
  "./js/camera-facing-mode.js",
  "./js/photo-capture.js",
  "./js/toast.js",
  "./js/emotion-detection.js"
];

// Install Service Worker and cache assets
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    }).then(() => self.skipWaiting())
  );
});

// Activate Service Worker and clean up old caches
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

// Fetch cache-first strategy with network fallback
self.addEventListener("fetch", (e) => {
  // Only cache local requests (avoid cdn files or external APIs failing caching)
  if (e.request.url.startsWith(self.location.origin)) {
    e.respondWith(
      caches.match(e.request).then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }
        return fetch(e.request);
      })
    );
  }
});
