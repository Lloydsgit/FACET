/* Facet service worker. Bump CACHE when shipping asset changes. */
const CACHE = "facet-v17";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest?v=17",
  "./assets/app.css?v=17",
  "./assets/app.js?v=17",
  "./assets/engine.js?v=17",
  "./assets/data.js?v=17",
  "./assets/store.js?v=17",
  "./assets/lineart.js?v=17",
  "./assets/hero-orbit.mp4?v=17",
  "./assets/visuals.js?v=17",
  "./assets/products.js?v=17",
  "./assets/icon.svg?v=17",
  "./assets/icon-180.png?v=17",
  "./assets/icon-192.png?v=17",
  "./assets/icon-512.png?v=17",
  "./vendor/face-api.js",
  "./vendor/models/tiny_face_detector_model-weights_manifest.json",
  "./vendor/models/tiny_face_detector_model.bin",
  "./vendor/models/face_landmark_68_model-weights_manifest.json",
  "./vendor/models/face_landmark_68_model-shard1",
  "./vendor/models/face_landmark_68_tiny_model-weights_manifest.json",
  "./vendor/models/face_landmark_68_tiny_model.bin"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("facet-") && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!url.protocol.startsWith("http")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request).then((response) => {
      const copy = response.clone();
      caches.open(CACHE).then((cache) => cache.put(request, copy));
      return response;
    }))
  );
});
