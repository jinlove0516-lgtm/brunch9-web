#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""AEO 가이드 페이지 검수
1) 금지어 2) JSON-LD 파싱/필수 필드 3) 페이지 간 중복도 4) 내부 링크 존재 5) title/description 길이
"""
import json, os, re, sys, glob, itertools

BASE = os.path.dirname(os.path.abspath(__file__))
GUIDE = os.path.join(BASE, 'guide')
FORBIDDEN = ['마곡점', '수제 뇨끼', '직접 반죽', '수제 요거트', '가격 인하']
# '브런치9'는 도메인 brunch9.kr 표기와 구분해서 한글 3글자 연속만 잡는다
HANGUL_BRUNCH9 = re.compile('브런치\\s*9')

errors, warns = [], []

files = sorted(glob.glob(os.path.join(GUIDE, 'index.html')) +
               glob.glob(os.path.join(GUIDE, '*', 'index.html')))

texts = {}
for f in files:
    raw = open(f, encoding='utf-8').read()
    rel = os.path.relpath(f, BASE)
    # 본문 텍스트만 (script/style 제외)
    body = re.sub(r'<script.*?</script>', ' ', raw, flags=re.S)
    body = re.sub(r'<style.*?</style>', ' ', body, flags=re.S)
    body = re.sub(r'<[^>]+>', ' ', body)
    body = re.sub(r'\s+', ' ', body)
    texts[rel] = body

    for w in FORBIDDEN:
        if w in body:
            errors.append(f'[금지어] {rel}: {w}')
    if HANGUL_BRUNCH9.search(body):
        errors.append(f'[금지어] {rel}: 브런치9(한글)')
    # 주소/전화 일관성
    if '02-6373-4123' not in body:
        errors.append(f'[전화] {rel}: 대표번호 없음')
    if '공항대로 212' not in body:
        errors.append(f'[주소] {rel}: 주소 없음')

    # JSON-LD
    for m in re.finditer(r'<script type="application/ld\+json">(.*?)</script>', raw, flags=re.S):
        try:
            data = json.loads(m.group(1))
        except Exception as e:
            errors.append(f'[JSON-LD] {rel}: 파싱 실패 {e}')
            continue
        graph = data.get('@graph', [])
        types = [n.get('@type') for n in graph]
        if 'FAQPage' in types:
            faq = next(n for n in graph if n.get('@type') == 'FAQPage')
            qs = faq.get('mainEntity', [])
            if len(qs) < 5:
                warns.append(f'[FAQ] {rel}: 질문 {len(qs)}개')
            for q in qs:
                if not q.get('name') or not q.get('acceptedAnswer', {}).get('text'):
                    errors.append(f'[FAQ] {rel}: 빈 질문/답')
        if 'BreadcrumbList' not in types:
            warns.append(f'[Breadcrumb] {rel}: 없음')
        if any(t in ('WebPage', 'CollectionPage') for t in types):
            wp = next(n for n in graph if n.get('@type') in ('WebPage', 'CollectionPage'))
            if not wp.get('url'):
                errors.append(f'[WebPage] {rel}: url 없음')

    # title / description
    t = re.search(r'<title>(.*?)</title>', raw)
    d = re.search(r'<meta name="description" content="(.*?)">', raw)
    if t:
        L = len(t.group(1))
        if L > 62:
            warns.append(f'[title {L}자] {rel}: {t.group(1)}')
    if d:
        L = len(d.group(1))
        if L > 165:
            warns.append(f'[desc {L}자] {rel}: {d.group(1)[:40]}…')
    c = re.search(r'<link rel="canonical" href="(.*?)">', raw)
    if not c:
        errors.append(f'[canonical] {rel}: 없음')

    # 내부 링크 존재 확인
    for href in set(re.findall(r'href="(/[^"#?]*)"', raw)):
        p = os.path.join(BASE, href.lstrip('/'))
        if not (os.path.exists(p) or os.path.exists(os.path.join(p, 'index.html'))):
            errors.append(f'[링크] {rel}: {href} → 파일 없음')

# 중복도 (12개 상세 페이지끼리)
detail = [k for k in texts if k.count(os.sep) >= 2]
def shingles(t, n=8):
    w = t.split()
    return set(tuple(w[i:i+n]) for i in range(max(0, len(w)-n+1)))

sh = {k: shingles(texts[k]) for k in detail}
worst = []
for a, b in itertools.combinations(detail, 2):
    A, B = sh[a], sh[b]
    if not A or not B:
        continue
    j = len(A & B) / len(A | B)
    worst.append((j, a, b))
worst.sort(reverse=True)
for j, a, b in worst[:5]:
    tag = 'ERROR' if j > 0.30 else 'info'
    line = f'[중복 {j:.0%}] {os.path.basename(os.path.dirname(a))} ↔ {os.path.basename(os.path.dirname(b))}'
    (errors if tag == 'ERROR' else warns).append(line)

print(f'files: {len(files)}')
print(f'errors: {len(errors)}')
for e in errors:
    print('  ✗', e)
print(f'warns: {len(warns)}')
for w in warns:
    print('  ·', w)
sys.exit(1 if errors else 0)
