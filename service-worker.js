/**
 * service-worker.js
 * -----------------------------------------------------------------------
 * Caches the app shell for offline play. Uses paths relative to the
 * service worker's own registration scope so this works whether the app
 * is hosted at the domain root or under a GitHub Pages subpath such as
 * https://username.github.io/repository-name/.
 *
 * Puzzle images are cached at runtime (cache-as-you-go) instead of being
 * pre-listed here, since categories.json can be edited freely by the user
 * without needing to touch this file.
 * -----------------------------------------------------------------------
 */
const CACHE_VERSION = 'puzzle-quest-v5';
const SHELL_CACHE = `${CACHE_VERSION}-shell`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;

// Relative to this file's location (the app root).
const SHELL_FILES = [
  '',
  'index.html',
  'manifest.json',
  'css/style.css',
  'js/config.js',
  'js/storage.js',
  'js/levels.js',
  'js/puzzle.js',
  'js/ui.js',
  'js/app.js',
  'data/categories.json',
  'icons/icon-192.png',
  'icons/icon-512.png'
];

function toScopedUrl(relativePath) {
  return new URL(relativePath, self.registration.scope).href;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => {
      const urls = SHELL_FILES.map(toScopedUrl);
      return cache.addAll(urls).catch((err) => {
        console.warn('Some shell assets failed to cache:', err);
      });
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('puzzle-quest-') && key !== SHELL_CACHE && key !== RUNTIME_CACHE)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;

      return fetch(req)
        .then((networkResponse) => {
          // Runtime-cache same-origin assets (puzzle images, future data) so
          // they work offline after first view.
          if (req.url.startsWith(self.location.origin) && networkResponse.ok) {
            const clone = networkResponse.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(req, clone));
          }
          return networkResponse;
        })
        .catch(() => {
          // Offline and not cached — for navigations, fall back to the
          // cached app shell so the game still opens.
          if (req.mode === 'navigate') {
            return caches.match(toScopedUrl('index.html'));
          }
          return new Response('', { status: 504, statusText: 'Offline' });
        });
    })
  );
});
