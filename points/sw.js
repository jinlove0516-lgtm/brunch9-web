/* 브런치나인 포인트 — Service Worker v1.3.0
   목적: 태블릿 PWA 설치 요건 충족 + 화면은 항상 최신으로 + 손님 웹 푸시(0원) 수신.
   · fetch: 온라인이면 언제나 네트워크 응답을 그대로 쓰고, 캐시는 오프라인일 때 마지막 화면용.
   · push: 알림을 즉시 showNotification() — iOS(16.4+)는 push 이벤트에서 바로 표시하지 않으면 구독을 회수한다.
   · notificationclick: 알림을 누르면 /points/me/ (내 포인트·알림 설정) 열기.
   · pushsubscriptionchange: 브라우저가 구독을 자동 갱신하면 /api/push/resubscribe 로 교체(실패 시 다음 방문에 /points/me/ 가 재동기화). */
const CACHE = 'b9-points-v4';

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

/* ---------- v1.3.0 웹 푸시(0원) ---------- */

function parsePushData(ev) {
  try {
    if (ev.data) {
      const j = ev.data.json();
      if (j && typeof j === 'object') return j;
    }
  } catch (err) {
    try { const t = ev.data ? ev.data.text() : ''; if (t) return { body: t }; } catch (err2) {}
  }
  return {};
}

self.addEventListener('push', function (e) {
  let d = {};
  try { d = parsePushData(e) || {}; } catch (err) { d = {}; }
  const title = String(d.title || '브런치나인').slice(0, 60);
  const body = String(d.body || d.m || '브런치나인 알림이 도착했어요.').slice(0, 200);
  const url = String(d.url || d.u || '/points/me/').slice(0, 200);
  const opts = {
    body: body,
    icon: '/points/icon-192.png',
    badge: '/points/icon-192.png',
    data: { url: url },
    requireInteraction: false,
  };
  if (d.tag) opts.tag = String(d.tag).slice(0, 40);
  /* iOS 규칙: push 이벤트 안에서 즉시 showNotification — 비동기 작업을 기다리지 않는다 */
  e.waitUntil((async function () {
    try {
      await self.registration.showNotification(title, opts);
    } catch (err) {
      try { await self.registration.showNotification('브런치나인', { body: body, data: { url: url } }); } catch (err2) {}
    }
  })());
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  let url = '/points/me/';
  try { url = (e.notification && e.notification.data && e.notification.data.url) || url; } catch (err) {}
  try {
    const u = new URL(url, self.location.origin);
    if (u.origin !== self.location.origin) url = '/points/me/';
  } catch (err) { url = '/points/me/'; }
  e.waitUntil((async function () {
    try {
      const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const c of list) {
        if (c.url && c.url.indexOf(self.location.origin) === 0) {
          try { await c.focus(); } catch (err) {}
          if (c.navigate) { try { await c.navigate(url); } catch (err) {} }
          return;
        }
      }
      if (self.clients.openWindow) await self.clients.openWindow(url);
    } catch (err) {}
  })());
});

self.addEventListener('pushsubscriptionchange', function (e) {
  e.waitUntil((async function () {
    try {
      const API = /workers\.dev$/.test(self.location.hostname) ? '' : 'https://brunch9-points.0516jinlove.workers.dev';
      const oldEndpoint = (e.oldSubscription && e.oldSubscription.endpoint) || '';
      const newSub = e.newSubscription || await self.registration.pushManager.subscribe(
        (e.oldSubscription && e.oldSubscription.options) || { userVisibleOnly: true }
      );
      const j = newSub && newSub.toJSON ? newSub.toJSON() : null;
      if (!oldEndpoint || !j || !j.endpoint) return;
      await fetch(API + '/api/push/resubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          oldEndpoint: oldEndpoint,
          subscription: { endpoint: j.endpoint, keys: { p256dh: j.keys && j.keys.p256dh, auth: j.keys && j.keys.auth } },
        }),
      });
    } catch (err) {}
  })());
});
