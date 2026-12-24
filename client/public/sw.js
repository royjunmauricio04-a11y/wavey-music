/* Wavey Music service worker: keeps the app shell available offline and lets
   Android treat Wavey as an installable app. Music streams stay online. */
const CACHE = "wavey-shell-v1";
const SHELL = ["/", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Never cache API calls or audio streams.
  if (url.pathname.startsWith("/api/")) return;

  // Network-first for pages and assets, falling back to the cached shell offline.
  event.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok && (req.mode === "navigate" || req.destination === "script" || req.destination === "style" || req.destination === "image")) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then(hit => hit || caches.match("/"))),
  );
});
