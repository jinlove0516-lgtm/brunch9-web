/* 브런치나인 GA4 이벤트 트래킹 — 측정 ID G-DX8VJMT06Q
   페이지 조회는 gtag('config')가 자동 전송하고, 여기서는 핵심 행동만 보냅니다. */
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
    var t = el.getAttribute('data-ga-label') || el.textContent || el.getAttribute('aria-label') || '';
    return t.replace(/\s+/g, ' ').trim().slice(0, 80);
  }

  function mapOf(href) {
    if (href.indexOf('map.naver.com') > -1 || href.indexOf('m.place.naver.com') > -1) return 'naver';
    if (href.indexOf('map.kakao.com') > -1 || href.indexOf('place.map.kakao.com') > -1) return 'kakao';
    if (href.indexOf('google.com/maps') > -1 || href.indexOf('maps.google.com') > -1) return 'google';
    return '';
  }

  function isGame(href) {
    return href.indexOf('./game/') === 0 || href.indexOf('/game/') === 0 || href.indexOf('game/index.html') > -1;
  }

  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('a, button') : null;
    if (!el) return;
    var href = el.getAttribute('href') || '';
    var explicit = el.getAttribute('data-ga');

    if (explicit) {
      send(explicit, { label: label(el), link_url: href });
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
