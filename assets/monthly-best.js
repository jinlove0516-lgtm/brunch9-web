/* =========================================================
   BRUNCH NINE · 이번 달 인기 메뉴 (월간 BEST 5)
   - 데이터: data/monthly-best.json (매일 아침 이지나인 집계로 교체)
   - 5개 언어(ko/en/ja/zh/fr) 지원. 언어가 바뀌면 다시 그린다.
   - hidden:true 면 블록 자체를 숨긴다(월 초 초기화용).
   - 카드에는 순위·메뉴명·카테고리·가격만 보이고, 누적 판매 개수(count)는 화면에 쓰지 않는다.
   ========================================================= */
(function () {
  'use strict';

  var HOST = 'https://brunch9.kr/';
  var JSON_URL = HOST + 'data/monthly-best.json';
  var CACHE_KEY = 'b9-mb-cache';

  var box = document.querySelector('[data-monthly-best]');
  if (!box) return;

  var KO_SUB = '실제 매장 주문 데이터를 매일 아침 반영합니다. 매월 1일 새롭게 집계합니다.';
  var KO_FOOT = '{date} 집계 기준';

  var FR_MONTHS = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
  var EN_MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  function frText(key) {
    return { badge: 'Les favoris du mois' }[key] || '';
  }

  var koHTML = box.innerHTML;
  var data = null;
  var loaded = false;

  function lang() {
    var l = window.b9Lang || document.documentElement.getAttribute('data-lang') || 'ko';
    return ['ko', 'en', 'ja', 'zh', 'fr'].indexOf(l) >= 0 ? l : 'ko';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function fetchJson(url, cb) {
    if (window.location.protocol === 'file:') { cb(null); return; }
    var xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);
    try { xhr.setRequestHeader('Cache-Control', 'no-cache'); } catch (e) {}
    xhr.onload = function () {
      if (xhr.status >= 200 && xhr.status < 300) {
        try { cb(JSON.parse(xhr.responseText)); return; } catch (e) {}
      }
      cb(null);
    };
    xhr.onerror = function () { cb(null); };
    xhr.send();
  }

  function load(cb) {
    if (loaded) { cb(data); return; }
    /* 같은 폴더(data/monthly-best.json)를 먼저 — 개인 브라우저 캐시·오프라인에서도 잡힌다.
       실패(404·CORS)하면 사이트 주소에서 다시 시도한다. */
    fetchJson('data/monthly-best.json', function (local) {
      if (local) { data = local; loaded = true; cb(data); return; }
      fetchJson(JSON_URL, function (remote) {
        if (remote) data = remote;
        loaded = true;
        cb(data);
      });
    });
  }

  /* 월·언어 문구 */
  function t(key, fallback) {
    var d = window.B9_DICT && window.B9_DICT[lang()];
    if (d && d[key]) return d[key];
    return fallback;
  }

  /* 자동 집계가 다른 id 표기를 써도 이름을 찾도록 (예: signature-french-toast → french-toast) */
  var ID_ALIAS = { 'signature-french-toast': 'french-toast' };

  function prettyId(id) {
    var t = String(id || '').replace(/-/g, ' ').trim();
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
  }

  function labelFor(menuId) {
    /* 홈페이지 메뉴판에서 이름을 찾아 현재 언어로 돌려준다 */
    var M = window.B9_MENU;
    menuId = ID_ALIAS[menuId] || menuId;
    if (!M || !menuId) return null;
    for (var i = 0; i < M.tabs.length; i++) {
      var tab = M.tabs[i];
      for (var g = 0; g < (tab.groups || []).length; g++) {
        var items = tab.groups[g].items || [];
        for (var k = 0; k < items.length; k++) {
          if (items[k].id === menuId) {
            return {
              name: items[k].n[lang()],
              cat: tab.label[lang()],
              tabId: tab.id,
              p: items[k].p || null,
              prices: items[k].prices || null
            };
          }
        }
      }
    }
    return null;
  }

  /* #pour 하단 버튼: 데이터의 월 값에 맞춰 '12월의 잘나가는 메뉴 보기' 처럼 표기 */
  function pourText(l, m) {
    var i = Math.max(0, Math.min(11, (parseInt(m, 10) || (new Date().getMonth() + 1)) - 1));
    if (l === 'en') return 'See ' + EN_MONTHS[i] + "'s Top Picks";
    if (l === 'ja') return (i + 1) + '月のよく売れているメニューを見る';
    if (l === 'zh') return '查看' + (i + 1) + '月人气菜单';
    if (l === 'fr') return 'Voir les favoris de ' + FR_MONTHS[i];
    return (i + 1) + '월의 잘나가는 메뉴 보기';
  }

  function syncPour() {
    var m = (data && data.month) || (new Date().getMonth() + 1);
    var links = document.querySelectorAll('.pour-link');
    for (var i = 0; i < links.length; i++) links[i].textContent = pourText(lang(), m);
  }

  function priceHtml(info) {
    if (!info) return '';
    var v = info.p;
    if (!v && info.prices && info.prices.length) v = info.prices[0].v;
    if (!v) return '';
    return lang() === 'ko'
      ? '<span class="mbest-price">' + esc(v) + '<i>원</i></span>'
      : '<span class="mbest-price">₩' + esc(v) + '</span>';
  }

  function moveToTab(tabId) {
    var btn = document.querySelector('[data-mb-tab="' + tabId + '"]');
    if (!btn) return;
    btn.click();
    var target = document.getElementById('menu');
    if (target && target.scrollIntoView) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function monthTitle(dt) {
    var m = String(dt.getMonth() + 1);
    var dict = data && data.texts && data.texts.titles && data.texts.titles[m];
    if (dict && dict[lang()]) return dict[lang()];
    if (lang() === 'fr') {
      var fi = parseInt(m, 10) - 1;
      return 'Les favoris de ' + (FR_MONTHS[fi] || 'ce mois');
    }
    /* 사전에 없는 달(신규)이면 한국어 틀로 */
    var ko = (data && data.texts && data.texts.titles && data.texts.titles[m] || {}).ko;
    return ko || (m + '월에 잘 나가는 메뉴');
  }

  function render() {
    var l = lang();
    if (!data || data.hidden) {
      if (box.innerHTML !== koHTML) box.innerHTML = koHTML; /* 숨김이면 잔여물 정리 */
      if (data && data.hidden) box.innerHTML = '<div data-mb-empty style="display:none"></div>';
      return;
    }

    var ui = (window.B9_MENU && window.B9_MENU.ui) || {};
    var out = [];

    out.push('<div class="mbest-head reveal is-visible">');
    out.push('<p class="eyebrow"><span class="eyebrow-dot"></span>' + esc((data.texts && data.texts.badge && data.texts.badge[l]) || (l === 'fr' ? frText('badge') : '')) + '</p>');
    out.push('<h3 class="mbest-title">' + esc(monthTitle(new Date(data.year, (parseInt(data.month, 10) - 1) || 0, 1))) + '</h3>');
    out.push('<p class="mbest-sub">' + esc(t('mbest.sub', KO_SUB)) + '</p>');
    out.push('</div>');

    out.push('<ol class="mbest-list">');
    (data.items || []).forEach(function (it) {
      var info = labelFor(it.menu);
      var name = info ? info.name : (it.name && it.name[l]) || prettyId(it.menu);
      var cat = info ? info.cat : '';
      var rank = it.rank || 0;
      out.push('<li class="mbest-item mbest-rank-' + rank + '">');
      out.push('<span class="mbest-rank" aria-hidden="true">' + rank + '</span>');
      out.push('<div class="mbest-body">');
      if (info && info.tabId) {
        out.push('<button type="button" class="mbest-name" data-mbest-goto="' + info.tabId + '">' + esc(name) + '</button>');
      } else {
        out.push('<span class="mbest-name">' + esc(name) + '</span>');
      }
      if (cat) out.push('<span class="mbest-cat">' + esc(cat) + '</span>');
      out.push('</div>');
      out.push(priceHtml(info));
      out.push('</li>');
    });
    out.push('</ol>');

    out.push('<p class="mbest-foot">' + esc(t('mbest.updated', KO_FOOT).replace('{date}', data.updated || '')) + '</p>');
    box.innerHTML = out.join('');

    syncPour();

    var gotoBtns = box.querySelectorAll('[data-mbest-goto]');
    for (var i = 0; i < gotoBtns.length; i++) {
      gotoBtns[i].addEventListener('click', function () {
        moveToTab(this.getAttribute('data-mbest-goto'));
      });
    }
  }

  /* 메뉴 데이터(이름·카테고리·탭 링크)가 필요하다 */
  function ensureMenuData(cb) {
    if (window.B9_MENU) { cb(); return; }
    var s = document.createElement('script');
    s.src = 'assets/menu-data.js?v=20261220mtr2';
    s.onload = s.onerror = cb;
    document.head.appendChild(s);
  }

  var io = null;
  function refresh() {
    if (window.B9_MENU) { load(function (d) { render(); }); return; }
    if (lang() !== 'ko') {
      ensureMenuData(function () { load(function (d) { render(); }); });
      return;
    }
    /* 한국어는 초기 전송량을 지키기 위해, 블록이 화면에 가까워질 때만 메뉴 데이터를 받는다 */
    if (io === null && 'IntersectionObserver' in window) {
      io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            io.disconnect();
            ensureMenuData(function () { load(function (d) { render(); }); });
            return;
          }
        }
      }, { rootMargin: '700px 0px' });
      io.observe(box);
      return;
    }
    ensureMenuData(function () { load(function (d) { render(); }); });
  }

  document.addEventListener('b9:lang', function () {
    syncPour();
    if (!loaded) { refresh(); return; }
    ensureMenuData(function () { render(); });
  });

  syncPour();
  refresh();
})();
