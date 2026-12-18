# 월간 인기 메뉴 (monthly-best.json) 운영 규칙

## 어디에 쓰이나

홈페이지 `#menu` 상단의 **"이번 달 인기 메뉴"** 블록(월간 BEST 5)에 이 데이터가 그대로 표시됩니다. 한국어·영어·일본어·중국어 4개 언어로 번역되어 나갑니다.

## 매일 아침 (이지나인 OKPOS 집계 후)

1. OKPOS 매출에서 전월 1일 ~ 어제까지의 **월 누적 판매 수**를 메뉴별로 합산해 TOP 5를 뽑는다.
2. `data/monthly-best.json` 의 `items` 만 고친다.
   - `menu`: `assets/menu-data.js` 의 메뉴 id(아래 목록)와 정확히 일치해야 하며, 일치하는 메뉴가 홈페이지 카테고리 탭으로 바로 이동하는 링크가 된다.
   - `count`: 그 달 누적 판매 수(정수). 5개 언어 모두 메인 메뉴는 '개 / orders / 点 / 份 / commandes' 단위로 나간다. 0이면 숫자 대신 링크만 표시된다.
   - `rank`: 1~5 (1이 1위).
3. `updated` 를 집계일(YYYY-MM-DD)로 바꾼다.
4. 커밋·푸시하면 1~2분 안에 사이트에 반영된다.

```bash
git add data/monthly-best.json
git commit -m "12월 인기 메뉴 집계"
git push
```

## 매달 1일 (초기화)

- `month` 를 새 달로, `items` 를 모두 `count: 0` 인 자리표로 되돌리거나 지난달 데이터로 비우고, 첫 집계가 나올 때까지 `hidden: true` 를 쓰면 블록 자체를 숨길 수 있다(숨김은 `"hidden": true` 한 줄).
- 월·타이틀 문구(`texts.titles`)는 1~12월이 모두 들어 있으니 새로 만들 필요 없다.

## 메뉴 id 목록 (menu 필드에 쓰는 값)

| 카테고리 | id |
| --- | --- |
| 브런치 플래터 | single-caesar-platter, french-toast, creme-brulee-french-toast, dual-sampler, meat-lovers-platter, all-everything-platter |
| 스페셜 | classic-garlic-shrimp, pollock-roe-garlic-shrimp, basil-oil-shrimp, bbq-pork-rib-sampler, salmon-en-papillote |
| 오믈렛 토스트 | hash-brown-omelet-toast, pepperoni-omelet-toast, pulled-pork-omelet-toast, bacon-omelet-toast, spam-omelet-toast, chicken-omelet-toast, salmon-omelet-toast, shrimp-omelet-toast |
| 오믈렛 필라프 | kimchi-omelet-pilaf, bacon-omelet-pilaf, pork-neck-omelet-pilaf, pulled-pork-omelet-pilaf, chicken-omelet-pilaf, spam-omelet-pilaf, salmon-omelet-pilaf, shrimp-omelet-pilaf |
| 샐러드 | house-salad, double-ricotta-salad, warm-mediterranean-salad, basil-arugula-ricotta-salad, duroc-pork-salad, truffle-berry-burrata-salad, chicken-salad, arugula-burrata-salad |
| 수프 | atole-de-elote, corba-od-karfiola, kumara, vichyssoise, kabocha-squash, button-mushroom, goulash |
| 파스타 | aglio-e-olio-linguine, bacon-cream-linguine, basil-oil-linguine, pollock-roe-garlic-linguine, tomato-bolognese-linguine, basil-cream-linguine, spicy-rose-linguine, truffle-mushroom-linguine |
| 리조또 | bacon-cream-risotto, tomato-bolognese-risotto, basil-cream-risotto, spicy-rose-risotto, truffle-mushroom-risotto |
| 뇨끼 | aglio-olio-gnocchi, bacon-cream-gnocchi, basil-oil-gnocchi, pollock-roe-gnocchi, tomato-bolognese-gnocchi, basil-cream-gnocchi, spicy-rose-gnocchi, truffle-mushroom-gnocchi |
| 떡볶이 | aglio-olio-tteokbokki, bacon-cream-tteokbokki, basil-oil-tteokbokki, pollock-roe-tteokbokki, tomato-bolognese-tteokbokki, basil-cream-tteokbokki, spicy-rose-tteokbokki, truffle-mushroom-tteokbokki |
| 샌드위치 | grilled-pineapple-sandwich, basil-arugula-sandwich, shrimp-pineapple-sandwich |
| 스테이크·함박 | duroc-pork-neck-steak, hamburg-steak, cheese-hamburg-steak |
| 코리안 BBQ | pork-neck-bbq, pork-belly-bbq, pork-jowl-bbq |
| 피자 | bacon-pineapple-pizza, pepperoni-pizza, garlic-gorgonzola-pizza, potato-pizza, margherita-pizza, arugula-ricotta-pizza |
| 브레드·디저트 | bread-basket, cream-cheese-rounds, ricotta-cream-crostini, basil-oil-bread-dip |
| 카야·요거트 | kaya-coconut-butter-toast, nutella-coconut-butter-toast, kaya-ham-cheese-toast, plain-yogurt, greek-yogurt |
| 와인·맥주 | paxis-bulldog, costa-vera-merlot, abbraccio, long-barn-chardonnay, budweiser |

POS 메뉴명과 다를 때는 이 목록의 id로만 바꿔 적어 주면 된다. JSON 의 다른 값(월·문구)은 자동으로 반영된다.
