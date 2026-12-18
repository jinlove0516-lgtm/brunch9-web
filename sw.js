/* 브런치나인(brunch9.kr) 홈페이지 — 설치형 앱(PWA)용 최소 서비스워커.
   캐시하지 않고 모든 요청을 네트워크로 그대로 통과시킨다(항상 최신 메뉴·새소식).
   scope: "/" — 비공개 캘린더(/cal-9/)는 자체 sw.js(scope "/cal-9/")를 따로 쓴다.

   외부 도메인(네이버 플레이스·예약·지도 등) 요청은 서비스워커가 절대 개입하지 않는다.
   새 탭으로 여는 외부 링크까지 가로채면 리다이렉트·앱 설치 안내 화면에서 지연이 생기므로,
   same-origin 요청이 아니면 fetch 처리에서 즉시 빠져나간다. */
var SW_VERSION = 'brunchnine-pwa-20261211b';
self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', function (event) {
  /* 외부 도메인 요청(네이버·카카오·구글 등): 아무것도 하지 않고 브라우저에 그대로 맡긴다. */
  var url;
  try {
    url = new URL(event.request.url);
  } catch (e) {
    return;
  }
  if (url.origin !== self.location.origin) return;

  /* same-origin: respondWith 없음 → 브라우저 기본 네트워크 처리 (오프라인 캐시 없음) */
});
