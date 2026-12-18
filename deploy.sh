#!/usr/bin/env bash
# 브런치나인 홈페이지 → GitHub Pages 배포 상태 점검 / 재배포
# 사이트: https://brunch9.kr/ (GitHub Pages + CNAME)
#
# GitHub Pages는 이미 켜져 있습니다(Source: Deploy from a branch → main / root).
# 그래서 이 스크립트는 ① 저장소 연결 확인 ② 푸시 ③ 배포 상태 확인만 합니다.
# (GitHub App 권한으로는 저장소 생성·Pages 설정 API 호출이 403으로 막혀 있습니다.)
set -euo pipefail
cd "$(dirname "$0")"

OWNER="jinlove0516-lgtm"
REPO="${1:-brunch9-web}"
URL="https://brunch9.kr/"

if ! gh repo view "$OWNER/$REPO" >/dev/null 2>&1; then
  cat <<MSG
[안내] $OWNER/$REPO 저장소가 없습니다.
https://github.com/new 에서 Public 저장소를 만들고
Settings → Pages → Deploy from a branch → main / (root) 로 설정한 뒤 다시 실행하세요.
MSG
  exit 1
fi

git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/$OWNER/$REPO.git"
git push -u origin main

echo "푸시 완료. 1~2분 뒤 반영됩니다: $URL"
gh api "repos/$OWNER/$REPO/pages/builds/latest" -q '.status+" · "+.updated_at' 2>/dev/null || true
