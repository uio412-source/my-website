# Mr. Cards 피킹률·혜택 전수 검사

> `python3 tools/data/picking_audit.py --md docs/picking-audit.md`가 만든 검사 결과입니다. 손으로 고치지 말고 다시 생성하세요.
> 화면과 같은 순서(`catalog-snapshot.json` → `verified-card-rules.json.gz` → `terms-rules.json.gz` → `picking-review.json`)로 계산하고, `pickingOptions()`(lib/catalog-model.ts)를 그대로 옮겨 쓴 사본입니다.

- 검사일 2026-11-30 09:53 · 카드 1,579장 · 요율 모델 있음 419장 · 피킹률 계산됨 219장 · 상품설명서 정리본 1,338장 · 요율 확인 대기(rewardCoveragePending) 755장

## A1 수수료 면제를 요율에 더한 카드(가정과 원문 확인) — 6건

- 클래시 트래블카드 (`nh-90010544`) {"rate": "해외 기본 적립", "value": 4.25, "waiver": 1.25, "waiverMinimumSpend": 0, "rateMinimumSpend": 0, "note": "면제 %가 같은 적립률에 더해져 표시"}
- 클래시 트래블카드 (`nh-90010544`) {"rate": "해외 우대 적립", "value": 3.23, "waiver": 1.25, "waiverMinimumSpend": 0, "rateMinimumSpend": 1000001, "note": "면제 %가 같은 적립률에 더해져 표시"}
- 신한카드 SOL트래블 (`shinhan-202406130001`) {"rate": "해외 일시불 적립", "value": 1.68, "waiver": 1.18, "waiverMinimumSpend": 0, "rateMinimumSpend": 0, "note": "면제 %가 같은 적립률에 더해져 표시"}
- 카드의정석 EVERY MILE SKYPASS (`woori-102488`) {"rate": "해외 기본+추가 적립 · 월 100만원까지", "value": 5.3, "waiver": 1.3, "waiverMinimumSpend": 0, "rateMinimumSpend": 0, "note": "면제 %가 같은 적립률에 더해져 표시"}
- 트래블월렛 우리카드 (`woori-102722`) {"rate": "해외 수수료 면제 · 무실적", "value": 1.4, "waiver": 1.4, "waiverMinimumSpend": 0, "rateMinimumSpend": 0, "note": "면제 %가 같은 적립률에 더해져 표시"}
- 트래블월렛 우리카드 (`woori-102722`) {"rate": "해외 신용 트래블 포인트 적립", "value": 2.2, "waiver": 1.4, "waiverMinimumSpend": 0, "rateMinimumSpend": 400000, "note": "면제 %가 같은 적립률에 더해져 표시"}

## A2 전월실적 조건 영역과 혜택 영역이 다른 카드 — 0건

없음.

## A3 피킹률 5% 초과(한도·근거 확인) — 16건

- CHALLENGE BAG KB국민카드 (`kb-04409`) {"label": "11번가 SK Pay 11% OK캐쉬백 적립", "value": 11.0, "spend": 400000, "kind": "rate", "cap": 50000}
- 노리2 체크카드(Global) (`kb-07972`) {"label": "전월 20만원 · 월간 통합할인한도 배분", "value": 10.0, "spend": 200000.0, "kind": "plan", "cap": null}
- 노리2 체크카드(Global) (`kb-07972`) {"label": "전월 40만원 · 월간 통합할인한도 배분", "value": 7.5, "spend": 400000.0, "kind": "plan", "cap": null}
- 노리2 체크카드(Global) (`kb-07972`) {"label": "전월 60만원 · 월간 통합할인한도 배분", "value": 5.42, "spend": 600000.0, "kind": "plan", "cap": null}
- 반려愛카드(강아지) (`kb-04260`) {"label": "반려동물", "value": 6.67, "spend": 300000, "kind": "rate", "cap": 20000}
- zgm shopping카드 (`nh-90010505`) {"label": "전월 150만원 최적 배분", "value": 5.33, "spend": 1500000.0, "kind": "plan", "cap": null}
- zgm 할인카드 (`nh-90010515`) {"label": "전월 40만원 최적 배분", "value": 6.17, "spend": 400000.0, "kind": "plan", "cap": null}
- 올바른FLEX카드 (`nh-90010051`) {"label": "전월 30만원 최적 배분", "value": 6.0, "spend": 533095.2380952381, "kind": "plan", "cap": null}
- 삼성 BIZ iD SELECT 카드 (`samsung-aap1919`) {"label": "AI 워크툴·인앱 결제 20%", "value": 6.0, "spend": 1000000, "kind": "rate", "cap": 60000}
- 삼성카드 taptap O (`samsung-aap1483`) {"label": "라이프스타일·교통·통신·영화 할인 최초 30만원 구간의 단일 월 최대 혜택", "value": 11.67, "spend": 300000, "kind": "scenario", "cap": null}
- 삼성카드 taptap O (`samsung-aap1483`) {"label": "전월 30만원 · 영역별 한도 배분", "value": 11.67, "spend": 300000.0, "kind": "plan", "cap": null}
- 아모레퍼시픽 신한카드 (`shinhan-202102250002`) {"label": "아모레퍼시픽 적립", "value": 6.0, "spend": 400000, "kind": "rate", "cap": 24000}
- 카드의정석 EVERY MILE SKYPASS (`woori-102488`) {"label": "해외 기본+추가 적립 · 월 100만원까지", "value": 5.3, "spend": null, "kind": "rate", "cap": null}
- 하나증권 캐시백 투자 카드 (`hana-16937`) {"label": "전월 30만원 · 월 30만원 최대 배분", "value": 6.67, "spend": 300000.0, "kind": "plan", "cap": null}
- 케이뱅크 BUSINESS 현대카드 (`hyundai-smekbnk`) {"label": "전월 50만원 충족 · H-Coin 환산", "value": 5.47, "spend": 500000.0, "kind": "plan", "cap": null}
- MG+ S 하나카드 (`mg-15417`) {"label": "전월 100만원 · 간편결제로 통합 한도 달성", "value": 6.0, "spend": 1000000.0, "kind": "plan", "cap": null}

## A4 요율 일부만 있고 모델 완성 표시가 없는 카드 — 0건

없음.

## A5 (참고) 혜택별 실적이 달라 요율 모델이 일부 영역만 덮는 카드 — 19건

- 인피니트 아시아나클럽 카드 (`ibk-225021`) {"benefitMinSpend": 0, "rateMinSpend": 0, "rates": 1, "benefitLines": 5}
- Easy ring 티타늄카드 (`kb-09253`) {"benefitMinSpend": 500000, "rateMinSpend": 1500000, "rates": 1}
- 노리2 체크카드(Global) (`kb-07972`) {"benefitMinSpend": 200000, "rateMinSpend": 300000, "rates": 3}
- 직장인보너스체크카드 (`kb-01690`) {"benefitMinSpend": 200000, "rateMinSpend": 0, "rates": 1, "benefitLines": 10}
- 트래블러스 체크카드 (`kb-09563`) {"benefitMinSpend": 200000, "rateMinSpend": 200000, "rates": 1, "benefitLines": 8}
- REXⅡ(TOP포인트형) (`kn-0000211223`) {"benefitMinSpend": 400000, "rateMinSpend": 0, "rates": 1, "benefitLines": 9}
- 요즘쇼핑카드 (`kn-0000203120`) {"benefitMinSpend": 400000, "rateMinSpend": 400000, "rates": 1, "benefitLines": 9}
- 키스해링 체크카드 (`kn-0000209893`) {"benefitMinSpend": 200000, "rateMinSpend": 0, "rates": 1, "benefitLines": 8}
- KT 할부 S 삼성카드 (`samsung-aap1839`) {"benefitMinSpend": 400000, "rateMinSpend": 800000, "rates": 2}
- T 라이트 삼성카드 (`samsung-aap1613`) {"benefitMinSpend": 400000, "rateMinSpend": 800000, "rates": 2}
- U+ 라이트 삼성카드 (`samsung-aap1893`) {"benefitMinSpend": 400000, "rateMinSpend": 800000, "rates": 2}
- 신한카드 The CLASSIC Air (`shinhan-202603060001`) {"benefitMinSpend": 500000, "rateMinSpend": 0, "rates": 1, "benefitLines": 6}
- #tag1카드 Navy (`hana-8554`) {"benefitMinSpend": 400000, "rateMinSpend": 400000, "rates": 1, "benefitLines": 11}
- #tag1카드 Orange (`hana-8552`) {"benefitMinSpend": 300000, "rateMinSpend": 300000, "rates": 1, "benefitLines": 11}
- 1Q Special+ (`hana-7969`) {"benefitMinSpend": 300000, "rateMinSpend": 300000, "rates": 1, "benefitLines": 5}
- the Black (`hyundai-tbe4`) {"benefitMinSpend": 500000, "rateMinSpend": 500000, "rates": 1, "benefitLines": 4}
- 카카오뱅크 BUSINESS 현대카드 PRIME (`hyundai-smekkobp`) {"benefitMinSpend": 500000, "rateMinSpend": 500000, "rates": 1, "benefitLines": 10}
- 현대카드MY BUSINESS Summit (`hyundai-spmmb`) {"benefitMinSpend": 500000, "rateMinSpend": 500000, "rates": 1, "benefitLines": 9}
- 현대카드MY BUSINESS ZERO Up(포인트형) (`hyundai-mbmzrup`) {"benefitMinSpend": 0, "rateMinSpend": 0, "rates": 1, "benefitLines": 7}

## A6 (검토 후보) 적립 한도 누락·M포인트 환산·포인트 사용 오인 — 13건

- IBK포인트3.8 (`ibk-103991`) {"label": "해외 기본+특별Ⅰ 합계 6.5%", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- IBK포인트체크 (`ibk-103944`) {"label": "국내외 기본 IBK포인트", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- IBK포인트체크 (`ibk-103944`) {"label": "커피 기본+추가 · 20만원 구간", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- IBK포인트체크 (`ibk-103944`) {"label": "커피 기본+추가 · 50만원 구간", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 데일리위드 (`ibk-757777`) {"label": "기본캐시백", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- zgm.고향으로카드 (`nh-90010216`) {"label": "주말 국내 총1%", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 올바른이음체크카드 (`nh-90010610`) {"label": "조합원 기본+우대 0.4%", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 올바른이음체크카드 (`nh-90010610`) {"label": "하나로가족 기본+우대 0.3%", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 삼성 BIZ iD SELECT 카드 (`samsung-aap1919`) {"label": "해외 가맹점 3%", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 카드의정석 EVERY MILE SKYPASS (`woori-102488`) {"label": "해외 기본+추가 적립 · 월 100만원까지", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 국민행복 현대체크카드 (`hyundai-phhcc`) {"label": "전월 이용 금액 30만원 이상 시 국내 가맹점 0.1% M포인트 적립", "note": "M포인트 1:1 원화 환산 여부 확인"}
- 현대카드 X Cut (`hyundai-xcut`) {"label": "국내외 가맹점 1%", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 현대카드 X Save (`hyundai-xsav`) {"label": "국내외 가맹점 1%", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}

## B1 상품설명서 정리본은 있는데 피킹률이 비는 카드 — 1135건

- BC 바로 ZONE 카드 (`bc-104520`) {"issuer": "BC 바로카드", "termBenefits": 10, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- BC 바로 에어마스터 (`bc-104452`) {"issuer": "BC 바로카드", "termBenefits": 3, "minimumSpend": 500000, "rates": 0, "pending": false, "benefits": 2}
- BC 바로 에어맥스 (`bc-104453`) {"issuer": "BC 바로카드", "termBenefits": 8, "minimumSpend": 500000, "rates": 0, "pending": false, "benefits": 2}
- KT SUPER DC BC 바로카드 (`bc-104063`) {"issuer": "BC 바로카드", "termBenefits": 3, "minimumSpend": 400000, "rates": 0, "pending": true, "benefits": 2}
- KT 마이알뜰폰 BC 바로카드 (`bc-103127`) {"issuer": "BC 바로카드", "termBenefits": 2, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- KaPick (`bc-103862`) {"issuer": "BC 바로카드", "termBenefits": 6, "minimumSpend": 150000, "rates": 0, "pending": true, "benefits": 2}
- MACAO 카드 (`bc-101010`) {"issuer": "BC 바로카드", "termBenefits": 3, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- kt DC PLUS 카드 (`bc-103125`) {"issuer": "BC 바로카드", "termBenefits": 2, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- 그린카드 (`bc-100980`) {"issuer": "BC 바로카드", "termBenefits": 8, "minimumSpend": 200000, "rates": 0, "pending": true, "benefits": 2}
- 로스트아크 카드 (`bc-101686`) {"issuer": "BC 바로카드", "termBenefits": 3, "minimumSpend": 0, "rates": 0, "pending": true, "benefits": 2}
- 모두의그린카드 (`bc-105424`) {"issuer": "BC 바로카드", "termBenefits": 5, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- 밥바라밥 페이북머니 체크카드 (`bc-102095`) {"issuer": "BC 바로카드", "termBenefits": 4, "minimumSpend": 200000, "rates": 0, "pending": true, "benefits": 2}
- 신세계 SEVEN FLEX (`bc-101883`) {"issuer": "BC 바로카드", "termBenefits": 5, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- 신세계 리워드 플러스 (`bc-101877`) {"issuer": "BC 바로카드", "termBenefits": 6, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- 신세계 콰트로 플러스 (`bc-101874`) {"issuer": "BC 바로카드", "termBenefits": 5, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- 신세계 클리어 플러스 (`bc-101881`) {"issuer": "BC 바로카드", "termBenefits": 8, "minimumSpend": 200000, "rates": 0, "pending": true, "benefits": 2}
- 케이뱅크 히든카드 (`bc-105000`) {"issuer": "BC 바로카드", "termBenefits": 3, "minimumSpend": 400000, "rates": 1, "pending": true, "benefits": 2}
- 페이북카드 (`bc-105052`) {"issuer": "BC 바로카드", "termBenefits": 5, "minimumSpend": 400000, "rates": 2, "pending": true, "benefits": 2}
- AK IBK 체크카드 (`ibk-756118`) {"issuer": "IBK기업은행", "termBenefits": 7, "minimumSpend": 300000, "rates": 0, "pending": false, "benefits": 2}
- BLISS Mileage (`ibk-104506`) {"issuer": "IBK기업은행", "termBenefits": 2, "minimumSpend": 500000, "rates": 0, "pending": false, "benefits": 2}
- BLISS.5 (IBK) SKYPASS (`ibk-033103`) {"issuer": "IBK기업은행", "termBenefits": 2, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- BLISS.5 (IBK) TOP (`ibk-034721`) {"issuer": "IBK기업은행", "termBenefits": 2, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- BOC(福) (`ibk-104417`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 500000, "rates": 0, "pending": false, "benefits": 1}
- Hola ISIC 국제학생증 체크카드 (`ibk-756151`) {"issuer": "IBK기업은행", "termBenefits": 9, "minimumSpend": 0, "rates": 0, "pending": true, "benefits": 2}
- Hola IYTC 국제청소년증 체크카드 (`ibk-756147`) {"issuer": "IBK기업은행", "termBenefits": 2, "minimumSpend": 200000, "rates": 0, "pending": true, "benefits": 2}
- I-Campus(일상생활형) (`ibk-104311`) {"issuer": "IBK기업은행", "termBenefits": 2, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- I-Mileage(대한항공마일리지) (`ibk-103401`) {"issuer": "IBK기업은행", "termBenefits": 4, "minimumSpend": 500000, "rates": 0, "pending": true, "benefits": 2}
- I-Pet (`ibk-103118`) {"issuer": "IBK기업은행", "termBenefits": 6, "minimumSpend": 400000, "rates": 0, "pending": true, "benefits": 2}
- I-Travel (`ibk-104084`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 500000, "rates": 0, "pending": false, "benefits": 2}
- I-기후동행카드 (`ibk-104073`) {"issuer": "IBK기업은행", "termBenefits": 3, "minimumSpend": 0, "rates": 1, "pending": true, "benefits": 2}
- I-어디로든그린카드 (`ibk-103214`) {"issuer": "IBK기업은행", "termBenefits": 3, "minimumSpend": 0, "rates": 0, "pending": true, "benefits": 2}
- IBK 나라사랑카드 (`ibk-756053`) {"issuer": "IBK기업은행", "termBenefits": 8, "minimumSpend": 250000, "rates": 0, "pending": false, "benefits": 2}
- IBK 하이브리드(Hybrid)카드 (`ibk-929505`) {"issuer": "IBK기업은행", "termBenefits": 2, "minimumSpend": 0, "rates": 0, "pending": true, "benefits": 2}
- IBK-Syrup카드(신용) (`ibk-037086`) {"issuer": "IBK기업은행", "termBenefits": 2, "minimumSpend": 300000, "rates": 0, "pending": false, "benefits": 2}
- IBK-Syrup카드(체크) (`ibk-038357`) {"issuer": "IBK기업은행", "termBenefits": 2, "minimumSpend": 300000, "rates": 0, "pending": false, "benefits": 2}
- IBK포인트 (`ibk-103937`) {"issuer": "IBK기업은행", "termBenefits": 5, "minimumSpend": 500000, "rates": 0, "pending": false, "benefits": 1}
- K-패스(신용) (`ibk-103105`) {"issuer": "IBK기업은행", "termBenefits": 8, "minimumSpend": 200000, "rates": 0, "pending": false, "benefits": 2}
- K-패스(체크) (`ibk-103109`) {"issuer": "IBK기업은행", "termBenefits": 5, "minimumSpend": 0, "rates": 0, "pending": true, "benefits": 2}
- K22 Mileage SKYPASS (`ibk-103039`) {"issuer": "IBK기업은행", "termBenefits": 2, "minimumSpend": 500000, "rates": 0, "pending": false, "benefits": 2}
- K22 Point (`ibk-103038`) {"issuer": "IBK기업은행", "termBenefits": 2, "minimumSpend": 500000, "rates": 0, "pending": false, "benefits": 2}
- Olleh Super DC카드 (`ibk-755847`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- Shopping &amp Joy (쇼핑앤조이) (`ibk-756545`) {"issuer": "IBK기업은행", "termBenefits": 6, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- 국민행복카드(신용) (`ibk-755999`) {"issuer": "IBK기업은행", "termBenefits": 5, "minimumSpend": 0, "rates": 0, "pending": true, "benefits": 2}
- 국민행복카드(체크) (`ibk-756008`) {"issuer": "IBK기업은행", "termBenefits": 5, "minimumSpend": 0, "rates": 0, "pending": true, "benefits": 2}
- 그린카드 v2 (`ibk-756273`) {"issuer": "IBK기업은행", "termBenefits": 9, "minimumSpend": 200000, "rates": 0, "pending": true, "benefits": 2}
- 부자되세요 더 마일리지(체크) (`ibk-756228`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- 안녕 체크카드 (`ibk-756202`) {"issuer": "IBK기업은행", "termBenefits": 3, "minimumSpend": 200000, "rates": 0, "pending": true, "benefits": 2}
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
- 카카오페이 체크카드 (`ibk-756066`) {"issuer": "IBK기업은행", "termBenefits": 3, "minimumSpend": 200000, "rates": 0, "pending": true, "benefits": 2}
- 코웨이IBK카드 (`ibk-756532`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 300000, "rates": 0, "pending": false, "benefits": 1}
- … 외 1075건 (--detail 로 전체 표)

## B2 정리본 혜택 표가 카드 DB보다 자세한 카드 — 546건

- BC 바로 On＆Off 카드 (`bc-102040`) {"cardBenefits": 2, "termBenefits": 5}
- BC 바로 ZONE 카드 (`bc-104520`) {"cardBenefits": 2, "termBenefits": 10}
- BC 바로 에어맥스 (`bc-104453`) {"cardBenefits": 2, "termBenefits": 8}
- KaPick (`bc-103862`) {"cardBenefits": 2, "termBenefits": 6}
- 그린카드 (`bc-100980`) {"cardBenefits": 2, "termBenefits": 8}
- 모두의그린카드 (`bc-105424`) {"cardBenefits": 2, "termBenefits": 5}
- 밥바라밥 페이북머니 체크카드 (`bc-102095`) {"cardBenefits": 2, "termBenefits": 4}
- 신세계 SEVEN FLEX (`bc-101883`) {"cardBenefits": 2, "termBenefits": 5}
- 신세계 리워드 플러스 (`bc-101877`) {"cardBenefits": 2, "termBenefits": 6}
- 신세계 콰트로 플러스 (`bc-101874`) {"cardBenefits": 2, "termBenefits": 5}
- 신세계 클리어 플러스 (`bc-101881`) {"cardBenefits": 2, "termBenefits": 8}
- 신세계 푸빌라 (`bc-102603`) {"cardBenefits": 2, "termBenefits": 5}
- 페이북카드 (`bc-105052`) {"cardBenefits": 2, "termBenefits": 5}
- AK IBK 체크카드 (`ibk-756118`) {"cardBenefits": 2, "termBenefits": 7}
- Hola ISIC 국제학생증 체크카드 (`ibk-756151`) {"cardBenefits": 2, "termBenefits": 9}
- I-ALL 체크 (`ibk-103947`) {"cardBenefits": 2, "termBenefits": 4}
- I-Mileage(대한항공마일리지) (`ibk-103401`) {"cardBenefits": 2, "termBenefits": 4}
- I-Pet (`ibk-103118`) {"cardBenefits": 2, "termBenefits": 6}
- IBK 나라사랑카드 (`ibk-756053`) {"cardBenefits": 2, "termBenefits": 8}
- IBK포인트 (`ibk-103937`) {"cardBenefits": 1, "termBenefits": 5}
- IBK포인트3.8 (`ibk-103991`) {"cardBenefits": 1, "termBenefits": 3}
- K-패스(신용) (`ibk-103105`) {"cardBenefits": 2, "termBenefits": 8}
- K-패스(체크) (`ibk-103109`) {"cardBenefits": 2, "termBenefits": 5}
- Shopping &amp Joy (쇼핑앤조이) (`ibk-756545`) {"cardBenefits": 2, "termBenefits": 6}
- 국민행복카드(신용) (`ibk-755999`) {"cardBenefits": 2, "termBenefits": 5}
- 국민행복카드(체크) (`ibk-756008`) {"cardBenefits": 2, "termBenefits": 5}
- 그린카드 v2 (`ibk-756273`) {"cardBenefits": 2, "termBenefits": 9}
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
- … 외 486건 (--detail 로 전체 표)

## C1 혜택 줄이 추상 문구만 있는 카드(대상 업종·가맹점 없음) — 0건

없음.

## C2 혜택은 인정인데 전월실적이 ?로 남은 칸 — 1건

- 신한카드 The CLASSIC+ (`shinhan-201507300001`) {"items": ["관리비", "국세"], "minimumSpend": null, "무실적": true}
