const CACHE_NAME = "top-up-now-static-c6a844cb2c0e";
const APP_ROOT = new URL("./", self.registration.scope);
// A changed release cache refreshes the install icons on existing devices.
const PRECACHE = [
  APP_ROOT.href,
  new URL("manifest.json", APP_ROOT).href,
  new URL("favicon.svg", APP_ROOT).href,
  new URL("pwa-icon-192.png", APP_ROOT).href,
  new URL("pwa-icon-512.png", APP_ROOT).href,
  new URL("pwa-icon-maskable.png", APP_ROOT).href,
  new URL("top-up-now-logo-light.svg", APP_ROOT).href,
  new URL("top-up-now-logo-dark.svg", APP_ROOT).href,
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE)));
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key.startsWith("top-up-now-static-") && key !== CACHE_NAME).map((key) => caches.delete(key))),
    ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.includes("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          void caches.open(CACHE_NAME).then((cache) => cache.put(APP_ROOT.href, copy));
          return response;
        })
        .catch(async () => (await caches.match(request)) || (await caches.match(APP_ROOT.href))),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    }),
  );
});
