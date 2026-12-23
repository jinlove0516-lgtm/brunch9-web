/* BRUNCH NINE · Champagne Editorial + Showrooms + ae94fe8 기능 복원 (brunch9.kr)
   - 설정은 config/brand-template.json 하나로 분리 (상호·컬러·메뉴·연락처·쇼룸 ON/OFF)
   - Room 01 3D 메뉴판은 실제 /menu-3d/ 전체 페이지로 직결 (가짜 모달 없음)
   - Room 02·03·04 는 방을 열 때만 자산을 data-src → src 로 로드 (초기 전송 0)
   - GA4 cta_click 은 /assets/track.js 가 전담, 여기서는 showroom_open·language_switch 만 전송 */
(function () {
  'use strict';

  /* ---------- 0. 이벤트 추적 ---------- */
  window.dataLayer = window.dataLayer || [];
  function track(name, params) {
    var payload = Object.assign({ event: name }, params || {});
    try {
      if (typeof window.gtag === 'function') {
        window.gtag('event', name, params || {});
      } else {
        window.dataLayer.push(payload);
      }
    } catch (e) {}
  }
  window.__track = track;

  /* 현재 언어의 문구 (다국어 레이어가 없으면 한국어) */
  function T(key, fallback) {
    return typeof window.b9T === 'function' ? window.b9T(key, fallback) : fallback;
  }

  /* ---------- 1. 공통 유틸 ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function fmt(n) { return Number(n).toLocaleString('ko-KR'); }
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var ROOM_DIALOG = {
    points: 'dlg-points',
    cinema: 'dlg-cinema',
    multilang: 'dlg-multilang'
  };

  var state = { cfg: null };

  /* ---------- 2. 템플릿 적용 (config/brand-template.json) ---------- */
  function applyTemplate(cfg) {
    if (!cfg) return;
    state.cfg = cfg;

    /* 테마 토큰 */
    if (cfg.theme && cfg.theme.colors) {
      Object.keys(cfg.theme.colors).forEach(function (k) {
        document.documentElement.style.setProperty(k, cfg.theme.colors[k]);
      });
    }
    if (cfg.theme && cfg.theme.fonts) {
      document.documentElement.style.setProperty('--serif', cfg.theme.fonts.serif);
      document.documentElement.style.setProperty('--display', cfg.theme.fonts.display);
      document.documentElement.style.setProperty('--sans', cfg.theme.fonts.sans);
    }

    /* 브랜드 기본 — 번역 가능한 요소(data-i18n)는 다국어 레이어가 관리하므로 덮어쓰지 않는다 */
    if (cfg.brand) {
      var isKo = (document.documentElement.getAttribute('data-lang') || 'ko') === 'ko';
      if (isKo && cfg.brand.pageTitle) document.title = cfg.brand.pageTitle;
      var md = $('meta[name="description"]');
      if (isKo && md && cfg.brand.metaDescription) md.setAttribute('content', cfg.brand.metaDescription);
      var eyebrow = $('.hero-copy .eyebrow');
      if (eyebrow && cfg.brand.eyebrow && !eyebrow.hasAttribute('data-i18n')) eyebrow.textContent = cfg.brand.eyebrow;
      var h1 = $('#heroTitle');
      if (h1 && cfg.brand.headline && !h1.hasAttribute('data-i18n')) h1.innerHTML = cfg.brand.headline;
      var lead = $('.hero-lead');
      if (lead && cfg.brand.lead && !lead.hasAttribute('data-i18n')) lead.innerHTML = cfg.brand.lead;
      $$('.brand-word').forEach(function (im) { if (cfg.brand.name) im.alt = cfg.brand.name; });
      var fl = $('.foot-line');
      if (fl && cfg.brand.footerLine) fl.textContent = cfg.brand.footerLine;
    }

    /* 연락처 */
    if (cfg.contact) {
      var phone = $('.visit-actions a[href^="tel:"]');
      if (phone && cfg.contact.phone) { phone.textContent = cfg.contact.phone; phone.href = cfg.contact.phoneHref || phone.href; }
      $$('a[data-cta="reserve"]').forEach(function (a) { if (cfg.contact.bookingUrl) a.href = cfg.contact.bookingUrl; });
      $$('a[data-cta="map"]').forEach(function (a) { if (cfg.contact.mapUrl) a.href = cfg.contact.mapUrl; });
      $$('a[data-cta="place"]').forEach(function (a) { if (cfg.contact.placeUrl) a.href = cfg.contact.placeUrl; });
    }

    /* 접시(3접시 카드) — 사진 경로만 설정으로 교체, 번역 문구는 건드리지 않는다 */
    if (cfg.menu && cfg.menu.plating) {
      var cards = $$('.plate-card');
      cfg.menu.plating.forEach(function (p, i) {
        if (!cards[i]) return;
        var im = $('img', cards[i]);
        if (im && p.img) { im.src = p.img; if (p.ko) im.alt = p.ko; }
      });
    }

    /* 쇼룸 4방 */
    if (cfg.showrooms) initShowrooms(cfg.showrooms);

    /* 선택(optional) 홈페이지 안내 섹션 — cfg.franchise.enabled === true 일 때만 표시 */
    if (cfg.franchise) initFranchise(cfg.franchise);
  }

  /* ---------- 4. 쇼룸 카드 · 다이얼로그 ---------- */
  var POSTER_BIG = { menu3d: '3D', points: 'POINTS', cinema: 'CINEMA 7', multilang: '5개국어' };
  var POSTER_BIG_LANG = { ko: '5개국어', en: '5 Languages', ja: '5言語', zh: '5国语言', fr: '5 langues' };
  function posterBig(id) {
    if (id === 'multilang') {
      var l = window.b9Lang || document.documentElement.getAttribute('data-lang') || 'ko';
      return POSTER_BIG_LANG[l] || POSTER_BIG.multilang;
    }
    return POSTER_BIG[id];
  }
  var POSTER_SUB = {
    menu3d: 'Crème Brûlée French Toast',
    points: 'Membership Points',
    cinema: 'Seven Genres · AI Cinema',
    multilang: 'KO · EN · JA · ZH · FR'
  };

  function initShowrooms(sh) {
    var grid = document.getElementById('showroomGrid');
    if (!grid) return;
    grid.innerHTML = '';
    (sh.order || []).forEach(function (id) {
      var it = sh.items && sh.items[id];
      if (!it || it.enabled === false) return;
      var li = document.createElement('li');
      li.className = 'showroom-card';
      var tTitle = T('sr.' + id + '.t', it.title);
      var tDesc = T('sr.' + id + '.d', it.oneLine);
      var tOpen = id === 'menu3d' ? T('sr.open3d', '3D 메뉴판 열기') : T('sr.open', '열어 보기');
      var inner =
        '<span class="sc-poster sc-poster--' + id + '" aria-hidden="true">' +
          '<span class="sc-no">' + it.no + ' · ' + it.eyebrow + '</span>' +
          '<span class="sc-big">' + posterBig(id) + '</span>' +
          '<span class="sc-sub">' + POSTER_SUB[id] + '</span>' +
        '</span>' +
        '<span class="sc-meta">' +
          '<span class="sc-eyebrow">' + it.eyebrow + '</span>' +
          '<span class="sc-title">' + tTitle + '</span>' +
          '<span class="sc-desc">' + tDesc + '</span>' +
          '<span class="sc-open">' + tOpen + ' <span aria-hidden="true">→</span></span>' +
        '</span>';

      /* Room 01 (3D 메뉴) 은 모달이 아니라 실제 /menu-3d/ 전체 페이지로 직결 */
      if (id === 'menu3d') {
        var a = document.createElement('a');
        a.className = 'sc-card-btn';
        a.href = it.url || '/menu-3d/';
        a.setAttribute('data-cta', 'menu3d');
        a.setAttribute('aria-label', tTitle + ' — ' + tDesc.slice(0, 60));
        a.innerHTML = inner;
        li.appendChild(a);
      } else {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sc-card-btn';
        btn.setAttribute('data-room-open', id);
        btn.setAttribute('aria-haspopup', 'dialog');
        btn.setAttribute('aria-controls', ROOM_DIALOG[id] || '');
        btn.innerHTML = inner;
        btn.addEventListener('click', function () { openRoom(id); });
        li.appendChild(btn);
      }
      grid.appendChild(li);
    });

    if (!initShowrooms._bound) {
      initShowrooms._bound = true;
      $$('[data-room-close]').forEach(function (b) {
        b.addEventListener('click', function () {
          var d = b.closest('dialog');
          if (d) d.close();
        });
      });
      $$('dialog.room-dialog').forEach(function (d) {
        d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
      });
    }

    initCinema(sh.items.cinema);
    initMultilang(sh.items.multilang);
  }

  /* 언어 전환 시 쇼룸 카드 문구를 다시 그린다 (시네마·다국어 방은 자체 상태를 유지) */
  document.addEventListener('b9:lang', function () {
    if (state.cfg && state.cfg.showrooms) {
      var grid = document.getElementById('showroomGrid');
      var order = state.cfg.showrooms.order || [];
      if (grid) {
        grid.innerHTML = '';
        order.forEach(function (id) {
          var it = state.cfg.showrooms.items && state.cfg.showrooms.items[id];
          if (!it || it.enabled === false) return;
          var li = document.createElement('li');
          li.className = 'showroom-card';
          var tTitle = T('sr.' + id + '.t', it.title);
          var tDesc = T('sr.' + id + '.d', it.oneLine);
          var tOpen = id === 'menu3d' ? T('sr.open3d', '3D 메뉴판 열기') : T('sr.open', '열어 보기');
          var inner =
            '<span class="sc-poster sc-poster--' + id + '" aria-hidden="true">' +
              '<span class="sc-no">' + it.no + ' · ' + it.eyebrow + '</span>' +
              '<span class="sc-big">' + posterBig(id) + '</span>' +
              '<span class="sc-sub">' + POSTER_SUB[id] + '</span>' +
            '</span>' +
            '<span class="sc-meta">' +
              '<span class="sc-eyebrow">' + it.eyebrow + '</span>' +
              '<span class="sc-title">' + tTitle + '</span>' +
              '<span class="sc-desc">' + tDesc + '</span>' +
              '<span class="sc-open">' + tOpen + ' <span aria-hidden="true">→</span></span>' +
            '</span>';
          if (id === 'menu3d') {
            var a = document.createElement('a');
            a.className = 'sc-card-btn'; a.href = it.url || '/menu-3d/';
            a.setAttribute('data-cta', 'menu3d'); a.setAttribute('aria-label', tTitle + ' — ' + tDesc.slice(0, 60));
            a.innerHTML = inner; li.appendChild(a);
          } else {
            var btn = document.createElement('button');
            btn.type = 'button'; btn.className = 'sc-card-btn';
            btn.setAttribute('data-room-open', id); btn.setAttribute('aria-haspopup', 'dialog');
            btn.setAttribute('aria-controls', ROOM_DIALOG[id] || '');
            btn.innerHTML = inner;
            btn.addEventListener('click', function () { openRoom(id); });
            li.appendChild(btn);
          }
          grid.appendChild(li);
        });
      }
    }
  });

  function openRoom(id) {
    var dlg = document.getElementById(ROOM_DIALOG[id]);
    if (!dlg) return;
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    track('showroom_open', { room: id });

    if (id === 'cinema') { loadRoomImages(dlg); if (typeof cinemaSelect === 'function') cinemaSelect(cinemaSelected); }
    if (id === 'multilang') { loadRoomImages(dlg); prefetchGameLinks(dlg); }
  }

  /* ROOM 04 — 방을 여는 순간 게임 링크를 미리 받아 새 탭 전환을 빠르게 (1회만) */
  var gamePrefetchDone = false;
  function prefetchGameLinks(root) {
    if (gamePrefetchDone) return;
    gamePrefetchDone = true;
    $$('#mlGames a[href]', root).forEach(function (a) {
      var href = a.getAttribute('href');
      if (!href) return;
      var l = document.createElement('link');
      l.rel = 'prefetch';
      l.href = href;
      document.head.appendChild(l);
    });
  }

  /* 방을 열 때만 data-src → src (초기 전송 0) */
  function loadRoomImages(root) {
    $$('img[data-src]', root).forEach(function (im) {
      if (!im.getAttribute('src')) im.src = im.getAttribute('data-src');
    });
  }

  /* ---------- 4-3. AI 시네마 ---------- */
  var cinemaGenres = [], cinemaSelected = 0;
  function initCinema(item) {
    var grid = document.getElementById('cinemaGrid');
    if (!grid || !item || !item.genres) return;
    cinemaGenres = item.genres;
    grid.innerHTML = '';
    cinemaGenres.forEach(function (g, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cinema-poster' + (g.cover ? ' has-cover' : '');
      b.setAttribute('data-idx', String(i));
      b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
      b.style.setProperty('--pa', g.colors[0]);
      b.style.setProperty('--pb', g.colors[1]);
      b.style.setProperty('--pk', g.colors[2]);
      if (g.cover) {
        /* 커버 포스터 타일 — 제목·푸터는 포스터에 인쇄되어 있어 HTML은 번호·장르 배지만 겹친다 */
        b.setAttribute('aria-label', ('0' + (i + 1)) + ' · ' + g.genre + ' — ' + g.title + (g.titleEn ? ' (' + g.titleEn + ')' : '') + ' · ' + g.status);
        b.innerHTML = '<img class="cp-img" data-src="' + g.cover + '" width="720" height="1280" alt="《' + g.title + '》 포스터 — ' + g.genre + '" loading="lazy" decoding="async">' +
          '<span class="cp-no">' + ('0' + (i + 1)) + ' · ' + g.genre.split(' · ')[0] + '</span>' +
          '<span class="cp-status">' + g.status.split(' · ')[0] + '</span>';
      } else {
        b.innerHTML = '<span class="cp-no">' + ('0' + (i + 1)) + ' · ' + g.genre + '</span>' +
          '<span class="cp-title">' + g.title + '</span>' +
          '<span class="cp-en">' + g.titleEn + '</span>' +
          '<span class="cp-status">' + g.status + '</span>';
      }
      b.addEventListener('click', function () { cinemaSelect(i); });
      grid.appendChild(b);
    });
    cinemaSelect(0);
  }
  function cinemaSelect(i) {
    if (!cinemaGenres.length) return;
    cinemaSelected = i;
    var g = cinemaGenres[i];
    $$('#cinemaGrid .cinema-poster').forEach(function (b) { b.setAttribute('aria-pressed', Number(b.getAttribute('data-idx')) === i ? 'true' : 'false'); });
    var gEl = document.getElementById('cdGenre'); if (gEl) gEl.textContent = g.genre + ' · ' + g.status;
    var tEl = document.getElementById('cdTitle'); if (tEl) tEl.textContent = g.title;
    var eEl = document.getElementById('cdEn'); if (eEl) { eEl.textContent = g.titleEn || ''; eEl.hidden = !g.titleEn; }
    var lEl = document.getElementById('cdLogline'); if (lEl) lEl.textContent = g.logline;
    var cov = document.getElementById('cdCover');
    if (cov) {
      if (g.cover) {
        cov.hidden = false;
        cov.setAttribute('data-src', g.cover);
        var dlgOpen = cov.closest('dialog') && cov.closest('dialog').open;
        if (dlgOpen) cov.src = g.cover;
        cov.alt = '《' + g.title + '》 포스터';
      } else {
        cov.hidden = true;
        cov.removeAttribute('src');
      }
    }
    var link = document.getElementById('cdLink');
    if (link) {
      if (state.cfg && state.cfg.showrooms && state.cfg.showrooms.items && state.cfg.showrooms.items.cinema) {
        link.href = state.cfg.showrooms.items.cinema.screenerUrl || link.href;
      }
      link.textContent = g.status.indexOf('공개 중') === 0 ? '공식 스크리너에서 예고편 보기 ↗' : 'AI 시네마 라인업 보기 ↗';
    }
  }

  /* ---------- 4-4. 다국어 QR · 미니게임 ---------- */
  function initMultilang(item) {
    var chips = document.getElementById('mlChips');
    var games = document.getElementById('mlGames');
    if (!chips || !item) return;
    chips.innerHTML = '';
    (item.languages || []).forEach(function (code, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ml-chip';
      b.setAttribute('role', 'tab');
      b.setAttribute('data-lang', code);
      b.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      b.textContent = (item.labels && item.labels[code]) || code.toUpperCase();
      b.addEventListener('click', function () { setLang(code, false); });
      chips.appendChild(b);
    });
    function setLang(code, silent) {
      var s = item.sample && item.sample[code];
      if (!s) return;
      $$('.ml-chip', chips).forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-lang') === code ? 'true' : 'false'); });
      var m = { mlTag: s.tag, mlName: s.name, mlDesc: s.desc, mlPrice: s.price, mlCta: s.cta };
      Object.keys(m).forEach(function (id) { var e = document.getElementById(id); if (e) e.textContent = m[id]; });
      if (!silent) track('language_switch', { lang: code });
    }
    setLang((item.languages && item.languages[0]) || 'ko', true);

    if (games && item.games) {
      games.innerHTML = '';
      item.games.forEach(function (g) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = g.href; a.target = '_blank'; a.rel = 'noopener';
        a.setAttribute('data-cta', 'game-' + g.id);
        a.addEventListener('click', function () {
          a.classList.add('is-opening');
          window.setTimeout(function () { a.classList.remove('is-opening'); }, 3000);
        });
        var im = document.createElement('img');
        im.setAttribute('data-src', g.img); im.width = 40; im.height = 40; im.alt = g.title + ' 캐릭터';
        var sp = document.createElement('span');
        sp.innerHTML = '<b>' + g.title + '</b><span>' + g.sub + '</span>';
        a.appendChild(im); a.appendChild(sp);
        li.appendChild(a); games.appendChild(li);
      });
    }
  }

  /* ---------- 5. 선택 홈페이지 안내 섹션 (기본 숨김 · cfg.franchise.enabled=false) ---------- */
  function initFranchise(fr) {
    var sec = document.getElementById('franchise');
    if (!sec) return;
    if (fr.enabled === false) { sec.hidden = true; return; }
    sec.hidden = false;
  }

  /* =========================================================
     ae94fe8 기능 복원 모듈 (모바일 내비 · 리빌 · POUR · 영업시간 · BGM · 프렌즈 · 눈)
     ========================================================= */

  /* ---------- header on scroll ---------- */
  var header = document.querySelector('.site-head');
  var onScroll = function () {
    if (!header) return;
    if (window.scrollY > 8) header.classList.add('scrolled');
    else header.classList.remove('scrolled');
  };
  if (header) { onScroll(); window.addEventListener('scroll', onScroll, { passive: true }); }

  /* ---------- mobile nav ---------- */
  var toggle = document.getElementById('menuToggle');
  var nav = document.getElementById('nav');
  if (toggle && nav) {
    var closeNav = function () {
      nav.classList.remove('open');
      document.body.classList.remove('nav-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', T('a11y.navOpen', '메뉴 열기'));
    };
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      document.body.classList.toggle('nav-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? T('a11y.navClose', '메뉴 닫기') : T('a11y.navOpen', '메뉴 열기'));
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeNav();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeNav();
    });
    document.addEventListener('click', function (e) {
      if (!nav.classList.contains('open')) return;
      if (nav.contains(e.target) || toggle.contains(e.target)) return;
      closeNav();
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1080) closeNav();
    });
  }

  /* ---------- 프렌즈 무료 다운로드 (GA4) ---------- */
  document.addEventListener('click', function (e) {
    var link = e.target && e.target.closest ? e.target.closest('a[data-download-item]') : null;
    if (!link) return;
    var payload = {
      item: link.getAttribute('data-download-item'),
      file: link.getAttribute('href'),
      file_type: link.getAttribute('download') || undefined
    };
    if (typeof window.b9track === 'function') window.b9track('character_download', payload);
    else if (typeof window.gtag === 'function') window.gtag('event', 'character_download', payload);
  });

  /* ---------- reveal on scroll (같은 그룹 안에서 차례로) ---------- */
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) {
      var idx = 0;
      var group = el.parentElement;
      if (group) {
        for (var i = 0; i < group.children.length; i++) {
          if (group.children[i] === el) break;
          if (group.children[i].classList && group.children[i].classList.contains('reveal')) idx++;
        }
      }
      el.style.transitionDelay = (Math.min(idx, 5) * 70) + 'ms';
      io.observe(el);
    });
  } else {
    items.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- scroll motion: POUR 포토 스토리 + 패럴랙스 ---------- */
  (function scrollMotion() {
    var section = document.getElementById('pour');
    var stage = document.getElementById('pourStage');
    if (!section || !stage) return;

    var reduceQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var reduced = !!(reduceQ && reduceQ.matches);
    var stepEls = Array.prototype.slice.call(section.querySelectorAll('.pour-step'));
    var shotEls = Array.prototype.slice.call(section.querySelectorAll('.pour-shot'));
    var capEls = Array.prototype.slice.call(section.querySelectorAll('.pour-cap'));
    var stepLabel = document.getElementById('pourStepLabel');

    /* [선택자, 깊이] — transform/opacity만 사용 */
    var PARALLAX = [
      ['.story-photo img', -12],
      ['.news-photo img', 14],
      ['.g-item img', -8]
    ];

    var nodes = [];
    var lastP = -1;
    var lastY = -1;
    var lastStep = -1;
    var raf = 0;

    function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }

    function paint(p) {
      if (Math.abs(p - lastP) < 0.0006) return;
      lastP = p;
      section.style.setProperty('--p', p.toFixed(4));

      var step = p < 0.34 ? 0 : (p < 0.67 ? 1 : 2);
      if (step !== lastStep) {
        lastStep = step;
        for (var i = 0; i < stepEls.length; i++) {
          var on = i === step;
          stepEls[i].classList.toggle('is-active', on);
          stepEls[i].classList.toggle('is-past', i < step);
          if (on) stepEls[i].setAttribute('aria-current', 'step');
          else stepEls[i].removeAttribute('aria-current');
          if (shotEls[i]) shotEls[i].classList.toggle('is-active', on);
          if (capEls[i]) capEls[i].classList.toggle('is-active', on);
        }
        if (stepLabel) stepLabel.textContent = 'STEP 0' + (step + 1);
      }
    }

    function paintParallax(y) {
      if (reduced || !nodes.length) return;
      var vh = window.innerHeight;
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        var top = n.center - n.h / 2;
        var prog = (y + vh - top) / (vh + n.h);
        prog = prog < 0 ? 0 : (prog > 1 ? 1 : prog);
        var d = (prog - 0.5) * 2 * n.max;
        n.el.style.setProperty('--py', d.toFixed(2) + 'px');
      }
    }

    function frame() {
      raf = 0;
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      if (y !== lastY) {
        lastY = y;
        paintParallax(y);
      }
      if (reduced) { paint(0.2); return; }
      var vh = window.innerHeight || document.documentElement.clientHeight;
      var r = stage.getBoundingClientRect();
      paint(clamp01((vh * 0.88 - r.top) / (r.height + vh * 0.38)));
    }

    function measure() {
      var top = window.pageYOffset || document.documentElement.scrollTop || 0;
      nodes = [];
      for (var c = 0; c < PARALLAX.length; c++) {
        var list = document.querySelectorAll(PARALLAX[c][0]);
        for (var i = 0; i < list.length; i++) {
          var r = list[i].getBoundingClientRect();
          nodes.push({
            el: list[i],
            center: r.top + top + r.height / 2,
            h: Math.max(1, r.height),
            max: PARALLAX[c][1]
          });
        }
      }
      lastY = -1;
      lastP = -1;
      frame();
    }

    window.addEventListener('scroll', function () {
      if (raf) return;
      raf = window.requestAnimationFrame(frame);
    }, { passive: true });

    var rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(measure, 150);
    });
    window.addEventListener('load', measure);
    setTimeout(measure, 400);
    setTimeout(measure, 2200);

    if (reduced) paint(0.2);

    if (reduceQ && reduceQ.addEventListener) {
      reduceQ.addEventListener('change', function () {
        reduced = reduceQ.matches;
        lastY = -1;
        lastP = -1;
        if (reduced) {
          paint(0.2);
          nodes.forEach(function (n) { n.el.style.removeProperty('--py'); });
        } else {
          measure();
        }
      });
    }
  })();

  /* ---------- today hours (Asia/Seoul) ---------- */
  var HOURS = {
    0: [600, 1260], 1: [600, 1260], 2: [600, 960], 3: [600, 1260],
    4: [600, 1260], 5: [600, 1260], 6: [600, 1260]
  };

  function seoulNow() {
    var parts;
    try {
      parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Seoul', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false
      }).formatToParts(new Date());
    } catch (e) { return null; }
    var map = {};
    parts.forEach(function (p) { map[p.type] = p.value; });
    var days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    var day = days[map.weekday];
    var hour = parseInt(map.hour, 10) % 24;
    var minute = parseInt(map.minute, 10);
    if (isNaN(day) || isNaN(hour) || isNaN(minute)) return null;
    return { day: day, minutes: hour * 60 + minute };
  }

  function hfmt(mins) {
    var h = Math.floor(mins / 60), m = mins % 60;
    return h + ':' + (m < 10 ? '0' + m : m);
  }

  var now = seoulNow();
  if (now) {
    var rows = document.querySelectorAll('#hoursTable tr[data-day]');
    rows.forEach(function (row) {
      if (parseInt(row.getAttribute('data-day'), 10) === now.day) row.classList.add('today');
    });

    var stateEl = document.getElementById('openState');
    if (stateEl) {
      var range = HOURS[now.day];
      var open = range[0], close = range[1];
      var st, data;
      if (now.minutes < open) {
        st = 'closed'; data = { when: 'before', open: hfmt(open), close: hfmt(close) };
      } else if (now.minutes < close) {
        st = 'open'; data = { open: hfmt(open), close: hfmt(close), left: close - now.minutes };
      } else {
        st = 'closed'; data = { when: 'after', open: hfmt(open), close: hfmt(close) };
      }
      stateEl.setAttribute('data-state', st === 'open' ? 'open' : 'closed');
      if (typeof window.b9SetOpenState === 'function') {
        window.b9SetOpenState(st, data);
      } else if (st === 'open') {
        stateEl.textContent = data.left <= 60 ? '곧 마감 · ' + data.close + '까지' : '지금 영업 중';
      } else if (data.when === 'before') {
        stateEl.textContent = data.open + ' 오픈';
      } else {
        stateEl.textContent = '오늘 영업 종료';
      }
    }
  }

  /* ---------- 카페 BGM (기본 OFF · 버튼을 누를 때만 파일 로드·재생) ---------- */
  (function bgm() {
    var audio = document.getElementById('bgmAudio');
    var btn = document.getElementById('bgmToggle');
    if (!audio || !btn) return;

    var headerActions = document.querySelector('.header-actions');
    var floatBox = btn.parentNode;
    var mobileQ = window.matchMedia ? window.matchMedia('(max-width: 1080px)') : null;
    var placeBgm = function () {
      if (!headerActions || !floatBox) return;
      var mobile = !!(mobileQ && mobileQ.matches);
      if (mobile) {
        if (btn.parentNode !== headerActions) headerActions.insertBefore(btn, headerActions.firstElementChild);
        btn.classList.add('bgm-toggle--header');
      } else {
        if (btn.parentNode !== floatBox) floatBox.appendChild(btn);
        btn.classList.remove('bgm-toggle--header');
      }
    };
    placeBgm();
    if (mobileQ) {
      if (mobileQ.addEventListener) mobileQ.addEventListener('change', placeBgm);
      else if (mobileQ.addListener) mobileQ.addListener(placeBgm);
    }

    var VOL = 0.28;
    var FADE_MS = 900;
    var stateEl = btn.querySelector('.bgm-txt b');
    var fadeTimer = null;
    var status = 'off';
    var askedOff = false;
    var KEY = 'b9-bgm-off';
    var gainCtx = null;
    var gainNode = null;

    audio.loop = true;
    try { askedOff = localStorage.getItem(KEY) === '1'; } catch (e) {}

    function volumeSettable() {
      var before = audio.volume;
      audio.volume = 0.5;
      var ok = Math.abs(audio.volume - 0.5) < 0.05;
      audio.volume = before;
      return ok;
    }
    var useGain = !volumeSettable();

    function initGain() {
      if (gainCtx && gainNode) return true;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        gainCtx = new AC();
        gainNode = gainCtx.createGain();
        gainNode.gain.value = 0;
        gainCtx.createMediaElementSource(audio).connect(gainNode);
        gainNode.connect(gainCtx.destination);
        return true;
      } catch (e) { gainCtx = null; gainNode = null; return false; }
    }

    function gainReady() {
      if (!useGain) return false;
      if (!initGain()) { useGain = false; return false; }
      if (gainCtx.state === 'suspended' && gainCtx.resume) {
        try { gainCtx.resume(); } catch (e) {}
      }
      if (gainCtx.state === 'running') return true;
      try { gainNode.gain.value = 1; } catch (e) {}
      return false;
    }

    function stopFade() { if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; } }

    function quietStart() {
      stopFade();
      if (gainReady()) {
        gainNode.gain.cancelScheduledValues(gainCtx.currentTime);
        gainNode.gain.setValueAtTime(0, gainCtx.currentTime);
        audio.volume = 1;
        return;
      }
      audio.volume = 0;
    }

    function fadeTo(target, done) {
      stopFade();
      if (gainReady()) {
        var t = gainCtx.currentTime;
        gainNode.gain.cancelScheduledValues(t);
        gainNode.gain.setValueAtTime(gainNode.gain.value, t);
        gainNode.gain.linearRampToValueAtTime(target, t + FADE_MS / 1000);
        audio.volume = 1;
        if (done) window.setTimeout(done, FADE_MS + 80);
        return;
      }
      var step = 40;
      var from = audio.volume;
      var diff = target - from;
      if (!diff) { if (done) done(); return; }
      var ticks = Math.max(1, Math.round(FADE_MS / step));
      var i = 0;
      fadeTimer = setInterval(function () {
        i++;
        audio.volume = Math.min(1, Math.max(0, from + diff * (i / ticks)));
        if (i >= ticks) {
          stopFade();
          audio.volume = Math.min(1, Math.max(0, target));
          if (done) done();
        }
      }, step);
    }

    function fire(st, how) {
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'bgm_toggle', { state: st ? 'on' : 'off', method: how || 'click' });
      }
    }

    function paint(st) {
      status = st;
      var isOn = st === 'on';
      var pending = st === 'pending';
      btn.classList.toggle('is-on', isOn);
      btn.classList.toggle('is-pending', pending);
      btn.setAttribute('data-state', st);
      btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
      var label = isOn ? T('a11y.bgmOff', '카페 BGM 끄기')
        : pending ? T('a11y.bgmPending', 'BGM 켜기 — 화면을 터치하면 재생돼요')
        : T('a11y.bgmOn', '카페 BGM 켜기');
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
      if (stateEl) stateEl.textContent = isOn ? 'ON' : 'OFF';
    }

    function ensureSrc() {
      if (!audio.getAttribute('src')) {
        var ds = audio.getAttribute('data-src');
        if (ds) { audio.setAttribute('src', ds); try { audio.load(); } catch (e) {} }
      }
    }

    function playAudible(how) {
      if (askedOff) return Promise.resolve(false);
      ensureSrc();
      audio.muted = false;
      quietStart();
      var p = null;
      try { p = audio.play(); } catch (e) {}
      if (p && typeof p.then === 'function') {
        return p.then(function () {
          if (askedOff) { try { audio.pause(); } catch (e) {} return false; }
          fadeTo(VOL);
          paint('on');
          fire(true, how || 'click');
          return true;
        }).catch(function () { return false; });
      }
      fadeTo(VOL);
      paint('on');
      fire(true, how || 'click');
      return Promise.resolve(true);
    }

    function turnOff() {
      askedOff = true;
      try { localStorage.setItem(KEY, '1'); } catch (e) {}
      paint('off');
      fire(false, 'click');
      fadeTo(0, function () {
        audio.pause();
        try { audio.currentTime = 0; } catch (e) {}
      });
    }

    function turnOn() {
      askedOff = false;
      try { localStorage.removeItem(KEY); } catch (e) {}
      playAudible('click');
    }

    btn.addEventListener('click', function () {
      if (status === 'on') turnOff(); else turnOn();
    });

    function syncFromAudio() {
      var audible = !audio.paused && !audio.muted;
      if (audible) { if (status !== 'on') paint('on'); return; }
      if (!audio.paused && audio.muted) { if (status !== 'pending') paint('pending'); return; }
      if (audio.paused && status === 'on') paint('off');
    }
    audio.addEventListener('play', syncFromAudio);
    audio.addEventListener('playing', syncFromAudio);
    audio.addEventListener('pause', syncFromAudio);
    audio.addEventListener('volumechange', syncFromAudio);

    /* 기본 OFF — 방문자가 BGM 버튼을 누를 때만 불러와 재생한다 */
    paint('off');
    audio.pause();
    try { audio.muted = false; } catch (e) {}

    window.addEventListener('pagehide', function () { stopFade(); }, { once: true });
  })();

  /* ---------- 맨 위로 ---------- */
  (function toTop() {
    var btn = document.getElementById('toTop');
    if (!btn) return;
    var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var sync = function () { btn.classList.toggle('show', window.scrollY > 600); };
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    btn.addEventListener('click', function () {
      var smooth = !(reduce && reduce.matches);
      window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
    });
  })();

  /* ---------- 언어가 바뀌면 동적 라벨을 다시 그린다 ---------- */
  document.addEventListener('b9:lang', function () {
    if (toggle && nav) {
      var open = nav.classList.contains('open');
      toggle.setAttribute('aria-label', open ? T('a11y.navClose', '메뉴 닫기') : T('a11y.navOpen', '메뉴 열기'));
    }
    var bgmBtn = document.getElementById('bgmToggle');
    if (bgmBtn) {
      var bgmState = bgmBtn.getAttribute('data-state') || (bgmBtn.classList.contains('is-on') ? 'on' : 'off');
      var bgmLbl = bgmState === 'on' ? T('a11y.bgmOff', '카페 BGM 끄기')
        : bgmState === 'pending' ? T('a11y.bgmPending', 'BGM 켜기 — 화면을 터치하면 재생돼요')
        : T('a11y.bgmOn', '카페 BGM 켜기');
      bgmBtn.setAttribute('aria-label', bgmLbl);
      bgmBtn.setAttribute('title', bgmLbl);
    }
  });

  /* ---------- year ---------- */
  var yearEl = document.querySelector('.footer-bottom p');
  if (yearEl) {
    var y = new Date().getFullYear();
    yearEl.textContent = '© ' + y + ' BRUNCH NINE. All rights reserved.';
  }

  /* ---------- friends: base / christmas character switch ---------- */
  var friendsGrid = document.getElementById('friendsGrid');
  if (friendsGrid) {
    var seasonBtns = Array.prototype.slice.call(document.querySelectorAll('.season-switch button'));
    seasonBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        friendsGrid.setAttribute('data-season', btn.getAttribute('data-set'));
        seasonBtns.forEach(function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
      });
    });
  }

  /* ---------- 3D 모션 루프: 클릭할 때만 불러와 재생 ---------- */
  (function figMotion() {
    var btns = Array.prototype.slice.call(document.querySelectorAll('[data-fig-play]'));
    btns.forEach(function (btn) {
      var card = btn.closest ? btn.closest('.fig-card') : null;
      var video = card ? card.querySelector('video[data-src]') : null;
      if (!video) return;
      var busy = false;

      function paint(playing) {
        card.classList.toggle('is-playing', playing);
        btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
        var nm = btn.getAttribute('data-fig-name') || '3D 캐릭터';
        btn.setAttribute('aria-label', playing ? nm + ' 일시정지' : nm + ' 재생');
      }

      function play() {
        if (busy) return;
        busy = true;
        if (!video.getAttribute('src')) {
          video.setAttribute('src', video.getAttribute('data-src'));
          video.load();
        }
        video.muted = true;
        var p = null;
        try { p = video.play(); } catch (e) {}
        if (p && p.catch) p.catch(function () { paint(false); });
        setTimeout(function () { busy = false; }, 600);
      }

      btn.addEventListener('click', function (e) {
        e.preventDefault();
        if (video.paused) play(); else video.pause();
      });
      video.addEventListener('click', function () {
        if (video.paused) play(); else video.pause();
      });
      video.addEventListener('play', function () { paint(true); if (typeof window.b9track === 'function') window.b9track('motion_play', { item: btn.getAttribute('data-fig-name') || '' }); });
      video.addEventListener('pause', function () { paint(false); });
      paint(false);
    });
  })();

  /* ---------- holiday snowfall (canvas, light) ---------- */
  (function snow() {
    var canvas = document.getElementById('snowfall');
    if (!canvas || !canvas.getContext) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduce && reduce.matches) { canvas.style.display = 'none'; return; }

    var ctx = canvas.getContext('2d');
    var flakes = [];
    var w = 0, h = 0, raf = null, active = true;

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }
    function seed() {
      var count = Math.round(Math.min(58, Math.max(18, w / 24)));
      flakes = [];
      for (var i = 0; i < count; i++) {
        flakes.push({
          x: Math.random() * w, y: Math.random() * h,
          r: 1 + Math.random() * 2.1, vy: 0.22 + Math.random() * 0.5,
          vx: -0.16 + Math.random() * 0.32, sway: Math.random() * Math.PI * 2,
          swaySpeed: 0.004 + Math.random() * 0.007, a: 0.22 + Math.random() * 0.45,
          gold: Math.random() < 0.2
        });
      }
    }
    function frame() {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.sway += f.swaySpeed;
        f.x += f.vx + Math.sin(f.sway) * 0.32;
        f.y += f.vy;
        if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w; }
        if (f.x < -8) f.x = w + 8;
        if (f.x > w + 8) f.x = -8;
        ctx.beginPath();
        ctx.fillStyle = f.gold
          ? 'rgba(199,154,63,' + (f.a * 0.8).toFixed(2) + ')'
          : 'rgba(255,255,255,' + f.a.toFixed(2) + ')';
        ctx.shadowColor = 'rgba(120,104,82,.28)';
        ctx.shadowBlur = 2.5;
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (active) raf = window.requestAnimationFrame(frame); else raf = null;
    }
    function start() { if (raf) return; active = true; raf = window.requestAnimationFrame(frame); }
    function stop() { active = false; if (raf) { window.cancelAnimationFrame(raf); raf = null; } }

    resize(); start();
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 180); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
  })();

  /* ---------- 6. 부트 ---------- */
  function boot() {
    fetch('config/brand-template.json', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('config ' + r.status); return r.json(); })
      .then(function (cfg) { applyTemplate(cfg); window.__brandTemplate = cfg; })
      .catch(function (err) {
        console.warn('[brand-template] config/brand-template.json 을 불러오지 못했습니다:', err.message);
        fallback();
      });
  }

  function fallback() {
    var fb = {
      showrooms: {
        order: ['menu3d', 'points', 'cinema', 'multilang'],
        items: {
          menu3d: { enabled: true, no: '01', eyebrow: '3D Menu', title: '3D 메뉴판', oneLine: '대표 메뉴 3종을 기울이고 돌려 보는 3D 디지털 메뉴판 전체 페이지로 이동합니다.', url: '/menu-3d/' },
          points: { enabled: true, no: '02', eyebrow: 'Membership Points', title: '멤버십 적립', oneLine: '방문할수록 쌓이는 브런치나인 포인트 — 내 적립금을 바로 조회해 보세요.' },
          cinema: { enabled: true, no: '03', eyebrow: 'AI Cinema', title: 'AI 시네마', oneLine: '브런치나인이 만든 AI 단편 — 일곱 장르 상영관.' },
          multilang: { enabled: true, no: '04', eyebrow: '5 Languages · QR · Games', title: '5개국어 QR · 미니게임', oneLine: 'KO·EN·JA·ZH·FR 즉시 전환과 매장 미니게임 한 벌.' }
        }
      }
    };
    initShowrooms(fb.showrooms);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
