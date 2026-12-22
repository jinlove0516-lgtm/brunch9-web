/* 브런치나인 GA4 이벤트 트래킹 — 측정 ID G-DX8VJMT06Q
   페이지 조회는 gtag('config')가 자동 전송하고, 여기서는 핵심 행동만 보냅니다.
   2026-12-22 P0: cta_click 이벤트 신설 — 예약·전화·지도·주문(플레이스)·메뉴·게임·쇼케이스 등
   핵심 CTA 클릭마다 cta_click { cta, label, link_url, target } 을 보냅니다.
   data-cta 로 이름을 지정하거나, 주소(tel: · booking · 지도 · 게임 · 플레이스)로 자동 판별합니다. */
(function () {
  'use strict';

  function send(name, params) {
    if (typeof window.gtag !== 'function') return;
    var p = params || {};
    if (!p.page_path) p.page_path = location.pathname;
    window.gtag('event', name, p);
  }
  window.b9track = send;

  function label(el) {
    var t = el.getAttribute('data-ga-label') || el.getAttribute('aria-label') || el.textContent || '';
    return t.replace(/\s+/g, ' ').trim().slice(0, 80);
  }

  function mapOf(href) {
    if (href.indexOf('map.naver.com') > -1) return 'naver';
    if (href.indexOf('map.kakao.com') > -1 || href.indexOf('place.map.kakao.com') > -1) return 'kakao';
    if (href.indexOf('google.com/maps') > -1 || href.indexOf('maps.google.com') > -1) return 'google';
    return '';
  }

  function isGame(href) {
    return href.indexOf('./game/') === 0 || href.indexOf('/game/') === 0 || href.indexOf('game/index.html') > -1;
  }

  /* CTA 이름: data-cta 지정이 최우선, 없으면 주소로 자동 판별 */
  function ctaOf(el, href) {
    var c = el.getAttribute('data-cta');
    if (c) return c;
    if (href.indexOf('tel:') === 0) return 'phone';
    if (href.indexOf('/booking') > -1) return 'reserve';
    if (href.indexOf('map.naver.com') > -1 || href.indexOf('map.kakao.com') > -1 ||
        href.indexOf('google.com/maps') > -1 || href.indexOf('maps.google.com') > -1) return 'map';
    if (isGame(href)) return 'game';
    if (href.indexOf('m.place.naver.com/restaurant/') > -1) return 'place';
    if (href === '#menu-board' || href === '#menu' || href === '#monthly-best') return 'menu';
    return '';
  }

  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('a, button') : null;
    if (!el) return;
    var href = el.getAttribute('href') || '';
    var explicit = el.getAttribute('data-ga');

    /* cta_click — 모든 핵심 CTA 에 공통으로 발화 (예약·전화·지도·주문·메뉴·게임·쇼케이스) */
    var cta = ctaOf(el, href);
    if (cta) {
      send('cta_click', {
        cta: cta,
        label: label(el),
        link_url: href,
        target: el.getAttribute('target') || '_self'
      });
    }

    if (explicit) {
      if (explicit !== 'cta_click') send(explicit, { label: label(el), link_url: href });
      return;
    }
    if (href.indexOf('tel:') === 0) {
      send('call_click', { label: label(el), phone: href.replace('tel:', '') });
      return;
    }
    var map = mapOf(href);
    if (map) {
      send('map_click', { map: map, label: label(el), link_url: href });
      return;
    }
    if (isGame(href)) {
      send('game_click', { label: label(el), link_url: href });
    }
  });
})();
