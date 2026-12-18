/* =========================================================
   브런치나인 게임 1·2·3탄 공통 — 게임별 BGM 플레이어
   · 페이지에 들어오면 바로 재생 (브라우저가 막으면 첫 터치에 재생)
   · 알약 버튼으로만 끈다 · OFF 는 localStorage('b9-bgm-off')로 기억 (홈페이지와 공유)
   ========================================================= */
(function bgm() {
  var audio = document.getElementById('bgmAudio');
  var btn = document.getElementById('bgmToggle');
  if (!audio || !btn) return;

  var VOL = 0.26;
  var FADE_MS = 900;
  var GAME = audio.getAttribute('data-game') || '';
  var stateEl = btn.querySelector('.bgm-txt b');
  var fadeTimer = null;
  var on = false;          /* 지금 재생 중인가 */
  var askedOff = false;    /* 손님이 직접 BGM OFF를 누른 적이 있는가 */
  var gestureBound = false;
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
      window.gtag('event', 'game_bgm_toggle', { state: state ? 'on' : 'off', method: how || 'click', game: GAME });
    }
    if (typeof window.b9track === 'function') {
      try { window.b9track('game_bgm_toggle', { state: state ? 'on' : 'off', game: GAME }); } catch (e) {}
    }
  }

  /* 버튼 표시: 재생 중이면 'BGM OFF'(누르면 끔), 꺼져 있으면 'BGM ON'(누르면 켬) */
  function paint(state) {
    on = !!state;
    btn.classList.toggle('is-on', on);
    btn.setAttribute('data-state', on ? 'on' : 'off');
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    var label = on ? '게임 BGM 끄기' : '게임 BGM 켜기';
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
    if (stateEl) stateEl.textContent = on ? 'OFF' : 'ON';
  }

  function start(how) {
    if (on || askedOff) return;
    paint(true);
    quietStart();
    var p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(function () {
        fadeTo(VOL);
        fire(true, how);
        unbindGesture();
      }).catch(function () {
        /* 브라우저가 자동 재생을 막았다 — 첫 제스처에서 곧바로 다시 시도한다 */
        paint(false);
        bindGesture();
      });
    } else {
      fadeTo(VOL);
      fire(true, how);
    }
  }

  function turnOff() {
    askedOff = true;
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
    paint(false);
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
    start('click');
  }

  var GESTURES = ['pointerdown', 'touchstart', 'mousedown', 'click', 'keydown'];
  function firstGesture(e) {
    if (e && e.target && e.target.closest && e.target.closest('#bgmToggle')) return;
    unbindGesture();
    start('gesture');
  }
  function bindGesture() {
    if (gestureBound || on || askedOff) return;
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
    if (on) turnOff(); else turnOn();
  });

  paint(false);
  if (askedOff) {
    audio.pause();
    return;
  }
  start('autoplay');
  bindGesture();

  window.addEventListener('pagehide', function () { stopFade(); }, { once: true });
})();
