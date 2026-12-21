const CACHE_NAME = 'dongyun-junho-wordgame-v4-2';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './styles/main.css',
  './js/data/wordPacks.js',
  './js/data/miniDict.js',
  './js/data/comprehensionBankExtra.js',
  './js/data/comprehensionData.js',
  './js/core/srs.js',
  './js/core/rewards.js',
  './js/core/storage.js',
  './js/core/daily.js',
  './js/core/speech.js',
  './js/core/studyTimer.js',
  './js/core/accounts.js',
  './js/core/cloudSync.js',
  './js/ui/mascots.js',
  './js/ui/wordVisuals.js',
  './js/ui/components.js',
  './js/ui/minigames.js',
  './js/ui/modes.js',
  './js/ui/comprehension.js',
  './js/ui/diagnostic.js',
  './js/ui/library.js',
  './js/ui/stats.js',
  './js/ui/leaderboard.js',
  './js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Always bypass stale HTTP cache on network-first fetch so PWA updates arrive immediately!
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const freshReq = new Request(req, { cache: 'no-cache' });
  event.respondWith(
    fetch(freshReq)
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((cached) => cached || caches.match('./index.html')))
  );
});
