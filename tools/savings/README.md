# Mr. Savings 갱신

정적 페이지는 빌드 없이 `savings/`의 JSON을 읽습니다. 변경 후 저장소 루트에서 `node --test tools/savings/test.mjs` 실행. 360px에서 기간 필터·정렬·상품 행의 가입 링크도 확인합니다.

## 국내 비교

금융상품 한눈에에서 비교 기간과 상품을 확인하고, 뽐뿌 재테크포럼과 기사에서 특판·종료 후보를 찾습니다. 조건과 금액은 금융사 공식 상품·금리표로 재확인합니다. `products.json`의 rates는 비교 기간별 기본 연이율(%)입니다. 적금 max는 만기 우대 포함 최고금리, 파킹 tier는 초과분 금리입니다. 공식 가입 경로와 금리 근거가 다르면 source에 별도 고시를 둡니다. 확인하지 않은 기간은 추가하지 않습니다. 상품마다 `checked`(그 상품의 금리·조건을 근거에서 마지막으로 확인한 날, YYYY-MM-DD)를 적고, 맨 위 `checked`는 마지막 전체 갱신일입니다. 이번에 다시 확인하지 못한 상품은 예전 `checked`를 그대로 둡니다. 금융상품 한눈에에서 확인했으면 source에 그 비교 목록 주소를 적습니다. 한도를 근거에서 못 찾았으면 limit에 '한도 미확인', 공시에 한도가 없으면 '한도 공시 없음'이라고 적고 숫자를 지어내지 않습니다. 우대 이벤트의 끝나는 날은 detail에 적고, 판매가 끝난 상품은 목록에서 뺍니다.

## Binance Earn

ChatGPT 예약 작업에서 매일 09:00 UTC에 공식 공개 자료를 확인합니다. 계정 접근이나 거래는 필요하지 않습니다.

1. [상품](https://www.binance.com/en/earn/simple-earn)과 [공지](https://www.binance.com/en/support/announcement/list/93)에서 각 코인 이름과 Yield Arena를 검색합니다. 새 발표와 기존 공지의 정정, 조기 종료, 주간 지급 결과를 확인합니다.
2. `savings/earn.json`에서 apr는 기본 연환산율(%)입니다. 공개 숫자가 확인되면 근거 source와 그 시점 asOf를 적습니다. 공개되지 않으면 null을 유지합니다. 예시 수익률이나 총 프로모션 APR을 기본값으로 옮기지 않습니다.
3. offers에는 현재·예정 공지와 원문 URL을 넣습니다. 목록에 표시할 rate(추가율 등), kind(짧은 이름), limit(한도), 필요시 duration(적용 기간)을 채웁니다. 추가 우대와 총 APR, 보유 보상을 구별하고 대상, 상한, 기간을 씁니다. start는 포함, end는 제외한 UTC ISO 시각입니다. 23:59:59까지면 다음 날 00:00:00Z를 end에 넣습니다. 이미 만료된 행사는 제거합니다.
4. 최신 자료 대조를 마친 시각만 checkedAt에 기록합니다. 조회 실패를 무행사나 금리 0으로 해석하지 마세요. 조회 장애는 기존 자료와 확인 시각을 유지하고 보고합니다. 24시간 경과 시 화면의 기본 APR이 확인 필요로 바뀝니다.

## 목록 원칙

화면에는 로고·상품명·금리·한도·기간만 둡니다. 상품 행 자체가 금융사 가입 경로입니다. 근거와 세부 조건은 데이터에 보존합니다. 공시와 판매 상태를 조사할 때 쓰는 경로는 아래와 같습니다.

- [금융상품 한눈에](https://finlife.fss.or.kr/finlife/main/main.do?menuNo=700000)
- [재테크포럼 예적금](https://m.ppomppu.co.kr/new/bbs_view.php?id=money&no=549707&page=6), [판매 종료 제보](https://m.ppomppu.co.kr/new/bbs_view.php?id=money&no=549396)
- [연합뉴스](https://www.yna.co.kr/view/AKR20261205042600002)
