# -*- coding: utf-8 -*-
"""3.1 전체 메뉴판 데이터(JSON)를 합쳐 assets/menu-data.js 와 한국어 정적 HTML 을 만든다.

- 원본: menu-data/*.json  (00-common.json 먼저, 나머지는 파일명 순)
- 출력: assets/menu-data.js  /  index.html 의 MENU-BOARD 표시 영역
"""
import io, os, json, glob, html, sys

ROOT = os.path.dirname(os.path.abspath(__file__))  # work/brunchnine-web
DATA_DIR = os.path.join(ROOT, 'menu-data')
IDX = os.path.join(ROOT, 'index.html')
OUT_JS = os.path.join(ROOT, 'assets', 'menu-data.js')

LANGS = ['ko', 'en', 'ja', 'zh', 'fr']


def load():
    files = sorted(glob.glob(os.path.join(DATA_DIR, '*.json')))
    common = None
    tabs = []
    for f in files:
        with io.open(f, encoding='utf-8') as fh:
            d = json.load(fh)
        if os.path.basename(f).startswith('00-'):
            common = d
        else:
            tabs.append(d)
    return common, tabs


def check(node, path='root'):
    """모든 다국어 문자열이 4개 언어로 채워져 있는지 확인."""
    errs = []
    if isinstance(node, dict):
        if set(node.keys()) & set(LANGS):
            for l in LANGS:
                if not node.get(l):
                    errs.append('%s: missing %s' % (path, l))
            return errs
        for k, v in node.items():
            errs += check(v, path + '.' + str(k))
    elif isinstance(node, list):
        for i, v in enumerate(node):
            errs += check(v, path + '[%d]' % i)
    return errs


def esc(s):
    return html.escape(s, quote=False)


def price_html(p, lang='ko'):
    if lang == 'ko':
        return '<span class="mb-num">%s</span><span class="mb-won">원</span>' % p
    return '<span class="mb-num">₩%s</span>' % p


def item_html(it, common, lang='ko'):
    n = it['n'][lang]
    sub = it.get('s', {}).get(lang, '') if it.get('s') else ''
    mid = it.get('id') or ''
    out = ['<li class="mb-item"%s>' % ((' data-mb-id="%s"' % mid) if mid else '')]
    out.append('<div class="mb-row"><p class="mb-name">%s%s</p><span class="mb-lead"></span>'
               % (esc(n), (' <span class="mb-sub">%s</span>' % esc(sub)) if sub else ''))
    if 'prices' in it:
        pairs = []
        for pr in it['prices']:
            pairs.append('<span class="mb-pair"><i>%s</i>%s</span>' % (esc(pr['k']), price_html(pr['v'], lang)))
        out.append('<p class="mb-price mb-price--pairs">%s</p>' % ''.join(pairs))
    else:
        out.append('<p class="mb-price">%s</p>' % price_html(it['p'], lang))
    out.append('</div>')
    if it.get('set'):
        lbl = common['ui']['setOne'][lang]
        out.append('<p class="mb-set"><span>%s</span><b>%s</b></p>' % (esc(lbl), price_html(it['set'], lang)))
    for st in it.get('sets', []):
        lbl = common['ui']['setDrinks'][lang].replace('{n}', str(st['drinks']))
        out.append('<p class="mb-set"><span>%s</span><b>%s</b></p>' % (esc(lbl), price_html(st['price'], lang)))
    if it.get('d'):
        out.append('<p class="mb-desc">%s</p>' % esc(it['d'][lang]))
    out.append('</li>')
    return ''.join(out)


def panel_html(tab, common, lang='ko'):
    pid = 'mbp-' + tab['id']
    out = ['<section class="mb-panel" id="%s" role="tabpanel" aria-labelledby="mbt-%s" data-mb-panel="%s" hidden>'
           % (pid, tab['id'], tab['id'])]
    if tab.get('intro'):
        out.append('<p class="mb-intro">%s</p>' % esc(tab['intro'][lang]))
    if tab.get('sections'):
        out.append('<div class="mb-info">')
        for sec in tab['sections']:
            out.append('<div class="mb-info-block"><h4>%s</h4>' % esc(sec['title'][lang]))
            for ln in sec['lines']:
                out.append('<p>%s</p>' % esc(ln[lang]))
            out.append('</div>')
        out.append('</div>')
    for key in tab.get('notes', []):
        note = common['notes'][key]
        out.append('<p class="mb-note-line">* %s</p>' % esc(note[lang]))
    for gi, grp in enumerate(tab.get('groups', [])):
        cls = 'mb-group' + (' mb-group--compact' if grp.get('compact') else '')
        out.append('<div class="%s">' % cls)
        if grp.get('label'):
            out.append('<h4 class="mb-group-title">%s</h4>' % esc(grp['label'][lang]))
        out.append('<ul class="mb-list">')
        for it in grp['items']:
            out.append(item_html(it, common, lang))
        out.append('</ul></div>')
    for key in tab.get('footerNotes', []):
        note = common['notes'][key]
        out.append('<p class="mb-note-line mb-note-line--foot">* %s</p>' % esc(note[lang]))
    out.append('</section>')
    return ''.join(out)


def board_html(common, tabs, lang='ko'):
    ui = common['ui']
    out = ['<div class="menu-board" id="menu-board" data-menu-board data-lang="%s">' % lang]
    out.append('<div class="menu-board-head reveal">')
    out.append('<p class="eyebrow"><span class="eyebrow-dot"></span>FULL MENU · 3.1</p>')
    out.append('<h3 class="menu-board-title" id="menuBoardTitle">%s</h3>' % esc(ui['menuBoardTitle'][lang]))
    out.append('<p class="menu-board-desc">%s</p>' % esc(ui['menuBoardDesc'][lang]))
    out.append('</div>')
    out.append('<div class="mb-tabs" role="tablist" aria-label="%s" data-mb-tabs>' % esc(ui['tabLabel'][lang]))
    for i, tab in enumerate(tabs):
        active = ' is-active' if i == 0 else ''
        out.append('<button type="button" class="mb-tab%s" role="tab" id="mbt-%s" aria-controls="mbp-%s" '
                   'aria-selected="%s" data-mb-tab="%s">%s</button>'
                   % (active, tab['id'], tab['id'], 'true' if i == 0 else 'false', tab['id'],
                      esc(tab['label'][lang])))
    out.append('</div>')
    out.append('<div class="mb-panels" data-mb-panels>')
    for i, tab in enumerate(tabs):
        p = panel_html(tab, common, lang)
        if i == 0:
            p = p.replace(' hidden>', '>', 1)
        out.append(p)
    out.append('</div>')
    out.append('<p class="mb-footnote">%s</p>' % esc(ui['priceNote'][lang]))
    out.append('</div>')
    return '\n'.join(out)


def main():
    common, tabs = load()
    errs = check(common, 'common')
    for t in tabs:
        errs += check(t, t.get('id', '?'))
    if errs:
        print('\n'.join(errs))
        sys.exit(1)
    ids = [t['id'] for t in tabs]
    assert len(ids) == len(set(ids)), ids

    payload = {'ui': common['ui'], 'notes': common['notes'], 'tabs': tabs}
    with io.open(OUT_JS, 'w', encoding='utf-8') as fh:
        fh.write('/* 자동 생성: work/brunchnine-web/menu-data/*.json -> build_menu.py */\n')
        fh.write('window.B9_MENU = ')
        fh.write(json.dumps(payload, ensure_ascii=False, indent=1))
        fh.write(';\n')

    src = io.open(IDX, encoding='utf-8').read()
    block = ('<!-- MENU-BOARD:START (build_menu.py 가 생성) -->\n'
             + board_html(common, tabs, 'ko') + '\n'
             '<!-- MENU-BOARD:END -->')
    if '<!-- MENU-BOARD:START' in src:
        # MONTHLY-BEST 블록은 여기서 관리하지 않는다(별도 수동 영역) — 보존하고 교체만.
        a = src.index('<!-- MENU-BOARD:START')
        b = src.index('<!-- MENU-BOARD:END -->') + len('<!-- MENU-BOARD:END -->')
        src = src[:a] + block + src[b:]
    else:
        anchor = ('<span data-i18n="menu.noteB">에서 확인하실 수 있습니다.</span>\n'
                  '          </p>\n        </div>\n      </div>\n    </div>\n  </section>')
        if anchor not in src:
            print('anchor not found'); sys.exit(1)
        insert = ('<span data-i18n="menu.noteB">에서 확인하실 수 있습니다.</span>\n'
                  '          </p>\n        </div>\n      </div>\n\n      ' + block + '\n    </div>\n  </section>')
        src = src.replace(anchor, insert, 1)
    io.open(IDX, 'w', encoding='utf-8').write(src)
    print('tabs: %d, items: %d' % (len(tabs), sum(len(g['items']) for t in tabs for g in t.get('groups', []))))


if __name__ == '__main__':
    main()
