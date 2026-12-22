/* 독수리 5형제 자비스(brunch9.kr/jarvis/) 서비스워커.
   설치형 앱(PWA) 요건을 채우면서, 화면은 항상 최신을 우선한다.
   scope 는 /jarvis/ — 사이트의 다른 서비스워커(루트 sw.js, /cal-9/sw.js)와 겹치지 않는다.

   · 화면 이동(navigate): 네트워크 먼저 → 실패하면 마지막에 받아 둔 index.html
   · 같은 출처의 아이콘·매니페스트: 캐시 먼저(있으면 바로), 없으면 받아서 저장
   · Worker API(다른 출처)와 그 밖의 요청: 손대지 않고 브라우저에 그대로 맡긴다
*/
const CACHE = 'jarvis-20261222c';
const SHELL = ['./', './index.html', './manifest.json', './manifest-xmas.json', './icon-192.png', './icon-512.png', './icon-180.png',
  './icon-xmas-192.png', './icon-xmas-512.png', './icon-xmas-maskable-512.png', './apple-touch-icon-xmas.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.indexOf('jarvis-') === 0 && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;      // Worker API 등 외부는 통과
  if (url.pathname.indexOf('/api/') === 0) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('./index.html').then((hit) => hit || Response.error()))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});
