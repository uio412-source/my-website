# 신한카드 전수 점검 (2026-12-02, Grok)

카드사별 전수 점검 순서(신한 → 삼성 → 현대 → KB → 하나 → 우리 → 농협 → BC → IBK)의 신한 차례 기록입니다. 근거는 신한카드 공식 상품 페이지(`shinhancard.com/pconts/html/card/apply/...`, 페이지 안 ld+json 연회비 포함)만 씁니다. 모르는 값은 null로 둡니다. 피킹률은 Ahn 12/1 기준(2개월차·분모=필수실적+할인 결제·고정 자동이체=필수실적·쿠폰/현장/면세/외식 브랜드/입장/연간 한도 제외)으로 손계산했습니다.

## 1. 유형별 집계

| 유형 | 건수 |
|---|---|
| 카드(DB) | 296 (신용 198 · 체크 98) |
| 페이지 확보 | 293 |
| 페이지 없음(404) | 3 |
| 정리본(card-terms) 없음 | 37 |
| 신용/체크 구분 오기 | 0 |
| 하이브리드 | 0 |
| 부속·미니카드 독립 등록 | 0 (미니언즈 등은 캐릭터 디자인 별도 상품) |
| 신규 발급 중단인데 active | 6 (이번 inbox로 수정) |
| 문서 개정(심의필 날짜가 더 새로움) | 1 (보류) |
| 연회비 금액·브랜드 차이 | 6 (보류·질문) |
| 피킹률 수정(통합한도·구간 한도 누락) | 14 |
| 피킹률 검출됐으나 손확인 대기 | 11 |
| 피킹률 손확인 결과 정상 | 4 |

## 2. 피킹률 수정 (picking-review.json cardOverrides, 구간별 수작업 계획)

| 카드 | 전 % | 후 % | 오류 | 근거 |
|---|---|---|---|---|
| 다이소 신한카드 (`shinhan-201711100001`) | 6.00 | 3.00 | 통합할인한도(30만 1만/70만 2만/150만 4만) 누락 → 영역 한도 합 3만을 30만 구간에 적용 | [공식](https://www.shinhancard.com/pconts/html/card/apply/credit/1188413_2207.html) |
| 리디 신한카드 (`shinhan-201804090001`) | 5.00 | 2.86 | 통합할인한도(30만 1만~120만 4만) 누락, 리디 2만을 30만 구간에 적용 | [공식](https://www.shinhancard.com/pconts/html/card/apply/credit/1188437_2207.html) |
| (대전신세계 엑스포점)신세계 신한카드 (`shinhan-202102250001`) | 2.92 | 2.30 | 생활 5% 한도(50만 1만/100만 1.5만/150만 2만) 누락, 백화점 5% 구간 한도 반영 | [공식](https://www.shinhancard.com/pconts/html/card/apply/credit/1200588_2207.html) |
| 신한카드 S-Line 체크 (`shinhan-201405080001`) | 5.00 | 1.79 | 요식 등 5%를 무한도 요율로 계산. 통합할인한도 30만 5천/60만 1만/100만 2만, 영역별 회수·건당 한도 | [공식](https://www.shinhancard.com/pconts/html/card/apply/check/1188362_2206.html) |
| K-onepass 신한카드 S-Line 체크 (`shinhan-202210270005`) | 5.00 | 1.62 | S-Line 체크와 같은 오류(해외 영역 없음) | [공식](https://www.shinhancard.com/pconts/html/card/apply/check/1219453_2206.html) |
| K-패스 신한카드 (`shinhan-202401040001`) | 5.00 | 2.00 | 간편결제 5% 무한도 계산. 대중교통·간편결제·생활 통합 30만 7천/60만 1.5만 | [공식](https://www.shinhancard.com/pconts/html/card/apply/credit/1225543_2207.html) |
| K-패스 신한카드 체크 (`shinhan-202401040002`) | 2.00 | 1.25 | 간편결제 2% 무한도 계산. 대중교통 10% 별도(2천/5천), 간편·생활 통합(2천/5천) | [공식](https://www.shinhancard.com/pconts/html/card/apply/check/1225544_2206.html) |
| Npay biz 신한카드 (`shinhan-202507040001`) | 5.00 | 2.50 | 사업 필수 경비 5% 무한도 계산. 통합 적립한도 50만 1만/100만 2만/150만 3만P, 해당 결제는 실적 제외 | [공식](https://www.shinhancard.com/pconts/html/card/apply/credit/1234666_2207.html) |
| 노란우산 신한카드 (`shinhan-201802280001`) | 5.00 | 3.33 | 생활 5% 무한도 계산. 사업성 경비 적립률 1/2/3.5/5%와 영역별 이용금액 상한(합계 85만) 반영 | [공식](https://www.shinhancard.com/pconts/html/card/apply/credit/1188471_2207.html) |
| 신한 후불 기후동행 체크카드 (`shinhan-202410040001`) | 5.00 | 1.88 | 온라인 5% 무한도 계산. 온·오프라인 각 20만 3천/40만 4천/60만 5천, 건당 1천 | [공식](https://www.shinhancard.com/pconts/html/card/apply/check/1230302_2206.html) |
| AK PLAZA 신한카드 Plus (`shinhan-202404220001`) | 3.33 | 3.49 | AK 7% 누락·생활/교통 무한도. AK·생활·교통 각 구간 한도 반영 | [공식](https://www.shinhancard.com/pconts/html/card/apply/credit/1227109_2207.html) |
| 모바일 Tmoney 신한카드 (`shinhan-201707240001`) | 3.33 | 2.67 | Tmoney App 20% 누락·일반 5% 무한도. 특화·일반 통합 각 5천/1만/1.5만 | [공식](https://www.shinhancard.com/pconts/html/card/apply/credit/1188402_2207.html) |
| 신한카드 B.Big(삑) (`shinhan-201502100001`) | 3.33 | 1.43 | 택시·KTX 1.5만(150만 구간 한도)을 30만 구간에 적용 | [공식](https://www.shinhancard.com/pconts/html/card/apply/credit/1187938_2207.html) |
| 청년동행 신한카드 B.Big(삑) (`shinhan-201806290001`) | 3.33 | 1.43 | B.Big와 같은 오류 | [공식](https://www.shinhancard.com/pconts/html/card/apply/credit/1188255_2207.html) |

- 모든 수정 계획은 `verified: true`·`exclusiveStreamsVerified: true`, `rewardRates: []`로 자동 요율을 덮습니다. 수정 후 `python3 tools/data/picking_audit.py`로 화면 계산과 같은 값을 확인했습니다(A3 5% 초과 29→28건).
- 대표 계산: 다이소 30만 구간 = 다이소 30%로 통합한도 1만 소진(3.33만 결제) → 1만/(30만+3.33만)=3.00%. S-Line 체크 100만 구간 = 할인 2만(40만 결제) + 포인트 0.5%×100만 5천 → 2.5만/140만=1.79%.

## 3. 신규 발급 중단 반영 (data/inbox/card-terms, 수집 PR)

| 카드 | 중단일(원문) | 근거 |
|---|---|---|
| 모바일 Tmoney 신한카드 (`shinhan-201707240001`) | 2022-12-28 | [상품 페이지 발급 유의사항](https://www.shinhancard.com/pconts/html/card/apply/credit/1188402_2207.html) |
| 요기요 신한카드 체크 (`shinhan-201703020001`) | 2021-02-02 | [상품 페이지 발급 유의사항](https://www.shinhancard.com/pconts/html/card/apply/check/1188364_2206.html) |
| 울산현대축구단 신한카드 2030 (`shinhan-201711230001`) | 2021-01-25 | [상품 페이지 발급 유의사항](https://www.shinhancard.com/pconts/html/card/apply/credit/1188472_2207.html) |
| 제주항공 Refresh Point 신한카드 (`shinhan-201601250001`) | 2021-10-28 | [상품 페이지 발급 유의사항](https://www.shinhancard.com/pconts/html/card/apply/credit/1188428_2207.html) |
| CJ ONE 신한카드 (`shinhan-201106290001`) | 2020-09-18 | [상품 페이지 발급 유의사항](https://www.shinhancard.com/pconts/html/card/apply/credit/1188421_2207.html) |
| SOL Deep Dream 신한카드 체크 (`shinhan-201802220002`) | null(날짜 표기 없음) | [상품 페이지 발급 유의사항](https://www.shinhancard.com/pconts/html/card/apply/check/1188339_2206.html) |

## 4. 손확인 결과 정상(고치지 않음)

- Deep Oil 5.00%: 주유·차량·생활 영역별 월 이용금액 한도(30만 구간 각 15만) 반영 계산과 일치.
- IKEA Family 5.00%: IKEA 3만 + 점외 통합 7천 계획이 원문과 일치(검출기의 통합한도 7천은 점외 한도).
- The CLASSIC-Y 5.00%: 특별적립(해외·명품아울렛·골프) 총 5%가 월 5만P까지라 30만 구간 5% 성립. 면세점은 제외해도 값 같음.
- 아모레퍼시픽: 당시 5.00%로 보류했으나, Ahn 결정(2026-12-02)으로 뷰티포인트 12%를 인정·실적 포함. 변경 후 9.67%는 8장 참고.

## 5. 남은 일(이번 PR에서 고치지 않음)

- 통합할인한도 검출기(`/workspace/grok-shinhan-audit/shared.py`)가 찾은 손확인 대기 11장: 롯데마트 맥스(3.68), 프레딧 멤버십(3.33), 네스프레소(2.65), Shopping(2.59), CJ ONE 체크(2.50), 몰테일 체크(2.50), KaPick(2.50), CMA R+ Love 체크(2.50), 투썸플레이스 신용(2.50)·체크(1.50), 카카오페이 체크(1.67), L.PAY 체크(1.25). 화면 혜택액이 첫 구간 통합한도보다 큼.
- 4% 안팎 상위 카드 미확인: EVerywhere 4.55, Benz Avantgarde 4.09, 수소차 4.0, ECO Plan 4.0, 요기요 4.0, 탑마트 2종, 라인프렌즈, Simple Plan.
- 문서 개정: 싱가포르항공 크리스플라이어 더 베스트(`shinhan-202308030001`) 심의필 2026-11-17 > docDate 2026-05-28. 혜택 재확인 후 갱신.
- 연회비: LOVE(한수원) 정리본에 Master 기본 1만원 누락(DB 최저 1만은 맞음) · Simple Platinum# Splendor Plus 최저 연회비는 Ahn 결정(2026-12-02)으로 모바일 전용 UPI 2.2만 원(DB 값 유지) · 국민행복 신용/체크 정리본 Visa 0원 누락 · CLASSIC-Y UPI 10만원을 국내전용으로 표기 · Deep Making/Taking 'URS 플래티늄' 표기 · BEST-XO 국내전용 2종 분리.
- 정리본 없음 37장(대부분 K-패스 지역판·캐릭터 디자인판): 원본 카드 정리본 복사 가능 여부 확인 필요.
- 청년동행 B.Big·청년동행 Deep Dream 체크: 페이지에 발급 관련 문구가 있으나 중단 시행일 문장 미확인.

## 6. 막힌 원문(우회하지 않음)

- `shinhan-201405080004` S-Line 체크(마이펫): 302 → 404. `shinhan-201405080002` S-Line 체크(미니언즈), `shinhan-202407100001` SOL트래블: 404 페이지. 재시도: 신한카드 상품 검색에서 새 URL 확인.
- 신한 이벤트 목록 JSON(`/logic/json/evnPgsList.json`) 404 리다이렉트.

## 7. 화면 = Python

`python3 tools/data/picking_audit.py`, `python3 -m unittest discover tools/data` 통과. 14장(#755)과 8장 결정 반영 카드의 `picking_options` 최고값이 손계산과 일치합니다.

## 8. Ahn 결정 반영 (2026-12-02)

신한 전수 대조에서 남은 여섯 가지 질문에 대한 Ahn 답변을 `picking-review.json`에 반영했습니다. 노란우산·S-Line은 값을 유지합니다. Splendor Plus 최저 연회비는 이미 DB가 모바일 전용 2.2만 원이라 숫자 변경은 없습니다. terms-plans.json.gz는 건드리지 않았습니다.

| 카드 | 전 % | 후 % | 반영 내용 | 근거 |
|---|---|---|---|---|
| 노란우산 신한카드 (`shinhan-201802280001`) | 3.33 | 3.33 | 신한은행 가맹점 대금 10% 추가 적립은 계속 제외 | 결정 유지 |
| 신한카드 S-Line 체크 (`shinhan-201405080001`) | 1.79 | 1.79 | 특별적립 0.3%는 실적 50만 원 이상 구간에만 유지 | 결정 유지 |
| 아모레퍼시픽 신한카드 (`shinhan-202102250002`) | 5.00 | 9.67 | 뷰티포인트 12%(월 2.4만P) 인정, 적립 결제를 실적에 포함. 30만 구간: 아모레 20만(2.4만P)+특별가맹점 10만(5천P)=2.9만/30만. 특별 5% 한도 30만 5천/50만 7천/100만 1만P. 면세점은 특별가맹점에서 제외. 1P=1원(원문에 환산율 없음, Ahn이 2.4만P를 혜택으로 인정) | [공식](https://www.shinhancard.com/pconts/html/card/apply/credit/1200730_2207.html) |
| 모바일 Tmoney 신한카드 (`shinhan-201707240001`) | 2.67 | 2.86 | Tmoney App 20% 결제만 실적 포함(`spendExcluded: false`). 일반 할인(홈쇼핑·서점·통신)은 실적 제외 유지. 최고값은 50만 구간 2만/(50만+20만)=2.86% | [공식](https://www.shinhancard.com/pconts/html/card/apply/credit/1188402_2207.html) |
| 신한카드 Simple Platinum# Splendor Plus (`shinhan-202508290001`) | 2.00 | 2.00 | 최저 연회비는 모바일 전용 UPI 2.2만 원. DB `annualFeeMin` 22,000원·연회비 문구가 이미 같아서 변경 없음. 피킹률도 그대로 2.00% | [공식](https://www.shinhancard.com/pconts/html/card/apply/credit/1235398_2207.html) |
| 신한카드 B.Big(삑) (`shinhan-201502100001`) | 1.43 | 3.38 | 버스·지하철 일 정액(30만 일 200/50만 일 400/100만↑ 일 600원)을 피킹률에 포함. 원문에 월 한도가 없어 매일 이용(30일)로 계산. 최고값은 50만 구간 (1.2만+택시 8천)/(50만+1.2만+8만)=3.38%. 영화·통합할인은 넣지 않음 | [공식](https://www.shinhancard.com/pconts/html/card/apply/credit/1187938_2207.html) |
| 청년동행 신한카드 B.Big(삑) (`shinhan-201806290001`) | 1.43 | 3.38 | B.Big와 같은 원문 한도·같은 계산 | [공식](https://www.shinhancard.com/pconts/html/card/apply/credit/1188255_2207.html) |

구간별 상세:

- 아모레퍼시픽: 30만 9.67% · 50만 6.20% · 100만 3.40%.
- 모바일 Tmoney: 30만 2.50% · 50만 2.86% · 100만 2.31%.
- B.Big 2종: 30만 3.09% · 50만 3.38% · 100만 2.64% · 150만 1.98%.

반영하지 않은 것: B.Big 통합할인(백화점·편의점·커피 브랜드·통신)과 영화 정액, Tmoney 일반 할인의 공식 횟수·건당 한도 재작성(기존 #755 모형 유지), 노란우산 10% 추가 적립.
