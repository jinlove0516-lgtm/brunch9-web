/* =========================================================
   브런치나인 · 홈 화면에 추가(PWA) 설치 트리거
   - /sw.js(scope "/") 등록 → 안드로이드 크롬·삼성인터넷은 설치 프롬프트
   - iOS 사파리는 '공유 → 홈 화면에 추가' 두 줄 안내 카드
   - 이미 앱(standalone)으로 열려 있으면 안내를 모두 숨긴다
   ========================================================= */
(function () {
  'use strict';

  var doc = document;
  var KEY_HINT = 'b9_pwa_hint_at';
  var KEY_DONE = 'b9_pwa_installed';

  /* ---------- 지금 상태 ---------- */
  var standalone = false;
  try {
    standalone = !!(window.matchMedia && (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches
    )) || window.navigator.standalone === true;
  } catch (e) { standalone = false; }

  var ua = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(ua) ||
    (/Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1);
  /* 카톡·인스타·네이버앱 등 인앱 브라우저에서는 홈 화면 추가가 안 된다 → 안내를 띄우지 않는다 */
  var isInApp = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|DaumApps|Snapchat|Twitter/i.test(ua);
  /* iOS 크롬·파이어폭스 등은 홈 화면 추가가 없다 → 사파리로 열라는 한 줄을 덧붙인다 */
  var iOSNotSafari = isIOS && /CriOS|FxiOS|EdgiOS|OPiOS|Whale|GSA\//i.test(ua);
  var alreadyInstalled = false;
  try { alreadyInstalled = localStorage.getItem(KEY_DONE) === '1'; } catch (e) {}

  var deferred = null;     /* beforeinstallprompt 이벤트 */
  var sheet = null, lastFocus = null, autoTimer = null;

  function ga(name, params) {
    try { if (typeof window.gtag === 'function') window.gtag('event', name, params || {}); } catch (e) {}
  }

  /* ---------- 서비스워커 등록 ---------- */
  (function register() {
    if (!('serviceWorker' in navigator)) return;
    var host = location.hostname;
    var secure = location.protocol === 'https:' || host === 'localhost' || host === '127.0.0.1';
    if (!secure) return;
    try {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {});
    } catch (e) {}
  })();

  /* ---------- 설치 버튼 표시 ---------- */
  function showUI() {
    if (standalone || alreadyInstalled) return;
    doc.body.classList.add('pwa-ready');
    if (isIOS) doc.body.classList.add('pwa-mode-ios');
    if (iOSNotSafari && sheet) {
      var alt = doc.getElementById('pwaSheetAlt');
      if (alt) alt.hidden = false;
    }
    maybeShowPill();
    scheduleIosHint();
  }

  /* 첫 화면(히어로 CTA)은 그대로 두고, 조금 스크롤한 뒤에 알약 버튼을 띄운다 */
  function maybeShowPill() {
    if (!doc.body.classList.contains('pwa-ready')) return;
    if (doc.body.classList.contains('pwa-pill')) return;
    if ((window.pageYOffset || doc.documentElement.scrollTop || 0) > 240) {
      doc.body.classList.add('pwa-pill');
    }
  }

  function hideUI() {
    doc.body.classList.remove('pwa-ready');
    doc.body.classList.remove('pwa-pill');
    closeSheet(true);
  }

  /* iOS: 처음 방문한 사람에게 한 번만 두 줄 안내를 조용히 띄운다(닫으면 다시 뜨지 않음) */
  function scheduleIosHint() {
    if (!isIOS || isInApp || autoTimer) return;
    var seen = false;
    try { seen = !!localStorage.getItem(KEY_HINT); } catch (e) {}
    if (seen) return;
    autoTimer = setTimeout(function () {
      autoTimer = null;
      if (doc.visibilityState !== 'visible') return;
      if (doc.body.classList.contains('nav-open')) return;
      if ((window.pageYOffset || 0) > 200) return;   /* 이미 스크롤했다면 방해하지 않는다 */
      if (doc.body.classList.contains('pwa-sheet-open')) return;
      openSheet('auto');
    }, 4500);
  }

  /* ---------- 안내 카드 열고 닫기 ---------- */
  function openSheet(reason) {
    if (!sheet) return;
    if (doc.body.classList.contains('pwa-sheet-open')) return;
    lastFocus = doc.activeElement;
    doc.body.classList.add('pwa-sheet-open');
    sheet.setAttribute('aria-hidden', 'false');
    var card = sheet.querySelector('.pwa-sheet-card');
    if (card) setTimeout(function () { try { card.focus(); } catch (e) {} }, 80);
    ga('pwa_guide_open', { reason: reason || 'tap' });
  }

  function closeSheet(silent) {
    if (!sheet) return;
    var wasOpen = doc.body.classList.contains('pwa-sheet-open');
    doc.body.classList.remove('pwa-sheet-open');
    sheet.setAttribute('aria-hidden', 'true');
    if (wasOpen) {
      try { localStorage.setItem(KEY_HINT, String(Date.now())); } catch (e) {}
      if (!silent) ga('pwa_guide_close', {});
      if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
    }
  }

  /* ---------- 버튼 동작 ---------- */
  function trigger(ev) {
    if (ev) ev.preventDefault();
    if (deferred) {
      var p = deferred;
      deferred = null;
      try {
        p.prompt();
        if (p.userChoice && p.userChoice.then) {
          p.userChoice.then(function (res) {
            var out = res && res.outcome;
            ga('pwa_prompt', { outcome: out || 'unknown' });
            if (out === 'dismissed') setTimeout(showUI, 800);
            else hideUI();
          }, function () { showUI(); });
        }
      } catch (e) { showUI(); }
      return;
    }
    if (isIOS) { openSheet('pill'); return; }
    /* 그 밖의 브라우저: 설치 트리거를 띄우지 않으므로 여기까지 오지 않는다 */
  }

  /* ---------- DOM 준비 ---------- */
  function init() {
    sheet = doc.getElementById('pwaSheet');
    var pill = doc.getElementById('pwaInstall');
    var triggers = doc.querySelectorAll('[data-pwa-trigger]');

    for (var i = 0; i < triggers.length; i++) {
      triggers[i].addEventListener('click', trigger);
    }
    if (pill) pill.addEventListener('click', trigger);

    if (sheet) {
      var close = doc.getElementById('pwaSheetClose');
      if (close) close.addEventListener('click', function () { closeSheet(false); });
      sheet.addEventListener('click', function (e) {
        if (e.target === sheet) closeSheet(false);
      });
      doc.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' || e.keyCode === 27) closeSheet(false);
      });
      /* 카드 바깥을 누르면 닫기 (캡처 단계: 방금 연 버튼 클릭에는 반응하지 않음) */
      doc.addEventListener('click', function (e) {
        if (!doc.body.classList.contains('pwa-sheet-open')) return;
        if (sheet && !sheet.contains(e.target)) closeSheet(false);
      }, true);
      window.addEventListener('scroll', maybeShowPill, { passive: true });
    }

    /* beforeinstallprompt 가 이미 잡혀 있으면 바로 노출 */
    maybeShowPill();
    if (deferred) showUI();
    else if (isIOS && !isInApp) showUI();
    else if (alreadyInstalled) hideUI();
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', showUI);
    else showUI();
  });

  window.addEventListener('appinstalled', function () {
    alreadyInstalled = true;
    try { localStorage.setItem(KEY_DONE, '1'); } catch (e) {}
    ga('pwa_installed', {});
    hideUI();
  });

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})();
