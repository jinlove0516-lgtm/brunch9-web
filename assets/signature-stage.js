/* =========================================================
   BRUNCH NINE · 홈 메인 시그니처 스테이지
   상황·기분 칩을 고르면 그 접시가 화면 가득 뜨고,
   예약 · 전체 메뉴 · 길찾기 · 게임으로 바로 이어진다.
   데이터 단일 출처: /showcase/menu.js (menu-data/*.json 에서 생성)
   ========================================================= */
(function () {
  'use strict';

  var stage = document.getElementById('signature');
  if (!stage) return;

  var DATA = window.B9_SHOWCASE;
  if (!DATA || !DATA.items || !DATA.items.length) return;  /* HTML 기본값으로 그대로 둔다 */

  var showcaseItems = DATA.items;
  var ui = DATA.ui || {};

  /* 홈 스테이지 여섯 번째 접시 — 듀록 목살 스테이크 (menu-data/13-steak.json · 실사 누끼 원본)
     기존 다섯 접시(쇼케이스)와 겹치지 않는 ‘데이트·모임’ 전용 슬라이드. */
  var STEAK = {
    id: 'duroc-pork-neck-steak',
    name: { ko: '듀록 목살 스테이크', en: 'Duroc Pork Neck Steak', ja: 'デュロック肩ロースステーキ', zh: '杜洛克猪颈牛排', fr: "Steak d'échine de porc Duroc" },
    cat: { ko: '스테이크', en: 'Steak', ja: 'ステーキ', zh: '牛排', fr: 'Steak' },
    desc: {
      ko: '구운 듀록 목살에 흑미밥과 구운 채소, 특제소스와 와사비를 곁들입니다.',
      en: 'Grilled Duroc pork neck with black rice, roasted vegetables, house sauce and wasabi.',
      ja: '焼いたデュロック肩ロースに黒米ご飯と焼き野菜、特製ソースとわさびを添えます。',
      zh: '烤杜洛克猪颈肉配黑米饭与烤蔬菜，附特制酱与芥末。',
      fr: 'Échine de porc Duroc grillée, riz noir et légumes rôtis, sauce maison et wasabi.'
    },
    serves: null,
    price: '18,900',
    set: null,
    wm: ['DUROC', 'STEAK'],
    palette: { bg: '#4E3A30', bg2: '#2A1C15', ink: '#FFF4E6', accent: '#E8C9A2', active: '#2A1C15' },
    img: '/assets/showcase/duroc-pork-neck-steak.webp',
    thumb: '/assets/showcase/duroc-pork-neck-steak-thumb.webp'
  };

  /* 칩 순서 = 슬라이드 순서 (1:1). 탭·‹ › 화살표 모두 이 순서를 건너뛰기 없이 따른다. */
  var HERO_ORDER = [
    'creme-brulee-french-toast',
    'dual-sampler',
    'bacon-cream-gnocchi',
    'spicy-rose-linguine',
    'warm-mediterranean-salad',
    'duroc-pork-neck-steak'
  ];
  function findItem(id) {
    for (var k = 0; k < showcaseItems.length; k++) if (showcaseItems[k].id === id) return showcaseItems[k];
    if (id === STEAK.id) return STEAK;
    return null;
  }
  var items = HERO_ORDER.map(findItem).filter(Boolean);
  if (!items.length) items = showcaseItems;
  var LANGS = ['ko', 'en', 'ja', 'zh', 'fr'];
  var reduceQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduce = !!(reduceQ && reduceQ.matches);

  var el = {
    bgA: stage.querySelector('.sh-bg-a'),
    bgB: stage.querySelector('.sh-bg-b'),
    wm: stage.querySelector('.sh-watermark'),
    wm1: document.getElementById('shWm1'),
    wm2: document.getElementById('shWm2'),
    award: document.getElementById('shAward'),
    h1: document.getElementById('stageTitle'),
    prompt: document.getElementById('shPrompt'),
    chips: document.getElementById('shChips'),
    cat: document.getElementById('shCat'),
    count: document.getElementById('shCount'),
    nameEn: document.getElementById('shNameEn'),
    nameKo: document.getElementById('shNameKo'),
    desc: document.getElementById('shDesc'),
    price: document.getElementById('shPrice'),
    serves: document.getElementById('shServes'),
    set: document.getElementById('shSet'),
    reserve: document.getElementById('shReserve'),
    menuAll: document.getElementById('shMenuAllTxt'),
    map: document.getElementById('shMap'),
    game: document.getElementById('shGame'),
    showcase: document.getElementById('shShowcase'),
    imgA: document.getElementById('shImgA'),
    imgB: document.getElementById('shImgB'),
    prev: document.getElementById('shPrev'),
    next: document.getElementById('shNext'),
    railList: document.getElementById('shRailList'),
    railTitle: document.getElementById('shRailTitle'),
    railCount: document.getElementById('shRailCount'),
    railPrev: document.getElementById('shRailPrev'),
    railNext: document.getElementById('shRailNext'),
    ticks: document.getElementById('shTicks'),
    hint: document.getElementById('shHint'),
    hintCount: document.getElementById('shHintCount'),
    meta: document.getElementById('shMeta'),
    live: document.getElementById('shLive')
  };

  /* ---------- 색: 접시마다 배경이 바뀐다 (홈에서는 한 톤 깊게) ---------- */
  var PALETTE = {
    'creme-brulee-french-toast': { bg: '#8A5227', bg2: '#4A280F', accent: '#F3C68B', deep: '#43230C' },
    'dual-sampler':             { bg: '#24314A', bg2: '#121B2B', accent: '#D8B36A', deep: '#0F1725' },
    'bacon-cream-gnocchi':    { bg: '#7E5A3C', bg2: '#412C1C', accent: '#EBCBA2', deep: '#332013' },
    'spicy-rose-linguine':      { bg: '#96443C', bg2: '#581F1C', accent: '#F2C1AF', deep: '#481714' },
    'warm-mediterranean-salad': { bg: '#5F6E48', bg2: '#333E26', accent: '#DDE4C2', deep: '#2A3420' },
    'duroc-pork-neck-steak':    { bg: '#4E3A30', bg2: '#2A1C15', accent: '#E8C9A2', deep: '#241812' }
  };
  var FALLBACK_PALETTE = { bg: '#0F3A2C', bg2: '#08251B', accent: '#D8B36A', deep: '#08251B' };
  function paletteOf(it) { return PALETTE[it.id] || (it.palette ? { bg: it.palette.bg2, bg2: it.palette.bg2, accent: it.palette.accent, deep: it.palette.active } : FALLBACK_PALETTE); }

  /* ---------- 상황 칩: 칩을 고르면 그 접시로 ---------- */
  var CHIPS = [
    { id: 'creme-brulee-french-toast', label: { ko: '달콤한 디저트', en: 'Sweet dessert', ja: '甘いデザート', zh: '甜点时间', fr: 'Douceur sucrée' } },
    { id: 'dual-sampler', label: { ko: '든든한 아침', en: 'Filling breakfast', ja: 'しっかり朝食', zh: '吃饱早餐', fr: 'Petit-déj copieux' } },
    { id: 'bacon-cream-gnocchi', label: { ko: '꾸덕한 크림 뇨끼', en: 'Creamy gnocchi', ja: '濃厚クリームニョッキ', zh: '浓郁奶油玉棋', fr: 'Gnocchi crémeux' } },
    { id: 'spicy-rose-linguine', label: { ko: '매콤한 파스타', en: 'Spicy pasta', ja: 'ピリ辛パスタ', zh: '香辣意面', fr: 'Pâtes relevées' } },
    { id: 'warm-mediterranean-salad', label: { ko: '지중해식 웜 샐러드', en: 'Warm Mediterranean salad', ja: '温かい地中海風サラダ', zh: '温地中海沙拉', fr: 'Salade tiède méditerranéenne' } },
    { id: 'duroc-pork-neck-steak', label: { ko: '데이트·모임', en: 'Date & friends', ja: 'デート・集まり', zh: '约会·聚会', fr: 'Rencontre & amis' } }
  ];

  /* ---------- 문구 ---------- */
  var UI = {
    award: {
      ko: '블루리본 서베이 서울 2027 선정',
      en: '2027 Blue Ribbon Survey, Seoul',
      ja: 'ブルーリボンサーベイ ソウル2027 選定',
      zh: '2027 蓝丝带首尔榜单',
      fr: 'Sélection Blue Ribbon Séoul 2027'
    },
    h1: {
      ko: '마곡의 아침을, <em>한 접시</em> 가득.',
      en: 'Mornings in Magok, <em>all on one plate</em>.',
      ja: 'マゴクの朝を、<em>一皿</em>に。',
      zh: '麻谷的早晨，<em>盛满一盘</em>。',
      fr: 'Le matin à Magok, <em>tout sur une assiette</em>.'
    },
    prompt: {
      ko: '오늘은 어떤 날인가요?',
      en: 'What kind of day is it?',
      ja: '今日はどんな日？',
      zh: '今天是什么样的日子？',
      fr: "C'est quoi, aujourd'hui ?"
    },
    menuAll: {
      ko: '197가지 전체 메뉴판',
      en: 'Full menu · 197',
      ja: '全メニュー197品',
      zh: '完整菜单197种',
      fr: 'Carte complète · 197'
    },
    hint: {
      ko: '취향을 고르면 메뉴가 바로 뜹니다 · ← → 로도 넘겨요',
      en: 'Pick a taste — the menu pops right up · arrow keys work too',
      ja: '好みを選ぶとメニューがすぐ表示 · ← → でも切替',
      zh: '选择口味，菜单即刻呈现 · 也可用 ← → 切换',
      fr: 'Choisissez vos envies, le menu s’affiche aussitôt · touches ← → aussi'
    },
    hintM: {
      ko: '좌우로 넘겨 보세요',
      en: 'Swipe to browse',
      ja: '左右にスワイプ',
      zh: '左右滑动查看',
      fr: 'Balayez pour parcourir'
    },
    railTitle: {
      ko: '오늘의 여섯 접시',
      en: 'Six plates',
      ja: '6つの皿',
      zh: '六道招牌',
      fr: 'Six assiettes'
    },
    map: { ko: '길찾기', en: 'Directions', ja: '地図', zh: '导航', fr: 'Itinéraire' },
    game: { ko: '테이블 게임 3종', en: 'Table games', ja: 'テーブルゲーム3種', zh: '桌游3种', fr: 'Jeux de table' },
    showcase: { ko: '풀스크린 쇼케이스', en: 'Full-screen showcase', ja: 'フルスクリーン', zh: '全屏展示', fr: 'Plein écran' },
    meta: {
      ko: ['마곡역 도보 10분', '연중무휴 · 브레이크타임 없음', '주차 1시간 15분 무료'],
      en: ['Magok Stn. 10 min', 'Open daily · no break', '75 min free parking'],
      ja: ['マゴク駅 徒歩10分', '年中無休・休憩なし', '駐車75分無料'],
      zh: ['麻谷站步行10分', '全年无休', '免费停车75分钟'],
      fr: ['Magok, 10 min à pied', 'Tous les jours', '75 min de parking offert']
    },
    prev: { ko: '이전 접시', en: 'Previous dish', ja: '前の皿', zh: '上一道', fr: 'Plat précédent' },
    next: { ko: '다음 접시', en: 'Next dish', ja: '次の皿', zh: '下一道', fr: 'Plat suivant' },
    reserve: { ko: '네이버 예약', en: 'Book on Naver', ja: 'NAVER予約', zh: 'NAVER预约', fr: 'Réserver' }
  };

  var lang = 'ko';
  var state = { index: 0, chip: 0, animating: false, gen: 0 };
  var curLayer = 0;                 /* 0 = A */
  var layers = [el.bgA, el.bgB];

  function L(obj) { return (obj && (obj[lang] || obj.ko)) || ''; }
  /* 메뉴판 JSON의 짧은 이름 대신 스테이지에서 보여 줄 한글 풀네임 */
  var FULL_KO = {
    'bacon-cream-gnocchi': '베이컨 크림 뇨끼',
    'spicy-rose-linguine': '스파이시 로제 크림 파스타'
  };
  function nameOf(it, l) {
    if (l === 'ko' && FULL_KO[it.id]) return FULL_KO[it.id];
    return (it.name && (it.name[l] || it.name.ko)) || '';
  }
  function priceText(num) { return num ? (lang === 'ko' ? num + '원' : '₩' + num) : ''; }
  function priceHTML(num) {
    if (!num) return '';
    return lang === 'ko' ? num + '원' : '<i class="sh-cur">₩</i>' + num;
  }
  function emit(name, params) { if (typeof window.gtag === 'function') window.gtag('event', name, params || {}); }

  /* ---------- 공통 애니메이션 ---------- */
  function animate(node, frames, opts) {
    if (!node) return Promise.resolve();
    if (reduce || !node.animate) {
      var last = frames[frames.length - 1];
      Object.keys(last).forEach(function (k) {
        if (k !== 'offset' && k !== 'easing') node.style[k] = last[k];
      });
      return Promise.resolve();
    }
    return node.animate(frames, opts).finished.catch(function () {});
  }

  /* ---------- 레일 ---------- */
  function buildRail() {
    el.railList.innerHTML = '';
    el.ticks.innerHTML = '';
    items.forEach(function (it, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'sh-rail-item';
      b.setAttribute('aria-current', 'false');
      b.innerHTML =
        '<span class="sh-rthumb"><img loading="lazy" decoding="async" alt="" width="44" height="44"></span>' +
        '<span class="sh-rtxt"><span class="sh-rname"></span><span class="sh-ren"></span></span>' +
        '<span class="sh-rprice"></span>';
      b.addEventListener('click', function () { userMove(i, i > state.index ? 1 : -1, true); });
      el.railList.appendChild(b);
      var tick = document.createElement('span');
      tick.className = 'sh-tick';
      el.ticks.appendChild(tick);
    });
  }

  function paintRail() {
    var rows = el.railList.children;
    var ticks = el.ticks.children;
    items.forEach(function (it, i) {
      var row = rows[i];
      if (!row) return;
      row.setAttribute('aria-current', i === state.index ? 'true' : 'false');
      var thumbImg = row.querySelector('.sh-rthumb img');
      thumbImg.src = it.thumb;
      thumbImg.alt = nameOf(it, lang) + ' 썸네일';
      row.querySelector('.sh-rname').textContent = nameOf(it, lang);
      row.querySelector('.sh-ren').textContent = it.name.en;
      row.querySelector('.sh-rprice').textContent = priceText(it.price);
      if (ticks[i]) ticks[i].classList.toggle('is-on', i === state.index);
    });
    el.railTitle.textContent = L(UI.railTitle);
    el.railList.setAttribute('aria-label', L(UI.railTitle));
  }

  /* ---------- 칩 ---------- */
  function buildChips() {
    el.chips.innerHTML = '';
    CHIPS.forEach(function (chip, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'sh-chip';
      b.setAttribute('aria-pressed', 'false');
      b.dataset.chip = String(i);
      b.addEventListener('click', function () {
        /* 칩 순서 = 슬라이드 순서 (1:1) — 같은 순번의 접시로 바로 이동한다 */
        var target = i;
        if (!items[target] || items[target].id !== chip.id) {
          target = -1;
          for (var t = 0; t < items.length; t++) if (items[t].id === chip.id) { target = t; break; }
        }
        if (target < 0) return;
        state.chip = i;
        if (target === state.index) { paintChips(); return; }
        userMove(target, target > state.index ? 1 : -1, true, 'chip');
        emit('stage_chip', { situation: chip.label.en, item_id: chip.id, lang: lang });
      });
      el.chips.appendChild(b);
    });
  }

  function chipsFor(id) {
    for (var c = 0; c < CHIPS.length; c++) { if (CHIPS[c].id === id) return c; }
    return 0;
  }

  function paintChips() {
    var activeChip = typeof state.chip === 'number' ? state.chip : chipsFor(items[state.index].id);
    Array.prototype.forEach.call(el.chips.children, function (b, i) {
      b.textContent = L(CHIPS[i].label);
      var on = i === activeChip;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* ---------- 배경 ---------- */
  function applyPalette(p) {
    stage.style.setProperty('--sh-bg', p.bg);
    stage.style.setProperty('--sh-bg2', p.bg2);
    stage.style.setProperty('--sh-accent', p.accent);
    stage.style.setProperty('--sh-deep', p.deep);
  }

  function swapBackground(p) {
    var incoming = layers[1 - curLayer];
    incoming.style.setProperty('--bg1', p.bg);
    incoming.style.setProperty('--bg2', p.bg2);
    incoming.classList.add('is-on');
    layers[curLayer].classList.remove('is-on');
    curLayer = 1 - curLayer;
  }

  /* ---------- 텍스트 ---------- */
  function paintText() {
    var it = items[state.index];
    var total = items.length;
    var count = (state.index + 1 < 10 ? '0' : '') + (state.index + 1) + ' / ' + (total < 10 ? '0' : '') + total;
    el.cat.textContent = it.cat[lang] || it.cat.ko;
    el.count.textContent = count;
    el.railCount.textContent = count;
    el.hintCount.textContent = count;
    el.nameEn.textContent = it.name.en;
    var localName = nameOf(it, lang);
    el.nameKo.textContent = localName;
    el.nameKo.hidden = (localName === it.name.en);
    el.desc.textContent = it.desc[lang] || it.desc.ko;
    el.price.innerHTML = priceHTML(it.price);
    if (it.serves) {
      el.serves.textContent = it.serves[lang] || it.serves.ko;
      el.serves.hidden = false;
    } else {
      el.serves.hidden = true;
      el.serves.textContent = '';
    }
    if (it.set) {
      el.set.hidden = false;
      el.set.innerHTML = '<i>' + ((ui.setOne && (ui.setOne[lang] || ui.setOne.ko)) || 'SET · 음료 1잔') + '</i><b>' + priceText(it.set) + '</b>';
    } else {
      el.set.hidden = true;
      el.set.innerHTML = '';
    }
    el.wm1.textContent = it.wm[0];
    el.wm2.textContent = it.wm[1];
    el.imgA.alt = nameOf(it, lang);
  }

  function paintUI() {
    el.award.textContent = L(UI.award);
    el.h1.innerHTML = L(UI.h1);
    el.prompt.textContent = L(UI.prompt);
    el.reserve.textContent = L(UI.reserve);
    el.menuAll.textContent = L(UI.menuAll);
    if (el.map) el.map.textContent = L(UI.map);
    if (el.game) el.game.textContent = L(UI.game);
    if (el.showcase) el.showcase.textContent = L(UI.showcase);
    el.hint.textContent = window.matchMedia('(max-width:920px)').matches ? L(UI.hintM) : L(UI.hint);
    el.prev.setAttribute('aria-label', L(UI.prev));
    el.next.setAttribute('aria-label', L(UI.next));
    if (el.railPrev) el.railPrev.setAttribute('aria-label', L(UI.prev));
    if (el.railNext) el.railNext.setAttribute('aria-label', L(UI.next));
    var meta = UI.meta[lang] || UI.meta.ko;
    el.meta.innerHTML = meta.map(function (m) { return '<li>' + m + '</li>'; }).join('');
    if (el.showcase) el.showcase.setAttribute('href', '/showcase/' + (lang !== 'ko' ? '?lang=' + lang : ''));
    el.chips.setAttribute('aria-label', ({
      ko: '상황·기분으로 고르기', en: 'Choose by moment or mood', ja: 'シーン・気分で選ぶ',
      zh: '按场景或心情选择', fr: 'Choisir selon le moment'
    })[lang] || '상황·기분으로 고르기');
  }

  /* ---------- 이미지 ---------- */
  function commitImage() {
    var it = items[state.index];
    [el.imgA, el.imgB].forEach(function (n) {
      if (n.getAnimations) n.getAnimations().forEach(function (a) { a.cancel(); });
    });
    el.imgA.src = it.img;
    el.imgA.alt = nameOf(it, lang);
    el.imgA.style.opacity = '1';
    el.imgA.style.transform = 'none';
    el.imgB.style.opacity = '0';
    el.imgB.style.transform = 'none';
    el.imgB.alt = nameOf(it, lang);
  }

  /* ---------- 전환 ---------- */
  function move(to, dir, absolute, via) {
    if (typeof to !== 'number') return;
    var n = items.length;
    var nextIndex = absolute ? Math.max(0, Math.min(n - 1, to)) : (state.index + to + n) % n;
    if (nextIndex === state.index) { scheduleAutoplay(); return; }

    if (state.animating) {
      [el.imgA, el.imgB].forEach(function (node) {
        if (node.getAnimations) node.getAnimations().forEach(function (a) { a.cancel(); });
      });
      commitImage();
      state.animating = false;
    }
    state.animating = true;
    state.gen++;
    var gen = state.gen;

    var prevIndex = state.index;
    state.index = nextIndex;
    var it = items[state.index];
    if (via !== 'chip') state.chip = chipsFor(it.id);
    var d = dir || (nextIndex > prevIndex ? 1 : -1);
    var p = paletteOf(it);

    applyPalette(p);
    stage.setAttribute('data-item', it.id);
    swapBackground(p);
    paintText();
    paintChips();
    paintRail();
    if (el.live && via !== 'auto') el.live.textContent = nameOf(it, lang) + ' · ' + priceText(it.price);

    /* 텍스트 살짝 떠오르기 — 경쾌하게 (총 ~0.3초) */
    [el.nameEn.parentNode, el.desc, el.price].forEach(function (node, i) {
      animate(node, [
        { opacity: 0, transform: 'translateY(' + (12 * d) + 'px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: reduce ? 1 : 280, delay: reduce ? 0 : i * 35, easing: 'cubic-bezier(.16,1,.3,1)' });
    });

    el.wm.classList.add('is-swapping');
    setTimeout(function () { el.wm.classList.remove('is-swapping'); }, reduce ? 0 : 160);

    /* 접시 — 새 사진이 준비된 뒤에 바꾼다(느린 회선에서 옛 접시가 남지 않게).
       모든 접시는 진입 직후 미리 받아 두므로 보통은 즉시 시작한다. */
    var b = el.imgB;
    b.alt = nameOf(it, lang);
    b.style.opacity = '0';
    var inFrames = [
      { opacity: 0, transform: 'translate3d(' + (36 * d) + 'px,0,0) scale(.9) rotate(' + (d * 3) + 'deg)' },
      { opacity: 1, transform: 'translate3d(0,0,0) scale(1) rotate(0deg)' }
    ];
    var outFrames = [
      { opacity: 1, transform: 'translate3d(0,0,0) scale(1)' },
      { opacity: 0, transform: 'translate3d(' + (-42 * d) + 'px,0,0) scale(.94) rotate(' + (-d * 2) + 'deg)' }
    ];
    var started = false;
    function startSwap() {
      if (started || gen !== state.gen) return;
      started = true;
      b.onload = null;
      b.onerror = null;
      b.style.opacity = '';
      var p1 = animate(b, inFrames, { duration: reduce ? 1 : 300, easing: 'cubic-bezier(.16,1,.3,1)' });
      var p2 = animate(el.imgA, outFrames, { duration: reduce ? 1 : 240, easing: 'cubic-bezier(.4,0,.2,1)' });
      Promise.all([p1, p2]).then(function () {
        if (gen !== state.gen) return;
        commitImage();
        state.animating = false;
      });
    }
    preloadAll();                       /* 아직 안 했으면 지금이라도 미리 받기 시작 */
    b.src = it.img;
    if (preloadReady[it.img] || (b.complete && b.naturalWidth)) {
      startSwap();                      /* 이미 받아 둔 접시 — 기다리지 않고 즉시 전환 */
    } else {
      b.onload = startSwap;
      b.onerror = startSwap;
      setTimeout(startSwap, 180);
    }

    emit('stage_switch', { item_id: it.id, item_name: it.name.en, index: state.index + 1, via: via || 'auto', lang: lang });
    scheduleAutoplay();
  }

  function userMove(to, d, absolute, via) {
    move(to, d, absolute, via || 'user');
    scheduleAutoplay(AUTOPLAY_PAUSE_MS);
  }

  /* ---------- 자동 전환 ---------- */
  var AUTOPLAY_MS = 7000;
  var AUTOPLAY_PAUSE_MS = 14000;
  var autoplayTimer = null;
  var inView = true;
  var hovered = false;

  function stopAutoplay() {
    if (autoplayTimer) { clearTimeout(autoplayTimer); autoplayTimer = null; }
  }

  function scheduleAutoplay(delay) {
    stopAutoplay();
    if (reduce || document.hidden || !inView || hovered) return;
    autoplayTimer = setTimeout(function () {
      autoplayTimer = null;
      if (document.hidden || !inView || hovered) return;
      move(1, 1, false, 'auto');
    }, typeof delay === 'number' ? delay : AUTOPLAY_MS);
  }

  /* ---------- 입력 ---------- */
  el.prev.addEventListener('click', function () { userMove(-1, -1, false, 'arrow'); });
  el.next.addEventListener('click', function () { userMove(1, 1, false, 'arrow'); });
  if (el.railPrev) el.railPrev.addEventListener('click', function () { userMove(-1, -1, false, 'rail'); });
  if (el.railNext) el.railNext.addEventListener('click', function () { userMove(1, 1, false, 'rail'); });

  /* 키보드: 스테이지가 화면 위쪽에 있을 때만 (아래로 내려가면 페이지 스크롤을 방해하지 않는다) */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    var t = e.target;
    if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    if (document.body.classList.contains('nav-open')) return;
    var r = stage.getBoundingClientRect();
    var visible = r.bottom > 120 && r.top > -r.height * 0.7;
    if (!visible) return;
    if (window.scrollY > stage.offsetHeight * 0.8) return;
    e.preventDefault();
    var kd = e.key === 'ArrowRight' ? 1 : -1;
    userMove(kd, kd, false, 'key');
  });

  /* 마우스 드래그 · 터치 스와이프 (접시 위에서만) */
  var dish = document.getElementById('shDish');
  var drag = null;
  var touch = null;

  if (dish) {
    dish.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse') return;
      drag = { x: e.clientX, moved: 0 };
      dish.setPointerCapture && dish.setPointerCapture(e.pointerId);
    });
    dish.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      drag.moved = dx;
      var damp = Math.max(-130, Math.min(130, dx * 0.6));
      el.imgA.style.transform = 'translate3d(' + damp + 'px,0,0) rotate(' + damp / 70 + 'deg)';
      el.imgA.style.opacity = String(1 - Math.min(.4, Math.abs(damp) / 340));
    });
    dish.addEventListener('pointerup', function () {
      if (!drag) return;
      var dx = drag.moved;
      drag = null;
      if (Math.abs(dx) > 70) {
        el.imgA.style.transform = 'none';
        el.imgA.style.opacity = '1';
        var dd = dx < 0 ? 1 : -1;
        userMove(dd, dd, false, 'drag');
      } else {
        animate(el.imgA, [{ transform: el.imgA.style.transform, opacity: el.imgA.style.opacity }, { transform: 'none', opacity: 1 }],
          { duration: 300, easing: 'cubic-bezier(.16,1,.3,1)' });
      }
    });
    dish.addEventListener('pointercancel', function () {
      drag = null;
      el.imgA.style.transform = 'none';
      el.imgA.style.opacity = '1';
    });
  }

  stage.addEventListener('touchstart', function (e) {
    if (e.target.closest('.sh-chips') || e.target.closest('.sh-rail')) { touch = null; return; }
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
    if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.4 && dt < 700) {
      var sd = dx < 0 ? 1 : -1;
      userMove(sd, sd, false, 'swipe');
    }
  }, { passive: true });

  /* 마우스가 올라와 있으면 자동 전환을 멈춘다 */
  stage.addEventListener('mouseenter', function () { hovered = true; stopAutoplay(); });
  stage.addEventListener('mouseleave', function () { hovered = false; scheduleAutoplay(); });
  stage.addEventListener('focusin', function () { hovered = true; stopAutoplay(); });
  stage.addEventListener('focusout', function (e) {
    if (stage.contains(e.relatedTarget)) return;
    hovered = false;
    scheduleAutoplay();
  });

  /* 화면에 보일 때만 자동 전환 */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        inView = en.isIntersecting;
        document.body.classList.toggle('stage-view', inView);
        if (inView) scheduleAutoplay(); else stopAutoplay();
      });
    }, { threshold: 0.35 }).observe(stage);
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopAutoplay(); else scheduleAutoplay();
  });

  if (reduceQ && reduceQ.addEventListener) {
    reduceQ.addEventListener('change', function () {
      reduce = reduceQ.matches;
      if (reduce) stopAutoplay(); else scheduleAutoplay();
    });
  }

  /* ---------- 스테이지 높이: 헤더 + 시즌 스트립을 뺀 첫 화면 ---------- */
  function setChrome() {
    var strip = document.querySelector('.holiday-strip');
    var header = document.querySelector('.site-header');
    var h = (strip ? strip.offsetHeight : 0) + (header ? header.offsetHeight : 0);
    stage.style.setProperty('--sh-chrome', h + 'px');
  }
  setChrome();
  window.addEventListener('resize', setChrome);
  window.addEventListener('load', setChrome);

  /* ---------- 언어 ---------- */
  function readLang() {
    var l = window.b9Lang;
    if (!l) {
      try { var q = new URLSearchParams(location.search).get('lang'); if (q) l = q; } catch (e) {}
    }
    if (!l) l = document.documentElement.getAttribute('data-lang');
    return LANGS.indexOf(l) > -1 ? l : 'ko';
  }

  function relang(next) {
    lang = LANGS.indexOf(next) > -1 ? next : 'ko';
    var it = items[state.index];
    applyPalette(paletteOf(it));
    paintUI();
    paintChips();
    paintText();
    paintRail();
    el.hint.textContent = window.matchMedia('(max-width:920px)').matches ? L(UI.hintM) : L(UI.hint);
  }

  document.addEventListener('b9:lang', function () { relang(readLang()); });

  /* ---------- 시작 ---------- */
  lang = readLang();
  buildChips();
  buildRail();
  var first = items[0];
  state.chip = 0;
  stage.setAttribute('data-item', first.id);
  applyPalette(paletteOf(first));
  layers[0].style.setProperty('--bg1', paletteOf(first).bg);
  layers[0].style.setProperty('--bg2', paletteOf(first).bg2);
  layers[0].classList.add('is-on');
  el.imgA.src = first.img;
  el.imgA.alt = nameOf(first, lang);
  paintUI();
  paintChips();
  paintText();
  paintRail();
  state.index = 0;

  scheduleAutoplay(AUTOPLAY_MS + 1500);
  emit('stage_view', { item_id: first.id, lang: lang });

  /* 여섯 접시 미리 받기 — 첫 화면이 그려지자마자 바로 내려받아 탭·화살표 클릭 즉시 뜨게 */
  var preloadedImages = [];
  var preloadReady = {};
  var preloadStarted = false;
  function preloadAll() {
    if (preloadStarted) return;
    preloadStarted = true;
    items.forEach(function (it) {
      var im = new Image();
      im.decoding = 'async';
      im.onload = function () { preloadReady[it.img] = true; };
      im.src = it.img;
      preloadedImages.push(im);
      if (im.decode) im.decode().then(function () { preloadReady[it.img] = true; }).catch(function () {});
    });
  }
  if (window.requestAnimationFrame) window.requestAnimationFrame(preloadAll);
  else setTimeout(preloadAll, 0);
})();
