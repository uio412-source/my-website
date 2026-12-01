# 브랜드·선택 서비스 전수 점검 (2026-12-02, Pickle)

`data/inbox/brand-services/` 전체와 `paymorevent/data/brand-services.json`(배포 병합 결과 102개 프로그램)을 세 가지로 점검했습니다. ① 안내문 유효기간 ② 국내 호텔 이름 연결 ③ BC카드 브랜드 안내장 경로.

## 1. 유효기간 — 6개 프로그램이 2025-12-31에 끝난 안내문

| 프로그램 | 발급사·등급 | docDate | validThrough |
|---|---|---|---|
| `bc-visa-infinite` | BC카드 Visa Infinite | 2025-06-26 | 2025-12-31 |
| `nh-mastercard-world` | NH농협카드 Mastercard World | 2025-08-28 | 2025-12-31 |
| `nh-mastercard-titanium` | NH농협카드 Mastercard Titanium | 2025-09-01 | 2025-12-31 |
| `nh-unionpay-diamond` | NH농협카드 UnionPay Diamond | 2025-08-28 | 2025-12-31 |
| `nh-visa-platinum` | NH농협카드 Visa Platinum | 2025-08-28 | 2025-12-31 |
| `nh-visa-signature` | NH농협카드 Visa Signature | 2025-08-28 | 2025-12-31 |

- 나머지 96개는 `2026-12-31`(81개)이거나 `null`(15개)입니다.
- **2026년판 확인 시도(실패)**: NH농협 국제브랜드 안내 PDF 경로 `card.nonghyup.com/file/ebank/form/pdf/`에서 `VISA_Platinum_260101.pdf`·`VISA_Signature_260101.pdf`·`Mastercard_WorldElite_260101.pdf`·`Mastercard_Titanium_260101.pdf`·`UnionPay_Diamond_260101.pdf`를 요청했으나 모두 302(파일 없음)였고 `VISA_Platinum_251001.pdf`만 200으로 남아 있습니다. 2026년판 파일명 규칙을 알 수 없어 이번 런에서는 교체하지 않았습니다. 다음 시도: NH 카드 상세의 '채움특별서비스(해외브랜드)' 링크에서 실제 PDF 주소를 읽거나 2026년 신규 발급 카드의 상품설명서에 붙은 브랜드 안내 링크를 확인.
- BC 인피니트는 2025년판(IBK 호스팅 PDF)만 있어 그대로 두었습니다. BC VIP 브랜드 안내장은 이번에 확보한 `46_platinum_…`(플래티늄)·`60_eplatinum_…`(e플래티늄) 계열이고, 인피니트 전용 안내장은 아직 찾지 못했습니다.

## 2. 국내 호텔 이름 연결 — 안내문 표기 5건 중 4건 해결

배포 병합 로그(`inbox.py merge`)에서 `hotels/valet.json`과 맞지 않던 이름과 처리:

| 안내문 표기 | 원인 | 처리 |
|---|---|---|
| 노보텔 앰버서더 서울 강남 | `앰배서더`를 `앰버서더`로 적은 표기 | `novotel-gangnam` aliases에 추가 |
| 르 메르디앙 서울 명동 & 목시 서울 명동 | 기존 별칭은 `르 메리디앙 …`(메**리**디앙)뿐 | `meridien` aliases에 `르 메르디앙 …` 3가지 표기 추가 |
| 반얀트리 클럽 & 스파 서울 | 기존 이름·별칭은 `반얀트리 클럽 앤 스파 서울` | `banyan` aliases에 추가 |
| 노보텔 호텔&리조트 앰배서더 서울 용산 | 서울드래곤시티 복합시설 안의 노보텔 | `dragon-city` aliases에 추가(같은 부지·같은 발렛 안내) |
| 호텔 오노마 | 대전 소재(서울 아님) | 발레파킹 화면 대상이 아니라 그대로 둠 |

- 처리 후 같은 병합에서 못 찾은 서울 호텔은 **0건**입니다(남은 1건은 대전 `호텔 오노마`).
- 교훈: 카드사 안내문은 같은 호텔을 `르 메르디앙/르 메리디앙`, `앰배서더/앰버서더`, `앤/&`로 섞어 씁니다. 새 안내문을 담은 뒤에는 **병합 로그의 '못 찾음' 목록을 반드시 확인**하고, 이름이 아니라 별칭을 늘려 해결합니다(호텔 이름을 안내문에 맞춰 고치지 않음).

## 3. BC카드 브랜드 안내장 경로 (신규)

- `https://www.bccard.com/down/individual/customer/<번호>_<상품>_<YYMMDD>_brand_(choice|basic).pdf`
  - `46_platinum_261023_brand_choice.pdf` — BC 플래티늄카드 브랜드서비스 약관(선택): VISA Platinum·MASTER Platinum 선택 서비스(국내 발렛파킹, MASTER는 국내 라운지 연 2회). 여신금융협회 심의필 **2026-C1a-15783(2026-10-19)**, 준법감시인 2026-2597호, 유효 2026-01-01~12-31.
  - `60_eplatinum_260101_brand_basic.pdf` — BC e-플래티늄카드 브랜드서비스 약관(기본): VISA/Mastercard Platinum 기본 서비스(호텔·여행·쇼핑 할인 목록).
- 이 PDF로 `bc-visa-platinum`·`bc-mastercard-platinum` 두 프로그램을 새로 담았습니다(수집 PR).
- BC의 브랜드 안내장은 **등급 축이 플래티늄(46)·e플래티늄(60)·다이아몬드·시그니처·인피니트**입니다. 대기열의 `bc-mastercard-titanium`·`bc-mastercard-world`·`bc-mastercard-world-elite`는 이 축에 없는 등급이라 **대기열에서 내릴지 판단이 필요**합니다(BC 고객센터 1566-7890 확인 또는 VIP 브랜드 페이지 렌더).
- BC 브랜드 페이지(`bccard.com/app/card/ContentsLinkActn.do?pgm_id=vip0162`=VISA, `vip0163`=MASTER)는 본문을 스크립트로 그려 셸에서는 등급 표가 오지 않습니다. PDF 경로가 더 빠릅니다.

## 4. 이벤트 중복 조사 — 자동 병합하지 않음

`events.json`에서 같은 카드사·같은 제목·같은 기간인 행이 36묶음(중복 73행) 있었습니다. 그러나 상세를 열어 보면 `sourceUrl`의 `cms_id`·행사 번호가 서로 달라 **다른 상세 페이지를 가리키는 별개 행사**였습니다(예: 삼성카드 '엠베스트 엘리하이' 12행은 cms_id가 각각 다름). 제목·기간만 같은 행을 자동으로 합치면 실제 행사를 잃으므로, 병합 단계의 중복 제거는 **하지 않는 것**으로 두고 조사 결과만 남깁니다. 같은 행사가 여러 번 보이면 수집할 때 행사 번호를 `id`에 넣어 막는 쪽이 맞습니다(`docs/data-update.md` 11장).

## 5. 남은 일

1. NH 2026년판 브랜드 안내 5건 교체(파일명 규칙 확인 필요).
2. BC 인피니트·시그니처·다이아몬드 안내장 확보 및 대기열 등급 정리 판단.
3. `호텔 오노마`(대전)처럼 서울 밖 호텔은 발레파킹 화면에 넣지 않으므로 대기열·로그에서 실패로 세지 않도록 병합 로그 문구를 구분하는 개선(선택).
