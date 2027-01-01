# 데이터 수집·업데이트 규칙서 (Mr. 사이트 전 영역: Cards & Pay · Stocks · Savings · Hotels · Travel)

**Mr. Deal(핫딜·온누리·브랜드·상품권 일정 포함)은 2026-12-02 Ahn 결정으로 전체 폐지. 관련 수집·게시를 하지 않는다.** 카드·호텔·여행 대기열 수집은 그대로입니다. 안내는 [docs/hot-deals.md](hot-deals.md).

외부 AI(ChatGPT 예약 작업, Pickle, Codex, Claude 등)나 사람이 Mr. 사이트 데이터를 모으거나 고칠 때 따르는 **유일한** 규칙서입니다. 영역마다 어떤 파일을 누가 어떻게 고치는지는 **0장 데이터 지도**에 있고, 카드·호텔·여행 수집은 아래 받은편지함 방식을 씁니다.

- 큰 DB 파일(`paymorevent/data/*.json`, `cards.json.gz`, `hotels/*.json`, `travel/*.json`)은 **절대 직접 고치지 않습니다.**
- `data/inbox/<종류>/YYYY-MM-DD-<출처>.json` 파일을 **새로 추가**하는 PR만 올립니다.
- PR이 열리면 GitHub Actions(`수집 데이터 양식 검사`)가 양식을 검사하고(틀리면 빨간 X와 한국어 오류), `main`에 머지되면 배포 때 `tools/data/inbox.py merge`가 화면용 DB에 합칩니다.
- `ai/chatgpt/data-*` 브랜치 PR은 **자동 머지**됩니다(`수집 PR 자동 머지`): 마지막 커밋 10분 뒤 `data/inbox` 새 파일만 있고 양식 검사를 통과하면 머지·배포. 그래서 **커밋을 다 올린 뒤에 PR을 여세요.** 기존 파일 수정·삭제나 inbox 밖 파일이 섞이면 자동 머지하지 않고 PR에 이유를 댓글로 남깁니다.
- **머지 경로는 하나입니다(2026-12-12).** `ai/chatgpt/data-*` 수집 PR은 워크플로만 머지합니다. 올린 에이전트(Pickle·Grok 포함)는 직접 머지하지 않습니다 — 직접 머지하면 워크플로의 검사·배포·대기열 갱신을 건너뜁니다. inbox 기존 파일 수정, `docs/`·`data/agent-notes/`·화면 DB·코드처럼 inbox 새 파일이 아닌 것이 하나라도 섞이면 수집 PR이 아니므로 `ai/chatgpt/data-` 브랜치를 쓰지 말고 `ai/<에이전트>/…` 브랜치로 따로 올립니다(9장). 수집 파일과 기록·문서 수정이 같이 나오면 PR을 두 개로 나눕니다.
- 같은 항목을 다음에 다시 수집하면(같은 `id`·같은 카드사+제목) **나중 파일 값이 이깁니다.** 매번 그 출처의 현재 내용 전체를 다시 담아도 됩니다.
- 무엇을 먼저 모을지는 `data/collect-queue.json`(수집 대기열)에 있습니다. → **10장 실행 한도와 순서**
- ChatGPT·Pickle·Claude가 함께 모읍니다. **작업을 시작하기 전에 9장 조율 규칙(대기열 · `data/inbox/` · 열린 PR 확인)을 먼저 보고 겹치지 않는 항목만 고릅니다.**
- 무엇이 됐고 **무엇이 안 됐는지**는 공용 현황판 `docs/agent-sync.md`·`data/agent-status.json`에 모입니다. 시작 전에 현황판 3·4장(잠금·실패 로그)을 보고, 끝나면 `data/agent-notes/<내 파일>.json`에 적고 `python tools/data/agent_sync.py`로 갱신합니다. → **9장**

로컬 검사: `python tools/data/inbox.py validate` · 대기열 다시 만들기: `python tools/data/queue.py` · 현황판 갱신: `python tools/data/agent_sync.py`

### 처음 온 작업자: 한 번 실행 순서 (이것만 따라 하면 됩니다)

1. **고를 것 확인(9장)** — `data/collect-queue.json`의 `todo` · `data/inbox/**`의 key · 열린 PR · `docs/agent-sync.md` 잠금·실패 로그. 넷 중 하나라도 걸리면 그 항목은 건너뜁니다.
2. **오늘 할 일(10장 표)** — 매일: 카드사 이벤트 → 상품공시실 → 상품설명서 10종. 토요일: 여행 이벤트 → 브랜드 서비스. 예산(페이지 45·레코드 250·파일 20, 토요일 70·350·30)의 80%를 쓰면 새 출처를 열지 않습니다.
3. **파일 쓰기** — `data/inbox/<종류>/YYYY-MM-DD-<출처>[-<에이전트>].json` **새 파일만**(2장·각 장 표). 모르는 값은 `null`, 추측 금지, 공식 도메인만.
4. **검사** — `python3 tools/data/inbox.py validate`가 통과할 때까지 고칩니다. 카드 혜택(`card-terms`)을 넣었으면 `python3 tools/data/picking_audit.py`에서 **0건 유지 항목**(14장 '검수 항목' 표 위 줄)이 늘지 않았는지 봅니다.
5. **수집 PR** — 브랜치는 에이전트 상관없이 **`ai/chatgpt/data-YYYY-MM-DD[-<에이전트>]`**(9장 표). inbox 새 파일만 담고, **커밋을 다 올린 뒤** PR을 엽니다(12장 양식). 직접 머지하지 않습니다 — 워크플로가 10분 뒤 검사·머지·배포합니다.
6. **기록 PR(따로)** — `data/agent-notes/<내 파일>.json`에 한 일·실패(`skipped`)를 적고 `python tools/data/agent_sync.py`(gh가 안 되면 `--no-gh`)로 현황판을 갱신해 **`ai/<에이전트>/…` 브랜치의 별도 PR**로 올립니다. 수집 PR에 섞으면 자동 머지가 멈춥니다.

### 최근 바뀐 규칙 (2026-12-01 ~ 12-19, 자세한 건 해당 장)

| 날짜 | 바뀐 것 | 장 |
|---|---|---|
| 12-19 | **PLCC 제휴사 카드 페이지**: 카드사 사이트에 없는 PLCC 전용 이벤트(NOL 현대카드 웰컴 쿠폰팩처럼 제휴사 앱에서만 주는 혜택)는 제휴사 공식 카드 페이지(`nol.yanolja.com`)를 `card-events` 근거로 인정, `channel`은 제휴사 이름(`inbox.py` `PLCC_PARTNER_DOMAINS`) | 3장 |
| 12-18 | **Pickle 매일 줍줍LV 점검**: 아침 수집 때 개발·미러·운영의 `data/ungjup/index.json`·`holdings_lv.json`·`holdings/index.json` 기준일·LV를 시장별 최근 거래일과 대조, 07:10까지 06:00 뒤 배포가 없으면 `deploy.yml` 한 번 수동 실행, 코드 원인은 `ai/pickle/ungjup-lv-MMDD` PR, 08:00 보고에 한 줄 | 10장 |
| 12-17 | **아시아나 제휴카드는 스카이패스로 1:0.82 적립**(2026-12-17 결제분부터, 아시아나 공식 안내 11-20·KB국민카드 약관 변경 안내 12-15) → 아시아나 1마일 = 0.82 × 20원 = **16.4원**(`terms_to_plans.py` `ASIANA_TO_SKYPASS`·`MILE_WON`, 결제 계산기 `payment.ts` `ASIANA_TO_SKYPASS`, `reward-valuations.json` `asiana`) · 택1 줄은 그대로 스카이패스 기준 | 14장 |
| 12-16 | **Mr. Savings 상품별 확인일**: `products.json` 상품마다 `checked`(마지막 확인일)와 `source`(금리 근거, 금융상품 한눈에 포함), 한도를 못 찾으면 '한도 미확인' · 우대 이벤트 종료일은 detail, 판매 종료 상품은 삭제(`tools/savings/README.md`) | 0장 |
| 12-12 | **인사이트 '증시상황' 유튜브 3채널 자동 갱신**(오선·올랜도 킴·이지은, `youtube_live.json`, 배포 때 RSS, 채널마다 최신 4개, 월~토 10:00 KST, 실패 시 그 채널 기존 유지) · **Mr. Hotel & Travel 여행지 탭 해외결제 이벤트**(`travel/pay-events.json`, 배포 때 생성) | 0장 |
| 12-12 | **0장 데이터 지도**: 영역(Cards & Pay·Stocks·Savings·Hotels·Travel)별 화면 파일·고치는 길·근거·검사·주기와 전 영역 공통 규칙 | 0장 |
| 12-12 | **해외 결제 수수료 면제는 해외 결제에 더함**(`picking-review.json` `overseasFeeWaivers`, 국제브랜드·해외서비스 수수료 % 합) · 환율 우대·ATM·호텔 할인은 계속 제외 | 14장 |
| 12-12 | 정리본 `spendBasis`에 **혜택받은 결제가 실적에 들어가는지**, 해외 수수료 줄에 **국제브랜드·해외서비스 수수료 구성** 적기 · 검사 A17·A18 | 7장·14장 |
| 12-12 | 수집 PR 머지 경로는 워크플로 하나(직접 머지 금지, 기록·문서는 별도 PR) · **모든 에이전트 수집 브랜치는 `ai/chatgpt/data-`로 시작** | 9장 |
| 12-12 | 카드사 이벤트 `listCheck`(공식 목록 대조: 게시 중·내려감) | 3장 |
| 12-12 | 결제액을 깎거나 적립하지 않는 우대 혜택(호텔 객실 할인·환율 우대·문화센터)은 계산 제외(해외 결제 수수료 면제는 위 줄대로 예외) | 14장 |
| 12-11 | `card-terms` 정밀 칸(`perPaymentCap`·`countLimit`·`annualCap`·`vouchers`·`sources` …)과 출처 표시 | 7장 |
| 12-11 | 건당 한도는 여러 번 받는다고 봄 · 주유 리터당 2,000원 가정 · 마일 원 가치(스카이패스 20·아시아나 15·크리스플라이어 18원) · 적립 단위 표기 변환 | 14장 |
| 12-11 | 선불카드(핀테크 충전식)는 회사 공식 페이지·보도자료로 `card-terms` 수집(`cardType: prepaid`) | 7장 |
| 12-02 | Mr. Deal(핫딜·온누리·상품권 일정) 폐지 — 수집하지 않음 | 맨 위 |
| 12-01 | 정액·입장형·연 1~2회 혜택은 피킹률 제외 · 혜택받은 결제는 전월실적에서 뺌(둘째 달 기준) | 14장 |

---

## 0. 데이터 지도 — 영역별로 무엇을 어디서 고치나 (2026-12-12 HJ "Mr. 사이트 전 영역 규칙서")

모든 작업자(ChatGPT·Pickle·Claude·사람)가 **작업 전에 이 표에서 자기 영역 줄을 먼저 봅니다.** "직접 고침"이 아닌 파일은 손으로 고치지 않습니다.

| 영역 | 화면이 읽는 파일 | 고치는 길 | 근거(출처) | 검사 | 갱신 주기·자동화 | 자세한 규칙 |
|---|---|---|---|---|---|---|
| Cards & Pay · 결제 예정금액 | 빌드한 `card-list.json`, `paymorevent/data/events.json`, `travel/pay-events.json` | 계산 로직은 `paymorevent/lib/payment*.ts`, 원본은 각 수집 경로 | 카드 혜택·검증 요율·이벤트 조건 | 빌드 후 `node --test scripts/payment.test.mjs` | 배포 때 목록 생성 | 14장 |
| Cards & Pay · 카드사 이벤트 | `paymorevent/data/events.json` | `data/inbox/card-events/` 새 파일 → 배포 때 `inbox.py merge` | 카드사 공식 이벤트 페이지(간편결제사 공식 페이지 예외) | `python3 tools/data/inbox.py validate` | 매일 수집(10장), 배포 하루 2번 | 3장 |
| Cards · 카드 혜택·실적(상품설명서) | `paymorevent/data/card-terms.json`(배포 때 생성) | `data/inbox/card-terms/` 새 파일 | 카드사 상품설명서·상품 페이지(제3자 출처는 14장 조건으로만) | `inbox.py validate` + `picking_audit.py` 0건 유지 항목 | 매일 10종(10장) | 7장 |
| Cards · 피킹률 계산 | `catalog-snapshot.json` → `verified-card-rules.json.gz` → `terms-rules.json.gz` → `terms-plans.json.gz` → `picking-review.json` | 코드·검수 PR(계산이 바뀌면 이 규칙서와 `AGENTS.md`를 같은 PR에) | 정리본 + 원문 근거를 `why`·`note`에 | `python3 tools/data/picking_audit.py --md docs/picking-audit.md`, `paymorevent` 테스트 | 수시 | 14장 |
| Cards · 신상품·단종 | 검토 대기열, `verified-issuance-status.json` | `data/inbox/card-products/` | 카드사 공지·상품공시실 | `inbox.py validate` | 매일 상품공시실(10장) | 8장 |
| Cards · 발급 지원금 비교 | `paymorevent/data/issuance-events.json` | `python3 tools/data/fetch_issuance_events.py`만(손으로 고치지 않음) | 네이버페이·카카오페이·아정당·뽐뿌 | `--dry-run`으로 미리보기 | 매월 1일 09:00 예약 작업 | `AGENTS.md` 발급 지원금 비교 |
| Cards · 브랜드·선택 서비스(라운지·발레 등) | `paymorevent/data/brand-services.json`, `hotels/valet.json` | `data/inbox/brand-services/` | 국제브랜드·카드사 공식 안내 | `inbox.py validate` | 토요일(10장) | 6장 |
| Stocks · 관심종목·줍줍 지표 | `data/watchlist.json`(직접 고침), `data/ungjup/*.json`(배포 때 생성) | 종목은 `watchlist.json`, 자산은 `tools/ungjup/build.py`의 `ASSETS` | Yahoo Finance 일봉, Google 뉴스, Nasdaq Trader·네이버 증권 목록 | `python tools/ungjup/build.py` 로컬 실행 후 `python tools/ungjup/check_deploy.py`(마켓뷰 종목·7일 이내·차트 5종이 아니면 배포 중단) | 배포 때 하루 2번(06:40·16:40 KST), 받지 못한 종목은 지난 배포 값 유지(Actions 캐시). Yahoo가 마지막 거래일을 빼고 주면 `recent_closes.json`(최근 10거래일 종가, `tools/ungjup/recent.py`)으로 이어 붙여 날짜가 뒤로 가지 않게 함. **Pickle이 매일 아침 세 곳 기준일·LV 점검**(10장 '줍줍LV 데이터 점검') | `AGENTS.md` 관심종목 데이터·줍줍 지표 |
| Stocks · 일봉 캔들 | `data/ungjup/<id>.json`, `data/ungjup/holdings/<symbol>.json` (생성) | `tools/ungjup/build.py` OHLC (o,h,l,oc) · 브라우저 주/월 집계 | Yahoo Finance 같은 일봉 응답; 보관 종가만 있는 날 OHLC는 null; 거래소 달력 기반 완결 일봉만 사용 | `python -m unittest discover -s tools/ungjup -p test_ohlc.py`, `node --test tools/ungjup/ohlc.test.cjs` | 기존 LV 데이터와 함께 갱신, 종가와 LV 산식 변경 없음 | `AGENTS.md` 줍줍 지표 |
| Stocks · 구성종목 | `data/ungjup/constituents.json` · 생성 `holdings/universe.json` 및 개별 차트 | `tools/ungjup/universe.py` · 스냅샷 복원 `universe_snapshot.py` | VOO 동일지수(SPY·IVV), QQQ·SCHD 공식 보유종목, 코스피200 공식 추적 ETF 교차검증; Yahoo 완결 일봉 | `python -m unittest discover -s tools/ungjup -p test_universe.py` | 기존 배포 시 누락/갱신 대기 데이터만 재시도 |
| Stocks · 인사이트 증시상황 유튜브 | `data/ungjup/youtube_live.json`(배포 때 갱신) | `tools/ungjup/youtube_live.py`·`youtube_brief.py`(6채널, 각 최신 4개, 쇼츠 제외). `summary`는 영상 ID별 4줄, 검토본은 `summarySource: reviewed`. 전체 자막은 저장하지 않음 | 오선(오늘의 요약)·올랜도 킴·이지은(핵심 이슈 요약)·위폴·수페TV의 RSS 요점·챕터, 없으면 공개 한국어 자막(`youtube-transcript-api==1.2.6`) | `python3 tools/ungjup/test_youtube_live.py` | 월~토 10:00 KST와 모든 배포 때. RSS 실패 시 기존 목록 유지. GitHub Actions는 자막 차단(RequestBlocked) → 요약 없는 새 영상은 목록에서 보류하고 기존 요약 4개 유지. Mac 로컬 요약 동기화가 `youtube_live.json`을 갱신하면 다음 배포에 노출 | `AGENTS.md` 줍줍 지표 |
| Stocks · 줍줍LV 기준표 | `data/ungjup/lv_model.json` | `build.py --fit`만, PR에 이유 | 위와 같음 | 다시 만든 전후 LV 비교 | 바꿀 때만 | `AGENTS.md` 줍줍 지표 |
| Stocks · 배당·커버드콜 | `dividends.py` 결과, `data/dividend-profiles.json`, `data/dividend_extra.json`, `covered.json`(생성) | 종목 추가는 `dividend_extra.json`·`US_DIV`, 묶음은 `covered.py`의 `GROUPS` | Yahoo 배당 이력, 세법 상수는 국세청 고시 | `build.py --dividends` | 배당은 하루 1번 | `AGENTS.md` 배당·커버드콜 |
| Savings · 예적금·파킹 | `savings/products.json`(직접 고침) | 직접 고침, 확인하지 않은 기간은 넣지 않음, 상품마다 확인일 `checked`·근거 `source` | 금융상품 한눈에, 금융사 공식 금리표(기사·뽐뿌는 후보 찾기용) | `node --test tools/savings/test.mjs`, 360px 확인 | 수시 | `tools/savings/README.md` |
| Savings · Binance Earn | `savings/earn.json`(직접 고침) | 직접 고침, 조회 실패를 0%로 쓰지 않음 | Binance 공식 상품·공지 | `node --test tools/savings/test.mjs` | 매일 09:00 UTC 예약 작업 | `tools/savings/README.md` |
| Hotels · 호텔 목록·지도 | `hotels/directory.json`, `hotels/areas.json`, `hotels/images.json`(배포 때 생성) | 목록·좌표는 직접 고침, 사진은 `tools/hotels/images.py` | 호텔 체인 공식 페이지 | 지도·목록 화면 확인 | 수시, 사진은 배포 때 | `AGENTS.md` Mr. Hotels |
| Hotels · 이벤트 | `hotels/events.json` | `data/inbox/hotel-events/` | 호텔 체인 공식 프로모션 | `inbox.py validate` | 매일 아침 모니터링(아코르는 빠짐없이) | 4장 |
| Hotels · 발레파킹 | `hotels/valet.json` | `brand-services`의 `hotel_valet`(합칠 때 연결) | 카드사 선택 서비스 안내 | `inbox.py merge`가 못 찾은 호텔 보고 | 토요일 | 6장 |
| Travel · 해외결제 카드·페이 이벤트(여행지 탭) | `travel/pay-events.json`(배포 때 생성) | 이벤트는 `data/inbox/card-events/`(간편결제사 해외 결제 행사는 `kind: card`·`category: 해외/여행`, 3장), 고르는 기준은 `tools/travel/pay_events.py`의 `OVERSEAS`·`SKIP`·`PLACES` | 카드사·간편결제사 공식 이벤트 페이지 | `python3 tools/travel/pay_events.py` 실행 결과 건수 | 배포 때 생성 | `AGENTS.md` Mr. Hotel & Travel |
| Travel · 여행지 | `travel/places.json`, `travel/world.json`(직접 고침) | 직접 고침, 바꾸면 `checked` 날짜도 | 정부·대사관 공지(입국), 항공·호텔 공식 시세 | 화면 확인 | 수시 | `AGENTS.md` Mr. Travel |
| Travel · 여행준비 | `travel/prep.json`, `travel/vendor-events.json`(둘 다 배포 때 생성) | 이벤트는 `data/inbox/travel-events/`, 생성은 `tools/travel/prep.py` | 항공사·면세점·공항 공식 페이지 | `inbox.py validate` | 토요일(10장), 배포 때 생성 | 5장 |

**전 영역 공통 규칙**

- **공식 출처가 먼저**: 값은 회사·기관 공식 페이지·문서로 확인합니다. 기사·커뮤니티·비교 사이트는 후보를 찾거나, 공식 원문이 없을 때 출처와 확인일을 적고 쓰는 보조 근거입니다(14장 '제3자 출처'). 출처마다 값이 다르면 채우지 않고 '확인 필요'로 남깁니다.
- **모르면 비움**: 추측·계산으로 채우지 않습니다(`null`·`[]`). 조회 실패를 "행사 없음"·"0%"로 쓰지 않습니다.
- **날짜는 한국 시간**(`YYYY-MM-DD`, Binance처럼 원문이 UTC인 칸만 예외)이고, 확인한 날을 `checked`·`checkedAt`·`collectedAt`에 적습니다.
- **개인정보·비밀값 금지**: 공개 저장소라 이름·계좌·카드번호·API 키를 커밋하지 않습니다.
- **생성 파일은 손대지 않음**: 위 표에서 "배포 때 생성"·"스크립트만"인 파일은 그 도구를 고칩니다.
- **계산·기록 방식이 바뀌면 같은 PR에 규칙서도**: 이 문서와 `AGENTS.md`의 해당 줄, 위 '최근 바뀐 규칙' 표를 함께 고칩니다(HJ 2026-12-11). 다른 작업자는 이 문서만 보고 따라 합니다.
- **검사 후 PR**: 표의 검사 명령을 통과시키고, 숫자가 바뀌면 바뀐 카드·종목 몇 개를 PR에 적습니다.
- **조율**: 시작 전에 9장(대기열·`data/inbox/`·열린 PR·`docs/agent-sync.md`)을 보고 겹치지 않는 일만 고릅니다.

## 1. 종류와 쓰임

| 폴더(`type`) | 내용 | 어디에 쓰이나 |
|---|---|---|
| `card-events` | 카드사 이벤트, 신규 발급 캐시백 | Mr. Cards 카드사 이벤트·발급이벤트·내 혜택, Travel 여행준비·여행지 해외결제 이벤트(2026-12-12~) (Travel 카드 혜택 메뉴는 2026-12-06 폐지) |
| `hotel-events` | 호텔 체인 프로모션 | Mr. Hotels 이벤트, 여행준비 ② |
| `travel-events` | 항공사·면세점·여행 예약 사이트·공항 **자체** 이벤트 | 여행준비 ①③④ |
| `brand-services` | 국제브랜드(Visa·Mastercard·AMEX·UnionPay) 등급 서비스 + **카드사 선택 서비스**(호텔 발레·공항 라운지·공항 발레·공항 커피·리무진 등) | Mr. Hotels 발레파킹(서울 호텔 자동 연결), 여행준비 ③⑤, 카드 상세의 호텔 발레파킹 줄(`hotels/valet.json` 경유) |
| `card-terms` | **상품설명서** 표준 정리(연회비·실적·제외 항목·혜택 표) | Mr. Cards 카드 상세(전월실적·실적/혜택 제외·혜택 표, 7장 '화면에 쓰이는 조건') |
| `card-products` | 신상품·단종 알림 | 검토 대기열 |

## 2. 공통 규칙

- 파일 이름: `YYYY-MM-DD-<영문 소문자 출처>.json` (예: `2026-11-21-hana.json`, `2026-11-21-koreanair.json`). **출처(카드사·회사) 하나당 파일 하나.** 같은 날 다른 에이전트도 모았다면 9장대로 뒤에 자기 접미사를 붙입니다(`2026-11-21-hana-pickle.json`).
- `collectedAt`: 수집한 날, `collector`: 도구 이름(`ChatGPT`·`Pickle`·`Claude`).
- 금액은 **원 단위 정수**: 3천원 → `3000`, 1.5만원 → `15000`, 30만원 이상 → `300000`. 비율·마일 같은 혜택 크기는 문자열(`"10%"`, `"1.5마일"`).
- 날짜는 `YYYY-MM-DD`. 모르면 `null`, 목록이 없으면 `[]`. **추측·계산해서 채우지 않습니다.**
- 출처 주소는 **공식 도메인**만(카드사·국제브랜드·호텔 체인·항공사·면세점). 블로그·커뮤니티·비교 사이트 금지(간편결제사·발급 캐시백 공식 페이지만 예외: 네이버페이·카카오페이·토스페이·페이북, 3장 '간편결제사 카드 이벤트').
- 문장은 안내문 표기를 살리되 광고 문구(이모지, "놓치지 마세요")는 뺍니다.
- `id`: 영문 소문자·숫자·하이픈, 64자 이내. 같은 대상이면 다음 수집 때도 **같은 id**를 씁니다.

## 3. 카드사 이벤트 `card-events`

```json
{
  "type": "card-events",
  "issuer": "하나카드",
  "collectedAt": "2026-11-21",
  "collector": "ChatGPT",
  "listUrls": ["https://m.hanacard.co.kr/MPAEVT100M.web"],
  "events": [
    {
      "id": "hana-202611-aliexpress-15usd",
      "kind": "card",
      "title": "알리익스프레스 최대 $15 즉시할인",
      "summary": "최대 $15 즉시할인",
      "category": "해외/여행",
      "startsAt": "2026-11-19",
      "endsAt": "2026-12-03",
      "entryRequired": false,
      "cards": [],
      "conditions": ["알리익스프레스 앱에서 하나카드로 결제", "1인 1회"],
      "url": "https://m.hanacard.co.kr/MPAEVT100M.web",
      "cashbackAmount": null,
      "channel": "카드사 공식"
    }
  ]
}
```

| 항목 | 규칙 |
|---|---|
| `issuer` | `신한카드` `KB국민카드` `삼성카드` `현대카드` `우리카드` `하나카드` `롯데카드` `NH농협카드` `BC카드` `IBK기업은행` 중 하나 |
| `collectedAt` | 수집한 날 `YYYY-MM-DD` |
| `collector` | 수집 도구 이름 (`ChatGPT`) |
| `listUrls` | 실제로 열어 본 공식 이벤트 목록 주소 |
| `id` | `<카드사 영문>-<YYYYMM 시작월>-<영문 요약>` 소문자·숫자·하이픈. 카드사 영문: shinhan kb samsung hyundai woori hana lotte nh bc ibk |
| `kind` | `card` 카드사 이벤트 / `cashback` **새로 발급**하면 주는 캐시백·연회비 환급 |
| `title` | 카드사 제목 그대로, 60자 이내. 광고 문구(🎁, "놓치지 마세요")는 뺌 |
| `summary` | 혜택 한 줄 60자 이내. 숫자 위주: `최대 10만원 캐시백`, `해외 3% 할인`, `응모 시 추첨 100명 스타벅스` |
| `category` | `응모형` `해외/여행` `포인트/캐시백` `국세 / 지방세` `통신사 등 제휴` `기타` |
| `startsAt` / `endsAt` | `YYYY-MM-DD`. 시작일 모르면 `null`. **끝나는 날이 없는 상시 안내는 넣지 않음.** 이미 끝난 것도 넣지 않음 |
| `entryRequired` | 응모·참여 신청 버튼을 눌러야 하면 `true` |
| `cards` | 대상 카드 이름(카드사 표기 그대로). 카드사 전체 대상이면 `[]` |
| `conditions` | 받는 조건 0~6줄, 각 100자 이내. 대상·실적·지급 시기·제외만. 안내 문구 금지 |
| `url` | 이벤트 상세 주소(없으면 목록 주소). https, 공식 도메인만 |
| `cashbackAmount` | 원 단위 정수(최대 금액). 현금성이 아니면 `null` |
| `cashbackIsMaximum` | (선택) 금액이 "최대"면 `true` |
| `channel` | (선택) 발급 경로. 기본 `카드사 공식`. 플랫폼 이벤트면 `네이버페이` `카카오페이` `페이북` `토스` 등 |

**광고성 이벤트는 모으지 않음**: 카드를 써서 받는 혜택이 아니라 제휴사 상품 가입·조회·상담을 권하는 이벤트(보험 가입·보험료 조회·보장분석 상담, 대출·리볼빙·분할납부·투자·연금·노란우산 같은 금융상품, 통신·인터넷·멤버십·구독 가입, 여행사 패키지(하나투어·모두투어·노랑풍선·참좋은여행·롯데관광), 해외직구 쿠폰(알리익스프레스·테무), 가전 구독·구매, 토익·YBM 등 교육)는 Mr. Cards·Mr. Travel 화면에 아예 보이지 않습니다(`paymorevent/lib/ad-events.ts` · `tools/travel/ads.py`). 기부·운세·마케팅 수신 동의·MD 추천·라이브커머스 같은 홍보·정보성 글도 같습니다. 수집할 때는 카드 사용 혜택(캐시백·할인·적립·무이자·응모·자동납부)부터 담고, 광고성 이벤트는 **모으지 않아도 됩니다**(모아도 화면에 안 나옴). 이미 내는 보험료·요금을 카드로 **자동납부·자동이체**하는 이벤트는 광고가 아니라 생활 혜택이니 그대로 담습니다.

### 목록 대조 `listCheck` (선택, 2026-12-12 HJ "싹다 고쳐")

카드사 공식 진행 이벤트 목록을 **끝까지(모든 페이지·탭)** 열어 DB(`paymorevent/data/events.json`)와 견줬으면, 파일 맨 위에 `listCheck`를 적어 **아직 게시 중인 이벤트**와 **목록에서 내려간 이벤트**를 함께 알립니다. 새 이벤트와 기간·금액이 바뀐 이벤트는 지금처럼 `events`에 담습니다.

```json
"listCheck": {
  "complete": true,
  "stillListed": ["hana-202611-aliexpress-15usd"],
  "delisted": ["event-5b531eaa"]
}
```

| 항목 | 규칙 |
|---|---|
| `complete` | 목록 전부를 봤으면 `true`. 일부 페이지만 봤으면 `false` |
| `stillListed` | 공식 목록에 아직 있는 DB 이벤트 id. 머지 때 `verifiedAt`이 수집일로 바뀌고 '공식 목록 대조 · 계속 게시 중'이 붙음 |
| `delisted` | DB에는 진행 중인데 공식 목록에서 사라진 이벤트 id. **`complete: true`일 때만** 적음. 머지 때 `status: expired`·`delistedAt`으로 종료 처리(목록에 다시 올라오면 다음 `stillListed`로 되살아남) |

- id는 DB(`events.json`)나 inbox에 이미 있는 것만, 같은 카드사 것만 적습니다(`inbox.py validate`가 확인). 한 id를 두 칸에 함께 적지 않습니다.
- 끝나는 날이 이미 지난 이벤트는 적지 않습니다(날짜로 저절로 종료).
- 상세 주소를 열었을 때 '종료된 이벤트' 안내나 빈 화면이 뜨면 내려간 것으로 봅니다. 제목이 비슷해 헷갈리면 상세 번호(EVN_SEQ·cms_id·eventNum·bnftWebEvntCd)로 맞춥니다.
- 목록 일부만 봤거나 페이지가 안 열렸으면 `complete: false`로 `stillListed`만 적고 `delisted`는 비워 둡니다.

인정 도메인: shinhancard.com kbcard.com samsungcard.com hyundaicard.com wooricard.com hanacard.co.kr lottecard.co.kr nonghyup.com bccard.com paybooc.co.kr ibk.co.kr pay.naver.com kakaopay.com card-gorilla.com toss.im tossbank.com banksalad.com

**PLCC 제휴사 카드 페이지**(2026-12-19): 카드사 공식 사이트에 없는 **PLCC 전용** 이벤트(제휴사 앱에서만 주는 쿠폰팩·즉시할인 등)는 제휴사의 공식 카드 안내 페이지를 근거로 담습니다. 지금 인정하는 곳은 `nol.yanolja.com`(NOL 현대카드, `https://nol.yanolja.com/promotions/nol-card`)뿐이고, 늘릴 때는 `inbox.py`의 `PLCC_PARTNER_DOMAINS`와 이 줄을 함께 고칩니다. `issuer`는 발급 카드사, `cards`는 PLCC 카드 이름, `channel`은 제휴사 이름(`NOL`), `listUrls`·`url`은 그 카드 페이지. 쿠폰은 현금이 아니라 `cashbackAmount: null`이고 쿠폰 구성·금액은 `summary`·`conditions`에 적습니다. 같은 행사가 카드사 공식 페이지에도 있으면 카드사 것을 씁니다.

### 간편결제사 카드 이벤트 (네이버페이·카카오페이·토스페이) — 매일 수집

카드사 홈페이지에 없는 **간편결제사 단독 카드 이벤트**(그 간편결제사를 통해 카드를 새로 발급하면 주는 포인트·캐시백, 간편결제사에 등록한 특정 카드로 결제 시 즉시할인·청구할인·적립)도 `card-events`에 담습니다. 카드사 9곳과 같은 날 함께 모읍니다(10장 1번).

| 간편결제사 | `channel` | 공식 목록(`listUrls`) | 상세 `url` | 읽는 법 |
|---|---|---|---|---|
| 네이버페이 | `네이버페이` | https://card.pay.naver.com/home/promotion | `card.pay.naver.com/home/promotion?cardCompanyId=…&cardIssuerCode=…&promotionId=…` | 목록 페이지 `__NEXT_DATA__`의 `cardList` → 카드별 `promotionId`. 상세 페이지 `__NEXT_DATA__`의 `promotionDetail`에 `eventStart`·`eventEnd`·`benefits[]`(혜택·지급일)·`note`(대상·제외)·`products[]`(대상 카드) |
| 카카오페이 | `카카오페이` | https://card-hub.kakaopay.com/events/current/credit | 공식 목록 행사 링크의 `/events/current/credit/detail/<rewardGroupId>?cardCorp=…&from=…&to=…` 전체 | 목록 페이지 데이터의 `rewardGroupId` 목록 → 상세 페이지 데이터의 `rewardFrom`·`rewardTo`·`events[]`(혜택1~4, 대상·이용기간·지급일)·`targetCardProducts[]` |
| 토스페이 | `토스페이` | 카드사 공식 이벤트 목록(11장 표) | 카드사 이벤트 상세 | toss.im·pay.toss.im에는 카드 이벤트 공개 목록이 없고 토스 앱 안에서만 보입니다. 카드사 공식 이벤트 목록·상세에서 '토스페이' 결제 행사를 찾아 담습니다. 가맹점(쇼핑몰·여행사) 페이지에만 있는 행사는 인정 도메인이 아니라 담지 않습니다 |

- **파일 이름**: `card-events`는 파일 하나에 카드사(`issuer`) 하나라서 간편결제사×카드사로 나눕니다. `YYYY-MM-DD-<naverpay|kakaopay|tosspay>-<카드사 영문>.json`(예: `2026-11-29-naverpay-kb.json`), 에이전트 접미사는 9장대로(`…-naverpay-kb-grok.json`). 토스페이 행사를 카드사 목록에서 찾았으면 `…-tosspay-<카드사 영문>.json`.
- **`id`**: `<카드사 영문>-<YYYYMM>-<naverpay|kakaopay|tosspay>-<원문 id 끝 6자리>`(네이버 `promotionId`, 카카오 `rewardGroupId`). 다음 수집 때 같은 행사면 같은 id. 카카오페이는 목록에서 해당 행사를 직접 열어 카드사·기간이 포함된 상세 주소를 복사합니다. 행사 ID만으로 짧은 주소를 만들거나 지난달 기간을 재사용하지 않습니다.
- **`kind`·`category`**: 새로 발급해야 받는 혜택은 `cashback`·`포인트/캐시백`, 이미 가진 카드를 간편결제에 등록해 결제하는 행사는 `card`(해외면 `해외/여행`).
- **`cashbackAmount`**: 비교 화면에는 조건이 명확한 현금성 기본 캐시백 금액(원)을 우선 표시합니다. 해당 혜택 자체가 최대액이면 `cashbackIsMaximum: true`. 광고 최대액을 그대로 가져오지 말고 해외·자동납부 등 추가 혜택은 조건과 함께 별도 표시합니다. 포인트·상품권은 제목·요약에 정확한 지급 단위와 금액을 적고 현금 캐시백 필드는 `null`로 둡니다.
- **수집 범위(카드 관련만)**: 카드 발급·카드 결제·카드 등록 조건이 붙은 행사만. 간편결제 머니·포인트 충전, 계좌 결제, 송금, 대출·보험·투자 비교, 추천·인기 카드 목록, 카드 성향 테스트, 한도 조회는 넣지 않습니다. 한 행사 안의 **리볼빙 신청·유료 부가서비스(휴대폰 알림 등)·카드론 동의 보상**은 3장 광고성 기준대로 조건과 집계 금액에서 제외합니다(자동납부 신청 보상은 담음). 필수 결제 경로·최소 금액·연동 결제 제외·기존 보유 자격은 원문 상세에서 확인해 생략하지 않습니다. 기본 보상 자체에 카드론·현금서비스 이용 동의나 리볼빙·유료 부가서비스가 필수라면 해당 행사를 일반 비교에 넣지 않습니다. 별도 지급 단위나 바우처 등 필수 거래가 실적에서 제외되는 조건도 따로 적습니다.
- **공식 원문만**: 표의 공식 페이지에서 읽은 값만 씁니다. 블로그·커뮤니티·가맹점 홍보 글, 비교 사이트 요약은 근거로 쓰지 않습니다. 모르면 `null`.
- **중복 처리**: 같은 카드사 행사가 카드사 공식 목록에도 있으면 **카드사 공식 것만** 남기고 간편결제사 쪽은 뺍니다(채널 전용 금액·조건이 다르면 둘 다 담고 `channel`로 구분). 네이버페이·카카오페이에 같은 카드사 행사가 따로 걸려 있으면 금액·조건이 달라도 별개 행사로 각각 담습니다. 이미 inbox·DB에 같은 id가 있고 기간·조건·금액이 그대로면 담지 않습니다.
- 간편결제사 행사는 대부분 매월 1일 바뀝니다. 월초 첫 실행에서 새 `promotionId`·`rewardGroupId`를 확인합니다.

## 4. 호텔 체인 프로모션 `hotel-events`

```json
{
  "type": "hotel-events",
  "collectedAt": "2026-11-21",
  "collector": "ChatGPT",
  "events": [
    {
      "id": "marriott-global-bonus-2026q4",
      "program": "marriott",
      "brand": "Marriott Bonvoy",
      "title": "숙박마다 보너스 포인트",
      "benefit": "2박마다 1,000P · 최대 10,000P",
      "kind": "포인트",
      "register": true,
      "stayFrom": "2026-11-01",
      "stayTo": "2027-01-31",
      "endsAt": "2027-01-31",
      "region": "전 세계",
      "points": ["투숙 전 등록 필수", "공식 채널 예약만 인정"],
      "url": "https://www.marriott.com/ko/offers.mi"
    }
  ]
}
```

| 항목 | 규칙 |
|---|---|
| `program` | `marriott` `hilton` `ihg` `accor` `hotelux` `other`(하얏트·국내 독립 호텔) |
| `kind` | `포인트` `할인` `서울 패키지` `무료 숙박` `기타` |
| `register` | 사전 등록 필요하면 `true` |
| `stayFrom` / `stayTo` | 투숙 기간(모르면 `null`) |
| `endsAt` | 마지막 투숙일과 예약 마감 중 **늦은 날** |
| `bookBy` | (선택) 등록·예약 마감일. 투숙 기간보다 먼저 닫히면 꼭 적습니다. 화면 D-day·정렬과 여행준비 마감은 이 날이 남아 있는 동안 이 날 기준입니다 |
| `points` | 1~5줄, 각 80자 이내. 꼭 알아야 할 조건만 |
| `url` | 호텔·카드사 공식 프로모션 주소(직접 연 페이지) |

인정 도메인: **① 호텔 공식** — marriott.com hilton.com ihg.com accor.com hyatt.com hotelux.com josunhotel.com shillahotels.com lottehotel.com parnas.co.kr ambatel.com + 독립·부티크 호텔 공식 glad-hotels.com fourseasons.com banyantree.com mayfield.co.kr skyparkhotel.com ananti.kr p-city.com kensington.co.kr benikea.com hotelriviera.co.kr sonohospitality.com **② 카드사 공식 이벤트**(카드사 제휴 호텔 패키지) — shinhancard.com kbcard.com samsungcard.com hyundaicard.com wooricard.com hanacard.co.kr lottecard.co.kr nonghyup.com bccard.com paybooc.co.kr ibk.co.kr SC제일은행·iM·경남·광주·부산·수협·신협·우체국·전북·인터넷은행 도메인. 카드사 제휴 페이지는 `points`에 **대상 카드 등급·결제 조건**을 꼭 적고, `brand`는 호텔 이름으로 둡니다. 발급 이벤트 모음 사이트(네이버페이·카카오페이·카드고릴라·토스·뱅크샐러드)는 인정하지 않습니다.

## 5. 항공사·면세점·여행 이벤트 `travel-events`

카드사가 아니라 **항공사·면세점·여행 예약 사이트·공항이 직접** 여는 이벤트입니다(카드사 제휴 이벤트는 `card-events`).

```json
{
  "type": "travel-events",
  "vendorType": "airline",
  "vendor": "대한항공",
  "collectedAt": "2026-11-21",
  "collector": "ChatGPT",
  "listUrls": ["https://www.koreanair.com/..."],
  "events": [
    {
      "id": "koreanair-202611-winter-sale",
      "title": "겨울 국제선 특가",
      "summary": "동남아 왕복 최저 29만원부터",
      "startsAt": "2026-11-20",
      "endsAt": "2026-12-10",
      "conditions": ["홈페이지·앱 예약", "탑승 기간 2027.01.05~03.31"],
      "url": "https://www.koreanair.com/...",
      "cardIssuers": ["삼성카드"],
      "promoCode": "WINTER26"
    }
  ]
}
```

| 항목 | 규칙 |
|---|---|
| `vendorType` | `airline` 항공사 · `dutyfree` 면세점 · `ota` 여행 예약 사이트(트립닷컴·아고다 등) · `airport` 공항 |
| `cardIssuers` | (선택) 특정 카드사 결제 조건이 붙으면 그 카드사 |
| `promoCode` | (선택) 할인 코드 |

## 6. 국제브랜드·카드사 선택 서비스 `brand-services`

상품설명서·'국제브랜드 서비스 안내' PDF에 있는 **호텔 발레파킹, 공항 라운지, 공항 발레, 공항 커피, 리무진·철도, KTX 주차** 같은 특수 혜택입니다. 카드사 × 브랜드 × 등급(예: 삼성카드 Mastercard World)마다 **프로그램 하나**로 정리합니다.

```json
{
  "type": "brand-services",
  "issuer": "삼성카드",
  "collectedAt": "2026-11-21",
  "collector": "ChatGPT",
  "programs": [
    {
      "id": "samsung-american-express-platinum-elite",
      "queueKey": "samsung-american-express-platinum-elite",
      "brand": "American Express",
      "tier": "PLATINUM ELITE",
      "provider": "issuer_selection",
      "docTitle": "아멕스 프리미엄 서비스 이용 안내",
      "url": "https://static11.samsungcard.com/wcms/personal/files/2604_AMEX_E_004.pdf",
      "docDate": "2026-04-15",
      "validThrough": "2026-12-31",
      "cards": ["American Express® Reserve"],
      "services": [
        {
          "category": "hotel_valet",
          "title": "호텔 발렛파킹 서비스",
          "minimumSpend": 500000,
          "grace": "발급월+1개월까지 실적 무관",
          "monthlyLimit": 5,
          "quotaScope": "hotel_airport",
          "sharedWith": "인천공항 발렛파킹과 통합 월 5회",
          "freeHours": 3,
          "holderOnly": true,
          "useRequired": true,
          "hotels": [
            {"name": "그랜드 워커힐 서울", "city": "서울"},
            {"name": "JW 메리어트 호텔 서울", "city": "서울"},
            {"name": "파크 하얏트 부산", "city": "부산"}
          ],
          "hotelRules": [{"name": "JW 메리어트 호텔 서울", "receiptMin": 50000, "monthlyLimit": null, "note": null}],
          "conditions": ["객실·식음료 매장 이용(연회장 제외) 본인 방문", "당일 영수증 제시"]
        },
        {
          "category": "airport_lounge",
          "title": "공항 라운지 서비스",
          "minimumSpend": 0,
          "annualLimit": 5,
          "guestCount": 1,
          "coverage": "전 세계 PP 라운지 (본인+동반 1인)",
          "conditions": ["카드 발급 후 PP 카드 신청"]
        }
      ]
    }
  ]
}
```

| 항목 | 규칙 |
|---|---|
| `id` / `queueKey` | `<카드사 영문>-<브랜드>-<등급>` (대기열 `brandPrograms[].key`와 같게). 같은 등급인데 카드마다 조건이 다르면 뒤에 `-<카드 영문>`을 붙여 따로 |
| `provider` | `issuer_selection` 카드사가 고른 선택 서비스(발레·라운지 대부분) · `international_network` 브랜드 기본 서비스 |
| `docDate` | 안내문 기준일(여신금융협회 **심의필 날짜**, 없으면 파일명·표지 날짜). **올해·작년 문서만** 씁니다 |
| `cards` | 안내문에 적힌 **대상 카드 이름 전부**(카드사 표기 그대로) |
| `services[].category` | `hotel_valet` 호텔 발레 · `airport_valet` 공항 발레 · `airport_lounge` 공항 라운지 · `airport_coffee` 공항 커피 · `airport_limousine` 리무진·철도 · `airport_fasttrack` 패스트트랙·입국 · `airport_parking` 공항·KTX 주차 · `hotel_benefit` 호텔 객실·F&B 할인 · `dining` · `golf` · `concierge` · `insurance` · `travel_booking` · `other` |
| `minimumSpend` | 실적 조건(원). 실적 무관이면 `0`. '직전 3개월 월평균'처럼 기준이 다르면 금액은 넣고 `conditions`에 기준을 적기 |
| `dailyLimit`·`monthlyLimit`·`annualLimit`·`guestCount` | 하루·월·연 이용 횟수, 동반 인원(정수 0~999). **'이용횟수 제한 없이'면 `null`** + conditions에 적기 |
| `quotaScope` | `per_hotel` 호텔별 · `hotel_shared` 호텔 통합 · `hotel_airport` 호텔·공항 통합 · `per_service` 서비스별 · `shared_group` 기타 통합(→ `sharedWith`에 설명) |
| `hotels` | `hotel_valet`은 **필수**. 대상 호텔 **전체**(서울·지방 모두)를 안내문 표기 그대로 + `city`. 서울 호텔은 배포 때 발레파킹 화면에 자동 연결됩니다 |
| `hotelRules` | 호텔별 예외만: 영수증 최소 금액 `receiptMin`(원), 호텔별 횟수, 메모 |
| `useRequired` | `hotel_valet`: 당일 **투숙·식음료 매장 이용**이 있어야 무료면 `true`(대부분). 안내문에 **'호텔 이용과 관계없이' 등 이용 없이 무료라고 적혀 있을 때만** `false`. 모르면 `true`. 발레파킹 화면의 '조건 없이 무료만'은 `false`인 곳만 보여 줍니다 |

발레파킹(`hotel_valet`)을 `hotels/valet.json`에 넣는 규칙(`tools/data/inbox.py`의 `merge_valet`):

- **서울 호텔 이름 연결**: `hotels`의 서울 호텔 이름을 `hotels/valet.json` 호텔의 `name`·`aliases`와 맞춰 id로 바꿉니다. 안내문 표기가 목록과 다르면(예: `레스케이프 호텔` ↔ `레스케이프 서울 명동`) **호텔의 `aliases`에 그 표기를 추가**해야 연결됩니다. 못 찾은 이름·결과에서 빠진 카드 이름은 배포 로그에 남습니다.
- **같은 등급, 다른 카드 묶음**: 카드사·브랜드·등급이 같아도 안내문마다 대상 호텔이 다르면(예: KB Mastercard World `-02` BeV III 39곳 / `-05` HERITAGE Classic 13곳) **각각 따로** 남겨 카드마다 자기 안내의 호텔만 보여 줍니다.
- **같은 안내문을 다시 수집**: 같은 `id`이거나 대상 호텔·조건이 똑같은 안내문이면 한 프로그램으로 합치고, **대상 호텔이 더 많은(더 포괄적인) 안내가 남습니다**(예전에는 파일 순서상 나중에 온 좁은 안내가 넓은 안내를 덮었음). 합칠 때는 카드 목록을 이름 기준으로 합칩니다.

## 7. 상품설명서 정리 `card-terms`

카드 상품설명서(PDF)를 **카드 상세 화면과 같은 표 구조**로 옮깁니다: `구분 | 적용처 | 혜택 | 한도·조건`.

```json
{
  "type": "card-terms",
  "issuer": "신한카드",
  "collectedAt": "2026-11-21",
  "collector": "ChatGPT",
  "cards": [
    {
      "cardId": "shinhan-201509030001",
      "queueKey": "shinhan-201509030001",
      "name": "신한카드 Mr.Life",
      "cardType": "credit",
      "status": "active",
      "url": "https://www.shinhancard.com/pconts/html/card/apply/credit/1188220_2207.html",
      "termsUrl": "https://www.shinhancard.com/pconts/download/card/....pdf",
      "docDate": "2026-01-02",
      "annualFee": [{"brand": "Visa", "amount": 18000}, {"brand": "국내전용", "amount": 15000}],
      "brands": ["Visa", "국내전용"],
      "minimumSpend": 300000,
      "spendBasis": "전월 1일~말일 일시불·할부 승인 기준",
      "grace": "발급월 다음 달 말까지 실적 무관",
      "spendExclusions": ["아파트 관리비", "상품권 구매", "국세·지방세", "단기카드대출"],
      "benefitExclusions": ["무이자할부", "상품권"],
      "brandPrograms": ["shinhan-visa-platinum"],
      "benefits": [
        {
          "group": "생활",
          "label": "공과금",
          "place": "전기·가스·통신요금 자동납부",
          "value": "10%",
          "valueType": "할인",
          "minimumSpend": 300000,
          "tiers": [{"spend": 300000, "cap": 3000}, {"spend": 500000, "cap": 7000}, {"spend": 1000000, "cap": 10000}],
          "cap": null,
          "capScope": "월",
          "shared": "생활 통합 한도",
          "limits": null,
          "conditions": ["건당 1만원 이상"]
        }
      ]
    }
  ]
}
```

| 항목 | 규칙 |
|---|---|
| `cardId` | 대기열 `cards[].key`(=카드 DB id, 롯데카드처럼 대문자 상품 코드도 그대로: `lotte-P15667-A15667`). 새 카드면 `null`. 이름이 같은 발급 버전이 여럿이면(예: Trip to 로카 5종) 반드시 적습니다 — 합칠 때 이름+`cardId`로 나눕니다 |
| `annualFee` | 브랜드별 연회비(원). 가족카드·VIP 등은 넣지 않음 |
| `docDate` | 여신금융협회 심의필 날짜(올해·작년). 하나카드처럼 상세 페이지가 해마다 **준법심의**(예: 준법심의 A-26-0416, 2026.02.12)를 다시 받고 여신협회 심의필은 그보다 오래됐으면, 그 페이지 내용을 옮길 때 준법심의 날짜를 씁니다(2026-11-28 Claude 판단, HJ 확인 전) |
| `spendExclusions` / `benefitExclusions` | 안내문의 '실적 제외'·'혜택 제외'를 **항목 하나씩** 쪼갬(각 60자 이내). 마일리지·포인트 **적립받은 이용금액**이 실적에서 빠진다고 적혀 있으면 그 문장을 그대로 한 항목으로 넣습니다(예: `마일리지 적립 대상 이용금액`, `MAX 적립 #1~2 대상 가맹점 이용금액`). 없으면 넣지 않습니다 — 계산이 이 목록으로 마일리지 적립 결제를 실적에 넣을지 정합니다(14장 '둘째 달 기준'). |
| `spendBasis` (혜택받은 결제, 2026-12-12) | 원문에 **할인·적립받은 결제가 전월실적에 들어가는지** 문장이 있으면 그대로 적습니다(예: `전월 1일~말일 이용액(혜택 적용 결제 포함)`). 빠진다는 문장이면 `spendExclusions`에 항목으로 넣습니다. 둘이 서로 어긋나게 적지 마세요 — 계산은 기본값(빠짐)으로 두고 전수검사 A17이 '포함' 문구를 찾아 `benefitSpendIncluded` 후보로 올립니다(14장 '둘째 달 기준'). 원문에 아무 말이 없으면 적지 않습니다 |
| 해외 수수료 줄 (2026-12-12) | 해외 결제 수수료 면제·할인 줄은 `label`에 `해외 결제 수수료`, `value`에 면제하는 비율(`1.2%` 또는 `면제`), `conditions`에 **구성**(`국제브랜드 수수료 1% + 해외서비스 수수료 0.2% 면제`)·결제 조건(외화 충전·통화 제한)·건당 정액(US$0.5) 면제를 적습니다. ATM 인출·환전·송금 수수료는 줄을 나눕니다. 해외 이용이 실적에서 빠지면 `spendExclusions`에 `해외 이용 건`을 넣습니다 |
| `benefits[]` | 상품설명서 혜택 표의 **한 줄 = 한 개**. 같은 혜택이 가맹점마다 율이 다르면 줄을 나눔 |
| `label` | 구분 칸: 짧은 이름(커피·대중교통·해외·주유) |
| `place` | 적용처: 가맹점·업종 목록(안내문 표기) |
| `value` / `valueType` | `"10%"`·`"1,000원"`·`"리터당 60원"`·`"1.5마일"` / `할인`·`적립`·`캐시백`·`무료`·`면제`·`제공` |
| `tiers` | 실적 구간별 한도. 30만원 이상 3천원 → `{"spend": 300000, "cap": 3000}` |
| `cap` / `capScope` | 구간 없이 한 가지 한도면 `cap`(원) + `월`·`연`·`일`·`건` |
| `perPaymentCap` | (선택) **건당 할인·적립 한도**(원). '건당 3,300원'·'1회 최대 5천원'처럼 원문에 금액이 있을 때만. 계산기가 한 건 결제에 그대로 겁니다 |
| `perPaymentSpendCap` | (선택) **1회 이용금액 한도**(원). '1회 이용금액 10만원 한도' → `100000`. 계산기는 `min(결제금액, 이 금액) × 요율`로 계산합니다 |
| `merchants` | (선택) 적용처가 업종이 아니라 **정해진 가맹점만**일 때 그 이름 배열(`["스타벅스", "투썸플레이스"]`). 업종 전체(음식점 업종·편의점 업종)면 생략. 계산기는 이 줄을 업종 일반 순위에서 빼고 '특정 가맹점' 목록에 둡니다 |
| `shared` | '통합 한도'로 묶인 혜택들은 **같은 이름**으로 |
| `sharedCap` / `sharedTiers` | 해당 묶음의 **월 합산 한도**만 입력. 고정액은 원 단위 정수, 구간별은 `[{spend, cap}]`. 동일 그룹에서 둘을 혼용하거나 금액을 다르게 기록하지 않습니다. `cap`·`tiers`는 혜택 자체의 한도이며, 영화 3천원 같은 건당 할인액으로 그룹 한도를 만들지 않습니다. 원문에서 그룹 금액을 확인하지 못하면 자동 계산 보류. |
| `brandPrograms` | 이 카드에 붙는 `brand-services` 프로그램 id(호텔 발레·라운지 등은 거기에) |
| `issueTarget` | (선택, 카드 단위) **발급 대상이 정해진 카드**만: `"국제학생증 소지자"`·`"용인시 거주자"`·`"개인사업자"`(40자 이내). 계산기 일반 순위에서 빠집니다. 누구나 발급받으면 생략 |
| `status` / `discontinuedAt` / `discontinuationSourceUrl` | `discontinued`는 **신규 발급이 실제로 끝난** 기존 카드만. 정확한 `cardId`와 시행을 명시하는 발급사 공식 상세 공지 주소가 필수입니다. 명시된 시행일만 `YYYY-MM-DD`로 기록하고, 종료 사실만 확인되면 날짜는 `null` 또는 생략합니다. 시행 전 공지는 8장 대기열에만 둡니다. |

**화면에 쓰이는 조건** (배포 때 `paymorevent/scripts/card-terms.mjs`가 카드 상세에 붙임, 로그에 붙인 수·안 붙인 카드가 나옴)
- `name`·`cardType`이 카드 DB(`cardId`) 카드와 같아야 붙습니다(카드사명·괄호·'카드'는 빼고 비교). 다른 카드를 적었으면 통째로 안 씁니다.
- **혜택 줄에는 실제 업종·가맹점을 적습니다(2026-11-28 규칙).** `label`은 구분 칸(커피·국내형 백화점·공항 라운지), `place`는 적용처(가맹점·업종 이름). "선택 옵션 대상 업종"·"… 자세히보기"·"대상 업종"처럼 **읽어서 무엇을 받는지 알 수 없는 줄은 넣지 마세요.** 선택형 카드는 옵션별로 줄을 나누고(예: 앤마일리지 해외형 1줄 + 국내형 백화점·주유·커피·편의점·택시 5줄), 통합 한도는 `shared`에 같은 이름으로 적어 한 칸으로 합칩니다. 서비스(라운지·발렛·커피)는 `value` "무료", `limits`에 "전월 30만원 이상 · 월 1회"처럼 조건을 적습니다.
- **`cardType`은 카드 DB(`type`)와 같아야 합니다.** 다르면 정리본이 카드 상세에 통째로 붙지 않습니다(빌드 로그 "이름·신용/체크가 달라 안 붙인 정리본"). 원문이 "가족 신용카드"처럼 종류를 밝히면 그 표기를 따르고, 카드 DB가 틀렸으면 카드 DB를 고칩니다(2026-12-03 `nh-90010575` zgm 스스로카드).
- **선불카드(핀테크 충전식, 2026-12-11)**: 카드 DB `type`이 `prepaid`인 카드는 `issuer`를 회사 이름(`KG파이낸셜`·`NHN페이코`·`네이버페이`·`코나카드`·`트래블월렛`·`한패스`)으로, `cardType`을 `prepaid`로 적습니다. 출처는 그 회사 공식 도메인(`mobilcard.co.kr`·`payco.com`·`navercorp.com`·`konacard.co.kr`·`travel-wallet.com`·`hanpass.com`)의 상품 페이지·상품설명서이고, 공개 상품 페이지가 없으면 회사 공식 보도자료를 쓰되 `unverified`에 그렇다고 적습니다. 심의필이 없으면 `docDate`는 확인일(보도자료면 발표일)로 두고 `unverified`에 적습니다. "한도 없이"·"무제한"이 원문에 있을 때만 `limits`에 "한도 없음"을 씁니다(`inbox.py`의 `PREPAID_ISSUERS`·`PREPAID_DOMAINS`).
- **`minimumSpend`는 카드 전체의 전월실적입니다.** 부가 서비스 일부만 조건이 있으면(예: 공항 라운지 전월 30만원) `0`으로 두고 그 줄의 `limits`·`conditions`에 적으세요. 카드 전체가 무실적이면 `0` — 그래야 화면의 '결제별 인정'이 `?` 대신 ✓(실적을 따지지 않음)로 나옵니다. 주요 할인이 실적 조건이고 기본 요율만 실적 무관인 카드는 아래 '정밀 칸 작성 예시' 6번을 따릅니다.
- **전월실적**·**실적 제외**·**혜택 제외**는 정리본 값을 씁니다. 단, 카드 `minimumSpend`가 `0`인데 카드 DB 혜택에 실적 조건이 있으면 0은 버립니다 — '공통 기준 참조'처럼 실적이 다른 곳에 적혀 있으면 그 금액을 찾아 적으세요(모르면 `null`).
- **혜택 표**는 정리본이 카드 DB 혜택을 60% 넘게 담고 있거나 두 배 넘게 자세할 때만 정리본으로 바꿉니다. 상품설명서 혜택 표를 **빠짐없이** 옮겨야 화면에 쓰입니다(일부만 옮기면 기존 표 유지).
- 칸에는 `limits`와 30자 이하 조건 2개까지, 나머지 조건은 원문의 '혜택 조건'에 접어 둡니다. `shared`가 같은 줄은 한도 칸을 세로로 합칩니다.
- **정액·입장형 혜택도 표에는 원문 그대로 옮깁니다(2026-12-01 Ahn 결정).** 아웃백·VIPS 등 패밀리레스토랑, 영화관, 놀이공원·아쿠아리움·전시 입장, 무료·동반 1인, 연 n회 바우처 같은 줄도 빼지 말고 `value`(예: `"7,000원"`·`"무료"`)·`limits`(건당·월/연 횟수)를 원문대로 적습니다. 피킹률에서 빼는 일은 계산 단계가 하고(14장 '정액·입장형 혜택 제외'), 카드 상세 혜택 표에는 '피킹률 제외' 표시가 붙습니다. 수집 단계에서 이런 혜택을 `%` 요율이나 배분 계획으로 바꾸지 마세요.
- **`cap`·`capScope`에는 혜택(할인·적립) 한도만 적습니다(2026-12-01 Pickle, Ahn 지적).** '1회 이용금액 2만원 한도'·'건당 10만원까지'·'1회 주유매출 10만원까지'처럼 **결제금액(이용금액) 한도**는 `limits`·`conditions`에 원문대로 적고 `cap`에는 **그 금액에 요율을 곱한 혜택 한도**를 적습니다(10%×2만원 → `cap` 2,000원). '지난달 쇼핑업종 이용금액의 5%'처럼 **금액이 정해지지 않은 월 한도**는 `cap: null`·`capScope: "월"`로 두고 `limits`에 식을 적습니다. `capScope: "건"`은 **건당 혜택 한도가 실제로 있을 때만** 씁니다 — 아니면 화면 한도 칸이 '건당 2만원'처럼 약관에 없는 한도를 보여 줍니다(올마이쇼핑 카드 (해외) 사례). 고친 뒤 전수 검사 **A15**가 0건인지 확인하세요.
- **한도 칸을 비우거나 자리표시로 두지 않습니다(2026-12-11 전수검사).** 월 한도가 없고 '월 2회'처럼 횟수만 있는 줄은 원문의 1회 이용금액 상한('1회 1만원 한도')이나 건당 최소 결제('건당 1만원 이상')를 `limits`·`conditions`에 그대로 적습니다 — 변환기는 이 값×요율×횟수로 월 한도를 만들고, 둘 다 없으면 계산에서 뺍니다. '상세 실적·한도는 상품설명서 기준'·'카드사 홈페이지 참조' 같은 **자리표시 문구는 한도가 아닙니다.** 원문에서 실제 금액(통합 월 1만~3만원 등)을 찾아 `cap`·`tiers`·`sharedTiers`에 적고, 못 찾으면 `cap: null`·`capScope: "월"`로 두어 계산 보류되게 하세요. 한도가 정말 없을 때만 `limits`에 '한도 없음'을 씁니다. 변환기(`terms_to_plans.py`)는 조건·한도에 '상품설명서 기준(참조·확인)'만 적힌 줄을 `capScope`와 상관없이 계산에서 빼고 계획 `notes`에 이유를 남깁니다(#864).
- **계산기 정확도 칸(2026-12-11 HJ 요청).** 카드 계산기는 상품설명서 값으로 '어느 카드가 가장 유리한지'를 계산합니다. 빌드 때 `paymorevent/scripts/rule-terms.mjs`가 혜택 줄을 계산 규칙에 맞춰 `perPaymentCap`·`perPaymentSpendCap`·`merchants`·`issueTarget`을 붙입니다. 칸이 비어 있으면 `limits`·`conditions`·`place` 원문에서 읽고(건당 N원, 1회 이용금액 N원, 가맹점 이름 나열), 못 읽으면 비워 둡니다 — **값을 짐작해 적지 마세요.** 정리본 줄과 맞추지 못한 기계 변환 규칙은 계산기에 '건당 조건 확인 필요'로 표시됩니다. 맞출 때는 이름·그룹이 그대로 같은 줄을 먼저 찾고, 못 찾으면 이름 끝의 '5%' 같은 비율 표기를 떼고 정리본의 이름 → 그룹 → 적용처 순으로 다시 찾습니다. 후보가 여럿이면 비율이 같은 줄 하나일 때만 맞춥니다(2026-12-12). 현황은 `node --experimental-strip-types paymorevent/scripts/calc-coverage.mjs`로 봅니다. 배분 계획을 손으로 적을 때 규칙별 한도가 따로 없고 **통합 한도만** 있으면 `monthlyCap: null` + `groupIds`로 그룹에 묶으면 됩니다 — 계산기가 그룹 한도를 상한으로 쓰고 같은 그룹끼리 나눠 씁니다(2026-12-12). 그룹에도 안 묶이고 한도도 '한도 없음'도 없는 규칙은 계산에서 빠집니다('한도미상').
- **정밀 칸(2026-12-11 HJ 요청, 상품안내장·브랜드서비스 안내장 기반).** 모두 선택 칸이고 `tools/data/inbox.py`가 형식을 검사합니다. 원문(안내장·발급사 공식 페이지)에 적힌 것만 적고, 못 찾은 값은 비우고 `unverified`에 이유를 적습니다.
  - 카드 단위: `spendInclusions`(전월실적에 **포함**되는 이용, 문자열 배열) · `benefitInclusions`(혜택 대상에 **포함**되는 이용) · `vouchers`(바우처 지급 카드만: `[{name, value, minimumSpend?, spendPeriod?, spendInclusions?, spendExclusions?, conditions?, source?}]`) · `sources`(근거 파일·쪽: `[{fileId?, file?, page?, docDate?}]`) · `variantGroup`(이름·브랜드·디자인만 다른 같은 상품 묶음 이름) · `unverified`(확인 못 한 값과 이유, 문자열 배열).
  - 혜택 줄: `annualCap`(연 한도, 원 — 월 한도 없이 이것만 있으면 계산기는 월 혜택으로 보지 않음, 14장) · `minPayment`(건당 최소 결제금액, 원) · `countLimit`·`countScope`(횟수 한도, 예: 월 2회 → `2`·`"월"`; 범위 `일·주·월·분기·반기·연·건`) · `spendCounted`(이 혜택 받은 결제가 전월실적에 들어가는지 true/false, 원문에 있을 때만) · `source`(그 줄의 근거 쪽).
  - 같은 상품을 이름·브랜드·디자인만 바꿔 낸 카드는 한 번만 조사하고 `variantGroup`으로 묶어 카드마다 같은 값을 씁니다. 작업 목록·매핑 현황은 프로젝트 폴더 `card-db/`(인벤토리·그룹 JSON·`EXTRACT-SPEC.md`)에 있습니다.
- **정밀 칸 작성 예시와 지킬 것(2026-12-11 Claude, 안내장 123장·감사 지적 정리에서 확인).** 아래 예시는 `samsung-aap1653` 다이소 삼성카드(공식 페이지 혜택 7개)를 줄인 것입니다. 전체는 `data/inbox/card-terms/2026-12-11-samsung-claude-daiso.json`.

  ```json
  {
    "cardId": "samsung-aap1653", "queueKey": "samsung-aap1653", "name": "다이소 삼성카드", "cardType": "credit",
    "minimumSpend": 300000,
    "spendBasis": "전월 1일~말일 일시불·할부. 30만원은 다이소 정액·커피·배달앱 조건, 0.5%·1% 혜택은 실적 무관",
    "grace": "발급월+1개월까지는 전월 30만원 미만이어도 30만~60만원 구간 혜택 제공(60만원 이상이면 해당 구간)",
    "benefits": [
      {"label": "다이소 매장", "place": "다이소 매장", "value": "2,000~4,000원", "valueType": "할인",
       "minimumSpend": 300000, "tiers": [{"spend": 300000, "cap": 15000}, {"spend": 600000, "cap": 20000}],
       "cap": null, "capScope": "월", "perPaymentCap": 4000, "minPayment": 10000, "countLimit": 5, "countScope": "월",
       "limits": "건별 1만원 이상, 일 1회·월 5회",
       "conditions": ["전월 30만원 이상: 건별 1만원 이상 2,000원, 2만원 이상 3,000원",
                      "전월 60만원 이상: 건별 1만원 이상 3,000원, 2만원 이상 4,000원"]},
      {"label": "커피전문점", "place": "커피전문점", "value": "2,000원", "valueType": "할인", "minimumSpend": 300000,
       "minPayment": 10000, "countLimit": 5, "countScope": "월",
       "shared": "커피·배달앱 통합 일 1회·월 5회", "sharedCap": 10000,
       "merchants": ["스타벅스", "이디야커피", "투썸플레이스"]},
      {"label": "배달앱", "place": "배달앱 공식 홈페이지·앱", "value": "2,000원", "valueType": "할인", "minimumSpend": 300000,
       "minPayment": 20000, "countLimit": 5, "countScope": "월",
       "shared": "커피·배달앱 통합 일 1회·월 5회", "sharedCap": 10000,
       "merchants": ["배달의민족", "요기요", "쿠팡이츠"]},
      {"label": "편의점", "place": "편의점", "value": "1%", "valueType": "할인", "minimumSpend": 0,
       "cap": null, "capScope": null, "limits": "전월 실적·할인한도 없음", "merchants": ["CU", "GS25", "세븐일레븐", "이마트24"]}
    ],
    "sources": [{"file": "삼성카드 상품 페이지 code=AAP1653 카드 서비스 상세 7개 (2026-12-11 확인, 심의필 제2026-C1h-15171호)", "docDate": "2026-10-02"}],
    "unverified": ["다이소 정액 할인 월 한도는 건당 최대액×월 5회로 계산한 값, 공식 표기는 횟수 제한만 있음"]
  }
  ```

  1. **혜택 개수를 원문과 맞춥니다.** 공식 페이지의 혜택 버튼·안내장 혜택 표가 7개면 정리본도 7개 영역이 있어야 합니다. 일부만 옮기면 계산기 순위가 틀립니다(다이소 삼성카드는 3개만 있었음).
  2. **한 영역은 한 줄.** 같은 영역 한도를 쓰는 가맹점을 여러 줄로 나누면 줄마다 한도가 한 번씩 더해집니다(국민행복S2 쇼핑 3줄 → 한도 3배). 가맹점은 `merchants`에 모으고, 영역 한도는 `tiers`·`cap`에 한 번만 적습니다. 한도 없는 1% 같은 업종별 요율은 업종마다 줄을 나눠도 됩니다.
  3. **건당 정액은 `tiers.cap`이 아닙니다.** '건별 1만원 이상 2천원·월 5회'면 `perPaymentCap`(건당 최대 할인액)·`minPayment`(건당 최소 결제)·`countLimit`·`countScope`에 나누고, `tiers`·`cap`에는 **월** 한도(건당 최대액 × 월 횟수)를 적은 뒤 `unverified`에 계산한 값이라고 남깁니다. 건당 금액을 그대로 `tiers.cap`에 넣으면 월 한도가 5분의 1로 줄어듭니다.
  4. **여러 영역이 횟수를 함께 쓰면 `shared`.** '커피·배달 통합 월 5회'처럼 횟수만 통합이면 같은 `shared` 이름과 `sharedCap`(건당 금액 × 통합 횟수)을 두 줄에 똑같이 적습니다. 금액이 줄마다 다르면 `sharedCap`을 정할 수 없으니 비우고 `unverified`에 적습니다.
  5. **1회 이용금액 한도는 `perPaymentSpendCap`.** '결제 건당 5만원까지 할인 대상'(국민행복S2) → `perPaymentSpendCap: 50000`. 건당 할인액 한도 `perPaymentCap`과 섞지 않습니다.
  6. **카드 `minimumSpend`.** 주요 금액 혜택(정액·영역 할인)이 30만원 조건이고 0.5%·1% 같은 기본 요율만 실적 무관이면, 카드는 `300000`, 실적 무관 줄은 `minimumSpend: 0`으로 두고 `spendBasis`에 둘을 나눠 적습니다. 카드를 `0`으로 두면 `terms_to_plans.py`가 '무실적 기본과 조건부 혜택 구분 검수'로 카드 전체를 건너뜁니다(사례: 우리 카드의정석2 원더라이프, 기본 1% 무실적·영역 1.5%·2.5%는 전월 50만원). 라운지처럼 **부가 서비스만** 조건이 있으면 위 규칙대로 카드 `0`입니다.
  7. **`valueType`은 원문 표현대로.** 체크카드가 '캐시백'으로 주면 `캐시백`, 청구할인이면 `할인`. 허용 값은 `할인`·`적립`·`캐시백`·`무료`·`면제`·`제공`뿐입니다(`포인트`·`무이자`는 검사에서 떨어짐 — 포인트는 `적립`, 무이자는 `제공`).
  8. **근거 남기기.** 안내장 PDF면 `sources`에 `fileId`·`file`·`page`, 공식 상품 페이지면 `file`에 '발급사 상품 페이지 코드·확인일·심의필 번호'를 적고 `docDate`는 심의필 시작일. 상품 페이지와 안내장이 다르면 심의필이 최신인 쪽을 쓰고 다른 쪽 값은 `unverified`에 남깁니다.
  9. **글자 수 한도**(`inbox.py validate`): `label` 20자, `place` 120자, `limits`·`shared` 40자, `spendBasis` 100자, `conditions` 6개·각 100자, `merchants` 30개·각 30자.
  10. **고친 뒤**: `python3 tools/data/inbox.py validate` → `merge` → 고친 카드만 `terms_to_plans.py` 결과를 끼워 넣기(전체 재생성 금지, 아래 14장 '배분 계획 자동 변환') → `python3 tools/data/picking_audit.py --card <id>`로 계산 확인, 전수 검사에서 새 A1·A2·A3가 없고 A8·A9·A10·A11·A15·A16이 0인지 봅니다.
- **출처 표시(2026-12-11 HJ 요청).** 카드 상세 머리에 이 카드를 무엇으로 채웠는지 작은 글씨로 보여 줍니다: **'상품설명서 원본 확인 · 날짜'**(HJ가 드라이브에 모은 상품안내장·상품설명서 원본으로 채운 카드) 또는 **'공식 페이지 기준 · 날짜'**(원본 없이 발급사 공식 상품 페이지·공개 상품설명서 링크만 읽고 채운 카드). 빌드 때 `paymorevent/scripts/card-terms.mjs`의 `dataSource`가 정하고, 날짜는 정리본 `collectedAt`(없으면 카드 DB `verifiedAt`)입니다.
  - 원본(드라이브 안내장)으로 채웠으면 `sources`에 `fileId`·`file`·`page`를 적습니다 → '상품설명서 원본 확인'.
  - 공식 페이지만 읽었으면 `sources`에 `fileId`를 넣지 말고 `url`(상품 페이지)·`termsUrl`(공개 상품설명서가 있으면)과 `collectedAt`(확인일)을 **반드시** 채웁니다 → '공식 페이지 기준'. 원본 PDF를 내려받지 않습니다(2026-12-11 HJ 결정 1번).
  - 드라이브에 원본이 있는 카드 목록은 `paymorevent/data/guide-archive.json`(카드 id만, 파일 이름·id는 넣지 않음)이고 `python3 tools/data/guide_archive.py <coverage.csv>`로 다시 만듭니다. 원본이 새로 생긴 카드는 이 목록에 넣어야 표시가 바뀝니다.
- 이 정리본에서 **피킹률 요율 모델**을 기계 변환하는 기준·검수 방법은 14장에 있습니다(`tools/data/terms_to_rules.py`·`picking_audit.py`). 정리본을 고치면 다음 배포에서 변환 결과도 `terms-rules.json.gz`로 다시 만들 수 있습니다.

## 8. 신상품·단종 알림 `card-products` (검토 대기열)

```json
{
  "type": "card-products",
  "issuer": "삼성카드",
  "collectedAt": "2026-11-21",
  "collector": "ChatGPT",
  "changes": [
    {
      "change": "new",
      "name": "삼성카드 taptap O2",
      "cardType": "credit",
      "url": "https://www.samsungcard.com/...",
      "annualFee": "국내 1만원 · 해외겸용 1만원",
      "minimumSpend": 300000,
      "benefits": [
        {"title": "커피 50% 할인", "detail": "스타벅스 50% 결제일할인, 월 1만원 한도", "rate": "50%", "cap": "월 1만원", "minimumSpend": 300000}
      ]
    }
  ]
}
```

- `change`: `new` 신상품 / `changed` 혜택·연회비 변경 / `discontinued` 발급 중단
- `changed`·`discontinued`는 `cardId`(`paymorevent/data/catalog-snapshot.json`의 `id`) 필수
- `discontinued`에는 **신규 발급** 중단을 명시한 발급사 공식 상세 공지 `url`과, 문서에 시행일이 있으면 선택 필드 `discontinuedAt: "YYYY-MM-DD"`를 기록합니다. 날짜가 없는 확정 중단은 `null` 또는 생략. 공고일·수집일·마지막 신청일·기존 카드 유효기간을 대신 적거나 추정하지 않습니다. 마지막 신청일과 신규 발급 중단일이 다르면 날짜 필드는 **신규 발급 시행일**만 쓰고 신청일은 `note`에 구분합니다.
- 갱신·추가·분실/훼손 재발급 가능 여부는 신규 신청/발급과 다르므로 공지대로 `note`에 따로 남깁니다. 일시 접수 중지·판매 페이지 미노출·신규 발급 자체의 중단 여부 불명은 `discontinued`로 추정하지 않습니다. 특정 국제 브랜드·채널·신용/체크·버전만 해당되면 그 범위와 정확한 별도 카드 ID에만 사용하고, 별도 ID가 없으면 카드 전체에 적용하지 않습니다.
- 예정된 시행일도 검토 대기열에는 남길 수 있지만, 시행 전에는 화면에 **발급 중단**으로 표시하지 않습니다. 검토 후 확정된 상태의 수기 반영은 `paymorevent/data/verified-issuance-status.json`에서 정확한 카드 ID·이름·종류·발급사에 맞춰 할 수 있습니다. 여기에도 시행일과 공식 상세 공지 근거가 필요하며, 날짜만 모르는 확정 중단은 `null`입니다.

- 공식 근거로 인정하는 것: 발급사 공지(공지사항·상품공시실의 판매 중단 안내) 또는 그 카드의 **공식 상품 페이지**가 카드 전체의 신규 발급(신청)이 끝났다고 적은 문구(예: 신한 '해당카드는 신규발급 및 유효기간 연장이 중단되었으니', 농협 '2025년 4월 2일부터 아시아나클럽 카드 신청이 불가합니다'). 상품 페이지에 날짜가 있으면 그 날짜, 없으면 `null`. 마일리지·브랜드 등 **한 가지 선택지만** 끝났다는 문구(예: 아시아나 적립형만 중단, 스카이패스형은 발급)는 카드 전체 단종이 아닙니다.
- 화면 처리(2026-12-17): 단종 카드(`discontinuedAt`가 있으면 날짜가 `null`이어도)는 ① Mr. Cards 기본 목록·추천순에서 빠지고 이름 검색이나 '내 지갑 카드만'으로만 보이며, 어떤 정렬에서든 맨 뒤에 둡니다(`components/catalog.tsx`). ② 결제처별 카드 찾기(`lib/payment.ts`)도 내 지갑으로 볼 때만 둡니다. ③ 결제 순위·카드 조합(`lib/spend-engine.ts`)·계산 범위 통계(`scripts/calc-coverage.mjs`)·발급 지원금 배지(`scripts/issuance-badges.mjs`)에서 뺍니다. 판정은 항상 `discontinuedAt !== undefined`(`lib/recommend-order.ts`의 `isDiscontinued`)로 하고, `if (card.discontinuedAt)`처럼 참·거짓으로 보지 않습니다(날짜 미상 `null`이 빠져나감). 상세 페이지는 그대로 열리고 `단종` 표시가 붙습니다. ④ AI 상담 데이터(`tools/ai/cards_compact.py` → `paymorevent/public/ai/`)는 같은 기준(`verified-issuance-status.json`, 같은 상품명·종류·발급사, 공식 도메인 근거, 시행일이 지났거나 날짜 미상)으로 `discontinued: true`와 `discontinuedAt`을 붙여 `cards.json`·발급사별 파일의 맨 뒤에 둡니다. 보유 카드 이름 검색과 계산용으로만 남기고, 프롬프트 요약(`digest.txt`)·여행 해외결제 추천 카드에서는 뺍니다. `cards.json`의 `active`가 사이트 기본 목록에 뜨는 비단종 카드 수입니다. 시행일이 미래인 공지는 그날 이후 빌드부터 반영됩니다(2026-12-18).

- 새 날짜 필드를 넣어도 사이트에 바로 반영되지 않습니다. 쌓인 대기열은 사람이 "카드 상품 대기열 반영해 줘"라고 요청할 때 카드 DB에 넣습니다.

## 9. 멀티 에이전트(ChatGPT · Pickle · Claude) 중복 방지 및 조율 규칙

같은 대기열을 여러 에이전트(ChatGPT 예약 작업 · Pickle · Claude)가 번갈아 가며 모읍니다. 같은 항목을 두 번 모으면 시간과 레코드를 버리고, 같은 이름의 파일이 겹치면 PR이 충돌합니다. **작업을 시작하기 전에 아래 넷을 확인하고, 겹치지 않는 항목만 고릅니다.**

1. **대기열** `data/collect-queue.json` — `status`가 `todo`인 것만 고릅니다. `done`은 수집 완료, `valet-only`는 발레파킹만 넣어 둔 프로그램(라운지·공항 서비스가 남음)입니다. 파일 맨 위 `lastCollected`(종류별 최근 수집일)와 `nextStart`(종류별 다음 시작 key)에서 이어서 시작합니다. `eventSources`마다 붙은 `lastCollected`는 그 출처를 마지막으로 모은 날입니다(수집 파일 `listUrls`의 공식 도메인 기준, 호텔은 이벤트 `url`, `null`이면 아직 한 번도 안 모음) — 오래된 출처부터 챙기세요.
2. **받은편지함** `data/inbox/**` — 파일 이름과 그 안의 `queueKey`·`cardId`·`id`를 모두 봅니다. 대기열이 낡았을 수 있으므로(자동 갱신이 아직 안 돌았거나 실패) 대기열에 `todo`로 남아 있어도 inbox에 key가 있으면 이미 한 항목입니다.
3. **열린 PR** — `gh pr list --state open --json number,title,headRefName,files`로 다른 에이전트가 지금 올려 둔 PR이 건드리는 파일 이름과 key를 봅니다. `gh pr`이 안 되는 환경(GraphQL 차단)은 REST로: `gh api "repos/uio412-source/my-website/pulls?state=open&per_page=100" --jq '.[] | "\(.number) \(.head.ref) \(.title)"'`, 파일은 `gh api repos/uio412-source/my-website/pulls/<번호>/files --jq '.[].filename'`. 그 PR이 다루는 항목은 이번에 빼고, 머지된 뒤 다음 실행에서 이어 갑니다.
4. **공용 현황판** `docs/agent-sync.md` · `data/agent-status.json` — 3장(잠금·열린 PR·다음 시작점)과 4장(실패·보류 로그)을 봅니다. 내가 하려는 항목이 4장에 `open`으로 있으면 같은 방법을 다시 시도하지 말고 거기 적힌 재시도 방법부터 씁니다.
5. **피킹률 검수** — 카드 혜택·요율을 넣거나 고치는 작업이면 `python3 tools/data/picking_audit.py`로 전수 검사합니다. **0건 유지** 항목(A2·A4·A8·A9·A10·A11·A15·A16·C1·C2)이 늘었으면 고치고, A1·A3에 새 카드가 생겼으면 이유를 적습니다(14장 '검수 항목').

- 고르지 않고 건너뛴 항목은 PR 본문 '건너뜀'·'다음 시작점'에 대기열 key로 적습니다. 같은 곳에서 같은 실패(로그인 필요·스크립트로만 그려짐 등)를 다음 에이전트가 반복하지 않습니다.
- 수집한 항목은 `card-terms`의 `cardId`·`queueKey`, `brand-services`의 `queueKey`에 **대기열 key 그대로** 적습니다. 빠뜨리면 수집했는데도 대기열에 `todo`로 남아 다음 실행에서 또 모읍니다(검사 로그에 `안내:` 줄로 나옵니다).

### 에이전트별 파일·브랜치 이름

**Mr. Deal(핫딜·온누리·브랜드·상품권 일정 포함)은 2026-12-02 Ahn 결정으로 전체 폐지. 관련 수집·게시를 하지 않는다.** 어느 에이전트도 `data/inbox/hot-deals/`나 Mr. Deal 관련 수집·게시 PR을 올리지 않습니다.


| 에이전트 | 브랜치 | 파일 이름 |
|---|---|---|
| ChatGPT 예약 작업 | `ai/chatgpt/data-YYYY-MM-DD` | `YYYY-MM-DD-<출처>.json` |
| Pickle | `ai/chatgpt/data-YYYY-MM-DD-pickle`, 같은 날 두 번째부터 `-pickle2`·`-pickle3` | `YYYY-MM-DD-<출처>-pickle.json`, `…-pickle2.json` |
| Grok | 수집 `ai/chatgpt/data-YYYY-MM-DD-grok`, 같은 날 두 번째부터 `-grok2`·`-grok3` · 코드·문서·검수 `ai/grok/<작업내용>` | `YYYY-MM-DD-<출처>-grok.json`, `…-grok2.json` |
| Claude·그 밖의 에이전트 | 수집 `ai/chatgpt/data-YYYY-MM-DD-<에이전트>`(예: `-claude`), 같은 날 두 번째부터 `-claude2` · 코드·문서·검수 `ai/<에이전트>/<작업내용>` | `YYYY-MM-DD-<출처>-<에이전트>.json` |

- **수집 PR 브랜치는 에이전트가 누구든 `ai/chatgpt/data-`로 시작합니다**(자동 머지 워크플로가 이 접두사만 봅니다, `tools/data/automerge.py` `BRANCH_PREFIXES`). 예전 규칙대로 `ai/claude/data-…`로 올린 수집 PR #277(11-28)·#795(12-05)는 자동 머지 대상이 아니라 몇 주째 열려 있었습니다(2026-12-12 확인).
- **Pickle은 브랜치·파일 이름에 반드시 `-pickle`을 붙이고, 다른 에이전트는 `-pickle`을 쓰지 않습니다.** 같은 날 같은 출처를 둘이 함께 모아도 파일이 겹치지 않습니다.
- 접미사는 영문 소문자·숫자·하이픈만 씁니다(파일 이름 `YYYY-MM-DD-<영문 소문자 출처>.json`).
- Pickle도 브랜치를 `ai/chatgpt/data-`로 시작하게 해 자동 머지 대상이 되게 하되, **커밋을 다 올린 뒤에 PR을 엽니다**(자동 머지는 마지막 커밋 10분 뒤에 봅니다).
- 코드·문서를 고치는 PR(Pickle의 `ai/pickle/…` 등)은 자동 머지 대상이 아닙니다. 사람이 보고 머지합니다.
- **`ai/chatgpt/data-*` 수집 PR은 올린 에이전트가 직접 머지하지 않습니다**(2026-12-12). 워크플로가 마지막 커밋 10분 뒤 검사해 머지하고 배포·대기열 갱신까지 합니다. 그 PR에 inbox 새 파일이 아닌 것(기존 inbox 파일 수정, `docs/`, `data/agent-notes/`, `data/agent-status.json`, `hotels/events.json`, `paymorevent/data/*` 등)이 섞이면 워크플로가 머지하지 않으므로, 그런 변경은 처음부터 `ai/<에이전트>/…` 브랜치의 별도 PR로 올립니다. 2026-12-12 Pickle 수집 PR #892·#894·#895는 기록·문서나 기존 inbox 수정이 섞인 채 `ai/chatgpt/data-` 브랜치로 올라가 1~2분 만에 직접 머지돼, 워크플로가 10분 대기 뒤 볼 PR이 없었습니다.
- 에이전트별 기록 파일: ChatGPT `data/agent-notes/chatgpt.json` · Claude `data/agent-notes/claude.json` · Pickle `data/agent-notes/pickle.json` · Grok `data/agent-notes/grok.json`.

### 공용 현황판 (무엇이 됐고 무엇이 안 됐는지 서로 보기)

작업 전 확인만으로는 **"왜 안 됐는지"**가 다음 에이전트에게 전해지지 않습니다. 그래서 현황판을 함께 씁니다.

| 파일 | 무엇 | 누가 씁니까 |
|---|---|---|
| `docs/agent-sync.md` | 사람이 읽는 현황판 — 규칙표 · 최근 PR 이력 · 잠금 · 실패/보류 로그 · 다음 시작점 | `agent_sync.py`만(손으로 고치지 않음) |
| `data/agent-status.json` | 기계가 읽는 같은 내용(JSON) | `agent_sync.py`만 |
| `data/agent-notes/<에이전트>.json` | 그 에이전트의 기록(잠금·한 일·실패) | **자기 파일만** 고침(남의 파일은 읽기만) |

- **기록하는 법**: `data/agent-notes/<내 파일>.json`에서
  - `lock` — 작업을 시작할 때 `areas`(예: `["paymorevent/"]`)·`branch`·`since`를 적고, PR을 머지하면 `null`로 비웁니다. 남이 잠근 영역은 그 PR이 머지된 뒤에 손댑니다.
  - `runs` — 한 일(`at`·`kind`·`summary`·`pr`·`queueKeys`).
  - `skipped` — **실패·보류·제외**(`target`·`reason`·`retry`). `status`는 `open`(다시 볼 것)·`workaround`(다른 경로로 처리함)·`resolved`(해결됨, `ref`에 해결 PR·커밋). 해결돼도 지우지 말고 `resolved`로 바꿉니다(이력이 남아야 같은 삽질을 막습니다).
- **갱신**: 기록을 고친 뒤 `python tools/data/agent_sync.py`를 실행합니다. gh에서 PR 이력·열린 PR을 읽어 `docs/agent-sync.md`·`data/agent-status.json`을 다시 만들고, 마지막 줄에 몇 건이 모였는지 찍습니다. gh를 못 쓰는 환경이면 `--no-gh`로 기록·대기열만으로 만듭니다(PR 부분은 지난 값 유지).
- **꼭 남기는 것**: 같은 곳에서 두 번 실패했거나(안 열림·스크립트로만 그려짐·로그인 필요·404), 찾는 곳에 없어서 다른 경로로 처리했을 때. 다음 에이전트가 같은 페이지를 다시 열어 같은 실패를 반복하는 것이 가장 큰 낭비입니다.

### 대기열 갱신

- `data/collect-queue.json`은 **손으로 고치지 않습니다.** `python tools/data/queue.py`가 `data/inbox/`·카드 DB(`paymorevent/data/catalog-snapshot.json`)·`hotels/valet.json`을 읽어 다시 만듭니다. inbox에 key가 있으면 `done`, 발레파킹에만 있으면 `valet-only`가 됩니다.
- 수집 PR이 `main`에 머지되면 자동 머지(`tools/data/automerge.py`)가 대기열을 다시 만들어 `data/collect-queue.json`만 담은 PR을 곧바로 머지합니다(main은 PR로만 바뀝니다). 이 PR을 만들려면 저장소 설정 Settings → Actions → General → Workflow permissions의 **Allow GitHub Actions to create and approve pull requests**가 켜져 있어야 합니다. 꺼져 있으면 실행 요약과 경고에 '대기열: 갱신 실패 … not permitted to create or approve pull requests'가 남습니다(2026-12-06부터 이 상태, 2026-12-12 로그에서도 같은 실패 — 저장소 주인이 설정을 켜야 함). 그동안은 대기열이 수집보다 늦으니 **9장 2번(inbox key 확인)을 꼭** 하고, 필요하면 사람이 `python tools/data/queue.py` 결과를 `ai/<에이전트>/queue-MMDD` PR로 올립니다. 사람이 직접 돌릴 때는 `python tools/data/queue.py` 뒤에 `data/collect-queue.json`을 함께 올립니다.
- 대기열 key보다 자세한 key(예: `hyundai-visa-infinite-the-black`)를 수집하면 대기열의 기본 key(`hyundai-visa-infinite`)도 `done`으로 표시됩니다.

## 10. 실행 한도와 순서 (매일 한 번, 끝까지 마치기)

**하루 할 일** (한국시간 기준, 위에서부터 순서대로)

| 순서 | 언제 | 할 일 | 대기열 |
|---|---|---|---|
| 1 | 매일 | `card-events`: 카드사 9곳 + 간편결제사 3곳(네이버페이·카카오페이·토스페이, 3장 '간편결제사 카드 이벤트') + 페이북 **전부**. 새로 올라온 이벤트와 기간·조건·금액이 바뀐 것만 담음(이미 inbox에 같은 내용이 있으면 뺌). 목록을 끝까지 봤으면 3장 `listCheck`로 아직 게시 중인 것·내려간 것도 적음 | `eventSources` (card-events) |
| 2 | 매일 | `card-products`: 카드사 9곳 **상품공시실**에서 신상품·판매 중단·혜택/연회비 변경만(8장). 바뀐 게 없으면 파일을 만들지 않음 | 아래 '상품공시실' |
| 3 | 매일 | `card-terms`: status가 `todo`인 카드를 위에서부터 **10종**(같은 카드사끼리 한 파일) | `cards` |
| 4 | 토요일만 | `travel-events`: 항공사 8곳·면세점 4곳·인천공항 | `eventSources` (travel-events) |
| 5 | 토요일만 | `brand-services`: status가 `todo`인 프로그램을 위에서부터, 같은 카드사끼리 묶어 **6~8개**. 남으면 `hotel-events` 5곳 | `brandPrograms` (todo → valet-only 순) |
| 6 | 매일(Pickle) | **Stocks 줍줍LV 점검**: 아래 '줍줍LV 데이터 점검'대로 개발·미러·운영 세 곳의 기준일·LV를 보고, 멈췄으면 원인을 찾아 다시 돌리거나 고침 PR. 수집 예산과 별개, 08:00 보고에 포함 | — (inbox 수집 아님) |

**한 번 실행 예산** (넘지 않게 스스로 세면서 진행)

| 항목 | 평일 | 토요일 |
|---|---|---|
| 열어 보는 페이지·PDF | 45개 | 70개 |
| 새로 쓰는 레코드(이벤트·혜택 줄 합계) | 250개 | 350개 |
| 만드는 파일 | 20개 | 30개 |

- `card-events`는 카드 사용 혜택을 먼저 담고, 3장의 **광고성 이벤트**(보험·금융상품·가입 유도·여행사 패키지·해외직구 쿠폰·홍보성 글)는 모으지 않습니다(화면에 안 나옴).
- 예산의 **80%**를 쓰면 새 출처를 열지 말고, 지금까지 만든 파일을 검사 규칙(2장·각 장 표)에 맞춰 다시 보고 PR을 올립니다. 못 한 순서는 다음 날 같은 순서로 이어서 합니다.
- 한 출처에서 두 번 실패(안 열림·스크립트로만 그려짐·로그인 필요)하면 건너뛰고 PR 본문에 적습니다.
- 끝내지 못한 항목은 PR 본문 '다음 시작점'에 대기열 key로 적습니다.
- 대기열 `data/collect-queue.json`에서 **status가 `todo`이고, `data/inbox/` 아래 어떤 파일에도 그 key(`queueKey`·`cardId`·`id`)가 없고, 열린 PR도 건드리지 않는 것**만 고릅니다(9장). 이렇게 하면 실행이 끊겨도 다음 번에 자연스럽게 이어집니다.
- `card-terms`의 `cardId`·`queueKey`, `brand-services`의 `queueKey`는 **대기열 key 그대로** 적습니다. 빠뜨리면 다음 날 같은 걸 또 수집합니다.
- `valet-only`는 발레파킹만 손으로 넣어 둔 프로그램이라, 라운지·공항 서비스까지 채우러 다시 봐야 합니다.
- PR은 커밋을 다 올린 뒤에 엽니다(검사를 통과하면 10분 뒤 자동 머지).

**줍줍LV 데이터 점검** (매일, Pickle 담당 · 2026-12-18 HJ "증시 줍줍 LV 데이터 멈췄대, 피클이 수집할 때 이것도 같이")

줍줍LV는 inbox 수집이 아니라 배포 때 `tools/ungjup/build.py`가 만듭니다. 그런데 ① `build.py`가 실패해도 배포는 `줍줍 지표 갱신 실패` 한 줄만 남기고 지난 캐시 값으로 **성공** 처리되고, ② `check_deploy.py`는 **가장 최근 종가가 7일 안인지**만 봐서 한 시장·한 종목이 며칠 멈춰도 초록불이며, ③ GitHub 예약 실행(`deploy.yml`의 06:40·16:40 KST)은 몇 시간씩 늦거나 빠집니다(2026-12-17은 03:19~10:53 KST 사이 예약 실행이 한 번도 없어 아침 내내 전날 미국 종가·LV였음). 그래서 매일 아침 수집하는 Pickle이 같은 실행 안에서 아래를 확인합니다.

1. **세 곳 열기** — 개발 `https://uio412-source.github.io/my-website/` · 미러 `https://uio412-source.github.io/mr-sites/` · 운영 `https://mr-series.pages.dev/`에서 각각 `data/ungjup/index.json`(마켓뷰), `data/ungjup/holdings_lv.json`(관심종목), `data/ungjup/holdings/index.json`(차트모드)을 `?v=<지금 시각>`을 붙여(캐시 회피) 받습니다.
2. **볼 값** — 파일의 `updated`(UTC → KST로 바꿔 적음), 마켓뷰 자산마다 `last.date`·`last.lv`, 관심종목마다 `date`·`lv`·`zone`.
3. **멈춤 판정** — 하나라도 맞으면 멈춤입니다.
   - 종목 `date`가 그 시장의 최근 거래일보다 늦음: 국내(`.KS`)는 KRX 최근 거래일(15:30 장 마감 전이면 전 거래일), 미국은 미국 최근 거래일(한국 아침이면 미국 날짜로 어제), `BTC-USD`는 어제 또는 오늘. **휴장(주말·공휴일)은 멈춤이 아닙니다** — 그 시장 휴장일인지 확인하고 보고에 '휴장'으로 적습니다.
   - `updated`가 오늘 06:00 KST 이전(16:40 뒤에 보면 16:00 이전).
   - `lv`가 `null`인데 예외가 아님. 예외는 상장 60거래일 전 종목(ANT 등, `AGENTS.md` 관심종목 데이터)뿐입니다.
   - 종가·LV가 직전 거래일과 소수점까지 같아 이전 값을 다시 쓴 것으로 보임(새 거래일 날짜가 붙었는데 값이 그대로).
   - 세 곳의 `updated`·기준일·LV가 서로 다름(한 곳만 늦으면 그곳만 '배포 대기').
   - `ndx.json`·`qld.json`은 2026-11-17에 멈춘 옛 파일이고 화면이 쓰지 않으므로(`ungjup.js`가 qqq가 있으면 숨김) 멈춤으로 세지 않습니다.
4. **원인 찾기** — `gh api "repos/uio412-source/my-website/actions/workflows/deploy.yml/runs?per_page=8" --jq '.workflow_runs[] | "\(.created_at) \(.event) \(.conclusion) \(.id)"'`로 오늘 06:00 KST 뒤 실행이 있는지 봅니다. 있으면 그 실행 로그(`gh run view <id> --repo uio412-source/my-website --log`)에서 `줍줍 지표 갱신 실패`·`[배포 중단]`·종목별 `줍줍LV` 줄을 찾습니다. 미러는 `uio412-source/mr-sites`의 같은 워크플로, 운영(Cloudflare)은 `cf-public` 브랜치 마지막 커밋 시각과 `tools/cloudflare_build.sh` 결과를 봅니다.
5. **조치**
   - **07:10까지 06:00 KST 뒤 배포 실행이 없으면**(예약이 늦거나 빠짐) `gh workflow run deploy.yml --repo uio412-source/my-website`(미러가 늦으면 `--repo uio412-source/mr-sites`)로 한 번만 수동 실행하고, 끝난 뒤 1~3번을 다시 봅니다. 권한이 없으면 보고에 'HJ가 Actions에서 Run workflow 눌러 줄 것'으로 적습니다.
   - 실행은 있었는데 Yahoo 응답 없음 같은 일시 실패면 한 번만 다시 실행합니다. 두 번째도 같으면 반복하지 말고 기록합니다.
   - 코드 원인(Yahoo 응답 형식·티커 변경, 캐시 경로 누락, 점검 누락 등)이면 `tools/ungjup/`·`deploy.yml`·`cloudflare_build.sh`를 고치는 **`ai/pickle/ungjup-lv-MMDD` PR**을 따로 올립니다(수집 PR에 섞지 않음, 사람이 머지). 미러에도 필요하면 mr-sites 미러 PR까지.
   - `data/ungjup/*.json`·`lv_model.json`은 **손으로 고치지 않고**(배포 때 생성), `build.py --fit`도 돌리지 않습니다.
6. **기록·보고** — `data/agent-notes/pickle.json` `runs`에 `kind: "stocks-lv-check"`로 세 곳 `updated`(KST)·국내/미국/BTC 기준일·멈춘 종목을 남깁니다. 멈췄으면 `skipped`에 `target: "stocks:ungjup-lv"`·`reason`·`retry`(다음에 볼 로그·명령)를 `open`으로, 해결되면 `resolved`와 `ref`. 08:00 보고 '주식' 줄에 `줍줍LV: 개발/미러/운영 갱신 HH:MM KST · 국내 MM-DD · 미국 MM-DD · 멈춘 종목(없으면 정상)`을 씁니다. 확인 못 했으면 '미점검', 고쳤지만 운영에 안 보이면 '배포 대기'입니다.

**상품공시실** (`card-products`)
- 각 카드사 홈페이지 고객센터의 '상품공시실'(신용·체크카드 상품 목록, 판매 중단 상품, 상품설명서 개정 내역)을 엽니다. 실제로 연 주소는 PR 본문에 적습니다.
- `paymorevent/data/catalog-snapshot.json`에 없는 이름이면 `new`, 공시실에 '판매중단'으로 표시되고 DB에 있으면 `discontinued`, 상품설명서 개정으로 혜택·연회비·전월실적이 바뀌었으면 `changed`.
- 카드사: 신한카드 KB국민카드 삼성카드 현대카드 우리카드 하나카드 롯데카드 NH농협카드 BC카드

## 11. 찾는 요령

**상품설명서·브랜드 서비스 안내 찾기**
1. 대기열 `cards[].url`(카드 상세 페이지)을 열고 '상품설명서'·'상품안내장'·'국제브랜드 서비스' 링크(PDF)를 찾습니다. `termsUrl`이 있으면 그걸 먼저 엽니다.
2. 카드사별 위치

| 카드사 | 상품설명서·브랜드 서비스가 있는 곳 |
|---|---|
| 신한카드 | 카드 상세 > 상품설명서 PDF(`www.shinhancard.com/pconts/download/card/…`) · 'Visa/Mastercard 서비스 안내' PDF |
| KB국민카드 | 카드 상세(`card.kbcard.com/CXPRICAC0076.cms?…cooperationcode=…`) > 상세혜택 > 티타늄·Visa 서비스 탭, 상품설명서 |
| 삼성카드 | `static11.samsungcard.com/wcms/personal/files/` 의 `*_MASTER_*`·`*_AMEX_*`·`*_VISA_*` PDF (파일명 앞 `26`·`2604`처럼 올해 것 우선) |
| 현대카드 | 카드 상세 > 상품설명서 · 프리미엄 서비스 안내 |
| 우리카드 | 카드 상세 > 상품설명서 · 이벤트(`prgevnt`) 페이지 |
| 하나카드 | `m.hanacard.co.kr/leaflet/` 의 PDF (예: `MW003_2026….pdf` = Mastercard World 공통서비스) |
| 롯데카드 | `image.lottecard.co.kr/webapp/file/` 의 브랜드 서비스 안내 PDF |
| NH농협카드 | 카드 상세 > 채움특별서비스(해외브랜드) · 상품설명서 |
| BC카드·은행 | `www.bccard.com/down/individual/…pdf`, 각 은행 카드 상세 |

3. 국제브랜드 공식 목록(호텔 발레 대상 호텔 등): Mastercard `mastercard.co.kr`의 'Premium Mastercard Services 2026' PDF, Visa·AMEX 한국 사이트. 카드사 안내와 다르면 **카드사 안내가 우선**(대부분 그렇게 적혀 있음).

- **가맹점·카드사가 회원 전체에게 주는 공통 안내는 카드 혜택이 아닙니다.** 예: **BC TOP가맹점 최대 10% TOP포인트 적립**(TOP가맹점이 주는 안내라 카드 상품과 무관), **비씨카드 홈페이지 할인쿠폰(국내 면세점 5~15%)**. 이런 줄을 혜택 표·피킹률에 넣으면 모든 BC 계열 카드가 10%짜리 카드로 보입니다(2026-12-01 Ahn 지적, 경남은행 The Gallery Card `kn-0000206117`). 반대로 **카드가 직접 주는 적립**(예: '전 가맹점 0.1~0.3% TOP포인트')은 그대로 담습니다. `inbox.py merge`가 `TOP가맹점`·`가맹점 공통 적립`·`(비씨|BC)카드 홈페이지 할인쿠폰` 줄을 자동으로 빼고(`drop_partner_common`) 배포 로그에 남기며, `picking_audit.py`의 **A10**이 남아 있는지 검사합니다.

- **'최대 N원'은 가장 높은 실적 구간의 한도입니다. 최저 구간에 붙이지 않습니다.** 실적 구간(tiers)이 있는 혜택은 구간마다 그 구간의 한도로만 계산합니다(예: 이마트 신한카드 — 40만원 이상 2만원 / 100만원 이상 5만원 → **40만원 구간 5%(2만원), 100만원 구간 5%(5만원)**). `최대 5만원`을 최저 구간(40만원)에 붙이면 5만원÷40만원=12.5%라는 없는 피킹률이 생깁니다(2026-12-01 Ahn 지적, `이마트 신한카드`). 같은 사고를 막으려고 `terms_to_plans.py`(시나리오는 구간별로 생성, 구간 없는 정액은 5% 넘으면 만들지 않음) · `terms_to_rules.py`(`cap_at_min_tier`가 tiers를 먼저 봄) · `lib/catalog-model.ts`(시나리오 피킹률 20% 상한)를 고쳤고, `picking_audit.py`에 **A9**(구간 한도와 시나리오 금액 불일치) 검사를 넣었습니다. A9가 1건이라도 나오면 배포하지 마세요.

- **선택형(택1) 혜택은 한도도 하나입니다.** 'A팩/B팩 중 선택', '6개 영역 중 1개 선택'처럼 고르는 구조는 영역별 한도를 **더하면 안 됩니다**(예: WE:SH Daily 6개 영역 7천원씩 → 실제는 선택한 한 영역 7천원, Youth Club A팩/B팩 각 1만6천원). `terms_to_plans.py`는 이런 카드도 영역별 규칙으로 나눠 놓으므로, 배분 계획이 5%를 넘으면 상품설명서 표의 '택1'·'선택형'·'연 n회'를 먼저 확인하고 `data/picking-review.json`의 `plans`에 그룹 한도로 묶어 고칩니다.

**옮겨 적는 요령**
- 같은 카드의 안내문이 여러 판이면 **심의필 날짜가 가장 최근**인 것 하나만.
- 표의 '통합 월 n회'·'호텔별 월 n회'·'공항 발렛과 통합' 같은 말은 `quotaScope`·`sharedWith`로 꼭 옮깁니다(사용자가 가장 헷갈려 하는 부분).
- 호텔·가맹점 이름은 **안내문 표기 그대로**(줄이거나 영어로 바꾸지 않음). 지역 구분(서울·기타)은 `city`로.
- '전월 이용금액 30만원 이상', '발급월+1개월까지 유예', '본인 차량에 한해', '영수증 제시' 같은 조건은 해당 칸이나 `conditions`에.
- 금액 단위: '3천원' `3000`, '2만5천원' `25000`, '1백만원' `1000000`.

| 카드사 | 공식 이벤트 목록 |
|---|---|
| 신한카드 | https://www.shinhancard.com/mob/MOBFW11011N/MOBFW11011C02.shc |
| KB국민카드 | https://card.kbcard.com/BON/DVIEW/HBBMCXCRVNEC0001 |
| 삼성카드 | https://www.samsungcard.com/personal/event/ing/UHPPBE1403M0.jsp |
| 현대카드 | https://www.hyundaicard.com/cpb/ev/CPBEV0101_06.hc |
| 우리카드 | https://pc.wooricard.com/dcpc/yh1/bnf/bnf01/H1BNF201S00.do |
| 하나카드 | https://m.hanacard.co.kr/MPAEVT100M.web |
| 롯데카드 | https://www.lottecard.co.kr/app/LPBNFDA_V100.lc |
| NH농협카드 | https://card.nonghyup.com/servlet/IpCb0005M.act |
| BC카드 | https://bccard.com/app/card/EvntBnftSubMainActn.do |
| 간편결제사(네이버페이·카카오페이) | https://card.pay.naver.com/home/promotion · https://card-hub.kakaopay.com/events/current/credit |
| 토스페이 | 공개 목록 없음 → 카드사 공식 이벤트 목록에서 '토스페이' 행사 |
| 페이북(BC 발급·결제 이벤트) | https://web.paybooc.co.kr/web/evnt/main (목록 JSON `web/evnt/lst-evnt-data?reqType=more&inqrDv=ING&pgeNo=1`) |

| 호텔 | 공식 프로모션 |
|---|---|
| Marriott | https://www.marriott.com/ko/offers.mi |
| Hilton | https://www.hilton.com/en/offers/ |
| IHG | https://www.ihg.com/content/kr/ko/offers |
| Accor | https://all.accor.com/a/ko/deals-corner.html (2쪽까지) · 초대 회원 대상 오퍼(예: 2026-12 숙박 1회 5,000P `offers/50m-loyalty-reward-points.html`)·파트너 연동 보너스·엔니스모어 브랜드 오퍼(예: 2026-12 포인트 2·3배 `offers/ennismore-bonus-points-offer.html`, 앞선 20% 할인 `offers/ennismore-offer-2026.html`)는 이 목록에 안 나오니 ALL 오퍼 주소를 검색해 공식 페이지에서 확인 |
| Hyatt | https://world.hyatt.com/content/gp/ko/offers.html |


**2026-11-30 확인한 경로·주의 (Pickle)**

| 대상 | 방법 | 주의 |
|---|---|---|
| KB국민카드 이벤트 목록 | `POST card.kbcard.com/BON/DVIEW/HBBMCXCRVNEC0001?isAjax=Y&isNoFrame=Y` + `pageCount=<n>` (1쪽 12건, 폼 필드 `이벤트혜택구분=ALL`). 목록 HTML의 `goDetail('<no>')`·`<span class="subject">`·`<span class="date">`를 읽습니다 | 상세는 `?mainCC=a&eventNum=<no>` GET으로 열려 `기간/대상/내용/대상 가맹점/이용 전 확인` 절이 텍스트로 나옵니다. 조건은 이 절에서 옮깁니다 |
| BC카드(페이북) 이벤트 목록 | `web.paybooc.co.kr/web/evnt/lst-evnt-data?reqType=more&inqrDv=ING&pgeNo=1` (JSON `data.evntInqrList`) | 행사명이 `pybcUnifEvntNm1~3` 세 줄로 나뉘어 있습니다(이어 붙여 제목). 상세 `evnt-dts`는 앱 안내만 렌더해 혜택 본문이 없으므로 조건은 비우고 목록 값만 담습니다 |
| 현대카드 안내문 PDF | `www.hyundaicard.com/cpu/ug/CPUUG2001_0405.hc?cDS=00&c=<5자리 코드>` | 03184=AMEX PLATINUM ELITE(대상 카드 American Express® Green Card Edition2), 03185=Gold Card Edition2, 03186=The Platinum Card® Edition2 선택제공서비스. 표지 등급과 본문 대상 카드가 다르면 본문 대상 카드로 적고 조건에 근거를 남깁니다 |
| 하나카드 이벤트 목록 | `m.hanacard.co.kr/MPAEVT100M.web` (EUC-KR로 디코딩) | 목록의 제목은 잘려 옵니다(`홈쇼핑 혜택` ← `온·오프라인 홈쇼핑 혜택`). 목록 제목을 DB 제목과 글자로 대조하면 같은 행사를 신규로 오인하므로 상세 제목으로 비교합니다 |
| MG새마을금고(MG+ 하나카드) 상품설명서 | `m.hanacard.co.kr/leaflet/15/<PRDT_CD>_<YYYYMMDD>.pdf` (예: `15272_20260618.pdf`). PDF 텍스트 추출 가능 | 카드 상세(`mbank.kfcc.co.kr/CARD/06/PMWCARD060201?PRDT_CD=…`)는 SPA라 혜택 상세가 '더보기'를 눌러야 나옵니다. leaflet 파일은 제품별로 1~2판만 있고 없는 제품(15486 등)도 있습니다 |
| 광주은행 카드 상세 | `www.kjbank.com/ib20/mnu/FPMCARD020103?INBN_GDS_NO=<코드>` | 브라우저에서 혜택 표·실적 제외·심의필까지 한 페이지에 렌더됩니다(가장 빠른 지방은행 경로). 카드 id에 대문자가 있어 `cardId`는 null, `queueKey`로 연결합니다 |
| NH농협 국제브랜드 안내 PDF | `card.nonghyup.com/file/ebank/form/pdf/<등급>.pdf` (예: `Mastercard_World_Elite.pdf`) | **파일명과 내용이 다를 수 있습니다** — `Mastercard_Platinum_250910.pdf`의 내용은 2025년 Mastercard **World** 안내문이었습니다. 파일명이 아니라 본문 등급 표기를 확인해 담습니다 |
| 우체국 상품안내서 | 카드 상세 `mall.epostbank.go.kr/IPCDCI0000.do?gds_cd=<코드>` → `약관/설명서` 탭 → `(카드)상품안내서 보기` | PDF 뷰어가 `pdfviewer.do?fileName=…`로 열리고 파일명에 문서 날짜가 들어 있습니다(예: `…-20230602.pdf`). 본문 표는 `상품안내` 탭에서 렌더됩니다. 남원사랑(`600107330301`)처럼 파일명이 `…-19000101.pdf`이고 본문에 심의필이 없으면 docDate를 채울 수 없습니다(메타데이터 2021 생성·2023 수정) |
| 전북은행 상품설명서 PDF | `www.jbbank.co.kr/scmanuallist.act` 목록의 `jbbbs_downFiles(uuid, fileNm)` 인자를 읽어 **POST `https://www.jbbank.co.kr/jsp/bbs/BBSFILEDOWN.jsp`** (폼 필드 `uuid`·`fileNm`)로 받습니다. Referer는 목록 주소 | curl로 200·PDF(수십만 바이트) 수신 확인(2026-11-30). 목록은 카드 20건 전부 **신용카드**이고 체크카드 상품설명서는 없습니다. PDF 본문은 텍스트 추출이 되지만 매출 혜택표가 **페이지 2의 이미지**로 들어 있어 페이지를 PNG(140dpi)로 렌더해 판독합니다 |
| 수협 국민행복카드(신용·체크) | `FPD00040`/`FPD00041` 목록 → 카드 클릭 → `상세혜택` 탭 | 국가바우처 카드지만 상세혜택 탭에 A(Baby)·B(Children)·C(Green) 택1 혜택표가 실제로 있습니다(신용: 의료·온라인쇼핑 5%, 커피 20%, 놀이공원 50% / 체크: 3%·10% 버전). '정책카드라 혜택 없음'으로 건너뛰지 마세요. 반면 e나라도움(403·496)·보탬e(976)는 '별도의 상품서비스가 제공되지 않습니다' 명문이라 등록 대상이 아닙니다 |

**2026-12-01 확인한 경로·주의 (Pickle)**

| 대상 | 방법 | 주의 |
|---|---|---|
| 네이버페이 카드 이벤트 | 목록 `card.pay.naver.com/home/promotion/event` HTML의 `__NEXT_DATA__` → `queries[].state.data.result`(**promotionsList**, 24건) · 상세는 `card.pay.naver.com/home/promotion?promotionId=…&cardCompanyId=…&cardIssuerCode=…` 의 `__NEXT_DATA__` `queries[0].state.data.result`(**promotionDetail**) | `promotionDetail`에 `eventStart`·`eventEnd`·`benefits[]`(useCondition·useConditionSummary·promotionOfferType·promotionNote·offeredDateTime)·`products[]`(대상 카드)·`note`가 모두 있습니다. `note`는 카드사 약관 문구라 '청구/자동출금/환불' 같은 회수 조항을 조건에서 빼고 대상·응모·지급일만 옮깁니다. IBK기업은행 행사 2건은 `cardCompanyId`가 `CCBC`로 와도 신청 페이지가 `cardapplication.ibk.co.kr`이므로 `issuer: IBK기업은행`으로 담습니다 |
| 카카오페이 카드 이벤트 | 목록 `card-hub.kakaopay.com/events/current/credit` 응답의 RSC flight 데이터(`self.__next_f.push`)에서 `\"`를 풀어 `[{"rewardGroupId"` 배열을 꺼냅니다(18건) · 상세 `…/detail/<rewardGroupId>?cardCorp=…&from=<ms>&to=<ms>` 의 같은 형식 JSON | `rewardGroupId`가 숫자가 아닌 24자 hex라 `id`는 **끝 6자리**를 씁니다. 상세에 `description[]`(혜택 요약)·`events[]`(`title`·`detail`·`notice[]`·`buttons[].label`)·`targetCardProducts[]`·`webApplyUrl`이 있습니다. `description`이 비어 있으면 첫 `events[].title`을 요약으로 쓰고, 요약이 제목과 같으면 검사에서 실패합니다 |
| 페이북(BC) 빠진 행사 찾기 | `web.paybooc.co.kr/web/evnt/lst-evnt-data?reqType=more&inqrDv=ING&pgeNo=1`의 `data.evntInqrList`(진행중 64건)를 inbox의 `bc-*` 이벤트 id 끝 `pybcUnifEvntNo`와 대조 | 목록 한 행이 `pybcUnifEvntNm1~3` 세 줄로 나뉘므로 제목은 세 줄을 합쳐 만듭니다. 상세(`evnt-dts`)는 본문을 앱에서만 렌더해 조건은 비우고 기간·제목만 담습니다 |
| KB국민카드 이벤트 전체 | `POST …HBBMCXCRVNEC0001?isAjax=Y&isNoFrame=Y` 에 `이벤트혜택구분=ALL&pageCount=<n>` — **pageCount는 쪽 번호**이고 8쪽까지 95건이 나옵니다 | 목록 행은 `goDetail('<no>', '', '1')` 다음 조각에 제목·기간·태그가 붙습니다. 상세는 `?mainCC=a&eventNum=<no>` GET이고 '기간 / 대상 / 내용 / 행사 대상카드 / 이용 전 확인' 순서로 나옵니다. 문서 위쪽 메뉴에도 '기간·대상·내용' 글자가 있어 **본문 첫 날짜 표기 뒤부터** 잘라 읽어야 합니다 |
| Hyatt 프로모션 | `world.hyatt.com/content/gp/ko/offers.html` (curl은 403, 브라우저 렌더 필요) | 기간이 있는 것만 담습니다(연말 세일 예약 마감, 회원 25%, 3박당 3,000P, 익스플로어 모어 5박당 5,000P). '브랜드 익스플로러 어워드'·'최적가 보장'·HYROX 처럼 끝나는 날이 없는 안내는 넣지 않습니다 |

| PDF 글자가 깨질 때(신한 국제브랜드 안내 등) | pypdf로 뽑으면 글리프 매핑이 없어 글자가 깨집니다. **PyMuPDF**로 다시 뽑으면 같은 PDF가 정상 추출됩니다: `python3 -c "import pymupdf;d=pymupdf.open('x.pdf');print(''.join(p.get_text() for p in d))"` (예: 신한 `MO_26_00794_amex_platinum_1_bestt.pdf` 8쪽 전부 정상). 표가 이미지인 PDF(KB 상품설명서 등)는 `page.get_pixmap(dpi=140).save(...)`로 페이지를 PNG로 렌더해 눈으로 판독합니다 | 카드사 PDF의 `심의필` 날짜를 `docDate`로 쓰고, 호텔 목록은 안내문 표기 그대로. 렌더 판독 시 텍스트가 0~50자뿐인 PDF는 대부분 표가 이미지입니다 |

**2026-12-02 확인한 경로·주의 (Pickle)**

| 대상 | 방법 | 주의 |
|---|---|---|
| BC카드 브랜드(선택) 서비스 안내장 | `https://www.bccard.com/down/individual/customer/<번호>_<상품>_<YYMMDD>_brand_choice.pdf` · `…_brand_basic.pdf` (예: `46_platinum_261023_brand_choice.pdf` = 플래티늄 선택서비스, `60_eplatinum_260101_brand_basic.pdf` = e-플래티늄 기본서비스) | PDF 마지막 장의 **여신금융협회 심의필 번호·날짜**를 `docDate`로 씁니다(46_platinum은 2026-C1a-15783 · 2026-10-19). 파일명 날짜(261023)와 심의필 날짜가 다를 수 있습니다. BC 브랜드 페이지(`ContentsLinkActn.do?pgm_id=vip0162`=VISA·`vip0163`=MASTER)는 본문을 스크립트로 그려 셸에서 등급 표가 오지 않으므로 PDF를 직접 받습니다 |
| NH농협 국제브랜드 2026년판 | `card.nonghyup.com/file/ebank/form/pdf/<등급>.pdf` | 2026-12-02 확인: `VISA_Platinum_260101`·`VISA_Signature_260101`·`Mastercard_WorldElite_260101`·`Mastercard_Titanium_260101`·`UnionPay_Diamond_260101` 모두 302(없음), `VISA_Platinum_251001`만 200. 2025년판으로 남은 5개 프로그램은 2026년판 주소를 카드 상세의 '채움특별서비스(해외브랜드)' 링크에서 찾아 교체해야 합니다 |
| 호텔 이름이 안 맞을 때 | `inbox.py merge` 로그의 "발레파킹: 서울 호텔 이름을 hotels/valet.json에서 못 찾음" 목록을 확인 | 카드사 안내문은 같은 호텔을 `르 메르디앙/르 메리디앙`, `앰배서더/앰버서더`, `앤/&`로 섞어 씁니다. **호텔 이름을 고치지 말고 `hotels/valet.json`의 `aliases`에 안내문 표기를 추가**합니다. 서울 밖 호텔(예: 호텔 오노마·대전)은 발레파킹 화면 대상이 아니라 실패가 아닙니다 |

- **2026-12-02 막힌 곳**: NH 2026년판 브랜드 PDF(위), BC 인피니트·시그니처·다이아몬드 안내장. BC 브랜드 페이지 본문은 스크립트 렌더라 등급 표를 셸에서 읽지 못합니다.

- **2026-12-01 막힌 곳**: Marriott `offers.mi`는 국내 패키지·상시 안내만(`/offers/promotions/` 403, `/loyalty/promotions.mi` 404), IHG `content/kr/ko/offers`는 기간 없는 상시 콘텐츠만, 에어부산 `airbusan.com`·신세계면세점 `ssgdfs.com`·현대면세점 `hddfs.com`은 403·406·404, 인천공항 `ap/ko/evnt/evntList.do`는 메인 리다이렉트. 신한카드 목록(`MOBFW11011C02.shc`)은 `{{=$data…}}` 템플릿+AJAX, 삼성카드 목록(`UHPPBE1403M0.jsp`)은 500 오류로 목록 파싱이 안 됩니다.

- **같은 행사를 다른 제목으로 다시 담지 않습니다.** 합치기는 `id` → 정규화 제목 → 상세 URL 순으로 보는데, 제목이 조금만 달라도 새 행이 남습니다(2026-11-30 기준 같은 상세 URL에 최대 130행, 하나·롯데·KB에서 중복 확인). 행사 번호·이벤트 코드가 있으면 그 값을 `id`에 넣어 같은 행사는 항상 같은 `id`를 씁니다.

## 12. PR 양식

- 브랜치·파일 이름은 9장 '에이전트별 파일·브랜치 이름'을 따릅니다(수집은 모두 `ai/chatgpt/data-…`, Pickle은 `-pickle` 접미사). 수집 PR 하나(inbox 새 파일만) + 필요하면 기록 PR 하나. 제목: `data: 수집 YYYY-MM-DD (<오늘 한 일>)`
- 본문:

```
## 수집 결과
| 종류 | 출처 | 레코드 | 대기열 key |
|---|---|---|---|
| card-terms | 신한카드 | 카드 12종 · 혜택 97줄 | shinhan-201509030001 외 11 |
| brand-services | 삼성카드 | 프로그램 3 | samsung-mastercard-world … |

## 예산
페이지·PDF 21/45 · 레코드 132/250 · 파일 5/20

## 건너뜀
- 현대카드 상품설명서: 로그인 필요 (2회 실패)

## 다음 시작점
cards: kb-09246 부터 · brandPrograms: lotte-visa-platinum 부터

작업 도구: ChatGPT 예약 작업 / Pickle / Claude
```

## 13. 하지 말 것

- **수집 PR에서** `data/inbox/` 밖의 파일 수정, 기존 inbox 파일 수정·삭제 (기록·문서·코드·기존 inbox 정정은 `ai/<에이전트>/…` 별도 PR로)
- `ai/chatgpt/data-*` 수집 PR을 직접 머지하기(워크플로만 머지)
- 공식이 아닌 출처(블로그·커뮤니티·뉴스·비교 사이트)
- 추측·계산으로 채운 값, 작년보다 오래된 안내문
- 개인 맞춤 혜택(로그인해야 보이는 쿠폰), 개인정보
- 양식에 없는 항목 추가 (검사에서 실패합니다)

## 14. 피킹률·혜택 데이터 검수 (모든 에이전트)

### 결제 예정금액 단건 비교 (2026-12-13)

`#calc`는 카드 전체를 메모리에서 한 번 색인합니다. 업종은 목록의 혜택 분류를 사용하고 커피와 카페는 함께 비교합니다. 원문 요율·원당 적립·정액·구간표를 읽고 검증 요율과 배분 계획에서 일치하는 영역의 한도를 확인합니다. 전월실적 충족과 잔여 한도가 있는 한 건을 기본으로 하며 마일·항공마일 각 15원, 포인트 1원, 호텔 포인트 8원은 사용자가 바꿀 수 있습니다. 부가 서비스는 따로 표시합니다. 상품권·관리비·국세·지방세는 혜택 인정 판정을 확인합니다.

카드별 최고 혜택 한 건에 기간·대상과 금액이 맞는 이벤트 한 건을 더합니다. 추첨·응모 등 추가 확인이 필요한 행사는 금액에서 뺍니다. 이번 결제 혜택률은 합산액을 결제액으로 나누고 연간 순이익은 검증된 월 시나리오 최대 혜택의 12배에서 최저 연회비를 뺍니다. 연회비 대비 효율은 이번 결제 혜택을 최저 연회비로 나눕니다. 월 조합과 피킹률 계산은 기존 기준을 유지합니다.


카드 상세의 **최고 피킹률**은 `paymorevent/lib/catalog-model.ts`의 `pickingOptions()`가 계산합니다. 화면은 카드 DB 원본이 아니라 아래 순서로 덮은 값을 씁니다(뒤에 있는 것이 이깁니다).

| 순서 | 파일 | 무엇 | 누가 쓰나 |
|---|---|---|---|
| 1 | `paymorevent/data/catalog-snapshot.json` | 카드 DB 원본(목록), `cards.json.gz`는 상세 원본 | 수집·생성 |
| 2 | `paymorevent/data/verified-card-rules.json.gz` | 손으로 검수한 카드 수정(혜택·요율·계획) | 사람·에이전트(근거 필수) |
| 3 | `paymorevent/data/terms-rules.json.gz` | 상품설명서 정리본에서 **기계 변환**한 요율 모델(요율이 없는 카드에만) | `python3 tools/data/terms_to_rules.py` |
| 4 | `paymorevent/data/picking-review.json` | 손 검수한 피킹률 보정(한도·통합 한도·실적 제외·요율 값) | 사람·에이전트 |

### 우대 혜택은 계산에서 뺌 (2026-12-12 HJ 결정)

- HJ: "호텔객실30%나 환율90% 우대는 그냥 우대혜택이잖아 이렁건 다 빼고". 호텔 객실·식음료 할인, 환율 우대, 해외 ATM 수수료 면제, 문화센터·공공시설 우대처럼 **결제 적립·청구할인이 아닌 우대 혜택**은 정리본·혜택 표에는 원문대로 두고 계산(배분 계획·요율·피킹률)에는 넣지 않습니다. 이런 줄만 빠져 있는 카드는 계획을 다 채운 것으로 보고 `rewardModelComplete: true`로 둡니다(이유는 `rewardCoverageNote`).
- **선택형 카드는 한 타입만**: 국민행복처럼 A·B·C 서비스 타입 중 하나를 고르는 카드는 계획에 모든 타입 줄을 더하지 않습니다. 대표 타입(A) 줄만 계산하고 나머지 타입 줄은 `ratePercent: 0`과 이유를 적습니다(수협·전북 국민행복 3.94% 사례).
- **제3자 출처**: 정리본에 바우처만 있어 적립률을 대조할 수 없는 카드는 카드고릴라·뱅크샐러드·뉴스 기사로 대조할 수 있습니다. 이때 규칙 `note`에 '카드고릴라 카드 소개(제3자 출처, 확인일)'처럼 출처를 적고, 출처마다 값이 다르거나 한도가 안 적혀 있으면 채우지 않고 '확인 필요'로 둡니다. 정리본·제3자 출처 어디에도 없는 줄(예: 정리본에 없는 항공 마일리지 줄)은 0%로 둡니다.

### 해외 결제 수수료 면제는 해외 결제에 더함 (2026-12-12 HJ 결정)

- HJ: "해외수수료 면제인 카드는 해외결제시 가산해서 피킹률 계산해". 해외 **결제** 때 붙는 국제브랜드 수수료(Visa 1.1%·Mastercard 1.0%·AMEX 1.4% 등)와 카드사 해외서비스 수수료(0.18~0.3%)를 면제하면, 그 비율만큼 해외 결제에서 돌려받은 것으로 보고 피킹률에 더합니다. 환율 우대·해외 ATM 수수료·환전·송금 수수료는 결제가 아니라서 계속 뺍니다(위 '우대 혜택').
- **어디에 적나**: `paymorevent/data/picking-review.json`의 `overseasFeeWaivers.cards.<카드id>`. 칸: `rate`(면제 % 합, 예 1.2), `brandFee`·`serviceFee`(구성), `minimumSpend`(면제의 전월실적 조건, 없으면 0)·`minimumSpendArea`(조건이 국내 실적일 때 `국내`), `countsTowardMinimumSpend`(해외 결제가 그 카드 실적에 들어가는지: 정리본 `spendExclusions`에 `해외`가 있으면 `false`), `condition`(외화 충전·현지 통화 결제 같은 조건), `note`, `sourceUrl`(정리본 원문), `checkUrl`(요율을 확인한 보조 출처), `checkedAt`. 넣지 않기로 한 카드는 `overseasFeeWaivers.skip.<카드id>`에 이유를 적습니다(전수검사 A18이 다시 잡지 않음).
- **비율 정하는 법**: ① 원문에 %가 있으면 그 값 ② "면제"만 있으면 원문에 적힌 구성(국제브랜드 + 해외서비스)을 더함 ③ 국제브랜드가 여럿이면 **낮은 쪽**(Visa·Mastercard 겸용이면 1.0%) ④ 원문에 구성도 없으면 카드고릴라 등 기사로 확인하고 `checkUrl`·`note`에 '추정'을 적음 ⑤ 건당 US$0.5 같은 정액 면제는 결제액에 비례하지 않아 비율에서 뺌 ⑥ 일·월 횟수 제한이 있는 면제(월 2회 등)는 넣지 않음 ⑦ 선택형(면제를 고르면 다른 혜택을 못 받는 카드)은 넣지 않음 ⑧ 기사·공지로 **종료가 확인된 면제**는 정리본이 낡았어도 넣지 않고 `skip`에 날짜·출처를 적음(토스뱅크 체크카드: 2026-03-31 종료).
- **계산**(화면 `lib/catalog-model.ts` `pickingOptions`, `tools/data/picking_audit.py`가 같음): ① 요율 줄 중 이름이 해외·외화인 줄에 면제율을 더함(`feeWaiver`, 실적 조건이 맞을 때) ② 배분 계획마다 '… · 해외 결제 수수료 면제 포함' 경우를 하나 더 만들어, 계획 안 해외 결제액 × 면제율과 (해외 결제가 실적에 들어가면) 실적을 채우고 남은 결제를 해외에 쓴 몫을 더함 ③ 실적 조건이 없으면 '해외 결제 수수료 면제' 경우(면제율 그대로)를 따로 둠. 요율 줄에 이미 검수된 `feeWaiver`가 있거나 계획 규칙 이름에 '수수료'가 있으면 **더하지 않음**(이중 가산 방지). 계산기(`lib/spend-engine.ts`)는 해외 결제에만 카드 한도 밖에서 더합니다.
- **사례(더나은 체크, `mg-deonaun`)**: 새마을금고 체크는 해외서비스 수수료 0.25%만 면제하고 국제브랜드 수수료는 붙습니다. 해외 이용은 실적에서 빠지므로(정리본 `해외가맹점 이용금액` 제외) 실적 30만원은 국내로 채워야 하고, 해외 결제를 더해도 피킹률은 국내 30만원에 1.8만원 = **6.0%** 그대로입니다. 혜택받은 결제도 실적에 들어가는 카드라 둘째 달 기준을 쓰지 않습니다(`benefitSpendIncluded`).
- 검사: `scripts/overseas-fee-waiver.test.mjs`, `tools/data/test_overseas_fee_waiver.py`, 전수검사 A18(정리본에 면제 줄이 있는데 넣지도 skip도 안 한 카드, 0건 유지).

### 건당 한도는 여러 번 받는다고 봄 (2026-12-11 HJ 결정)

- HJ: "건당한도 들어가있는건, 전월실적내 최대 효율로 계산해 여러번 다 받았다 치고". 건당 혜택 한도(`capScope: "건"`, 예: 5% 건당 최대 1,000원)는 결제를 나눠 한도를 매번 다 받는다고 보고 한 달 한도를 정합니다.
  - '월 n회'가 있으면 `건당 한도 × n`(예: 건당 2천원·월 2회 → 월 4천원).
  - '1일 n회'만 있으면 `건당 한도 × n × 30일`.
  - '월 N원' 한도가 함께 적혀 있으면 그 금액을 넘지 않습니다.
  - 횟수도 월 금액 한도도 없으면 한도 없이 예산(전월실적) 안에서 계산합니다. **5% 초과 줄은 월 한도 근거가 없으면 1회만 셉니다**(5% 초과는 근거와 함께 규칙).
  - '1회 이용금액 2만원 한도'처럼 결제금액 상한이면 `상한 × 요율`이 건당 한도이고, 위와 같이 횟수를 곱합니다.
- 정리본 작성: 건당 한도는 `cap` + `capScope: "건"`, 횟수(월 n회·1일 n회)와 월 금액 한도는 `limits`에 원문대로 적습니다. 월 한도가 따로 있으면 꼭 `limits`에 '월 N원'으로 남겨 주세요(없으면 한도 없이 계산됩니다).
- 계산기 단건 결제(한 번 결제할 때 받는 금액)는 계속 건당 한도로 자릅니다(BC 바로 On&Off, #855).

### 주유 리터당 가정 — 휘발유 리터당 2,000원 (2026-12-11 HJ 결정)

- 주유 `리터당 N원` 할인·캐시백은 **휘발유 리터당 2,000원**으로 가정해 비율로 바꿉니다: `N ÷ 2,000 × 100`%(리터당 60원 = 3%, 100원 = 5%). 화면에는 계획 가정 줄로 "주유 리터당 할인은 휘발유 리터당 2,000원으로 가정해 비율로 바꿨어요"가 나옵니다. 가정 값은 `tools/data/terms_to_plans.py`의 `FUEL_PRICE_PER_LITER` 하나만 바꿉니다.
- 옮기는 표기: 숫자가 하나인 `리터당 N원`·`휘발유 리터당 N원`·`리터당 N하나머니`. 옮기지 않는 표기: `리터당 최대 N원`, `리터당 N~M원`, 유종별 금액이 다른 줄(`휘발유 60원·LPG 40원`), 원 가치가 확인되지 않은 포인트(1점 1원이 원문으로 확인된 `리터당 N포인트`는 아래 '적립 단위 표기'대로 옮김). 이런 줄은 구간별 금액이나 포인트 가치를 원문에서 확인해 손 검수 계획으로 넣습니다.
- 한도 근거(하나 이상 필요): `cap`(5만원 이상이면 결제금액 한도로 보고 × 요율), `월 N리터`(결제 N × 2,000원, 한도 N × 리터당 금액), `1회(회당·건당) 주유금액 10만원` + `월 n회`(결제 10만원 × n), `월 이용금액 20만원까지`. 근거가 없고 '한도 없음'도 없으면 그 줄은 옮기지 않고 notes에 '리터당·월 한도 미확인'으로 남깁니다(주유로 예산 전체를 채우는 계산 방지).
- 정리본 작성: `value`는 `리터당 60원`처럼 숫자 하나로, 결제금액·횟수·리터 조건은 `limits`에 원문대로 적습니다. 구간별로 리터당 금액이 다르면 줄을 구간마다 나누고 `minimumSpend`를 적습니다.

### 항공 마일리지 원 가치 — 스카이패스 20원·아시아나 16.4원(스카이패스 0.82마일)·크리스플라이어 18원 (2026-12-11 HJ 결정, 아시아나 2026-12-17 변경)

- 항공 마일리지 적립은 **1마일의 원 가치**로 비율을 만듭니다: 대한항공 스카이패스 **1마일 = 20원**, 아시아나클럽 **1마일 = 16.4원**(2026-12-17 결제분부터 아시아나 제휴카드 적립이 대한항공 스카이패스 1:0.82로 바뀌어 0.82 × 20원, 근거: 아시아나 공식 안내 메일 2026-11-20·KB국민카드 약관 변경 안내 2026-12-15. 그 전에는 HJ가 정한 15원). 그 밖의 항공사 마일은 HJ 지시대로 **널리 인용되는 최근 평가값의 가운데 값**을 씁니다(높은 값 말고). 싱가포르항공 크리스플라이어 **1마일 = 18원**: One Mile at a Time(2026-09-02 갱신)은 크리스플라이어·스카이패스를 둘 다 1.3센트로 봐 스카이패스 20원과 같은 20원, AwardWallet(2026-04-08 갱신)은 크리스플라이어 2.58센트·스카이패스 2.86센트로 스카이패스의 0.9배인 18원 — 두 값 중 낮은 쪽 18원. 새 항공사를 넣을 때도 출처 둘 이상을 스카이패스 대비 비율로 맞춰 보고, 값과 출처·날짜를 이 줄에 적습니다. `N원당 M마일` → `M × 원 가치 ÷ N × 100`%(1,500원당 1마일 스카이패스 = 1.33%, 1,000원당 1마일 아시아나 = 1.5%). 화면에는 계획 가정 줄로 "대한항공 스카이패스 마일리지는 1마일 20원으로 가정해 비율로 바꿨어요"(요율 카드는 요율 note)가 나옵니다. 값은 `tools/data/terms_to_plans.py`의 `MILE_WON` 하나만 바꿉니다.
- **아시아나 → 스카이패스 1:0.82 (2026-12-17 결제분부터)**: 카드 혜택 표에 적힌 아시아나 마일 수는 그대로 두고 원 가치만 0.82배로 봅니다(`1,000원당 1마일` 아시아나 = 1.64%, `월 2천 마일` 한도 = 월 32,800원). 결제 계산기(`paymorevent/lib/payment.ts`)는 아시아나만 적힌 줄(또는 프로그램이 적히지 않은 줄에 카드 이름이 아시아나)에 사용자가 고른 항공 마일 값 × 0.82를 씁니다. 스카이패스·대한항공이 함께 적힌 택1 줄은 바꾸지 않습니다. 카드사가 아시아나 카드의 적립 기준 금액 자체를 바꾸면 그 카드 원문대로 고칩니다.
- 한도도 같은 값으로 원으로 바꿉니다: `cap`·구간(`tiers`)·통합 구간(`sharedTiers`)·`sharedCap`의 마일 숫자, `limits`·`conditions`의 `월 2천 마일`·`3만 마일리지`(월 2천 마일 스카이패스 = 월 4만원).
- 어느 항공사인지는 ① 그 줄에 적힌 마일리지 프로그램(`스카이패스`·`대한항공 마일`·`아시아나클럽`·`아시아나 마일`) ② 카드 이름 ③ 줄·카드 이름의 `크리스플라이어`·`KrisFlyer` ④ 같은 카드의 다른 마일리지 줄 순서로 봅니다. 적용처에 가맹점으로 적힌 항공사 이름(`온라인항공(대한항공/아시아나)`)은 보지 않습니다. 한 줄에 두 프로그램이 함께 적힌 택1 줄(`대한항공 1,500원당 1마일 또는 아시아나 1,000원당 1마일`, '발급 시 선택')은 **스카이패스 기준**으로 계산하고 가정 줄에 그렇게 적습니다. 대한항공·아시아나 줄이 따로 있으면 줄마다 제 값으로 계산합니다. 정해지지 않으면 옮기지 않습니다 — 정리본 작성 때 마일리지 줄의 `label`이나 `limits`에 프로그램 이름을 적어 주세요.
- 옮기는 표기: `1,500원당 1마일`·`1천원당 2마일`·`100만원당 200마일`·`1,000원당 스카이패스 1마일`처럼 금액 하나 + 마일 하나. 값 칸에 `1마일`·`1.5마일`만 있으면 **같은 줄의 적용처·조건·한도에 적힌 기준 금액**(`결제건당 1,000원당 스카이패스 1마일리지`, `국내외 가맹점 (1,000원당)`)을 씁니다(2026-12-11). 금액이 둘(`대한항공 1,500원당·아시아나 1천원당`)이면 그 줄의 항공사 이름 바로 뒤 금액을 쓰고, 금액 뒤 마일 수가 값 칸과 다르거나 금액이 없으면 옮기지 않습니다. 정리본을 쓸 때는 값 칸에 `1,000원당 1마일`처럼 금액까지 적는 것이 가장 좋습니다. 카드사 자체 마일처럼 **원문 같은 줄(또는 같은 `group`의 다른 줄)에 원 가치가 적힌 경우**(`1,500원당 1.6 Mile` + `1 HANA Mile = 11원`)는 정한 값 대신 그 원문 값으로 바꾸고 가정이 아니라 원문 값이라고 note에 적습니다. 한도의 `월 7만 5천 마일`·`월 7천 5백 마일`도 한 숫자로 읽어 원으로 바꿉니다. 옮기지 않는 표기: `원당1마일`(금액 없음), `1~2마일`, `국내 1.5·해외 3마일`, 정액 `5천 마일`·연간 보너스(연 1~2회 규칙으로 빠짐), 원 가치를 아직 정하지 않은 다른 항공사. 별도 신청하고 이용료를 내는 부가 적립 서비스(크리스플라이어 '부스터마일즈' — 이용금액의 1% 이용료, 조건에 `서비스 이용료`)도 기본 혜택이 아니라서 옮기지 않습니다(`PAID_ADDON`).

### 적립 단위 표기 — `N원당 M원·하나머니·포인트` (2026-12-11)

- `2만원당 200하나머니`·`1만원당 1,500원`·`1,000원당 12P`처럼 **금액 하나당 적립 하나**로 적힌 줄은 `M ÷ N × 100`%로 바꿉니다(`tools/data/terms_to_plans.py`의 `unit_to_won`). 단위 없이 `10만원당 5천`만 적힌 줄은 같은 줄 `limits`·`conditions`에 `5천 하나머니`·`5천원`처럼 단위가 적혀 있을 때만 그 단위로 봅니다.
- **포인트는 1점 = 1원이 원문으로 확인될 때만** 바꿉니다. 근거는 ① 같은 줄이나 같은 카드 다른 줄의 `10P=10원`·`1P=1원`·`1포인트=1원`(제주항공 J 포인트, 신라삼성포인트) ② 카드사가 1점 1원으로 정한 하나머니·포인트리·마이신한포인트·L.POINT 이름(같은 카드에 본보이·힐튼·블루멤버스·M포인트 같은 다른 프로그램 이름이 없을 때). 1원이 아닌 비율(`10P=5원`)이나 근거 없는 포인트(메리어트 본보이·힐튼·MR·블루멤버스·M포인트·스타벅스 별)는 옮기지 않습니다 — 정리본에 원문의 원 가치 문장을 `conditions`에 적어 주면 다음 변환 때 계산됩니다. `리터당 60포인트`도 같은 근거가 있으면 `리터당 60원`으로 보고 위 주유 가정으로 계산합니다.
- `N원당 M`은 N원을 채울 때마다 M을 주는 단위 적립입니다. 줄에 `월 n회`만 있고 한도 금액이 없으면 **N원 결제 n번**(건당 N원 × 월 n회)으로 한도를 잡습니다(`10만원당 5,000원 · 월 1회` → 월 5,000원).
- 정리본 작성: `value`에 `2만원당 200하나머니`처럼 금액·단위를 함께 적고, 포인트 이름과 원 가치(`1P=1원`)가 원문에 있으면 `conditions`에 그대로 옮깁니다.

### 둘째 달 기준 — 혜택받은 결제는 전월실적에서 뺌 (2026-12-01 08:17 Ahn 결정, 모든 카드)

피킹률은 **첫 달이 아니라 반복되는 상태(둘째 달 이후)** 를 기준으로 계산합니다. 할인·적립받은 결제는 전월실적에 들어가지 않는 것이 기본이라, 혜택을 받으려면 **실적(할인 제외) + 할인 대상 결제**를 따로 써야 합니다.

- 예: 전월 40만원 이상 5% 할인, 월 2만원 한도 → 할인 대상 40만원 + 실적 40만원 = **총 80만원에 2만원 = 2.5%** (첫 달처럼 40만원 안에서 2만원 = 5%로 보지 않음). `test_picking_audit.py` `SecondMonthTest`가 이 예시를 검사합니다.
- **항공 마일리지 적립은 카드마다 원문대로** 봅니다(2026-12-11 HJ). 정리본 `spendExclusions`에 `적립`·`마일`이 들어간 항목이 있으면(예: BC 바로 에어맥스 'MAX 적립 대상 가맹점 이용금액') 마일리지 적립 결제를 실적에서 빼고, 없으면 실적에 넣어 계산합니다(`terms_to_plans.py`가 마일리지 규칙에 `spendExcluded: false`, 판정식 `MILE_SPEND_EXCLUDED`). '할인 받은 금액' 제외는 할인 혜택에만 해당합니다. 그러니 정리본을 쓸 때 실적 제외 목록에 적립·마일리지 문장이 있으면 꼭 옮겨 적어 주세요. 아래 기본값은 할인·캐시백과 손 검수 계획에 그대로 적용됩니다.
- **기본값은 '실적 제외'** 입니다. 카드 `benefitSpendExcluded`·요율/규칙/시나리오 `spendExcluded`에 값이 없으면 빠진다고 보고 계산합니다. 원문에 "할인(캐시백) 적용 금액도 실적에 포함"이 있거나 Ahn이 카드 단위 예외로 정한 카드는 `picking-review.json`의 `benefitSpendIncluded.cards`에 넣고 `why`에 근거를 적습니다(롯데 LIKIT 5종, 아모레퍼시픽 신한카드 — Ahn 2026-12-02: 뷰티포인트 12% 인정·적립 결제 실적 포함). 특정 영역만 실적에 들어가면 그 규칙에 `spendExcluded: false`(모바일 Tmoney 신한카드의 Tmoney App 20% — 원문 '할인적용과 무관하게 전월 이용금액에 포함', Ahn 2026-12-02). 근거 없이 `false`를 적지 않습니다(`terms_to_plans.py`도 더는 적지 않음). **놓치기 쉬운 곳(2026-12-12 HJ 더나은 체크 지적)**: 이 예외는 정리본에 잘 안 적히고 상품 페이지 FAQ·기사에만 있는 경우가 많습니다. 카드 혜택을 검수할 때 원문·기사에서 "할인받은 금액도 실적 인정·포함"을 꼭 찾아보고, 있으면 정리본 `spendBasis`에 문장을 남기고 `benefitSpendIncluded`에 근거와 함께 넣습니다. 일부 영역만 빠지면(라이프핏 체크: 자동납부만 실적 제외) 카드는 넣고 그 규칙만 `spendExcluded: true`(`picking-review.json` `plans`). 정리본 안에서 '포함'과 '제외'가 어긋나면 넣지 않고 원문 확인 전까지 기본값을 둡니다(K-TEEN 체크).
- **여러 영역**: 영역마다 `min(한도, 요율×사용액)`을 지키며 한도까지 쓰는 배분을 찾되, 실적 밖에서 따로 쓰는 영역은 **그 요율이 전체 피킹률보다 높을 때만** 넣습니다(낮은 요율 영역을 더 쓰면 혜택 합은 늘어도 피킹률은 떨어짐). **월 한도 없는 적립도 예외가 아닙니다.** 실적이 필요하면 혜택 대상 매출을 전월실적과 분리하고, 한도 소진액이 없을 때는 실적액과 같은 금액을 별도로 결제하는 구간으로 비교합니다. 실적용 결제에는 기본 적립도 더하지 않습니다. 무실적 요율은 별도 대안입니다. 예: 우체국 개이득 2종은 실적 100,000원 + 혜택 원매출 33,334원에 월 통합 10,000원(7.50%). 실적 10만원에 300원을 더한 7.72%가 아닙니다.
- **실적 구간이 여러 개**면 구간마다 `혜택 ÷ (실적 + 할인 대상 결제)`를 계산하고 가장 높은 값을 최고 피킹률로 씁니다.
- **혜택 대상 금액을 모르는 시나리오**('이마트 계열 최대 5만원'처럼 정액 한도만 있는 줄)는 할인 대상 결제를 실적과 같은 금액으로 가정합니다. **렌탈·통신·구독·보험 같은 자동납부 정액도 같습니다**(2026-12-01 08:38 Ahn 결정 '렌탈은 보수적으로'): 예전의 '청구액 = 할인액' 가정(실적 + 할인액)은 쓰지 않고, 청구액을 실적과 같은 금액으로 봅니다(예: 전월 30만원·렌탈 월 1만원 할인 → 30만 + 30만 = 60만에 1만 = 1.67%). 원문에 월 최소 청구액 조건(자동납부 줄의 '렌탈료 3만원 이상 자동이체 시')이 있으면 그 금액을 시나리오 `benefitSpend`로 적고 그 값을 씁니다(`terms_to_plans.py`가 조건 문장에서 자동으로 읽음, 건당 조건은 제외). 실적 밖 결제를 더한 실제 총액이면 `totalSpend`(실적보다 큰 값)를 적습니다. **요율 1(1원당 1원)에 월 한도로 적은 자동납부 정액 `rewardRates` 줄도 같은 기준입니다**: 예전에는 '실적 + 할인액'(30만 + 7천원에 7천원 = 2.28%)으로 계산됐지만, 이제 화면(`catalog-model.ts`)과 `picking_audit.py` 모두 '실적 + 실적'(60만에 7천원 = 1.17%)으로 나눕니다(2026-12-11 전수검사, KB·현대 통신·렌탈 PLCC 28장).
- 정액·입장형·쿠폰형 제외(아래)와 함께 적용합니다. 화면(`catalog-model.ts`·`spending-allocation.ts`)과 `picking_audit.py`를 같이 고치고 1,579장 값이 같은지 확인합니다.

### 주 단위 실적과 월 통합 한도는 별개

- 주 단위 혜택은 **실적 산정 기간, 혜택 적용 기간, 캐시백 한도 기간**을 별도로 확인합니다. 같은 주 월~금 실적을 같은 주 토·일 결제에만 적용하는 약관을 전월실적 또는 건당 최소결제로 옮기지 않습니다. 주 1회 *지급*도 결제 1건 또는 주별 한도라는 뜻이 아닙니다. `minimumSpend`·`tiers`는 전월실적 전용이므로 주간 구간은 해당 혜택의 조건에 금액·요율별로 기록합니다.
- 롯데 Weekly 체크카드(국내·Visa·UnionPay) 예: 평일 5만 이상~10만 미만 / 10만 이상~20만 미만 / 20만원 이상 → **같은 주 주말 결제의 0.5% / 1% / 2%**. 한 주 평일 20만 + 주말 100만원이면, 월 통합 2만원 ÷ 120만원 = **1.67%**. 4주 모두 평일 20만 + 주말 25만원씩이면 2만원 ÷ 180만원 = **1.11%**. 한도를 매주·구간·브랜드별로 더하거나, 평일 기준금액만 분모로 쓰지 않습니다. 첫 주 유예와 e-쿠폰·정액 할인도 대표율에서 제외합니다.
- 주간 실적이 확인되면 두 자동 월 모델 변환기가 보류합니다. 원문·실적과 대상 지출 분리·월 합산 한도·재현 가능한 주별 배분을 검수해 `picking-review.json`의 카드별 덮어쓰기로 이전 시나리오/자동 모델을 교체합니다. 주별 입력 없이 월 합계만 받는 일반 계산기로는 월 혜택을 외삽하지 않습니다.

### 통합 한도·조건부 혜택 검수 (A12–A14)

[이번 적용 사례와 후속 검수 목록](picking-scope-review.md).

- ‘통합 한도’라는 제목이 같아도 **적용 서비스와 실적 구간이 같다는 원문**이 있어야 하나로 묶습니다. 상품별 · 조건별 한도 지도를 만들고 각 구간에서 열리는 영역, 월 합산과 업체/영역별 하위 한도, 건당 최소 결제, 실적 포함/제외를 각각 확인합니다. iM 부자되세요 홈쇼핑 신용은 홈쇼핑 업체당 월 5만원·6사 합계 월 30만원과 생활 공유 월 1/2/3만원을 분리합니다.
- 그룹 상한이 개별 한도를 늘려 주지 않습니다. 부산 부자되세요 홈쇼핑 신용의 쇼핑 합산 월 2만원 구간도 백화점 월 1만원, 온라인·소셜 각각 건당 2천원·월 2회이므로 실제로는 최대 1.8만원입니다. 주말·공휴일 요율을 평일 전체에 적용하지 않습니다.
- 같은 그룹을 공유하는 혜택은 그룹 검증 없이 개별 월최대 시나리오나 무실적 요율로 변환하지 않습니다. 해당 실적 구간의 정액/합산 한도가 누락이면 이전·상위 한도, 다른 혜택 한도, 결제한도로 메우지 않습니다. 월 한도와 결제액 한도(예: 롯데 체크플러스 주유 결제 일 30만/월 100만원)를 구별합니다.
- `전전월`·최근 N개월 평균·이용일 기준 92일 등은 표준 전월 실적으로 자동 변환하지 않습니다. 혼합 상품은 혜택별 산정 기간을 원문대로 남깁니다. 롯데 SUPER PLUS는 반복 사용 비교율과 달력상 실제 두 달 시차를 함께 표시합니다.
  - 단, 카드사 공통 안내인 '교통카드(후불교통)는 전전월 이용분 반영'은 교통 요금 청구 시차일 뿐 실적 기간이 두 달 전이라는 뜻이 아닙니다. `spendBasis`에 '교통'과 같은 구절에 나온 `전전월`은 전월 실적으로 봅니다(`tools/data/qualification_period.py`의 `two_month_lag`, 2026-12-11). 교통 외 혜택의 실적 기간 자체가 전전월이면 지금처럼 원문대로 적습니다.
- 원래 제휴 할인액을 그대로 돌려주는 혜택은 카드 사용액의 고정 %가 아닙니다. 케이뱅크 KT 더블혜택은 100만원 구간 **통신 20%·월 2만원**과 **실제 KT멤버십 사용액에 연동되는 두 영역 각 월 2만원**을 분리합니다. 6만원은 세 영역 조건이 모두 맞는 경우의 합산 상한이며 고정 6%가 아닙니다. 증명 가능한 통신비 예시는 일반 비교에, 조건부 한도는 혜택 표에 표시합니다.
- 전수 검수에서 A12(산정 기간·조건부·공유 이름 충돌), A13(혜택의 실적 조건이 계산보다 높음), A14(확인된 공유 범위에 그룹 누락)를 확인합니다. 새 모델은 대표 요율만 보지 말고 **최저·상위 구간, 같은 그룹 두 항목 동시 사용, 검수된 목록·상세 수치 일치**를 테스트합니다. 기존 경보는 원문 검수 대기열이며, 확인 전 수치 일괄 대체 금지.

### 2026-12-08 7일차에서 정한 것 (통합 한도·서비스 타입·오탐 방지)

- `통합 한도` 열이 **행마다 다른 금액**(예: 트래블GO 체크 편의점 5천·구독 5천, 커피·대중교통은 공란)이면 영역별 한도입니다. 같은 금액이 모든 행에 걸려 있을 때만 `shared`/`sharedTiers`로 묶습니다(`hana-18062`는 묶지 않음, `hana-15005`·`hana-16351`·`hana-16736`은 5천 하나머니가 공통이라 묶음).
- **A/B/C 서비스 타입(택1) 카드**는 한 타입만 정리본에 담겨 있으면 나머지 타입 줄을 `limits`에 "B type 선택 시"처럼 조건을 적어 신설합니다. 타입 전체를 한 혜택으로 합치지 않습니다(`ibk-756008`).
- 서비스 타입이 여러 개인 카드(`원더카드 2.0` LIVING·FREE+·HAPPY+ 등)는 모드별 표를 한 표에 합치면 선택 조합이 겹쳐 피킹률이 부풀려집니다. 모드 구분을 유지한 채로만 손대고, 구분 없이 합칠 수 있으면 보류로 남깁니다.
- 원문 PDF가 **5,000자 미만**이라 카드 표 일부만 담고 있으면, "정리본 수치가 원문에 없다"를 수정 근거로 쓰지 않습니다(`cu-6` 4,713자, `suhyup-956` 1,045자).
- 카드사 **통합 페이지**(삼성 `window.__NUXT__` 전 카드, KB 셸, BC 목록)의 업종·요율은 다른 카드 것이 섞입니다. 업종 누락(D) 판정은 카드 전용 PDF가 있을 때만 합니다.
- 무료 API가 **429·빈 응답**(`finish_reason=length`인데 content 없음 = 추론 토큰 소진)이면 같은 요청을 반복하지 않고, 숫자 정규화 대조(금액·요율·한도)와 원문 발췌 확인으로 확정합니다. `max_tokens`를 늘려도 추론 모델은 더 느려지므로, 빠른 비추론 모델(`minimax-m3.1-flash`)을 먼저 씁니다.

### 2026-12-14 13일차에서 정한 것 (원문 정적 경로·국민행복 A/B/C)

- **롯데카드 상품설명서는 카드 코드로 바로 받습니다**: `https://image.lottecard.co.kr/UploadFiles/cardProvisionPath/<vtCdKndC>.pdf` (`vtCdKndC`는 카드 DB `sourceUrl`의 `?vtCdKndC=P12345-A12345` 값). 상세 페이지를 열지 않고 `pymupdf`로 텍스트를 뽑습니다(카드당 5,000~38,000자). 신형 코드(`P15xxx`·`P16xxx`)는 404이므로 그때만 상세 페이지를 브라우저로 엽니다. 국민행복카드처럼 이미지 PDF(텍스트 1자)인 카드는 이 경로로 대조하지 않습니다.
- **새마을금고(MG)는 정적 청크 맵에 카드 코드가 모두 있습니다**: `assets/js/PMWCARD060201-*.js` 안 `f = { PMW<PRDT_CD>: () => import("./PMW<PRDT_CD>Prdt-<hash>.js") }`. 코드를 모르면 이름으로 찾습니다(`더나은 체크카드` = **103043**). 혜택 표는 `PMW<코드>Prdt-*.js`의 `VxAccordion` HTML 안에 있고, `card_<코드>_v.js`는 이미지 파일입니다. 129개 코드가 들어 있어 MG 카드 16장은 브라우저 없이 전부 읽을 수 있습니다.
- **`docDate`는 원문 준법심의필 날짜로 적습니다**: MG 16장 중 16장이 다른 날짜(수집일)로 적혀 있었습니다. 원문 문장은 `새마을금고중앙회 준법심의필 제26-081호 (2026.11.09)`처럼 나오므로 이 날짜를 씁니다.
- **국민행복카드(One Card-Multi Service)는 발급사마다 A/B/C 표가 있습니다**: IBK(BC 발급)는 `bccard.com/app/card/CreditCardMain.do?gdsno=<번호>&mbkNo=003`·`CheckCardMain.do` 가 정적이라 A(for baby)·B(for children)·C(for green life) 표를 그대로 읽습니다. 정리본에는 A/B/C 줄을 모두 적고, B·C 줄은 `conditions`에 "B type 선택 시"를 적어 계산은 대표 타입(A)만 쓰게 합니다. NH(12일차)·IBK(13일차)에서 같은 누락이 있었으니 광주·롯데·하나 국민행복카드도 같은 구조인지 확인합니다.
- **주 단위 혜택은 `conditions`에 적습니다**: 롯데 Weekly 체크처럼 평일 실적에 따라 주말 캐시백이 달라지는 카드는 `minimumSpend`·`tiers`(전월실적 전용)에 주간 구간을 넣지 않고 `limits`·`conditions`에 "같은 주 평일 5~10만 0.5%…"로 적습니다(14장 '주 단위 실적과 월 통합 한도는 별개').
- **무료 API로 표를 통째로 뽑는 것은 아직 이릅니다**: NVIDIA 무료 모델에 카드 1장(6,000자)은 답하지만 2장 이상 묶으면 `finish_reason=length`로 내용이 비고, 나온 결과도 통합 한도·전월실적을 빠뜨립니다. 정리본 신설은 원문을 직접 읽고, 무료 API는 후보 찾기(어느 줄이 문제인지)에만 씁니다.

### 반드시 지키는 여섯 가지

1. **실적 조건 영역 ≠ 혜택 영역**: "국내 전월실적 100만원 초과 시 해외 4%"처럼 조건이 다른 영역에 걸려 있으면 그 요율에 `minimumSpendArea: '국내'`와 `minimumSpendAreaRewardUnits`(국내 실적에 붙는 기본 적립률, 예 1.2)를 적습니다. 그러면 계산은 **국내 실적 + 같은 금액을 혜택 영역에** 쓴 경우가 되고, 국내 실적의 기본 적립은 해당 매출이 실적에 포함된다는 명시적 근거가 있는 경우에만 더합니다. 조건 금액을 혜택 영역에 그대로 쓴 것으로 계산하면 없는 피킹률이 나옵니다.
2. **수수료 면제(`feeWaiver`)는 적립률에 섞지 않기**: `rewardUnits`는 안내문의 적립·할인률만, 면제는 `feeWaiver`(rate·minimumSpend·공식 원문 URL·note·verified)로. 면제는 `verified`이고 `feeWaiver.minimumSpend <= 요율 minimumSpend`일 때만 더해집니다. 확인 전(`verified` 아님) 면제는 더하지 않으며, `rewardComponentsPending: false`인 카드는 면제를 뺀 값을 가정 줄과 함께 보여주고(목록·상세 동일), 값이 없거나 `true`면 피킹률을 비웁니다(2026-12-11, 목록과 상세가 다르던 60여 장 정리).
3. **`rewardRates` 일부 + `rewardModelComplete` 없이 두지 않기**: 한도가 걸린 요율이 있는데 완성 표시가 없으면 피킹률이 비거나 낮은 기본률만 나옵니다. 다 채웠으면 `true`, 아직이면 `rewardCoveragePending: true` + `rewardCoverageNote`.
4. **통합 한도를 영역별로 더하지 않기**: `shared`가 있는 카드(예: 생활 통합 월 1만원)는 `picking-review.json`의 `plans`로 배분합니다. `terms_to_rules.py`는 통합 한도·건당/횟수 제한 카드를 자동 변환에서 뺍니다.
5. **5% 초과는 근거와 함께**: 한도 없는 5% 초과, 캡을 다 채우는 비현실적 가정 금지. 5%를 넘으면 한도·구간·실적 조건을 `note`/`calculationValidation.evidence`에 적습니다.
6. **바꾼 뒤 전수 검사**: `python3 tools/data/picking_audit.py` → 새 A1·A2·A3가 없어야 합니다. 요약은 `docs/picking-audit.md`에 남깁니다.

### 정액·입장형 혜택 제외 (2026-12-01 Ahn 결정, 모든 에이전트·모든 카드)

일상 사용액에 비례하지 않는 혜택은 최소 결제금액을 가정해 %로 바꾸는 순간 피킹률이 부풀려집니다(예: 영화 7,000원 할인 ÷ 1만원 = 70%, 아웃백 20% 월 4만원 한도로 13%대 대표값). 이런 혜택은 **혜택 표에는 그대로 보여 주고 피킹률 계산에서만 뺍니다.** 판정은 `paymorevent/lib/catalog-model.ts`의 `pickingExclusion()`과 `tools/data/picking_audit.py`의 `picking_exclusion()`이 같은 식으로 합니다(같은지 `test_picking_audit.py`가 검사).

| 구분 | 빼는 것 | 남기는 것 |
|---|---|---|
| ① 업종(이름의 업종이 **모두** 해당할 때) | 패밀리레스토랑·지정 외식 브랜드(아웃백·VIPS·애슐리·CJ 외식·더플레이스·매드포갈릭·특급호텔·공항 레스토랑, 호텔 식음료·호텔 F&B·식음업장), 호텔 객실 직접 예약 할인(호텔 예약사이트와 같은 기준), 영화관(CGV·메가박스·롯데시네마 등), 놀이공원·테마파크·워터파크·아쿠아리움·동물원·전시·박물관·공연·스포츠 관람·골프·스키·키즈파크·사우나(기존 `NICHE_PICKING` 포함) | '영화·외식·편의점'·'통신·영화 5%'처럼 일상 업종과 한 요율로 묶인 혜택. 일반 '외식'·'음식점' |
| ② 형태(업종 무관) | 무료 제공·무료 입장·동반 1인·1+1·바우처·웰컴(첫 결제) 혜택, **연·년·매년·연간 n회** 제한 혜택(특히 연 1~2회 — 아래 참고), 건당 정액 쿠폰형은 **비율과 관계없이 모두**(영화 4,000원÷1만원, 의료 1,000원÷3,000원, 주유 3,000원÷3만원, 마트 5,000원÷10만원, 커피 건당 무료 — 2026-12-01 08:17 Ahn 결정으로 20% 기준 폐지) | 통신·보험·렌탈·구독·교통·공과금·관리비처럼 매달 같은 금액이 나가는 자동납부 정액 |
| ③ 손 검수 시나리오(`pickingScenarios`) | 구성 항목(`components`) 중 ①·②에 해당하는 금액을 합계에서 뺌(예: taptap O '영화' 1만원) | 나머지 항목 |

- **쿠폰으로 주는 % 할인·현장할인형도 뺍니다(Ahn 결정 2026-12-01 17:01).** ① e쿠폰·전자(할인)쿠폰·할인쿠폰·모바일쿠폰·전용 쿠폰처럼 **쿠폰을 받아 써야 하는 할인은 % 요율이어도** 피킹률에서 뺍니다(예: 롯데 포인트플러스 체크 '롯데백화점 5% · 월 2매 e-쿠폰'). ② 원문에서 매장 결제 시 바로 차감되는 **현장할인**이라고 확인된 혜택도 전부 제외합니다. '현장(즉시)할인', '현장에서 5% 할인', '현장 결제 시 즉시 할인'과 같은 표현 및 일부 매장·품목 제외 조건이 붙은 현장할인도 포함합니다. '현장결제'만 있거나, 매장 할인 후 금액에 별도로 붙는 카드사의 결제일·청구할인은 제외하지 않습니다. '즉시할인'의 방식이 불명확하거나 혜택이 한 줄에 섞여 있으면 원문으로 나눈 뒤 판정합니다. 카드 상세의 혜택 안내에는 원문 혜택을 유지하고 '피킹률 제외'를 표시합니다.
  - 판정식: `catalog-model.ts` `couponOnsite()` ↔ `picking_audit.py` `coupon_onsite()`(`ONSITE_DISCOUNT`·`COUPON_FORM`·`CLAUSE_SKIP`, 같은 식인지 `test_same_rules_as_screen`이 검사). 요율·규칙 이름과 note를 봅니다.
  - 이름·note에 단서가 없는 줄(정리본 한도·조건 칸에만 'e-쿠폰'·'현장할인'이 있는 줄)은 `python3 tools/data/coupon_onsite.py`가 정리본을 읽어 `picking-review.json` `termsExclusions`(카드·혜택 이름·이유)를 만들고, 빌드(`scripts/picking-review.mjs` `markTermsExclusion`)와 검수(`apply_verified_rules`)가 같은 이름의 요율·배분 규칙·시나리오 및 시나리오 구성 항목에 `pickingExclude`를 붙입니다. 청구할인 등 실제 별도 혜택의 예외는 카드사 원문을 기록한 뒤에만 `pickingExclude: false`로 유지합니다. 합산 예시에 현장할인분이 섞여 있으면 그 금액만 제외하며, 요율 또는 금액을 분리할 수 없으면 합산 예시를 공개하지 않습니다.
  - `termsExclusions`에 손으로 적은 줄(이유가 `정리본 `으로 시작하지 않음, 예: 장기할부·대출 잔액·플랜할인 이용 조건 혜택)은 `coupon_onsite.py`를 다시 돌려도 그대로 남습니다. 배분 계획·시나리오로만 계산되는 카드는 `rules`(요율 줄에만 적용) 대신 이 목록으로 뺍니다(2026-12-01 롯데 재수집).
  - 변환기(`terms_to_plans.py` `place_exclusion()`·`terms_to_rules.py`)도 같은 판정(`terms_coupon_onsite()`)으로 `pickingExclude`를 달아, 다음 재생성부터는 목록 없이도 빠집니다. 검사 **A8**이 정리본 쿠폰형·현장할인형 줄이 계산에 남으면 잡습니다(0건 유지).
  - 부착형·부가카드(예: 카카오뱅크 롯데 터치카드)는 자체 혜택이 없으면 모카드 혜택을 옮겨 적지 않고 `cardOverrides`로 피킹률을 비운 뒤 모카드 안내를 혜택 표 첫 줄에 둡니다.
- **면세점 할인도 뺍니다(Ahn 결정 2026-12-01 17:12, 모든 카드사).** 면세점 할인은 현장 제시·쿠폰·멤버십 등급으로 주는 경우가 대부분이고 일상 결제가 아니므로, 혜택 이름이나 적용처가 **면세점뿐**인 줄(예: 롯데포인트 플러스 '롯데면세점 5~10% 현장할인', 신한 The ACE BLUE LABEL 'JDC 면세점 8%', KB Rose Gold '온라인 면세점 5%')은 % 요율·배분 규칙·시나리오 모두 피킹률에서 뺍니다(이유 '면세점 할인'). 면세점과 일반 업종이 섞인 줄(예: '백화점·면세점')은 남깁니다.
  - 판정식: `catalog-model.ts` `dutyFreePlace()` ↔ `picking_audit.py` `duty_free_place()`(`DUTY_FREE`·`DUTY_FREE_BRAND`). 이름을 `·`·`,`·`/`·`및`으로 나눠 모든 조각이 면세점(또는 롯데·신라·신세계·현대·동화·JDC·공항·시내·인터넷 같은 면세점 상호)일 때만 뺍니다. 정리본 `terms_coupon_onsite()`도 같은 판정으로 변환기 `pickingExclude`를 답니다.
  - 적용 결과(2026-12-01): 롯데포인트 플러스 5.0% → 없음, 신한 The ACE BLUE LABEL 4.35 → 3.57%, 신협-신한 The CLASSIC+ 3.2% → 없음, MG+ BLACK 6.25 → 5.67%, KB Rose Gold 4.58 → 4.44%(`docs/lotte-audit-2026-12-01.md`).
- **지정 외식 브랜드에 생어거스틴을 더했습니다(2026-12-01 롯데 전수 점검).** 롯데카드 '혜택더하기'(생어거스틴 10%)가 쌍용자동차 AUTO 롯데카드의 5.0% 근거였습니다.
- **호텔 식음료·호텔 객실 할인도 같은 기준으로 뺍니다(2026-12-11, 특급호텔 레스토랑·호텔 예약사이트 결정의 연장).** 라벨이 '호텔 식음료'·'호텔 F&B'·'호텔 식음업장'(`FLAT_PLACE`)이거나 '호텔 객실'(`NICHE_PICKING`)인 줄입니다. 지정 호텔 몇 곳의 직접 예약·식음업장 할인이 카드 대표 피킹률이 되던 것을 막습니다(하나 CLUB1카드 200 '포시즌스 5%'). 체인 적립처럼 '아코르 호텔 숙박·식음 적립'은 이 이름에 걸리지 않아 남습니다.
- **쿠폰형은 건당 정액만입니다(2026-12-01 15:47 점검).** `전월 이용금액 50만원 이상`처럼 **전월실적 조건만 있고 건당 최소 결제가 없는 월 정액**(예: 에스원 보안서비스 요금 월 1만원, 결제계좌 캐시백 월 11,000원)은 쿠폰이 아닙니다. 변환기(`terms_to_plans.py` `monthly_flat()`)는 전월실적을 최소 결제로 읽지 않고 `월 정액 N원 ÷ 전월실적 M원`으로 적고 월 한도 = N원으로 둡니다. 둘째 달 기준이라 N ÷ (M + M)이 됩니다. 분기·반기·연·건당·n회 혜택은 여기 해당하지 않습니다.

- **자동으로 빠집니다.** 데이터에 따로 표시할 필요가 없고, 다른 에이전트가 넣은 카드도 같은 기준으로 다시 계산됩니다. 계산 가정 줄에는 "정액·입장형인 …은 계산에서 뺐어요", 피킹률 표 아래에는 "제외: …", 혜택 표 해당 줄에는 '피킹률 제외'가 붙습니다.
- **판정이 틀린 줄만 손으로 고칩니다.** 요율(`rewardRates`)·배분 규칙(`spendingPlans[].rules`)·시나리오에 `pickingExclude`를 적습니다: 문자열(이유)이면 빼고, `false`면 자동 판정과 달리 남깁니다. 요율은 `picking-review.json`의 `rules[].set`, 배분 규칙은 `plans[].rules`로 넣을 수 있습니다. 근거(원문 URL·쪽)를 `note`에 함께 적습니다.
- 수집 단계에서는 이런 혜택을 %로 바꾸거나 빼지 말고 원문대로 표에 적습니다(7장). 위 15-3('정액은 `spendingPlans`로')로 이미 만든 계획도 계산 때 자동으로 빠지므로 지우지 않습니다.
- **라벨이 일반 업종이고 적용처만 정액·입장형인 줄**(예: 라벨 '외식', 정리본 `place` '아웃백·빕스·온더보더'; '키즈할인' → 키즈파크)은 이름만으로는 판정이 안 됩니다. 정리본 변환기(`terms_to_plans.py`·`terms_to_rules.py`)가 적용처를 보고 해당 규칙에 `pickingExclude`를 달고, 손 검수 요율은 `picking-review.json` `rules[].set`으로 답니다. 전수 검사 **A8**이 '정리본 적용처가 정액·입장형인데 계산에 남은 혜택'을 보여 주며 0건이어야 합니다. 같은 라벨에 일반 업종이 섞인 줄(예: '영역별' 5줄 중 '영화')은 A8이 판정하지 못하므로 정리본 라벨을 업종별로 나눠 적어 주세요.
- 전수 검사의 **A7**이 이 규칙으로 뺀 카드·항목을 보여 줍니다. 기준을 바꾸면 두 파일(`catalog-model.ts`·`picking_audit.py`)을 같이 고치고 `python3 -m unittest test_picking_audit`(tools/data에서)로 확인합니다.

### 연 1~2회 부가 혜택 제외 (2026-12-01 Ahn 결정, 모든 에이전트·모든 카드)

**1년에 한두 번만 주는 혜택은 월간 피킹률의 재료가 아닙니다.** 생일·기념일 이벤트, 연간 바우처·기프트·캐시백, 연 1~2회 라운지·무료입장·할인처럼 **연 1~2회만 제공되는 부가적인 카드 자체 혜택**은 혜택 표에는 그대로 보여 주고 **월간 피킹률 계산에서만 뺍니다**. 한 번 받는 금액을 매달 받는 것처럼 넣으면 그 카드의 피킹률이 몇 배로 부풀려집니다.

- **판정은 자동입니다.** `paymorevent/lib/catalog-model.ts`의 `ANNUAL_ONLY`와 `tools/data/picking_audit.py`의 `ANNUAL_ONLY`가 같은 식으로 보고(같은지 `test_picking_audit.py` `test_same_rules_as_screen`이 검사), 요율·배분 규칙·시나리오에서 해당 항목을 뺍니다(이유 `연 1~2회 부가 혜택`).
- **표기는 하나로 보지 않습니다.** `연 1회`만 아니라 `년 1회`·`매년 1회`·`연간 2회`·`연 1~2회`·`연 최대 2회`·`반기 1회`를 모두 같은 뜻으로 읽고, 이름·조건·메모 어디에 적혀 있어도 잡습니다. `월 1회·연 6회`처럼 **월 단위로 나눠 쓰는** 조건은 기존 '연 n회' 규칙이 뺍니다.
- **자동납부 영역이어도 뺩니다.** 통신·렌탈·구독은 월 청구액이 같아 남기지만, 그 혜택이 연 1~2회뿐이면 월간 혜택이 아니므로 뺍니다(판정 순서: 업종 → 연 1~2회 → 자동납부).
- **변환기는 옮기지 않습니다.** `terms_to_plans.py`(이름·조건·적용처 어디에 적혀 있어도)와 `terms_to_rules.py`가 이런 줄을 계획·요율로 만들지 않고 `notes`에 이유를 적습니다. '택1'은 조건 칸에 있을 때만 고르는 혜택으로 봅니다(적용처의 '온라인 또는 오프라인 택1'은 채널 선택이라 남김).
- **전수 검사 A11이 0건이어야 합니다.** A11은 계산에 실제로 쓰이는 요율·규칙·시나리오와, 같은 이름의 정리본 혜택 줄(횟수가 적용처에만 적힌 경우 포함)을 함께 보고 '연 1~2회 부가 혜택이 남은 카드'를 보여 줍니다.
- **사례 — AK IBK 체크카드(`ibk-756118`)**: 정리본이 `1회 이용금액 2만원 한도`를 **할인 한도**로 옮겨 베이커리·커피를 각 월 4만원(10%)으로, `AK플라자 5% 즉시할인`을 **한도 없는 요율**로 잡아 월 6만원 혜택이 나왔습니다(전월 100만원 구간 9.0%, 30만원 구간 6.67%). 원문은 5%·3%·생활서비스(베이커리·커피) 할인을 모두 **월간 통합할인한도(전월 30만원 1만원 / 100만원 2만원)** 안에서 지급하고, 영화(월 1회·연 6회)·놀이공원(현장 할인)은 연·입장형 혜택입니다. `verified-card-rules.json.gz`에 통합 한도 그룹으로 다시 적어 **2.38%(전월 30만원) / 1.52%(100만원)** 가 됐습니다.
- **연간 금액 한도만 있는 줄도 월 혜택으로 옮기지 않습니다(2026-12-11).** `할인금액 연 100만원 한도`·`연 2만원`처럼 월 한도 없이 **연간 금액 한도만** 적힌 줄(또는 `annualCap`만 있는 줄)은 그 금액을 월 한도로 읽으면 열두 배가 됩니다(하나 CLUB1카드 200 기내면세점 10%가 '월 100만원 한도'로, 간호협회 신한카드 RN 협회비 20%가 '월 2만원'으로 읽혔음). `terms_to_plans.py` `annual_limit()`이 `capScope: "연"`과 같이 '연간 금액 한도 — 월 혜택 아님'으로 빼고 `notes`에 적습니다. 월 한도가 같이 적힌 줄('월 1만원, 연 10만원')은 월 한도로 계산합니다. 경차 유류세 환급(연 30만원)처럼 큰 혜택도 같은 이유로 빠지니, 월 한도로 나눠 계산하려면 근거를 적어 손 검수 계획으로 넣으세요.
- **법인카드 한도·가족카드 전용 줄은 본인 개인카드 계산에 쓰지 않습니다(2026-12-11).** `적립한도 없음(법인 연 6만 마일)`의 괄호 속 법인 한도는 읽지 않고(`CORPORATE`), 개인은 '한도 없음'으로 봅니다. 조건에 '가족카드 회원만'·'가족카드 전용'이 있거나 라벨이 '(가족카드)'인 줄(`FAMILY_ONLY`)은 계획·요율에서 빼고 `notes`에 '가족카드 회원 전용'으로 적습니다. 수집할 때 가족카드 전용이면 조건 칸에 '가족카드 회원만'을 그대로 적어 주세요.
- **건(capScope `건`) 한도의 '1회 N원'은 결제금액 한도입니다.** `1회 이용금액 2만원 한도`를 할인액 2만원으로 쓰면 네 배가 됩니다 — 비율을 곱해 건당 할인액으로 바꿉니다(10%×2만원=2,000원, 월 2회면 4,000원). `terms_to_plans.py`가 이 줄을 자동으로 바꾸고, 월 한도 줄의 '1회 N원까지'(할인액 한도일 수 있음)는 그대로 둡니다.

### 건(`capScope: "건"`) 한도 오매핑 (2026-12-01 Pickle · Ahn 지적)

`capScope: "건"`은 **건당 혜택(할인·적립) 한도**일 때만 씁니다. 정리본을 옮길 때 아래 세 가지를 '건당 한도'로 적으면 약관에 없는 한도가 화면에 뜨고 계산도 부풀려집니다.

- **결제금액 한도** — '1회 이용금액 2만원 한도'(AK IBK 체크 10% → 건당 2,000원), '1회 이용금액 20만원 한도'(The CJ-현대카드M Edition2 CJ 외식 20% → 40,000원), '건당 10만원 한도'(대구단디 체크 주유 2% → 2,000원), '1회 주유매출 10만원까지'(대백-iM 뱅크카드 주유), '1회 이용금액 10만원 이내'(키스해링 주유), '매출 건당 10만원까지 할인 적용'(공무원연금체크 주유).
- **이용금액의 %로 정해지는 월 한도** — 올마이쇼핑 카드 (해외): '다' 할인 5%(한도 = 지난달 쇼핑업종 외 이용금액의 5%)와 '더' 할인 해외 10%(한도 = 지난달 쇼핑업종 이용금액의 5%)에 **건당 할인 한도는 없습니다**. 정리본이 '건당 2만원'을 할인 한도로 적어 화면에 '건당 2만원'이 띄고 피킹률이 3.64%로 잡혔습니다. 지금은 `cap: null`·`capScope: "월"`로 두고, 두 한도의 합(지난달 이용금액의 5% — 전월 50만원이면 2만5천원)을 월 한도로 본 **2.5%** 입니다(`picking-review.json` `cardOverrides`).
- **리터당 요율의 큰 금액** — 리터당 40~60원 요율에 붙은 '건당 10만원 한도'는 결제금액 한도입니다. 리터당 줄은 `cap`에 할인액 한도(예: 월 2만원)만 적고, 결제금액 조건('1회 주유금액 10만원 · 월 2회', '월 이용금액 20만원까지', '월 100리터')은 `limits`에 원문대로 남깁니다. 변환기는 휘발유 리터당 2,000원 가정으로 이 조건을 한도로 바꿉니다(2026-12-11).
- 전수 검사 **A15**가 이 세 가지를 잡습니다(0건 유지). A15는 ① '1회·건당 + 금액 종류 + N원 한도/까지/이내'에서 N이 `cap`과 같은 줄, ② `limits`·`conditions`에 '이용금액의 N%'가 있는데 `cap`이 있는 줄, ③ 리터당 요율인데 `cap`이 5만원 이상인 줄을 모읍니다.

### 원문 경로 — 발급사별로 이렇게 연다 (2026-12-05 3일차 검수)

상세 페이지를 정적으로 받았을 때 혜택 표가 보이지 않는 발급사는 아래 경로로 엽니다(2일차까지 ‘막힘’으로 남겼던 곳 포함).

- **삼성카드**: 상세 HTML의 `<script>window.__NUXT__=…</script>` 안에 혜택 탭 HTML이 이스케이프된 채 들어 있습니다. 이 스크립트를 지우기 전에 본문을 꺼내 `\uXXXX`를 풀고 태그를 벗기면 혜택 표·한도표가 나옵니다(스크립트 제거 후 태그만 벗기면 카드 이름만 남습니다). **`\uXXXX`를 먼저 문자로 바꾼 뒤 태그를 벗기세요** — 먼저 latin-1로 인코딩하면 한글이 사라지고 숫자만 남습니다(2026-12-06 4일차).
- **우리카드**: 카드 상세는 혜택 탭을 스크립트로 그리고 아코디언으로 접습니다. 브라우저로 `H1CRD101S02.do?cdPrdCd=<상품코드>`를 렌더한 뒤 **`document.body.textContent`**(innerText 아님)를 읽으면 접힌 아코디언 내용까지 들어 있습니다. 정리본이 1~3줄로 얕게 담긴 카드가 많으니 항목을 빠짐없이 옮깁니다.
- **신협(`cu.co.kr`)·부산은행**: 상품설명서가 이미지 PDF입니다. `pymupdf`로 페이지를 PNG(약 110dpi)로 렌더해 표를 눈으로 읽습니다.
- **IBK·iM(BC 발급)**: `bccard.com` 상세가 정적이라 ‘서비스 제공 조건’ 표를 그대로 대조할 수 있습니다.

### 무료 API 대량 대조와 새로 뚫린 원문 경로 (2026-12-06 5일차 가속 배치)

- **무료 API 대조는 근거 검증과 함께.** `nvidia/nemotron-3-ultra-550b-a55b`(NVIDIA Build)·`openrouter/free`에 원문 텍스트와 정리본 혜택 표를 넣어 누락·불일치를 뽑되, 모델이 든 `evidence` 문자열이 원문에 실제로 있는지 코드로 검사해 **근거 없는 지적은 버립니다**. 본문을 잘라 넣으면 “원문에 없음”이 잘림 때문일 수 있으므로, 잘린 지적은 채택하지 않고 원문 발췌를 다시 읽습니다. 최종 숫자·규칙 적용은 원문과 Python 검증기로 확정합니다.
- **MG새마을금고**: `mbank.kfcc.co.kr/CARD/06/PMWCARD060201?PRDT_CD=<코드>` 가 스크립트 렌더라 정적 HTML로는 본문이 없습니다. **브라우저로 열고 혜택별 ‘더보기’ 버튼을 눌러 펼치면** 대상 가맹점 표·전월실적·월 횟수 한도가 나옵니다(`mg-101353` 미타임 체크카드 확인).
- **IBK기업은행·iM뱅크(BC 발급)**: `bccard.com/app/card/CreditCardMain.do?gdsno=<코드>&mbkNo=<050|003|031>` 상세가 정적이라 자동 수집이 됩니다. 혜택 표가 아코디언(`닫기/열기`)이지만 HTML에 모두 들어 있습니다.
- **수협은행**: `m.suhyup-bank.com` 상세는 PC 접속을 `error_mobile.html?…`로 돌려보냅니다(모바일 전용). PC 상품 페이지에 혜택이 없으면 상품공시실 자료로 대조하고, 없으면 보류로 남깁니다.
- **우리카드**: 카드 상세 `cardClause` PDF가 이미지 PDF라 텍스트가 없습니다. 3·4일차처럼 **브라우저로 상세를 렌더해 `textContent`를 읽는 경로**가 계속 유효합니다.
- **PACK·판본 선택 카드**(`nh-90010031` 올바른OIL&PASS): 고르지 않은 팩의 한도도 표에는 그대로 적고, 통합 한도는 팩별로 `shared`·`sharedTiers`를 따로 적습니다. 교통·생활 통합 한도처럼 구간이 다른 표를 한 줄에 합치지 않습니다.
- **원문이 “제공되지 않습니다”라고 적은 서비스는 표에서 지웁니다.** 롯데 다이아몬드 위버스카이 SKYPASS의 공항 라운지는 `UnionPay DIAMOND 서비스 중 국내/해외 공항 라운지 서비스는 제공되지 않습니다`(롯데카드 기준)라 정리본에서 삭제했습니다. 상위 브랜드 서비스와 발급사 제공 서비스를 섞지 않습니다.
- **카드명이 바뀐 카드**는 `name`을 원문 표시명으로 바꾸고 이전 이름을 `searchAliases`에 남깁니다(카드 ID·혜택은 유지). `woori-102865` → `우리 모두의카드(체크)`(이전 이름 `K-패스 우리카드(체크)`는 검색 별칭). 정리본 이름 대조(`scripts/card-terms.mjs` `sameCard`, `tools/data/terms_to_rules.py` `same_card`)도 `searchAliases`를 보므로, 정리본이 아직 옛 이름이어도 상세·계산기에 그대로 붙습니다. `catalog-snapshot.json`에도 `searchAliases`를 넣어야 변환기가 봅니다(2026-12-11 모두의카드 13장).

### 2026-12-09 8일차에서 확인한 원문 경로 (삼성·하나·KB·광주·우리)

- **삼성카드 상세 정적 주소**: `https://www.samsungcard.com/home/card/cardinfo/PGHPPCCCardCardinfoDetails001?code=<카드코드 대문자>(예: AAP1729)`가 혜택 표까지 담은 정적 HTML(13만자대)을 줍니다. `detail.do?prdtCd=`는 에러 페이지입니다.
- **하나카드 모바일 상세**: `https://m.hanacard.co.kr/MKCDCM1000M.web?CD_PD_SEQ=<카드번호>`(모바일 UA)가 카드 상세를 줍니다. 같은 번호라도 단종·지역 카드는 공통 내비만 나오니 본문 길이를 확인합니다.
- **MG+ 하나카드**: `mbank.kfcc.co.kr`는 정적 7자입니다. `m.hanacard.co.kr/leaflet/15/<번호>_<날짜>.pdf` 중 **텍스트가 살아 있는 판본**만 대조에 씁니다(날짜를 모르면 이미지 1쪽 PDF가 내려옵니다).
- **KB국민카드**: `card.kbcard.com/CRD/DVIEW/HCAMCXPRICAC0076?cooperationcode=<번호>&mainCC=a`는 카드 메뉴·국제브랜드 안내만 담은 셸(2.4만자)이라 혜택 표 대조에 쓰지 않습니다. `img2.kbcard.com/obj/card/download/<번호>__prdctOpmn_<날짜>.pdf` 상품설명서가 있는 카드만 대조합니다.
- **광주은행**: `kjbank.com`은 requests로 사이트 루트까지 전부 `400 Request Blocked`(WAF)입니다. 브라우저 렌더만 남아 있습니다.
- **우리카드**: 상세 페이지의 혜택 탭은 `[role=tabpanel]`의 **textContent**로 읽고, `PDF 보기 → 상품공시실 → 상품설명서 다운로드`가 텍스트 PDF(예: E1 5,496자)라 표 대조에 더 정확합니다. `cardClause` PDF는 여전히 이미지 2쪽입니다.
- **혜택별 전월실적을 정리본에 적었으면 모델에도 옮깁니다.** `terms-plans`/`terms-rules`의 같은 요율 `minimumSpend`가 0으로 남으면 A13이 됩니다. 변환기는 이미 모델이 있는 카드를 다시 만들지 않으니 **수정 카드만 손으로 패치**하고, `terms-rules`(변환기 산출)를 고칠 때는 다음 `terms_to_rules.py` 실행에 덮인다는 점을 기록에 남깁니다.
- **같은 통합 한도를 쓰는 규칙에 그룹을 묶습니다.** 정리본의 `shared`가 같은 여러 혜택이 모델 규칙에서 그룹 없이 따로 놀면 A14입니다. 계획의 `groups: [{id, cap}]` + 각 규칙 `groupIds`로 묶습니다(`nh-90010518`).

### 2026-12-10 9일차에서 확인한 원문 경로와 모델 규칙 (우리·광주·MG·삼성·현대)

- **우리카드는 서버 요청으로 못 엽니다.** 카드 상세의 혜택 탭은 `searchCrdDtl.pwkjson`(payload 암호화, `inOutDataEnc: true`)으로 오고 브라우저에서만 복호화됩니다. 서버 HTML은 공통 내비 5,279자, `H1CRD101S02.js`는 Error 페이지, `cardClause` PDF는 오류 2쪽입니다. 상품공시실의 상품설명서는 RAON K Upload(kupload)로 내려받아 URL 규칙이 없으니, **브라우저 1장 = 혜택 탭 `[role=tabpanel]` textContent 1회**로만 처리합니다.
- **광주은행은 헤더로 못 뚫습니다.** 브라우저 UA·Accept·Accept-Language·Sec-Fetch·Referer를 모두 넣어도 사이트 루트까지 `400 Request Blocked`(154자)입니다. 같은 오류를 반복하지 말고 브라우저 세션 또는 발급사 문의로 넘깁니다.
- **MG새마을금고는 SPA(정적 5,554자)** 이고 `index-*.js`에 API 경로가 없습니다(화면 라우트만). 브라우저로 '더보기'를 펼치는 5일차 경로가 계속 유일합니다.
- **전북은행·부산은행**은 카드 상세에 혜택 표가 없습니다(내비·목록만). 원문 확보 목록에 남깁니다.
- **전월 이용금액대별 통합 한도**는 정리본에 `sharedTiers [{spend, cap}]`로 적고, 모델(`picking-review.json` `plans`)에도 같은 한도의 그룹(`groups:[{id, cap}]` + 각 규칙 `groupIds`·`monthlyCap`)을 넣어야 A14가 사라집니다 — `samsung-abp1689`(30만 2,000 / 60만 4,000 / 100만 6,000원, 두 혜택이 공유) 예.
- **혜택별 전월실적은 정리본에 적으면 모델도 따라갑니다(2026-12-10 보완).** `terms_to_rules.py`가 지난번 자기 패치와 값이 같은 카드는 현재 정리본으로 **다시 만들고**, 혜택별 실적이 카드 전체보다 높으면 요율 `note`에 `| 전월 N원 조건`을 적습니다. 손 검수(`verified-card-rules`)는 값이 달라 건드리지 않습니다.
- **A6(적립 한도 누락) 오탐 판별**: 원문에 *"1회 및 연간 적립 한도 제한 없음"·"적립한도 없이"* 가 있으면 오탐입니다(현대 ZERO·the Orange, NH 청년·적립조아 등). 정리본 `limits`에 그 문장이 있으면 그대로 두고, 판정 근거를 검수 문서에 남깁니다.

### 화물복지·유류구매 카드는 주유 표와 생활 서비스를 나눠 적기 (2026-12-06 4일차)

- 우리 화물차유류구매(개인체크 `woori-103444`·개인신용 `woori-103443`), 카드의정석 화물복지(체크 `woori-102863`·+ `woori-102862`)는 정리본이 **‘유가보조금’ 한 줄**로 끝나 있던 카드입니다. 원문에는 정유사별 현장할인+캐시백/추가할인 리터당 표와 생활 서비스가 따로 있습니다.
- **주유**는 정유사별 줄로 나누고 `value`에 `리터당 최대 N원`, 실적 구간별 캐시백 한도는 `conditions`와 `limits`(40자 이내)에 적습니다. 월 4,000리터 상한도 `conditions`에 적습니다. `리터당 최대 N원`은 비율로 옮기지 않습니다(B1 유지). 숫자 하나인 `리터당 N원`만 휘발유 리터당 2,000원 가정으로 옮깁니다(2026-12-11 HJ 결정, 아래 '주유 리터당 가정').
- **생활 서비스**(영화·커피·패밀리레스토랑·온라인서점·놀이공원·주요업종 등)는 전월실적을 혜택별 `minimumSpend`에 적고, 한도·횟수(월 2회·연 6회 등)를 빠짐없이 옮깁니다. 같은 카드라도 신용/체크 판본에 따라 할인율·브랜드가 다르므로 카드별로 원문을 따로 읽습니다.
- **전월 실적 구간별 ‘할인율+통합 한도’ 표**는 `cap: null`로 두지 말고 `tiers: [{spend, cap}]`로 적습니다(예: `samsung-aap1894` 롯데마트·슈퍼 40만→1만5천, 80만→3만원, 제타 1만/2만원).
- 한 카드에 옵션(비즈팩·옵션 패키지)이 여러 개면 옵션별 혜택을 각각 줄로 적고, 같은 이름의 줄이 반복되는 것은 택1 구조이므로 그대로 둡니다.

### 실적 구간별 캐시백 한도는 `sharedTiers`로 (2026-12-05)

- 한 카드의 **월 통합 할인·캐시백 한도가 전월실적 구간마다 다르면** `sharedTiers: [{spend, cap}]`를 그 한도를 함께 쓰는 **모든 줄**에 같은 값으로 적습니다. 한 줄에만 `tiers`로 달면 다른 줄은 한도가 없는 것으로 보이고 피킹률이 부풀려집니다(예: `cu-5` 주요서비스 0/5천/1만/1.5만/2만/3만, `woori-102865` 생활 2,000/5,000·대중교통 3,000/5,000).
- 영역마다 한도가 다르면 영역별로 `sharedTiers`를 따로 적고 `shared` 이름은 같게 둡니다.
- **전월실적을 0으로 두지 않습니다.** 원문에 ‘전월 국내가맹점 이용실적 30만원 이상’이 있으면 카드·혜택 `minimumSpend`에 그 금액을 적습니다(0은 실적 무관일 때만).
- **연간 한도가 따로 있으면 `limits`에 함께** 적습니다(예: 항공·면세 월 2만원·연 8만원).
- 원문 카드명이 DB와 다르면(예: `woori-102865` DB ‘K-패스 우리카드(체크)’ ↔ 원문 ‘우리 모두의카드(체크)’) 이름을 임의로 바꾸지 말고 card-products에서 변경 여부를 확인한 뒤 처리합니다.

### 피킹률 빈칸 보완 및 수시 재계산

- **모든 에이전트(Dot 포함)는 매일 카드 DB 작업에서** 최신 정리본을 합친 뒤 전수 검사(B1·A4 등)로 미표시 목록을 다시 뽑습니다. 상품설명서 정리본이 있고 피킹률이 비는 **신용카드부터** 같은 발급사끼리 묶어 처리합니다. 설명서 정리본이 없는 카드·발급 버전은 별도 원문 확보 목록으로 남기고, 체크카드는 기존 신용 우선순위에 따라 이어서 작업합니다. 기존 일일 한도와 중복 방지는 유지합니다. 수집 대기열의 `done`은 설명서 수집 완료일 뿐 피킹률 검증 완료가 아닙니다.
- **새 카드·설명서 추가나 개정, 혜택률·포인트 환산·전월실적·제외조건·월/통합/건당/횟수 한도·수수료·계산 로직 변경이 있으면 해당 작업에서 즉시 재계산**합니다. 기존 계산이 있던 카드도 포함하며, 공통 모델 변경은 영향받는 카드 전체를 검사합니다. 일정에 맞춰 모아 보느라 변경된 값을 미루지 않습니다.
- 카드 ID·발급 버전·브랜드를 원문과 맞추고, 최소 전월실적을 충족하는 반복 월의 실제 지출 대비 원화 환산 혜택을 검산합니다. 실적 경계 바로 아래와 충족 시점, 통합 한도 도달과 초과, 혜택받은 결제의 실적 제외 여부를 확인합니다. 실적용 별도 지출이 필요하면 실제 지출 분모에 포함하고, 연회비·바우처·연간/일회성 보너스는 제외합니다. 공식 URL·PDF 쪽 번호(없으면 원문 절 제목), 계산 가정과 검산값을 남깁니다.
- **로카코인(롯데카드 LOCA)은 1코인 = 1원**으로 계산합니다. `reward-valuations.json`의 현금성 포인트(`cash`, 1원)와 같은 기준이며 지금 값을 유지합니다(Ahn 결정 2026-12-01 18:16).
- 근거가 부족하면 **확인 중**으로 남기고 0%나 광고 할인율로 채우지 않습니다. 작업 끝에 검증 완료·미표시 잔여·보류 사유를 나눠 기록하고, 병합 후에는 공개 목록과 상세가 일치하는지 확인합니다. 운영 DB 저장과 공개 반영은 따로 확인합니다. 공식 자료 수집 PR은 기존대로 새 `data/inbox/` 파일만, 계산 모델 및 문서 변경은 별도 검토 PR로 올립니다.

### 15. 2026-11-30 전수 검수에서 확정한 혜택 표·모델 작성 규칙 (추가)

검수 50배치에서 되풀이된 실수를 막기 위한 규칙입니다. 새 카드·이벤트를 넣을 때 함께 확인하세요.

1. **혜택 `detail`은 `적용처; 혜택; 조건` 순서로 `;`로 끊습니다.** 첫 조각(적용처)은 **44자 이내**의 업종·가맹점 목록이어야 합니다(`label-audit.mjs`의 '적용처가 문장' 기준). 가맹점이 많으면 적용처는 `"스타벅스·투썸플레이스 등"`으로 줄이고 전체 목록은 `대상: …` 조건 줄로 보냅니다. 표를 통째로 옮긴 문장("구분 … 전월 국내가맹점 이용실적 … 표")은 적용처가 될 수 없습니다.
2. **혜택이 아니라 광고 문구는 혜택이 아닙니다.** "빛나는 젊음을 위해 다양한 혜택을 누리세요", "특별한 1%의 당신을 위해…" 같은 문구만 있으면 그 줄을 빼고, 혜택을 다시 수집하세요(못 채우면 `sourceReviewPending: true`). 롯데 L.POINT 고객정보 동의 안내, 국제브랜드(Platinum·MasterCard WORLD) 안내, 유효기간이 지난 서비스 안내, 매출 취소 시 실적 기준, 해외 이용 수수료 산식처럼 **혜택이 아닌 안내 줄도 혜택 표에서 뺍니다**(2026-12-12 F012 정리).
3. **정액·구간 혜택은 `%`로 억지 변환하지 말고 `spendingPlans`로.** (2026-12-01부터 영화·놀이공원·패밀리레스토랑 같은 정액·입장형은 계획에 있어도 피킹률에서 자동으로 빠집니다 — 14장 '정액·입장형 혜택 제외') 영화 4,000원(건당 1만원 이상·월 2회)처럼 정액이면 ① 안내된 최소 결제금액으로 환산한 비율(4,000/10,000=40%)과 ② 정액×횟수(8,000원)를 월 한도로 적고 `note`에 "실제 결제금액이 크면 할인율은 낮아집니다"를 남깁니다. 렌탈·구독료 정액 할인이 실적 구간별 통합 한도와 겹치면 **% 요율로 만들지 말고** 배분 계획을 만들거나 `rewardCoveragePending`+사유로 둡니다.
4. **A4는 "완성" 또는 "확인 대기" 둘 중 하나로 끝냅니다.** 혜택의 금전 부분을 요율이 모두 덮으면 `rewardModelComplete: true`, 아니면 `rewardCoveragePending: true` + `rewardCoverageNote`(무엇이 왜 빠졌는지). 아무 표시 없이 `rewardRates`만 두면 피킹률이 비거나 낮은 기본률만 나옵니다. 비금전 혜택(라운지·멤버십 등급)은 완성 판정을 막지 않습니다.
5. **요율 `note`에만 적힌 한도는 계산되지 않습니다.** "특별분 월 15,000포인트", "추가 월 1,000마일"처럼 한도가 있으면 `monthlyCapUnits`(또는 `additionalMonthlyCapUnits`)에 넣어야 A6이 사라지고 표시가 한도를 반영합니다(예: IBK포인트3.8 해외 6.5% → 50만원 4.5%).
6. **아파트 관리비·세금 판정은 카드사마다 다릅니다.** 실적 제외 목록에 '아파트 관리비'가 있는지(BC·우리·NH는 있음), '공과금'에 관리비가 포함되는지(삼성은 별도)를 원문에서 확인해 `paymentEligibility`의 `spend`를 정합니다. 관리비 할인 자체가 상품 핵심인 카드(예: 부자되세요 아파트카드)는 **실적 X·혜택 O**로 나눠 적습니다.
7. **이벤트의 `status`와 `cardIds`는 배포 때 다시 계산합니다.** `inbox.py` merge가 ① endsAt/startsAt으로 `active`·`expired`·`upcoming`을 다시 정하고(`official_hub`·`needs_review`는 유지), ② `cardNames`로 `cardIds`를 다시 잇습니다. 카드 DB가 늦게 들어와 '내 혜택'에 이벤트가 안 보이는 일을 막습니다.
8. **정리본으로 혜택을 다시 쓸 때는 `valueType`이 `캐시백`·`포인트`·`마일`인 줄도 요율로 옮깁니다.** `할인`·`적립`만 처리하면 기본 1% + 생활밀착 0.7% 같은 줄이 통째로 빠집니다. 마일리지(1,500원당 1마일)·연간 Gift·정액 리워드는 % 요율로 만들지 말고 사유를 남깁니다.
9. **한도로 적힌 금액이 '결제금액(이용금액) 한도'인지 먼저 봅니다.** "주유서비스 월 이용금액 한도 30만원", "월 20만원 이용 금액까지", "월 이용액 100만원까지"는 **할인액 한도가 아니라 그만큼 결제할 수 있다는 뜻**입니다. 할인액으로 쓰면 10%×30만원=3만원이 30만원이 되어 피킹률이 네 배로 부풀려집니다(2026-12-01 신한 Deep Oil 6.67%, 국방멤버쉽 10% 사고). `picking_audit.usage_limit_amount()`가 두 표기 순서를 모두 읽어 `한도 = 금액 × 요율`, 배분 상한(`maxSpend`) = 그 금액으로 바꾸고, 구간이 괄호로 적힌 줄("30만원(전월 30만~70만원은 15만원)")은 가장 작은 금액을 씁니다. 단, 금액 뒤에 `미만`·`이상`·`초과`·`당`·`단위`가 붙은 '이용금액 1,500원 미만 절사'·'최소 결제 금액은 10만원 이상'·'건당 승인금액 5천원 이상'은 결제금액 한도가 아니라 절사 단위·최소 결제 조건이라 한도로 읽지 않습니다(2026-12-11 — 해피포인트 체크 해피포인트 가맹점 월 4천원이 500원으로, ZERO Up 온라인몰 1.6% 한도 없음이 10만원 결제분만으로 줄던 문제).
10. **실적 구간(tiers)이 있는 줄은 구간마다 요율 하나로 옮깁니다.** `terms_to_plans.py`가 무실적 카드 요율을 만들 때 최저 구간(0원)만 보면 한도를 못 찾아 한도가 통째로 빠지고(원더 2.0 FREE+ 딜리버리 4%가 무한대), 줄의 전월실적도 0으로 저장됩니다. 비율(%) 줄의 구간 `cap`은 적립·할인 한도라 '월 최대 혜택 시나리오'로 쓰면 안 됩니다(KB Biz Prime 일상생활 0.2%의 20만점 한도를 100만원 실적의 월 혜택으로 읽어 10%가 났음). `pickingScenarios`는 `최대 N원` 정액 줄에만 만듭니다.

### 선택형(택1·택2·중 선택) 혜택 계산 (2026-12-02 Pickle, 1일차 100건 검수)

한 카드가 **여러 혜택 팩·서비스 중 일부만 고르는** 구조면, 고를 수 있는 조합 중 **가장 큰 하나**만 피킹률에 넣습니다. 선택지를 전부 더하면 실제로 받을 수 없는 금액이 피킹률이 됩니다.

- 상세에 `A팩·B팩 중 택1`, `4개 중 택2`, `쇼핑선택(오픈마켓/소셜커머스/홈쇼핑 중 택1)` 같은 표기가 있으면 그 줄들은 **같은 그룹(선택)** 으로 묶고, 그룹 한도는 `cap` 대신 배분 계획(`plans`)의 그룹으로 두거나 고르지 않은 쪽 규칙에 `pickingExclude`(이유: `택N — OO 기준 계산`)를 적습니다.
- 선택지별 한도가 서로 달라도 **각 팩의 한도 합계**가 같으면 한 팩 기준 합계만 씁니다. 예: `kb-04124` Youth Club 체크 A팩(OTT 5,000·APP 5,000·여가 2,000·교통 2,000·편의점 2,000 = 16,000)과 B팩(쇼핑멤버십 5,000·통신 5,000·패션 2,000·배달 2,000·편의점 2,000 = 16,000) → 6.67%가 아니라 A팩 결제액(약 5.7만원)까지 더한 6.23%.
- `kb-09253` Easy ring 티타늄처럼 `선택서비스(택2)`면 4개 중 2개 한도만 더합니다(2.22% → 1.43%).
- 혜택 표(카드 상세)에는 원문처럼 선택지 줄을 모두 남깁니다. 계산에서만 고르지 않은 쪽을 뺍니다.
- 검수: 배분 계획의 규칙이 **택N보다 많으면** 의심합니다. `picking` 블록의 `benefit`이 각 팩 한도 합계를 넘는지도 봅니다.

### 혜택별 전월실적 조건 누락(A13) 정정 (2026-12-02 Pickle)

카드 전체 실적(`minimumSpend`)과 **혜택별 실적 조건**이 다를 때, 혜택별 조건을 요율의 `minimumSpend`에 적지 않으면 무실적처럼 30만원 기준 요율이 그대로 표시됩니다(부풀려짐). 원문에 `지난달 50만원 이상 이용 시 서비스 제공`, `전월 이용실적 20만원 이상 시 제공` 같은 문장이 있으면 그 혜택의 요율·규칙에 그 금액을 적습니다.

- 2026-12-02 1일차 정정: `hana-10120`(택시 50만), `hana-17503`(디지털·커피·택시 50만), `hana-14410`(커피·디지털구독·편의점·대중교통 50만, 적립 매출 실적 제외), `hana-18899`·`hana-18901`(대중교통 10만), `nh-90010004`·`nh-90010033`(일요일 0.3% = 50만 이상, 미만은 0.2%), `nh-90010117`(20만), `nh-90010133`(20만), `kb-09922`(쇼핑멤버십·OTT·통신 40만).
- 무실적 카드는 그대로 0원입니다. 실적 조건이 **당월** 기준이면(`현대카드 M포인트 당월 이용금액 50만원`) 요율 `minimumSpend`에 적고 `note`에 '당월 기준'을 남깁니다.
- 실적 구간이 요율마다 다르면 구간별 요율을 따로 만들고, 같은 혜택의 다른 구간을 하나로 합치지 않습니다.

### 한 페이지에 여러 모드·판본이 있는 카드 (2026-12-03 Pickle, 2일차 100건)

하나카드 MOVING(5모드, `CD_PD_SEQ=19159`)·원더카드 2.0(5판본, `16948`)처럼 **한 상세 페이지가 여러 모드·판본의 혜택 표를 함께** 싣는 카드가 있습니다. 이때 한 판본의 혜택을 옮길 때 다른 판본 줄과 섞이지 않게 합니다.

- **영역별 월 한도는 줄마다 적습니다.** PLAY 적립의 온라인쇼핑·딜리버리·트렌디패션은 각각 월 1만 하나머니인데, 세 영역을 한 줄(`쇼핑·딜리버리·패션`)로 합치면 화면에 한도가 1만 하나로 보이고 배분 계획도 한 영역만 쓰는 것으로 계산됩니다(`hana-19161`, `hana-19162` 2일차 정정). 원문이 **통합 한도**라고 적은 경우에만 `shared`로 묶습니다.
- **판본별 실적 구간·요율을 확인합니다.** 원더 2.0은 FREE 0.7%·FREE+ 0.8%·HAPPY/HAPPY+ 0.5%처럼 판본마다 기본 요율이 다르고, 구간은 40/80/120만원입니다. 페이지 어딘가의 다른 판본 숫자를 그 카드 값으로 쓰지 않습니다.
- **택1 구조는 표에 그대로 두고 계산에서만 최대 조합**을 씁니다(14장 선택형 규칙). `hana-8552`·`hana-8554`(`#tag1`)의 쇼핑 선택(오픈마켓/소셜/홈쇼핑 중 택1)이 그 예입니다.
- **표 전체에 걸린 적립 한도**는 같은 `shared`·`cap`을 모든 줄에 적습니다(`nh-90010476` zgm.일본여행중: 해외 1.5%·국내 생활업종 1%·기타 0.5% 모두 월 통합 3만 포인트, 2일차 정정).
- **통합 한도가 실적 구간별**이면 `sharedTiers`로 적습니다(`ibk-104417` BOC 福: 50~70만 2.5만 / 70~100만 3.5만 / 100만 이상 5만). 영역별 요율(3·3·3·7·10·20%)을 `기본 서비스 20%` 한 줄로 뭉개지 않습니다.

### 원문을 못 여는 발급사 (2026-12-02 Pickle)

- 광주은행 `kjbank.com/ib20/mnu/FPMCARD020103?INBN_GDS_NO=…`가 HTTP 400, 경남·부산은행 같은 경로가 스크립트 렌더(본문 800자)라 상세 혜택을 읽지 못합니다. 브라우저 렌더 또는 상품공시실 PDF로 재시도합니다.
- 삼성카드는 카탈로그에 상세·약관 URL이 없고 `static11.samsungcard.com/wcms/personal/files/<카드>.pdf` 추측이 404입니다. 상품공시실 목록에서 카드별 링크를 먼저 확보합니다.
- MG새마을금고는 카드 DB의 하나카드 leaflet URL(`m.hanacard.co.kr/leaflet/15/<코드>_<날짜>.pdf`)이 404입니다. MG 상품몰에서 코드를 확인합니다.
- 우리카드 `pc.wooricard.com/upload/cardClause/…pdf`는 로그인/오류 HTML을 돌려줍니다. 상세 페이지나 상품공시실 링크로 바꿉니다.
- 현대카드 상세(`hyundaicard.com/cpc/cr/CPCCR0201_01.hc?cardWcd=…`)는 스크립트로 그려 HTML만 받으면 카드 이름·연회비 1~2천 자만 나옵니다. 상품설명서 PDF(`termsUrl`)나 `hyundaicard.com/cpu/ug/CPUUG2001_0405.hc` 문서로 대조하고, 못 열면 그 카드는 보류로 남깁니다(2026-12-03 2일차: `hyundai-smekbnk`·`hyundai-mcje2`).

### 검사 명령

```
python3 tools/data/inbox.py merge              # card-terms.json 만들기(배포와 같은 동작)
python3 tools/data/picking_audit.py            # 전수 검사 · 문제 목록 (A·B·C)
python3 tools/data/picking_audit.py --card nh-90010544   # 카드 하나 계산 과정
python3 tools/data/picking_audit.py --md docs/picking-audit.md   # 요약 저장
python3 tools/data/terms_to_rules.py --dry-run # 기계 변환 몇 장·어떤 값인지 미리보기(저장 안 함)
python3 tools/data/terms_to_rules.py           # terms-rules.json.gz 갱신(단순 비율 카드)
python3 tools/data/terms_to_plans.py --dry-run # 혜택 표 → 배분 계획 미리보기(한도·건당·정액 카드)
python3 tools/data/terms_to_plans.py           # terms-plans.json.gz 갱신
python3 tools/data/terms_plans_diff.py --md docs/terms-plans-drift.md   # 전체 재생성하면 무엇이 달라지는지(저장 안 함)
cd paymorevent && node scripts/label-audit.mjs # 화면 라벨·적용처·추상 문구·`?` 남은 카드 (실제 benefitRow)
# (2026-12-12) 화면과 같은 카드로 검사: verified-card-rules 패치와 상품설명서 정리본을 붙인 뒤 보고,
# 정리본 표(terms.table)가 나오는 카드는 적용처·추상 문구를 보지 않음(라벨 깨짐은 목록 칩 때문에 계속 봄)
node scripts/label-audit.mjs --card samsung-aap1452 --all    # 카드 하나 · 문제 줄 전부
```

### 검수 항목 (A는 오류·오해, B는 누락, C는 화면 표시·결제 판정)

**0건 유지**: A2·A4·A8·A9·A10·A11·A15·A16·A17·A18·C1·C2 — 늘었으면 PR 전에 고칩니다. **새 카드가 생기면 이유 기록**: A1·A3. **참고**: A5·A6·A7·A12~A14·B1·B2.

| 코드 | 무엇을 보나 | 어떻게 처리하나 |
|---|---|---|
| A1 | 수수료 면제가 적립률에 더해져 부풀려 보이는 카드 | 면제가 실제 혜택이면 `feeWaiver`로 두고 가정 줄에 근거, 아니면 빼기 |
| A2 | 실적 조건 영역과 혜택 영역이 다른데 표시가 없는 카드 | `minimumSpendArea`+`minimumSpendAreaRewardUnits` 추가 |
| A3 | 피킹률 5% 초과 | 한도·구간 근거 확인, 없으면 계산에서 빼기 |
| A4 | 요율은 있는데 모델 완성 표시가 없어 피킹률이 비는 카드 | 요율 모델 채우기(`terms_to_rules.py` 또는 손 검수) |
| A5 | 혜택 표와 요율 모델의 실적 조건이 다른 카드 | 대개 혜택별 조건 차이(정상). 아니면 요율 `minimumSpend` 수정 |
| A6 | (검토 후보) 적립 한도 누락·M포인트 환산·포인트 사용 오인 | 원문과 대조해 한도·환산을 고치거나, 맞으면 그대로 |
| A7 | 정액·입장형 혜택(외식 지정 브랜드·영화관·입장형, 무료·동반·연 n회, 쿠폰형 건당 정액)을 피킹률에서 자동으로 뺀 카드 | 참고용. 판정이 틀린 줄만 `pickingExclude`로 고침(14장 '정액·입장형 혜택 제외') |
| A8 | 정리본 적용처(`place`)가 모두 정액·입장형인데 계산에 남은 혜택 | 0건 유지. 변환기 재실행 또는 `pickingExclude`(picking-review)로 뺌 |
| A9 | '최대 N원' 시나리오가 실적 구간 한도와 어긋남(최고 구간 한도를 최저 구간에 붙임) | 0건 유지. 구간마다 그 구간의 한도로 계산(11장 "'최대 N원'은 가장 높은 실적 구간의 한도입니다") |
| A10 | 가맹점·카드사 공통 제휴 안내(BC TOP가맹점 최대 10% 등)가 혜택·피킹률에 남음 | 0건 유지. 카드가 직접 주는 혜택이 아니므로 빼기(`inbox.py merge`가 자동으로 빼고, 남으면 정리본에서 삭제) |
| A11 | 연 1~2회만 제공하는 부가 혜택(생일·기념일, 연간 바우처·기프트, 연 1~2회 라운지·무료입장)이 월간 피킹률 계산에 남은 카드 | 0건 유지. `pickingExclude`로 빼거나 변환기를 다시 돌림(14장 '연 1~2회 부가 혜택 제외') |
| A12~A14 | 통합 한도·조건부 혜택 충돌(산정 기간·공유 이름), 혜택의 실적 조건이 계산보다 높음, 확인 필요 | 참고. 14장 '통합 한도·조건부 혜택 검수 (A12–A14)'대로 원문 대조 |
| A15 | 건(`capScope: "건"`) 한도 칸에 **결제금액 한도**('1회 이용금액 2만원 한도'·'건당 10만원 한도')나 **이용금액의 % 한도**를 혜택 한도처럼 적은 줄 | 0건 유지. `cap`을 요율×결제금액으로 바꾸고 결제금액 조건은 `limits`·`conditions`로 내리기(14장 '건 한도 오매핑') |
| A16 | 비율(%) 줄(구간 한도가 있는 '5%' 등)의 구간 `cap`으로 만든 '월 N원 (전월 M만원)' 시나리오가 `terms-plans.json.gz`에 남은 카드 | 0건 유지. 비율 줄은 배분 계획이 요율·한도로 계산합니다(구간 `cap`은 적립·할인 한도라, 실적과 같은 금액에 붙이면 요율보다 높은 피킹률이 남 — 예: 세로움 체크 0.5% 캐시백 월 2만원 → 2.0%). 예전 변환 결과가 남은 1,563개를 2026-12-11에 지웠습니다(246장, 25장 최고 피킹률 내려감·올라간 카드 없음) |
| A17 | 정리본 `spendBasis`·`spendExclusions`가 '혜택받은 결제도 실적 포함'인데 혜택분을 실적에서 빼고 계산하는 카드(괄호 안 예외 문구는 보지 않음) | 0건 유지. 원문 확인 후 `benefitSpendIncluded`에 근거와 함께 넣기(14장 '둘째 달 기준') |
| A18 | 정리본 혜택 표에 해외 결제 수수료 면제·할인 줄(ATM·환전·송금 제외)이 있는데 `overseasFeeWaivers`의 `cards`·`skip` 어디에도 없는 카드 | 0건 유지. 비율을 정해 `cards`에 넣거나 이유를 `skip`에(14장 '해외 결제 수수료 면제') |
| B1 | 상품설명서 정리본은 있는데 피킹률이 비는 카드 | `terms_to_rules.py`로 변환되면 반영, 안 되면 수동 검수 |
| B2 | 정리본 혜택 표가 카드 DB보다 자세한 카드 | 카드 상세는 정리본 표가 쓰이므로 참고만 |
| C1 | 혜택 줄이 추상 문구만 있는 카드("선택 옵션 대상 업종"·"옵션패키지 상세보기" 등, 업종·가맹점 없음) | 원문 서비스 안내를 읽어 대상 업종·가맹점·한도를 채우고, 못 채우면 줄을 빼기 |
| C2 | 혜택은 인정(`benefit: allowed`)인데 전월실적이 `?`(`spend: unknown`)로 남은 칸 | 무실적 카드면 `minimumSpend: 0`을 원문으로 확인(→ `spendFreeCard()`가 ✓로 채움), 실적 조건이 있으면 상품설명서의 실적 제외 목록을 읽어 `spend`를 정하기. 못 읽었으면 `note`에 남기기 |

### 배분 계획 자동 변환 (`tools/data/terms_to_plans.py`, 2026-11-30 Pickle)

혜택 표에 월 한도·실적 구간·통합 한도·건당 조건이 섞인 카드는 `terms_to_rules.py`가 건너뜁니다. 이 카드는 `terms_to_plans.py`가 **배분 계획**(`spendingPlans`)으로 옮깁니다.

- 카드 전체 전월실적과 혜택 표의 실적 구간마다 계획 하나(`전월 N만원 · 혜택 영역 한도 배분`). 예산은 그 구간 금액이고, 그 안에서 한도가 큰 혜택부터 채웁니다.
- 혜택 줄마다 비율 규칙 하나. `리터당 N원`은 휘발유 리터당 2,000원 가정으로 비율이 됩니다(아래 '주유 리터당 가정'). `1,500원당 1마일`은 정한 원 가치(스카이패스 20·아시아나 16.4·크리스플라이어 18원)로 비율이 됩니다(위 '항공 마일리지 원 가치', 값을 정하지 않은 마일은 옮기지 않음). `리터당 최대 N원`·`리터당 N~M원`·`최대 N원`(비율 없음)·**연 1~2회(그 밖의 연·년·매년·연간 n회)**·`택1` 줄은 옮기지 않고 계획 `notes`에 이유를 적습니다. `최대 N원`만 있는 줄은 `pickingScenarios`(월 최대 혜택)로 따로 넣습니다.
- **통합 한도는 영역별로 더하지 않습니다.** `shared` 이름이 같은 줄은 한 그룹으로 묶고 그룹 한도는 줄에 적힌 한도 중 가장 작은 값을 씁니다. 실적 구간(`tiers`)이 있으면 그 구간의 한도를 쓰고 `cap`(보통 최고 구간 값)은 쓰지 않습니다.
- `월 20만원 이용금액까지 할인`처럼 **결제금액 한도**인 금액은 할인액으로 보지 않고 `이용금액 × 비율`을 월 한도로 바꿉니다.
- **횟수는 `월 N회`를 먼저 읽습니다.** `통합 1일 1회·월 3회`는 **월 3회**입니다(앞의 '1일 1회'를 월 횟수로 읽으면 한도가 3분의 1로 줄어듭니다). `1회 이용금액 2만원 한도`처럼 **건(capScope 건) 한도**의 '1회 N원'은 결제금액 한도라서 비율을 곱해 건당 할인액으로 바꿉니다(10%×2만원=2,000원, 월 3회면 6,000원). 월 한도 줄의 '1회 N원까지'(할인액 한도일 수 있음)는 그대로 둡니다.
- 결과는 `paymorevent/data/terms-plans.json.gz`이고, 빌드 때 손 검수 계획이 없는 카드에만 덮어씁니다(`scripts/verified-card-rules.mjs`). 만들어도 계산값이 20%를 넘거나 규칙이 하나도 안 남으면 그 카드는 넣지 않습니다.
- **전체 재생성은 지금 안전하지 않습니다(2026-12-01, 2026-12-03 재확인 — 커밋본 971장 → 재생성 617장).** 커밋된 계획은 마지막 전체 재생성 때의 코드·정리본 결과이고, 그 뒤 변환기가 통합 한도 근거(`sharedTiers`·`sharedCap`)·무실적·실적 기간 가드를 엄격하게 바꿔서 지금 코드로 다시 만들면 930장 → 600장, 화면 피킹률 1,153장 → 831장이 됩니다(2026-12-01 16:13 기준). 영향받은 카드만 패치로 바꾸고, 차이와 사유는 `python3 tools/data/terms_plans_diff.py --md docs/terms-plans-drift.md`로 남깁니다. 정리본이 통합 한도를 `sharedTiers`·`sharedCap`으로 적어 주면 빠지는 카드가 줄어듭니다.
- 남은 미표시 카드(B1) 목록은 `picking_audit.py`로 확인하고, 마일리지·리터당·정액 위주 카드는 원문을 읽어 손으로 채웁니다.
- **카테고리별 한도와 월 통합 한도가 같이 있는 표는 둘 다 적습니다(2026-12-07).** 카테고리 한도는 `tiers`(또는 `cap`), 통합 한도는 같은 `shared` 이름 + `sharedTiers`. 통합 한도를 빼면 계산이 카테고리 한도만 써서 피킹률이 3분의 1로 떨어집니다(`sc-5600` 0.67%→3.24%, `bc-101874` 1만 vs 통합 1만5천, `bc-102095`, `im-311773`).
- **통합 한도 안의 서브 한도(예: 대중교통 월 5천점)는 `cap` + `limits` "통합 한도 내"로 적습니다.** 별도 한도처럼 보이게 두면 합산이 부풀려집니다(`nh-90000323`).
- **"1회 이용금액 N원 한도"를 할인 한도로 바꾸라는 무료 API 지적은 받지 않습니다.** `cap`은 요율을 곱한 혜택 한도(10%×2만원=2,000원)이고 결제금액 한도는 `limits`에 남깁니다(`ibk-756118`).
- **적용처가 "제외" 목록과 뒤바뀐 카드를 따로 봅니다.** 원문에서 `적용 제외`로 묶은 업종·가맹점이 `place`에 들어가 있으면 오기입니다(`bc-105424` 대중교통: 시외·고속·택시·충전은 제외 대상인데 적용처로 적혀 있었음).
- **무료 API 1차 대조 결과는 근거 문자열을 코드로 검사한 뒤에만 씁니다.** 원문 PDF·HTML에서 `전월`·`할인한도`·`적립한도`·`%`가 나오지 않는 응답(셸 HTML·오류 PDF·폰트 깨진 PDF)은 원문으로 쓰지 않습니다. 우리카드 카드Clause PDF는 "Error" 2쪽이 오고, 현대카드 PDF는 10,302자가 나오는 카드와 깨지는 카드가 갈립니다.

### 새 카드 요율 모델을 넣는 길

- **정리본이 단순한 카드**(금전 혜택이 모두 `12%` 같은 단일 비율, 통합 한도·건당 제한 없음): `terms_to_rules.py`가 자동으로 넣습니다. 손대지 마세요.
- **통합 한도·건당 제한·혼합 표기(`최대 2만원`, `0.5~1.0%`, `리터당`)가 있는 카드**: 자동 변환이 건너뜁니다. 상품설명서 원문을 읽고 `verified-card-rules.json.gz`(요율·혜택·계획)나 `picking-review.json`(`plans`·`rules`)에 근거와 함께 적습니다.
- **실적 조건이 다른 영역인 카드**: `minimumSpendArea`·`minimumSpendAreaRewardUnits`를 반드시 채웁니다.

### 기록

- 검수 결과는 `data/agent-notes/<내 파일>.json`의 `runs`에 `kind: 'audit'`, 검사한 카드 수·새 문제 수·고친 카드 id로 남기고 `python tools/data/agent_sync.py`로 현황판을 갱신합니다.
- 다른 에이전트가 올린 PR을 검수했으면 그 PR 번호와 결론(통과/지적 사항)을 같이 적습니다. 지적한 카드는 같은 PR에서 고치지 말고, 그 에이전트(또는 다음 수집)가 고치게 남깁니다.
- 고치지 못한 카드는 `skipped`에 `target`(카드 id)·`reason`·`retry`를 적습니다. 다음 에이전트가 같은 카드를 다시 파지 않게 하려는 것입니다.


### 카드상품 목록의 주요 특징 자막

- `paymorevent/data/card-feature-tickers.json`에 카드 고유 ID, 짧은 특징 문구, 공식 원문 주소와 판단 근거를 기록합니다. 다른 판본에는 복사하지 않습니다.
- 일반 요율보다 자동차 같은 특수 결제, 세금의 별도 실적 인정, 예외·제휴 혜택을 먼저 뽑습니다. 수치 앞에 ‘최대’, 필요한 실적이나 한도를 생략하지 말고, 결제의 적립과 연간 등급/바우처 실적을 구분합니다.
- 검증된 특징이 없으면 **계산된 피킹률 3% 이상**인 카드만 기존 혜택 요약을 사용합니다. 3% 미만 또는 피킹률 미확인인데 특징도 없으면 빈칸으로 둡니다. 자막은 카드 계산·필터·정렬 값을 변경하지 않습니다.

### 카드 목록의 커뮤니티 추천 배지

- `paymorevent/data/community-card-picks.json`에 정확한 카드 ID, 추천하는 용도, 검토일, 공식 안내와 서로 다른 공개 토론/사용기 링크 2개 이상을 남깁니다. 단순 검색 노출·광고·추천인 모집·이벤트 캐시백·중복 게시물만으로 배지를 달지 않습니다.
- 공식 상품 안내로 현재 혜택과 발급 가능 여부를 확인합니다. 상품 변경 또는 단종 시 재검토하고 후속판에 자동 복사하지 않습니다. 추천 배지는 피킹률과 별개이며 정렬·계산·혜택 분류에 영향을 주지 않습니다.

### 다른 에이전트 변경의 독립 검수

- Dot은 기존 일일 검수에서 최근 Grok의 카드·혜택 변경과 범용 계산 변경을 먼저 훑습니다. 발견·작성한 에이전트와 검증은 구분하고, 이 기준은 모든 에이전트의 계산 PR에 동일하게 적용합니다. 원문 확인자·카드 ID·정확한 원문 위치·실제 지출과 혜택액·의도한 전후 표시를 남깁니다. 수집 PR의 JSON 양식 검사 통과만으로 실적·혜택을 검증했다고 보지 않습니다.
- **요율, 구간별 개별 한도, 통합 한도, 지급 횟수, 전월실적 인정률을 따로 검산**합니다. 일부만 실적에 들어가는 경우 0%/100%로 바꾸지 마세요. 예: NH zgm living 공과금 0%·교육 50%. 계산기가 소비 배분을 받지 못하면 실제 지출을 명시한 검증 예시만 공개하고 총액만 입력하는 계산은 숨깁니다.
- **요율·배분 계획·손 검수 예시·목록/상세를 함께 검사**합니다. 한 경로에서 제외한 제휴·쿠폰이 다른 경로의 최고값으로 돌아오지 않아야 합니다(예: CLUB SK 신라면세점 VIP). 대표값 계산 기준이 빠졌으면 검수 중으로 표시하고 원래 혜택 소개를 지우지는 않습니다.
- 범용 변환기를 고칠 때는 기존 정상 카드, 실적 경계 직전/직후, 통합·건·횟수 조합의 회귀 테스트를 같이 둡니다. 생성 결과를 바꾸는 PR은 기존 대비 바뀐 카드 ID와 사유를 대조하고, 검증하지 않은 항목은 일괄 게시하지 않습니다. 자료를 열지 못하면 추정하지 말고 다음 검토 지점으로 남깁니다.

### 2026-12-11 (10일차) 확인한 원문 경로·규칙

- **우리카드 상세는 `[role=tabpanel]` textContent**에 혜택 표·월 한도·전월실적·연회비·심의필이 모두 들어 있습니다. 브라우저에서 카드 코드만 바꿔 iframe으로 3~4장씩 순차 판독하면 됩니다(서버 API는 payload 암호화). 상품설명서 PDF는 상품공시실 → 팝업 → 다운로드(RAON K Upload)라 **자동 URL 규칙이 없습니다**.
- **광주은행은 브라우저에서는 정상 렌더**됩니다(`www.kjbank.com/ib20/mnu/FPMCARD020103?INBN_GDS_NO=<번호>`). 서버 requests는 사이트 루트까지 400(154자 WAF)이므로 **브라우저 세션에서만** 읽습니다. 카드 상세 HTML에 기본/추가/특별 캐시백과 '추가+특별 통합 캐시백 한도' 표가 그대로 있습니다.
- **MG새마을금고**는 카드 상세의 항목별 **'더보기' 버튼을 눌러야** 대상가맹점 표와 건당·전월·횟수 조건이 열립니다(`mg-101353`: 건당 3만원·전월 10만원·통합 월 5회 — 정리본 일치 확인).
- **8일차 저장 원문(`/workspace/work/night1209/orig2`) 20장은 정리본 근거로 쓰지 마세요.** 카카오뱅크·토스뱅크·BC 후불하이패스·수협은 내비게이션/메뉴 텍스트만, 우체국은 셸, 하나 대구로·KB 보탬e는 약관 본문입니다.
- **통합 한도가 있는 카드의 모델 그룹**은 `picking-review.json`의 `plans`에 `groups`·`rules.groupIds`로 적고, `terms-plans.json.gz`는 손으로 패치합니다. `terms_to_plans.py` 전체 재생성은 993 → 639장 드리프트라 커밋하지 않습니다(2026-12-11 확인).
- **우리카드 '통합 월 할인한도'가 서비스별로 적힌 표**(D4카드의정석Ⅱ 등)는 카드 전체 통합이 아니므로 `shared`를 걸지 않고 줄마다 `cap`을 적습니다.

### 2026-12-12 (11일차) 확인한 원문 경로·규칙

- **광주은행 30장은 같은 출처 iframe으로 한 번에 읽습니다**: 브라우저로 카드 상세를 한 번 연 뒤, `document.createElement('iframe')`에 `/ib20/mnu/FPMCARD020103?INBN_GDS_NO=<번호>`를 넣고 `contentDocument.body.innerText`를 읽습니다. `#content_jump`는 머리말만 담고 있어 쓰지 말고, `글자크기` ~ `QUICK MENU` 구간만 잘라 쓰면 혜택 표·연회비·심의필이 모두 들어옵니다(카드당 약 2,500자, 회차 3장).
- **우리카드 50장은 첫 탭만 읽으면 안 됩니다**: 첫 `[role=tabpanel]`이 '프리미엄 기프트'인 카드(Diners Club POINT 등)가 있어, **모든 `[role=tabpanel]`의 textContent를 이어 붙여야** 혜택 표를 놓치지 않습니다. 심의필 날짜는 `body.innerText`의 `심의필 … (YYYY.MM.DD)` 정규식으로 뽑아 `docDate`로 씁니다.
- **통합 한도 정리본을 새로 붙이면 배분 계획에 그룹을 같이 넣어야 합니다**: 자동 변환은 `groups`를 만들지 않아, 같은 통합 한도를 쓰는 혜택의 월 한도가 각각 잡혀 합계가 부풀 수 있습니다(A14). 정리본의 `shared`/`sharedTiers` 이름을 보고 해당 실적 구간 cap으로 `groups: [{id, cap}]`를 만들고, 그 혜택에서 나온 규칙에 `groupIds`를 답니다. 규칙이 정의되지 않은 그룹을 참조하면 계산이 아예 비므로, `groupIds`는 계획의 `groups`에 있는 id만 쓰세요.
- **`terms_to_plans.py` 전체 재생성은 1,198 → 851장 드리프트**(2026-12-12 확인). 계속 전체 재생성 금지, 바뀐 카드만 `terms-plans.json.gz`에 패치합니다.
- 디자인 카드·프리미엄 카드의 **연 1회 기프트 바우처**는 금액이 커도 월 피킹률에 넣지 않습니다(A11 유지). 정리본에는 `limits`에 조건(초년도·차년도 이용금액, 연회비 완납)을 적어 둡니다.

- **MG새마을금고 카드 상세는 요약 4줄 + '더보기' 구조**입니다. 요약만으로 1차 대조(요율·전월실적·한도 구간)가 되고, 통합 한도 구간표·제외 조건은 `통합할인한도 및 공통 유의사항 더보기`를 펼쳐야 나옵니다(`mg-15486`에서 30~60만 1만/60~100만 2만/100만+ 4만 확인). 기존 정리본에 연회비 `amount: null`·전월실적 누락이 남은 카드가 있어(`mg-15417`·`mg-15486`), 대조 시 연회비·전월실적·통합 한도 세 칸을 먼저 봅니다.

### 2026-12-13 (12일차) 확인한 원문 경로·규칙

- **MG새마을금고 카드 상세는 정적 청크로 바로 받습니다(브라우저 불필요).** 상세 셸(`https://mbank.kfcc.co.kr/CARD/06/PMWCARD060201?PRDT_CD=<코드>`)은 5,554자 껍데기지만, 셸이 부르는 `assets/js/PMWCARD060201-*.js` 안의 `__vite__mapDeps` 표에 카드별 청크 `assets/js/PMW<PRDT_CD>Prdt-<hash>.js`가 있습니다. 이 청크에서 한글 문자열 리터럴을 뽑아 태그를 벗기면 '더보기'를 펼친 것과 같은 혜택 표·통합할인한도 구간표·심의필이 나옵니다(카드당 6~8천 자, 9장 확인). `PRDT_CD`가 없는 카드(`mg-deonaun`)는 이 경로로 열리지 않습니다.
- **MG 정리본의 `shared: "통합할인한도"`에는 `sharedTiers`를 같이 적습니다.** 통합할인한도가 전월실적 구간별(예: 30만 6,000 / 60만 1만2천 / 100만 1만5천 / 200만 2만원)이면 줄마다 `sharedTiers`를 넣고, 모델(`terms-plans`)의 배분 계획에는 같은 구간의 `groups: [{id:"g0", cap}]`와 `rules.groupIds`를 답니다. 줄별 `cap` 합이 통합 한도보다 큰 카드(`mg-103827` 22,500원 > 20,000원)는 그룹이 없으면 합계가 부풀어 A14로 잡힙니다.
- **혜택 안에서 업종끼리 묶는 '통합 월 할인한도'를 카드 전체 공유로 적지 마세요.** 삼성 `samsung-aap1602`는 학원·서점·학습지·인터넷강의 표 안에 통합 한도(40만 5,000 / 100만 10,000원)가 따로 있고 병원·약국도 따로 있습니다. 두 줄에 같은 `shared` 이름을 쓰면 A14가 "두 혜택이 한 한도를 나눈다"로 오판합니다. `shared`를 혜택 이름이 들어간 고유 이름으로 나눠 적습니다.
- **NH 국민행복카드는 A/B/C형 세 가지 서비스가 한 페이지에 있습니다.** A-Type(임신·출산: 의료·온라인쇼핑·커피·패밀리레스토랑·통신·교통·놀이시설), B-Type(보육: 어린이집·유치원·학원·커피·패밀리레스토랑·통신·교통·놀이공원 현장할인·딸기가 좋아), C-Type(그린라이프: 에코머니 기본적립·의료·육아 추가적립·대중교통·KTX·고속버스)이 각각 자기 통합 한도를 가집니다. 정리본에는 세 형을 `A-Type …`·`B-Type …`·`C-Type …` 라벨로 모두 적고, 형별로 `shared` 이름을 나눕니다. 같은 구조가 다른 발급사의 국민행복카드(광주·롯데·IBK)에도 있는지 확인합니다.
- **혜택별 전월실적이 정리본에 있는데 모델이 `무실적(0)`이면 A13입니다.** 정리본 값으로 요율 `minimumSpend`(또는 배분 계획의 구간)를 맞춥니다. `terms-plans.json.gz`에 자동 변환 패치가 있는 카드는 그 패치의 `rewardRates[].minimumSpend`를 고치고 `note`에 근거를 남깁니다(2026-12-13: 부산 2·우체국 1·전북 2·NH 1·하나 1).
- **요율 `minimumSpend`를 올리면 최고 피킹률이 오르는 카드가 있습니다.** 한도가 실적 하한보다 먼저 차는 구조(예: 우체국 개이득 OTT 30%·월 1만원·전월 10만원)는 실적 하한을 채운 10만원 기준으로 계산되어 3.33% → 6.92%처럼 올라갑니다. A3(5% 초과)에 새로 잡히면 한도와 실적을 함께 확인하고, 근거가 원문에 있으면 그대로 둡니다.

### 2027-01-02 (21일차) 확인한 원문 경로·규칙

- **`shared`(통합 한도 이름)만 있고 `sharedTiers`/`sharedCap`이 없는 줄은 `explicit_shared_cap`이 한도를 못 찾아 변환기가 계획을 거부합니다.** kt wiz 신용 `ibk-755889`(30만 1만 / 70만 2만 / 150만 4만)·체크 `ibk-755892`(20만 5천 / 50만 1만 / 100만 2만), I-Campus `ibk-104311`(30만 5천 / 50만 1만), 우체국 행福한 체크 `post-650108600101`(일반서비스 30만 5천 / 50만 1만 / 100만 2만, 우체국서비스 `sharedCap` 12,000원)은 정리본 `sharedTiers`·`sharedCap`을 채워 계획이 만들어졌습니다. 각 줄 `tiers`에 같은 구간표를 적어 둔 `suhyup-956`도 `sharedTiers`가 없으면 「실적 구간별 통합 한도 근거 부족」으로 건너뜁니다.
- **정리본 `minimumSpend: 0` 카드에 조건부 혜택(`shared`·`tiers`·줄별 실적)이 있으면 변환기가 「무실적 기본과 조건부 혜택 구분 검수」로 건너뜁니다.** `ibk-755889`는 입장권 3천원 할인만 실적 무관이라 정리본이 0원이었는데, 공식 페이지의 월간 통합할인한도 시작 구간이 30만원이므로 정리본 `minimumSpend`를 30만원으로 바로잡았습니다(무실적이 아닌 카드는 카드 레벨 `minimumSpend`를 실제 시작 구간으로 적습니다).
- **선택 변경 주기 「연 3회 변경」과 「택1 패키지 업종」은 연간 혜택 횟수로 오독됩니다.** `annual_limit`의 `ANNUAL_TIMES`·`ANNUAL_OR_CHOICE`가 각각 「연 3회」·「택1」을 잡아 줄 전체를 뺍니다. 신한카드 YOLO `shinhan-201605020001`은 「1년에 3회 변경」으로, 수협 The Aureum `suhyup-956`은 「패키지 4종 중 하나 선택, 매월 변경 가능」으로 정리해 변환했습니다(19일차 「연 2회 변경」·20일차 `rewardRates.note`와 같은 계열).
- **마일리지 줄에 항공사 프로그램명이 없으면 `mile_program`이 None이라 변환기가 건너뜁니다.** `ibk-104506` BLISS Mileage는 값이 「1,500원당 1마일」뿐이라 조건에 공식 페이지 제목의 「대한항공 SKYPASS 마일리지 적립」을 적었고, 특화적립(전월 80만원, 1,500원당 2마일, 온라인·음식점·해외 3개 영역 각 월 2천 마일)에는 `limits`의 3개 영역 명시와 `tiers: 800,000→2,000마일`을 넣어 80만원 구간 계획을 만들었습니다(→ 2.67%).
- **신한카드 The CLASSIC+ `shinhan-201507300001`은 공식 페이지(2026.12.21 심의필)에서 「전월 일시불/할부 30만원 이상」을 재확인했지만 여전히 보류입니다.** 계획이 생기면 `paymentEligibility` 관리비·국세 `spend: unknown` 때문에 C2가 1건 새로 생기고, 공식 페이지 실적 제외 문구(「Gift카드 구매금액/단기카드대출/장기카드대출/각종 수수료/이자/거래 취소금액 등」)에는 관리비·국세가 언급되지 않아 `allowed`/`excluded`를 확정할 근거가 없습니다. C2 0건 유지.
- **롯데 국민행복 체크/신용 `lotte-C10991-A10991`·`lotte-P10989-A10989`의 `특화서비스 통합한도`는 한도 금액 근거가 없고, 롯데 상세 URL(`LPCDADB_V100.lc?vtCdKndC=P10989-A10989`)이 404로 내려갔습니다.** 통합 한도를 확인하기 전에는 `sharedCap`을 넣지 않습니다.
- **삼성 THE 1(스카이패스) `samsung-aap1450`·SFC `samsung-aap1451`은 `rewardCoveragePending: true`로 막혀 있고, 정리본 「특별 리워드 통합 월 2,000마일(40,000원)」과 카드 DB `rewardRates.monthlyCapValue: 80000`(4,000마일)이 어긋납니다.** 삼성 공식 페이지가 JS 렌더라 표 원문을 확인하지 못해 보류 — 다음 회차에 브라우저로 확인.

### 2027-01-01 (20일차) 확인한 원문 경로·규칙

- **무실적(전월실적 0원) 카드는 `spendingPlans`가 아니라 `rewardRates`로 계산합니다.** `allocate_spending`이 `minimumSpend <= 0`인 계획을 버리므로, 무실적 카드의 마일리지·UniMile·요율 줄은 `terms-plans.json.gz` 패치에 `rewardRates` + `rewardModelComplete: true`·`rewardCoveragePending: false`·`rewardComponentsPending: false`로 적습니다(예: `woori-225501` 2.67% · `kb-04285` 4.00% · `kj-CDR20250922004` 2.67% · `hana-16884` 2.75%). `spendExcluded`를 적지 않으면 둘째 달 기준(혜택 결제는 실적 제외)으로 계산됩니다.
- **`rewardRates[].note`에 「연 2회」 같은 문구를 쓰지 마세요.** `rate_out`이 `picking_exclusion`의 `ANNUAL_ONLY`로 보고 요율을 통째로 뺍니다(`lotte-P13387-A13387` 첫 시도에서 0개 옵션). 부가 제공은 「공항라운지·SPECIAL GIFT 같은 부가 제공은 계산에서 뺌」처럼 횟수 없이 적습니다.
- **정리본에서 「현장할인」으로 판정되는 줄은 무실적이어도 피킹률에서 뺍니다.** 화물복지 55원 주유 4장(`shinhan-202504010001`·`shinhan-202504010002`·`shinhan-202307110001`·`woori-104146`)은 리터당 55원 = 2.75%로 계산해 볼 수 있지만 조건에 「현장 할인」이 있어 `terms_coupon_onsite`가 현장할인형으로 판정하고 A8이 새로 생깁니다 — 패치를 넣지 않습니다.
- **`shared`는 금액 통합 한도에만 붙입니다(횟수 묶음에는 붙이지 않음).** `nh-90010009`의 놀이공원·워터파크 두 줄은 `shared: "놀이공원 통합"`이 「월 1회·연 6회」 횟수 묶음뿐인데도 `build_plan`이 「통합 한도 근거 없음」으로 계획 전체를 포기했습니다. 두 줄에서 `shared`만 빼고 횟수는 `limits`에 남기니 자동 계획 3개(30/80/150만)가 만들어졌습니다(두 줄은 놀이공원 = 이용률 낮은 업종으로 어차피 제외).
- **실적 구간별 마일리지는 구간별 `rewardRates`로 나눠 적습니다.** `lotte-P13387-A13387`은 `minimumSpend: 0`·`maximumSpendExclusive: 1500000`(1,500원당 1마일)과 `minimumSpend: 1500000`(1,000원당 1마일) 두 요율로 나눴고, 최고 피킹률은 150만원 미만 구간의 1.33%로 계산됩니다(150만원 이상 구간은 둘째 달 기준 30,000 ÷ 300만 = 1.0%).
- **`sharedTiers`·`sharedCap`가 있는 무실적 요율 카드의 예:** `hana-16884` Mile1 하나카드는 UniMile(1마일 1원, `reward-valuations.json` 설정값) 적립을 `rewardRates`로 옮겼고, `monthlyCapUnits: 100000`(여행 월 통합 10만 UniMile)과 `minimumSpend: 300000`을 함께 적어 둘째 달 기준 2.75%가 나옵니다. 면세점 줄은 `pickingExclude: "면세점 할인"`으로 제외했습니다.
- **신한카드 The CLASSIC+(`shinhan-201507300001`)의 무실적 0원 메모는 원문과 다릅니다.** 공식 페이지에서 「전월 일시불/할부 이용금액 30만원 이상 이용 시 제공」을 확인했지만(`verified-card-rules` 2026-11-30 패치가 `minimumSpend: 0`), `paymentEligibility`의 관리비·국세 두 항목이 `spend: unknown`이라 30만원으로 올리면 C2가 새로 생깁니다. eligibility 원문 대조와 함께 다음 회차에 정정합니다.

### 2026-12-23 (19일차) 확인한 원문 경로·규칙

- **B1(피킹률 빈칸)으로 남은 카드 중에는 `terms_to_plans.py`가 이미 배분 계획을 만들 수 있었는데 커밋본 `terms-plans.json.gz`에 아직 들어가지 않은 카드가 있습니다.** 19일차에 `terms_to_plans.build(True, report)`의 `patches`와 커밋본 `terms-plans.json.gz`의 `patches`를 대조해 비신한 13장을 선별 패치로 넣었고, 수협 2장(`suhyup-236`·`suhyup-786`)은 `sharedTiers` 보완으로 더했습니다(`ibk-033103`·`ibk-103401`·`ibk-104084`·`ibk-103039`·`ibk-755847`·`ibk-756228`·`ibk-225018`·`kb-09128`·`nh-90000396`·`lotte-P10636-A10636`·`woori-102865`·`woori-227977`·`mg-101353`). 18일차까지는 그날 수정한 카드만 패치해 둬, 정리본이 나중에 고쳐진 카드(17일차 우리 2장 등)가 B1로 남아 있었습니다. 다음 회차에도 B1을 먼저 이 대조로 훑습니다.
- **`picking-review.json`의 `cardOverrides`가 `rewardCoveragePending: true`(또는 전부 제외)인 카드는 `terms-plans` 패치를 넣어도 계산되지 않습니다.** `im-311692`·`kj-CDR20171202013`·`lotte-P14426-A14426`·`hana-2572`가 여기 해당합니다 — 변환기 출력이 있어도 기존 검수 판단(미확인 혜택)을 존중해 보류합니다. 신한카드(`shinhan-201507300001`)는 Grok 담당이라 제외했습니다.
- **정액(건당 N원) 캐시백은 컨버터가 %로 바꿔 계획을 만들어도 `rule_out`이 '건당 정액(쿠폰형)'으로 빼고 계산합니다**(예: `mg-101353` 미타임 체크 — 쇼핑 2,000원·뷰티 1,000원은 빠지고 해외 수수료 면제 0.25%만 남음). 이런 카드의 피킹률이 낮게 보이는 것은 정상입니다.
- **호텔 식음료(`호텔F&B 10%`)는 `flat_place`의 `&` 분리 때문에 자동 제외가 안 됩니다.** `FLAT_PLACE` 정규식에 `호텔 … F&B`가 있어도 `flat_place`가 `[·,/&]`로 쪼개 `호텔F`·`B 10%`로 보기 때문입니다. 손 검수 카드(`kb-09128`)는 `picking-review.json` `termsExclusions`에 `{card: kb-09128, label: 호텔F&B, reason: 정액·입장형 업종 — …}`을 추가해 뺐습니다. 카탈로그 모델(`catalog-model.ts`)과 같은 함수라 정규식은 함부로 고치지 않습니다.
- **전북은행 체크카드 상세는 `www.jbbank.co.kr/GDS_GDNC_CHCR_01~16.act`에 정적으로 열립니다**(16장 전부 200, UTF-8, 약 23만 자). 다만 대기열 `jb-debit-1~4`(군산교육·K패스·원프렌즈·PLUS YOUNG)는 이 16장 안에 없습니다(검색어 0건) — 계속 보류.
- **하나 이벤트 목록 1쪽 20건 최신 게시일 2026.12.07(EVN_SEQ 60727) 그대로 — 신규 0.** NH농협 이벤트 목록 1쪽 12건(3625·6670·6385·6669…)도 전부 기등재분 — 신규 0.

- **공유 한도가 실적 구간별(`shared` + `tiers`)인데 `sharedTiers`가 없으면 변환기가 「실적 구간별 통합 한도 근거 부족」으로 건너뜁니다.** `qualification_period.explicit_shared_cap`은 `sharedTiers`/`sharedCap`만 봅니다. 수협 `suhyup-236`·`suhyup-786`(선택 업종 한도 30만 3,000 / 50만 5,000 / 100만 1만 / 150만 1.5만 / 200만 2만)은 `tiers`만 있고 `sharedTiers`가 없어 B1로 남아 있었습니다 — 같은 값을 `sharedTiers`에도 적어 변환기가 계획 5개를 만들게 했습니다(0.88%).
- **「연 2회 변경」처럼 선택 변경 주기를 적은 문구는 `ANNUAL_TIMES`·`ANNUAL_ONLY` 정규식이 연간 혜택 횟수로 오독합니다.** 수협 S1 조건 「7개 업종 중 1개 선택(연 2회 변경)」이 그래서 변환기(`annual_limit`)에서 「연 2회 — 월 혜택 아님」으로 줄이 빠지고, 계획이 생기면 picking_audit A11(연 1~2회 부가 혜택)에 걸립니다. 카드사 표기가 「연 2회 변경」이면 정리본에는 「1년에 2회 변경」으로 적어 「연 N회」 패턴을 피합니다(뜻은 같고 정규식은 매칭하지 않음). 정규식 자체를 고치려면 `picking_audit.py`와 `catalog-model.ts`를 함께 고쳐야 합니다(`test_same_rules_as_screen` 파리티 검사, `catalog-model.ts`는 Claude 영역·열린 PR #1074와 겹쳐 미수정).
- **신한카드 YOLO(`shinhan-201605020001`)도 같은 「연 2회 변경」·「택1」 문구로 변환기가 건너뜁니다** — 신한은 Grok 담당이라 그대로 둡니다.

### 2026-12-22 (18일차) 확인한 원문 경로·규칙

- **전북은행 카드 상세는 목록 페이지의 `상세보기` 버튼이 부르는 정적 `.act` 페이지입니다.** 프리미엄 카드는 `https://www.jbbank.co.kr/CRCD_PREM_CARD_00.act`의 `btn_detail_05`(1st 플래티늄+) → `/js/jsp/cad/CRCD_PREM_CARD_00.js`에서 `CRCD_PREM_CARD_05.act`처럼 카드별 정적 주소를 찾을 수 있습니다(본문 1.9만 자, 혜택 표·연회비·심의필 포함). 체크카드는 `GDS_GDNC_CHCR_09.act`(스마트캐시백 체크)처럼 카드 자체 주소가 정적입니다. `jb-credit-1`은 정리본이 바우처 1줄뿐이었는데 원문으로 6줄(기본 0.7%·건당 10만원 이상 추가 0.5%·골프장·영화관·ATM·바우처)을 채우고 docDate를 여신금융협회 심의필 제2019-C1a-02010호(2019-03-04)로 정정했습니다.
- **우체국 금융상품몰 상세는 셸 HTML이고 본문은 POST AJAX입니다.** `mall.epostbank.go.kr/IPCDCI0000.do?gds_cd=<코드>`에서 세션 쿠키를 받은 뒤 `POST /IPCDCI00R01.do`(gds_cd)로 기본정보(`GDS_KORN_NM`·`NOFA_CARD_ANLF_CN`·`NOFA_GDS_BENFT_CN`·`NOFA_CARD_DSCNT_LIMT_CN`·`file[]`), `POST /IPDGDI00R02.do`(gds_cd)로 탭 본문(유의사항·월캐시백한도·발급안내·상품안내의 `PSTG_WRTG_CN` HTML)을 받습니다. 상품설명서는 `file[].ELDOC_FILE_ID`로 `POST /CMDMDM0000R01.do`(fileId) → `fullFileCoursWeb`·`encOrginlFileNm`을 받아 `/component/file/ND_fileDownloadPath.do?fullFileCoursWeb=…&orginlFileNm=…`로 내려받습니다(상품안내서 `20230503141220xv`, PDF 본문에 심의필 날짜는 없고 파일명도 `-19000101.pdf`로 자리표시라 전자문서 등록일을 docDate로 두고 `unverified`에 적음).
- **현대카드 공시실용 가이드북 PDF는 `www.hyundaicard.com/upload/card/가이드북_공시실용_<카드명>_261214.pdf` 패턴(URL 인코딩)으로 직접 읽힙니다.** curl은 000이지만 web_fetch로 열리며, 끝 줄에 여신금융협회 심의필 번호·날짜가 있습니다 — NOL 현대카드 제2026-C1a-17169호(2026-11-12), NOL 현대카드 Reserve 제2026-C1a-15298호(2026-10-07). 상품 페이지 `CPCCR0201_01.hc?cardWcd=NOLE2`(NOL)·`NOLE2P`(Reserve)를 `url`로 씁니다(`nol.yanolja.com`은 `CARD_DOMAINS` 밖).
- **삼성카드 B1의 docDate는 상세 `__NUXT__`의 `htmlList/notice` 심의번호 줄입니다.** `mpoNum`(2026-C1h-16224, 2026-10-26)은 전 카드 공통 공시 심의필이라 docDate로 쓰면 틀립니다. 18일차 정정: `samsung-aap1451` 2026-03-26(제2026-C1h-04139호) · `samsung-aap1894` 2026-02-13(제2026-C1h-02118호) · `samsung-aap1870` 2026-07-10(제2026-C1h-10419호) · `samsung-abp1517` 2025-02-27(I3133-25-994) · `samsung-abp1542` 2017-08-29(I3128-17-1209) · `samsung-abp0508` 2016-03-25(H3121-16-564). `samsung-abp1871`·`samsung-aap1450`은 기존 docDate가 원문과 일치.
- **신한카드 PC 상품 페이지(`shinhancard.com/pconts/html/card/apply/credit/1192661_2207.html`)는 정적 HTML에 혜택 표·심의필까지 들어 있습니다**(4,582자 본문, 브라우저 불필요). `cu-credit-2` B.Big(삑) 정리본에 빠져 있던 **온라인 영화 예매 할인**(CGV·메가박스 9천원 이상 1,500원·1만 8천원 이상 3,000원, 1일 2회·월 4회·연 12회)을 추가하고, 신규 발급 회원 grace와 교통카드 전전월 기준을 적었습니다.
- **하나카드 대구로 카드(`hana-16798`)는 모바일 `CD_PD_SEQ=16798`/`16797` 모두 '내게 맞는 카드 찾기'로, PC `OPI41000000D.web?CD_PD_SEQ=16798`은 '카드 한눈에 보기' 목록으로 떨어집니다**(현재 카드 목록에 없음 — 상세 원문 미확보, 보류). 롯데 `P11162-A11162`는 상세 API가 「존재하지 않는 상품입니다」를 반환했습니다.
- **수협 `suhyup-244` 비자플래티늄(개인)은 목록에 「판매중지상품」으로 표시**되어 있습니다(단종 공지 시행일 미확인으로 정리본 미작성).

### 2026-12-21 (17일차) 확인한 원문 경로·규칙

- **현대카드 제휴서비스 상세표는 `#popAffiService` 팝업 안에 있습니다.** 페이지 요약에는 「리터당 15~95원」 같은 범위만 있고 **전월 이용금액 구간별 리터당 할인액·추가 할인 월간 통합한도(4/12/20/28만원) 표**는 「제휴서비스 바로가기」 팝업(`document.getElementById('popAffiService').innerText`, 또는 `tr` 셀 — rowspan 주의)에 있습니다. 페이지 맨 아래 「준법감시심의필 / 여신금융협회 심의필」 줄이 docDate 근거입니다(2026-12-21: `hyundai-mlsb` 2026-11-25, `hyundai-lsbsoilx` 2026-06-10, `hyundai-lsbskenx` 2026-06-11, `hyundai-amgle2`·`amgre2` 2026-10-26). Amex Edition2는 MR 적립 표 밖에 The Hotel Collection(2박↑ 크레딧 US$100)·프리미엄 서비스(전월 50만↑)가 따로 있습니다.
- **신협(`cu.co.kr`) `selectCard.do?cardSn=<번호>&mi=100253`은 브라우저에서 전부 렌더됩니다.** 주요서비스 표·전월실적 구간별 캐시백 한도·심의필이 한 번에 나옵니다. 다만 **「상품설명서 다운로드」 링크의 fileKey가 바뀝니다**(12-21: cu-5 82883→83005, cu-6 82882→83004; 옛 fileKey는 404 HTML). 현재 페이지 HTML에서 `fileDownload.do?fileKey=`를 찾아 받고 이미지 PDF는 PyMuPDF 110dpi PNG로 렌더합니다. **신용카드 목록(`selectCardList.do?searchCardTyCode=credit`)의 카드 링크는 `javascript:;`** 라 상세 URL을 못 얻습니다(`cu-credit-2` 보류).
- **구간표의 첫 칸을 한 칸 밀어 적지 마세요.** `cu-5` 정리본은 「30만 미만 0원」을 `{spend:300000, cap:0}`으로 적어 30~50만 구간 한도가 0원으로 남아 있었습니다 — 표대로 `{spend:300000, cap:5000} … {spend:3000000, cap:30000}`입니다. 그리고 cu-5의 특화서비스(주유·의료·이·미용)는 원문 「전월 실적에 관계없이」라 `minimumSpend` 0입니다.
- **토스뱅크 상품 페이지는 정적 HTML + `<script id="__NEXT_DATA__">`** 입니다. 상단 subtitle이 최신 준법감시인 심의필(`2026-3834`, 2026.12.14~), 상세(연회비·K-패스·해외 이용·기타 유의사항)는 `__NEXT_DATA__`의 `plain_text` 블록에 있습니다. 모임카드 혜택 유의사항(온라인 결제·상품권·이마트 에브리데이·해외 결제·입점 임대매장 제외)도 이 데이터에 있습니다.
- **케이뱅크 알파카드**는 정적 HTML 본문 요약 + JSON-LD `additionalProperty`의 `혜택 - 별모아캐시백`(3천원 이상 결제 시, 3천원 이상 3번 결제 → 별 1개 → 쿠폰, 매월 최대 1만원). docDate는 본문 하단 `준법감시인 심의필 2026-2840 (2026.12.14)`.
- **수협은행 상세는 프레임셋(`window.frames[1]`)** 이라 목록(`FPD00040` 신용 / `FPD00041` 체크)에서 **카드 링크를 클릭해야** 상세가 렌더됩니다. 상세 하단 「여신금융협회 심의필 제2026-C1h-08576호(2026.06.10기준)」로 docDate를 확인합니다.
- **우체국 금융상품몰(`mall.epostbank.go.kr/IPCDCI0000.do?gds_cd=<코드>`)은 탭을 눌러야** 상품안내·공통서비스(그린 멤버스)·월캐시백한도·유의사항 각각의 본문이 DOM에 붙습니다. 월 캐시백 한도는 일반 5천/1만/2만 + 우체국서비스 1만2천(전월 30·50·100만).
- **우리카드**는 브라우저 `[role=tabpanel]`의 **`textContent`**(innerText는 접힌 혜택이 빠짐)를 이어 붙여 읽습니다(12-21 5장). 그랑블루 체크카드는 기프트 바우처 1줄만 있어 **모아포인트 적립(0.3~1.0%)과 프리미엄 서비스 8종이 통째로 빠진** 카드였습니다.
- **광주은행 카카오페이 체크카드(`kj-CDR20171202013`)는 월간 통합 할인한도(20만 5천/50만 1만/100만 2만)와 통합 월 2회**를 원문 표에서 확인해 「구간표 재확인 중」을 해소했습니다.

### 2026-12-20 (16일차) 확인한 원문 경로·규칙

- **삼성카드 상세는 `window.__NUXT__` 페이로드를 Node로 실행해 풀면 됩니다.** 상세 HTML(`https://www.samsungcard.com/home/card/cardinfo/PGHPPCCCardCardinfoDetails001?code=<코드>`)의 `<script>window.__NUXT__=(function(...){...}(...));</script>`에서 식을 뽑아 Node(`/workspace/.tools/node-v22.24.0-linux-x64/bin/node`)로 `window.__NUXT__=f()`를 계산하면 `fetch['data-v-…:0'].tabBubbleItems[].propsItem.html`에 카드서비스 표·연회비가 들어 있습니다. 자세한 표는 `wcms/detail/htmlList`·`notice`에 있고, **카드 자체 심의필 날짜는 `notice`의 심의번호 줄**, `mpoNum 2026-C1h-16224`는 전 카드 공통 공시 심의필이라 docDate로 쓰지 않습니다. 11장 한 번에 확보.
- **KB국민카드 상세 HTML은 상품설명서 PDF가 이미지여도 표를 줍니다**: `card.kbcard.com/CRD/DVIEW/HCAMCXPRICAC0076?cooperationcode=<번호>&mainCC=a`(정적 44만 자, 태그 제거 본문 3만 자)에 혜택 표·통합 한도표·심의필이 그대로 있습니다. 노리2 체크(KB Pay)·(Play)·보탬e PDF 3장(169자 이미지)이 이 경로로 해결됐고, 노리2의 월간 통합할인한도 20만 2만/40만 3만/60만 4만/80만 5만은 기존 정리본 `sharedTiers`와 일치했습니다.
- **NH농협 카드 상세(`card.nonghyup.com/servlet/IpCc2021R.act?CD_WRS_SQNO=<번호>&WRS_TUP_C=<코드>`)는 정적으로 읽히지만, 정리본이 페이지보다 적게 담긴 카드가 남아 있었습니다.** `nh-90000387`은 특별혜택 3줄만 있고 「주요 서비스」 10줄이 통째로 빠져 있었고(3→13줄), `nh-90000396`은 KT 통신·할부 2줄만 있고 「생활 할인 서비스」(커피·베이커리·영화)와 놀이공원 절이 빠져 있었습니다(2→6줄). NH B1을 대조할 때는 페이지의 `카드서비스` 절을 시작부터 끝까지 읽어 **별도 절(생활 할인·놀이공원·부가 서비스)이 빠지지 않았는지** 확인합니다.
- **하나카드 모바일 상세 `https://m.hanacard.co.kr/MKCDCM1000M.web?CD_PD_SEQ=<번호>`는 EUC-KR 정적 HTML**(본문 8~25k자)로 혜택 표·실적별 건수표·심의필이 있습니다. **하나 이벤트 목록·상세는 `MKEVT1000M.ajax?pageIndex=N&pageSize=20`(EUC-KR JSON, `eventListMap.list[].EVN_SEQ`·`EVN_SDT`·`EVN_EDT`)와 `MKEVT1010M.web?EVN_SEQ=<번호>`**로 읽습니다. 12-20 확인: 60727(휘닉스파크 스키·객실 프로모션)이 미등재여서 새로 등록, 60725(무빙 급여이체 메가커피)·60692(세뱃돈)는 기존 등재분과 일치.
- **우리카드는 curl로 받으면 공통 셸(6,097자)만 옵니다.** 브라우저로 상세를 연 뒤 `Array.from(document.querySelectorAll('[role=tabpanel]')).map(x=>x.textContent)`를 이어 붙여 접힌 혜택까지 읽습니다(12-20 `woori-102865` 확인).
- **현대카드는 curl이 타임아웃이지만 브라우저로는 열립니다.** Amex Edition2는 MR 적립(기본 1,000원당 1MR·5개 영역 5MR, 영역별 월 15,000MR)과 **연간 보너스 85만원 상품권 바우처(첫해 누적 400만원/2차년도 3,600만원, 연 1회)**가 본문에 있고, 바우처는 A11로 월 피킹률에서 뺍니다.
- **수협·전북·광주·우체국·CU 상세는 여전히 셸/스크립트 렌더**입니다(수협 3.5~4k자, CU `selectCard.do` 2.4k자, kjbank 400). 브라우저 판독이 필요합니다.
- **NH 이벤트 목록도 정적으로 읽힙니다**: `POST https://card.nonghyup.com/servlet/IpCb2001R.act`(`pageNum`·`pageSize`·`menu_id=IPCB010501`), 링크 `goEvtDtail('<번호>','A')`. 12-20 1쪽 12건 전부 기존 등재분과 일치(신규 0).

### 2026-12-16 (15일차) 확인한 원문 경로·규칙

- **검수 전에 `python3 tools/data/inbox.py merge`를 먼저 돌립니다.** `paymorevent/data/card-terms.json`은 커밋본이 아니라 배포 때 merge가 만드는 파일입니다. 이 파일이 낡아 있으면 `picking_audit.py`가 **존재하지 않는 플래그**를 만들어 냅니다(2026-12-16: 낡은 파일 때문에 A15 11건·A14 7건·A13 1건·A18 1건이 생겼고, merge 뒤 모두 0건으로 돌아왔습니다). 없는 플래그를 쫓아 카드를 고치지 마세요.
- **IBK기업은행·BC 발급 카드는 `www.bccard.com/app/card/{Credit,Check}CardMain.do?gdsno=<번호>&mbkNo=003`이 정적입니다.** 혜택 표(구분·조건·한도)가 HTML에 그대로 있어 `curl` + 태그 제거로 카드당 4~30KB를 받습니다. 19장을 한 번에 확보했습니다(2026-12-16).
- **카카오뱅크 상품 페이지(`kakaobank.com/products/<슬러그>`)도 정적**입니다. 연회비·브랜드·이용한도·심의필·프로모션 혜택이 본문에 있습니다.
- **삼성카드는 이 방식으로 부족합니다** — 상세 HTML은 요약만(2~3천 자)이고 혜택 표는 `__NUXT__` 페이로드에 있습니다. 삼성 B1 카드는 NUXT 디코드 경로로 따로 처리합니다.
- **수집 파일의 `issuer`는 파일 하나에 한 값**이어야 합니다. 여러 발급사 카드를 한 파일에 담으면 `inbox.py validate`가 「issuer는 … 중 하나」로 실패합니다(2026-12-16 롯데·IBK·카카오뱅크를 파일 3개로 분리).
- **마일리지 카드의 `value`는 단위까지 적습니다.** 기존 정리본 여러 장이 「1,500원」·「원당1마일」처럼 잘려 있었습니다(2026-12-16 `ibk-104506`·`ibk-033103`·`ibk-034721`·`ibk-103039`·`ibk-225018`·`ibk-103401`·`ibk-104084`). 원문 표의 「1,500원당 1마일리지 / 3,000원당 1마일리지(소기업)」를 그대로 적고, 개인·기업 한도는 `limits`·`conditions`로 나눕니다.
- **IBK 카드의 혜택 표는 '통합할인한도'가 본체인 경우가 많습니다.** 예: 참! 좋은 kt wiz(신용) 30만 1만 / 70만 2만 / 150만 4만, (체크) 20만 5천 / 50만 1만 / 100만 2만 — 줄마다 `shared`(예: `월간 통합할인한도`)를 붙이고 `tiers`로 구간 한도를 적습니다.

### 2026-12-15 (14일차) 확인한 원문 경로·규칙

- **롯데카드는 상세 페이지가 부르는 API로 상품설명서 없이 표를 받습니다.** `POST https://www.lottecard.co.kr/api/gateway/card-apply/detail-search.lc`, 본문 `{"vtCdKndC": "<코드>"}`, 헤더 `Content-Type: application/json` + `Referer: https://www.lottecard.co.kr/xfront/card/card-detail/?vtCdKndC=<코드>`. 응답 `resVO.cardFavorDetailInfoList[].fvrCn`에 혜택 표 HTML(제외조건·심의필 문구 포함), `resVO.cardDetailInfo`에 상품명·출시일(`cdBgDt`)·심의필(`srnEplCn`), `resVO.baseAnnualFeeDetailList`에 브랜드별 연회비가 있습니다. **신형 코드(`P15xxx`·`P16xxx`)도 이 경로로 열립니다** — 상품설명서 PDF(`cardProvisionPath/<코드>.pdf`)가 404인 카드의 정답 경로입니다.
  - 단, 일부 카드(`P14345`·`P14349`·`P15756` 등)는 `fvrCn`이 빈 문자열입니다. 카드사 페이지에도 표가 없는 카드라 추정하지 말고 보류로 남깁니다.
  - 가족·후속 코드(`C10343-B10347` 등)는 자기 코드로는 PDF가 없어도 대표 코드(`C10343-A10343`)의 표를 함께 봅니다.
- **국민행복카드(롯데 신용·체크)는 '국가바우처'와 '카드 특화서비스'를 나눠 적습니다.** 정리본에 바우처(임신·출산 진료비)만 있고 쇼핑 5%·헬스·육아/교육·교통·통신 표가 통째로 빠진 사례가 있었습니다(2026-12-15). 통합한도는 고정액이 아니라 **"지난달 이용금액의 5%(실적 30만원 이상일 때 생성)"** 이므로 `cap`에 숫자를 넣지 말고 `shared`(예: `특화서비스 통합한도`) + `conditions`에 규칙을 적고, `minimumSpend`는 30만원으로 둡니다.
- **`capScope: "건"`은 통합한도(%)가 있는 줄에 쓰지 않습니다.** "월 2회·건당 5천원"은 `capScope: "월"` + `cap: 10000`(2회 합)으로 적고 건당 조건은 `limits`(40자 이내)에 남깁니다. `건`으로 두면 A15로 잡힙니다(2026-12-15 `C10991`·`P10989`).
- **M포인트 원 가치는 1 M포인트 = 1원입니다(현대카드 가이드북 원문).** "일상 사용처, M몰, 자동차 구매 등은 1 M포인트 = 1원으로 사용 · 단, M포인트 교환 시 1 M포인트 = 2/3원으로 환산되어 사용" — the Orange · MB Sunny · SC the Red/the Red Stripe Edition2/ZERO Edition3(포인트형) 가이드북에 같은 문장이 있습니다. 요율의 M포인트 1:1 환산은 이 근거로 유지하고, 교환 2/3원은 `conditions`에 적습니다(A6의 "M포인트 1:1 원화 환산 여부 확인"은 확인 완료 항목).
- **`limits`는 40자 이내, `label`은 20자 이내, `spendBasis`는 100자 이내**입니다(`inbox.py validate`). 긴 조건은 `conditions`로 옮깁니다.
- **정리본 이름(name)을 고칠 때는 그 카드가 처음 들어온 수집 파일을 직접 고칩니다.** `inbox.py merge`가 정리본을 `(발급사, 이름, cardId)`로 인덱싱하므로, 이름만 바꾼 새 파일을 더하면 예전 이름 항목이 남아 두 벌이 되고 카드 DB와 이름이 다른 쪽이 화면에 붙지 않습니다(2026-12-15 `lotte-C10343-A10343`: 정리본 "롯데 Weekly 체크카드" ↔ DB "위클리 체크카드"로 혜택 표가 통째로 안 붙던 문제). 원문 상품명은 상세 API `cardDetailInfo.vtCdKndNm`로 확인합니다.
