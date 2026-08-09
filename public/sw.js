/* Teach — Service Worker (mode hors-ligne / PWA)
 * - Précache du shell d'application et de la page de repli hors-ligne
 * - Navigation : network-first, repli vers la dernière page visitée puis offline.html
 * - Assets statiques (hashed) : stale-while-revalidate
 * Les contenus téléchargés par l'apprenant (supports) vivent en IndexedDB côté page,
 * pas dans ce cache.
 */

const CACHE_VERSION = "teach-v2";
const APP_CACHE = `${CACHE_VERSION}-app`;
const OFFLINE_URL = "/offline.html";
const PRECACHE_URLS = [
  OFFLINE_URL,
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(APP_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => !key.startsWith(CACHE_VERSION)).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isApiRequest(url) {
  return url.port === "8000" || url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/");
}

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/assets/") ||
    url.pathname.startsWith("/.tanstack/") ||
    url.pathname.endsWith(".css") ||
    url.pathname.endsWith(".js")
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Ne jamais intercepter l'API ni les ressources externes (Cloudinary, fonts...)
  if (isApiRequest(url) || url.origin !== self.location.origin) return;

  // Navigation : réseau d'abord, repli vers la page en cache puis offline.html
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(APP_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => cached || caches.match(OFFLINE_URL)),
        ),
    );
    return;
  }

  // Assets statiques : stale-while-revalidate
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.open(APP_CACHE).then((cache) =>
        cache.match(request).then((cached) => {
          const network = fetch(request)
            .then((response) => {
              if (response.ok) cache.put(request, response.clone());
              return response;
            })
            .catch(() => cached);
          return cached || network;
        }),
      ),
    );
    return;
  }

  // Autres ressources same-origin : cache d'abord
  event.respondWith(caches.match(request).then((cached) => cached || fetch(request)));
});
