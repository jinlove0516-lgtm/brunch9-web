/* 독수리 5형제 자비스(brunch9.kr/jarvis/) 서비스워커.
   설치형 앱(PWA) 요건을 채우면서, 화면은 항상 최신을 우선한다.
   scope 는 /jarvis/ — 사이트의 다른 서비스워커(루트 sw.js, /cal-9/sw.js)와 겹치지 않는다.

   · 화면 이동(navigate): 네트워크 먼저 → 실패하면 마지막에 받아 둔 index.html
   · 같은 출처의 아이콘·매니페스트: 캐시 먼저(있으면 바로), 없으면 받아서 저장
   · Worker API(다른 출처)와 그 밖의 요청: 손대지 않고 브라우저에 그대로 맡긴다
*/
const CACHE = 'jarvis-20261231c';
const SW_VERSION = '4.2.0-rc6';   /* 자비스 4.2.0-rc6-local 셸 */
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

/* ══ v3.7.2 — 페이지 대신 /api/chat 을 호출하는 SW 프록시 ══
   백그라운드 탭이 프리즈되면 Chrome 은 페이지의 in-flight fetch 를 abort 하고 타이머를 멈춘다(14회전 무로그 멈춤의 원인:
   Cloudflare outcome=canceled 7건, wall 6~25초). SW 는 자기 프리즈 정책을 따르므로 fetch 와 타이머가 계속 살아 있고,
   탭이 깨어나면 결과를 돌려준다. 타이머로 클라 하드 컷(<= 42초)을 SW 안에서 보장한다. */
self.addEventListener('message', (event) => {
  const d = event.data || {};
  if (!d || (d.type !== 'jarvis-chat-fetch' && d.type !== 'jarvis-chat-ping')) return;
  const port = (event.ports && event.ports[0]) || null;
  const reply = (msg) => { try { if (port) port.postMessage(msg); else if (event.source) event.source.postMessage(msg); } catch (e) {} };
  if (d.type === 'jarvis-chat-ping') { reply({ type: 'jarvis-chat-pong', id: d.id }); return; }
  const job = (async () => {
    const ac = new AbortController();
    let timedOut = false;
    const cap = Math.min(Math.max(1000, Number(d.timeoutMs) || 42000), 42000);
    const to = setTimeout(() => { timedOut = true; try { ac.abort(); } catch (e) {} }, cap);
    try {
      const r = await fetch(d.url, { method: 'POST', headers: d.headers || {}, body: d.body, signal: ac.signal });
      const text = await r.text();
      clearTimeout(to);
      reply({ type: 'jarvis-chat-result', id: d.id, ok: true, status: r.status, text: text });
    } catch (e) {
      clearTimeout(to);
      reply({ type: 'jarvis-chat-result', id: d.id, ok: false, aborted: timedOut, error: String((e && e.name) || e) });
    }
  })();
  try { event.waitUntil(job); } catch (e) {}
});
