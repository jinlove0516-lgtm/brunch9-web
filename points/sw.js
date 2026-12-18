/* 브런치나인 포인트 — 최소 Service Worker
   목적: 태블릿 PWA 설치 요건 충족 + 화면은 항상 최신으로.
   온라인이면 언제나 네트워크 응답을 그대로 쓰고, 캐시는
   오프라인일 때 마지막으로 본 화면을 보여 주는 용도로만 씁니다. */
const CACHE = 'b9-points-v3';

self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    try {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter(function (k) { return k.indexOf('b9-points-') === 0 && k !== CACHE; })
            .map(function (k) { return caches.delete(k); })
      );
    } catch (err) {}
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (err) { return; }

  // 다른 출처(포인트 API workers.dev, CDN 폰트 등)는 서비스워커가 건드리지 않음
  if (url.origin !== self.location.origin) return;
  // API는 절대 가로채지 않음 — 최신 응답 보장
  if (url.pathname.indexOf('/api/') === 0) return;

  e.respondWith((async function () {
    try {
      const res = await fetch(req, { cache: 'no-store' });
      if (res && res.ok && (req.mode === 'navigate' || url.pathname.indexOf('/points/') === 0)) {
        const copy = res.clone();
        caches.open(CACHE).then(function (c) { return c.put(req, copy); }).catch(function () {});
      }
      return res;
    } catch (err) {
      const hit = await caches.match(req, { ignoreSearch: true });
      if (hit) return hit;
      throw err;
    }
  })());
});
