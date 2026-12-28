// AI Work Control — пульт: service worker нужен только для установки как приложение.
// Важно: пульт работает через Supabase (POST на чужой домен), поэтому здесь:
// - перехватываются только GET своего домена;
// - сеть всегда первая, кэш — только запасной вариант без сети;
// - навигация каждый раз идёт из сети, чтобы не ломать проверку свежести index.html (?svezhee=).
const CACHE_NAME = 'aw-panel-v2026-12-26-5';

self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    const keys = await caches.keys();
    await Promise.all(keys.filter(function (k) { return k !== CACHE_NAME; }).map(function (k) { return caches.delete(k); }));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf('family') !== -1) return;
  event.respondWith((async function () {
    try {
      const fresh = await fetch(req, { cache: 'no-store' });
      if (fresh && fresh.ok) {
        const copy = fresh.clone();
        const cache = await caches.open(CACHE_NAME);
        await cache.put(req, copy).catch(function () {});
      }
      return fresh;
    } catch (err) {
      const cached = await caches.match(req, { ignoreSearch: req.mode === 'navigate' });
      if (cached) return cached;
      if (req.mode === 'navigate') {
        const shell = await caches.match('index.html');
        if (shell) return shell;
      }
      throw err;
    }
  })());
});
