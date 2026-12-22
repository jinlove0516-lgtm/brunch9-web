/* BRUNCH9 · 브런치나인 */
(function () {
  'use strict';

  /* 현재 언어의 문구 (다국어 레이어가 없으면 한국어) */
  function T(key, fallback) {
    return typeof window.b9T === 'function' ? window.b9T(key, fallback) : fallback;
  }

  /* ---------- header on scroll ---------- */
  var header = document.querySelector('.site-header');
  var onScroll = function () {
    if (window.scrollY > 8) header.classList.add('scrolled');
    else header.classList.remove('scrolled');
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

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
      if (window.innerWidth > 860) closeNav();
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

  /* ---------- scroll motion: 실사 포토 스토리 + 패럴랙스 ---------- */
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
      ['.hero-slides', -15],
      ['.hero-badge', 10],
      ['.hero-mascot img', 12],
      ['.hero-glow', 40],
      ['.story-photo picture', -20],
      ['.mascot-card', 12],
      ['.menu-feature-photo picture', -16],
      ['.news-photo picture', 14],
      ['.g-item picture', -8]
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

    /* 요소가 화면을 지나가는 진행률(0~1)에 맞춰 -max ~ +max로 부드럽게 이동 */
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

    /* sticky 없이, 사진 프레임이 뷰포트를 지나가는 비율로 진행률을 만든다 */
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

  /* ---------- hero slider (크렘 브륄레 화보 ↔ 프렌치토스트 테이블) ---------- */
  (function heroSlider() {
    var slider = document.getElementById('heroSlider');
    if (!slider) return;

    var slides = slider.querySelectorAll('.hero-slide');
    var dots = slider.querySelectorAll('.hero-dots button');
    var prev = slider.querySelector('.hero-arrow-prev');
    var next = slider.querySelector('.hero-arrow-next');
    var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var DELAY = 5000;
    var index = 0;
    var timer = null;
    var hold = { hover: false, focus: false, touch: false };

    if (!slides.length) return;

    function go(i) {
      index = (i + slides.length) % slides.length;
      for (var s = 0; s < slides.length; s++) {
        slides[s].classList.toggle('is-active', s === index);
      }
      for (var d = 0; d < dots.length; d++) {
        dots[d].classList.toggle('is-active', d === index);
        dots[d].setAttribute('aria-selected', d === index ? 'true' : 'false');
      }
    }

    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
    }

    function start() {
      stop();
      if (hold.hover || hold.focus || hold.touch) return;
      if (reduce && reduce.matches) return;
      timer = setInterval(function () { go(index + 1); }, DELAY);
    }

    if (prev) prev.addEventListener('click', function () { go(index - 1); start(); });
    if (next) next.addEventListener('click', function () { go(index + 1); start(); });

    for (var i = 0; i < dots.length; i++) {
      (function (n) {
        dots[n].addEventListener('click', function () { go(n); start(); });
      })(i);
    }

    /* 마우스 오버 · 키보드 포커스 · 탭 비활성 시 멈춤 */
    slider.addEventListener('mouseenter', function () { hold.hover = true; stop(); });
    slider.addEventListener('mouseleave', function () { hold.hover = false; start(); });
    slider.addEventListener('focusin', function () { hold.focus = true; stop(); });
    slider.addEventListener('focusout', function (e) {
      if (slider.contains(e.relatedTarget)) return;
      hold.focus = false;
      start();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });
    if (reduce && reduce.addEventListener) {
      reduce.addEventListener('change', function () { start(); });
    }

    /* 모바일 스와이프 */
    var touchX = null;
    slider.addEventListener('touchstart', function (e) {
      touchX = e.touches[0].clientX;
      hold.touch = true; stop();
    }, { passive: true });
    slider.addEventListener('touchend', function (e) {
      if (touchX !== null) {
        var dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
      }
      touchX = null;
      hold.touch = false; start();
    }, { passive: true });

    go(0);
    start();
  })();

  /* ---------- today hours (Asia/Seoul) ---------- */
  var HOURS = {
    0: [600, 1260], // Sunday    10:00 - 21:00
    1: [600, 1260], // Monday    10:00 - 21:00
    2: [600, 960],  // Tuesday   10:00 - 16:00
    3: [600, 1260],
    4: [600, 1260],
    5: [600, 1260],
    6: [600, 1260]
  };

  function seoulNow() {
    var parts;
    try {
      parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Seoul',
        weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false
      }).formatToParts(new Date());
    } catch (e) {
      return null;
    }
    var map = {};
    parts.forEach(function (p) { map[p.type] = p.value; });
    var days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    var day = days[map.weekday];
    var hour = parseInt(map.hour, 10) % 24;
    var minute = parseInt(map.minute, 10);
    if (isNaN(day) || isNaN(hour) || isNaN(minute)) return null;
    return { day: day, minutes: hour * 60 + minute };
  }

  function fmt(mins) {
    var h = Math.floor(mins / 60), m = mins % 60;
    return h + ':' + (m < 10 ? '0' + m : m);
  }

  var now = seoulNow();
  if (now) {
    var rows = document.querySelectorAll('#hoursTable tr[data-day]');
    rows.forEach(function (row) {
      if (parseInt(row.getAttribute('data-day'), 10) === now.day) {
        row.classList.add('today');
      }
    });

    var stateEl = document.getElementById('openState');
    if (stateEl) {
      var range = HOURS[now.day];
      var open = range[0], close = range[1];
      var state, data;
      if (now.minutes < open) {
        state = 'closed';
        data = { when: 'before', open: fmt(open), close: fmt(close) };
      } else if (now.minutes < close) {
        state = 'open';
        data = { open: fmt(open), close: fmt(close), left: close - now.minutes };
      } else {
        state = 'closed';
        data = { when: 'after', open: fmt(open), close: fmt(close) };
      }
      stateEl.setAttribute('data-state', state === 'open' ? 'open' : 'closed');
      /* 문구는 다국어 레이어가 현재 언어로 그린다 */
      if (typeof window.b9SetOpenState === 'function') {
        window.b9SetOpenState(state, data);
      } else if (state === 'open') {
        stateEl.textContent = data.left <= 60 ? '곧 마감 · ' + data.close + '까지' : '지금 영업 중';
      } else if (data.when === 'before') {
        stateEl.textContent = data.open + ' 오픈';
      } else {
        stateEl.textContent = '오늘 영업 종료';
      }
    }
  }

  /* ---------- 카페 BGM (입장하면 바로 재생 · 버튼으로만 끄기) ---------- */
  (function bgm() {
    var audio = document.getElementById('bgmAudio');
    var btn = document.getElementById('bgmToggle');
    if (!audio || !btn) return;

    /* 모바일에서는 헤더 우측의 작은 원형 아이콘으로 옮긴다
       (좌하단 플로팅 알약이 가격·본문·CTA를 가리지 않도록) */
    var headerActions = document.querySelector('.header-actions');
    var floatBox = btn.parentNode;
    var mobileQ = window.matchMedia ? window.matchMedia('(max-width: 860px)') : null;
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
    var status = 'off';      /* off · pending(무음으로 재생 중 — 첫 터치를 기다림) · on(소리 켜짐) */
    var askedOff = false;    /* 손님이 직접 BGM OFF를 누른 적이 있는가 */
    var gestureBound = false;
    var unlocking = false;
    var KEY = 'b9-bgm-off';
    var gainCtx = null;
    var gainNode = null;

    audio.loop = true;

    try { askedOff = localStorage.getItem(KEY) === '1'; } catch (e) {}

    /* iOS 사파리는 audio.volume 변경을 무시하고 항상 1로 재생한다.
       음량을 바꿀 수 없는 기기에서는 Web Audio 게인으로 낮춘다. */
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
      } catch (e) {
        gainCtx = null;
        gainNode = null;
        return false;
      }
    }

    /* 게인을 이번 재생에 쓸 수 있는지. 컨텍스트가 잠겨 있으면
       게인을 1로 열어 두고(무음 방지) 엘리먼트 볼륨으로 감쇠한다. */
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

    function stopFade() {
      if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; }
    }

    /* 재생 직전 음량을 0에서 시작 */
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

    function fire(state, how) {
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'bgm_toggle', { state: state ? 'on' : 'off', method: how || 'click' });
      }
    }

    /* 버튼 표시: on = 골드 ON · pending = 무음 대기(골드 링 펄스) · off = 흐린 OFF */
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

    /* 기본 OFF(2026-12-22 P0) — src 가 없으므로 버튼을 누른 이때 처음으로 파일을 불러온다. */
    function ensureSrc() {
      if (!audio.getAttribute('src')) {
        var ds = audio.getAttribute('data-src');
        if (ds) { audio.setAttribute('src', ds); try { audio.load(); } catch (e) {} }
      }
    }

    /* 소리 켠 재생 — 성공하면 true. 브라우저가 막으면 false를 돌려주고,
       무음 대기 중이었다면 무음 상태로 되돌려 계속 기다린다. */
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
          unbindGesture();
          return true;
        }).catch(function () {
          /* 자동재생 기본 OFF — 막히면 재생하지 않고 OFF 로 남는다 */
          return false;
        });
      }
      fadeTo(VOL);
      paint('on');
      fire(true, how || 'click');
      unbindGesture();
      return Promise.resolve(true);
    }

    /* 브라우저가 허용하는 무음 자동재생(muted autoplay)으로 먼저 틀어 둔다.
       → 첫 터치·스크롤·클릭에서 음소거만 풀면 그 순간 소리가 난다. */
    function playMuted() {
      if (askedOff || status === 'on') return;
      audio.muted = true;
      stopFade();
      if (gainReady()) { try { gainNode.gain.value = 1; } catch (e) {} audio.volume = 1; }
      else { try { audio.volume = 0; } catch (e) {} }
      var p = null;
      try { p = audio.play(); } catch (e) {}
      if (p && typeof p.then === 'function') {
        p.then(function () {
          if (status === 'on') { audio.muted = false; fadeTo(VOL); return; }
          paint('pending');
          bindGesture();
        }).catch(function () {
          /* 무음 재생도 막히는 브라우저(데스크톱 크롬 등) — 첫 제스처를 골드 펄스로 안내하며 기다린다 */
          paint('pending');
          bindGesture();
        });
      } else {
        paint('pending');
        bindGesture();
      }
    }

    /* 버튼을 눌렀을 때만 소리를 켜고 재생 (자동 대기·제스처 자동 켜기 없음) */
    function unlock(how) {
      if (unlocking || askedOff || status === 'on') return;
      unlocking = true;
      playAudible(how).then(function () { unlocking = false; }, function () { unlocking = false; });
    }

    function turnOff() {
      askedOff = true;
      try { localStorage.setItem(KEY, '1'); } catch (e) {}
      paint('off');
      fire(false, 'click');
      unbindGesture();
      fadeTo(0, function () {
        audio.pause();
        try { audio.currentTime = 0; } catch (e) {}
      });
    }

    function turnOn() {
      askedOff = false;
      try { localStorage.removeItem(KEY); } catch (e) {}
      unlock('click');
    }

    /* 자동 재생이 막혔을 때 — 첫 사용자 제스처(탭·스크롤·클릭·키) 순간에 소리를 켠다.
       스크롤·휠처럼 활성화가 아닐 수 있는 이벤트는 시도만 하고, 리스너는 소리가 켜질 때까지 유지한다. */
    var GESTURES = ['pointerdown', 'touchstart', 'touchend', 'pointerup', 'mousedown', 'click', 'keydown', 'scroll', 'wheel'];
    function firstGesture(e) {
      if (e && e.target && e.target.closest && e.target.closest('#bgmToggle')) return;
      if (askedOff || status === 'on') { unbindGesture(); return; }
      unlock((e && e.type) || 'gesture');
    }
    function bindGesture() {
      if (gestureBound || status === 'on' || askedOff) return;
      gestureBound = true;
      for (var i = 0; i < GESTURES.length; i++) {
        document.addEventListener(GESTURES[i], firstGesture, { passive: true, capture: true });
      }
    }
    function unbindGesture() {
      if (!gestureBound) return;
      gestureBound = false;
      for (var i = 0; i < GESTURES.length; i++) {
        document.removeEventListener(GESTURES[i], firstGesture, { capture: true });
      }
    }

    btn.addEventListener('click', function () {
      if (status === 'on') turnOff(); else turnOn();
    });

    /* 버튼 표시(재생 중/무음 대기/꺼짐)를 실제 오디오 상태(audio.paused · audio.muted)와 정확히 동기화 */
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

    /* 기본 OFF — 입장 자동재생 0. 방문자가 BGM 버튼을 누를 때만 불러와 재생한다.
       (이전 자동재생용 askedOff 분기와 첫 제스처 unlock 은 2026-12-22 P0 에서 제거) */
    paint('off');
    audio.pause();
    try { audio.muted = false; } catch (e) {}

    /* 페이지 이동 · 닫기 전에 리소스 정리 */
    window.addEventListener('pagehide', function () { stopFade(); }, { once: true });
  })();

  /* ---------- 맨 위로 ---------- */
  (function toTop() {
    var btn = document.getElementById('toTop');
    if (!btn) return;
    var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

    var sync = function () {
      btn.classList.toggle('show', window.scrollY > 600);
    };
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

  /* ---------- 3D 모션 루프: 클릭할 때만 불러와 재생 (2026-12-22 P0) ----------
     <video data-src preload="none"> + .fig-play 버튼. 초기 전송 0, 누르면 그 자리에서 재생. */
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
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }

    function seed() {
      var count = Math.round(Math.min(58, Math.max(18, w / 24)));
      flakes = [];
      for (var i = 0; i < count; i++) {
        flakes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 1 + Math.random() * 2.1,
          vy: 0.22 + Math.random() * 0.5,
          vx: -0.16 + Math.random() * 0.32,
          sway: Math.random() * Math.PI * 2,
          swaySpeed: 0.004 + Math.random() * 0.007,
          a: 0.22 + Math.random() * 0.45,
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
      if (active) raf = window.requestAnimationFrame(frame);
      else raf = null;
    }

    function start() {
      if (raf) return;
      active = true;
      raf = window.requestAnimationFrame(frame);
    }

    function stop() {
      active = false;
      if (raf) { window.cancelAnimationFrame(raf); raf = null; }
    }

    resize();
    start();

    var rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(resize, 180);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });
  })();
})();
