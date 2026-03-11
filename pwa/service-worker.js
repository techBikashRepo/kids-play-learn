/**
 * Service Worker — Kids Learning Adventure PWA
 * Provides offline support by caching all app assets
 */

const CACHE_NAME = "kla-cache-v1";
const OFFLINE_URL = "/index.html";

// All assets to pre-cache for offline use
const PRECACHE_URLS = [
  "/",
  "/index.html",
  "/style.css",
  "/script.js",

  // Language files
  "/lang/en.js",
  "/lang/hi.js",

  // Engine
  "/engine/voiceSystem.js",
  "/engine/mascot.js",
  "/engine/rewardSystem.js",
  "/engine/adaptiveLearning.js",
  "/engine/gameEngine.js",

  // Games
  "/games/alphabetGames.js",
  "/games/mathGames.js",
  "/games/logicGames.js",
  "/games/knowledgeGames.js",
  "/games/funGames.js",

  // Components
  "/components/worldMap.js",
  "/components/questPanel.js",
  "/components/settings.js",

  // Dashboard
  "/dashboard/dashboard.js",

  // Manifest
  "/manifest.json",
];

// ── Install: Pre-cache all assets ─────────────────────────────
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => {
        console.log("[SW] Pre-caching app assets");
        // Cache individually so one missing file doesn't fail the whole thing
        return Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache
              .add(url)
              .catch((err) => console.warn("[SW] Could not cache:", url, err)),
          ),
        );
      })
      .then(() => self.skipWaiting()),
  );
});

// ── Activate: Clean up old caches ─────────────────────────────
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((name) => name !== CACHE_NAME)
            .map((name) => {
              console.log("[SW] Deleting old cache:", name);
              return caches.delete(name);
            }),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// ── Fetch: Cache-first strategy ────────────────────────────────
self.addEventListener("fetch", (event) => {
  // Only handle same-origin GET requests
  if (event.request.method !== "GET") return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        // Return cached version immediately, refresh cache in background
        const fetchPromise = fetch(event.request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              const responseToCache = networkResponse.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(event.request, responseToCache);
              });
            }
            return networkResponse;
          })
          .catch(() => cachedResponse); // Fall back to cache on network error
        return cachedResponse; // Return cached immediately (stale-while-revalidate)
      }

      // Not in cache — fetch from network and cache it
      return fetch(event.request)
        .then((response) => {
          if (
            !response ||
            response.status !== 200 ||
            response.type === "opaque"
          ) {
            return response;
          }
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
          return response;
        })
        .catch(() => {
          // Offline fallback — serve the main app shell
          if (event.request.destination === "document") {
            return caches.match(OFFLINE_URL);
          }
        });
    }),
  );
});

// ── Background Sync: localStorage is client-side only ─────────
// (No server sync needed — all data is client-side via localStorage)

// ── Push Notifications (optional future feature) ───────────────
self.addEventListener("push", (event) => {
  const data = event.data
    ? event.data.json()
    : { title: "Learning Adventure", body: "Time to learn! 🦖" };
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/assets/images/icon-192.png",
      badge: "/assets/images/icon-192.png",
      vibrate: [100, 50, 100],
    }),
  );
});
