// The build replaces these two tokens with the current asset inventory.
const scope = new URL(self.registration.scope).pathname;
const prefix = "stamina:" + scope + ":";
const cacheName = prefix + __VERSION__;
const files = __FILES__.map((path) => scope + path.slice(1));
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(files)));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((key) => key.startsWith(prefix) && key !== cacheName)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== location.origin || event.request.method !== "GET") return;
  const path = url.pathname === scope ? scope + "index.html" : url.pathname;
  if (!files.includes(path)) return;
  event.respondWith(
    caches
      .open(cacheName)
      .then(async (cache) => (await cache.match(path)) || fetch(event.request)),
  );
});
