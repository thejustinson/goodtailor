const CACHE_NAME = "goodtailor-shell-v4";
const SHELL_URLS = ["/auth/sign-in", "/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_URLS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  if (event.request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const path = new URL(event.request.url).pathname;
        try {
          const response = await fetch(event.request);
          if (response.ok && path === "/auth/sign-in") {
            try {
              const cache = await caches.open(CACHE_NAME);
              await cache.put("/auth/sign-in", response.clone());
            } catch (error) {
              console.error("Could not update the cached app shell.", error);
            }
          }
          return response;
        } catch {
          const fallback = await caches.match("/auth/sign-in");
          return fallback || Response.error();
        }
      })()
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request);
    })
  );
});
