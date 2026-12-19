/* =========================================================
   BRUNCH NINE · 2D MENU TO REALITY (히어로 시안 · 2026-12-20)
   - 표지가 펼쳐지고 → 현재 시그니처 접시에 맞춰 메뉴판 해당 행이 골드로 켜진다.
   - 접시가 바뀔 때마다 "툭 튀어나오는" 팝 모션을 다시 재생한다.
   - 기존 signature-stage.js(5접시 회전·197가지 메뉴판·다국어)는 건드리지 않는다.
   ========================================================= */
(function () {
  'use strict';

  var stage = document.getElementById('signature');
  var board = document.getElementById('mtrBoard');
  var dish = document.getElementById('shDish');
  if (!stage || !board) return;

  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* 스테이지 5접시 → 메뉴판 3행 (01 크렘 브릴레 프렌치 토스트 · 02 베이컨 크림 뇨끼 · 03 스파이시 로제 크림 링귀니) */
  var ROW_OF = {
    'creme-brulee-french-toast': '0',
    'bacon-cream-gnocchi': '1',
    'spicy-rose-linguine': '2'
  };

  var doneTimer = null;

  function syncActive() {
    var id = stage.getAttribute('data-item') || '';
    board.setAttribute('data-active', ROW_OF.hasOwnProperty(id) ? ROW_OF[id] : 'none');
  }

  function replayPop() {
    if (!dish || reduce) return;
    dish.classList.remove('mtr-pop');
    /* 강제로 스타일을 다시 읽어 애니메이션을 처음부터 재생 */
    void dish.offsetWidth;
    dish.classList.add('mtr-pop');
  }

  function openBoard() {
    if (board.classList.contains('is-open')) return;
    board.classList.add('is-open');
    if (doneTimer) clearTimeout(doneTimer);
    doneTimer = setTimeout(function () { board.classList.add('is-done'); }, 1300);
  }

  syncActive();
  if (reduce) {
    board.classList.add('is-open', 'is-done');
  }

  var obs = new MutationObserver(function () {
    syncActive();
    replayPop();
  });
  obs.observe(stage, { attributes: true, attributeFilter: ['data-item'] });

  /* 첫 진입: 표지가 펼쳐지며 접시가 툭 튀어나온다 */
  setTimeout(function () {
    openBoard();
    replayPop();
  }, reduce ? 0 : 380);
})();
