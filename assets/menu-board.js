/* =========================================================
   BRUNCH NINE · 3.1 전체 메뉴판 (카테고리 탭)
   - 한국어는 index.html 에 미리 그려 둔 정적 HTML 을 그대로 쓴다.
   - 영·일·중·프로 볼 때만 assets/menu-data.js 를 받아 다시 그린다.
   ========================================================= */
(function () {
  'use strict';

  var board = document.querySelector('[data-menu-board]');
  if (!board) return;

  var LANGS = ['ko', 'en', 'ja', 'zh', 'fr'];
  var koHTML = board.innerHTML;          /* 정적 한국어 원본 */
  var rendered = false;
  var data = window.B9_MENU || null;
  var loading = false;
  var waiting = [];
  var activeTab = null;

  function lang() {
    var l = window.b9Lang || document.documentElement.getAttribute('data-lang') || 'ko';
    return LANGS.indexOf(l) >= 0 ? l : 'ko';
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function ensureData(cb) {
    if (data) { cb(); return; }
    waiting.push(cb);
    if (loading) return;
    loading = true;
    var s = document.createElement('script');
    s.src = 'assets/menu-data.js?v=20261207fr';
    s.onload = function () {
      data = window.B9_MENU;
      var q = waiting; waiting = [];
      q.forEach(function (fn) { try { fn(); } catch (e) {} });
    };
    s.onerror = function () { loading = false; };
    document.head.appendChild(s);
  }

  /* 가격 앞 표기(Glass / Bottle 750ml)의 언어별 이름 */
  var PAIR_LABEL = { fr: { 'Glass': 'Verre', 'Bottle 750ml': 'Bouteille 750 ml' } };

  function priceHtml(p, l) {
    return l === 'ko'
      ? '<span class="mb-num">' + p + '</span><span class="mb-won">원</span>'
      : '<span class="mb-num">₩' + p + '</span>';
  }

  function itemHtml(it, l) {
    var ui = data.ui;
    var n = it.n[l];
    var sub = it.s ? (it.s[l] || '') : '';
    var out = '<li class="mb-item"' + (it.id ? ' data-mb-id="' + it.id + '"' : '') + '><div class="mb-row">';
    out += '<p class="mb-name">' + esc(n) + (sub ? ' <span class="mb-sub">' + esc(sub) + '</span>' : '') + '</p>';
    out += '<span class="mb-lead"></span>';
    if (it.prices) {
      out += '<p class="mb-price mb-price--pairs">';
      it.prices.forEach(function (pr) {
        out += '<span class="mb-pair"><i>' + esc((PAIR_LABEL[l] && PAIR_LABEL[l][pr.k]) || pr.k) + '</i>' + priceHtml(pr.v, l) + '</span>';
      });
      out += '</p>';
    } else {
      out += '<p class="mb-price">' + priceHtml(it.p, l) + '</p>';
    }
    out += '</div>';
    if (it.set) {
      out += '<p class="mb-set"><span>' + esc(ui.setOne[l]) + '</span><b>' + priceHtml(it.set, l) + '</b></p>';
    }
    if (it.sets) {
      it.sets.forEach(function (st) {
        var lbl = ui.setDrinks[l].replace('{n}', st.drinks);
        out += '<p class="mb-set"><span>' + esc(lbl) + '</span><b>' + priceHtml(st.price, l) + '</b></p>';
      });
    }
    if (it.d) out += '<p class="mb-desc">' + esc(it.d[l]) + '</p>';
    out += '</li>';
    return out;
  }

  function panelHtml(tab, l, isActive) {
    var ui = data.ui;
    var out = '<section class="mb-panel" id="mbp-' + tab.id + '" role="tabpanel" aria-labelledby="mbt-' + tab.id +
      '" data-mb-panel="' + tab.id + '"' + (isActive ? '' : ' hidden') + '>';
    if (tab.intro) out += '<p class="mb-intro">' + esc(tab.intro[l]) + '</p>';
    if (tab.sections) {
      out += '<div class="mb-info">';
      tab.sections.forEach(function (sec) {
        out += '<div class="mb-info-block"><h4>' + esc(sec.title[l]) + '</h4>';
        sec.lines.forEach(function (ln) { out += '<p>' + esc(ln[l]) + '</p>'; });
        out += '</div>';
      });
      out += '</div>';
    }
    (tab.notes || []).forEach(function (key) {
      out += '<p class="mb-note-line">* ' + esc(data.notes[key][l]) + '</p>';
    });
    (tab.groups || []).forEach(function (grp) {
      out += '<div class="mb-group' + (grp.compact ? ' mb-group--compact' : '') + '">';
      if (grp.label) out += '<h4 class="mb-group-title">' + esc(grp.label[l]) + '</h4>';
      out += '<ul class="mb-list">';
      grp.items.forEach(function (it) { out += itemHtml(it, l); });
      out += '</ul></div>';
    });
    (tab.footerNotes || []).forEach(function (key) {
      out += '<p class="mb-note-line mb-note-line--foot">* ' + esc(data.notes[key][l]) + '</p>';
    });
    out += '</section>';
    return out;
  }

  function boardHtml(l) {
    var ui = data.ui;
    var tabs = data.tabs;
    var out = '<div class="menu-board-head reveal is-visible">';
    out += '<p class="eyebrow"><span class="eyebrow-dot"></span>FULL MENU · 3.1</p>';
    out += '<h3 class="menu-board-title" id="menuBoardTitle">' + esc(ui.menuBoardTitle[l]) + '</h3>';
    out += '<p class="menu-board-desc">' + esc(ui.menuBoardDesc[l]) + '</p></div>';
    out += '<div class="mb-tabs" role="tablist" aria-label="' + esc(ui.tabLabel[l]) + '" data-mb-tabs>';
    tabs.forEach(function (tab, i) {
      var on = activeTab ? tab.id === activeTab : i === 0;
      out += '<button type="button" class="mb-tab' + (on ? ' is-active' : '') + '" role="tab" id="mbt-' + tab.id +
        '" aria-controls="mbp-' + tab.id + '" aria-selected="' + (on ? 'true' : 'false') +
        '" data-mb-tab="' + tab.id + '">' + esc(tab.label[l]) + '</button>';
    });
    out += '</div><div class="mb-panels" data-mb-panels>';
    tabs.forEach(function (tab, i) {
      var on = activeTab ? tab.id === activeTab : i === 0;
      out += panelHtml(tab, l, on);
    });
    out += '</div><p class="mb-footnote">' + esc(ui.priceNote[l]) + '</p>';
    return out;
  }

  function render(l) {
    if (l === 'ko') {
      if (rendered) {
        board.innerHTML = koHTML;
        rendered = false;
      }
      bindTabs();
      return;
    }
    ensureData(function () {
      if (!data) return;
      board.innerHTML = boardHtml(l);
      board.setAttribute('data-lang', l);
      rendered = true;
      bindTabs();
    });
  }

  function showTab(id) {
    activeTab = id;
    var tabs = board.querySelectorAll('[data-mb-tab]');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-mb-tab') === id;
      tabs[i].classList.toggle('is-active', on);
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
      tabs[i].tabIndex = on ? 0 : -1;
    }
    var panels = board.querySelectorAll('[data-mb-panel]');
    for (var j = 0; j < panels.length; j++) {
      var sel = panels[j].getAttribute('data-mb-panel') === id;
      if (sel) panels[j].removeAttribute('hidden');
      else panels[j].setAttribute('hidden', '');
    }
  }

  function bindTabs() {
    var list = board.querySelector('[data-mb-tabs]');
    if (!list) return;
    list.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-mb-tab]') : null;
      if (!b) return;
      showTab(b.getAttribute('data-mb-tab'));
    });
    list.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var tabs = Array.prototype.slice.call(list.querySelectorAll('[data-mb-tab]'));
      var cur = tabs.indexOf(document.activeElement);
      if (cur < 0) return;
      e.preventDefault();
      var next = tabs[(cur + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      next.focus();
      showTab(next.getAttribute('data-mb-tab'));
    });
  }

  document.addEventListener('b9:lang', function () {
    render(lang());
  });

  function boot() {
    if (lang() !== 'ko') render(lang());
    else bindTabs();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
