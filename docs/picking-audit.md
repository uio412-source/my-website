# Mr. Cards 피킹률·혜택 전수 검사

> `python3 tools/data/picking_audit.py --md docs/picking-audit.md`가 만든 검사 결과입니다. 손으로 고치지 말고 다시 생성하세요.
> 화면과 같은 순서(`catalog-snapshot.json` → `verified-card-rules.json.gz` → `terms-rules.json.gz` → `picking-review.json`)로 계산하고, `pickingOptions()`(lib/catalog-model.ts)를 그대로 옮겨 쓴 사본입니다.

- 검사일 2026-11-30 08:45 · 카드 1,579장 · 요율 모델 있음 338장 · 피킹률 계산됨 196장 · 상품설명서 정리본 1,338장 · 요율 확인 대기(rewardCoveragePending) 678장

## A1 수수료 면제를 요율에 더한 카드(가정과 원문 확인) — 6건

- 클래시 트래블카드 (`nh-90010544`) {"rate": "해외 기본 적립", "value": 4.25, "waiver": 1.25, "waiverMinimumSpend": 0, "rateMinimumSpend": 0, "note": "면제 %가 같은 적립률에 더해져 표시"}
- 클래시 트래블카드 (`nh-90010544`) {"rate": "해외 우대 적립", "value": 3.23, "waiver": 1.25, "waiverMinimumSpend": 0, "rateMinimumSpend": 1000001, "note": "면제 %가 같은 적립률에 더해져 표시"}
- 신한카드 SOL트래블 (`shinhan-202406130001`) {"rate": "해외 일시불 적립", "value": 1.68, "waiver": 1.18, "waiverMinimumSpend": 0, "rateMinimumSpend": 0, "note": "면제 %가 같은 적립률에 더해져 표시"}
- 카드의정석 EVERY MILE SKYPASS (`woori-102488`) {"rate": "해외 기본+추가 적립 · 월 100만원까지", "value": 5.3, "waiver": 1.3, "waiverMinimumSpend": 0, "rateMinimumSpend": 0, "note": "면제 %가 같은 적립률에 더해져 표시"}
- 트래블월렛 우리카드 (`woori-102722`) {"rate": "해외 수수료 면제 · 무실적", "value": 1.4, "waiver": 1.4, "waiverMinimumSpend": 0, "rateMinimumSpend": 0, "note": "면제 %가 같은 적립률에 더해져 표시"}
- 트래블월렛 우리카드 (`woori-102722`) {"rate": "해외 신용 트래블 포인트 적립", "value": 2.2, "waiver": 1.4, "waiverMinimumSpend": 0, "rateMinimumSpend": 400000, "note": "면제 %가 같은 적립률에 더해져 표시"}

## A2 전월실적 조건 영역과 혜택 영역이 다른 카드 — 0건

없음.

## A3 피킹률 5% 초과(한도·근거 확인) — 10건

- CHALLENGE BAG KB국민카드 (`kb-04409`) {"label": "OK캐쉬백 11%", "value": 11.0, "spend": 400000, "kind": "rate", "cap": 50000}
- 반려愛카드(강아지) (`kb-04260`) {"label": "반려동물", "value": 6.67, "spend": 300000, "kind": "rate", "cap": 20000}
- zgm shopping카드 (`nh-90010505`) {"label": "전월 150만원 최적 배분", "value": 5.33, "spend": 1500000.0, "kind": "plan", "cap": null}
- zgm 할인카드 (`nh-90010515`) {"label": "전월 40만원 최적 배분", "value": 6.17, "spend": 400000.0, "kind": "plan", "cap": null}
- 올바른FLEX카드 (`nh-90010051`) {"label": "전월 30만원 최적 배분", "value": 6.0, "spend": 533095.2380952381, "kind": "plan", "cap": null}
- 아모레퍼시픽 신한카드 (`shinhan-202102250002`) {"label": "아모레퍼시픽 적립", "value": 6.0, "spend": 400000, "kind": "rate", "cap": 24000}
- 카드의정석 EVERY MILE SKYPASS (`woori-102488`) {"label": "해외 기본+추가 적립 · 월 100만원까지", "value": 5.3, "spend": null, "kind": "rate", "cap": null}
- 하나증권 캐시백 투자 카드 (`hana-16937`) {"label": "전월 30만원 · 월 30만원 최대 배분", "value": 6.67, "spend": 300000.0, "kind": "plan", "cap": null}
- 케이뱅크 BUSINESS 현대카드 (`hyundai-smekbnk`) {"label": "전월 50만원 충족 · H-Coin 환산", "value": 5.47, "spend": 500000.0, "kind": "plan", "cap": null}
- MG+ S 하나카드 (`mg-15417`) {"label": "전월 100만원 · 간편결제로 통합 한도 달성", "value": 6.0, "spend": 1000000.0, "kind": "plan", "cap": null}

## A4 요율 일부만 있고 모델 완성 표시가 없는 카드 — 51건

- 스폰지밥 체크카드 (`ibk-103828`) {"rates": 1, "picking": null, "benefits": 2}
- 이지캐시백 카드(체크) (`ibk-756655`) {"rates": 1, "picking": null, "benefits": 2}
- Easy auto 티타늄카드 (`kb-09246`) {"rates": 1, "picking": 0.2, "benefits": 2}
- 노리2 체크카드(Global) (`kb-07972`) {"rates": 6, "picking": null, "benefits": 2}
- 노리2 체크카드(KB Pay) (`kb-07964`) {"rates": 7, "picking": null, "benefits": 2}
- 노리2 체크카드(Play) (`kb-07986`) {"rates": 6, "picking": null, "benefits": 2}
- 노리2 학생증체크카드 (`kb-07998`) {"rates": 7, "picking": null, "benefits": 2}
- NH농협 올바른LIFE카드(적립형) (`nh-90010008`) {"rates": 1, "picking": null, "benefits": 2}
- Trip to 로카 (`lotte-P14430-A14430`) {"rates": 2, "picking": null, "benefits": 2}
- Trip to 로카 (`lotte-P15667-A15667`) {"rates": 2, "picking": null, "benefits": 2}
- Trip to 로카 (`lotte-P15668-A15668`) {"rates": 2, "picking": null, "benefits": 2}
- Trip to 로카 (`lotte-P15669-A15669`) {"rates": 2, "picking": null, "benefits": 2}
- Trip to 로카 (`lotte-P15678-A15678`) {"rates": 2, "picking": null, "benefits": 2}
- KTX 삼성카드 (`samsung-aap1864`) {"rates": 3, "picking": null, "benefits": 2}
- SFC THE iD. 1st (`samsung-aap1887`) {"rates": 1, "picking": null, "benefits": 2}
- T 라이트 삼성카드 (`samsung-aap1613`) {"rates": 2, "picking": null, "benefits": 2}
- THE iD. 1st (`samsung-aap1886`) {"rates": 1, "picking": null, "benefits": 2}
- TRADERS CLUB 삼성카드 (`samsung-aap1781`) {"rates": 2, "picking": null, "benefits": 2}
- taptap SHOPPING (`samsung-aap1668`) {"rates": 3, "picking": null, "benefits": 2}
- 국민행복 삼성체크카드 V2 (`samsung-abp1689`) {"rates": 2, "picking": null, "benefits": 2}
- 국민행복 삼성카드 V2 (`samsung-aap1688`) {"rates": 4, "picking": null, "benefits": 2}
- 다이소 삼성카드 (`samsung-aap1653`) {"rates": 3, "picking": 1.0, "benefits": 2}
- 번개장터 삼성카드 (`samsung-aap1873`) {"rates": 2, "picking": 2.0, "benefits": 2}
- 삼성 BIZ iD BENEFIT 카드 (`samsung-aap1758`) {"rates": 3, "picking": null, "benefits": 2}
- 삼성 SFC iD SELECT UP 카드 (`samsung-aap1914`) {"rates": 3, "picking": 2.0, "benefits": 2}
- 삼성 iD GLOBAL 카드 (`samsung-aap1824`) {"rates": 5, "picking": null, "benefits": 2}
- 삼성 iD SELECT UP 카드 (`samsung-aap1913`) {"rates": 3, "picking": 2.0, "benefits": 2}
- 삼성 iD 해외 3.5 카드 (`samsung-aap1921`) {"rates": 2, "picking": 3.5, "benefits": 2}
- Air Money (`cu-1040`) {"rates": 1, "picking": null, "benefits": 2}
- E1 우리카드 (`woori-103564`) {"rates": 1, "picking": null, "benefits": 1}
- KREAM Platinum 우리카드 (`woori-104156`) {"rates": 2, "picking": null, "benefits": 2}
- KREAM 체크카드 (`woori-103117`) {"rates": 2, "picking": null, "benefits": 2}
- LG전자 우리카드 (`woori-102535`) {"rates": 1, "picking": null, "benefits": 2}
- SK인텔릭스 우리카드 (`woori-102859`) {"rates": 1, "picking": null, "benefits": 1}
- ZEROSE 우리카드 (`woori-500047`) {"rates": 1, "picking": null, "benefits": 2}
- 교원웰스 우리카드Ⅱ (`woori-103737`) {"rates": 1, "picking": null, "benefits": 1}
- 넥센타이어 우리카드 Ⅱ (`woori-102724`) {"rates": 1, "picking": null, "benefits": 1}
- 바디프랜드 우리카드 Ⅱ (`woori-102858`) {"rates": 1, "picking": null, "benefits": 2}
- 우리WON모바일 체크카드 (`woori-103687`) {"rates": 1, "picking": null, "benefits": 2}
- 우리WON모바일 카드 (`woori-103457`) {"rates": 1, "picking": null, "benefits": 1}
- 청호나이스 우리카드Ⅱ (`woori-103725`) {"rates": 1, "picking": null, "benefits": 2}
- 카드의정석 LCK 우리체크 (`woori-103116`) {"rates": 1, "picking": 0.2, "benefits": 2}
- 카드의정석2 ROUTINE (`woori-500045`) {"rates": 2, "picking": null, "benefits": 2}
- 카드의정석2 SOLID (`woori-500107`) {"rates": 1, "picking": 1.2, "benefits": 2}
- 쿠쿠 우리카드 (`woori-102857`) {"rates": 1, "picking": null, "benefits": 2}
- 하이마트 우리카드 (`woori-102734`) {"rates": 1, "picking": null, "benefits": 2}
- 현대렌탈케어 우리카드Ⅱ (`woori-103738`) {"rates": 1, "picking": null, "benefits": 1}
- 트래블GO 체크카드 (`hana-18062`) {"rates": 1, "picking": null, "benefits": 2}
- 트래블로그 체크카드 (`hana-15406`) {"rates": 1, "picking": null, "benefits": 2}
- 국민행복 현대체크카드 (`hyundai-phhcc`) {"rates": 1, "picking": null, "benefits": 2}
- 현대카드X (`hyundai-xpe4`) {"rates": 1, "picking": null, "benefits": 2}

## A5 (참고) 혜택별 실적이 달라 요율 모델이 일부 영역만 덮는 카드 — 6건

- KT 할부 S 삼성카드 (`samsung-aap1839`) {"benefitMinSpend": 400000, "rateMinSpend": 800000, "rates": 2}
- T 라이트 삼성카드 (`samsung-aap1613`) {"benefitMinSpend": 400000, "rateMinSpend": 800000, "rates": 2}
- U+ 라이트 삼성카드 (`samsung-aap1893`) {"benefitMinSpend": 400000, "rateMinSpend": 800000, "rates": 2}
- 현대카드MY BUSINESS X E-seller (`hyundai-xmbes`) {"benefitMinSpend": 500000, "rateMinSpend": 1000000, "rates": 1}
- 현대카드MY BUSINESS X F&B (`hyundai-xmbfb`) {"benefitMinSpend": 500000, "rateMinSpend": 1000000, "rates": 1}
- 현대카드MY BUSINESS X Retail (`hyundai-xmbrt`) {"benefitMinSpend": 500000, "rateMinSpend": 1000000, "rates": 1}

## A6 (검토 후보) 적립 한도 누락·M포인트 환산·포인트 사용 오인 — 13건

- IBK포인트3.8 (`ibk-103991`) {"label": "해외 기본+특별Ⅰ 합계 6.5%", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- IBK포인트체크 (`ibk-103944`) {"label": "국내외 기본 IBK포인트", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- IBK포인트체크 (`ibk-103944`) {"label": "커피 기본+추가 · 20만원 구간", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- IBK포인트체크 (`ibk-103944`) {"label": "커피 기본+추가 · 50만원 구간", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 데일리위드 (`ibk-757777`) {"label": "기본캐시백", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- zgm.고향으로카드 (`nh-90010216`) {"label": "주말 국내 총1%", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 올바른이음체크카드 (`nh-90010610`) {"label": "조합원 기본+우대 0.4%", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 올바른이음체크카드 (`nh-90010610`) {"label": "하나로가족 기본+우대 0.3%", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- ALL 우리카드 Infinite (`woori-103187`) {"label": "아코르 호텔 숙박·식음 특별 적립", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- ALL 우리카드 Premium (`woori-103188`) {"label": "아코르 호텔 숙박·식음 특별 적립", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 카드의정석 EVERY MILE SKYPASS (`woori-102488`) {"label": "해외 기본+추가 적립 · 월 100만원까지", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 현대카드 X Cut (`hyundai-xcut`) {"label": "국내외 가맹점 1%", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}
- 현대카드 X Save (`hyundai-xsav`) {"label": "국내외 가맹점 1%", "note": "공식 혜택 쪽 한도와 요율 월 한도 대조"}

## B1 상품설명서 정리본은 있는데 피킹률이 비는 카드 — 1155건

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
- 스폰지밥 체크카드 (`ibk-103828`) {"issuer": "IBK기업은행", "termBenefits": 3, "minimumSpend": 300000, "rates": 1, "pending": false, "benefits": 2}
- 안녕 체크카드 (`ibk-756202`) {"issuer": "IBK기업은행", "termBenefits": 3, "minimumSpend": 200000, "rates": 0, "pending": true, "benefits": 2}
- 알토스카드 (`ibk-101642`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 0, "rates": 0, "pending": true, "benefits": 2}
- 용인시민카드(신용) (`ibk-756176`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- 용인시민카드(체크) (`ibk-756189`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 200000, "rates": 0, "pending": true, "benefits": 2}
- 이지캐시백 카드(체크) (`ibk-756655`) {"issuer": "IBK기업은행", "termBenefits": 2, "minimumSpend": 300000, "rates": 1, "pending": false, "benefits": 2}
- 인피니트 스카이패스 카드 (`ibk-225018`) {"issuer": "IBK기업은행", "termBenefits": 2, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- 인피니트 아시아나클럽 카드 (`ibk-225021`) {"issuer": "IBK기업은행", "termBenefits": 10, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- 일년의 설렘 (`ibk-927248`) {"issuer": "IBK기업은행", "termBenefits": 3, "minimumSpend": 500000, "rates": 0, "pending": true, "benefits": 2}
- 일상의 기쁨(신용) (`ibk-927222`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 500000, "rates": 0, "pending": true, "benefits": 2}
- 일상의 기쁨(체크) (`ibk-927235`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- 참! 좋은 kt wiz카드(신용) (`ibk-755889`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- 참! 좋은 kt wiz카드(체크) (`ibk-755892`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- 참! 좋은 다이소카드(체크) (`ibk-756309`) {"issuer": "IBK기업은행", "termBenefits": 1, "minimumSpend": 200000, "rates": 0, "pending": true, "benefits": 2}
- … 외 1095건 (--detail 로 전체 표)

## B2 정리본 혜택 표가 카드 DB보다 자세한 카드 — 661건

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
- 인피니트 아시아나클럽 카드 (`ibk-225021`) {"cardBenefits": 2, "termBenefits": 10}
- ALL point 카드 (`kb-09162`) {"cardBenefits": 2, "termBenefits": 10}
- ALL 카드 (`kb-09922`) {"cardBenefits": 2, "termBenefits": 5}
- American Express Blue Card (`kb-09115`) {"cardBenefits": 2, "termBenefits": 7}
- American Express Rose Gold Card (`kb-09116`) {"cardBenefits": 2, "termBenefits": 6}
- BeV Ⅲ 카드 (`kb-09310`) {"cardBenefits": 2, "termBenefits": 18}
- BeV Ⅴ카드 (스카이패스형) (`kb-09306`) {"cardBenefits": 2, "termBenefits": 26}
- BeV Ⅴ카드 (포인트형) (`kb-09305`) {"cardBenefits": 2, "termBenefits": 26}
- Biz Prime 카드 (`kb-09106`) {"cardBenefits": 2, "termBenefits": 5}
- CU KB국민카드 (`kb-09060`) {"cardBenefits": 2, "termBenefits": 4}
- E1 LPG KB국민카드 (`kb-04459`) {"cardBenefits": 2, "termBenefits": 7}
- EV 카드 (`kb-00230`) {"cardBenefits": 2, "termBenefits": 5}
- Easy auto 티타늄카드 (`kb-09246`) {"cardBenefits": 2, "termBenefits": 7}
- Easy on카드 (`kb-09244`) {"cardBenefits": 2, "termBenefits": 6}
- Easy ring 티타늄카드 (`kb-09253`) {"cardBenefits": 2, "termBenefits": 9}
- Easy shopping카드 (`kb-09064`) {"cardBenefits": 2, "termBenefits": 8}
- GS SHOP KB국민카드 (`kb-04431`) {"cardBenefits": 2, "termBenefits": 4}
- HERITAGE Classic[스카이패스형] (`kb-09139`) {"cardBenefits": 1, "termBenefits": 7}
- HERITAGE Classic[할인형] (`kb-09138`) {"cardBenefits": 1, "termBenefits": 6}
- HERITAGE Exclusive (`kb-09129`) {"cardBenefits": 2, "termBenefits": 15}
- HERITAGE Reserve [포인트형] (`kb-09127`) {"cardBenefits": 1, "termBenefits": 13}
- HERITAGE Reserve[스카이패스형] (`kb-09128`) {"cardBenefits": 1, "termBenefits": 12}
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
- … 외 601건 (--detail 로 전체 표)

## C1 혜택 줄이 추상 문구만 있는 카드(대상 업종·가맹점 없음) — 1건

- 삼성카드 taptap O (`samsung-aap1483`) {"title": "옵션패키지 상세보기", "detail": "옵션패키지 상세보기"}

## C2 혜택은 인정인데 전월실적이 ?로 남은 칸 — 12건

- BC 바로 에어맥스 (`bc-104453`) {"items": ["관리비"], "minimumSpend": null, "무실적": false}
- 부자되세요 아파트카드(비씨) (`nh-90000371`) {"items": ["관리비"], "minimumSpend": null, "무실적": false}
- 그린카드(전국) (`im-310253`) {"items": ["상품권 가능", "관리비"], "minimumSpend": null, "무실적": true}
- 삼성 BIZ iD BENEFIT 카드 (`samsung-aap1758`) {"items": ["관리비"], "minimumSpend": 0, "무실적": false}
- 삼성 SFC iD ALL 카드 (`samsung-aap1728`) {"items": ["관리비"], "minimumSpend": 0, "무실적": false}
- 삼성 SFC iD ALL 카드 (포인트) (`samsung-aap1730`) {"items": ["관리비"], "minimumSpend": 0, "무실적": false}
- 삼성 iD ALL 카드 (`samsung-aap1727`) {"items": ["관리비"], "minimumSpend": 0, "무실적": false}
- 삼성 iD ALL 카드 (포인트) (`samsung-aap1729`) {"items": ["관리비"], "minimumSpend": 0, "무실적": false}
- 신한카드 The CLASSIC+ (`shinhan-201507300001`) {"items": ["관리비", "국세"], "minimumSpend": null, "무실적": true}
- the OPUS blue (`woori-500049`) {"items": ["상품권 가능", "국세", "지방세"], "minimumSpend": 0, "무실적": false}
- 하나 더 넥스트 멤버스 (`hana-18370`) {"items": ["관리비"], "minimumSpend": 500000, "무실적": false}
- 하나멤버스 1Q(원큐) 카드 Business (`hana-5230`) {"items": ["관리비"], "minimumSpend": 300000, "무실적": false}
