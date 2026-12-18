/* =========================================================
   BRUNCH NINE · multilingual layer (ko / en / ja / zh / fr)
   - 기본은 항상 한국어. ?lang=en|ja|zh|fr 이 있을 때만 그 언어.
   - 한국어 원문은 HTML에 그대로 두고, 처음 불러올 때 기억했다가 되돌린다.
   ========================================================= */
(function () {
  'use strict';

  var LANGS = ['ko', 'en', 'ja', 'zh', 'fr'];
  var HTML_LANG = { ko: 'ko', en: 'en', ja: 'ja', zh: 'zh-CN', fr: 'fr' };
  var DICT = window.B9_DICT || {};
  var dictLoading = {};

  /* 필요한 언어 사전만 그때 받아 온다 (한국어 방문자는 내려받지 않음) */
  function loadDict(l, cb) {
    if (l === 'ko' || (window.B9_DICT && window.B9_DICT[l])) {
      DICT = window.B9_DICT || {};
      cb();
      return;
    }
    if (dictLoading[l]) {
      dictLoading[l].push(cb);
      return;
    }
    dictLoading[l] = [cb];
    var s = document.createElement('script');
    s.src = 'assets/i18n/' + l + '.js?v=20261219cinema';
    s.onload = s.onerror = function () {
      DICT = window.B9_DICT || {};
      var q = dictLoading[l] || [];
      dictLoading[l] = null;
      for (var i = 0; i < q.length; i++) { try { q[i](); } catch (e) {} }
    };
    document.head.appendChild(s);
  }

  var root = document.documentElement;
  var nodes = [];        /* [{el, key, ko}] */
  var attrNodes = [];    /* [{el, attr, key, ko}] */
  var contentNodes = []; /* [{el, key, ko}] */
  var metaNodes = [];    /* [{el, attr, key, ko}] : link hreflang 등 */
  var lang = 'ko';
  var koTitle = document.title;
  var lastOpen = null;

  function t(key, fallback) {
    var d = DICT[lang];
    if (d && Object.prototype.hasOwnProperty.call(d, key)) return d[key];
    return fallback;
  }

  function readLangFromUrl() {
    var m = /[?&]lang=([a-zA-Z-]+)/.exec(window.location.search);
    if (!m) return null;
    var v = m[1].toLowerCase();
    if (v === 'zh-cn' || v === 'zh-hans' || v === 'cn') v = 'zh';
    return LANGS.indexOf(v) >= 0 ? v : null;
  }

  function collect() {
    var list = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < list.length; i++) {
      nodes.push({ el: list[i], key: list[i].getAttribute('data-i18n'), ko: list[i].innerHTML });
    }
    list = document.querySelectorAll('[data-i18n-content]');
    for (var j = 0; j < list.length; j++) {
      contentNodes.push({
        el: list[j],
        key: list[j].getAttribute('data-i18n-content'),
        ko: list[j].getAttribute('content') || ''
      });
    }
    list = document.querySelectorAll('[data-i18n-attr]');
    for (var k = 0; k < list.length; k++) {
      var spec = list[k].getAttribute('data-i18n-attr').split(',');
      for (var s = 0; s < spec.length; s++) {
        var bits = spec[s].split(':');
        if (bits.length !== 2) continue;
        attrNodes.push({
          el: list[k],
          attr: bits[0].trim(),
          key: bits[1].trim(),
          ko: list[k].getAttribute(bits[0].trim()) || ''
        });
      }
    }
  }

  /* 일본어·중국어는 해당 언어로 볼 때만 폰트를 받아 온다 */
  var FONT_HREF = {
    ja: 'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@300;400;500;700&family=Noto+Serif+JP:wght@400;600;700&display=swap',
    zh: 'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@300;400;500;700&family=Noto+Serif+SC:wght@400;600;700&display=swap'
  };
  var fontsLoaded = {};
  function loadFont(l) {
    if (!FONT_HREF[l] || fontsLoaded[l]) return;
    fontsLoaded[l] = 1;
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = FONT_HREF[l];
    document.head.appendChild(link);
  }

  function setMeta() {
    var map = [
      ['meta[name="description"]', 'meta.desc'],
      ['meta[property="og:title"]', 'meta.ogtitle'],
      ['meta[property="og:description"]', 'meta.ogdesc'],
      ['meta[name="twitter:title"]', 'meta.ogtitle'],
      ['meta[name="twitter:description"]', 'meta.ogdesc']
    ];
    for (var i = 0; i < map.length; i++) {
      var el = document.querySelector(map[i][0]);
      if (!el) continue;
      if (!el.__koContent) el.__koContent = el.getAttribute('content') || '';
      var val = lang === 'ko' ? el.__koContent : t(map[i][1], el.__koContent);
      el.setAttribute('content', val);
    }
    var ogLocale = document.querySelector('meta[property="og:locale"]');
    if (ogLocale) {
      if (!ogLocale.__koLoc) ogLocale.__koLoc = ogLocale.getAttribute('content') || 'ko_KR';
      var loc = { ko: 'ko_KR', en: 'en_US', ja: 'ja_JP', zh: 'zh_CN', fr: 'fr_FR' }[lang] || 'ko_KR';
      ogLocale.setAttribute('content', loc);
    }
  }

  function setUrl(next) {
    try {
      var url = new URL(window.location.href);
      if (next === 'ko') url.searchParams.delete('lang');
      else url.searchParams.set('lang', next);
      window.history.replaceState(null, '', url.toString());
    } catch (e) { /* file:// 등 */ }
  }

  function paintSwitch() {
    var btns = document.querySelectorAll('[data-lang-btn]');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-lang-btn') === lang;
      btns[i].classList.toggle('is-active', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) btns[i].setAttribute('aria-current', 'true');
      else btns[i].removeAttribute('aria-current');
    }
  }

  /* 영업중 표시 — script.js 가 계산한 상태를 현재 언어로 다시 씀 */
  function openStateText(state, data) {
    data = data || {};
    var open = data.open || '', close = data.close || '', left = data.left;
    if (state === 'open') {
      if (typeof left === 'number' && left <= 60) return t('open.soon', '곧 마감 · {t}까지').replace('{t}', close);
      return t('open.now', '지금 영업 중');
    }
    if (state === 'closed' && data.when === 'before') return t('open.at', '{t} 오픈').replace('{t}', open);
    if (state === 'closed') return t('open.closed', '오늘 영업 종료');
    return t('visit.checking', '확인 중');
  }

  function applyOpenState() {
    var el = document.getElementById('openState');
    if (!el || !lastOpen) return;
    el.textContent = openStateText(lastOpen.state, lastOpen.data);
  }

  function apply(next, opts) {
    opts = opts || {};
    DICT = window.B9_DICT || DICT;
    lang = LANGS.indexOf(next) >= 0 ? next : 'ko';

    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      var val = lang === 'ko' ? n.ko : t(n.key, null);
      if (val === null || val === undefined) val = n.ko;
      if (n.el.innerHTML !== val) n.el.innerHTML = val;
    }
    for (var j = 0; j < contentNodes.length; j++) {
      var c = contentNodes[j];
      var cv = lang === 'ko' ? c.ko : t(c.key, c.ko);
      c.el.setAttribute('content', cv);
    }
    for (var k = 0; k < attrNodes.length; k++) {
      var a = attrNodes[k];
      var av = lang === 'ko' ? a.ko : t(a.key, a.ko);
      a.el.setAttribute(a.attr, av);
    }

    setMeta();
    loadFont(lang);
    root.setAttribute('lang', HTML_LANG[lang] || 'ko');
    root.setAttribute('data-lang', lang);
    paintSwitch();
    applyOpenState();

    if (!opts.silent) setUrl(lang);
    window.b9Lang = lang;

    if (opts.finish !== false) {
      root.classList.remove('b9-i18n-loading');
      root.classList.add('i18n-ready');
    }
    try {
      document.dispatchEvent(new CustomEvent('b9:lang', { detail: { lang: lang } }));
    } catch (e) {
      var ev = document.createEvent('Event');
      ev.initEvent('b9:lang', true, true);
      document.dispatchEvent(ev);
    }
  }

  /* ---- 공개 API ---- */
  window.b9Lang = lang;
  window.b9T = function (key, fallback) { return t(key, fallback); };
  window.b9SetLang = function (next) { apply(next); };
  window.b9Refresh = function () { apply(lang, { silent: true }); };
  window.b9SetOpenState = function (state, data) {
    lastOpen = { state: state, data: data || {} };
    applyOpenState();
  };

  function init() {
    collect();
    koTitle = document.title;

    /* URL 파라미터가 없으면 언제나 한국어로 연다(이전 선택 자동 복원 없음) */
    var initial = readLangFromUrl() || 'ko';
    loadDict(initial, function () { apply(initial); });

    var btns = document.querySelectorAll('[data-lang-btn]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function (e) {
        e.preventDefault();
        var next = this.getAttribute('data-lang-btn');
        loadDict(next, function () { apply(next); });
        var target = document.querySelector('.site-header');
        if (target) {
          /* 언어 바가 화면 밖이면 헤더가 보이도록 살짝 올린다 */
          var r = target.getBoundingClientRect();
          if (r.top < 0) window.scrollTo(0, 0);
        }
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
