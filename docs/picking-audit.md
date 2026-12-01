# Mr. Cards 피킹률·혜택 전수 검사

> `python3 tools/data/picking_audit.py --md docs/picking-audit.md`가 만든 검사 결과입니다. 손으로 고치지 말고 다시 생성하세요.
> 화면과 같은 순서(`catalog-snapshot.json` → `verified-card-rules.json.gz` → `terms-rules.json.gz` → `picking-review.json`)로 계산하고, `pickingOptions()`(lib/catalog-model.ts)를 그대로 옮겨 쓴 사본입니다.

- 검사일 2026-12-01 15:58 · 카드 1,579장 · 요율 모델 있음 486장 · 피킹률 계산됨 1,151장 · 상품설명서 정리본 1,439장 · 요율 확인 대기(rewardCoveragePending) 186장

## A1 수수료 면제를 요율에 더한 카드(가정과 원문 확인) — 6건

- 클래시 트래블카드 (`nh-90010544`) {"rate": "해외 기본 적립", "value": 4.25, "waiver": 1.25, "waiverMinimumSpend": 0, "rateMinimumSpend": 0, "note": "면제 %가 같은 적립률에 더해져 표시"}
- 클래시 트래블카드 (`nh-90010544`) {"rate": "해외 우대 적립", "value": 3.23, "waiver": 1.25, "waiverMinimumSpend": 0, "rateMinimumSpend": 1000001, "note": "면제 %가 같은 적립률에 더해져 표시"}
- 신한카드 SOL트래블 (`shinhan-202406130001`) {"rate": "해외 일시불 적립", "value": 1.68, "waiver": 1.18, "waiverMinimumSpend": 0, "rateMinimumSpend": 0, "note": "면제 %가 같은 적립률에 더해져 표시"}
- 카드의정석 EVERY MILE SKYPASS (`woori-102488`) {"rate": "해외 기본+추가 적립 · 월 100만원까지", "value": 5.3, "waiver": 1.3, "waiverMinimumSpend": 0, "rateMinimumSpend": 0, "note": "면제 %가 같은 적립률에 더해져 표시"}
- 트래블월렛 우리카드 (`woori-102722`) {"rate": "해외 수수료 면제 · 무실적", "value": 1.4, "waiver": 1.4, "waiverMinimumSpend": 0, "rateMinimumSpend": 0, "note": "면제 %가 같은 적립률에 더해져 표시"}
- 트래블월렛 우리카드 (`woori-102722`) {"rate": "해외 신용 트래블 포인트 적립", "value": 2.2, "waiver": 1.4, "waiverMinimumSpend": 0, "rateMinimumSpend": 400000, "note": "면제 %가 같은 적립률에 더해져 표시"}

## A2 전월실적 조건 영역과 혜택 영역이 다른 카드 — 0건

없음.

## A3 피킹률 5% 초과(한도·근거 확인) — 28건

- CHALLENGE BAG KB국민카드 (`kb-04409`) {"label": "11번가 SK Pay 11% OK캐쉬백 적립", "value": 5.85, "spend": 854545.4545454546, "kind": "rate", "cap": 50000}
- Youth Club 체크카드 (`kb-04124`) {"label": "전월 20만원 · 혜택 영역 한도 배분", "value": 6.67, "spend": 240000.0, "kind": "plan", "cap": null}
- 국방멤버쉽카드 (`kb-00996`) {"label": "국군복지단", "value": 6.67, "spend": 300000, "kind": "rate", "cap": 20000}
- 어디로든 그린카드 (`nh-90010490`) {"label": "전월 30만원 · 혜택 영역 한도 배분", "value": 5.56, "spend": 450000.0, "kind": "plan", "cap": null}
- 올바른FLEX카드 (`nh-90010051`) {"label": "전월 30만원 최적 배분", "value": 5.28, "spend": 416428.5714285714, "kind": "plan", "cap": null}
- 히어로즈 체크카드 (`nh-90010518`) {"label": "전월 20만원 · 혜택 영역 한도 배분", "value": 5.33, "spend": 375000.0, "kind": "plan", "cap": null}
- 부자되세요 홈쇼핑카드(신용) (`im-311621`) {"label": "전월 국내 실적 20만원 · 홈쇼핑과 생활 한도 분리", "value": 5.77, "spend": 5200000.0, "kind": "plan", "cap": null}
- 부자되세요 홈쇼핑카드(신용) (`im-311621`) {"label": "전월 국내 실적 30만원 · 홈쇼핑과 생활 한도 분리", "value": 5.85, "spend": 5300000.0, "kind": "plan", "cap": null}
- 부자되세요 홈쇼핑카드(신용) (`im-311621`) {"label": "전월 국내 실적 70만원 · 홈쇼핑과 생활 한도 분리", "value": 5.61, "spend": 5700000.0, "kind": "plan", "cap": null}
- 부자되세요 홈쇼핑카드(신용) (`im-311621`) {"label": "전월 국내 실적 150만원 · 홈쇼핑과 생활 한도 분리", "value": 5.08, "spend": 6500000.0, "kind": "plan", "cap": null}
- 부자되세요 홈쇼핑카드(체크) (`im-311651`) {"label": "전월 국내 실적 10만원 · 체크 홈쇼핑과 생활 한도 분리", "value": 5.81, "spend": 3100000.0, "kind": "plan", "cap": null}
- 부자되세요 홈쇼핑카드(체크) (`im-311651`) {"label": "전월 국내 실적 30만원 · 체크 홈쇼핑과 생활 한도 분리", "value": 5.61, "spend": 3300000.0, "kind": "plan", "cap": null}
- 부자되세요 홈쇼핑카드(체크) (`im-311651`) {"label": "전월 국내 실적 70만원 · 체크 홈쇼핑과 생활 한도 분리", "value": 5.14, "spend": 3700000.0, "kind": "plan", "cap": null}
- 카카오페이 체크카드 (`kj-CDR20171202013`) {"label": "전월 20만원 · 혜택 영역 한도 배분", "value": 6.0, "spend": 333333.3333333334, "kind": "plan", "cap": null}
- BNK 부자되세요 홈쇼핑카드 (`busan-0600000031`) {"label": "전월 국내실적 20만원 · 홈쇼핑·쇼핑 한도 분리", "value": 5.77, "spend": 5200000.0, "kind": "plan", "cap": null}
- BNK 부자되세요 홈쇼핑카드 (`busan-0600000031`) {"label": "전월 국내실적 30만원 · 홈쇼핑·쇼핑 한도 분리", "value": 5.85, "spend": 5300000.0, "kind": "plan", "cap": null}
- BNK 부자되세요 홈쇼핑카드 (`busan-0600000031`) {"label": "전월 국내실적 70만원 · 홈쇼핑·쇼핑 한도 분리", "value": 5.58, "spend": 5700000.0, "kind": "plan", "cap": null}
- 모니모카드 (`samsung-aap1742`) {"label": "전월 30만원 · 혜택 영역 한도 배분", "value": 5.85, "spend": 684285.7142857143, "kind": "plan", "cap": null}
- 삼성 모바일플러스카드 (`samsung-aap1724`) {"label": "전월 30만원 · 혜택 영역 한도 배분", "value": 5.36, "spend": 560000.0, "kind": "plan", "cap": null}
- 다이소 신한카드 (`shinhan-201711100001`) {"label": "전월 30만원 · 혜택 영역 한도 배분", "value": 6.0, "spend": 500000.0, "kind": "plan", "cap": null}
- 카드의정석 EVERY MILE SKYPASS (`woori-102488`) {"label": "해외 기본+추가 적립 · 월 100만원까지", "value": 5.3, "spend": null, "kind": "rate", "cap": null}
- MOVING카드 PLAY모드 (`hana-19161`) {"label": "전월 50만원 · 혜택 영역 한도 배분", "value": 5.11, "spend": 763333.3333333334, "kind": "plan", "cap": null}
- 원더 2.0 HEALTH (`hana-17130`) {"label": "전월 40만원 · 혜택 영역 한도 배분", "value": 5.09, "spend": 706666.6666666667, "kind": "plan", "cap": null}
- 하나증권 캐시백 투자 카드 (`hana-16937`) {"label": "전월 30만원 · 월 30만원 최대 배분", "value": 6.67, "spend": 300000.0, "kind": "plan", "cap": null}
- 케이뱅크 BUSINESS 현대카드 (`hyundai-smekbnk`) {"label": "전월 50만원 충족 · H-Coin 환산", "value": 5.47, "spend": 500000.0, "kind": "plan", "cap": null}
- MG+ BLACK 하나카드 (`mg-15273`) {"label": "전월 50만원 · 혜택 영역 한도 배분", "value": 6.25, "spend": 1120000.0, "kind": "plan", "cap": null}
- MG+ BLACK 하나카드 (`mg-15273`) {"label": "전월 100만원 · 혜택 영역 한도 배분", "value": 6.25, "spend": 2240000.0, "kind": "plan", "cap": null}
- MG+ S 하나카드 (`mg-15417`) {"label": "전월 100만원 · 간편결제로 통합 한도 달성", "value": 6.0, "spend": 1000000.0, "kind": "plan", "cap": null}

## A4 요율 일부만 있고 모델 완성 표시가 없는 카드 — 0건

없음.

## A5 (참고) 혜택별 실적이 달라 요율 모델이 일부 영역만 덮는 카드 — 18건

- 인피니트 아시아나클럽 카드 (`ibk-225021`) {"benefitMinSpend": 0, "rateMinSpend": 0, "rates": 1, "benefitLines": 5}
- Easy ring 티타늄카드 (`kb-09253`) {"benefitMinSpend": 500000, "rateMinSpend": 1500000, "rates": 1}
- 노리2 체크카드(Global) (`kb-07972`) {"benefitMinSpend": 200000, "rateMinSpend": 300000, "rates": 3}
- 직장인보너스체크카드 (`kb-01690`) {"benefitMinSpend": 200000, "rateMinSpend": 0, "rates": 1, "benefitLines": 10}
- 트래블러스 체크카드 (`kb-09563`) {"benefitMinSpend": 200000, "rateMinSpend": 200000, "rates": 1, "benefitLines": 8}
- REXⅡ(TOP포인트형) (`kn-0000211223`) {"benefitMinSpend": 400000, "rateMinSpend": 0, "rates": 1, "benefitLines": 9}
- 요즘쇼핑카드 (`kn-0000203120`) {"benefitMinSpend": 400000, "rateMinSpend": 400000, "rates": 1, "benefitLines": 9}
- 키스해링 체크카드 (`kn-0000209893`) {"benefitMinSpend": 200000, "rateMinSpend": 0, "rates": 1, "benefitLines": 8}
- 쌍용자동차 AUTO 롯데카드 (`lotte-P02387-A02387`) {"benefitMinSpend": 200000, "rateMinSpend": 200000, "rates": 1, "benefitLines": 6}
- 신한카드 The CLASSIC Air (`shinhan-202603060001`) {"benefitMinSpend": 500000, "rateMinSpend": 0, "rates": 1, "benefitLines": 6}
- #tag1카드 Navy (`hana-8554`) {"benefitMinSpend": 400000, "rateMinSpend": 400000, "rates": 1, "benefitLines": 11}
- #tag1카드 Orange (`hana-8552`) {"benefitMinSpend": 300000, "rateMinSpend": 300000, "rates": 1, "benefitLines": 11}
- 1Q Special+ (`hana-7969`) {"benefitMinSpend": 300000, "rateMinSpend": 300000, "rates": 1, "benefitLines": 5}
- CLUB Primus Skypass 카드 (`hana-10120`) {"benefitMinSpend": 200000, "rateMinSpend": 0, "rates": 1, "benefitLines": 11}
- the Black (`hyundai-tbe4`) {"benefitMinSpend": 500000, "rateMinSpend": 500000, "rates": 1, "benefitLines": 4}
- 카카오뱅크 BUSINESS 현대카드 PRIME (`hyundai-smekkobp`) {"benefitMinSpend": 500000, "rateMinSpend": 500000, "rates": 1, "benefitLines": 10}
- 현대카드MY BUSINESS Summit (`hyundai-spmmb`) {"benefitMinSpend": 500000, "rateMinSpend": 500000, "rates": 1, "benefitLines": 9}
- 현대카드MY BUSINESS ZERO Up(포인트형) (`hyundai-mbmzrup`) {"benefitMinSpend": 0, "rateMinSpend": 0, "rates": 1, "benefitLines": 7}

## A6 (검토 후보) 적립 한도 누락·M포인트 환산·포인트 사용 오인 — 46건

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

## A7 (자동 제외) 정액·입장형 혜택을 피킹률에서 뺀 카드 — 외식 지정 브랜드·영화관·입장형·쿠폰형 정액·연 n회 — 158건

- 신세계 푸빌라 (`bc-102603`) {"excluded": ["특별 할인 (실적, 한도 제한 없음) 신세계백화점 아카데미 2.7% 할인(이용률 낮은 업종)"], "picking": 1.7}
- 국민행복카드(체크) (`ibk-756008`) {"excluded": ["패밀리레스토랑(정액·입장형 업종)"], "picking": 3.0}
- 그린카드 v2 (`ibk-756273`) {"excluded": ["영화 20%(정액·입장형 업종)"], "picking": 2.82}
- ALL point 카드 (`kb-09162`) {"excluded": ["롯데월드 50%(이용률 낮은 업종)", "에버랜드 50%(이용률 낮은 업종)", "캐리비안베이 30%(이용률 낮은 업종)"], "picking": 1.7}
- American Express Blue Card (`kb-09115`) {"excluded": ["패밀리레스토랑 30%(정액·입장형 업종)"], "picking": 3.65}
- BeV Ⅴ카드 (스카이패스형) (`kb-09306`) {"excluded": ["문화센터 30%(이용률 낮은 업종)"], "picking": null}
- BeV Ⅴ카드 (포인트형) (`kb-09305`) {"excluded": ["문화센터 30%(이용률 낮은 업종)"], "picking": null}
- E1 LPG KB국민카드 (`kb-04459`) {"excluded": ["골프(이용률 낮은 업종)", "영화(정액·입장형 업종)", "골프 10%(이용률 낮은 업종)", "영화 10%(정액·입장형 업종)"], "picking": 2.0}
- HERITAGE Reserve[스카이패스형] (`kb-09128`) {"excluded": ["골프백 100% 청구할인(이용률 낮은 업종)", "의료동행 100% 청구할인(연 1~2회 부가 혜택)", "전자책 100% 청구할인(연 1~2회 부가 혜택)"], "picking": null}
- KB국민 군인연금증 신용카드(비사진) (`kb-04131`) {"excluded": ["군 복지시설 할인 0.4%(건당 정액(쿠폰형))"], "picking": 2.0}
- YOU Wish 카드 (`kb-09780`) {"excluded": ["영화관 30%(정액·입장형 업종)"], "picking": 1.67}
- 교원 웰스 KB국민카드 (`kb-04417`) {"excluded": ["패밀리레스토랑 20%(정액·입장형 업종)"], "picking": 1.83}
- 국민행복카드 (`kb-02065`) {"excluded": ["키즈카페 5%(정액·입장형 업종)", "문화센터 5%(이용률 낮은 업종)"], "picking": null}
- 노리 체크카드 (`kb-01664`) {"excluded": ["CGV 35%(정액·입장형 업종)", "놀이공원 50%(이용률 낮은 업종)", "패밀리레스토랑 20%(정액·입장형 업종)"], "picking": 5.0}
- 노리2 체크카드(Global) (`kb-07972`) {"excluded": ["배달 1,000원(건당 정액(쿠폰형))", "영화 4,000원(정액·입장형 업종)", "놀이공원 15,000원(이용률 낮은 업종)"], "picking": 4.65}
- 랭킹닭컴 신용카드 (`kb-04289`) {"excluded": ["골프(이용률 낮은 업종)", "골프 5%(이용률 낮은 업종)"], "picking": 4.0}
- 스마트 지킴이카드 (`kb-09283`) {"excluded": ["SKT 지킴이2 단말기 1%(건당 정액(쿠폰형))"], "picking": 1.59}
- 첵첵 체크카드 (`kb-01914`) {"excluded": ["영화(정액·입장형 업종)"], "picking": 0.33}
- 트래블러스 체크카드 (`kb-09563`) {"excluded": ["KB Pay 2%(건당 정액(쿠폰형))", "빵집 20%(건당 정액(쿠폰형))", "철도 25%(건당 정액(쿠폰형))", "고속버스 20%(건당 정액(쿠폰형))", "전국맛집 25%(건당 정액(쿠폰형))"], "picking": 3.33}
- 틴업 체크카드 (`kb-09659`) {"excluded": ["[외식] 외식 할인(정액·입장형 업종)"], "picking": 1.67}
- 틴업 체크카드(빛나핑) (`kb-09677`) {"excluded": ["[외식] 외식 할인(정액·입장형 업종)"], "picking": 1.67}
- 틴업 체크카드(빤짝핑) (`kb-09678`) {"excluded": ["[외식] 외식 할인(정액·입장형 업종)"], "picking": 1.67}
- 틴업 체크카드(오로라핑) (`kb-09676`) {"excluded": ["[외식] 외식 할인(정액·입장형 업종)"], "picking": 1.67}
- 틴업 체크카드(왕자핑) (`kb-09679`) {"excluded": ["[외식] 외식 할인(정액·입장형 업종)"], "picking": 1.67}
- 틴업 체크카드(초롱핑) (`kb-09675`) {"excluded": ["[외식] 외식 할인(정액·입장형 업종)"], "picking": 1.67}
- 틴업 체크카드(하츄핑) (`kb-09674`) {"excluded": ["[외식] 외식 할인(정액·입장형 업종)"], "picking": 1.67}
- NH FIT 신용할인형 (대한궁도협회) (`nh-90010172`) {"excluded": ["영화 건당2천원(정액·입장형 업종)"], "picking": 2.0}
- NH FIT 신용할인형(경남FC) (`nh-90010152`) {"excluded": ["영화 건당2천원(정액·입장형 업종)", "경남FC 입장권 정액할인 30%(이용률 낮은 업종)", "경남FC 메가스토어 최고 10%(이용률 낮은 업종)"], "picking": 2.0}
- NH FIT 체크할인형(경남FC) (`nh-90010153`) {"excluded": ["경남FC 입장권 정액할인 10%(이용률 낮은 업종)", "경남FC 메가스토어 최고 10%(이용률 낮은 업종)"], "picking": 1.92}
- NH대한민국히어로카드(신용) (`nh-90010600`) {"excluded": ["골프연습장 5%(이용률 낮은 업종)", "놀이공원 자유이용권 50%(이용률 낮은 업종)"], "picking": 2.0}
- NH대한민국히어로카드(체크) (`nh-90010599`) {"excluded": ["CU 특정 카테고리 심야 합산 최고 16%(이용률 낮은 업종)"], "picking": 1.92}
- NH올원 LGU+카드 (`nh-90000379`) {"excluded": ["영화 10%(정액·입장형 업종)"], "picking": 3.33}
- NH올원 LG전자BEST카드 (`nh-90000385`) {"excluded": ["영화 10%(정액·입장형 업종)"], "picking": 5.0}
- NH올원 Shopping&AMOREPACIFIC카드 (`nh-90000367`) {"excluded": ["영화 10%(정액·입장형 업종)"], "picking": 3.33}
- NH올원 Shopping&TLC카드 (`nh-90000380`) {"excluded": ["영화 10%(정액·입장형 업종)"], "picking": 5.0}
- New 경기 i-PLUS카드(신용) (`nh-90010020`) {"excluded": ["외식 5%(적용처 아웃백·온더보더·VIPS — 정액·입장형 업종)", "놀이공원 자유이용권 50%(이용률 낮은 업종)"], "picking": 1.31}
- T라이트카드 (`nh-90000399`) {"excluded": ["생활 할인 10%(건당 정액(쿠폰형))"], "picking": 1.38}
- zgm.play++카드 (`nh-90010468`) {"excluded": ["놀이공원 자유이용권 50%(이용률 낮은 업종)"], "picking": 2.5}
- zgm.rounding카드 (`nh-90010213`) {"excluded": ["쇼골프50%(이용률 낮은 업종)", "일반 골프5%(이용률 낮은 업종)", "골프5%(이용률 낮은 업종)"], "picking": 1.43}
- zgm.휴가중카드 (`nh-90010184`) {"excluded": ["호텔스닷컴20%(이용률 낮은 업종)"], "picking": 2.25}
- 경남 아이다누리카드(신용) (`nh-90010001`) {"excluded": ["패밀리 레스토랑 할인 5%(정액·입장형 업종)"], "picking": 2.0}
- 기후동행카드(신용) (`nh-90010526`) {"excluded": ["놀이공원 자유이용권 50%(이용률 낮은 업종)"], "picking": null}
- 기후동행카드(체크) (`nh-90010527`) {"excluded": ["어학시험 5%(무료·동반·연 n회)", "CGV 2,000원(정액·입장형 업종)"], "picking": 1.5}
- 내일배움카드(신용) (`nh-90000207`) {"excluded": ["외식 10%(적용처 아웃백·빕스·온더보더 — 정액·입장형 업종)"], "picking": 4.52}
- 올바른FLEX카드 (`nh-90010051`) {"excluded": ["영화30%(정액·입장형 업종)", "영화 30%(정액·입장형 업종)"], "picking": 5.28}
- 올바른OIL&PASS카드 (`nh-90010031`) {"excluded": ["차량 구매 1%(연 1~2회 부가 혜택)"], "picking": null}
- 인천 New아이모아카드(신용) (`nh-90010043`) {"excluded": ["놀이공원 자유이용권 50%(이용률 낮은 업종)"], "picking": null}
- 전북 New 아이조아카드(신용) (`nh-90010210`) {"excluded": ["패밀리 레스토랑 할인 5%(정액·입장형 업종)"], "picking": 2.0}
- 충남 다자녀행복키움카드(신용) (`nh-90010045`) {"excluded": ["패밀리 레스토랑 할인 5%(정액·입장형 업종)", "놀이공원·문화시설 50%/30%(이용률 낮은 업종)"], "picking": 3.41}
- SC제일은행 삼성체크카드 YOUNG (`sc-4240`) {"excluded": ["편의점·커피·제과 16.67%(건당 정액(쿠폰형))"], "picking": 1.43}
- THE 1(SC제일은행) (`sc-4231`) {"excluded": ["골프(이용률 낮은 업종)"], "picking": 1.5}
- 신세계이마트 SC제일은행 삼성카드 2 (`sc-4420`) {"excluded": ["롯데시네마 동반 1인 50%(정액·입장형 업종)", "놀이공원·워터파크 30~50%(이용률 낮은 업종)"], "picking": null}
- GREIT카드 (`im-311689`) {"excluded": ["대형마트 5%(건당 정액(쿠폰형))", "스타벅스 20%(건당 정액(쿠폰형))"], "picking": 0.3}
- Y+체크카드 (`im-310839`) {"excluded": ["패밀리레스토랑(정액·입장형 업종)"], "picking": 0.33}
- iM ONE 카드 (`im-310868`) {"excluded": ["외식 20%(적용처 아웃백·TGIF·VIPS — 정액·입장형 업종)"], "picking": 2.0}
- iM Pet Love 카드 (`im-311511`) {"excluded": ["패밀리레스토랑 20%(정액·입장형 업종)"], "picking": 3.04}
- 국민행복카드(체크) (`im-311786`) {"excluded": ["패밀리레스토랑 5%(정액·입장형 업종)", "키즈파크 3%(정액·입장형 업종)"], "picking": 1.64}
- 대구단디 신용카드 (`im-554077`) {"excluded": ["패밀리레스토랑 10%(정액·입장형 업종)"], "picking": 0.6}
- 대백-iM 뱅크카드(공통) (`im-554132`) {"excluded": ["패밀리레스토랑 10%(정액·입장형 업종)", "대구백화점 쿠폰 5%(대구백화점 5% 전자쿠폰 월 3장 — 쿠폰형)", "놀이공원 최대 50%(이용률 낮은 업종)", "테마파크 최대 40%(이용률 낮은 업종)"], "picking": 5.0}
- BNK 2030 플래티늄 카드 골드 (`kn-0000200586`) {"excluded": ["호텔 예약 7%(적용처 호텔스닷컴·아고다·익스피디아 — 정액·입장형 업종)", "영화 30%(정액·입장형 업종)"], "picking": 0.68}
- … 외 98건 (--detail 로 전체 표)

## A8 정리본 적용처가 정액·입장형인데 계산에 남은 혜택(pickingExclude 누락) — 0건

없음.

## A9 '최대 N원' 시나리오가 실적 구간 한도와 어긋남(최고 한도를 최저 구간에 붙임) — 0건

없음.

## A10 가맹점·브랜드 공통 제휴 적립(BC TOP가맹점 등)이 혜택·피킹률에 남음 — 0건

없음.

## A11 연 1~2회만 제공하는 부가 혜택이 월간 피킹률 계산에 남음(0건 유지) — 0건

없음.

## A12 실적기간·조건부 연동·독립 한도 원문 재검수 후보 — 52건

- STARTLUCK 카드 (`kb-02076`) {"picking": false, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 직장인보너스체크카드 (`kb-01690`) {"picking": true, "reason": "이름이 같은 서로 다른 혜택표의 통합한도: 별도 검수"}
- 롯데 체크플러스 카드 (`lotte-C02860-A02860`) {"picking": false, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 롯데 포인트플러스 체크카드 (`lotte-C00284-A00284`) {"picking": true, "reason": "제휴 할인액·포인트 연동: 검증된 지출 모델 필요"}
- 롯데 포인트플러스 체크카드 은련 (UPI) (`lotte-C00284-B10455`) {"picking": true, "reason": "제휴 할인액·포인트 연동: 검증된 지출 모델 필요"}
- 롯데교통카드 (`lotte-P00646-B00294`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 롯데카드 (`lotte-P00646-A00646`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 롯데포인트 플러스 카드 (`lotte-P00276-A00276`) {"picking": true, "reason": "제휴 할인액·포인트 연동: 검증된 지출 모델 필요"}
- 롯데포인트플러스 하이브리드카드 (`lotte-P00276-B02573`) {"picking": false, "reason": "제휴 할인액·포인트 연동: 검증된 지출 모델 필요"}
- 쌍용자동차 AUTO 롯데카드 (`lotte-P02387-A02387`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 스타벅스 삼성카드 (`samsung-aap1870`) {"picking": false, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- GS ALL 신한카드 (`shinhan-202505230001`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- KT 으랏차차 신한카드 (`shinhan-202508080001`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- LG전자 The 구독케어 신한카드 (`shinhan-202506090001`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- Mercedes-Benz Avantgarde 신한카드 (`shinhan-202603110003`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- New T 우주 신한카드 (`shinhan-202506240002`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- SKT T&Life 신한카드 (`shinhan-202606100001`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- SK브로드밴드 신한카드 (`shinhan-202607020001`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- SOL LINK 신한카드 Point Plan 체크 (`shinhan-202608270001`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- SOL 메이트 신한카드 SOL Plan 체크 (`shinhan-202605190001`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- SOL메이트 신한카드 SOL Plan (`shinhan-202508180004`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- The CLASSIC NEO (`shinhan-202510270001`) {"picking": false, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- Toss One 신한카드 (`shinhan-202606100002`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 교원 교육 신한카드 (`shinhan-202509150002`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 넥센타이어 신한카드 (`shinhan-202506190002`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 배민 신한카드 밥친구 (`shinhan-202506240001`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 세라젬 신한카드 (`shinhan-202509150001`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 스카이라이프 신한카드 (`shinhan-202511240001`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 스타벅스 신한카드 (`shinhan-202604300002`) {"picking": false, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 스타벅스 신한카드 체크 (`shinhan-202604300001`) {"picking": false, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 신한라이프 THE PRIDE PLUS 신한카드 (`shinhan-202507310001`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 신한카드 Discount Plan (`shinhan-202503280001`) {"picking": false, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 신한카드 ECO Plan (`shinhan-202604090001`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 신한카드 Hi-Point Plan (`shinhan-202607130002`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 신한카드 SOL Plan (`shinhan-202508180003`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 신한카드 The BEST+ (`shinhan-201902270001`) {"picking": false, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 신한카드 The BEST-XO (`shinhan-202501200001`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 신한카드 The CLASSIC Air (`shinhan-202603060001`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 신한카드 국민행복 (`shinhan-202101270001`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 신한카드 국민행복 체크 (`shinhan-202101270002`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 싱가포르항공 크리스플라이어 더 베스트 신한카드 (`shinhan-202308030001`) {"picking": false, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 알리익스프레스 신한카드 (`shinhan-202501150002`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 여댕냥 PET 신한카드 Point Plan (`shinhan-202504150001`) {"picking": false, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 전통시장사랑 체크 신한카드 (`shinhan-202503040002`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 지그재그 신한카드 (`shinhan-202608030001`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 카카오뱅크 착붙 신한카드 (`shinhan-202606090001`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 하이마트 신한카드 (`shinhan-202510220001`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}
- 신협 밥 체크카드 (`cu-1140`) {"picking": true, "reason": "이름이 같은 서로 다른 혜택표의 통합한도: 별도 검수"}
- 카드의정석2 칼퇴 CHECK (`woori-102482`) {"picking": true, "reason": "이름이 같은 서로 다른 혜택표의 통합한도: 별도 검수"}
- JB 골든에이지 (`jb-credit-6`) {"picking": true, "reason": "이름이 같은 서로 다른 혜택표의 통합한도: 별도 검수"}
- KT멤버십 더블혜택 체크카드 (`internet-10`) {"picking": true, "reason": "제휴 할인액·포인트 연동: 검증된 지출 모델 필요"}
- 신한카드 D-day (`shinhan-201910140001`) {"picking": true, "reason": "전월 외 또는 혼합 실적 기간: 별도 검수"}

## A13 모델 실적보다 높은 혜택별 실적 조건 후보 — 56건

- ALL 카드 (`kb-09922`) {"picking": true, "model": "요율", "benefit": "쇼핑 멤버십", "modelSpend": 0, "termsSpend": 400000}
- ALL 카드 (`kb-09922`) {"picking": true, "model": "요율", "benefit": "OTT", "modelSpend": 0, "termsSpend": 400000}
- ALL 카드 (`kb-09922`) {"picking": true, "model": "요율", "benefit": "이동통신요금", "modelSpend": 0, "termsSpend": 400000}
- NH1934 체크카드 (`nh-90010004`) {"picking": true, "model": "요율", "benefit": "일요일 할인", "modelSpend": 0, "termsSpend": 500000}
- NH1961체크카드 (`nh-90010117`) {"picking": true, "model": "요율", "benefit": "유료멤버십 적립", "modelSpend": 0, "termsSpend": 200000}
- zgm.고향으로체크카드 (`nh-90010461`) {"picking": true, "model": "요율", "benefit": "주말", "modelSpend": 0, "termsSpend": 200000}
- zgm.고향으로체크카드 (`nh-90010461`) {"picking": true, "model": "요율", "benefit": "고향사랑 우대", "modelSpend": 0, "termsSpend": 200000}
- 강원여성경력이음카드 (`nh-90010033`) {"picking": true, "model": "요율", "benefit": "일요일 할인", "modelSpend": 0, "termsSpend": 500000}
- 올바른NEW HAVE(원이)체크카드 (`nh-90010133`) {"picking": true, "model": "요율", "benefit": "스마트 적립", "modelSpend": 0, "termsSpend": 200000}
- 이응패스-여민전 체크카드 (`nh-90010565`) {"picking": true, "model": "요율", "benefit": "NH포인트 추가", "modelSpend": 0, "termsSpend": 300000}
- 충북 다자녀 행복카드(체크) (`nh-90010538`) {"picking": true, "model": "요율", "benefit": "농협 판매장", "modelSpend": 0, "termsSpend": 300000}
- ANY카드 (`kn-0000204104`) {"picking": true, "model": "요율", "benefit": "통신요금", "modelSpend": 0, "termsSpend": 400000}
- LIKIT all 기본교통 체크카드 (`lotte-C15817-A15817`) {"picking": true, "model": "요율", "benefit": "주말·공휴일", "modelSpend": 0, "termsSpend": 300000}
- LIKIT all 체크카드 (`lotte-C12667-A12667`) {"picking": true, "model": "요율", "benefit": "주말·공휴일", "modelSpend": 0, "termsSpend": 300000}
- LIKIT all 체크플러스 카드 (`lotte-C12807-A12807`) {"picking": true, "model": "요율", "benefit": "주말·공휴일", "modelSpend": 0, "termsSpend": 300000}
- 개인택시 운송사업자 롯데카드 (`lotte-P11198-A11198`) {"picking": true, "model": "요율", "benefit": "외식", "modelSpend": 0, "termsSpend": 300000}
- 디지로카 Monaco (`lotte-P14724-A14724`) {"picking": true, "model": "요율", "benefit": "온라인 쇼핑 할인", "modelSpend": 0, "termsSpend": 1000000}
- 카카오뱅크 롯데 터치카드 (`lotte-P13984-A13984`) {"picking": true, "model": "요율", "benefit": "특별 캐시백", "modelSpend": 0, "termsSpend": 400000}
- BNK 프렌즈 신용카드 (`busan-0600000015`) {"picking": true, "model": "요율", "benefit": "통신", "modelSpend": 0, "termsSpend": 400000}
- BNK 프렌즈 신용카드 (`busan-0600000015`) {"picking": true, "model": "요율", "benefit": "대중교통", "modelSpend": 0, "termsSpend": 400000}
- 빵빵체크카드 (`busan-0600000504`) {"picking": true, "model": "요율", "benefit": "해외 캐시백", "modelSpend": 0, "termsSpend": 300000}
- 빵빵체크카드 (`busan-0600000504`) {"picking": true, "model": "요율", "benefit": "커피", "modelSpend": 0, "termsSpend": 300000}
- 빵빵체크카드 (`busan-0600000504`) {"picking": true, "model": "요율", "benefit": "간편결제", "modelSpend": 0, "termsSpend": 300000}
- 빵빵체크카드 (`busan-0600000504`) {"picking": true, "model": "요율", "benefit": "쇼핑", "modelSpend": 0, "termsSpend": 300000}
- SFC THE iD. PLATINUM (포인트) (`samsung-aap1780`) {"picking": true, "model": "요율", "benefit": "구독", "modelSpend": 0, "termsSpend": 500000}
- THE iD. PLATINUM (포인트) (`samsung-aap1779`) {"picking": true, "model": "요율", "benefit": "구독", "modelSpend": 0, "termsSpend": 500000}
- 탑마트 보너스포인트 Plus 신한카드 (`shinhan-202103120002`) {"picking": true, "model": "요율", "benefit": "수목돌풍 추가 적립", "modelSpend": 0, "termsSpend": 300000}
- 탑마트 보너스포인트 신한카드 (`shinhan-202103120001`) {"picking": true, "model": "요율", "benefit": "수목돌풍 추가 적립", "modelSpend": 0, "termsSpend": 300000}
- 탑마트 보너스포인트 신한카드 체크 (`shinhan-202103120003`) {"picking": true, "model": "요율", "benefit": "수목돌풍 추가 적립", "modelSpend": 0, "termsSpend": 300000}
- 우체국 多Dream 체크카드(MASTER) (`post-650103500101`) {"picking": true, "model": "요율", "benefit": "통신", "modelSpend": 0, "termsSpend": 100000}
- 우체국 개이득 체크카드(교통)(VISA) (`post-660109442101`) {"picking": true, "model": "요율", "benefit": "OTT", "modelSpend": 0, "termsSpend": 100000}
- 우체국 개이득 체크카드(교통)(VISA) (`post-660109442101`) {"picking": true, "model": "요율", "benefit": "패션", "modelSpend": 0, "termsSpend": 100000}
- 우체국 개이득 체크카드(교통)(VISA) (`post-660109442101`) {"picking": true, "model": "요율", "benefit": "멤버십", "modelSpend": 0, "termsSpend": 100000}
- 1st TRIPLE PLATINUM (`jb-credit-10`) {"picking": true, "model": "요율", "benefit": "대중교통", "modelSpend": 0, "termsSpend": 100000}
- 1st TRIPLE PLATINUM (`jb-credit-10`) {"picking": true, "model": "요율", "benefit": "커피", "modelSpend": 0, "termsSpend": 100000}
- 1st TRIPLE PLATINUM (`jb-credit-10`) {"picking": true, "model": "요율", "benefit": "베이커리", "modelSpend": 0, "termsSpend": 100000}
- 1st플래티늄 (`jb-credit-12`) {"picking": true, "model": "요율", "benefit": "골프장", "modelSpend": 0, "termsSpend": 100000}
- CLUB Primus Skypass 카드 (`hana-10120`) {"picking": true, "model": "요율", "benefit": "택시", "modelSpend": 0, "termsSpend": 500000}
- JADE Classic (`hana-17503`) {"picking": true, "model": "요율", "benefit": "특별 적립", "modelSpend": 0, "termsSpend": 500000}
- JADE Classic (`hana-17503`) {"picking": true, "model": "요율", "benefit": "디지털 컨텐츠", "modelSpend": 0, "termsSpend": 500000}
- JADE Classic (`hana-17503`) {"picking": true, "model": "요율", "benefit": "커피", "modelSpend": 0, "termsSpend": 500000}
- JADE Classic (`hana-17503`) {"picking": true, "model": "요율", "benefit": "택시", "modelSpend": 0, "termsSpend": 500000}
- ONE PICK PLAY 하나 체크카드 (`hana-18901`) {"picking": true, "model": "요율", "benefit": "대중교통", "modelSpend": 0, "termsSpend": 100000}
- ONE PICK STYLE 하나 체크카드 (`hana-18899`) {"picking": true, "model": "요율", "benefit": "대중교통", "modelSpend": 0, "termsSpend": 100000}
- 밀리언달러 하나카드 (`hana-14410`) {"picking": true, "model": "요율", "benefit": "커피", "modelSpend": 0, "termsSpend": 500000}
- 밀리언달러 하나카드 (`hana-14410`) {"picking": true, "model": "요율", "benefit": "디지털 구독", "modelSpend": 0, "termsSpend": 500000}
- 밀리언달러 하나카드 (`hana-14410`) {"picking": true, "model": "요율", "benefit": "편의점", "modelSpend": 0, "termsSpend": 500000}
- 밀리언달러 하나카드 (`hana-14410`) {"picking": true, "model": "요율", "benefit": "대중교통", "modelSpend": 0, "termsSpend": 500000}
- 카카오페이 트래블로그 체크카드 (`hana-18242`) {"picking": true, "model": "요율", "benefit": "카카오페이 적립", "modelSpend": 0, "termsSpend": 200000}
- 카카오페이 트래블로그 체크카드 (`hana-18242`) {"picking": true, "model": "요율", "benefit": "커피 적립", "modelSpend": 0, "termsSpend": 400000}
- 카카오페이 트래블로그 체크카드 (`hana-18242`) {"picking": true, "model": "요율", "benefit": "편의점 적립", "modelSpend": 0, "termsSpend": 400000}
- 카카오페이 트래블로그 체크카드 (`hana-18242`) {"picking": true, "model": "요율", "benefit": "생활비 적립", "modelSpend": 0, "termsSpend": 400000}
- 카카오페이 트래블로그 체크카드 (`hana-18242`) {"picking": true, "model": "요율", "benefit": "쇼핑 적립", "modelSpend": 0, "termsSpend": 400000}
- 카카오페이 트래블로그 체크카드 (`hana-18242`) {"picking": true, "model": "요율", "benefit": "구독 적립", "modelSpend": 0, "termsSpend": 400000}
- 카드의정석 Dear, Traveler (`woori-102486`) {"picking": true, "model": "요율", "benefit": "퍼스널 트래블", "modelSpend": 0, "termsSpend": 500000}
- 넥슨 현대카드 UNLIMITED (`hyundai-nexon-unlimited`) {"picking": true, "model": "요율", "benefit": "포인트 적립 3%", "modelSpend": 0, "termsSpend": 1000000}

## A14 동일 한도 혜택 간 모델 그룹 누락 후보 — 6건

- 국민행복 삼성체크카드 V2 (`samsung-abp1689`) {"picking": true, "model": "전월 30만원 · 혜택 영역 한도 배분", "shared": "통합 월 캐시백한도", "benefits": "쇼핑, 의료·교육"}
- U&I우리카드(체크)+ (`woori-102861`) {"picking": true, "model": "전월 30만원 · 혜택 영역 한도 배분", "shared": "모아포인트 통합 한도", "benefits": "모아포인트 특별적립, 모아포인트 0.5%, 모아포인트 기본적립"}
- 우체국 건설올패스 전자카드(비교통) (`post-allpass`) {"picking": true, "model": "전월 20만원 · 혜택 영역 한도 배분", "shared": "월 캐시백 한도", "benefits": "병원·약국, 통신, 요식, 편의점, 숙박"}
- 라이프핏 체크카드 (`mg-104064`) {"picking": true, "model": "전월 20만원 · 혜택 영역 한도 배분", "shared": "통합할인한도", "benefits": "자동납부, 통신비, 편의점·생활, 포토"}
- THE SHOPPER (`woori-500102`) {"picking": true, "model": "전월 50만원 · 혜택 영역 한도 배분", "shared": "특별적립 통합 한도", "benefits": "패션, 럭셔리, 온라인몰, 라이프, 간편결제, 해외"}
- 신한카드 D-day (`shinhan-201910140001`) {"picking": true, "model": "전월 30만원 · 혜택 영역 한도 배분", "shared": "Day 적립", "benefits": "편의점, 버스·지하철, 영화, 요식업종, 뷰티업종, 온라인 쇼핑"}

## A15 건(capScope '건') 한도 오매핑 — 결제금액 한도·이용금액의 % 한도를 건당 혜택 한도로 적음(0건 유지) — 0건

없음.

## B1 상품설명서 정리본은 있는데 피킹률이 비는 카드 — 302건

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
- SK내트럭 유가보조금카드 (`kb-04550`) {"issuer": "KB국민카드", "termBenefits": 2, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- STARTLUCK 카드 (`kb-02076`) {"issuer": "KB국민카드", "termBenefits": 2, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- WE:SH Travel (`kb-09561`) {"issuer": "KB국민카드", "termBenefits": 8, "minimumSpend": 300000, "rates": 2, "pending": true, "benefits": 8}
- 가온 플래티늄바우처카드 (`kb-09200`) {"issuer": "KB국민카드", "termBenefits": 7, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- 국민행복카드 (`kb-02065`) {"issuer": "KB국민카드", "termBenefits": 9, "minimumSpend": 400000, "rates": 0, "pending": true, "benefits": 9}
- 굿데이카드 (`kb-09061`) {"issuer": "KB국민카드", "termBenefits": 5, "minimumSpend": 300000, "rates": 0, "pending": true, "benefits": 2}
- 스카이패스 티타늄 카드 (`kb-04285`) {"issuer": "KB국민카드", "termBenefits": 5, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- 스타트럭Ⅱ GS칼텍스카드 (`kb-04095`) {"issuer": "KB국민카드", "termBenefits": 2, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- 제주항공 J 포인트 KB국민카드 (`kb-04420`) {"issuer": "KB국민카드", "termBenefits": 3, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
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
- 인천 New아이모아카드(신용) (`nh-90010043`) {"issuer": "NH농협카드", "termBenefits": 11, "minimumSpend": 300000, "rates": 3, "pending": true, "benefits": 11}
- 채움 스카이패스(SKYPASS)카드 (`nh-90000184`) {"issuer": "NH농협카드", "termBenefits": 4, "minimumSpend": 0, "rates": 0, "pending": true, "benefits": 2}
- 채움 아시아나클럽(ASIANA CLUB)카드 (`nh-90000183`) {"issuer": "NH농협카드", "termBenefits": 4, "minimumSpend": 0, "rates": 0, "pending": true, "benefits": 2}
- SC제일은행 삼성카드 스페셜마일리지(스카이패스) (`sc-5349`) {"issuer": "SC제일은행", "termBenefits": 6, "minimumSpend": 0, "rates": 0, "pending": false, "benefits": 2}
- … 외 242건 (--detail 로 전체 표)

## B2 정리본 혜택 표가 카드 DB보다 자세한 카드 — 541건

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
- … 외 481건 (--detail 로 전체 표)

## C1 혜택 줄이 추상 문구만 있는 카드(대상 업종·가맹점 없음) — 0건

없음.

## C2 혜택은 인정인데 전월실적이 ?로 남은 칸 — 0건

없음.
