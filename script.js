/* BRUNCH NINE · Champagne Editorial + Showrooms (brunch9.kr)
   - 설정은 config/brand-template.json 하나로 분리 (상호·컬러·메뉴·연락처·쇼룸 ON/OFF)
   - 쇼룸 자산(3D·시네마 커버·게임 이미지)은 방을 열 때만 data-src → src 로 로드 (초기 전송 0)
   - GA4 이벤트: cta_click · showroom_open — gtag 있으면 gtag('event')로 1회 전송(중복 전송 방지),
     없으면 dataLayer에 직접 push */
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

  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-cta]') : null;
    if (!el) return;
    var a = el.closest('a');
    track('cta_click', {
      cta: el.getAttribute('data-cta') || 'unknown',
      label: (el.textContent || '').trim().slice(0, 60),
      link_url: a ? a.href : '',
      target: a ? (a.getAttribute('target') || '_self') : ''
    });
  });

  /* ---------- 1. 공통 유틸 ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function fmt(n) { return Number(n).toLocaleString('ko-KR'); }
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var ROOM_DIALOG = {
    menu3d: 'dlg-menu3d',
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

    /* 브랜드 기본 */
    if (cfg.brand) {
      if (cfg.brand.pageTitle) document.title = cfg.brand.pageTitle;
      var md = $('meta[name="description"]');
      if (md && cfg.brand.metaDescription) md.setAttribute('content', cfg.brand.metaDescription);
      var eyebrow = $('.hero-copy .eyebrow');
      if (eyebrow && cfg.brand.eyebrow) eyebrow.textContent = cfg.brand.eyebrow;
      var h1 = $('#heroTitle');
      if (h1 && cfg.brand.headline) h1.innerHTML = cfg.brand.headline;
      var lead = $('.hero-lead');
      if (lead && cfg.brand.lead) lead.innerHTML = cfg.brand.lead;
      $$('.brand-word').forEach(function (im) { if (cfg.brand.name) im.alt = cfg.brand.name; });
      var fl = $('.foot-line');
      if (fl && cfg.brand.footerLine) fl.textContent = cfg.brand.footerLine;
      var fc = $('.foot-copy');
      if (fc && cfg.brand.copyright) fc.textContent = cfg.brand.copyright;
    }

    /* 신뢰 띠 (리뷰 수 실측 반영) */
    if (cfg.trust) {
      var tr = $('.hero-trust');
      if (tr) {
        tr.innerHTML = '<b>' + cfg.trust.rating + '★</b> ' + cfg.trust.reviewLabel + ' ' + cfg.trust.reviewCount +
          ' <i aria-hidden="true"></i> ' + cfg.trust.open + ' <i aria-hidden="true"></i> ' + cfg.trust.parking;
      }
    }

    /* 연락처·영업시간 */
    if (cfg.contact) {
      var addr = $('.visit-addr');
      if (addr && cfg.contact.address) addr.innerHTML = cfg.contact.address;
      var phone = $('.visit-actions a[href^="tel:"]');
      if (phone && cfg.contact.phone) { phone.textContent = cfg.contact.phone; phone.href = cfg.contact.phoneHref || phone.href; }
      $$('a[data-cta="reserve"]').forEach(function (a) { if (cfg.contact.bookingUrl) a.href = cfg.contact.bookingUrl; });
      $$('a[data-cta="map"]').forEach(function (a) { if (cfg.contact.mapUrl) a.href = cfg.contact.mapUrl; });
      $$('a[data-cta="place"]').forEach(function (a) { if (cfg.contact.placeUrl) a.href = cfg.contact.placeUrl; });
    }
    if (cfg.hours) {
      var dl = $('.visit-hours');
      if (dl) {
        dl.innerHTML = '';
        cfg.hours.forEach(function (h) {
          var row = document.createElement('div');
          var dt = document.createElement('dt'); dt.textContent = h.label;
          var dd = document.createElement('dd');
          dd.innerHTML = h.value + (h.note ? ' <span>' + h.note + '</span>' : '');
          row.appendChild(dt); row.appendChild(dd); dl.appendChild(row);
        });
      }
    }

    /* 접시(3접시 카드) */
    if (cfg.menu && cfg.menu.plating) {
      var cards = $$('.plate-card');
      cfg.menu.plating.forEach(function (p, i) {
        if (!cards[i]) return;
        var im = $('img', cards[i]); var h3 = $('h3', cards[i]); var pr = $('.plate-meta p span', cards[i]);
        if (im) { im.src = p.img; im.alt = p.ko; }
        if (h3) h3.textContent = p.ko;
        if (pr) pr.textContent = p.price;
      });
    }

    /* 오늘의 다섯 접시 */
    if (cfg.menu && cfg.menu.plates) initTaste(cfg.menu.plates);

    /* 쇼룸 4방 */
    if (cfg.showrooms) initShowrooms(cfg.showrooms);

    /* 분양 섹션 */
    if (cfg.franchise) initFranchise(cfg.franchise);
  }

  /* ---------- 3. 오늘의 다섯 접시 ---------- */
  function initTaste(list) {
    var section = document.querySelector('.taste');
    var sw = document.getElementById('tSwitch');
    var img = document.getElementById('tImg');
    if (!section || !sw || !img) return;

    var plates = list.map(function (p) {
      return {
        en: p.en, ko: p.ko, desc: p.desc, price: p.price, set: p.set,
        img: p.img, thumb: p.thumb,
        a: p.toneA || p.a, b: p.toneB || p.b, ink: p.toneInk || p.ink
      };
    });
    var el = {
      count: document.getElementById('tCount'),
      en: document.getElementById('tNameEn'),
      ko: document.getElementById('tNameKo'),
      desc: document.getElementById('tDesc'),
      price: document.getElementById('tPrice'),
      set: document.getElementById('tSet')
    };
    var cur = 0;

    sw.innerHTML = '';
    plates.forEach(function (p, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      b.setAttribute('aria-label', p.ko);
      var im = document.createElement('img');
      im.src = p.thumb; im.width = 40; im.height = 40; im.alt = p.ko + ' 썸네일';
      var sp = document.createElement('span'); sp.className = 'ts-name'; sp.textContent = p.ko;
      b.appendChild(im); b.appendChild(sp);
      b.addEventListener('click', function () { go(i); });
      sw.appendChild(b);
    });

    function pad(n) { return (n < 9 ? '0' : '') + (n + 1); }
    function paint(i) {
      var p = plates[i];
      el.count.textContent = pad(i);
      el.en.textContent = p.en;
      el.ko.textContent = p.ko;
      el.desc.textContent = p.desc;
      el.price.textContent = p.price;
      el.set.textContent = p.set;
      section.style.setProperty('--tone-a', p.a);
      section.style.setProperty('--tone-b', p.b);
      section.style.setProperty('--tone-ink', p.ink);
      section.setAttribute('data-tone', String(i + 1));
      Array.prototype.forEach.call(sw.children, function (b, k) {
        b.setAttribute('aria-selected', k === i ? 'true' : 'false');
        b.tabIndex = k === i ? 0 : -1;
      });
    }
    function go(i) {
      if (i === cur || i < 0 || i >= plates.length) return;
      cur = i;
      var p = plates[i];
      if (reduceMotion) { img.src = p.img; img.alt = p.ko; paint(i); return; }
      img.classList.add('is-swap');
      setTimeout(function () {
        img.src = p.img; img.alt = p.ko; paint(i);
        requestAnimationFrame(function () { requestAnimationFrame(function () { img.classList.remove('is-swap'); }); });
      }, 220);
    }
    sw.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); var n = (cur + 1) % plates.length; go(n); sw.children[n].focus(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); var q = (cur - 1 + plates.length) % plates.length; go(q); sw.children[q].focus(); }
    });
    paint(0);
  }

  /* ---------- 4. 쇼룸 카드 · 다이얼로그 ---------- */
  var POSTER_BIG = { menu3d: '3D', points: '信標', cinema: 'CINEMA 7', multilang: '5 LANG' };
  var POSTER_SUB = {
    menu3d: 'Crème Brûlée French Toast',
    points: 'Sinpyo Points',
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
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sc-card-btn';
      btn.setAttribute('data-room-open', id);
      btn.setAttribute('aria-haspopup', 'dialog');
      btn.setAttribute('aria-controls', ROOM_DIALOG[id] || '');
      btn.innerHTML =
        '<span class="sc-poster sc-poster--' + id + '" aria-hidden="true">' +
          '<span class="sc-no">' + it.no + ' · ' + it.eyebrow + '</span>' +
          '<span class="sc-big">' + POSTER_BIG[id] + '</span>' +
          '<span class="sc-sub">' + POSTER_SUB[id] + '</span>' +
        '</span>' +
        '<span class="sc-meta">' +
          '<span class="sc-eyebrow">' + it.eyebrow + '</span>' +
          '<span class="sc-title">' + it.title + '</span>' +
          '<span class="sc-desc">' + it.oneLine + '</span>' +
          '<span class="sc-open">열어 보기 <span aria-hidden="true">→</span></span>' +
        '</span>';
      btn.addEventListener('click', function () { openRoom(id); });
      li.appendChild(btn);
      grid.appendChild(li);
    });

    $$('[data-room-close]').forEach(function (b) {
      b.addEventListener('click', function () {
        var d = b.closest('dialog');
        if (d) d.close();
      });
    });
    $$('dialog.room-dialog').forEach(function (d) {
      d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    });

    initRoom3D(sh.items.menu3d);
    initPoints(sh.items.points);
    initCinema(sh.items.cinema);
    initMultilang(sh.items.multilang);
  }

  function openRoom(id) {
    var dlg = document.getElementById(ROOM_DIALOG[id]);
    if (!dlg) return;
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    track('showroom_open', { room: id });

    if (id === 'menu3d') loadRoomImages(dlg);
    if (id === 'cinema') { loadRoomImages(dlg); if (typeof cinemaSelect === 'function') cinemaSelect(cinemaSelected); }
    if (id === 'multilang') loadRoomImages(dlg);
  }

  /* 방을 열 때만 data-src → src (초기 전송 0) */
  function loadRoomImages(root) {
    $$('img[data-src]', root).forEach(function (im) {
      if (!im.getAttribute('src')) im.src = im.getAttribute('data-src');
    });
  }

  /* ---------- 4-1. 3D 메뉴판 ---------- */
  function initRoom3D(item) {
    var dlg = document.getElementById('dlg-menu3d');
    var stage = document.getElementById('stage3d');
    var plate = document.getElementById('stage3dPlate');
    var btn = document.getElementById('btn3dPlay');
    var hint = document.getElementById('stage3dHint');
    if (!dlg || !stage || !plate || !btn) return;

    if (item && item.dish) {
      plate.setAttribute('data-src', item.dish.plate);
      plate.alt = item.dish.ko + ' 3D 메뉴판 접시';
      var sh = document.getElementById('stage3dShadow');
      if (sh) sh.setAttribute('data-src', item.dish.shadow);
    }

    var playing = false;
    function setPlaying(on) {
      playing = on;
      stage.classList.toggle('is-playing', on);
      btn.textContent = on ? (item && item.triggerPause ? item.triggerPause : '일시정지') : (item && item.trigger ? item.trigger : '▶ 3D 보기');
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (hint) hint.textContent = on ? '기울이며 돌려 보는 중 — 접시를 끌어 회전할 수 있어요.' : '대표 한 접시 · 누르면 기울이며 돌려 볼 수 있습니다.';
      if (!on) { plate.style.animation = ''; plate.style.transform = ''; }
    }
    btn.addEventListener('click', function () { setPlaying(!playing); });

    /* 드래그로 회전 */
    var dragging = false, sx = 0, sy = 0;
    stage.addEventListener('pointerdown', function (e) {
      if (!plate.getAttribute('src')) return;
      dragging = true; sx = e.clientX; sy = e.clientY;
      plate.style.animation = 'none';
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    });
    stage.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var ry = Math.max(-24, Math.min(24, (e.clientX - sx) * 0.3));
      var rx = Math.max(-18, Math.min(18, -(e.clientY - sy) * 0.22));
      plate.style.transform = 'rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) translateZ(14px)';
    });
    function endDrag() { dragging = false; }
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
  }

  /* ---------- 4-2. 신표(Sinpyo) 적립 쇼룸 ---------- */
  function initPoints(item) {
    var card = document.getElementById('pdCard');
    if (!card) return;
    var rules = (item && item.rules) || { cardRate: 0.01, cashRate: 0.02, minRedeem: 3000, startBalance: 2400, demoAmounts: [5000, 10000, 20000] };
    var bal = document.getElementById('pdBalance');
    var bar = document.getElementById('pdBar');
    var barWrap = document.getElementById('pdBarWrap');
    var need = document.getElementById('pdNeed');
    var hint = document.getElementById('pdHint');
    var msg = document.getElementById('pdMsg');
    var tabs = $$('.pd-tab', card);
    var amts = $$('.pd-amt', card);
    var btnEarn = document.getElementById('pdEarn');
    var btnReset = document.getElementById('pdReset');

    var st = { balance: rules.startBalance, mode: 'card', amount: 10000 };

    function ratePct() { return st.mode === 'card' ? Math.round(rules.cardRate * 100) : Math.round(rules.cashRate * 100); }
    function preview() { return Math.round(st.amount * (st.mode === 'card' ? rules.cardRate : rules.cashRate)); }

    function render() {
      bal.textContent = fmt(st.balance);
      var pct = Math.min(100, (st.balance / rules.minRedeem) * 100);
      bar.style.width = pct.toFixed(1) + '%';
      if (barWrap) barWrap.setAttribute('aria-valuenow', String(st.balance));
      var left = Math.max(0, rules.minRedeem - st.balance);
      if (need) need.textContent = left > 0 ? fmt(left) + 'P 남음' : '사용 가능';
      if (hint) hint.setAttribute('aria-label', '3,000P부터 사용할 수 있어요. ' + (left > 0 ? fmt(left) + 'P 남음' : '사용 가능'));
      tabs.forEach(function (t) { t.setAttribute('aria-selected', t.getAttribute('data-mode') === st.mode ? 'true' : 'false'); });
      amts.forEach(function (a) { a.setAttribute('aria-pressed', Number(a.getAttribute('data-amt')) === st.amount ? 'true' : 'false'); });
    }
    function setMsg(html) { if (msg) msg.innerHTML = html; }

    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        st.mode = t.getAttribute('data-mode');
        render();
        setMsg(fmt(st.amount) + '원 · ' + (st.mode === 'card' ? '카드' : '현금') + ' 적립 ' + ratePct() + '% → <b>' + fmt(preview()) + 'P</b> 적립 예정');
      });
    });
    amts.forEach(function (a) {
      a.addEventListener('click', function () {
        st.amount = Number(a.getAttribute('data-amt'));
        render();
        setMsg(fmt(st.amount) + '원 · ' + (st.mode === 'card' ? '카드' : '현금') + ' 적립 ' + ratePct() + '% → <b>' + fmt(preview()) + 'P</b> 적립 예정');
      });
    });
    if (btnEarn) {
      btnEarn.addEventListener('click', function () {
        var gain = preview();
        st.balance += gain;
        render();
        setMsg(fmt(st.amount) + '원 적립 완료 · <b>+' + fmt(gain) + 'P</b> (' + (st.mode === 'card' ? '카드' : '현금') + ' ' + ratePct() + '%) · 보유 ' + fmt(st.balance) + 'P');
      });
    }
    if (btnReset) {
      btnReset.addEventListener('click', function () {
        st.balance = rules.startBalance; st.mode = 'card'; st.amount = 10000;
        render();
        setMsg('결제 금액을 고르고 적립하기를 눌러 보세요.');
      });
    }
    render();
    setMsg('결제 금액을 고르고 적립하기를 눌러 보세요.');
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
      b.className = 'cinema-poster';
      b.setAttribute('data-idx', String(i));
      b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
      b.style.setProperty('--pa', g.colors[0]);
      b.style.setProperty('--pb', g.colors[1]);
      b.style.setProperty('--pk', g.colors[2]);
      b.innerHTML = '<span class="cp-no">' + ('0' + (i + 1)) + ' · ' + g.genre + '</span>' +
        '<span class="cp-title">' + g.title + '</span>' +
        '<span class="cp-en">' + g.titleEn + '</span>' +
        '<span class="cp-status">' + g.status + '</span>';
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
    var eEl = document.getElementById('cdEn'); if (eEl) eEl.textContent = g.titleEn;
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
    if (link && state.cfg && state.cfg.showrooms && state.cfg.showrooms.items && state.cfg.showrooms.items.cinema) {
      link.href = state.cfg.showrooms.items.cinema.screenerUrl || link.href;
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
      document.documentElement.setAttribute('lang', code === 'ko' ? 'ko' : code);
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
        var im = document.createElement('img');
        im.setAttribute('data-src', g.img); im.width = 40; im.height = 40; im.alt = g.title + ' 캐릭터';
        var sp = document.createElement('span');
        sp.innerHTML = '<b>' + g.title + '</b><span>' + g.sub + '</span>';
        a.appendChild(im); a.appendChild(sp);
        li.appendChild(a); games.appendChild(li);
      });
    }
  }

  /* ---------- 5. 분양 섹션 (P3) ---------- */
  function initFranchise(fr) {
    var sec = document.getElementById('franchise');
    if (!sec) return;
    if (fr.enabled === false) { sec.hidden = true; return; }
    var t = document.getElementById('franchiseTitle'); if (t && fr.title) t.innerHTML = fr.title;
    var lead = $('.franchise-lead', sec); if (lead && fr.body) lead.textContent = fr.body;
    var btn = document.getElementById('btnFranchise'); if (btn && fr.cta) btn.textContent = fr.cta;
    var note = $('.franchise-note', sec); if (note && fr.note) note.textContent = fr.note;
    var list = document.getElementById('catalogList');
    if (list && fr.catalogItems) {
      list.innerHTML = '';
      fr.catalogItems.forEach(function (it) { var li = document.createElement('li'); li.textContent = it; list.appendChild(li); });
    }
    if (btn) {
      btn.addEventListener('click', function () {
        var dlg = document.getElementById('dlg-catalog');
        if (dlg && typeof dlg.showModal === 'function') dlg.showModal(); else if (dlg) dlg.setAttribute('open', '');
      });
    }
  }

  /* ---------- 6. 부트 ---------- */
  function boot() {
    fetch('config/brand-template.json', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('config ' + r.status); return r.json(); })
      .then(function (cfg) { applyTemplate(cfg); window.__brandTemplate = cfg; })
      .catch(function (err) {
        /* file:// 등 fetch가 막힐 때 — 정적 HTML 기본값 그대로, 가벼운 기본만 구성 */
        console.warn('[brand-template] config/brand-template.json 을 불러오지 못했습니다:', err.message);
        fallback();
      });
  }

  function fallback() {
    var fb = {
      showrooms: {
        order: ['menu3d', 'points', 'cinema', 'multilang'],
        items: {
          menu3d: { enabled: true, no: '01', eyebrow: '3D Menu', title: '3D 메뉴판', oneLine: '대표 한 접시를 손끝으로 기울여 보는 3D 디지털 메뉴판.', trigger: '▶ 3D 보기', triggerPause: '일시정지' },
          points: { enabled: true, no: '02', eyebrow: 'Sinpyo Points', title: '신표 적립', oneLine: '적립 조회부터 적립까지, 손님 손끝의 신표(Sinpyo) UI 미리보기.' },
          cinema: { enabled: true, no: '03', eyebrow: 'AI Cinema', title: 'AI 시네마', oneLine: '브런치나인이 만든 AI 단편 — 일곱 장르 상영관.' },
          multilang: { enabled: true, no: '04', eyebrow: '5 Languages · QR · Games', title: '4개국어 QR · 미니게임', oneLine: 'KO·EN·JA·ZH·FR 즉시 전환과 매장 미니게임 한 벌.' }
        }
      }
    };
    initShowrooms(fb.showrooms);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
