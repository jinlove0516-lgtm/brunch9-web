/* 브런치나인 캘린더(cal-9) — 설치형 앱 셸용 최소 서비스워커.
   캐시하지 않고 모든 요청을 네트워크로 그대로 통과시킨다(항상 최신 내용). */
self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', function () {
  /* respondWith 없음 → 브라우저 기본 네트워크 처리 */
});
