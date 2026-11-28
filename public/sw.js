/*
 * Deliberate service worker.
 *
 * All URLs are resolved against the registration scope, so the same file works
 * at the domain root and under a GitHub Pages sub-path. Navigation is
 * network-first (no stale app after a deploy) with a cached shell fallback;
 * immutable build assets are cache-first.
 */
const CACHE = "deliberate-shell-v1";
const SHELL = [
  "./",
  "./library/",
  "./channels/",
  "./schedule/",
  "./profile/",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png",
];

const absolute = (path) => new URL(path, self.registration.scope).toString();

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all(
        SHELL.map(async (path) => {
          try {
            await cache.add(new Request(absolute(path), { cache: "reload" }));
          } catch (error) {
            /* one missing route must not break installation */
          }
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const scope = self.registration.scope;
      const clientList = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const existing = clientList.find((client) => client.url.startsWith(scope));
      if (existing) return existing.focus();
      return self.clients.openWindow(scope);
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        try {
          const response = await fetch(request);
          if (response.ok) void cache.put(request, response.clone());
          return response;
        } catch (error) {
          const cached = (await cache.match(request, { ignoreSearch: true })) || (await cache.match(absolute("./")));
          if (cached) return cached;
          return new Response("You are offline and this page is not cached yet.", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          });
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok && /\.(?:js|css|woff2?|png|jpe?g|svg|webp|ico|webmanifest)$/.test(url.pathname)) {
          void cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        return new Response("", { status: 504, statusText: "Offline" });
      }
    })(),
  );
});
