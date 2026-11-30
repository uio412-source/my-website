# Mr. Cards 피킹률·혜택 전수 검사

> `python3 tools/data/picking_audit.py --md docs/picking-audit.md`가 만든 검사 결과입니다. 손으로 고치지 말고 다시 생성하세요.
> 화면과 같은 순서(`catalog-snapshot.json` → `verified-card-rules.json.gz` → `terms-rules.json.gz` → `picking-review.json`)로 계산하고, `pickingOptions()`(lib/catalog-model.ts)를 그대로 옮겨 쓴 사본입니다.

- 검사일 2026-12-01 08:11 · 카드 1,579장 · 요율 모델 있음 501장 · 피킹률 계산됨 1,106장 · 상품설명서 정리본 1,439장 · 요율 확인 대기(rewardCoveragePending) 206장

## A1 수수료 면제를 요율에 더한 카드(가정과 원문 확인) — 6건

- 클래시 트래블카드 (`nh-90010544`) {"rate": "해외 기본 적립", "value": 4.25, "waiver": 1.25, "waiverMinimumSpend": 0, "rateMinimumSpend": 0, "note": "면제 %가 같은 적립률에 더해져 표시"}
- 클래시 트래블카드 (`nh-90010544`) {"rate": "해외 우대 적립", "value": 3.23, "waiver": 1.25, "waiverMinimumSpend": 0, "rateMinimumSpend": 1000001, "note": "면제 %가 같은 적립률에 더해져 표시"}
- 신한카드 SOL트래블 (`shinhan-202406130001`) {"rate": "해외 일시불 적립", "value": 1.68, "waiver": 1.18, "waiverMinimumSpend": 0, "rateMinimumSpend": 0, "note": "면제 %가 같은 적립률에 더해져 표시"}
- 카드의정석 EVERY MILE SKYPASS (`woori-102488`) {"rate": "해외 기본+추가 적립 · 월 100만원까지", "value": 5.3, "waiver": 1.3, "waiverMinimumSpend": 0, "rateMinimumSpend": 0, "note": "면제 %가 같은 적립률에 더해져 표시"}
- 트래블월렛 우리카드 (`woori-102722`) {"rate": "해외 수수료 면제 · 무실적", "value": 1.4, "waiver": 1.4, "waiverMinimumSpend": 0, "rateMinimumSpend": 0, "note": "면제 %가 같은 적립률에 더해져 표시"}
- 트래블월렛 우리카드 (`woori-102722`) {"rate": "해외 신용 트래블 포인트 적립", "value": 2.2, "waiver": 1.4, "waiverMinimumSpend": 0, "rateMinimumSpend": 400000, "note": "면제 %가 같은 적립률에 더해져 표시"}

## A2 전월실적 조건 영역과 혜택 영역이 다른 카드 — 0건

없음.

## A3 피킹률 5% 초과(한도·근거 확인) — 260건

- BC 바로 ZONE 카드 (`bc-104520`) {"label": "전월 30만원 · 혜택 영역 한도 배분", "value": 6.67, "spend": 300000.0, "kind": "plan", "cap": null}
- BC 바로 ZONE 카드 (`bc-104520`) {"label": "전월 60만원 · 혜택 영역 한도 배분", "value": 6.67, "spend": 600000.0, "kind": "plan", "cap": null}
- 모두의그린카드 (`bc-105424`) {"label": "전월 30만원 · 혜택 영역 한도 배분", "value": 5.33, "spend": 300000.0, "kind": "plan", "cap": null}
- 신세계 SEVEN FLEX (`bc-101883`) {"label": "전월 30만원 · 혜택 영역 한도 배분", "value": 6.67, "spend": 300000.0, "kind": "plan", "cap": null}
- AK IBK 체크카드 (`ibk-756118`) {"label": "전월 30만원 · 혜택 영역 한도 배분", "value": 10.0, "spend": 300000.0, "kind": "plan", "cap": null}
- AK IBK 체크카드 (`ibk-756118`) {"label": "전월 100만원 · 혜택 영역 한도 배분", "value": 9.0, "spend": 1000000.0, "kind": "plan", "cap": null}
- Hola ISIC 국제학생증 체크카드 (`ibk-756151`) {"label": "커피", "value": 6.67, "spend": 300000, "kind": "rate", "cap": 20000}
- I-어디로든그린카드 (`ibk-103214`) {"label": "친환경 자동차 충전", "value": 6.67, "spend": 300000, "kind": "rate", "cap": 20000}
- I-어디로든그린카드 (`ibk-103214`) {"label": "친환경 자동차 충전", "value": 6.67, "spend": 300000, "kind": "rate", "cap": 20000}
- 그린카드 v2 (`ibk-756273`) {"label": "전월 20만원 · 혜택 영역 한도 배분", "value": 5.51, "spend": 200000.0, "kind": "plan", "cap": null}
- American Express Blue Card (`kb-09115`) {"label": "전월 30만원 · 혜택 영역 한도 배분", "value": 7.17, "spend": 300000.0, "kind": "plan", "cap": null}
- American Express Rose Gold Card (`kb-09116`) {"label": "전월 30만원 · 혜택 영역 한도 배분", "value": 8.33, "spend": 300000.0, "kind": "plan", "cap": null}
- American Express Rose Gold Card (`kb-09116`) {"label": "전월 70만원 · 혜택 영역 한도 배분", "value": 6.79, "spend": 700000.0, "kind": "plan", "cap": null}
- American Express Rose Gold Card (`kb-09116`) {"label": "전월 120만원 · 혜택 영역 한도 배분", "value": 6.25, "spend": 1200000.0, "kind": "plan", "cap": null}
- CHALLENGE BAG KB국민카드 (`kb-04409`) {"label": "11번가 SK Pay 11% OK캐쉬백 적립", "value": 11.0, "spend": 400000, "kind": "rate", "cap": 50000}
- CU KB국민카드 (`kb-09060`) {"label": "전월 40만원 · 혜택 영역 한도 배분", "value": 7.0, "spend": 400000.0, "kind": "plan", "cap": null}
- EV 카드 (`kb-00230`) {"label": "전월 40만원 · 혜택 영역 한도 배분", "value": 6.25, "spend": 400000.0, "kind": "plan", "cap": null}
- GS SHOP KB국민카드 (`kb-04431`) {"label": "전월 40만원 · 혜택 영역 한도 배분", "value": 8.54, "spend": 400000.0, "kind": "plan", "cap": null}
- GS SHOP KB국민카드 (`kb-04431`) {"label": "전월 80만원 · 혜택 영역 한도 배분", "value": 6.25, "spend": 800000.0, "kind": "plan", "cap": null}
- KB국민 펫코노미 카드 (`kb-04404`) {"label": "전월 30만원 · 혜택 영역 한도 배분", "value": 8.33, "spend": 300000.0, "kind": "plan", "cap": null}
- KB국민 펫코노미 카드 (`kb-04404`) {"label": "전월 90만원 · 혜택 영역 한도 배분", "value": 5.56, "spend": 900000.0, "kind": "plan", "cap": null}
- My WE:SH 카드 (`kb-09923`) {"label": "전월 40만원 · 혜택 영역 한도 배분", "value": 7.29, "spend": 400000.0, "kind": "plan", "cap": null}
- SK인텔릭스 올림 KB국민카드 (`kb-04418`) {"label": "구독료 최대 20,000원 (전월 30만원)", "value": 6.67, "spend": 300000, "kind": "scenario", "cap": null}
- TMAP KB국민카드 (`kb-09389`) {"label": "전월 40만원 · 혜택 영역 한도 배분", "value": 7.0, "spend": 400000.0, "kind": "plan", "cap": null}
- YOU Prime 카드 (`kb-09771`) {"label": "전월 40만원 · 혜택 영역 한도 배분", "value": 8.75, "spend": 400000.0, "kind": "plan", "cap": null}
- YOU Prime 카드 (`kb-09771`) {"label": "전월 80만원 · 혜택 영역 한도 배분", "value": 7.62, "spend": 800000.0, "kind": "plan", "cap": null}
- YOU Prime 카드 (`kb-09771`) {"label": "전월 160만원 · 혜택 영역 한도 배분", "value": 6.88, "spend": 1600000.0, "kind": "plan", "cap": null}
- YOU Wish up 카드 (`kb-09298`) {"label": "전월 40만원 · 혜택 영역 한도 배분", "value": 9.17, "spend": 400000.0, "kind": "plan", "cap": null}
- YOU Wish up 카드 (`kb-09298`) {"label": "전월 80만원 · 혜택 영역 한도 배분", "value": 7.08, "spend": 800000.0, "kind": "plan", "cap": null}
- YOU With 카드 (`kb-09924`) {"label": "전월 40만원 · 혜택 영역 한도 배분", "value": 8.25, "spend": 400000.0, "kind": "plan", "cap": null}
- YOU With 카드 (`kb-09924`) {"label": "전월 80만원 · 혜택 영역 한도 배분", "value": 7.0, "spend": 800000.0, "kind": "plan", "cap": null}
- YOU With 카드 (`kb-09924`) {"label": "전월 120만원 · 혜택 영역 한도 배분", "value": 6.67, "spend": 1200000.0, "kind": "plan", "cap": null}
- Youth Club 체크카드 (`kb-04124`) {"label": "전월 20만원 · 혜택 영역 한도 배분", "value": 8.0, "spend": 200000.0, "kind": "plan", "cap": null}
- 교원 웰스 KB국민카드 (`kb-04417`) {"label": "렌탈료 최대 20,000원 (전월 30만원)", "value": 6.67, "spend": 300000, "kind": "scenario", "cap": null}
- 국방멤버쉽카드 (`kb-00996`) {"label": "국군복지단", "value": 10.0, "spend": null, "kind": "rate", "cap": 200000}
- 기후동행카드 (`kb-04918`) {"label": "전월 40만원 · 혜택 영역 한도 배분", "value": 5.25, "spend": 400000.0, "kind": "plan", "cap": null}
- 노리2 체크카드(Global) (`kb-07972`) {"label": "전월 20만원 · 월간 통합할인한도 배분", "value": 9.5, "spend": 200000.0, "kind": "plan", "cap": null}
- 노리2 체크카드(Global) (`kb-07972`) {"label": "전월 40만원 · 월간 통합할인한도 배분", "value": 6.12, "spend": 400000.0, "kind": "plan", "cap": null}
- 롯데마트 KB국민카드 (`kb-09180`) {"label": "전월 30만원 · 혜택 영역 한도 배분", "value": 8.33, "spend": 300000.0, "kind": "plan", "cap": null}
- 롯데마트 KB국민카드 (`kb-09180`) {"label": "전월 50만원 · 혜택 영역 한도 배분", "value": 8.0, "spend": 500000.0, "kind": "plan", "cap": null}
- 롯데마트 KB국민카드 (`kb-09180`) {"label": "전월 70만원 · 혜택 영역 한도 배분", "value": 7.86, "spend": 700000.0, "kind": "plan", "cap": null}
- 반려愛카드(강아지) (`kb-04260`) {"label": "반려동물", "value": 6.67, "spend": 300000, "kind": "rate", "cap": 20000}
- 볼트업 KB EV 카드 (`kb-00236`) {"label": "전월 40만원 · 혜택 영역 한도 배분", "value": 6.25, "spend": 400000.0, "kind": "plan", "cap": null}
- 에버온 EV 카드 (`kb-00235`) {"label": "전월 40만원 · 혜택 영역 한도 배분", "value": 6.25, "spend": 400000.0, "kind": "plan", "cap": null}
- 톡톡 with카드 (`kb-09272`) {"label": "전월 40만원 · 혜택 영역 한도 배분", "value": 6.0, "spend": 400000.0, "kind": "plan", "cap": null}
- 트래블러스 체크카드 (`kb-09563`) {"label": "전월 20만원 · 혜택 영역 한도 배분", "value": 6.0, "spend": 200000.0, "kind": "plan", "cap": null}
- NH20해봄카드 (`nh-90000372`) {"label": "전월 30만원 · 혜택 영역 한도 배분", "value": 5.16, "spend": 300000.0, "kind": "plan", "cap": null}
- NH올원 All100카드 (`nh-90000323`) {"label": "전월 30만원 · 혜택 영역 한도 배분", "value": 6.67, "spend": 300000.0, "kind": "plan", "cap": null}
- NH올원 LG전자BEST카드 (`nh-90000385`) {"label": "LG Best Shop 라이트할부 최대 20,000원 (전월 30만원)", "value": 6.67, "spend": 300000, "kind": "scenario", "cap": null}
- NH올원 LG전자BEST카드 (`nh-90000385`) {"label": "LG전자 렌탈료 최대 20,000원 (전월 30만원)", "value": 6.67, "spend": 300000, "kind": "scenario", "cap": null}
- NH올원 LG전자BEST카드 (`nh-90000385`) {"label": "전월 30만원 · 혜택 영역 한도 배분", "value": 10.0, "spend": 300000.0, "kind": "plan", "cap": null}
- NH올원 Rental&넥센타이어카드 (`nh-90000364`) {"label": "렌탈료 할인 최대 30,000원 (전월 30만원)", "value": 10.0, "spend": 300000, "kind": "scenario", "cap": null}
- NH올원 Rental&바디프랜드카드 (`nh-90000365`) {"label": "렌탈료 할인 최대 30,000원 (전월 30만원)", "value": 10.0, "spend": 300000, "kind": "scenario", "cap": null}
- NH올원 Rental&코웨이카드 (`nh-90000366`) {"label": "렌탈료 할인 최대 30,000원 (전월 30만원)", "value": 10.0, "spend": 300000, "kind": "scenario", "cap": null}
- NH올원 Shopping&TLC카드 (`nh-90000380`) {"label": "TLC 라이트할부 최대 20,000원 (전월 30만원)", "value": 6.67, "spend": 300000, "kind": "scenario", "cap": null}
- NH올원 Shopping&TLC카드 (`nh-90000380`) {"label": "TLC 렌탈료 최대 20,000원 (전월 30만원)", "value": 6.67, "spend": 300000, "kind": "scenario", "cap": null}
- NH올원 Shopping&TLC카드 (`nh-90000380`) {"label": "전월 30만원 · 혜택 영역 한도 배분", "value": 10.0, "spend": 300000.0, "kind": "plan", "cap": null}
- NH올원 파이카드 (`nh-90000349`) {"label": "전월 30만원 · 혜택 영역 한도 배분", "value": 6.67, "spend": 300000.0, "kind": "plan", "cap": null}
- NH올원 파이카드 (`nh-90000349`) {"label": "전월 60만원 · 혜택 영역 한도 배분", "value": 5.67, "spend": 600000.0, "kind": "plan", "cap": null}
- NH올원 파이카드 (`nh-90000349`) {"label": "전월 100만원 · 혜택 영역 한도 배분", "value": 5.4, "spend": 1000000.0, "kind": "plan", "cap": null}
- … 외 200건 (--detail 로 전체 표)

## A4 요율 일부만 있고 모델 완성 표시가 없는 카드 — 0건

없음.

## A5 (참고) 혜택별 실적이 달라 요율 모델이 일부 영역만 덮는 카드 — 20건

- 인피니트 아시아나클럽 카드 (`ibk-225021`) {"benefitMinSpend": 0, "rateMinSpend": 0, "rates": 1, "benefitLines": 5}
- Easy ring 티타늄카드 (`kb-09253`) {"benefitMinSpend": 500000, "rateMinSpend": 1500000, "rates": 1}
- 노리2 체크카드(Global) (`kb-07972`) {"benefitMinSpend": 200000, "rateMinSpend": 300000, "rates": 3}
- 직장인보너스체크카드 (`kb-01690`) {"benefitMinSpend": 200000, "rateMinSpend": 0, "rates": 1, "benefitLines": 10}
- 트래블러스 체크카드 (`kb-09563`) {"benefitMinSpend": 200000, "rateMinSpend": 200000, "rates": 1, "benefitLines": 8}
- REXⅡ(TOP포인트형) (`kn-0000211223`) {"benefitMinSpend": 400000, "rateMinSpend": 0, "rates": 1, "benefitLines": 9}
- 요즘쇼핑카드 (`kn-0000203120`) {"benefitMinSpend": 400000, "rateMinSpend": 400000, "rates": 1, "benefitLines": 9}
- 키스해링 체크카드 (`kn-0000209893`) {"benefitMinSpend": 200000, "rateMinSpend": 0, "rates": 1, "benefitLines": 8}
- 쌍용자동차 AUTO 롯데카드 (`lotte-P02387-A02387`) {"benefitMinSpend": 200000, "rateMinSpend": 0, "rates": 1, "benefitLines": 6}
- U+ 라이트 삼성카드 (`samsung-aap1893`) {"benefitMinSpend": 400000, "rateMinSpend": 800000, "rates": 2}
- 신한카드 The CLASSIC Air (`shinhan-202603060001`) {"benefitMinSpend": 500000, "rateMinSpend": 0, "rates": 1, "benefitLines": 6}
- #tag1카드 Navy (`hana-8554`) {"benefitMinSpend": 400000, "rateMinSpend": 400000, "rates": 1, "benefitLines": 11}
- #tag1카드 Orange (`hana-8552`) {"benefitMinSpend": 300000, "rateMinSpend": 300000, "rates": 1, "benefitLines": 11}
- 1Q Special+ (`hana-7969`) {"benefitMinSpend": 300000, "rateMinSpend": 300000, "rates": 1, "benefitLines": 5}
- CLUB Primus Skypass 카드 (`hana-10120`) {"benefitMinSpend": 200000, "rateMinSpend": 0, "rates": 1, "benefitLines": 11}
- the Black (`hyundai-tbe4`) {"benefitMinSpend": 500000, "rateMinSpend": 500000, "rates": 1, "benefitLines": 4}
- 카카오뱅크 BUSINESS 현대카드 PRIME (`hyundai-smekkobp`) {"benefitMinSpend": 500000, "rateMinSpend": 500000, "rates": 1, "benefitLines": 10}
- 현대카드MY BUSINESS Summit (`hyundai-spmmb`) {"benefitMinSpend": 500000, "rateMinSpend": 500000, "rates": 1, "benefitLines": 9}
- 현대카드MY BUSINESS ZERO Up(포인트형) (`hyundai-mbmzrup`) {"benefitMinSpend": 0, "rateMinSpend": 0, "rates": 1, "benefitLines": 7}
- 넥슨 현대카드 UNLIMITED (`hyundai-nexon-unlimited`) {"benefitMinSpend": 0, "rateMinSpend": 0, "rates": 1, "benefitLines": 5}

## A6 (검토 후보) 적립 한도 누락·M포인트 환산·포인트 사용 오인 — 53건

- I-기후동행카드 (`ibk-104073`) {"label": "LIVING", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- I-기후동행카드 (`ibk-104073`) {"label": "LIVING", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- IBK포인트3.8 (`ibk-103991`) {"label": "해외 기본+특별Ⅰ 합계 6.5%", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- IBK포인트체크 (`ibk-103944`) {"label": "국내외 기본 IBK포인트", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- IBK포인트체크 (`ibk-103944`) {"label": "커피 기본+추가 · 20만원 구간", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- IBK포인트체크 (`ibk-103944`) {"label": "커피 기본+추가 · 50만원 구간", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 데일리위드 (`ibk-757777`) {"label": "기본캐시백", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- GS리테일 NH농협카드 (`nh-90010162`) {"label": "해외 적립", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- NH1934 체크카드 (`nh-90010004`) {"label": "일요일 할인", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- zgm.고향으로카드 (`nh-90010216`) {"label": "주말 국내 총1%", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- zgm.일본여행중 카드 (`nh-90010476`) {"label": "국내 적립", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- zgm.일본여행중 카드 (`nh-90010476`) {"label": "기타 적립", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 강원 청년 카드(채움) (`nh-90010003`) {"label": "일요일", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 강원 청년 카드(채움) (`nh-90010003`) {"label": "일요일", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 강원여성경력이음카드 (`nh-90010033`) {"label": "일요일 할인", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 올바른이음체크카드 (`nh-90010610`) {"label": "조합원 기본+우대 0.4%", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 올바른이음체크카드 (`nh-90010610`) {"label": "하나로가족 기본+우대 0.3%", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 이응패스-여민전 체크카드 (`nh-90010565`) {"label": "NH포인트 기본", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 이응패스-여민전 체크카드 (`nh-90010565`) {"label": "NH포인트 추가", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 적립조아카드 (`nh-90010005`) {"label": "국내 적립", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 적립조아카드 (`nh-90010005`) {"label": "해외 적립", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 충북 다자녀 행복카드(체크) (`nh-90010538`) {"label": "TOP포인트", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- SC제일은행-현대카드 ZERO Edition3 (포인트형) (`sc-6266`) {"label": "기본", "note": "M포인트 1:1 원화 환산 여부 확인"}
- LOCA PLATINUM 할인형 (`lotte-P13383-A13383`) {"label": "국내외 가맹점", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 롯데포인트 플러스 카드 (`lotte-P00276-A00276`) {"label": "롯데백화점", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 삼성 BIZ iD SELECT 카드 (`samsung-aap1919`) {"label": "해외 가맹점 3%", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 신한카드 Hi-Point MyShop (`shinhan-201309240002`) {"label": "사업성경비 적립", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 신협-신한카드 Love Platinum# (`cu-credit-5`) {"label": "쇼핑", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 카드의정석 EVERY MILE SKYPASS (`woori-102488`) {"label": "해외 기본+추가 적립 · 월 100만원까지", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- KT멤버십 더블혜택 체크카드 (`internet-10`) {"label": "영화·외식·편의점 캐시백", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 원더카드 2.0 FREE+ (`hana-16948`) {"label": "딜리버리", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 원더카드 2.0 FREE+ (`hana-16948`) {"label": "온라인·오픈마켓·택시", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 원더카드 2.0 HAPPY+ (`hana-16950`) {"label": "간편결제", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- Kia Members 신용카드 Edition2 (`hyundai-mrded2`) {"label": "기본 적립 0.5~1%", "note": "M포인트 1:1 원화 환산 여부 확인"}
- Kia Members 신용카드 Edition2 (`hyundai-mrded2`) {"label": "Kia Members 제휴처 0.5~2%", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- SC제일은행-현대카드 ZERO Edition3(포인트형) (`hyundai-mzrosce3`) {"label": "국내외 가맹점", "note": "M포인트 1:1 원화 환산 여부 확인"}
- The CJ-현대카드M Edition2 (`hyundai-mcje2`) {"label": "The CJ적립금 2%", "note": "M포인트 1:1 원화 환산 여부 확인"}
- the Black (`hyundai-tbe4`) {"label": "국내외 가맹점 1.5% M포인트", "note": "M포인트 1:1 원화 환산 여부 확인"}
- the Orange (`hyundai-to`) {"label": "국내외 가맹점 1% M포인트", "note": "M포인트 1:1 원화 환산 여부 확인"}
- the Orange (`hyundai-to`) {"label": "온라인몰 10% M포인트", "note": "M포인트 1:1 원화 환산 여부 확인"}
- the Orange (`hyundai-to`) {"label": "다이닝 10% M포인트", "note": "M포인트 1:1 원화 환산 여부 확인"}
- the Orange (`hyundai-to`) {"label": "웰니스 10% M포인트", "note": "M포인트 1:1 원화 환산 여부 확인"}
- 국민행복 현대체크카드 (`hyundai-phhcc`) {"label": "전월 이용 금액 30만원 이상 시 국내 가맹점 0.1% M포인트 적립", "note": "M포인트 1:1 원화 환산 여부 확인"}
- 현대카드 X Cut (`hyundai-xcut`) {"label": "국내외 가맹점 1%", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 현대카드 X Save (`hyundai-xsav`) {"label": "국내외 가맹점 1%", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 현대카드MY BUSINESS the Orange (`hyundai-mbto`) {"label": "온라인몰 10%", "note": "M포인트 1:1 원화 환산 여부 확인"}
- 현대카드MY BUSINESS the Orange (`hyundai-mbto`) {"label": "다이닝 10%", "note": "M포인트 1:1 원화 환산 여부 확인"}
- 현대카드MY BUSINESS the Orange (`hyundai-mbto`) {"label": "웰니스 10%", "note": "M포인트 1:1 원화 환산 여부 확인"}
- 현대카드MY BUSINESS the Orange (`hyundai-mbto`) {"label": "테크 10%", "note": "M포인트 1:1 원화 환산 여부 확인"}
- 현대카드MY BUSINESS the Orange (`hyundai-mbto`) {"label": "이동 경비 10%", "note": "M포인트 1:1 원화 환산 여부 확인"}
- 현대카드ZERO Edition3(포인트형) (`hyundai-mzroe3`) {"label": "국내외 가맹점", "note": "M포인트 1:1 원화 환산 여부 확인"}
- GOAT BC 바로카드 (`bc-100008`) {"label": "국내 가맹점", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- GOAT BC 바로카드 (`bc-100008`) {"label": "국외 가맹점", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}

## A7 (자동 제외) 정액·입장형 혜택을 피킹률에서 뺀 카드 — 외식 지정 브랜드·영화관·입장형·쿠폰형 정액·연 n회 — 142건

- 신세계 푸빌라 (`bc-102603`) {"excluded": ["특별 할인 (실적, 한도 제한 없음) 신세계백화점 아카데미 2.7% 할인(이용률 낮은 업종)"], "picking": 1.7}
- 국민행복카드(체크) (`ibk-756008`) {"excluded": ["패밀리레스토랑(정액·입장형 업종)"], "picking": 3.0}
- 그린카드 v2 (`ibk-756273`) {"excluded": ["영화 20%(정액·입장형 업종)"], "picking": 5.51}
- ALL point 카드 (`kb-09162`) {"excluded": ["롯데월드 50%(이용률 낮은 업종)", "에버랜드 50%(이용률 낮은 업종)", "캐리비안베이 30%(이용률 낮은 업종)"], "picking": 1.7}
- American Express Blue Card (`kb-09115`) {"excluded": ["패밀리레스토랑 30%(정액·입장형 업종)"], "picking": 7.17}
- BeV Ⅴ카드 (스카이패스형) (`kb-09306`) {"excluded": ["문화센터 30%(이용률 낮은 업종)"], "picking": null}
- BeV Ⅴ카드 (포인트형) (`kb-09305`) {"excluded": ["문화센터 30%(이용률 낮은 업종)"], "picking": null}
- E1 LPG KB국민카드 (`kb-04459`) {"excluded": ["골프 10%(이용률 낮은 업종)", "영화 10%(정액·입장형 업종)"], "picking": 2.5}
- HERITAGE Reserve[스카이패스형] (`kb-09128`) {"excluded": ["골프백 100% 청구할인(이용률 낮은 업종)", "의료동행 100% 청구할인(무료·동반·연 n회)", "전자책 100% 청구할인(무료·동반·연 n회)"], "picking": null}
- YOU Wish 카드 (`kb-09780`) {"excluded": ["영화관 30%(정액·입장형 업종)"], "picking": 2.5}
- 교원 웰스 KB국민카드 (`kb-04417`) {"excluded": ["패밀리레스토랑 20%(정액·입장형 업종)"], "picking": 6.67}
- 국민행복카드 (`kb-02065`) {"excluded": ["키즈카페 5%(정액·입장형 업종)", "문화센터 5%(이용률 낮은 업종)"], "picking": null}
- 노리 체크카드 (`kb-01664`) {"excluded": ["CGV 35%(정액·입장형 업종)", "놀이공원 50%(이용률 낮은 업종)", "패밀리레스토랑 20%(정액·입장형 업종)"], "picking": 5.0}
- 노리2 체크카드(Global) (`kb-07972`) {"excluded": ["영화 4,000원(정액·입장형 업종)", "놀이공원 15,000원(이용률 낮은 업종)"], "picking": 9.5}
- 랭킹닭컴 신용카드 (`kb-04289`) {"excluded": ["골프 5%(이용률 낮은 업종)"], "picking": 5.0}
- 트래블러스 체크카드 (`kb-09563`) {"excluded": ["빵집 20%(건당 정액(쿠폰형))", "철도 25%(건당 정액(쿠폰형))", "고속버스 20%(건당 정액(쿠폰형))", "전국맛집 25%(건당 정액(쿠폰형))"], "picking": 6.0}
- 틴업 체크카드 (`kb-09659`) {"excluded": ["[외식] 외식 할인(정액·입장형 업종)"], "picking": 1.67}
- 틴업 체크카드(빛나핑) (`kb-09677`) {"excluded": ["[외식] 외식 할인(정액·입장형 업종)"], "picking": 1.67}
- 틴업 체크카드(빤짝핑) (`kb-09678`) {"excluded": ["[외식] 외식 할인(정액·입장형 업종)"], "picking": 1.67}
- 틴업 체크카드(오로라핑) (`kb-09676`) {"excluded": ["[외식] 외식 할인(정액·입장형 업종)"], "picking": 1.67}
- 틴업 체크카드(왕자핑) (`kb-09679`) {"excluded": ["[외식] 외식 할인(정액·입장형 업종)"], "picking": 1.67}
- 틴업 체크카드(초롱핑) (`kb-09675`) {"excluded": ["[외식] 외식 할인(정액·입장형 업종)"], "picking": 1.67}
- 틴업 체크카드(하츄핑) (`kb-09674`) {"excluded": ["[외식] 외식 할인(정액·입장형 업종)"], "picking": 1.67}
- NH FIT 신용할인형 (대한궁도협회) (`nh-90010172`) {"excluded": ["영화 건당2천원(정액·입장형 업종)"], "picking": 4.0}
- NH FIT 신용할인형(경남FC) (`nh-90010152`) {"excluded": ["영화 건당2천원(정액·입장형 업종)", "경남FC 입장권 정액할인 30%(이용률 낮은 업종)", "경남FC 메가스토어 최고 10%(이용률 낮은 업종)"], "picking": 4.0}
- NH FIT 체크할인형(경남FC) (`nh-90010153`) {"excluded": ["경남FC 입장권 정액할인 10%(이용률 낮은 업종)", "경남FC 메가스토어 최고 10%(이용률 낮은 업종)"], "picking": 2.0}
- NH대한민국히어로카드(신용) (`nh-90010600`) {"excluded": ["골프연습장 5%(이용률 낮은 업종)", "놀이공원 자유이용권 50%(이용률 낮은 업종)"], "picking": 2.4}
- NH대한민국히어로카드(체크) (`nh-90010599`) {"excluded": ["CU 특정 카테고리 심야 합산 최고 16%(이용률 낮은 업종)"], "picking": 2.0}
- NH올원 LGU+카드 (`nh-90000379`) {"excluded": ["영화 10%(정액·입장형 업종)"], "picking": 5.0}
- NH올원 LG전자BEST카드 (`nh-90000385`) {"excluded": ["영화 10%(정액·입장형 업종)"], "picking": 10.0}
- NH올원 Shopping&AMOREPACIFIC카드 (`nh-90000367`) {"excluded": ["영화 10%(정액·입장형 업종)"], "picking": 5.0}
- NH올원 Shopping&TLC카드 (`nh-90000380`) {"excluded": ["영화 10%(정액·입장형 업종)"], "picking": 10.0}
- New 경기 i-PLUS카드(신용) (`nh-90010020`) {"excluded": ["외식 5%(적용처 아웃백·온더보더·VIPS — 정액·입장형 업종)", "놀이공원 자유이용권 50%(이용률 낮은 업종)"], "picking": 1.67}
- zgm.play++카드 (`nh-90010468`) {"excluded": ["놀이공원 자유이용권 50%(이용률 낮은 업종)"], "picking": 3.33}
- zgm.rounding카드 (`nh-90010213`) {"excluded": ["쇼골프50%(이용률 낮은 업종)", "일반 골프5%(이용률 낮은 업종)", "골프5%(이용률 낮은 업종)"], "picking": 1.67}
- zgm.휴가중카드 (`nh-90010184`) {"excluded": ["호텔스닷컴20%(이용률 낮은 업종)"], "picking": 2.25}
- 경남 아이다누리카드(신용) (`nh-90010001`) {"excluded": ["패밀리 레스토랑 할인 5%(정액·입장형 업종)"], "picking": 3.33}
- 기후동행카드(신용) (`nh-90010526`) {"excluded": ["놀이공원 자유이용권 50%(이용률 낮은 업종)"], "picking": null}
- 기후동행카드(체크) (`nh-90010527`) {"excluded": ["어학시험 5%(무료·동반·연 n회)", "CGV 2,000원(정액·입장형 업종)"], "picking": 3.0}
- 내일배움카드(신용) (`nh-90000207`) {"excluded": ["외식 10%(적용처 아웃백·빕스·온더보더 — 정액·입장형 업종)"], "picking": 8.75}
- 올바른FLEX카드 (`nh-90010051`) {"excluded": ["영화30%(정액·입장형 업종)", "영화 30%(정액·입장형 업종)"], "picking": 5.23}
- 올바른OIL&PASS카드 (`nh-90010031`) {"excluded": ["차량 구매 1%(무료·동반·연 n회)"], "picking": null}
- 인천 New아이모아카드(신용) (`nh-90010043`) {"excluded": ["놀이공원 자유이용권 50%(이용률 낮은 업종)"], "picking": null}
- 전북 New 아이조아카드(신용) (`nh-90010210`) {"excluded": ["패밀리 레스토랑 할인 5%(정액·입장형 업종)"], "picking": 3.33}
- 충남 다자녀행복키움카드(신용) (`nh-90010045`) {"excluded": ["패밀리 레스토랑 할인 5%(정액·입장형 업종)", "놀이공원·문화시설 50%/30%(이용률 낮은 업종)"], "picking": 5.95}
- THE 1(SC제일은행) (`sc-4231`) {"excluded": ["골프(이용률 낮은 업종)"], "picking": 1.5}
- 신세계이마트 SC제일은행 삼성카드 2 (`sc-4420`) {"excluded": ["롯데시네마 동반 1인 50%(정액·입장형 업종)", "놀이공원·워터파크 30~50%(이용률 낮은 업종)"], "picking": null}
- GREIT카드 (`im-311689`) {"excluded": ["스타벅스 20%(건당 정액(쿠폰형))"], "picking": 2.0}
- NEW 현대백화점 체크카드 (`im-311919`) {"excluded": ["영화(정액·입장형 업종)"], "picking": 5.75}
- Y+체크카드 (`im-310839`) {"excluded": ["패밀리레스토랑(정액·입장형 업종)"], "picking": 0.33}
- iM ONE 카드 (`im-310868`) {"excluded": ["외식 20%(적용처 아웃백·TGIF·VIPS — 정액·입장형 업종)"], "picking": 3.67}
- iM Pet Love 카드 (`im-311511`) {"excluded": ["패밀리레스토랑 20%(정액·입장형 업종)"], "picking": 4.67}
- 국민행복카드(체크) (`im-311786`) {"excluded": ["패밀리레스토랑 5%(정액·입장형 업종)", "키즈파크 3%(정액·입장형 업종)"], "picking": 3.0}
- 그린카드 v2 (`im-311692`) {"excluded": ["영화 20%(정액·입장형 업종)"], "picking": 5.0}
- 대구단디 신용카드 (`im-554077`) {"excluded": ["패밀리레스토랑 10%(정액·입장형 업종)"], "picking": 0.75}
- 대백-iM 뱅크카드(공통) (`im-554132`) {"excluded": ["패밀리레스토랑 10%(정액·입장형 업종)", "놀이공원 최대 50%(이용률 낮은 업종)", "테마파크 최대 40%(이용률 낮은 업종)"], "picking": 10.0}
- 부자되세요 홈쇼핑카드(신용) (`im-311621`) {"excluded": ["패밀리레스토랑 10%(정액·입장형 업종)"], "picking": 10.0}
- 부자되세요 홈쇼핑카드(체크) (`im-311651`) {"excluded": ["패밀리레스토랑 10%(정액·입장형 업종)"], "picking": 6.67}
- BNK 2030 플래티늄 카드 골드 (`kn-0000200586`) {"excluded": ["호텔 예약 7%(적용처 호텔스닷컴·아고다·익스피디아 — 정액·입장형 업종)", "영화 30%(정액·입장형 업종)"], "picking": 0.75}
- BNK 2030 플래티늄 카드 실버 (`kn-0000205945`) {"excluded": ["호텔 예약 5%(적용처 호텔스닷컴·아고다·익스피디아 — 정액·입장형 업종)", "영화 30%(정액·입장형 업종)"], "picking": 0.75}
- … 외 82건 (--detail 로 전체 표)

## A8 정리본 적용처가 정액·입장형인데 계산에 남은 혜택(pickingExclude 누락) — 0건

없음.

## B1 상품설명서 정리본은 있는데 피킹률이 비는 카드 — 347건

- BC 바로 에어마스터 (`bc-104452`) {"issuer": "BC 바로카드", "termBenefits": 3, "minimumSpend": 500000, "rates": 0, "pending": false, "benefits": 2}
- BC 바로 에어맥스 (`bc-104453`) {"issuer": "BC 바로카드", "termBenefits": 8, "minimumSpend": 500000, "rates": 0, "pending": false, "benefits": 8}
- BLISS Mileage (`ibk-104506`) {"issuer": "IBK기업은행", "termBenefits": 2, "minimumSpend": 500000, "rates": 0, "pending": false, "benefits": 2}
- BLISS.5 (IBK) SKYPASS (`ibk-033103`) {"issuer": "IBK기업은행", "termBenefits": 2, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- BLISS.5 (IBK) TOP (`ibk-034721`) {"issuer": "IBK기업은행", "termBenefits": 2, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- BOC(福) (`ibk-104417`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 500000, "rates": 0, "pending": false, "benefits": 1}
- I-Campus(일상생활형) (`ibk-104311`) {"issuer": "IBK기업은행", "termBenefits": 2, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- I-Mileage(대한항공마일리지) (`ibk-103401`) {"issuer": "IBK기업은행", "termBenefits": 4, "minimumSpend": 500000, "rates": 0, "pending": true, "benefits": 2}
- I-Travel (`ibk-104084`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 500000, "rates": 0, "pending": false, "benefits": 2}
- IBK-Syrup카드(신용) (`ibk-037086`) {"issuer": "IBK기업은행", "termBenefits": 2, "minimumSpend": 300000, "rates": 0, "pending": false, "benefits": 2}
- IBK-Syrup카드(체크) (`ibk-038357`) {"issuer": "IBK기업은행", "termBenefits": 2, "minimumSpend": 300000, "rates": 0, "pending": false, "benefits": 2}
- K22 Mileage SKYPASS (`ibk-103039`) {"issuer": "IBK기업은행", "termBenefits": 2, "minimumSpend": 500000, "rates": 0, "pending": false, "benefits": 2}
- Olleh Super DC카드 (`ibk-755847`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- Shopping &amp Joy (쇼핑앤조이) (`ibk-756545`) {"issuer": "IBK기업은행", "termBenefits": 6, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- 부자되세요 더 마일리지(체크) (`ibk-756228`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- 알토스카드 (`ibk-101642`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 0, "rates": 0, "pending": true, "benefits": 2}
- 용인시민카드(신용) (`ibk-756176`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- 용인시민카드(체크) (`ibk-756189`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 200000, "rates": 0, "pending": true, "benefits": 2}
- 인피니트 스카이패스 카드 (`ibk-225018`) {"issuer": "IBK기업은행", "termBenefits": 2, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- 인피니트 아시아나클럽 카드 (`ibk-225021`) {"issuer": "IBK기업은행", "termBenefits": 10, "minimumSpend": 0, "rates": 1, "pending": true, "benefits": 10}
- 일년의 설렘 (`ibk-927248`) {"issuer": "IBK기업은행", "termBenefits": 3, "minimumSpend": 500000, "rates": 0, "pending": true, "benefits": 2}
- 일상의 기쁨(신용) (`ibk-927222`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 500000, "rates": 0, "pending": true, "benefits": 2}
- 일상의 기쁨(체크) (`ibk-927235`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- 참! 좋은 kt wiz카드(신용) (`ibk-755889`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- 참! 좋은 kt wiz카드(체크) (`ibk-755892`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- 참! 좋은 다이소카드(체크) (`ibk-756309`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 200000, "rates": 0, "pending": true, "benefits": 2}
- 코웨이IBK카드 (`ibk-756532`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 300000, "rates": 0, "pending": false, "benefits": 1}
- 하이틴즈(Hi TEENS Check) (`ibk-100026`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 100000, "rates": 0, "pending": true, "benefits": 2}
- 후불 하이패스카드 (`ibk-737263`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 0, "rates": 0, "pending": true, "benefits": 1}
- BeV Ⅴ카드 (스카이패스형) (`kb-09306`) {"issuer": "KB국민카드", "termBenefits": 26, "minimumSpend": 500000, "rates": 10, "pending": true, "benefits": 26}
- BeV Ⅴ카드 (포인트형) (`kb-09305`) {"issuer": "KB국민카드", "termBenefits": 26, "minimumSpend": 500000, "rates": 10, "pending": true, "benefits": 26}
- HERITAGE Classic[스카이패스형] (`kb-09139`) {"issuer": "KB국민카드", "termBenefits": 7, "minimumSpend": 500000, "rates": 0, "pending": true, "benefits": 7}
- HERITAGE Reserve[스카이패스형] (`kb-09128`) {"issuer": "KB국민카드", "termBenefits": 12, "minimumSpend": 0, "rates": 5, "pending": true, "benefits": 12}
- HERITAGE Smart [할인형] (`kb-09125`) {"issuer": "KB국민카드", "termBenefits": 3, "minimumSpend": 500000, "rates": 0, "pending": false, "benefits": 1}
- HERITAGE Smart[대한항공 마일리지형] (`kb-09126`) {"issuer": "KB국민카드", "termBenefits": 6, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 1}
- KB Pay 챌린지+카드 (`kb-09114`) {"issuer": "KB국민카드", "termBenefits": 3, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- KB Pay 챌린지카드 (`kb-09113`) {"issuer": "KB국민카드", "termBenefits": 2, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- LG전자 KB국민카드 (`kb-04425`) {"issuer": "KB국민카드", "termBenefits": 2, "minimumSpend": 300000, "rates": 0, "pending": false, "benefits": 2}
- SK내트럭 유가보조금카드 (`kb-04550`) {"issuer": "KB국민카드", "termBenefits": 2, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- STARTLUCK 카드 (`kb-02076`) {"issuer": "KB국민카드", "termBenefits": 2, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- WE:SH Travel (`kb-09561`) {"issuer": "KB국민카드", "termBenefits": 8, "minimumSpend": 300000, "rates": 2, "pending": true, "benefits": 8}
- 가온 플래티늄바우처카드 (`kb-09200`) {"issuer": "KB국민카드", "termBenefits": 7, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- 국민행복카드 (`kb-02065`) {"issuer": "KB국민카드", "termBenefits": 9, "minimumSpend": 400000, "rates": 0, "pending": true, "benefits": 9}
- 굿데이카드 (`kb-09061`) {"issuer": "KB국민카드", "termBenefits": 5, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- 스카이패스 티타늄 카드 (`kb-04285`) {"issuer": "KB국민카드", "termBenefits": 5, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- 스타트럭Ⅱ GS칼텍스카드 (`kb-04095`) {"issuer": "KB국민카드", "termBenefits": 2, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- 제주항공 J 포인트 KB국민카드 (`kb-04420`) {"issuer": "KB국민카드", "termBenefits": 3, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- 첵첵 체크카드 (`kb-01914`) {"issuer": "KB국민카드", "termBenefits": 9, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 9}
- 코웨이Ⅱ 카드 (`kb-04423`) {"issuer": "KB국민카드", "termBenefits": 2, "minimumSpend": 400000, "rates": 0, "pending": true, "benefits": 2}
- KT수퍼할부카드(비씨) (`nh-90000396`) {"issuer": "NH농협카드", "termBenefits": 2, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- New 제주아이사랑행복카드(신용) (`nh-90010049`) {"issuer": "NH농협카드", "termBenefits": 2, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- New후불하이패스카드 (`nh-90000351`) {"issuer": "NH농협카드", "termBenefits": 2, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- ON PLATINUM카드(스카이패스) (`nh-90010058`) {"issuer": "NH농협카드", "termBenefits": 3, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- SIM형후불하이패스카드 (`nh-90000375`) {"issuer": "NH농협카드", "termBenefits": 2, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- zgm 스스로카드 (`nh-90010575`) {"issuer": "NH농협카드", "termBenefits": 1, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 1}
- 기후동행카드(신용) (`nh-90010526`) {"issuer": "NH농협카드", "termBenefits": 9, "minimumSpend": 300000, "rates": 3, "pending": true, "benefits": 9}
- 올바른OIL&PASS카드 (`nh-90010031`) {"issuer": "NH농협카드", "termBenefits": 8, "minimumSpend": 400000, "rates": 4, "pending": true, "benefits": 8}
- 올바른TRAVEL카드(일본특화) (`nh-90000387`) {"issuer": "NH농협카드", "termBenefits": 3, "minimumSpend": 300000, "rates": 0, "pending": false, "benefits": 2}
- 위 레아카드(스카이패스) (`nh-90010023`) {"issuer": "NH농협카드", "termBenefits": 5, "minimumSpend": 500000, "rates": 0, "pending": false, "benefits": 2}
- 위 테라카드(스카이패스) (`nh-90010026`) {"issuer": "NH농협카드", "termBenefits": 5, "minimumSpend": 500000, "rates": 0, "pending": false, "benefits": 2}
- … 외 287건 (--detail 로 전체 표)

## B2 정리본 혜택 표가 카드 DB보다 자세한 카드 — 540건

- BC 바로 On＆Off 카드 (`bc-102040`) {"cardBenefits": 2, "termBenefits": 5}
- KaPick (`bc-103862`) {"cardBenefits": 2, "termBenefits": 6}
- 모두의그린카드 (`bc-105424`) {"cardBenefits": 2, "termBenefits": 5}
- 밥바라밥 페이북머니 체크카드 (`bc-102095`) {"cardBenefits": 2, "termBenefits": 4}
- 신세계 SEVEN FLEX (`bc-101883`) {"cardBenefits": 2, "termBenefits": 5}
- 신세계 리워드 플러스 (`bc-101877`) {"cardBenefits": 2, "termBenefits": 6}
- 신세계 콰트로 플러스 (`bc-101874`) {"cardBenefits": 2, "termBenefits": 5}
- 신세계 푸빌라 (`bc-102603`) {"cardBenefits": 2, "termBenefits": 5}
- 페이북카드 (`bc-105052`) {"cardBenefits": 2, "termBenefits": 5}
- AK IBK 체크카드 (`ibk-756118`) {"cardBenefits": 2, "termBenefits": 7}
- I-ALL 체크 (`ibk-103947`) {"cardBenefits": 2, "termBenefits": 4}
- I-Mileage(대한항공마일리지) (`ibk-103401`) {"cardBenefits": 2, "termBenefits": 4}
- I-Pet (`ibk-103118`) {"cardBenefits": 2, "termBenefits": 6}
- IBK포인트 (`ibk-103937`) {"cardBenefits": 1, "termBenefits": 5}
- IBK포인트3.8 (`ibk-103991`) {"cardBenefits": 1, "termBenefits": 3}
- K-패스(체크) (`ibk-103109`) {"cardBenefits": 2, "termBenefits": 5}
- Shopping &amp Joy (쇼핑앤조이) (`ibk-756545`) {"cardBenefits": 2, "termBenefits": 6}
- 국민행복카드(신용) (`ibk-755999`) {"cardBenefits": 2, "termBenefits": 5}
- 국민행복카드(체크) (`ibk-756008`) {"cardBenefits": 2, "termBenefits": 5}
- ALL 카드 (`kb-09922`) {"cardBenefits": 2, "termBenefits": 5}
- American Express Blue Card (`kb-09115`) {"cardBenefits": 2, "termBenefits": 7}
- American Express Rose Gold Card (`kb-09116`) {"cardBenefits": 2, "termBenefits": 6}
- Biz Prime 카드 (`kb-09106`) {"cardBenefits": 2, "termBenefits": 5}
- CU KB국민카드 (`kb-09060`) {"cardBenefits": 2, "termBenefits": 4}
- E1 LPG KB국민카드 (`kb-04459`) {"cardBenefits": 2, "termBenefits": 7}
- EV 카드 (`kb-00230`) {"cardBenefits": 2, "termBenefits": 5}
- Easy auto 티타늄카드 (`kb-09246`) {"cardBenefits": 2, "termBenefits": 7}
- Easy on카드 (`kb-09244`) {"cardBenefits": 2, "termBenefits": 6}
- GS SHOP KB국민카드 (`kb-04431`) {"cardBenefits": 2, "termBenefits": 4}
- HERITAGE Classic[할인형] (`kb-09138`) {"cardBenefits": 1, "termBenefits": 6}
- HERITAGE Smart [할인형] (`kb-09125`) {"cardBenefits": 1, "termBenefits": 3}
- HERITAGE Smart[대한항공 마일리지형] (`kb-09126`) {"cardBenefits": 1, "termBenefits": 6}
- KB국민 펫코노미 카드 (`kb-04404`) {"cardBenefits": 2, "termBenefits": 4}
- My WE:SH 카드 (`kb-09923`) {"cardBenefits": 2, "termBenefits": 7}
- NEED Pay 카드 (`kb-09800`) {"cardBenefits": 2, "termBenefits": 7}
- On the Go 체크카드 (`kb-09701`) {"cardBenefits": 2, "termBenefits": 6}
- SK에너지 러브유 KB국민카드 (`kb-02245`) {"cardBenefits": 2, "termBenefits": 5}
- SK인텔릭스 올림 KB국민카드 (`kb-04418`) {"cardBenefits": 2, "termBenefits": 5}
- TMAP KB국민카드 (`kb-09389`) {"cardBenefits": 2, "termBenefits": 4}
- The CJ KB국민카드 (`kb-01142`) {"cardBenefits": 2, "termBenefits": 5}
- WE:SH All+ 카드 (`kb-09297`) {"cardBenefits": 2, "termBenefits": 6}
- WE:SH Daily 카드 (`kb-09570`) {"cardBenefits": 2, "termBenefits": 7}
- Wavve 카드 (`kb-04287`) {"cardBenefits": 2, "termBenefits": 4}
- YOU With 카드 (`kb-09924`) {"cardBenefits": 2, "termBenefits": 7}
- 가온 Biz카드 (`kb-09176`) {"cardBenefits": 2, "termBenefits": 4}
- 가온 올포인트 체크카드 (`kb-01998`) {"cardBenefits": 2, "termBenefits": 7}
- 가온 플래티늄바우처카드 (`kb-09200`) {"cardBenefits": 2, "termBenefits": 7}
- 골든라이프올림카드 (`kb-04451`) {"cardBenefits": 2, "termBenefits": 4}
- 교원 웰스 KB국민카드 (`kb-04417`) {"cardBenefits": 2, "termBenefits": 6}
- 국방멤버쉽카드 (`kb-00996`) {"cardBenefits": 2, "termBenefits": 4}
- 굿데이올림카드 (`kb-09063`) {"cardBenefits": 2, "termBenefits": 7}
- 굿데이카드 (`kb-09061`) {"cardBenefits": 2, "termBenefits": 5}
- 기후동행 체크카드 (`kb-04919`) {"cardBenefits": 2, "termBenefits": 4}
- 기후동행카드 (`kb-04918`) {"cardBenefits": 2, "termBenefits": 4}
- 다담카드(비 OTP) (`kb-09169`) {"cardBenefits": 2, "termBenefits": 5}
- 두산베어스 KB체크카드 (`kb-02212`) {"cardBenefits": 2, "termBenefits": 5}
- 두산베어스 KB카드 (`kb-02219`) {"cardBenefits": 2, "termBenefits": 5}
- 롯데마트 KB국민카드 (`kb-09180`) {"cardBenefits": 2, "termBenefits": 5}
- 마라톤카드 (`kb-09821`) {"cardBenefits": 2, "termBenefits": 5}
- 볼트업 KB EV 카드 (`kb-00236`) {"cardBenefits": 2, "termBenefits": 5}
- … 외 480건 (--detail 로 전체 표)

## C1 혜택 줄이 추상 문구만 있는 카드(대상 업종·가맹점 없음) — 0건

없음.

## C2 혜택은 인정인데 전월실적이 ?로 남은 칸 — 0건

없음.
