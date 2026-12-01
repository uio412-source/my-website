# 롯데카드 전수 점검 (2026-12-01, Grok)

Ahn 지시(17:08) "롯데카드류에 이런오류가 많네 / 상세하게 뎁스있게 살펴보며 db작성해"와 결정(17:12) "면세점 할인도 빼"에 따른 점검 기록입니다. 근거는 롯데카드 공식 상품 페이지(`LPCDADB_V100.lc`), 상품설명서 PDF(`image.lottecard.co.kr/UploadFiles/cardProvisionPath/`), 공지사항만 씁니다. 모르는 값은 null로 둡니다.

## 1. 유형별 집계

| 유형 | 건수 |
|---|---|
| 카드 | 143 |
| 페이지 없음 | 2 |
| 정리본 없음 | 11 |
| 연회비 금액·브랜드 오기 | 12 |
| 연회비 브랜드 누락 | 61 |
| 문서 개정 | 10 |
| 피킹률 변경 | 12 |
| 신규 발급 중단(원문) | 1 |
| 혜택 구조 수정 | 9 |
| 요율 계산 수정(규칙) | 3 |

- 연회비는 정리본(브랜드·금액 쌍)을 공식 페이지 연회비 표와 비교했습니다(MASTER·AMEX 표기 차이와 “해외겸용”=국제브랜드는 같은 것으로 봄). **금액·브랜드 오기**는 금액이 다르거나 없는 브랜드를 적은 경우(예: B롯데 Master 1만원을 국내전용으로, 터치카드 6천원을 1.5만원으로)이고, 이번 inbox로 고친 카드는 4장 표에서 상태 “수정”입니다. **브랜드 누락**은 금액은 맞고 일부 브랜드만 빠진 경우로 화면 최저 연회비에는 영향이 없어 이번에는 목록만 둡니다.
- 문서 개정은 공식 페이지 심의필(여신협회) 날짜가 정리본 docDate보다 새로운 카드입니다. 혜택을 다시 읽어 확인한 카드만 docDate를 올렸습니다.

## 2. 수정 항목

| 카드 | 항목 | 전 | 후 | 근거 URL | 상태 |
|---|---|---|---|---|---|
| LOCA 100 Life | 전월실적 | 없음(무실적 5%) | 75만원 | [원문 생활업종 할인표](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13846-A13846) | 수정 |
| LOCA 100 Life | 생활업종 한도 | 없음 | 주유 1만·보험 1만·통신 5천·병원 5천 | [원문 표](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13846-A13846) | 수정 |
| LOCA LIKIT | 전월실적 | 없음 | 40만원 | [원문 할인 공통기준](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13746-A13746) | 수정 |
| LOCA LIKIT | 영역 한도 | 없음 | 커피 1만·영화 1만·교통 5천·통신 5천·배달 5천 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13746-A13746) | 수정 |
| LOCA for Shopping | 전월실적 | 0 | 150만원 | [원문·설명서](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13395-A13395) | 수정 |
| LOCA for Shopping | 연회비 | 0원 | 국내전용 2만원 | [상품설명서 연회비 안내](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13395-A13395) | 수정 |
| LOCA for Shopping | 편의점 한도 | 없음 | 월 1만원 | [설명서](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13395-A13395) | 수정 |
| LOCA for Coffee | 전월실적 | 0 | 150만원 | [상품설명서 표](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13391-A13391) | 수정 |
| LOCA for Coffee | 연회비 | 0원 | 국내전용 2만원 | [설명서](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13391-A13391) | 수정 |
| LOCA for Coffee | 온라인쇼핑 | 할인(율 없음) | 5% 월 5천원 | [설명서](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13391-A13391) | 수정 |
| LOCA in BUSAN | 전월실적 | 0 | 150만원 | [상품설명서 공통 기준](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13719-A13719) | 수정 |
| LOCA in BUSAN | 통행료·음식점 | 누락 | 30% 1만원·5% 5천원 | [설명서](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13719-A13719) | 수정 |
| LOCA in BUSAN | 아울렛·마트 | 각각 계산 | 통합 3만원 | [설명서](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13719-A13719) | 수정 |
| LOCA for Auto | 전월실적 | 0 | 150만원 | [상품설명서 표](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13399-A13399) | 수정 |
| LOCA for Auto | 연회비 | 0원 | 국내전용 2만원 | [설명서](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13399-A13399) | 수정 |
| 롯데 비즈니스 체크 카드 | 구간별 할인율 | 7~10% 한 줄(8만원에 주유 1만원 중복) | 50만 7%(2만+2만)·80만 10%(3만+4만)+주유 4%(1만) | [원문 할인율 및 할인 한도 표](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=C01261-A01261) | 수정 |
| 롯데 비즈니스 체크 카드 | 실적 제외 | — | 할인 대상 매출 실적 제외 | [원문 이용기준](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=C01261-A01261) | 수정 |
| The CJ 롯데카드 | CJ온스타일 한도 | 없음 | 월 3만원(이용금액 60만원) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P01795-A01795) | 수정 |
| The CJ 롯데카드 | 연회비 | 국내전용 5천·국내전용 6천(중복) | 국내전용 5천·Visa 6천 | [원문 연회비](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P01795-A01795) | 수정 |
| 디지로카 Monaco | 온라인 쇼핑 5% | 무실적·한도 없음 | 지난달 100만원·이용금액 월 200만원까지 | [원문 온라인 쇼핑 할인](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14724-A14724) | 수정 |
| 디지로카 Monaco | 요약 줄 | 배달앱·이동통신·스트리밍 "할인"(율 없음) | 삭제(원문 표 재수집 필요) | [혜택 표 3원칙 1](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14724-A14724) | 수정 |
| 쌍용자동차 AUTO 롯데카드 | 최고 피킹률 근거 | 외식(생어거스틴 10%) 5.0% | 지정 외식 브랜드라 제외 | [원문 혜택더하기·Ahn 12/01 정액·입장형 기준](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P02387-A02387) | 수정 |
| LOCA MONEY 카드 | 특별 적립 2% | 피킹률 2.0% | 대출 잔액 300만원 조건이라 제외 → 기본 1% | [상품설명서 혜택 안내](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13561-A13561) | 수정 |
| LOCA MONEY 비즈니스 카드 | 특별 적립 2% | 피킹률 2.0% | 대출 잔액 300만원 조건이라 제외 → 기본 1% | [상품설명서 혜택 안내](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13644-A13644) | 수정 |
| 카카오뱅크 롯데 터치카드 | 상품 유형 | 독립 신용카드(0.5%·5% 캐시백) | 모카드 소지자용 부착형 부가카드, 자체 혜택 없음 | [원문 발급·유의사항](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13984-A13984) | 수정 |
| 카카오뱅크 롯데 터치카드 | 연회비 | 국내전용 15,000 | 국내전용 6,000 | [원문 연회비](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13984-A13984) | 수정 |
| 카카오뱅크 롯데 터치카드 | 문서 | 2023-08-18 모카드 설명서 | 2022-05-09 터치카드 심의필 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13984-A13984) | 수정 |
| B롯데카드 | 연회비 | 국내전용 5,000 / 국내전용 10,000 | Mastercard 10,000 / 국내전용 5,000 | [원문 연회비 표](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P02117-A02117) | 수정 |
| MY RENTAL+ 롯데카드 | 연회비 | 국내전용 15,000 / 국내전용 18,000 | Mastercard 18,000 / 국내전용 15,000 | [원문 연회비 표](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14114-A14114) | 수정 |
| 카카오뱅크 롯데카드 | 연회비 | Visa 20,000 / 국내전용 20,000 | American Express 15,000 / Mastercard 15,000 / Visa 15,000 / 국내전용 15,000 | [원문 연회비 표](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13686-A13686) | 수정 |
| 플래티넘 위버스카이 SKYPASS 카드 | 연회비 | American Express 195,000 / American Express 200,000 | American Express 200,000 / 국내전용 195,000 | [원문 연회비 표](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P02914-A02914) | 수정 |
| 롯데마트&MAXX 카드 | 연회비 | 국내전용 18,000 / 해외겸용 20,000 | Mastercard 20,000 / 국내전용 18,000 | [원문 연회비 표](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14312-A14312) | 수정 |
| 롯데백화점 롯데카드 | 연회비 | L·Global 10,000 / 해외겸용 15,000 | American Express 15,000 / L·Global 10,000 / Mastercard 15,000 / 국내전용 10,000 | [원문 연회비 표](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P11714-A11714) | 수정 |
| 웅진씽크빅 롯데카드 | 연회비 | 국내전용 15,000 / 해외겸용 15,000 | Mastercard 20,000 / 국내전용 15,000 | [원문 연회비 표](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P11864-A11864) | 수정 |
| 전자랜드 스페셜 롯데카드 | 연회비 | American Express 15,000 / Mastercard 15,000 | American Express 15,000 / Mastercard 15,000 / 국내전용 12,000 | [원문 연회비 표](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P12247-A12247) | 수정 |
| LOCA CLASSIC | 연회비 | 0원 | 국내전용 20,000원(상품설명서) | [상품설명서 연회비 안내](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13379-A13379) | 수정 |
| LOCA PLATINUM 마일리지형 | 연회비 | 0원 | 국내전용 100,000원(상품설명서) | [상품설명서 연회비 안내](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13387-A13387) | 수정 |
| LOCA PLATINUM 할인형 | 연회비 | 0원 | 국내전용 100,000원(상품설명서) | [상품설명서 연회비 안내](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13383-A13383) | 수정 |
| LOCA for Edu | 연회비 | 0원 | 국내전용 20,000원(상품설명서) | [상품설명서 연회비 안내](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13403-A13403) | 수정 |
| LOCA for Health | 연회비 | 0원 | 국내전용 20,000원(상품설명서) | [상품설명서 연회비 안내](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13407-A13407) | 수정 |
| DIGILOCA SKYPASS | 연회비 | American Express 20,000 | Mastercard 20,000 | [원문 연회비 표](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15672-A15672) | 수정 |
| KT DC PLUS 롯데카드 | 연회비 | 국내전용 20,000 | American Express 20,000 | [원문 연회비 표](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14445-A14445) | 수정 |
| 라이나생명 보험엔로카 | 연회비 | 국내전용 20,000 | American Express 20,000 | [원문 연회비 표](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15497-A15497) | 수정 |
| 롯데백화점 리빙 by 롤라 롯데카드 | 연회비 | 국내전용 20,000 / 해외겸용 20,000 | Mastercard 20,000 | [원문 연회비 표](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13679-A13679) | 수정 |

## 3. 피킹률 변화

### 롯데카드 (최고값, %)

| 카드 | 전 | 후 | 이유 |
|---|---|---|---|
| LOCA 100 Life | 5.0 | 2.22 | 전월 75만원·영역별 월 한도 |
| LOCA LIKIT | 5.0 | 4.03 | 전월 40만원·영역별 월 한도 |
| LOCA MONEY 비즈니스 카드 | 2.0 | 1.0 | 특별 2%는 대출 잔액 300만원 조건 → 기본 1% |
| LOCA MONEY 카드 | 2.0 | 1.0 | 특별 2%는 대출 잔액 300만원 조건 → 기본 1% |
| LOCA for Auto | 1.67 | 0.59 | 전월 150만원·리터당 100원·영역 한도 |
| LOCA for Coffee | 3.33 | 1.77 | 전월 150만원·영역별 월 한도(옛 검증 요율 무조건 50% 제거) |
| LOCA for Shopping | 5.0 | 2.5 | 전월 150만원·영역별 월 한도 |
| LOCA in BUSAN | 3.33 | 2.33 | 전월 150만원·부산경남 쇼핑 통합 3만원 |
| 디지로카 Monaco | 5.0 | 3.33 | 온라인 5%는 전월 100만원·이용 200만원까지 |
| 롯데 비즈니스 체크 카드 | 5.0 | 4.67 | 전월 50/80만원 구간별 한도(할인받은 매출 실적 제외) |
| 롯데포인트 플러스 카드 | 5.0 | None | 면세점 5~10% 현장할인 제외(Ahn 17:12) |
| 쌍용자동차 AUTO 롯데카드 | 5.0 | None | 외식=생어거스틴 10%(지정 외식 브랜드) 제외 |

### 면세점 할인 제외 — 전 카드사 영향(Ahn 17:12)

| 카드 | id | 전 | 후 | 제외된 줄 |
|---|---|---|---|---|
| American Express Rose Gold Card | `kb-09116` | 4.58 | 4.44 | 온라인 면세점 5% |
| 롯데포인트 플러스 카드 | `lotte-P00276-A00276` | 5.0 | None | 면세점(롯데면세점 5~10% 현장할인) |
| 신한카드 The ACE BLUE LABEL | `shinhan-201707170003` | 4.35 | 3.57 | JDC 면세점 8% |
| 신협-신한카드 The CLASSIC+ | `cu-credit-7` | 3.2 | None | 제주 JDC 면세점 8% |
| MG+ BLACK 하나카드 | `mg-15273` | 6.25 | 5.67 | 면세점 10% |

값이 바뀌지 않았지만 면세점 줄이 빠진 카드: `im-103995`, `shinhan-201803300001`, `shinhan-202608030001`, `woori-104153`, `post-650103900101`, `hana-2572`, `lotte-P11198-A11198`, `lotte-P13512-A13512`(앞의 두 롯데 카드는 `termsExclusions` 대신 코드 규칙으로 빠짐).

전체: 피킹률 있는 카드 1,149 → 1,146장, 5% 초과 20 → 20장(롯데 0 → 0), 5% 이상 72 → 65장(롯데 8 → 1, 남은 1장은 The CJ — CJ온스타일 5% 무실적·월 3만원 한도로 원문과 같음).

## 4. 143장 전수 표

| 카드 | 코드 | 연회비(정리본 → 공식) | 문서일 | 전월실적(정리본) | 피킹률 | 비고 | 상태 |
|---|---|---|---|---|---|---|---|
| B롯데카드 | [`P02117-A02117`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P02117-A02117) | **국내전용 5,000 / 국내전용 10,000 → Mastercard 10,000 / 국내전용 5,000** | 2025-07-31 | 0 | - | - | 수정 |
| DC Sweet 롯데카드 | [`P00276-B01417`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P00276-B01417) | 브랜드 누락: 국내전용 5,000 → Mastercard 5,000 / 국내전용 5,000 | 2021-09-30 | 200,000 | - | - | 확인 |
| DIGILOCA SKYPASS | [`P15672-A15672`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15672-A15672) | **American Express 20,000 → Mastercard 20,000** | 2026-08-18 | 0 | - | - | 수정 |
| DIGILOCA SKYPASS | [`P15673-A15673`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15673-A15673) | - | - | - | - | 정리본 없음 | 보류 |
| E-POINT 롯데카드 | [`P13212-A13212`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13212-A13212) | 브랜드 누락: 국내전용 15,000 → Mastercard 15,000 / 국내전용 15,000 | 2026-11-05 | 0 | - | - | 확인 |
| K-패스엔로카 | [`P15644-A15644`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15644-A15644) | 브랜드 누락: 국내전용 20,000 → American Express 20,000 / Mastercard 20,000 / 국내전용 20,000 | 2026-10-30 | 0 | - | - | 확인 |
| KT DC PLUS 롯데카드 | [`P14445-A14445`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14445-A14445) | **국내전용 20,000 → American Express 20,000** | 2025-07-03 | 400,000 | 1.25 | - | 수정 |
| KT 할부 롯데카드 | [`P15912-A15912`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15912-A15912) | 브랜드 누락: 국내전용 25,000 → American Express 25,000 / Mastercard 25,000 / 국내전용 25,000 | 2026-08-18 | 0 | - | - | 확인 |
| L.pay 롯데카드 Ⅱ | [`P13464-A13464`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13464-A13464) | 브랜드 누락: 국내전용 10,000 → Mastercard 10,000 / Visa 10,000 / 국내전용 10,000 | 2026-10-14 | 300,000 | 0.5 | - | 확인 |
| LIKIT all 기본교통 체크카드 | [`C15817-A15817`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=C15817-A15817) | 일치 | 2026-03-20 | 0 | 0.2 | - | 확인 |
| LIKIT all 체크카드 | [`C12667-A12667`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=C12667-A12667) | 일치 | 2026-07-24 | 0 | 0.2 | - | 확인 |
| LIKIT all 체크플러스 카드 | [`C12807-A12807`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=C12807-A12807) | 일치 | 2026-07-24 | 0 | 0.2 | - | 확인 |
| LIKIT fun 체크카드 | [`C12794-A12794`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=C12794-A12794) | 일치 | 2026-07-24 | 300,000 | - | - | 확인 |
| LIKIT fun 체크플러스 카드 | [`C12758-A12758`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=C12758-A12758) | 일치 | 2026-07-24 | 300,000 | - | - | 확인 |
| LIKIT on 체크카드 | [`C12833-A12833`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=C12833-A12833) | 일치 | 2026-07-24 | 300,000 | 1.14 | - | 확인 |
| LIKIT on 체크플러스 카드 | [`C12846-A12846`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=C12846-A12846) | 일치 | 2026-07-24 | 300,000 | 1.14 | - | 확인 |
| LOCA 100 Life | [`P13846-A13846`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13846-A13846) | 브랜드 누락: 국내전용 20,000 → American Express 20,000 / Mastercard 20,000 / 국내전용 20,000 | 2024-11-13 | 0 | 5.0 → 2.22 | - | 수정 |
| LOCA 100 카드 | [`P13586-A13586`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13586-A13586) | 브랜드 누락: 국내전용 20,000 → American Express 20,000 / Mastercard 20,000 / Visa 20,000 / 국내전용 20,000 | 2024-11-12 | 750,000 | 0.5 | - | 확인 |
| LOCA 365 | [`P14428-A14428`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14428-A14428) | 브랜드 누락: 국내전용 20,000 → Mastercard 20,000 / 국내전용 20,000 | 2022-02-23 | 0 | - | - | 확인 |
| LOCA 365 카드 | [`P14028-A14028`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14028-A14028) | 브랜드 누락: 국내전용 20,000 → American Express 20,000 / Mastercard 20,000 / Visa 20,000 / 국내전용 20,000 | 2024-11-13 | 0 | - | - | 확인 |
| LOCA Biz | [`P15766-A15766`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15766-A15766) | 일치 | 2025-11-06 | 500,000 | 1.0 | - | 확인 |
| LOCA Biz+ | [`P15769-A15769`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15769-A15769) | 브랜드 누락: 국내전용 200,000 → American Express 200,000 / 국내전용 200,000 | 2026-05-07 | 1,000,000 | 2.5 | - | 확인 |
| LOCA CLASSIC | [`P13379-A13379`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13379-A13379) | 원문 표 없음(설명서 기준) | 2021-09-30 | 0 | 1.0 | - | 수정 |
| LOCA CLASSIC 롯데마트 | [`P14345-A14345`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14345-A14345) | 원문 표 없음(설명서 기준) | 2023-04-25 | 0 | 1.0 | - | 확인 |
| LOCA LIKIT | [`P13746-A13746`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13746-A13746) | 브랜드 누락: 국내전용 10,000 → Mastercard 10,000 / 국내전용 10,000 | 2024-11-11 | 0 | 5.0 → 4.03 | - | 수정 |
| LOCA LIKIT 1.5 | [`P15830-A15830`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15830-A15830) | 브랜드 누락: 국내전용 10,000 → American Express 10,000 / Mastercard 10,000 / 국내전용 10,000 | 2026-04-15 | 0 | 1.5 | - | 확인 |
| LOCA LIKIT 2.0 | [`P15835-A15835`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15835-A15835) | 일치 | 2026-04-15 | 0 | 2.0 | - | 확인 |
| LOCA LIKIT Eat | [`P13943-A13943`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13943-A13943) | 브랜드 누락: 국내전용 10,000 → American Express 10,000 / Mastercard 10,000 / 국내전용 10,000 | 2024-11-05 | 0 | - | - | 확인 |
| LOCA LIKIT Play | [`P13949-A13949`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13949-A13949) | 브랜드 누락: 국내전용 10,000 → American Express 10,000 / Mastercard 10,000 / 국내전용 10,000 | 2024-11-13 | 0 | - | - | 확인 |
| LOCA LIKIT Shop | [`P13955-A13955`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13955-A13955) | 브랜드 누락: 국내전용 10,000 → American Express 10,000 / Mastercard 10,000 / 국내전용 10,000 | 2026-04-09 | 0 | - | - | 확인 |
| LOCA MONEY 비즈니스 카드 | [`P13644-A13644`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13644-A13644) | 일치 | 2022-11-24 | 0 | 2.0 → 1.0 | - | 수정 |
| LOCA MONEY 카드 | [`P13561-A13561`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13561-A13561) | 브랜드 누락: 국내전용 20,000 → American Express 20,000 / Mastercard 20,000 / Visa 20,000 / 국내전용 20,000 | 2021-09-30 | 0 | 2.0 → 1.0 | - | 수정 |
| LOCA PLATINUM 마일리지형 | [`P13387-A13387`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13387-A13387) | 원문 표 없음(설명서 기준) | 2026-05-07 → 2026-09-08 | 0 | - | - | 수정 |
| LOCA PLATINUM 할인형 | [`P13383-A13383`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13383-A13383) | 원문 표 없음(설명서 기준) | 2026-05-07 → 2026-09-08 | 0 | 0.5 | - | 수정 |
| LOCA Professional | [`P14715-A14715`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14715-A14715) | 일치 | 2023-11-15 | 0 | 1.0 | - | 확인 |
| LOCA X BS RENTAL | [`P13828-A13828`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13828-A13828) | 브랜드 누락: 국내전용 20,000 → American Express 20,000 / Mastercard 20,000 / 국내전용 20,000 | 2026-09-02 | 300,000 | 1.67 | - | 확인 |
| LOCA X LG전자 | [`P13354-A13354`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13354-A13354) | 브랜드 누락: 국내전용 20,000 → American Express 20,000 / Mastercard 20,000 / 국내전용 20,000 | 2021-09-30 → 2026-09-04 | 0 | - | - | 확인 |
| LOCA X 기후동행카드 | [`P15638-A15638`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15638-A15638) | 브랜드 누락: 국내전용 10,000 → American Express 10,000 / Mastercard 10,000 / 국내전용 10,000 | 2026-09-11 | 0 | - | 신규 발급 중단(페이지 표시) | 보류 |
| LOCA X 웰스 | [`P13834-A13834`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13834-A13834) | 브랜드 누락: 국내전용 20,000 → American Express 20,000 / Mastercard 20,000 / 국내전용 20,000 | 2026-09-01 | 300,000 | - | - | 확인 |
| LOCA X 현대큐밍 | [`P13840-A13840`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13840-A13840) | 브랜드 누락: 국내전용 20,000 → American Express 20,000 / Mastercard 20,000 / 국내전용 20,000 | 2026-09-01 | 300,000 | - | - | 확인 |
| LOCA for Auto | [`P13399-A13399`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13399-A13399) | 원문 표 없음(설명서 기준) | 2025-01-23 | 0 | 1.67 → 0.59 | - | 수정 |
| LOCA for Coffee | [`P13391-A13391`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13391-A13391) | 원문 표 없음(설명서 기준) | 2025-01-23 | 0 | 3.33 → 1.77 | - | 수정 |
| LOCA for Edu | [`P13403-A13403`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13403-A13403) | 원문 표 없음(설명서 기준) | 2025-01-23 | 1,500,000 | 1.25 | - | 수정 |
| LOCA for Health | [`P13407-A13407`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13407-A13407) | 원문 표 없음(설명서 기준) | 2025-01-23 | 1,500,000 | 1.18 | - | 수정 |
| LOCA for Shopping | [`P13395-A13395`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13395-A13395) | 원문 표 없음(설명서 기준) | 2026-04-15 | 0 | 5.0 → 2.5 | - | 수정 |
| LOCA for 롯데마트 | [`P14349-A14349`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14349-A14349) | 원문 표 없음(설명서 기준) | 2026-09-23 | 500,000 | 1.88 | - | 확인 |
| LOCA in BUSAN | [`P13719-A13719`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13719-A13719) | 원문 표 없음(설명서 기준) | 2026-09-23 | 0 | 3.33 → 2.33 | - | 수정 |
| LOCA in MEGACITY | [`P14034-A14034`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14034-A14034) | 원문 표 없음(설명서 기준) | 2026-09-23 | 0 | 1.0 | - | 확인 |
| LOCA 나누기 카드 | [`P14123-A14123`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14123-A14123) | 브랜드 누락: 국내전용 20,000 → American Express 20,000 / Mastercard 20,000 / 국내전용 20,000 | 2022-07-20 | 0 | - | - | 확인 |
| LOTTE ONers 롯데카드 | [`P12921-A12921`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P12921-A12921) | 브랜드 누락: 국내전용 5,000 → Mastercard 5,000 / Visa 5,000 / 국내전용 5,000 | 2026-11-09 | 300,000 | 2.07 | - | 확인 |
| MY RENTAL+ 롯데카드 | [`P14114-A14114`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14114-A14114) | **국내전용 15,000 / 국내전용 18,000 → Mastercard 18,000 / 국내전용 15,000** | 2026-11-03 | 0 | - | - | 수정 |
| Mobile x LOCA SE | [`P14826-A14826`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14826-A14826) | 브랜드 누락: 국내전용 20,000 → Mastercard 20,000 / 국내전용 20,000 | 2026-09-09 | 300,000 | - | - | 확인 |
| SK인텔릭스 롯데카드 | [`P15883-A15883`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15883-A15883) | 브랜드 누락: 국내전용 20,000 → American Express 20,000 / Mastercard 20,000 / 국내전용 20,000 | 2026-07-21 | 0 | - | 2026-12-31 발급 중단 공지(이름 대조 필요) | 보류 |
| SUPER PLUS 체크카드 | [`C01278-A01278`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=C01278-A01278) | 일치 | 2025-06-23 | null | 3.33 | - | 확인 |
| T 라이트 롯데카드 | [`P15909-A15909`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15909-A15909) | 브랜드 누락: 국내전용 25,000 → American Express 25,000 / Mastercard 25,000 / 국내전용 25,000 | 2026-09-17 | 0 | - | - | 확인 |
| The CJ 롯데카드 | [`P01795-A01795`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P01795-A01795) | **국내전용 5,000 / 국내전용 6,000 → Visa 6,000 / 국내전용 5,000** | 2025-08-06 | 0 | 5.0 | - | 수정 |
| Toss Mobile x LOCA | [`P14447-A14447`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14447-A14447) | 브랜드 누락: 국내전용 20,000 → Mastercard 20,000 / 국내전용 20,000 | 2024-10-30 | 0 | - | - | 확인 |
| Trip to 로카 | [`P14430-A14430`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14430-A14430) | 브랜드 누락: 국내전용 20,000 → American Express 20,000 / Mastercard 20,000 / 국내전용 20,000 | 2026-10-02 | 300,000 | 2.0 | - | 확인 |
| Trip to 로카 | [`P15667-A15667`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15667-A15667) | - | - | - | 2.0 | 정리본 없음 | 보류 |
| Trip to 로카 | [`P15668-A15668`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15668-A15668) | - | - | - | 2.0 | 정리본 없음 | 보류 |
| Trip to 로카 | [`P15669-A15669`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15669-A15669) | - | - | - | 2.0 | 정리본 없음 | 보류 |
| Trip to 로카 | [`P15678-A15678`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15678-A15678) | - | - | - | 2.0 | 정리본 없음 | 보류 |
| YBM X 디지로카_와옹(데님) | [`P15862-A15862`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15862-A15862) | 일치 | 2026-06-25 | 500,000 | 1.31 | - | 확인 |
| YBM X 디지로카_와옹(블랙) | [`P15861-A15861`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15861-A15861) | - | - | - | - | 정리본 없음 | 보류 |
| 개인택시 운송사업자 롯데카드 | [`P11198-A11198`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P11198-A11198) | 일치 | 2025-06-20 | 0 | 2.0 | - | 확인 |
| 경차 smart 롯데카드 | [`P11881-A11881`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P11881-A11881) | 브랜드 누락: 국내전용 0 → Mastercard 0 / 국내전용 0 | 2026-10-29 | 300,000 | 2.5 | - | 확인 |
| 다이소엔로카 | [`P15841-A15841`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15841-A15841) | 브랜드 누락: American Express 20,000 / Mastercard 20,000 → American Express 20,000 / Mastercard 20,000 / 국내전용 20,000 | 2026-09-08 | 300,000 | 4.29 | - | 확인 |
| 다이아몬드 위버스카이 SKYPASS 카드 | [`P10351-A10351`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P10351-A10351) | 일치 | 2026-05-07 → 2026-08-28 | 0 | - | - | 확인 |
| 더케이 손해보험 롯데카드 | [`P11162-A11162`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P11162-A11162) | - | - | - | - | 공식 페이지 "존재하지 않는 상품"; 정리본 없음 | 보류 |
| 디지로카 Auto | [`P15590-A15590`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15590-A15590) | 브랜드 누락: 국내전용 30,000 → American Express 30,000 / Mastercard 30,000 / 국내전용 30,000 | 2026-07-13 | null | - | - | 확인 |
| 디지로카 Edu | [`P15614-A15614`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15614-A15614) | 브랜드 누락: 국내전용 30,000 → American Express 30,000 / Mastercard 30,000 / 국내전용 30,000 | 2026-07-01 | null | - | - | 확인 |
| 디지로카 Golf | [`P15608-A15608`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15608-A15608) | 브랜드 누락: 국내전용 30,000 → American Express 30,000 / Mastercard 30,000 / 국내전용 30,000 | 2026-07-01 | null | - | - | 확인 |
| 디지로카 Las Vegas | [`P15584-A15584`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15584-A15584) | 일치 | 2024-10-29 | 0 | 0.5 | - | 확인 |
| 디지로카 Link | [`P15787-A15787`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15787-A15787) | 브랜드 누락: Mastercard 30,000 → Mastercard 30,000 / 국내전용 30,000 | 2025-12-30 | 1,000,000 | 2.5 | - | 확인 |
| 디지로카 London | [`P14718-A14718`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14718-A14718) | 일치 | 2023-11-22 | 0 | 1.0 | - | 확인 |
| 디지로카 Monaco | [`P14724-A14724`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14724-A14724) | 브랜드 누락: Mastercard 125,000 → Mastercard 125,000 / Visa 125,000 / 국내전용 125,000 | 2026-05-07 | 0 | 5.0 → 3.33 | - | 수정 |
| 디지로카 Paris | [`P14728-A14728`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14728-A14728) | 일치 | 2024-11-01 | 500,000 | 0.83 | - | 확인 |
| 디지로카 Pet | [`P15596-A15596`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15596-A15596) | 브랜드 누락: 국내전용 30,000 → American Express 30,000 / Mastercard 30,000 / 국내전용 30,000 | 2026-07-01 | null | - | - | 확인 |
| 디지로카 Wellness | [`P15602-A15602`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15602-A15602) | 브랜드 누락: 국내전용 30,000 → American Express 30,000 / Mastercard 30,000 / Visa 30,000 / 국내전용 30,000 | 2026-07-01 | null | - | - | 확인 |
| 라이나생명 보험엔로카 | [`P15497-A15497`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15497-A15497) | **국내전용 20,000 → American Express 20,000** | 2026-08-31 | 700,000 | - | - | 수정 |
| 렉스몬드 X DIGILOCA | [`P15630-A15630`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15630-A15630) | 브랜드 누락: 국내전용 20,000 → Mastercard 20,000 / 국내전용 20,000 | 2026-04-24 | null | - | - | 확인 |
| 롤라카드 | [`P13473-A13473`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13473-A13473) | 브랜드 누락: Mastercard 15,000 → Mastercard 15,000 / 국내전용 15,000 | 2026-10-29 | 400,000 | 0.5 | - | 확인 |
| 롯데 국민행복 체크카드 | [`C10991-A10991`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=C10991-A10991) | 일치 | 2025-09-09 | 0 | - | - | 확인 |
| 롯데 국민행복카드 | [`P10989-A10989`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P10989-A10989) | 브랜드 누락: 국내전용 0 → Mastercard 0 / 국내전용 0 | 2025-09-09 | 0 | - | - | 확인 |
| 롯데 비즈니스 체크 카드 | [`C01261-A01261`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=C01261-A01261) | 일치 | 2025-07-03 | 500,000 | 5.0 → 4.67 | - | 수정 |
| 롯데 소상공인 특례 햇살론카드 | [`P15793-A15793`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15793-A15793) | 일치 | 2025-11-27 | 0 | 1.0 | - | 확인 |
| 롯데 체크카드 은련(UPI) | [`C00041-B10442`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=C00041-B10442) | 일치 | 2025-06-20 | 0 | 0.2 | - | 확인 |
| 롯데 체크플러스 카드 | [`C02860-A02860`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=C02860-A02860) | 일치 | 2025-08-27 | null | - | - | 확인 |
| 롯데 포인트플러스 체크카드 | [`C00284-A00284`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=C00284-A00284) | 일치 | 2025-08-25 | 0 | - | - | 확인 |
| 롯데 포인트플러스 체크카드 은련 (UPI) | [`C00284-B10455`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=C00284-B10455) | 일치 | 2025-08-25 | 0 | - | - | 확인 |
| 롯데 플래티넘 카드 | [`P00201-A00201`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P00201-A00201) | 브랜드 누락: Visa 100,000 → Mastercard 100,000 / Visa 100,000 | 2026-05-07 → 2026-08-28 | 0 | 0.2 | - | 확인 |
| 롯데 햇살론카드 | [`P13933-A13933`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13933-A13933) | 일치 | 2021-10-21 | 0 | 1.0 | - | 확인 |
| 롯데교통카드 | [`P00646-B00294`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P00646-B00294) | 브랜드 누락: 국내전용 5,000 → Visa 5,000 / 국내전용 5,000 | 2016-11-29 | 0 | 0.2 | - | 확인 |
| 롯데마트&MAXX 카드 | [`P14312-A14312`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14312-A14312) | 일치 | 2026-08-07 | 500,000 | - | - | 수정 |
| 롯데멤버스 카드 | [`P15648-A15648`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15648-A15648) | 일치 | 2026-08-06 | 500,000 | 2.67 | - | 확인 |
| 롯데멤버스 카드 프리미엄 | [`P15651-A15651`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15651-A15651) | 브랜드 누락: Mastercard 150,000 → Mastercard 150,000 / 국내전용 150,000 | 2026-05-07 → 2026-08-06 | 500,000 | 0.57 | - | 확인 |
| 롯데백화점 AVENUEL BLACK 카드 | [`P13734-A13734`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13734-A13734) | 브랜드 누락: 국내전용 50,000 → Mastercard 50,000 / 국내전용 50,000 | 2026-10-21 | null | - | - | 확인 |
| 롯데백화점 AVENUEL EMERALD 카드 | [`P13738-A13738`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13738-A13738) | 브랜드 누락: 국내전용 50,000 → Mastercard 50,000 / 국내전용 50,000 | 2026-10-21 | null | - | - | 확인 |
| 롯데백화점 AVENUEL ORANGE 카드 | [`P13742-A13742`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13742-A13742) | 브랜드 누락: 국내전용 50,000 → Mastercard 50,000 / 국내전용 50,000 | 2026-10-21 | null | - | - | 확인 |
| 롯데백화점 AVENUEL PURPLE 카드 | [`P13765-A13765`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13765-A13765) | 브랜드 누락: 국내전용 50,000 → Mastercard 50,000 / 국내전용 50,000 | 2026-10-21 | null | - | - | 확인 |
| 롯데백화점 AVENUEL SAPPHIRE 롯데카드 | [`P15815-A15815`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15815-A15815) | 브랜드 누락: 국내전용 50,000 → Mastercard 50,000 / 국내전용 50,000 | 2026-05-07 | null | - | - | 확인 |
| 롯데백화점 Flex 카드 | [`P13512-A13512`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13512-A13512) | 브랜드 누락: Mastercard 100,000 → American Express 100,000 / Mastercard 100,000 / 국내전용 100,000 | 2026-05-07 → 2026-09-07 | 500,000 | 0.25 | - | 확인 |
| 롯데백화점 롯데카드 | [`P11714-A11714`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P11714-A11714) | 브랜드 누락: L·Global 10,000 / 해외겸용 15,000 → American Express 15,000 / L·Global 10,000 / Mastercard 15,000 / 국내전용 10,000 | 2026-09-02 | 300,000 | 4.62 | - | 수정 |
| 롯데백화점 리빙 by 롤라 롯데카드 | [`P13679-A13679`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13679-A13679) | **국내전용 20,000 / 해외겸용 20,000 → Mastercard 20,000** | 2026-09-03 | 400,000 | 3.75 | - | 수정 |
| 롯데체크카드 | [`C00041-A00041`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=C00041-A00041) | 브랜드 누락: 국내전용 0 → Visa 0 / 국내전용 0 | 2025-06-20 | 0 | 0.2 | - | 확인 |
| 롯데체크카드 | [`C00041-B13358`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=C00041-B13358) | - | - | - | - | 정리본 없음 | 보류 |
| 롯데체크카드VISA | [`C02577-A02577`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=C02577-A02577) | 일치 | 2025-06-20 | 0 | 0.2 | - | 확인 |
| 롯데카드 | [`P00646-A00646`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P00646-A00646) | 브랜드 누락: Visa 5,000 / 국내전용 5,000 → American Express 5,000 / Mastercard 5,000 / Visa 5,000 / 국내전용 5,000 | 2025-04-30 | 0 | 0.2 | - | 확인 |
| 롯데카드 KaPick | [`P15517-A15517`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15517-A15517) | 브랜드 누락: 국내전용 20,000 → American Express 20,000 / Mastercard 20,000 / 국내전용 20,000 | 2026-08-07 | 400,000 | 0.75 | - | 확인 |
| 롯데카드 TELLO SE | [`P13248-A13248`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13248-A13248) | 일치 | 2025-07-22 | 400,000 | 1.0 | - | 확인 |
| 롯데포인트 플러스 카드 | [`P00276-A00276`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P00276-A00276) | 브랜드 누락: JCB 5,000 / 국내전용 5,000 → American Express 5,000 / JCB 5,000 / Mastercard 5,000 / UnionPay 5,000 / Visa 5,000 / 국내전용 5,000 | 2026-08-20 | 0 | 5.0 → None | - | 확인 |
| 롯데포인트플러스 하이브리드카드 | [`P00276-B02573`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P00276-B02573) | 일치 | 2021-09-30 | 0 | - | - | 확인 |
| 바디프랜드 X LOCA | [`P15803-A15803`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15803-A15803) | 일치 | 2025-11-07 | 300,000 | 1.67 | - | 확인 |
| 뱅크샐러드 빨대카드 | [`P13571-A13571`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13571-A13571) | 일치 | 2026-09-08 | 500,000 | 0.83 | - | 확인 |
| 보험엔로카 | [`P14828-A14828`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14828-A14828) | 일치 | 2026-08-18 | 300,000 | 2.6 | - | 확인 |
| 삼성구독엔로카 | [`P15851-A15851`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15851-A15851) | 일치 | 2026-05-13 | 500,000 | 1.5 | - | 확인 |
| 쌍용자동차 AUTO 롯데카드 | [`P02387-A02387`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P02387-A02387) | 일치 | 2025-04-17 | 0 | 5.0 → None | - | 수정 |
| 어디로든 그린카드 X LOCA | [`P14744-A14744`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14744-A14744) | 일치 | 2026-10-06 | 300,000 | 1.54 | - | 확인 |
| 에듀윌X디지로카 | [`P15754-A15754`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15754-A15754) | 브랜드 누락: 국내전용 20,000 → Mastercard 20,000 / 국내전용 20,000 | 2025-08-13 | 400,000 | - | - | 확인 |
| 에듀윌X디지로카 | [`P15756-A15756`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15756-A15756) | - | - | - | - | 정리본 없음 | 보류 |
| 에듀윌X디지로카 | [`P15758-A15758`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15758-A15758) | - | - | - | - | 정리본 없음 | 보류 |
| 에이스침대 스페셜 롯데카드 | [`P12444-A12444`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P12444-A12444) | 일치 | 2026-09-29 | 300,000 | 2.17 | - | 확인 |
| 올마이쇼핑 카드 (해외) | [`P11024-A11024`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P11024-A11024) | **Mastercard 15,000 / Visa 15,000 → Mastercard 15,000** | 2026-04-08 | 500,000 | 2.5 | - | 확인 |
| 웅진씽크빅 롯데카드 | [`P11864-A11864`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P11864-A11864) | **국내전용 15,000 / 해외겸용 15,000 → Mastercard 20,000 / 국내전용 15,000** | 2026-09-22 | 300,000 | 2.0 | - | 수정 |
| 위클리 VISA 롯데체크카드 | [`C10343-B10347`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=C10343-B10347) | 일치 | 2026-10-01 | null | 1.67 | - | 확인 |
| 위클리 체크카드 | [`C10343-A10343`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=C10343-A10343) | 일치 | 2026-10-01 | null | 1.67 | - | 확인 |
| 위클리 체크카드 은련 | [`C10343-B10576`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=C10343-B10576) | 일치 | 2026-10-01 | null | 1.67 | - | 확인 |
| 전자랜드 스페셜 롯데카드 | [`P12247-A12247`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P12247-A12247) | 브랜드 누락: American Express 15,000 / Mastercard 15,000 → American Express 15,000 / Mastercard 15,000 / 국내전용 12,000 | 2019-11-18 → 2026-09-04 | 300,000 | 2.17 | - | 수정 |
| 청호나이스 X LOCA | [`P15683-A15683`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15683-A15683) | 일치 | 2026-08-05 | 300,000 | 1.67 | - | 확인 |
| 카버스엔로카 | [`P14357-A14357`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14357-A14357) | 브랜드 누락: 국내전용 20,000 → American Express 20,000 / 국내전용 20,000 | 2026-10-30 | null | - | - | 확인 |
| 카카오뱅크 롯데 터치카드 | [`P13984-A13984`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13984-A13984) | **국내전용 15,000 → 국내전용 6,000** | 2023-08-18 | 0 | - | - | 수정 |
| 카카오뱅크 롯데카드 | [`P13686-A13686`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13686-A13686) | **Visa 20,000 / 국내전용 20,000 → American Express 15,000 / Mastercard 15,000 / Visa 15,000 / 국내전용 15,000** | 2023-05-31 | 400,000 | 2.5 | - | 수정 |
| 코웨이 롯데카드 | [`P15871-A15871`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15871-A15871) | 일치 | 2026-07-02 | 400,000 | 1.0 | 2026-12-31 발급 중단 공지(이름 대조 필요) | 보류 |
| 쿠쿠 롯데카드 | [`P15895-A15895`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15895-A15895) | 일치 | 2026-07-02 | 400,000 | 1.0 | 2026-12-31 발급 중단 공지(이름 대조 필요) | 보류 |
| 트래블월렛 하이브리드 롯데카드 | [`P15732-A15732`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15732-A15732) | 브랜드 누락: 국내전용 20,000 → Visa 20,000 / 국내전용 20,000 | 2025-06-10 | null | 1.0 | - | 확인 |
| 프리미엄 렌탈DC 넥센타이어 롯데카드 | [`P11280-A11280`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P11280-A11280) | 일치 | 2026-10-22 | 300,000 | 1.83 | - | 확인 |
| 플래티넘 위버스카이 SKYPASS 카드 | [`P02914-A02914`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P02914-A02914) | **American Express 195,000 / American Express 200,000 → American Express 200,000 / 국내전용 195,000** | 2026-05-07 → 2026-08-28 | 0 | - | - | 수정 |
| 하나은행 밀리언달러 카드 | [`P13870-A13870`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13870-A13870) | 브랜드 누락: 국내전용 15,000 → Visa 15,000 / 국내전용 15,000 | 2026-10-21 | null | - | - | 확인 |
| 한샘 X LOCA 플랜+카드 | [`P14426-A14426`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14426-A14426) | 브랜드 누락: 국내전용 20,000 → Mastercard 20,000 / 국내전용 20,000 | 2026-11-09 | null | - | - | 확인 |
| 한화손해보험 캐롯 롯데카드 | [`P14251-A14251`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14251-A14251) | 브랜드 누락: American Express 20,000 / 국내전용 20,000 → American Express 20,000 / Mastercard 20,000 / 국내전용 20,000 | 2025-11-06 | 300,000 | 1.67 | - | 확인 |
| 현대해상하이카다이렉트 롯데카드 | [`P10636-A10636`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P10636-A10636) | - | - | - | - | 공식 페이지 "존재하지 않는 상품"; 정리본 없음 | 보류 |
| 후불하이패스 통행료 전용 롯데카드Ⅱ | [`P14005-A14005`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14005-A14005) | 일치 | 2025-10-21 | 0 | - | - | 확인 |
| 힐튼 아너스 아멕스 프리미엄 | [`P14735-A14735`](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14735-A14735) | 일치 | 2026-05-08 → 2026-08-25 | 0 | - | - | 확인 |

## 5. 남은 일(이번 PR에서 고치지 않음)

| 항목 | 카드 | 내용 | 상태 |
|---|---|---|---|
| 정리본 없음 | P15673·P15667·P15668·P15669·P15678(Trip to 로카 계열)·P15861·C00041-B13358·P15756·P15758·P11162·P10636 | 상품설명서 정리본이 없어 혜택 표·피킹률이 비어 있음 | 수집 대기 |
| 정리본 얇음 | pickle43~48·65·66·68 파일의 23장 | % 값만 있고 실적·한도 없음 → 변환기가 건너뜀 | 재수집 필요 |
| 전월실적 누락 | 디지로카 Link·MONEY·MEGACITY·Professional·London·Las Vegas·Auto·Edu·Golf·Pet·Wellness, LOCA 365, 토스, SK인텔릭스, T 라이트, KT 할부, 한샘, 힐튼 등 약 45장 | 정리본 minimumSpend 0인데 원문 혜택은 '지난달 n만원 이상' 조건 | 재수집 필요(변환기는 '무실적 기본과 조건부 혜택 구분 검수'로 건너뛰어 화면 과대 계산은 없음) |
| 이름 변경 | K-패스엔로카 | 공식 페이지 제목은 '모두의카드엔로카' | Ahn 확인 |
| 공지 발급 중단 | SK인텔릭스·코웨이·쿠쿠 롯데카드 | 2026-12-31부터 발급 중단(공지 3670). 공지 이름(… X LOCA)과 DB 이름이 달라 card-products 검토 대기열에만 기록 | 검토 대기 |
| 로카코인 가치 | LOCA MONEY·비즈니스 | 대출 이자 상환 1원, 결제대금 0.5원 — 현재 1원으로 계산 | Ahn 결정 |
| 브랜드 누락 | 61장(4장 표 '브랜드 누락') | 금액은 맞고 국제브랜드 일부 빠짐 | 다음 정리 |

## 6. 막힌 원문(우회하지 않음)

- 공식 페이지 "존재하지 않는 상품입니다": 더케이 손해보험 롯데카드(P11162), 현대해상하이카다이렉트(P10636) — 상태 미확인, 단종 표시하지 않음.
- 옛 LOCA 시리즈 12장: 상품 페이지가 `LPCDXAA_V001` 안내 페이지로 303 이동, 연회비 표·신청 버튼 없음 → 연회비는 상품설명서(2020)로만 확인, 발급 상태 미확인.
- 상품설명서 PDF 404: 37장 — 공식 페이지 표만 근거로 씀.

## 7. 다른 카드사 같은 유형 후보(고치지 않음)

| 유형 | 카드 | 내용 |
|---|---|---|
| 지정 외식 브랜드 | KB E1 LPG KB국민카드 `kb-04459` | 외식 10% 적용처가 VIPS·아웃백·생어거스틴뿐 — 생어거스틴 추가로 A8 1건. `rules[].set.pickingExclude` 필요 |
| 면세점 % 요율 | 위 3장 표 9장 | 코드 규칙으로 이미 빠짐(데이터 수정 불필요) |
| 부착형·부가카드 자체 혜택 없음 | 다른 카드사 '터치'·'스티커'·'미니' 카드 | 모카드 혜택을 그대로 옮겨 적었는지 확인 필요 |
| 정리본 연회비 브랜드 오기 | 정리본이 '해외겸용'·'국내전용'만 적은 카드 | 공식 표와 대조 필요 |
| 화면 피킹률 없음(미검증 수수료 면제) | 롯데 트래블월렛 하이브리드 등 60장 | 빌드 때 붙는 미검증 `feeWaivers` 때문에 화면은 비고 검사 스크립트(스냅숏 기준)는 값이 있음 — 이번 변경과 무관, 별도 확인 |

## 8. 재수집 (Ahn 18:16 지시, 같은 날 18:20~ KST)

### 결정 1~3 반영
| 항목 | 반영 | 근거 |
|---|---|---|
| 1. 로카코인 = 1원 | 계산 기준 유지(현금성 포인트 1원), `docs/data-update.md` 14장에 명시 | Ahn 18:16 |
| 2. SK인텔릭스·코웨이·쿠쿠 X LOCA = DB 'SK인텔릭스·코웨이·쿠쿠 롯데카드' | `verified-issuance-status.json`에 3장 단종, `discontinuedAt` 2026-12-31(그날부터 화면 반영) | [공지 3670](https://www.lottecard.co.kr/app/LPEVNCA_V200.lc?newsSeq=3670) |
| 3. K-패스엔로카 → 모두의카드엔로카 | `catalog-snapshot.json`·`cards.json.gz` 이름 변경, 옛 이름은 `searchAliases`로 검색 유지 | [상품 페이지](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15644-A15644) |
| (추가) LOCA X 기후동행카드 | 상품 페이지 '신규 발급이 중단되었습니다' → 단종(`discontinuedAt` null) | [상품 페이지](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15638-A15638) |

### 집계 (롯데 143장)
| | 전(main 275e188) | 후 |
|---|---|---|
| 피킹률 있는 카드 | 82 | 115 |
| 피킹률 5% 이상 | 1 | 2 |
| 전 카드사 피킹률 5% 이상 | 65 | 66 (+다이소엔로카 6.0%) |
| 정리본 없음 | 11 | 2 (막힌 2장) |
| 정리본 전월실적 없음 | 20 | 5 (위클리 3·체크플러스는 원문 확인 후 유지, C01278은 오늘 ChatGPT 수집분이라 손대지 않음) |

재수집 73장 작성, 6장 근거 있어 유지·보류, 2장 막힘.

### 계산 규칙·코드 변경
- 무실적 기본 + 전월실적 조건 혜택이 섞인 카드 8장(LOCA CLASSIC·LOCA 100·밀리언달러·Biz+·Link 등): 무실적 줄은 요율, 조건 줄은 조건 실적별 배분 계획으로 변환(변환기 함수 그대로).
- 장기할부·대출 잔액·플랜할인 이용 조건 혜택은 `termsExclusions`(손 검수)로 피킹률에서 뺌. `coupon_onsite.py`가 다시 돌아도 남도록 고침.
- 'LOTTE ON'의 OTT를 구독(OTT)으로 읽어 월 3만원 상한을 걸던 정규식 오류 수정(파이썬·화면 같이). 다른 카드사 영향 0장.
- 정리본 `cardId`에 대문자 상품 코드 허용, 합칠 때 이름+cardId로 나눔(같은 이름 발급 버전 Trip to 로카 5종·DIGILOCA SKYPASS 2종·에듀윌 3종). 부수 효과: 삼성 iD SELECT UP(aap1914) 정리본도 따로 붙음(피킹률 변화 없음).
- 밀리언달러·트래블월렛 해외 수수료 면제 줄을 원문으로 확인해 `verified` 처리 → 화면(상세)과 Python 값 일치.

### 카드별 전후
| 카드 | 항목 | 전 | 후 | 근거 URL | 상태 · 피킹률 |
|---|---|---|---|---|---|
| DIGILOCA SKYPASS (`P15672-A15672`) | 혜택 표 | 정리본 얇음/없음 | 국내 1·해외 2마일리지(MASTER 월 2천) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15672-A15672) | 수정 · 피킹률 — → — |
| DIGILOCA SKYPASS (`P15673-A15673`) | 혜택 표 | 정리본 얇음/없음 | 국내 1·해외 2마일리지(MASTER 월 2천) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15673-A15673) | 수정 · 피킹률 — → — |
| Trip to 로카 (`P14430-A14430`) | 전월실적 | 0 또는 정리본 없음 | 30만원 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14430-A14430) | 수정 · 피킹률 2.0% → 2.0% |
| Trip to 로카 (`P15667-A15667`) | 전월실적 | 0 또는 정리본 없음 | 30만원 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15667-A15667) | 수정 · 피킹률 2.0% → 2.0% |
| Trip to 로카 (`P15668-A15668`) | 전월실적 | 0 또는 정리본 없음 | 30만원 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15668-A15668) | 수정 · 피킹률 2.0% → 2.0% |
| Trip to 로카 (`P15669-A15669`) | 전월실적 | 0 또는 정리본 없음 | 30만원 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15669-A15669) | 수정 · 피킹률 2.0% → 2.0% |
| Trip to 로카 (`P15678-A15678`) | 전월실적 | 0 또는 정리본 없음 | 30만원 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15678-A15678) | 수정 · 피킹률 2.0% → 2.0% |
| YBM X 디지로카_와옹(블랙) (`P15861-A15861`) | 전월실적 | 정리본 없음/얇음 | 50만원(구간 50·100·150만원) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15861-A15861) | 수정 · 피킹률 — → 2.93% |
| YBM X 디지로카_와옹(데님) (`P15862-A15862`) | 전월실적 | 정리본 없음/얇음 | 50만원(구간 50·100·150만원) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15862-A15862) | 수정 · 피킹률 1.31% → 2.93% |
| 에듀윌X디지로카 (`P15754-A15754`) | 전월실적 | 정리본 없음/얇음 | 40만원(구간 40·80만원) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15754-A15754) | 수정 · 피킹률 — → 3.55% |
| 에듀윌X디지로카 (`P15756-A15756`) | 전월실적 | 정리본 없음/얇음 | 40만원(구간 40·80만원) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15756-A15756) | 수정 · 피킹률 — → 3.55% |
| 에듀윌X디지로카 (`P15758-A15758`) | 전월실적 | 정리본 없음/얇음 | 40만원(구간 40·80만원) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15758-A15758) | 수정 · 피킹률 — → 3.55% |
| 롯데체크카드 (`C00041-B13358`) | 정리본 | 없음 | L.POINT 0.2%·SK주유 리터당 50P | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=C00041-B13358) | 수정 · 피킹률 — → 0.2% |
| 다이아몬드 위버스카이 SKYPASS 카드 (`P10351-A10351`) | 혜택 표 | 얇음 | AIR마일 1,000원당 1마일·연간 혜택 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P10351-A10351) | 수정 · 피킹률 — → — |
| 플래티넘 위버스카이 SKYPASS 카드 (`P02914-A02914`) | 혜택 표 | 얇음 | AIR마일 1,000원당 1마일·연간 혜택 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P02914-A02914) | 수정 · 피킹률 — → — |
| 롯데 플래티넘 카드 (`P00201-A00201`) | 혜택 표 | 얇음 | L.POINT 0.2%·연간 혜택 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P00201-A00201) | 확인 · 피킹률 0.2% → 0.2% |
| 롯데멤버스 카드 프리미엄 (`P15651-A15651`) | 기본 적립 | 실적 없음 | 지난달 50만원 이상 0.7% | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15651-A15651) | 수정 · 피킹률 0.57% → 0.57% |
| 롯데백화점 Flex 카드 (`P13512-A13512`) | L.POINT 0.5% | 무실적 | 지난달 50만원 이상 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13512-A13512) | 수정 · 피킹률 0.25% → 0.97% |
| 힐튼 아너스 아멕스 프리미엄 (`P14735-A14735`) | 혜택 표 | 얇음 | 1,500원당 2/6/8 힐튼 포인트(실적·한도 없음) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14735-A14735) | 수정 · 피킹률 — → — |
| B롯데카드 (`P02117-A02117`) | SK브로드밴드 | 구간 없음 | 전월 50만 1만원·100만 2만원 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P02117-A02117) | 수정 · 피킹률 — → 1.0% |
| DC Sweet 롯데카드 (`P00276-B01417`) | Sweet 할인 | 얇음 | 전월 20/40/60만원 10/20/30%, 건당 1.5만·연 12만원 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P00276-B01417) | 수정 · 피킹률 — → — |
| E-POINT 롯데카드 (`P13212-A13212`) | 혜택 | 얇음 | 1천원당 E-POINT 10P·월 15만P | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13212-A13212) | 수정 · 피킹률 — → — |
| 모두의카드엔로카 (`P15644-A15644`) | 카드 이름 | K-패스엔로카 | 모두의카드엔로카 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15644-A15644) | 수정(Ahn 18:16) · 피킹률 — → 3.57% |
| KT DC PLUS 롯데카드 (`P14445-A14445`) | 결제일 할인 | 얇음 | 지난달 40만 1만원·80만 1.3만원(자동납부) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14445-A14445) | 수정 · 피킹률 1.25% → 1.25% |
| KT 할부 롯데카드 (`P15912-A15912`) | 캐시백 | 얇음 | 지난달 50만원 5천원(장기할부 이용 시 8천/1만원) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15912-A15912) | 수정 · 피킹률 — → 0.5% |
| L.pay 롯데카드 Ⅱ (`P13464-A13464`) | L.POINT 적립 | 얇음 | 지난달 30만원 1.0~1.5%(월 20만P), 미달 0.1% | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13464-A13464) | 수정 · 피킹률 0.5% → 0.83% |
| LOCA 100 카드 (`P13586-A13586`) | 할인 | 얇음 | 0.5%(무실적)·75만원 1.0%·온라인 1.5% 월 1만원 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13586-A13586) | 수정 · 피킹률 0.5% → 0.81% |
| LOCA 365 (`P14428-A14428`) | 생활업종 | 얇음 | 지난달 50만원 · 7개 영역 10% 각 월 5천원(통합 3.5만원) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14428-A14428) | 수정 · 피킹률 — → 4.12% |
| LOCA 365 카드 (`P14028-A14028`) | 생활업종 | 얇음 | 지난달 50만원 · 7개 영역 10% 각 월 5천원(통합 3.5만원) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14028-A14028) | 수정 · 피킹률 — → 4.12% |
| LOCA CLASSIC (`P13379-A13379`) | 할인 | 얇음 | 0.5%·150만원 이상 1.0% | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13379-A13379) | 수정 · 피킹률 1.0% → 0.5% |
| LOCA CLASSIC 롯데마트 (`P14345-A14345`) | 할인 | 얇음 | 0.5%·100만원 이상 1.0% | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14345-A14345) | 수정 · 피킹률 1.0% → 0.5% |
| LOCA LIKIT 1.5 (`P15830-A15830`) | 할인 | 얇음 | 국내 0.8%·해외 1.5%(실적·한도 없음) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15830-A15830) | 확인 · 피킹률 1.5% → 1.5% |
| LOCA LIKIT Eat (`P13943-A13943`) | 할인 | 얇음 | 음식점·배달·커피·멤버십 60% · 지난달 40만원 · 통합 월 1.3만원(할인분 실적 제외) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13943-A13943) | 수정 · 피킹률 — → 3.08% |
| LOCA LIKIT Play (`P13949-A13949`) | 할인 | 얇음 | 주유·영화·스트리밍·멤버십 60% · 지난달 40만원 · 통합 월 1.3만원(할인분 실적 제외) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13949-A13949) | 수정 · 피킹률 — → 3.08% |
| LOCA LIKIT Shop (`P13955-A13955`) | 할인 | 얇음 | 온라인쇼핑·미용실·편의점·멤버십 60% · 지난달 40만원 · 통합 월 1.3만원(할인분 실적 제외) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13955-A13955) | 수정 · 피킹률 — → 3.08% |
| LOCA X BS RENTAL (`P13828-A13828`) | 렌탈료 할인 | 얇음 | 지난달 30/70/150만원 1만/1.5만/2.5만원 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13828-A13828) | 수정 · 피킹률 1.67% → 1.67% |
| LOCA X LG전자 (`P13354-A13354`) | 캐시백 | 얇음 | 베스트할부 이용 시 지난달 70만원 5천원 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13354-A13354) | 수정 · 피킹률 — → — |
| LOCA X 기후동행카드 (`P15638-A15638`) | 혜택 | 얇음 | 국내 0.5%·기후동행요금 30/70/150만원 7천/1만/1.5만원 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15638-A15638) | 수정 · 피킹률 — → 1.17% |
| LOCA X 웰스 (`P13834-A13834`) | 렌탈료 할인 | 얇음 | 지난달 30/70/150만원 1만/1.5만/2.5만원 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13834-A13834) | 수정 · 피킹률 — → 1.67% |
| LOCA X 현대큐밍 (`P13840-A13840`) | 렌탈료 할인 | 얇음 | 지난달 30/70/150만원 1만/1.5만/2.5만원 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13840-A13840) | 수정 · 피킹률 — → 1.67% |
| LOCA for Edu (`P13403-A13403`) | 전월실적 | 0 | 150만원 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13403-A13403) | 수정 · 피킹률 1.25% → 1.46% |
| LOCA for Health (`P13407-A13407`) | 전월실적 | 0 | 150만원 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13407-A13407) | 수정 · 피킹률 1.18% → 2.09% |
| LOCA for 롯데마트 (`P14349-A14349`) | 롯데마트 할인 | 얇음 | 50만 5%(1.5만)·100만 10%(3만) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14349-A14349) | 수정 · 피킹률 1.88% → 2.31% |
| LOCA in MEGACITY (`P14034-A14034`) | 전월실적 | 0 | 150만원 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14034-A14034) | 수정 · 피킹률 1.0% → 1.19% |
| LOCA 나누기 카드 (`P14123-A14123`) | 혜택 | 얇음 | LOCA 나누기(분할납부)만 — 할인·적립 없음 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14123-A14123) | 확인 · 피킹률 — → — |
| LOTTE ONers 롯데카드 (`P12921-A12921`) | 적립 | 얇음 | 지난달 30만원 · LOTTE ON 3%(월 2만P)·기본 0.5%(총 10만P) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P12921-A12921) | 수정 · 피킹률 2.07% → 1.5% |
| MY RENTAL+ 롯데카드 (`P14114-A14114`) | 혜택 | 얇음 | 렌탈 대여료 50/100/150만 5천/1.5만/3만원 등 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14114-A14114) | 수정 · 피킹률 — → 1.79% |
| Mobile x LOCA SE (`P14826-A14826`) | 이동통신 할인 | 얇음 | 지난달 30/70/150만원 1만/1.5만/2만원(25개월부터 7천원) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14826-A14826) | 수정 · 피킹률 — → 1.67% |
| SK인텔릭스 롯데카드 (`P15883-A15883`) | 구독료 할인 | 얇음 | 지난달 40/80/160만원 8천/1.2만/2.4만원 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15883-A15883) | 수정 · 피킹률 — → 1.0% |
| T 라이트 롯데카드 (`P15909-A15909`) | 캐시백 | 얇음 | 지난달 50만원 5천원(할부 이용 시 8천/1만원) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15909-A15909) | 수정 · 피킹률 — → 0.5% |
| Toss Mobile x LOCA (`P14447-A14447`) | 통신요금 할인 | 얇음 | 지난달 30/70/150만원 1만/1.5만/2만원(25개월부터 7천원) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14447-A14447) | 수정 · 피킹률 — → 1.67% |
| 경차 smart 롯데카드 (`P11881-A11881`) | 할인 | 얇음 | 지난달 30만원 · 주유 리터당 80원·교통·롯데마트 10%, 통합한도 = 지난달 이용금액 5% | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P11881-A11881) | 수정 · 피킹률 2.5% → 3.33% |
| 다이소엔로카 (`P15841-A15841`) | 할인 | 얇음 | 지난달 30/60만원 구간별 한도 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15841-A15841) | 수정 · 피킹률 4.29% → 6.0% |
| 디지로카 Link (`P15787-A15787`) | 혜택 표 | 라벨 깨짐("150만원 이상"·"3만원") | 기본 1.2%(50만·월 1만)/0.5%, 마트·슈퍼 3%, 커피·편의점 5% | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15787-A15787) | 수정 · 피킹률 2.5% → 1.3% |
| 롤라카드 (`P13473-A13473`) | 적립 | 얇음 | 롤라머니 7%(롯데 그룹사, 비롯데 실적 40/70/100만원 3/5/7만) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13473-A13473) | 수정 · 피킹률 0.5% → 3.5% |
| 디지로카 Edu (`P15614-A15614`) | 캐시백 | 얇음 | 이번 달 50만 3%(3만)·100만 7%(5만), 혜택 업종 이용금액 실적 제외 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15614-A15614) | 수정 · 피킹률 — → 2.92% |
| 디지로카 Golf (`P15608-A15608`) | 캐시백 | 얇음 | 이번 달 50만 3%(3만)·100만 7%(5만), 혜택 업종 이용금액 실적 제외 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15608-A15608) | 수정 · 피킹률 — → — |
| 디지로카 Pet (`P15596-A15596`) | 캐시백 | 얇음 | 이번 달 50만 3%(3만)·100만 7%(5만), 혜택 업종 이용금액 실적 제외 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15596-A15596) | 수정 · 피킹률 — → 2.92% |
| 디지로카 Wellness (`P15602-A15602`) | 캐시백 | 얇음 | 이번 달 50만 3%(3만)·100만 7%(5만), 혜택 업종 이용금액 실적 제외 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15602-A15602) | 수정 · 피킹률 — → 2.92% |
| 디지로카 Auto (`P15590-A15590`) | 캐시백 | 얇음 | 이번 달 50만 리터당 100원(3만)·100만 150원(5만), 주유 실적 제외 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15590-A15590) | 수정 · 피킹률 — → 3.0% |
| 라이나생명 보험엔로카 (`P15497-A15497`) | 보험료 할인 | 얇음 | 지난달 30/70/150만원 1.3만/1.6만/2.5만원 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15497-A15497) | 수정 · 피킹률 — → 2.17% |
| 렉스몬드 X DIGILOCA (`P15630-A15630`) | 할인 | 얇음 | 0.5%·40만원 이상 1.2%(한도 없음) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15630-A15630) | 수정 · 피킹률 — → 0.6% |
| 롯데백화점 AVENUEL BLACK 카드 (`P13734-A13734`) | 적립 | 얇음 | L.POINT 0.5%(실적·한도 없음) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13734-A13734) | 확인 · 피킹률 — → 0.5% |
| 롯데백화점 AVENUEL EMERALD 카드 (`P13738-A13738`) | 적립 | 얇음 | L.POINT 0.5%(실적·한도 없음) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13738-A13738) | 확인 · 피킹률 — → 0.5% |
| 롯데백화점 AVENUEL ORANGE 카드 (`P13742-A13742`) | 적립 | 얇음 | L.POINT 0.5%(실적·한도 없음) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13742-A13742) | 확인 · 피킹률 — → 0.5% |
| 롯데백화점 AVENUEL PURPLE 카드 (`P13765-A13765`) | 적립 | 얇음 | L.POINT 0.5%(실적·한도 없음) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13765-A13765) | 확인 · 피킹률 — → 0.5% |
| 롯데백화점 AVENUEL SAPPHIRE 롯데카드 (`P15815-A15815`) | 적립 | 얇음 | L.POINT 0.5%(실적·한도 없음) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15815-A15815) | 확인 · 피킹률 — → 0.5% |
| 롯데카드 KaPick (`P15517-A15517`) | 적립 | 얇음 | 카카오 10%(개별 1/1.5/2만P)·생활 1.0/1.2/1.5%, 통합 2/3/5만P | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15517-A15517) | 수정 · 피킹률 0.75% → 2.0% |
| 카버스엔로카 (`P14357-A14357`) | 혜택 | 얇음 | 플랜할인(약정형 선할인)만 — 피킹률 대상 아님 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14357-A14357) | 확인 · 피킹률 — → — |
| 하나은행 밀리언달러 카드 (`P13870-A13870`) | 혜택 | 얇음 | 국내 0.5%·스트리밍 50%·배달/온라인 5%·해외 캐시백 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13870-A13870) | 수정 · 피킹률 — → 3.05% |
| 한샘 X LOCA 플랜+카드 (`P14426-A14426`) | 혜택 | 얇음 | 플랜할인 + 70/100만원 추가 3천/1만P(플랜할인 이용자) | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P14426-A14426) | 수정 · 피킹률 — → — |
| LOCA Biz+ (`P15769-A15769`) | 혜택 | 얇음 | 기본 1%·사업경비 3%(100만·3만), 5%는 대출 잔액 조건 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15769-A15769) | 수정 · 피킹률 2.5% → 1.5% |
| 트래블월렛 하이브리드 롯데카드 (`P15732-A15732`) | 혜택 | 얇음 | 트래블 포인트 1.0%·해외 수수료 면제 | [원문](https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15732-A15732) | 확인 · 피킹률 1.0% → 1.0% |

### 유지·보류
| 카드 | 이유 |
|---|---|
| 롯데 체크플러스 카드 (`C02860-A02860`) | 원문 혜택이 L.POINT 제휴사 더블 적립(제휴사별 적립률)뿐 — 정리본 유지 |
| 롯데 국민행복카드 (`P10989-A10989`) | 월 통합할인한도 구간표가 페이지 본문 텍스트에 없음(신규 2개월 1.5만원만 확인) — 구간 값 미확인으로 보류 |
| 롯데 국민행복 체크카드 (`C10991-A10991`) | 월 통합할인한도 구간표가 페이지 본문 텍스트에 없음(신규 2개월 1.5만원만 확인) — 구간 값 미확인으로 보류 |
| 위클리 체크카드 (`C10343-A10343`) | 오늘 다른 에이전트 검수(weekly-audit-dot) 반영본 — 원문(평일 실적별 주말 0.5~2.0%·월 2만원)과 같아 유지 |
| 위클리 VISA 롯데체크카드 (`C10343-B10347`) | 오늘 다른 에이전트 검수(weekly-audit-dot) 반영본 — 원문(평일 실적별 주말 0.5~2.0%·월 2만원)과 같아 유지 |
| 위클리 체크카드 은련 (`C10343-B10576`) | 오늘 다른 에이전트 검수(weekly-audit-dot) 반영본 — 원문(평일 실적별 주말 0.5~2.0%·월 2만원)과 같아 유지 |

### 막힌 원문 (우회하지 않음)
| 카드 | 이유 |
|---|---|
| 롯데카드 P11162-A11162 | 상품 페이지가 '존재하지 않는 상품' |
| 롯데카드 P10636-A10636 | 상품 페이지가 '존재하지 않는 상품' |

### 화면 = Python
빌드 후 `dist/card-data` 1,579장을 `catalog-model.ts bestPicking`으로 다시 계산해 Python(`picking_audit.py`)과 비교: 롯데 143장 모두 같음(다른 카드사 67장 차이는 이번 작업 전과 같은 기존 차이).
