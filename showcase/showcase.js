/* =========================================================
   BRUNCH NINE · SIGNATURE SHOWCASE
   데이터: showcase/menu.js (3.1 메뉴판 5개 언어)
   ========================================================= */
(function () {
  'use strict';

  var DATA = window.B9_SHOWCASE;
  if (!DATA || !DATA.items || !DATA.items.length) return;

  var items = DATA.items;
  var ui = DATA.ui;
  var LANGS = ['ko', 'en', 'ja', 'zh', 'fr'];
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var stage = document.getElementById('stage');
  var layers = [document.querySelector('.bg-a'), document.querySelector('.bg-b')];
  var curLayer = 0;

  var el = {
    kicker: document.getElementById('kicker'),
    counter: document.getElementById('counter'),
    counterM: document.getElementById('counterM'),
    nameEn: document.getElementById('nameEn'),
    nameKo: document.getElementById('nameKo'),
    desc: document.getElementById('desc'),
    price: document.getElementById('price'),
    priceNote: document.getElementById('priceNote'),
    serves: document.getElementById('serves'),
    priceSet: document.getElementById('priceSet'),
    setLabel: document.getElementById('setLabel'),
    setPrice: document.getElementById('setPrice'),
    wm: document.getElementById('watermark'),
    wm1: document.getElementById('wm1'),
    wm2: document.getElementById('wm2'),
    imgA: document.getElementById('imgA'),
    imgB: document.getElementById('imgB'),
    railList: document.getElementById('railList'),
    railTitle: document.getElementById('railTitle'),    ticks: document.getElementById('ticks'),
    prev: document.getElementById('prev'),
    next: document.getElementById('next'),
    navPrev: document.getElementById('navPrev'),
    navNext: document.getElementById('navNext'),
    hintScroll: document.getElementById('hintScroll'),
    hintKey: document.getElementById('hintKey'),
    ctaReserve: document.getElementById('ctaReserve'),
    ctaVisit: document.getElementById('ctaVisit'),
    mReserve: document.getElementById('mReserve'),
    mMenu: document.getElementById('mMenu'),
    langs: document.getElementById('langs')
  };

  /* ---------- 언어 ---------- */
  var lang = 'ko';
  try {
    var q = new URLSearchParams(location.search).get('lang');
    if (q && LANGS.indexOf(q) > -1) lang = q;
  } catch (e) {}

  var TITLES = {
    ko: '브런치나인 시그니처 메뉴 | 크렘 브릴레 프렌치 토스트·베이컨 크림 뇨끼',
    en: 'Brunch Nine Signature | Crème Brûlée French Toast & Bacon Cream Gnocchi',
    ja: 'ブランチナイン シグネチャー | クレームブリュレフレンチトースト・ベーコンクリームニョッキ',
    zh: '早午餐9 招牌菜单 | 焦糖法式吐司·培根奶油玉棋',
    fr: 'Brunch Nine Signature | French toast brûlé et gnocchi à la crème de bacon'
  };
  var ARIA = {
    ko: { menu: '시그니처 메뉴', prev: '이전 메뉴', next: '다음 메뉴', region: '시그니처 메뉴 쇼케이스' },
    en: { menu: 'Signature menu', prev: 'Previous dish', next: 'Next dish', region: 'Signature showcase' },
    ja: { menu: 'シグネチャーメニュー', prev: '前の皿', next: '次の皿', region: 'シグネチャーショーケース' },
    zh: { menu: '招牌菜单', prev: '上一道', next: '下一道', region: '招牌菜单展示' },
    fr: { menu: 'Menu signature', prev: 'Plat précédent', next: 'Plat suivant', region: 'Vitrine signature' }
  };

  function t(key) {
    var v = ui[key];
    if (!v) return '';
    return v[lang] || v.ko;
  }

  function priceText(num) {
    if (!num) return '';
    return lang === 'ko' ? num + '원' : '₩' + num;
  }

  function priceHTML(num) {
    if (!num) return '';
    return lang === 'ko'
      ? '<span class="amt">' + num + '</span><span class="cur">원</span>'
      : '<span class="cur">₩</span><span class="amt">' + num + '</span>';
  }

  function emit(name, params) {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
  }

  /* ---------- 레일 · 틱 만들기 ---------- */
  function buildRail() {
    el.railList.innerHTML = '';
    el.ticks.innerHTML = '';
    items.forEach(function (it, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'rail-item';
      b.setAttribute('aria-current', 'false');
      b.dataset.index = i;
      b.innerHTML =
        '<span class="r-thumb"><img loading="lazy" decoding="async" alt="" width="44" height="44"></span>' +
        '<span class="r-txt"><span class="r-name"></span><span class="r-en"></span></span>' +
        '<span class="r-price"></span>';
      b.addEventListener('click', function () {
        move(i, i > state.index ? 1 : -1, true);
        scheduleAutoplay(AUTOPLAY_PAUSE_MS);
      });
      el.railList.appendChild(b);

      var tick = document.createElement('span');
      tick.className = 'tick';
      el.ticks.appendChild(tick);
    });
  }

  function paintRail() {
    var rows = el.railList.children;
    var ticks = el.ticks.children;
    items.forEach(function (it, i) {
      var row = rows[i];
      row.setAttribute('aria-current', i === state.index ? 'true' : 'false');
      row.querySelector('.r-thumb img').src = it.thumb;
      row.querySelector('.r-name').textContent = it.name[lang];
      row.querySelector('.r-en').textContent = it.name.en;
      row.querySelector('.r-price').textContent = priceText(it.price);
      ticks[i].classList.toggle('on', i === state.index);
    });
    el.railTitle.textContent = t('listTitle');
    el.railList.setAttribute('aria-label', ARIA[lang].menu);
  }

  /* ---------- 상태 ---------- */
  var state = { index: 0, animating: false };

  function commitImage() {
    var it = items[state.index];
    [el.imgA, el.imgB].forEach(function (n) {
      if (n.getAnimations) n.getAnimations().forEach(function (a) { a.cancel(); });
    });
    el.imgA.src = it.img;
    el.imgA.alt = it.name[lang];
    el.imgA.style.opacity = '1';
    el.imgA.style.transform = 'none';
    el.imgB.style.opacity = '0';
    el.imgB.style.transform = 'none';
    el.imgB.alt = '';
  }

  function animate(node, frames, opts) {
    if (reduce || !node.animate) {
      var last = frames[frames.length - 1];
      Object.keys(last).forEach(function (k) {
        if (k !== 'offset' && k !== 'easing') node.style[k] = last[k];
      });
      return Promise.resolve();
    }
    var a = node.animate(frames, opts);
    return a.finished.catch(function () {});
  }

  function paintText() {
    var it = items[state.index];
    el.kicker.textContent = t('kicker') + ' · ' + (it.cat[lang] || it.cat.ko);
    var countText = String(state.index + 1).padStart(2, '0') + ' / ' + String(items.length).padStart(2, '0');
    if (el.counter) el.counter.textContent = countText;
    if (el.counterM) el.counterM.textContent = countText;
    el.nameEn.textContent = it.name.en;
    el.nameKo.textContent = it.name.ko;
    el.desc.textContent = it.desc[lang] || it.desc.ko;
    el.price.innerHTML = priceHTML(it.price);
    el.priceNote.textContent = t('priceNote');
    el.serves.textContent = it.serves ? (it.serves[lang] || it.serves.ko) : '';
    el.serves.style.display = it.serves ? '' : 'none';
    var dot = document.getElementById('dot');
    if (dot) dot.hidden = !it.serves;
    if (it.set) {
      el.priceSet.hidden = false;
      el.setLabel.textContent = t('setOne');
      el.setPrice.innerHTML = priceHTML(it.set);
    } else {
      el.priceSet.hidden = true;
    }
    el.wm1.textContent = it.wm[0];
    el.wm2.textContent = it.wm[1];
    el.imgA.alt = it.name[lang];

    document.title = TITLES[lang] || TITLES.ko;
    document.documentElement.lang = lang;
  }

  function paintLangLinks() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-langlink]'), function (a) {
      if (!a.dataset.base) a.dataset.base = a.getAttribute('href');
      var base = a.dataset.base;
      var hash = '';
      var hIdx = base.indexOf('#');
      if (hIdx > -1) { hash = base.slice(hIdx); base = base.slice(0, hIdx); }
      a.setAttribute('href', base + (lang !== 'ko' ? '?lang=' + lang : '') + hash);
    });
  }

  function paintUI() {
    el.hintScroll.textContent = t('hintScroll');
    el.hintKey.textContent = t('hintKey');
    el.ctaReserve.textContent = t('reserve');
    el.ctaVisit.textContent = t('visit');
    el.mReserve.textContent = t('reserve');
    el.mMenu.textContent = t('menuAll');
    el.prev.setAttribute('aria-label', ARIA[lang].prev);
    el.next.setAttribute('aria-label', ARIA[lang].next);
    if (el.navPrev) el.navPrev.setAttribute('aria-label', ARIA[lang].prev);
    if (el.navNext) el.navNext.setAttribute('aria-label', ARIA[lang].next);
    stage.setAttribute('aria-label', ARIA[lang].region);
    Array.prototype.forEach.call(document.querySelectorAll('[data-label]'), function (a) {
      var k = a.getAttribute('data-label');
      a.textContent = k === 'menu_all' ? t('menuAll') : k === 'reserve' ? t('reserve') : a.textContent;
    });
    Array.prototype.forEach.call(el.langs.children, function (b) {
      b.setAttribute('aria-pressed', b.dataset.lang === lang ? 'true' : 'false');
    });
    paintLangLinks();
  }

  function paintPalette(it) {
    stage.style.setProperty('--bg', it.palette.bg);
    stage.style.setProperty('--bg2', it.palette.bg2);
    stage.style.setProperty('--ink', it.palette.ink);
    stage.style.setProperty('--accent', it.palette.accent);
    stage.style.setProperty('--active', it.palette.active);
  }

  function swapBackground(it) {
    var nxt = layers[1 - curLayer];
    nxt.style.setProperty('--bg', it.palette.bg);
    nxt.style.setProperty('--bg2', it.palette.bg2);
    nxt.classList.add('on');
    layers[curLayer].classList.remove('on');
    curLayer = 1 - curLayer;
  }

  /* ---------- 전환 ---------- */
  function move(to, dir, absolute) {
    if (typeof to !== 'number') return;
    var n = items.length;
    var nextIndex = absolute ? Math.max(0, Math.min(n - 1, to)) : (state.index + to + n) % n;
    if (nextIndex === state.index) { scheduleAutoplay(); return; }
    // 진행 중인 전환이 있으면 지금 상태로 즉시 마무리하고 새 전환을 시작한다
    if (state.animating) {
      [el.imgA, el.imgB].forEach(function (node) {
        if (node.getAnimations) node.getAnimations().forEach(function (a) { a.cancel(); });
      });
      commitImage();
      state.animating = false;
    }
    state.animating = true;
    state.gen = (state.gen || 0) + 1;
    var gen = state.gen;

    var prevIndex = state.index;
    state.index = nextIndex;
    var it = items[state.index];
    var d = dir || (nextIndex > prevIndex ? 1 : -1);

    paintPalette(it);
    swapBackground(it);
    paintText();
    paintRail();
    history.replaceState(null, '', '#' + it.id + (lang !== 'ko' ? '?lang=' + lang : ''));

    // 텍스트 스태거
    [el.nameEn.parentNode, el.desc, el.price].forEach(function (node, i) {
      animate(node, [
        { opacity: 0, transform: 'translateY(' + (14 * d) + 'px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: reduce ? 1 : 620, delay: reduce ? 0 : i * 70, easing: 'cubic-bezier(.16,1,.3,1)' });
    });

    // 워터마크
    el.wm.classList.add('swapping');
    setTimeout(function () { el.wm.classList.remove('swapping'); }, reduce ? 0 : 200);

    // 접시 이미지
    var b = el.imgB;
    b.src = it.img;
    b.alt = '';
    b.style.opacity = '0';
    var inFrames = [
      { opacity: 0, transform: 'translate3d(' + (40 * d) + 'px,0,0) scale(.9) rotate(' + (d * 3) + 'deg)' },
      { opacity: 1, transform: 'translate3d(0,0,0) scale(1) rotate(0deg)' }
    ];
    var outFrames = [
      { opacity: 1, transform: 'translate3d(0,0,0) scale(1)' },
      { opacity: 0, transform: 'translate3d(' + (-46 * d) + 'px,0,0) scale(.94) rotate(' + (-d * 2) + 'deg)' }
    ];
    b.style.opacity = '';
    var p1 = animate(b, inFrames, { duration: reduce ? 1 : 760, easing: 'cubic-bezier(.16,1,.3,1)' });
    var p2 = animate(el.imgA, outFrames, { duration: reduce ? 1 : 520, easing: 'cubic-bezier(.4,0,.2,1)' });

    Promise.all([p1, p2]).then(function () {
      if (gen !== state.gen) return;   // 더 새로운 전환이 시작됐으면 이 결과는 버린다
      commitImage();
      state.animating = false;
    });

    // 모바일에서 선택한 썸네일이 보이게
    var row = el.railList.children[state.index];
    if (row && row.scrollIntoView && window.matchMedia('(max-width:900px)').matches) {
      try { row.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } catch (e) {}
    }

    emit('showcase_switch', {
      item_id: it.id,
      item_name: it.name.en,
      index: state.index + 1,
      lang: lang
    });

    scheduleAutoplay();
  }

  function step(d) { move(d, d); }

  /* ---------- 자동 전환 ---------- */
  var AUTOPLAY_MS = 4800;        // 자동 전환 간격
  var AUTOPLAY_PAUSE_MS = 9000;  // 사용자가 직접 넘긴 뒤 잠시 쉬는 시간
  var autoplayTimer = null;

  function stopAutoplay() {
    if (autoplayTimer) { clearTimeout(autoplayTimer); autoplayTimer = null; }
  }

  function scheduleAutoplay(delay) {
    stopAutoplay();
    if (reduce || document.hidden) return;
    autoplayTimer = setTimeout(function () {
      autoplayTimer = null;
      if (document.hidden) return;
      move(1, 1);
    }, typeof delay === 'number' ? delay : AUTOPLAY_MS);
  }

  // 사용자가 직접 넘기면 자동 전환 타이머를 한 박자 쉬게 다시 건다
  function userStep(d) { step(d); scheduleAutoplay(AUTOPLAY_PAUSE_MS); }

  /* ---------- 입력 ---------- */
  var wheelLock = 0, acc = 0;
  stage.addEventListener('wheel', function (e) {
    if (e.ctrlKey) return;
    e.preventDefault();
    var now = Date.now();
    if (now < wheelLock) return;
    acc += e.deltaY;
    if (Math.abs(acc) > 28) {
      userStep(acc > 0 ? 1 : -1);
      acc = 0;
      wheelLock = now + 820;
    }
  }, { passive: false });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); userStep(1); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); userStep(-1); }
  });

  el.prev.addEventListener('click', function () { userStep(-1); });
  el.next.addEventListener('click', function () { userStep(1); });
  if (el.navPrev) el.navPrev.addEventListener('click', function () { userStep(-1); });
  if (el.navNext) el.navNext.addEventListener('click', function () { userStep(1); });

  /* 터치 스와이프 */
  var touch = null;
  stage.addEventListener('touchstart', function (e) {
    if (e.target.closest('.rail-list')) { touch = null; return; }
    var t0 = e.changedTouches[0];
    touch = { x: t0.clientX, y: t0.clientY, time: Date.now() };
  }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (!touch) return;
    var t0 = e.changedTouches[0];
    var dx = t0.clientX - touch.x;
    var dy = t0.clientY - touch.y;
    var dt = Date.now() - touch.time;
    touch = null;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4 && dt < 700) {
      userStep(dx < 0 ? 1 : -1);
    }
  }, { passive: true });

  /* 마우스 드래그 */
  var drag = null;
  var dish = document.getElementById('dish');
  dish.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse') return;
    if (e.target.closest && e.target.closest('.dish-nav')) return;
    drag = { x: e.clientX, moved: 0 };
    dish.setPointerCapture && dish.setPointerCapture(e.pointerId);
  });
  dish.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x;
    drag.moved = dx;
    var damp = Math.max(-140, Math.min(140, dx * 0.6));
    el.imgA.style.transform = 'translate3d(' + damp + 'px,0,0) rotate(' + damp / 60 + 'deg)';
    el.imgA.style.opacity = String(1 - Math.min(.45, Math.abs(damp) / 320));
  });
  dish.addEventListener('pointerup', function () {
    if (!drag) return;
    var dx = drag.moved;
    drag = null;
    if (Math.abs(dx) > 80) {
      el.imgA.style.transform = 'none';
      el.imgA.style.opacity = '1';
      userStep(dx < 0 ? 1 : -1);
    } else {
      animate(el.imgA, [{ transform: el.imgA.style.transform, opacity: el.imgA.style.opacity }, { transform: 'none', opacity: 1 }],
        { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)' });
    }
  });
  dish.addEventListener('pointercancel', function () {
    drag = null;
    el.imgA.style.transform = 'none';
    el.imgA.style.opacity = '1';
  });

  /* CTA 계측 */
  document.querySelectorAll('[data-ga]').forEach(function (a) {
    a.addEventListener('click', function () {
      emit('showcase_cta', { label: a.dataset.ga, item_id: items[state.index].id, lang: lang });
    });
  });

  /* ---------- 언어 전환 ---------- */
  function setLang(l) {
    if (LANGS.indexOf(l) < 0) return;
    lang = l;
    paintUI();
    paintText();
    paintRail();
    try {
      var url = new URL(location.href);
      if (l === 'ko') url.searchParams.delete('lang'); else url.searchParams.set('lang', l);
      history.replaceState(null, '', url.pathname + (url.search ? url.search : '') + location.hash);
    } catch (e) {}
    emit('showcase_lang', { lang: l });
  }

  LANGS.forEach(function (l) {
    var b = document.createElement('button');
    b.type = 'button';
    b.dataset.lang = l;
    b.textContent = l;
    b.setAttribute('aria-pressed', l === lang ? 'true' : 'false');
    b.addEventListener('click', function () { setLang(l); });
    el.langs.appendChild(b);
  });

  /* ---------- 시작 ---------- */
  var start = 0;
  var h = (location.hash || '').replace('#', '');
  if (h) {
    var found = items.findIndex(function (it) { return it.id === h; });
    if (found > -1) start = found;
  }

  buildRail();
  state.index = start;
  var first = items[start];
  paintPalette(first);
  layers[0].style.setProperty('--bg', first.palette.bg);
  layers[0].style.setProperty('--bg2', first.palette.bg2);
  layers[0].classList.add('on');
  el.imgA.src = first.img;
  paintText();
  paintRail();
  paintUI();

  /* 주소 해시로 들어오거나 해시가 바뀌면 그 메뉴로 */
  window.addEventListener('hashchange', function () {
    var id = (location.hash || '').replace('#', '');
    if (!id) return;
    var i = items.findIndex(function (it) { return it.id === id; });
    if (i > -1 && i !== state.index) move(i, i > state.index ? 1 : -1, true);
  });

  /* 다음 이미지 미리 받기 */
  window.addEventListener('load', function () {
    setTimeout(function () {
      items.forEach(function (it) {
        var im = new Image();
        im.src = it.img;
      });
    }, 600);
  });

  /* 자동 전환 시작 · 탭을 벗어나면 멈추고 돌아오면 다시 */
  scheduleAutoplay(AUTOPLAY_MS);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopAutoplay(); else scheduleAutoplay(AUTOPLAY_MS);
  });

  emit('showcase_view', { item_id: first.id, lang: lang });
})();
