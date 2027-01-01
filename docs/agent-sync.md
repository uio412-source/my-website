# 🤝 GPT · Claude · Pickle 공용 작업 현황판

_자동 생성 2027-01-02 06:45 KST · `python tools/data/agent_sync.py` · 기계용 JSON은 [`data/agent-status.json`](../data/agent-status.json)_

> **작업 시작 전에 이 파일과 `data/agent-status.json`, `data/collect-queue.json`(`todo`만), `data/inbox/`의 key, 열린 PR을 봅니다.**
> **끝나면 `data/agent-notes/<내 파일>.json`에 한 일·실패·다음 시작점을 적고 `python tools/data/agent_sync.py`를 돌립니다.**
> 이 파일과 `data/agent-status.json`은 스크립트가 만드니 손으로 고치지 마세요(다음 실행 때 덮어씁니다).

## 1. 에이전트별 이름표 — 브랜치·파일이 겹치지 않게

| 에이전트 | 기록 파일(내 것만 고침) | 브랜치 | 수집 파일 이름 | 수집 PR 자동 머지 |
|---|---|---|---|---|
| **ChatGPT** (예약 작업·Dot) | `data/agent-notes/chatgpt.json` | `ai/chatgpt/data-YYYY-MM-DD` | `YYYY-MM-DD-<출처>.json` (접미사 없음) | 됨(마지막 커밋 10분 뒤) |
| **Claude** | `data/agent-notes/claude.json` | `ai/claude/<작업내용>` | `YYYY-MM-DD-<출처>-claude.json` | 안 됨(사람·에이전트가 확인 후 머지) |
| **Pickle** | `data/agent-notes/pickle.json` | 수집 `ai/chatgpt/data-YYYY-MM-DD-pickle*` · 코드·문서 `ai/pickle/<작업내용>` | `YYYY-MM-DD-<출처>-pickle.json`, 같은 날 두 번째부터 `-pickle2`·`-pickle3` | 수집 PR만 됨 |
| **Grok** (대안 탐색·반례 검토·수집/검수) | `data/agent-notes/grok.json` | 수집 `ai/chatgpt/data-YYYY-MM-DD-grok*` · 코드·문서·검수 `ai/grok/<작업내용>` | `YYYY-MM-DD-<출처>-grok.json`, 같은 날 두 번째부터 `-grok2`·`-grok3` | 수집 PR만 됨 |

- **`-pickle`은 Pickle만, `-claude`는 Claude만, `-grok`은 Grok만 씁니다.** 접미사 없는 수집 파일은 ChatGPT 것입니다.
- 접미사는 영문 소문자·숫자·하이픈만. 같은 날 같은 출처를 둘이 모아도 파일 이름이 달라 겹치지 않습니다.
- Pickle·Grok의 수집 브랜치는 `ai/chatgpt/data-`로 시작해야 자동 머지 대상이 됩니다. 커밋을 다 올린 뒤 PR을 엽니다. 이 PR은 워크플로만 머지합니다(직접 머지하지 않음). inbox 새 파일이 아닌 변경(기록·문서·기존 inbox 수정)은 `ai/<에이전트>/…` 브랜치로 따로 올립니다.
- 새 에이전트가 들어오면 `ai/<이름>/…` 브랜치와 `data/agent-notes/<이름>.json`을 씁니다(표에 줄을 더하세요).
- **Mr. Deal(핫딜·온누리·브랜드·상품권 일정 포함)은 2026-12-02 Ahn 결정으로 전체 폐지. 관련 수집·게시를 하지 않는다.** 어느 에이전트도 Mr. Deal 관련 inbox·수집·게시 PR을 올리지 않는다.

### 영역 (같은 파일을 둘이 동시에 고치지 않기)

| 영역 | 기본 담당 | 규칙 |
|---|---|---|
| `data/inbox/**` | ChatGPT · Pickle (수집) | 파일 이름 접미사로 분리(위 표). 다른 에이전트가 같은 종류·출처를 모을 때도 접미사를 다르게 |
| `docs/roadmap.md` | 그날 작업한 에이전트 | 자기 작업이 끝날 때 한 일만 덧붙임(기존 줄 수정 금지) |
| `paymorevent/**` · `hotels/**` · `travel/**` · `assets/**` · `*.html` | Claude (코드) | 고치기 전에 잠금 표시. 같은 파일이 열린 PR에 있으면 그 PR이 머지된 뒤에 |
| `tools/data/**` · `docs/data-update.md` · `README.md` · `AGENTS.md` | 누구나 | 작은 변경만, 잠금 표시하고 한 PR에 한 가지 |
| `data/collect-queue.json` | `tools/data/queue.py`만 | 손으로 고치지 않음(수집 PR 머지 뒤 자동 갱신) |
| `data/agent-notes/<에이전트>.json` | 그 에이전트만 | 남의 파일은 읽기만 |
| `docs/agent-sync.md` · `data/agent-status.json` | `tools/data/agent_sync.py`만 | 손으로 고치지 않음 |

## 2. 최근 PR · 업데이트 이력 (KST)

| PR | 에이전트 | 내용 | 반영 시각 | 영역(파일) | 상태 |
|---|---|---|---|---|---|
| [#1169](https://github.com/uio412-source/my-website/pull/1169) | Pickle | data(2027-01-02): NH농협카드 1월 이벤트 27건 (Pickle) | 2027-01-02 06:35 | 1파일 · data/inbox/card-events 1 | 머지 |
| [#1167](https://github.com/uio412-source/my-website/pull/1167) | Pickle | data(2027-01-02): 카드 이벤트 2건·제주항공 3건 (Pickle) | 2027-01-02 06:24 | 3파일 · data/inbox/card-events 2 · data/inbox/tra… | 머지 |
| [#1168](https://github.com/uio412-source/my-website/pull/1168) | Pickle | data(insights): 유튜브 새 영상 요약 동기화 — 6편(오선 2·올랜도 3·디벨롭몽 1) | 2027-01-02 06:16 | 1파일 · data/ 1 | 머지 |
| [#1166](https://github.com/uio412-source/my-website/pull/1166) | Pickle | chore(agent): 2027-01-02 전 영역 최신화 작업 잠금 (Pickle) | 2027-01-02 06:05 | 3파일 · data/ 2 · docs/ 1 | 머지 |
| [#1165](https://github.com/uio412-source/my-website/pull/1165) | Pickle | data(2027-01-02): 21일차 야간 카드 검수 — B1 7장 피킹률 신규 산출(kt wiz·I-… | 2027-01-02 02:50 | 12파일 · data/inbox/card-terms 4 · docs/ 4 · data… | 머지 |
| [#1164](https://github.com/uio412-source/my-website/pull/1164) | Pickle | chore(agent): 2027-01-02 21일차 야간 카드 검수 작업 잠금 (Pickle) | 2027-01-02 02:41 | 3파일 · data/ 2 · docs/ 1 | 머지 |
| [#1162](https://github.com/uio412-source/my-website/pull/1162) | Pickle | chore(agent): 01-01 최종 3곳 대조 기록 — pp 3곳 6건 회복·신규 상세 200 | 2027-01-01 07:02 | 3파일 · data/ 2 · docs/ 1 | 머지 |
| [#1161](https://github.com/uio412-source/my-website/pull/1161) | Pickle | chore(agent): 2027-01-01 전 영역 최신화 기록·잠금 해제 (Pickle) | 2027-01-01 06:54 | 3파일 · data/ 2 · docs/ 1 | 머지 |
| [#1158](https://github.com/uio412-source/my-website/pull/1158) | Pickle | data(2027-01-01): 카드·페이 이벤트 수집 — BC 29·롯데 26·KB 20·카카오페이 15… | 2027-01-01 06:45 | 15파일 · data/inbox/card-events 15 | 머지 |
| [#1160](https://github.com/uio412-source/my-website/pull/1160) | Pickle | fix(card-events): 2027년 1월 연장·월간 갱신 이벤트 기간 정정 (하나·KB·BC·우리) | 2027-01-01 06:34 | 7파일 · data/inbox/card-events 7 | 머지 |
| [#1159](https://github.com/uio412-source/my-website/pull/1159) | Pickle | data(2027-01-01): 유튜브 라이브 갱신 — 이지은 신규 1편 포함 6채널 24편 | 2027-01-01 06:34 | 1파일 · data/ 1 | 머지 |
| [#1157](https://github.com/uio412-source/my-website/pull/1157) | Pickle | chore(agent): 2027-01-01 전 영역 최신화 작업 잠금 (Pickle) | 2027-01-01 06:26 | 3파일 · data/ 2 · docs/ 1 | 머지 |
| [#1156](https://github.com/uio412-source/my-website/pull/1156) | Pickle | data(2027-01-01): 20일차 야간 카드 검수 — B1 7장 피킹률 신규 산출(무실적 마일리지·… | 2027-01-01 02:48 | 9파일 · docs/ 4 · data/ 3 · data/inbox/card-terms… | 머지 |
| [#1155](https://github.com/uio412-source/my-website/pull/1155) | Pickle | chore(agent): 12-31 최종 3곳 대조 — 운영 pe 109·pe-pay 6·hlv 12-30… | 2026-12-31 06:52 | 3파일 · data/ 2 · docs/ 1 | 머지 |
| [#1154](https://github.com/uio412-source/my-website/pull/1154) | Pickle | chore(agent): 12-31 전 영역 최신화 기록 — 카드 이벤트 11건·유튜브 13편·3곳 대조 | 2026-12-31 06:44 | 3파일 · data/ 2 · docs/ 1 | 머지 |
| [#1152](https://github.com/uio412-source/my-website/pull/1152) | Pickle | data(card-events): 12-31 우리카드 삼성월렛 해외결제 갤럭시 경품 이벤트 1건 — Pic… | 2026-12-31 06:30 | 1파일 · data/inbox/card-events 1 | 머지 |
| [#1149](https://github.com/uio412-source/my-website/pull/1149) | Pickle | data(card-events): 12-31 카드 이벤트 10건 (하나 4·NH 1·KB 2·BC 2·롯데… | 2026-12-31 06:29 | 5파일 · data/inbox/card-events 5 | 머지 |
| [#1153](https://github.com/uio412-source/my-website/pull/1153) | Pickle | data(insights): 운영 빌드 유튜브 요약 동기화 — 11편(오선 2·올랜도 4·위폴 2·수페TV… | 2026-12-31 06:26 | 1파일 · data/ 1 | 머지 |
| [#1151](https://github.com/uio412-source/my-website/pull/1151) | Pickle | fix(card-events): KB PRIME 3건 기간 연장(2027-02-28)·NH 4872 제목 … | 2026-12-31 06:15 | 2파일 · data/inbox/card-events 2 | 머지 |
| [#1150](https://github.com/uio412-source/my-website/pull/1150) | Pickle | data(insights): 유튜브 새 영상 요약 동기화 — 이지은 vtaJmA6u1VQ·위폴 -2ivhp… | 2026-12-31 06:11 | 1파일 · data/ 1 | 머지 |
| [#1148](https://github.com/uio412-source/my-website/pull/1148) | Pickle | chore(agent): 12-31 전 영역 최신화 작업 잠금 (Pickle) | 2026-12-31 06:10 | 3파일 · data/ 2 · docs/ 1 | 머지 |
| [#1147](https://github.com/uio412-source/my-website/pull/1147) | Pickle | chore(agent): 12-30 prod pay-events-pay 7건 회복 확인 — skipped … | 2026-12-30 06:55 | 3파일 · data/ 2 · docs/ 1 | 머지 |
| [#1146](https://github.com/uio412-source/my-website/pull/1146) | Pickle | chore(agent): 12-30 최종 확인 보완 — prod 3곳 대조 시각·PAYCO 일시 누락 sk… | 2026-12-30 06:46 | 3파일 · data/ 2 · docs/ 1 | 머지 |
| [#1145](https://github.com/uio412-source/my-website/pull/1145) | Pickle | chore(agent): 12-30 전 영역 최신화 기록 — 카드 6건·유튜브 2편·미국 12-29 종가·… | 2026-12-30 06:36 | 3파일 · data/ 2 · docs/ 1 | 머지 |
| [#1143](https://github.com/uio412-source/my-website/pull/1143) | Pickle | data(card-events): 12-30 카드 이벤트 6건 (BC·NH·KB·하나·삼성) — Pickle | 2026-12-30 06:28 | 5파일 · data/inbox/card-events 5 | 머지 |

_(최근 25건만. 전체는 `data/agent-status.json`의 `recentPRs`.)_

## 3. 지금 진행 중 · 잠금 · 다음 시작점

### 잠금 (작업 중인 영역 — 끝나면 `lock`을 `null`로 비웁니다)

| 에이전트 | 영역 | 브랜치 | PR | 시작 | 지난 시간 | 메모 |
|---|---|---|---|---|---|---|
| Grok | `paymorevent/data/picking-review.json(삼성 카드만)`, `docs/samsung-audit-2026-12-03.md`, `data/inbox/card-events/*-grok.json`, `data/inbox/card-terms/2026-12-03-*-grok.json` | `ai/grok/samsung-audit-2026-12-03 · ai/chatgpt/data-2026-12-03-grok` | - | 2026-12-03 07:30 | 719시간 ⚠ 확인 필요 | 평일 7시 점검·삼성카드 전수 대조 |

_6시간이 넘은 잠금은 이미 끝난 작업일 수 있습니다. 내 것이면 `lock`을 비우고, 남의 것이면 그 에이전트 기록을 봅니다._

### 열린 PR

| PR | 에이전트 | 브랜치 | 만든 시각 | 영역(파일) | 내용 |
|---|---|---|---|---|---|
| [#1170](https://github.com/uio412-source/my-website/pull/1170) | Pickle | `ai/pickle/record-2027-01-02` | 2027-01-02 06:44 | 3파일 · data/ 2 · docs/ 1 | chore(agent): 2027-01-02 전 영역 최신화 기록 — 카드 29건·제주항… |
| [#1163](https://github.com/uio412-source/my-website/pull/1163) | ChatGPT | `ai/chatgpt/pickle-collection-qual…` | 2027-01-01 21:51 | 9파일 · tools/data 4 · data/ 2 · docs/ 2 … | Mr.sites 정기 수집을 Pickle로 일원화하고 신규 행사 상세·조건 검사 |
| [#1125](https://github.com/uio412-source/my-website/pull/1125) | ChatGPT | `ai/chatgpt/stocks-universe-1226` | 2026-12-26 20:54 | 10파일 · data/ 3 · docs/ 3 · assets/ 2 외 … | Mr. Stocks 관심종목에 미국 지수·SCHD 구성종목 571개 추가 |
| [#1095](https://github.com/uio412-source/my-website/pull/1095) | 기타 | `claude/shinhan-event-dates-2026-1…` | 2026-12-22 13:29 | 1파일 · data/inbox/card-events 1 | 신한카드 이벤트 6건 기간 연장 반영 |
| [#1074](https://github.com/uio412-source/my-website/pull/1074) | 기타 | `claude/event-ended-status-and-dis…` | 2026-12-19 13:21 | 6파일 · paymorevent/ 2 · .github/ 1 · doc… | fix: 종료일 지난 이벤트 상세 '종료' 표시 · 단종 시행일 공개본 재빌드 |
| [#1073](https://github.com/uio412-source/my-website/pull/1073) | ChatGPT Dot | `ai/dot/kbank-december-event-1219` | 2026-12-19 10:09 | 1파일 · data/inbox/card-events 1 | 케이뱅크 BUSINESS 12월 캐시백 응모·이용 조건 정정 |
| [#1016](https://github.com/uio412-source/my-website/pull/1016) | ChatGPT | `ai/chatgpt/card-benefit-prompt` | 2026-12-14 13:45 | 5파일 · data/ 2 · docs/ 2 · 루트 1 | docs(cards): 내 AI로 카드 혜택 계산하는 공개 프롬프트 |
| [#959](https://github.com/uio412-source/my-website/pull/959) | Wepoll-insight | `ai/wepoll-insight` | 2026-12-13 07:46 | 4파일 · assets/ 2 · data/ 1 · tools/ungju… | insights: 위폴 WePoll 채널 추가 |
| [#924](https://github.com/uio412-source/my-website/pull/924) | ChatGPT | `ai/chatgpt/savings-tabs-limit-1212` | 2026-12-12 20:01 | 11파일 · savings/ 5 · data/ 2 · tools/sav… | Mr. Savings 상단 4탭 및 금리·한도순 추가 |
| [#695](https://github.com/uio412-source/my-website/pull/695) | ChatGPT | `ai/chatgpt/fix-converter-maximum-…` | 2026-11-30 14:00 | 9파일 · data/inbox/card-terms 4 · paymore… | fix(cards): 자동 피킹률의 미검증 최대값 보류 및 천원 단위 수정 |
| [#684](https://github.com/uio412-source/my-website/pull/684) | ChatGPT | `ai/chatgpt/fix-picking-review-kb-…` | 2026-11-30 12:53 | 4파일 · paymorevent/ 2 · tools/data 2 | fix(cards): 피킹률 전수검수 및 KB CHALLENGE BAG·삼성 iD GLO… |
| [#619](https://github.com/uio412-source/my-website/pull/619) | ChatGPT | `ai/chatgpt/card-event-list-detail…` | 2026-11-30 04:05 | 2파일 · tools/data 2 | fix: 목록 재수집이 카드 행사 상세를 덮지 않게 보호 |
| [#530](https://github.com/uio412-source/my-website/pull/530) | ChatGPT | `ai/chatgpt/curated-my-benefit-sug…` | 2026-11-29 21:57 | 7파일 · paymorevent/ 6 · docs/ 1 | 내 혜택 상단: 카드 + 이벤트 큐레이션 제안 |
| [#392](https://github.com/uio412-source/my-website/pull/392) | ChatGPT | `ai/chatgpt/agent-handoffs-391` | 2026-11-28 23:53 | 1파일 · docs/ 1 | 에이전트 예약 작업에서 공용 검수 요청 확인 |
| [#322](https://github.com/uio412-source/my-website/pull/322) | ChatGPT | `ai/chatgpt/fix-issuance-eligibili…` | 2026-11-28 13:38 | 10파일 · paymorevent/ 6 · data/ 2 · docs/… | fix(issuance): 발급 지원금 판정의 기준일과 카드 범위 구분 |
| [#312](https://github.com/uio412-source/my-website/pull/312) | ChatGPT | `ai/chatgpt/crash-trough-returns` | 2026-11-28 12:49 | 4파일 · assets/ 2 · tools/ungjup 1 · 루트 1 | fix(stocks): 주요 하락장 수익률을 기간 최저 종가로 계산 |
| [#286](https://github.com/uio412-source/my-website/pull/286) | ChatGPT | `ai/chatgpt/fix-terms-reward-conve…` | 2026-11-28 11:39 | 4파일 · tools/data 3 · paymorevent/ 1 | fix(cards): 피킹률 자동 변환의 조건 누락과 오래된 요율 재사용 방지 |
| [#173](https://github.com/uio412-source/my-website/pull/173) | ChatGPT | `ai/chatgpt/fix-accor-meapac-booki…` | 2026-11-27 08:46 | 1파일 · hotels/ 1 | fix(hotels): 아코르 아태 세일 예약 마감 정정 |

### 수집 대기열 (`data/collect-queue.json`, built 2027-01-02)

대기열은 만든 시점 기준입니다. `data/inbox/`에 key가 있으면 이미 한 항목이니 그 key는 빼고 고릅니다. `built`가 최근 수집 PR보다 이르면 inbox에 이미 있는 key가 `todo`로 남아 있을 수 있습니다 — 그럴 때는 `python tools/data/queue.py`로 갱신해 PR 하나로 올립니다.

- **다음 시작점** — cards `hana-16798` · brandPrograms `shinhan-mastercard-titanium`
- **남은 카드** 10 / 1466종 · **브랜드 프로그램** todo 24 · valet-only 1 / 88개 · **이벤트 출처** 한 번이라도 모은 곳 26 / 30곳
- **최근 수집일** — card-terms 2027-01-02 · brand-services 2026-12-02 · card-events 2027-01-01 · hotel-events 2026-12-19 · travel-events 2026-12-26 · card-products 2026-12-19

### 에이전트별 마지막 반영

| 에이전트 | 기록 파일 | 마지막 머지 PR | 반영 시각 | 다시 볼 것(open/workaround) |
|---|---|---|---|---|
| ChatGPT | `data/agent-notes/chatgpt.json` | - | - | 0건 |
| ChatGPT Dot | **없음 — 만들어 주세요** | - | - | 0건 |
| Claude | `data/agent-notes/claude.json` | - | - | 40건 |
| Pickle | `data/agent-notes/pickle.json` | #1169 data(2027-01-02): NH농협카드 1월 이벤트 2… | 2027-01-02 06:35 | 41건 |
| Grok | `data/agent-notes/grok.json` | - | - | 50건 |
| Wepoll-insight | **없음 — 만들어 주세요** | - | - | 0건 |
| 기타 | **없음 — 만들어 주세요** | - | - | 0건 |

## 4. 실패 · 보류 · 제외 로그 (같은 삽질 금지)

상태 — `open` 다시 볼 것 · `workaround` 다른 경로로 처리함 · `resolved` 해결됨

### 다시 볼 것 (open) — 124건

- **2026-12-12 · Claude · **
  - 사유: 변환기가 새 정리본을 옮기지 못함(무실적 기본과 조건부 혜택 구분·혼합 실적 기간·구간별 통합 한도 근거 부족·옮길 줄 없음) — 예전 계획 유지, 정리본 원문 재검수 필요
- **2026-12-11 · Claude · **
- **2026-12-11 · Claude · **
- **2026-11-30 · Grok · brand-services 38건**
  - 사유: Pickle이 오늘 brand-services 진행 중, 하나·롯데 안내 PDF 파일명 추정 실패(상세 페이지에서 찾아야 함)
  - 재시도: Pickle과 겹치지 않게 카드사 나눠서 진행
- **2026-11-30 · Grok · busan-0600000062·0600000128 국민행복**
  - 사유: 바우처 카드라 혜택 표 기준 확인 필요(자료는 받아 둠)
  - 재시도: Ahn 확인 후 수집
- **2026-11-30 · Grok · hana-16798 대구로**
  - 사유: 모바일 상세가 메인으로 이동, termsUrl PDF는 표준약관
  - 재시도: PC 상세 또는 leaflet PDF 확인
- **2026-11-30 · Grok · jbbank 23장**
  - 사유: m.jbbank.co.kr 카드몰 API COMM_FI 오류 2회, PC도 동일
  - 재시도: 다음 런에서 한 번 더
- **2026-11-30 · Grok · kakaobank internet-1 모임 체크카드**
  - 사유: 상시 혜택 없이 기간 프로모션(랜덤 캐시백, ~2026-12-31)만 있고 설명서 링크 없음
  - 재시도: 2027-01 프로모션 종료 후 상시 혜택 생기면 수집
- **2026-11-30 · Grok · kb-09206 톡톡 my point**
  - 사유: 상세에 '운영종료(재발급만)', 심의필 2022-C1a-03251
  - 재시도: 발급 종료로 queue 정리 검토
- **2026-11-30 · Grok · lotte P11162·P10636·P13984**
  - 사유: P11162·P10636 '존재하지 않는 상품', P13984 터치카드는 2022년 심의필만
  - 재시도: 발급 종료 공시 확인 후 queue 정리
- **2026-11-30 · Grok · post-anywhere-plus·post-660110350801 심사필**
  - 사유: 게시된 상품설명서 심사필 기간이 2026-10-13에 끝남(새 판 없음). 현재 게시본으로 수집
  - 재시도: 새 판 게시 시 다시 확인
- **2026-11-30 · Grok · post-everrich(우체국 에버리치 삼성체크)**
  - 사유: 우체국 상품몰 검색에서 gds_cd를 찾지 못함
  - 재시도: 상품몰 체크카드 전체 목록에서 이름으로 다시 찾기
- **2026-11-30 · Grok · post-namwon·post-dreamplus-asiana(우체국 남원사랑·드림플러스 아시아나)**
  - 사유: 상품몰에 2023년 상품설명서뿐이고 유효한 심사필 없음
  - 재시도: 새 판 상품설명서 게시 시 수집
- **2026-11-30 · Grok · suhyup PC 전용 품목 (234·905·244·441·403·496·976·924-1~14·239·139·841)**
  - 사유: www.suhyup-bank.com TLS 연결 끊김(curl·브라우저), 모바일몰(m.suhyup-bank.com)에 없음. 905는 '접근할 수 없는 메뉴'
  - 재시도: PC 사이트 접속되는 환경에서 다시
- **2026-11-30 · Grok · tossbank internet-3~6 상품설명서**
  - 사유: 토스뱅크 체크카드 페이지 '상품안내서' 버튼이 href 없이 동작하며 헤드리스 클릭으로 파일·요청이 나오지 않음 → 11-30 재시도도 실패(클릭·다운로드 안 됨)
  - 재시도: 실제(헤드 있는) 브라우저로 클릭해 PDF 받기
- **2026-11-30 · Grok · tossbank internet-3~6 재시도**
  - 사유: 상품안내서 버튼 클릭·다운로드 안 됨(우회 안 함). 페이지 혜택은 모두 기간 프로모션(스위치 캐시백 시즌6 ~2027-01-20, K-패스 추가 캐시백 ~2027-03-31)
  - 재시도: 상품안내서 PDF 직접 링크가 생기면 다시
- **2026-11-30 · Grok · 삼성카드 이벤트 목록**
  - 사유: 삼성카드 이벤트 목록이 curl·브라우저 모두 500 오류 페이지
  - 재시도: 다음 점검 때 같은 목록 주소 재시도
- **2026-11-30 · Grok · 신한·현대·우리·농협 이벤트 목록**
  - 사유: 신한 목록 JSON 404, 현대 목록 렌더 안 됨, 우리는 IPinside 보안 페이지·농협은 보안프로그램 설치 화면(IpCoB014S)으로 리다이렉트. 우회하지 않음
  - 재시도: 카드사 공식 앱 외 공개 목록 경로가 생기거나 실제 브라우저에서 열리면 재시도
- **2026-11-29 · Grok · MG새마을금고 체크카드(mg-15822 등)**
  - 사유: kfcc 상세 페이지가 빈 응답. mg-15273/15272/15486/15066은 Claude 열린 PR #277과 겹쳐 손대지 않음
  - 재시도: 브라우저 렌더로 재시도, #277 처리 후 다시 확인
- **2026-11-29 · Grok · busan 11종**
  - 사유: 대기열 URL이 카드 목록 페이지라 카드별 상세를 특정할 수 없다
  - 재시도: 부산은행 카드 상세 URL(카드 코드)을 찾아 대기열 url 교체
- **2026-11-29 · Grok · kb-04131**
  - 사유: 상품설명서 PDF가 DRM 암호화(헤더 SCDSA002)라 텍스트를 읽을 수 없다
  - 재시도: KB 카드 상세 HTML 본문이나 다른 판본 PDF 찾기
- **2026-11-29 · Grok · lotte-P14005-A14005 후불하이패스 Ⅱ**
  - 사유: 카드사 부가서비스가 없다(통행료 할인은 한국도로공사 정책). benefits가 1개 이상이어야 해 card-terms로 만들 수 없다
  - 재시도: 대기열에서 skip 처리 검토(사람 판단)
- **2026-11-29 · Grok · 오래된 문서 카드**
  - 사유: 상품설명서가 2024년 이전: nh-90000239·90000240, kj-CDR20180228001, 롯데 라스베이거스·파리·런던·햇살론·교통카드·포인트플러스 하이브리드·전자랜드·카카오뱅크 터치, bc-103132·103183, kb-04451·04918·09084, kb-04331(공통 약관만), sc-4420
  - 재시도: 2025/2026 판본이 올라오면 수집. 단종 여부는 card-products로 확인
- **2026-11-29 · Grok · 토스페이 카드 이벤트**
  - 사유: toss.im·pay.toss.im에 카드 이벤트 공개 목록이 없다(토스 앱 안에서만 보임). 공개된 '토스페이×카드사' 행사는 가맹점 페이지(온라인투어·Hmall·알라딘)에만 있어 인정 도메인이 아니다
  - 재시도: 카드사 공식 이벤트 목록·상세에서 '토스페이' 행사(예: NH농협카드 홈쇼핑 프로모션 표의 'NH농협카드 X 토스페이')를 찾아 channel 토스페이로 담기
- **2026-11-25 · Claude · 신한 The More(더모아) 등 카드 DB에 없는 인기 카드**
  - 사유: 내 카드 찾기에서 '더모아'를 쳐도 안 나옴 — catalog-snapshot.json에 카드가 없음(검색 문제 아님)
  - 재시도: card-products 수집(상품공시실)으로 판매 중 카드 누락 확인 후 카드 DB에 추가
  - 참고: roadmap 후보
- **- · Claude · Claude 세션 WebFetch — 우리카드·현대카드·롯데카드 상품설명서**
  - 사유: pc.wooricard.com PDF·상세는 오류 페이지/메인 화면만 옴, hyundaicard.com·image.lottecard.co.kr은 robots.txt 읽기 실패로 WebFetch 거부(셸은 허용 목록 밖). shinhancard.com 상세 페이지는 읽힘(연회비 칸은 JS 자리표시자)
  - 재시도: 우리·현대·롯데는 브라우저가 있는 에이전트(Pickle)가 맡기. Claude는 신한 상세 페이지부터
- **- · Claude · NH농협·삼성카드 가족 변형(ON PLATINUM·위 레아/테라 아시아나클럽·포인트, 올바른TRAVEL 중국특화, 올바른LIFE 할인형, 삼성 iD ALL(포인트)·iD STATION SK에너지/HD현대오일뱅크 등)**
  - 사유: Claude 예약 실행의 WebFetch: card.nonghyup.com 상세는 검색 결과에 안 나와 권한 요청 시간 초과(PROVENANCE_REQUIRED), samsungcard.com은 robots 거부. 셸은 카드사 접속 불가
  - 재시도: 브라우저가 있는 에이전트가 상세 페이지·상품안내 PDF(card.nonghyup.com/file/ebank/product/info/<WRS_TUP_C>.pdf)로
- **- · Claude · hana-16773 에너지 더블 카드 — 일상생활 SK주유소·파리바게뜨/뚜레쥬르·버스/지하철**
  - 사유: 상세 페이지 표에서 세 줄의 할인율·실적 칸이 비어 있음(대형마트 줄에만 5%·40만원). 병합 칸일 가능성이 있으나 페이지로 확정 못 해 세 줄은 뺌(월 한도는 각 5천원)
  - 재시도: 상품설명서 PDF나 하나카드 앱 상세에서 할인율 확인 후 세 줄 추가
- **- · Claude · hana-16798 대구로 카드**
  - 사유: 상세 페이지(CD_PD_SEQ=16798)가 카드 정보 없이 배너만 보여 줌(1회)
  - 재시도: 하나카드 카드 목록에서 대구로 카드 새 주소 찾기
- **- · Claude · hana-17034 K-패스 하나 체크카드**
  - 사유: 공식 페이지 카드명이 '모두의카드 하나 체크카드'(준법심의 2026-11-16)로 바뀌어 카드 DB 이름과 달라 화면에 안 붙음
  - 재시도: 카드 DB 이름을 바꾸거나 card-products changed로 올린 뒤 같은 페이지에서 옮기기
- **- · Claude · hana-17767 JADE First · hana-17307 건설올패스 MULTI Any 체크 · hana-16736 국민연금증 1Q 체크 · hana-16351 등유나눔 1Q 체크 · hana-16145 금쪽이 Young Hana+ 체크 · hana-15005 HoYoverse 체크 · hana-13824 MULTI Any 체크 · hana-12954 부산 동백전 체크 · hana-12796 국민행복 체크 · hana-11459 VIVA+ Allpoint 체크 · hana-11306 L.PAY 체크 · hana-10539 리틀프렌즈 체크 · hana-10223 길한통 체크 · hana-9049 VIVA+ 체크 · hana-2635 해피포인트 체크 · hana-2622 CJ ONE 체크**
  - 사유: 심의필·준법심의 모두 2019~2024년(올해·작년 규칙 밖)
  - 재시도: 새 판이 올라오면 같은 페이지에서
- **- · Claude · hana-17768 JADE First Centum · hana-17766 JADE Prime · hana-19217 JADE Prime 골드클럽 · hana-18242 카카오페이 트래블로그 체크 · hana-17668 토스하나 2.0 · hana-10764 CLUB1 200**
  - 사유: 심의필·준법심의 모두 2022~2024년(올해·작년 규칙 밖)
  - 재시도: 새 판이 올라오면 같은 페이지에서
- **- · Claude · hana-kiwoom 키움증권 하나카드**
  - 사유: 대기열 주소가 키움증권 이벤트 페이지(evt.kiwoom.com)라 하나카드 공식 상세(CD_PD_SEQ)를 못 찾음
  - 재시도: 하나카드 카드 목록에서 키움증권 하나카드 상세 주소 찾기
- **- · Claude · hotels/valet.json pending 4장(삼성·롯데 PDF 출처)**
  - 사유: static11.samsungcard.com·image.lottecard.co.kr PDF가 컨테이너 프록시에서 막히고 WebFetch는 robots로 거절
  - 재시도: 브라우저에서 PDF를 열거나 HJ가 첨부
- **- · Claude · hyundai-mbzrup·mbzro·zroscmbe3 (ZERO Up·ZERO Edition3·SC ZERO 할인형)**
  - 사유: 할인형 변형은 정리본이 없고(이름에 '(할인형)'이 붙은 카드 DB 항목), 할인형 가이드북 본문을 못 찾음
  - 재시도: 할인형 가이드북을 찾으면 포인트형과 같은 대상점으로 0.8%/1.6%(ZERO Up) 등 옮기기
- **- · Claude · hyundai-mmbfb·mmbes M F&B·E-seller, hyundai-xmbfb·xmbrt·xmbes X F&B·Retail·E-seller**
  - 사유: 현재 판 가이드북 본문을 못 읽어 사업성 경비 대상점 이름(대형마트·온라인 쇼핑 등)과 통합 한도를 확인 못 함. 상품 목록 페이지에는 영역 이름만 있음(X는 1%/3% 할인, M은 1.5%/5% 적립). hyundaicard.com은 WebFetch가 robots로 막힘
  - 재시도: 가이드북 PDF(현대카드 upload/card/T_A3W-2026…_MB_M F&B·E-seller·X …)를 브라우저로 열거나 첨부받아 대상점·한도를 옮기기
- **- · Claude · hyundai-nol202612·hyundai-nolrsv202612 현대카드 공식 상품 페이지·상품설명서**
  - 사유: www.hyundaicard.com이 Claude 클라우드 환경에서 열리지 않음(프록시 접속 거부). 실적 제외 목록, 기본 적립 결제의 실적 포함 여부, Reserve 영역별 한도·기본 1%·발레파킹 조건은 기사 기준
  - 재시도: 현대카드 상품공시실 가이드북(NOL 현대카드·Reserve)으로 실적 제외·한도 대조 후 카드 ID를 현대카드 cardWcd 기준으로 정정
- **- · Claude · kj-CDR20180228002 광주·전남愛사랑플래티늄 · kj-CDR20210929001 HONORS V2**
  - 사유: kjbank.com 카드 상세가 INBN_GDS_NO를 무시하고 1st플래티늄 플러스만 보여 줌, 상품설명서 링크는 href=#(스크립트), curl 프록시 403
  - 재시도: 브라우저로 상품공시(/ib20/mnu/BHPCSCN040802)·약관(BHPCSCN040803)에서 카드명으로 PDF 받기, 또는 m.kjbank.com/mweb/spa/goodsDetail/?pick=C0xx
- **- · Claude · lotte-P10351-A10351 다이아몬드 위버스카이 SKYPASS · lotte-P02914-A02914 플래티넘 위버스카이 SKYPASS**
  - 사유: image.lottecard.co.kr/UploadFiles/cardProvisionPath/<vtCdKndC>.pdf가 오래된 카드에선 2020년 브랜드 서비스 안내(UnionPay DIAMOND·AMEX PLATINUM ELITE). www·mo.lottecard.co.kr은 WebFetch robots 실패
  - 재시도: 브라우저로 카드 상세를 렌더해 '상품설명서' 링크 확인(cardProvisionPath/<심의번호>_<날짜>_<번호>.pdf 형태 추정)
- **- · Claude · lotte-P14724-A14724 디지로카 Monaco**
  - 사유: 상품설명서 cardProvisionPath/P14724-A14724.pdf는 찾았으나 글꼴이 깨져 심의필 날짜를 못 읽음(docDate 필수라 뺌). 대기열 termsUrl(VISA_PLATINUM_04_260514.pdf)은 상품설명서가 아니라 브랜드 서비스 안내
  - 재시도: PDF를 fitz로 PNG 렌더해 심의필 날짜를 눈으로 읽고 옮기기
- **- · Claude · shinhan-201405080004 S-Line 체크(마이펫) · shinhan-201405080002 S-Line 체크(미니언즈)**
  - 사유: 공식 상세 주소(1187961·1188357)가 '페이지를 찾을 수 없습니다'(HTTP 200 오류 페이지). 발급 중단 공지는 못 봄
  - 재시도: 신한카드 상품공시실·판매 중단 목록에서 확인해 card-products discontinued로(공지 주소 필수)
- **- · Claude · shinhan-201507300001 The CLASSIC+ · shinhan-202408120002 The Premium PET · shinhan-202404220001 AK PLAZA Plus · shinhan-201907220001 11번가 · shinhan-202309010001 CJ ONE 프리즘 · shinhan-202103160001 IKEA Family**
  - 사유: 공식 상세 페이지의 심의필이 2021~2024년(2024.10.24·2024.06.18·2024.04.24·2023.12.28·2023.08.11·2021.04.20)이라 '올해·작년 문서' 규칙 밖
  - 재시도: 신한 상세 페이지 하단 심의필이 2025년 이후로 바뀌면 같은 페이지에서 옮기기
- **- · Claude · shinhan-202201070003 땡겨요 체크(라이더형) · shinhan-201704010001 신세계 신한카드 · shinhan-202502140001 Point Plan(산리오캐릭터즈)**
  - 사유: 상세 페이지는 읽혔으나 여신금융협회 심의필이 2022-01-18·2017-03-29·2024-06-11(올해·작년 규칙 밖)
  - 재시도: 새 판 심의필이 붙으면 같은 페이지에서
- **- · Claude · shinhan-202207070002 S-Line 체크(배민커넥트) · shinhan-202310160002 My TeenS(포차코) · shinhan-202408120003 Deep Store(우리먹거리) · shinhan-202410250001 SOL글로벌 체크(산리오캐릭터즈) · shinhan-202410250002 SOL글로벌U 체크(쿠로미)**
  - 사유: 상세 페이지는 읽혔으나 심의필이 2023-07-24(준법감시)·2024-03-25(여신협회)·2018-07-05(여신협회)·2024-09-24(준법감시)·2024-09-24로 올해·작년 규칙 밖
  - 재시도: 새 판 심의필이 붙으면 같은 페이지에서
- **- · Claude · shinhan-202407100001 신한카드 SOL트래블(신용, 1228373)**
  - 사유: 공식 상세 주소가 '페이지를 찾을 수 없습니다'(HTTP 200 오류 페이지). 발급 중단 공지는 못 봄
  - 재시도: 신한카드 상품공시실·판매 중단 목록에서 확인해 card-products discontinued로(공지 주소 필수)
- **- · Claude · shinhan-202407220001·202407220002·202411280001·202411280002·202504080001·202411280004 (K-패스 신한카드 지역 패스 6종)**
  - 사유: 공식 페이지 이름이 '신한 모두의카드(이응패스)'처럼 바뀜(페이지에 'K-패스 신한카드가 신한 모두의카드로 바뀌었다' 안내). 정리본은 공식 이름으로 넣어서 카드 DB 이름(K-패스 신한카드(…))과 달라 card-terms.mjs가 안 붙임. 머리 카드 K-패스 신한카드·체크(Pickle 정리본)는 DB 이름으로 적혀 있고 전월실적 0·한도 없음(실제는 30만원·통합 7천/1.5만)
  - 재시도: 롯데 결정3(K-패스엔로카→모두의카드엔로카)처럼 카드 DB 이름을 '신한 모두의카드…'로 바꾸고 옛 이름은 searchAliases — 그러면 바로 붙음. 머리 카드 2장 정리본도 같이 다시 옮기기
- **- · Claude · shinhan-202501310002 Point Plan 체크(SOL 모임) · shinhan-202609080001 FOCUS 신한카드 체크**
  - 사유: SOL 모임은 준법감시 심의필 2024.06.10(올해·작년 규칙 밖). FOCUS는 외국인 전용 체크카드인데 WebFetch 요약에서 심의필 날짜를 못 읽음
  - 재시도: SOL 모임은 새 판이 나오면, FOCUS는 상세 페이지 하단 심의필을 짧은 질문으로 다시 읽기
- **- · Claude · shinhan-202608120001 나라사랑카드 체크(유나) · shinhan-202205190001 신한카드 플리**
  - 사유: 상세 주소(2014054·1216829)가 shinhancard.com 검색 결과에 안 나와 WebFetch 권한(PROVENANCE) 확보 실패
  - 재시도: 브라우저가 있는 에이전트가 카드 DB sourceUrl로 직접 열기, 또는 검색 색인이 생기면 다시
- **- · Claude · shinhan-202612140001 신한카드 The ACE Elite 공식 상품 페이지·상품설명서**
  - 사유: www.shinhancard.com이 Claude 클라우드 환경에서 열리지 않음(프록시 접속 거부, 클라우드 브라우저 연결 오류). 신상품 상세 주소도 목록이 스크립트로 그려져 못 찾음
  - 재시도: 신한카드 상품공시실 또는 카드 상세(premium/<번호>_2205.html)에서 상품설명서로 한도·제외 조건 대조 후 sourceUrl을 공식 주소로 바꾸고 카드 ID를 신한 상품번호 기준으로 정정
- **- · Claude · terms_to_plans.py 변환 note의 '월 None회'(횟수를 못 읽은 줄에 None이 그대로 찍힘)**
  - 사유: ChatGPT 열린 PR #695·#688·#286이 같은 파일을 고치는 중이라 손대지 않음
  - 재시도: 그 PR들이 정리되면 times_per_month가 None일 때 문구를 빼기
- **- · Claude · tools/data/inbox.py card-terms cardId 규칙**
  - 사유: ID 정규식이 소문자만 받아 대문자가 든 카드 DB id(lotte-P14715-A14715, kj-CDR…)를 cardId에 못 넣음 → cardId null + queueKey로 둠(머지는 이름으로 연결됨)
  - 재시도: check_card_terms에서 cardId만 카드 DB id 형식(대소문자)을 허용하도록 고치기
- **- · Claude · 가족 변형 카드 95장 — card-terms 없음(queue.py가 familyName으로 묶어 대기열에 안 올림)**
  - 사유: card-terms.mjs는 정확한 카드 id로만 붙여서 디자인 변형(틴업 하츄핑 등)·혜택이 다른 변형(할인형/포인트형, 아시아나/스카이패스 등) 상세 화면에는 정리본이 없음. 신한 37·현대 16·NH 13·KB 12·삼성 6 등
  - 재시도: 코드: 디자인 변형은 같은 family 머리 카드 정리본을 빌려 쓰기(혜택이 같을 때만). 데이터: 혜택이 다른 변형은 queue.py가 따로 올리게
- **- · Claude · 계산기 '확인 필요' 117장·'한도 미상' 30장·요율 모델 없음 409장**
  - 사유: 정리본 줄과 기계 변환 규칙 이름이 안 맞거나 한도를 원문에서 못 찾음. 값을 짐작해 채우지 않음
  - 재시도: node --experimental-strip-types paymorevent/scripts/calc-coverage.mjs --list 확인필요 로 목록을 뽑아 상품설명서에서 perPaymentCap·perPaymentSpendCap·merchants를 채우기
- **- · Claude · 대기열 card todo 22장(kb-09084·internet-1/3/4/5/6·hana-16798·lotte 2·suhyup 4·post-600107330301·jb-debit 9)**
  - 사유: 4장 사유(부가서비스 없음·기간 프로모션뿐·상품설명서 미공시·상세 리다이렉트·심의필 없음·접속 실패) 그대로이고 적힌 재시도 조건(새 판 게시·프로모션 종료 등)이 아직 안 됨 — Grok 12-02 확인과 같아 이번엔 다시 열지 않음. 사실상 대기열 소진
  - 재시도: 조건이 풀리면(2027-01 카카오뱅크 모임 프로모션 종료, 토스·전북 상품설명서 공시) 다시. 그 전에는 매일 수집이 가족 변형·오래된 정리본 갱신 쪽으로 가야 함(HJ 결정 필요)
- **- · Claude · 마일리지·포인트 적립 카드 17장(하나 Club Leaders·SKYPASS·삼성 스페셜마일리지·KB HERITAGE 대한항공 등)**
  - 사유: 마일리지·포인트를 원 가치로 환산하는 기준이 없어 배분 계획으로 옮기지 못함(HJ 결정 필요)
  - 재시도: 환산 기준이 정해지면 terms_to_plans.py에 마일리지 변환을 넣고 규칙서 7장에 기준을 적기
- **- · Claude · 머니트리카드(갤럭시아머니트리) · 토스 유스카드 · 카카오뱅크 mini카드 · 와이어바알리 카드**
  - 사유: 머니트리는 공식 페이지에 상시 혜택 수치가 없고, 토스 유스·카카오뱅크 mini는 상시 혜택이 없는 10대 선불카드, 와이어바알리는 공식 카드 안내를 못 찾음
  - 재시도: 공식 혜택 안내가 생기면 같은 방식(prepaid)으로 추가
- **- · Claude · 정리본 없는 카드 16장: 수협 국고·보탬e 4장·우체국 2장(JS 전용), 수협 비자플래티늄(단종), 전북 K패스·PLUS YOUNG·원프렌즈·군산교육(페이지 없음), 롯데 손해보험 2장(사이트 접근 불가), SC THE 1 스카이패스·하나 대구로(JS 전용), 카카오뱅크 모임 체크(robots 차단)**
  - 사유: 발급사 공식 페이지를 읽지 못함. 짐작해 채우지 않음
  - 재시도: 브라우저로 상품 페이지를 열어 혜택 표를 읽거나 Drive 안내장을 찾기
- **- · Claude · 현대카드 이벤트 — 조건을 상세로 못 확인한 12월 갱신분(XW1001 케이뱅크 BUSINESS·CNE507 에너지플러스·BF1054 올리브영 Plus·IC8576 아멕스 Edition2 40만원·TE6524 e hi-pass·R91024 넥슨·16W773 기아 인증중고차·XJO693/208407 부분 무이자·보험 주유권 GM1016·K81005·XK1041·E6T925·J0T914·GX7957·NXA924·580010·216131·XV1005·OAO727)**
  - 사유: 공식 목록엔 12-01~12-31(또는 새 기간)로 올라왔지만 DB 조건이 11월 기준(응모 마감 11/30 등)이거나 응모 여부를 몰라 entryRequired를 정할 수 없음. 값을 지어내지 않으려고 이번 파일에서 뺌. hyundaicard.com은 컨테이너에서 막혀 브라우저로만 열림
  - 재시도: 브라우저로 각 상세(CPBEV0101_06.hc?bnftWebEvntCd=코드)를 열어 응모·조건 확인 후 inbox 추가
- **- · Claude · 현대카드 코스트코·Npay 이벤트 event-121e0be3(P9F775)·event-255fadac(UTY980)**
  - 사유: DB엔 진행 중인데 2026-12-11 공식 진행 중 목록 89건에 없음. 끝났을 수 있으나 종료 공지를 못 봐서 그대로 둠
  - 재시도: 현대카드 종료 이벤트 목록이나 상세에서 종료일 확인
- **- · Grok · DC Sweet 롯데카드(P00276-B01417) Sweet 할인 10~30%**
  - 사유: 한도가 연 12만원(건당 1.5만원) — 연 주기 한도는 월 피킹률 규칙상 계산에서 뺌
  - 재시도: Ahn 판단 필요 시 월 환산 규칙 결정
  - 참고: lotte-recollect
- **- · Grok · NH농협 이벤트 목록**
  - 사유: IpCb0005M.act '진행중인 이벤트' 탭이 비표시 요소라 클릭 실패
  - 재시도: IpCb2001R.act 직접 열기(Pickle 경로)
  - 참고: #708
- **- · Grok · hyundai-zkoe2 정리본 '영역별' 5줄**
  - 사유: 업종이 다른 5줄이 같은 라벨이라 변환 규칙 이름이 모두 '영역별 10%'. 영화 줄만 순서로 제외함
  - 재시도: 정리본 라벨을 업종별로 나눠 재수집
  - 참고: #715
- **- · Grok · jb-debit-1~9**
  - 사유: m.jbbank.co.kr 응답 없음(000), Pickle 확인상 상품설명서 목록은 신용카드만
  - 재시도: 체크카드 상품안내 별도 경로 확인
  - 참고: #708
- **- · Grok · kb-mastercard-world-elite·kb-american-express-gold·kb-american-express-the-platinum**
  - 사유: KB 국제브랜드 안내문 목록(img2.kbcard.com …/00124~00134·A0017~A0042_stpul_20260511.pdf)에 해당 등급 없음(AMEX는 Platinum·Elite·Ultra·Titanium만)
  - 재시도: queue.py TIERS에서 KB 해당 등급 제외 검토(사람 확인)
  - 참고: #708
- **- · Grok · lotte-P11162-A11162·lotte-P10636-A10636 발급 상태**
  - 사유: 공식 상품 페이지 '존재하지 않는 상품입니다' — 단종 근거 없음
  - 재시도: 롯데카드 단종 공지·전체 카드 목록 대조
  - 참고: #741
- **- · Grok · lotte-mastercard-world-elite·lotte-american-express-gold·lotte-american-express-the-platinum**
  - 사유: image.lottecard.co.kr/webapp/file/ 공식 파일 없음(이름 패턴 확인), 카드 DB에도 해당 등급 카드 없음
  - 재시도: 롯데 카드 상세 페이지의 브랜드 PDF 링크에서 등급 확인 후 queue 정리
  - 참고: #708
- **- · Grok · nh-mastercard-platinum**
  - 사유: Mastercard_Platinum_250910.pdf 내용이 2025 Mastercard World 안내(Pickle 기록과 같음)
  - 재시도: NH 카드 상세 > 채움특별서비스에서 Platinum 안내 링크 찾기
  - 참고: #708
- **- · Grok · nh-visa-infinite**
  - 사유: card.nonghyup.com/file/ebank/form/pdf/VISA_Infinite*.pdf 없음(302)
  - 재시도: NH 카드 상세에서 Visa Infinite 대상 카드 확인
  - 참고: #708
- **- · Grok · suhyup-244 비자플래티늄**
  - 사유: www.suhyup-bank.com 브라우저도 ERR_CONNECTION_CLOSED
  - 재시도: Pickle 경로(브라우저 렌더)로 연결되는 환경에서
  - 참고: #708
- **- · Grok · 농협 채널 발급 이벤트 6636~6645·6635**
  - 사유: 본문이 이미지뿐이라 조건 판독 불가
  - 재시도: 텍스트 공지·상품설명 페이지가 생기면 수집
  - 참고: shinhan-audit-2026-12-02
- **- · Grok · 대기열 todo 22장(kb-09084·카카오/토스뱅크·hana-16798·롯데 2장·수협 4장·우체국·전북 9장)**
  - 사유: 이전 기록 사유(혜택 없음·설명서 미공시·상세 리다이렉트·연결 실패) 그대로
  - 재시도: 사유 해소 시 수집
  - 참고: shinhan-audit-2026-12-02
- **- · Grok · 롯데 발급 캐시백 11412·11416·11423**
  - 사유: 기본 보상에 장·단기카드대출 이용동의가 필수(3장 규칙) → 일부러 제외
  - 재시도: 조건이 바뀌면 다시 확인
  - 참고: #708
- **- · Grok · 롯데 상품설명서 PDF 37장**
  - 사유: image.lottecard.co.kr cardProvisionPath 404
  - 재시도: 공식 페이지 '상품설명서' 링크 재확인
  - 참고: #741
- **- · Grok · 롯데국민행복카드(P10989)·롯데국민행복 체크(C10991) 월 통합할인한도 구간**
  - 사유: 공식 상품 페이지 본문에 구간 표가 없음(신규 2개월 1.5만원만 확인) — 값 미확인으로 정리본 유지
  - 재시도: 상품설명서 PDF 또는 페이지 이미지 표 확인
  - 참고: lotte-recollect
- **- · Grok · 삼성카드 이벤트 목록**
  - 사유: HTTP 500
  - 재시도: 다음 실행에서 재시도
  - 참고: shinhan-audit-2026-12-02
- **- · Grok · 신한 S-Line 체크(마이펫)·S-Line 체크(미니언즈)·SOL트래블 상품 페이지**
  - 사유: 302→404 / 404 페이지
  - 재시도: 신한 상품 검색에서 새 URL 확인
  - 참고: shinhan-audit-2026-12-02
- **- · Grok · 신한 통합한도 검출 11장(롯데마트 맥스·프레딧·네스프레소·Shopping·CJ ONE 체크·몰테일 체크·KaPick·CMA R+ Love 체크·투썸 2종·카카오페이 체크·L.PAY 체크)**
  - 사유: 손확인 미완
  - 재시도: 다음 실행에서 카드별 수작업 계획
  - 참고: shinhan-audit-2026-12-02
- **- · Grok · 신한카드 이벤트 목록 JSON(/logic/json/evnPgsList.json)**
  - 사유: 404 리다이렉트
  - 재시도: 신한 이벤트 페이지 HTML 목록 경로 확인 후 재시도
  - 참고: shinhan-audit-2026-12-02
- **- · Grok · 싱가포르항공 크리스플라이어 더 베스트 docDate**
  - 사유: 심의필 2026-11-17이 더 새로움 — 혜택 재확인 전
  - 재시도: 혜택 재확인 후 card-terms 갱신
  - 참고: shinhan-audit-2026-12-02
- **- · Grok · 아모레퍼시픽 신한카드 뷰티포인트 12%**
  - 사유: 단일 브랜드 포인트 인정·실적 포함 여부가 기준상 애매
  - 재시도: Ahn 결정 후 반영
  - 참고: shinhan-audit-2026-12-02
- **- · Grok · 옛 LOCA 시리즈 12장(LPCDXAA 안내 페이지) 연회비·발급 상태**
  - 사유: 상품 페이지가 LPCDXAA_V001로 303 이동, 연회비 표·신청 버튼 없음 — 연회비는 2020 상품설명서로만 확인
  - 재시도: 롯데카드 고객센터 공지·상품설명서 개정판
  - 참고: #741
- **- · Grok · 하나·롯데·우리·BC/페이북·IBK 이벤트, 호텔 프로모션, 상품공시실 변경**
  - 사유: 오늘은 신한 전수 대조로 시간 소진 — 미확인
  - 재시도: 다음 실행에서 우선 확인
  - 참고: shinhan-audit-2026-12-02
- **- · Grok · 현대 M포인트 계열 10장·hana-16937·nh-90010051 규칙 spendExcluded:false**
  - 사유: 둘째 달 기준 예외(할인분 실적 포함)로 남아 있는 기존 손 검수 값. 원문 근거 재확인 필요
  - 재시도: 상품설명서 실적 제외 항목 대조
  - 참고: #718
- **- · Grok · 현대카드 이벤트 목록**
  - 사유: 연결 실패(000)
  - 재시도: 다음 실행에서 재시도
  - 참고: shinhan-audit-2026-12-02
- **- · Grok · 현대카드 이벤트 목록·브랜드 안내**
  - 사유: www.hyundaicard.com ERR_CONNECTION_CLOSED(curl·브라우저 각 1회)
  - 재시도: 다음 런에서 재시도
  - 참고: #708
- **- · Pickle · cards:b1-remaining-126**
  - 사유: B1 잔여 126장 — 대부분 구조상 요율 없는 카드(마일리지·플랜할인·후불하이패스·화물 유가보조금·정액 캐시백) 또는 상세 닫힘. 19일차에 변환 가능 잔여 15장을 terms-plans에 넣어 B1 141→126
  - 재시도: 신규 정리본·원문 경로가 열리면 재검토
- **- · Pickle · cards:bc-2026120021-enddate**
  - 사유: BC 쿠팡 쇼핑적립(2026120021) evnt-dts evntEndDtm이 2027-01-25→2026-12-31로 변경. 상세 본문(eventDetailsGroupBaseDtoList) 비어 조건 재확인 불가 — 기존 inbox 값 유지
  - 재시도: BC 상세 본문 노출 시 조건·기간 대조 후 정정
- **- · Pickle · cards:bc-lostark-2026120011**
  - 사유: 상세가 link.paybooc.co.kr/lostark 앱 설치 유도로 넘어가 조건 미노출 — 브라우저로도 동일
  - 재시도: 카드 조건이 노출되는 페이지가 생기면 등록
- **- · Pickle · cards:hyundai-list-0101**
  - 사유: 현대카드 CPBEV0101_01.hc curl 타임아웃(000) 지속 — 12-25 수집분 87건이 최신
  - 재시도: 사이트 복구 후 브라우저 목록 대조
- **- · Pickle · cards:hyundai-list-0102**
  - 사유: 현대카드 CPBEV0101_01.hc·상품공시실 CPUUG2001_04.hc 모두 200이지만 '일시적으로 이용 어려움' 안내(87KB) — 12-25 수집분 87건이 최신
  - 재시도: 현대카드 사이트 복구 후 브라우저 목록·상품공시실 대조
- **- · Pickle · cards:hyundai-list-1224**
  - 사유: 12-25 수집분(3D1062 등 87건)이 최신. 12-29 06:10 CPBEV0101_01.hc·apiCPBEV0101_05s.hc 15초 연결 타임아웃(2회) — 오늘 전수 대조 불가
  - 재시도: 사이트 복구 후 POST apiCPBEV0101_05s.hc(rnum=1·index=0·evntCtgrVl=06)로 1쪽 87건 대조
- **- · Pickle · cards:hyundai-list-1230**
  - 사유: 현대카드 CPBEV0101_01.hc·apiCPBEV0101_05s.hc 12-31도 '일시적으로 이용 어려움'(curl 200 HTML 안내·브라우저 동일) → 12-25 수집분 87건이 최신
  - 재시도: 현대카드 사이트 복구 후 CPBEV0101_01.hc 브라우저 목록 대조
- **- · Pickle · cards:hyundai-list-1231**
  - 사유: 현대카드 이벤트 페이지 '일시적으로 이용 어려움'(curl·브라우저) — 12-25 수집분 87건 최신
  - 재시도: 사이트 복구 후 CPBEV0101_01.hc 브라우저 목록 대조
- **- · Pickle · cards:ibk-list-0101**
  - 사유: IBK 이벤트 목록 정적 URL 미확보
  - 재시도: IBK 홈페이지 카드 이벤트 메뉴에서 URL 재확인
- **- · Pickle · cards:ibk-list-0102**
  - 사유: IBK 카드 이벤트 목록 정적 URL 미확보 — 이번 회차도 미수집
  - 재시도: IBK 홈페이지 카드 이벤트 메뉴에서 URL 재확인
- **- · Pickle · cards:ibk-list-1223**
  - 사유: IBK 이벤트 목록 ingListEvent.ibk 경로 404 — 정적 URL 미확보
  - 재시도: IBK 홈페이지 카드 이벤트 메뉴에서 URL 재확인
- **- · Pickle · cards:jb-debit-1~4**
  - 사유: 전북은행 체크카드 정적 상세 GDS_GDNC_CHCR_01~16.act 16장에도 군산교육·K패스·원프렌즈·PLUS YOUNG 없음(검색어 0건)
  - 재시도: 전북은행 모바일 카드몰 JS 또는 목록 갱신 후 재확인
- **- · Pickle · cards:naverpay-0101**
  - 사유: 네이버페이 프로모 페이지 개편 — promotionId·cardCode·promotionOffer 4필드만 노출(제목·기간 없음)으로 신규/변경 판별 불가, 12-31 수집분 25건 유지
  - 재시도: 네이버페이 페이지 필드 복구 후 재대조
- **- · Pickle · cards:naverpay-0102**
  - 사유: 네이버페이 프로모 페이지 개편으로 제목·기간 필드 없음 — 25건 전일과 동일 유지, 신규/변경 판별 불가
  - 재시도: 네이버페이 페이지 필드 복구 후 재대조
- **- · Pickle · cards:products-0101**
  - 사유: 신한 '일부 상품 발급 중단'(2015108_1119.html) MD5 037afb47… 전일과 동일 확인. 현대 접속 불가·KB·우리·하나·NH·삼성·롯데·BC 상품공시실 미점검
  - 재시도: 현대 접속 회복 후 CPUUG2001_04.hc, 평일 회차에 나머지 7개사 순차 확인
- **- · Pickle · cards:products-0102**
  - 사유: 신한 '일부 상품 발급 중단'(2015108_1119.html) MD5 037afb47… 전일과 동일 확인. 현대 접속 불가('일시적으로 이용 어려움')·KB·우리·하나·NH·삼성·롯데·BC 상품공시실 미점검
  - 재시도: 현대 접속 회복 후 CPUUG2001_04.hc, 평일 회차에 나머지 7개사 순차 확인
- **- · Pickle · cards:products-1224**
  - 사유: 현대 상품공시실(CPUUG2001_04.hc) 접속 장애, 삼성 상품공시실(UHPPCI0141M0.jsp)은 JS 렌더(검색 0건) — KB·우리·하나·NH·롯데·BC 상품공시실 오늘 미점검. 신한 '일부 상품 발급 중단'(12-15)만 변동 없음 확인
  - 재시도: 평일 상품공시실 회차에 브라우저/정적 경로로 순차 확인
- **- · Pickle · cards:products-1227**
  - 사유: 12-29 신한 '일부 상품 발급 중단'(2015108_1119.html, 2026-12-15·12-22 16:20 시행) MD5 전일과 동일, 현대 CPUUG2001_04.hc 타임아웃, KB·우리·하나·NH·삼성·롯데·BC 상품공시실 미점검
  - 재시도: 현대 접속 회복 후 CPUUG2001_04.hc 최신 상품출시일 대조, 평일 상품공시실 회차에 나머지 7개사 순차 확인
- **- · Pickle · cards:products-1230**
  - 사유: 12-31 신한 '일부 상품 발급 중단'(2015108_1119.html, MD5 037afb47…) 전일과 동일 확인. 현대 상품공시실 접속 불가, KB·우리·하나·NH·삼성·롯데·BC 미확인
  - 재시도: 현대 접속 회복 후 CPUUG2001_04.hc 최신 상품출시일 대조, 평일 회차에 나머지 7개사 순차 확인
- **- · Pickle · cards:products-other-1223**
  - 사유: 우리·하나·NH·KB 상품공시실 이번 회차 미점검(우리 H1CCT211S00.do는 에러 페이지)
  - 재시도: 각 카드사 상품공시실 직접 열기
- **- · Pickle · cards:products-other-1231**
  - 사유: 상품공시실 현대 접속 불가·KB·우리·하나·NH·삼성·롯데·BC 미확인(신한만 MD5 동일 확인)
  - 재시도: 각 사 상품공시실 정적/브라우저 재확인
- **- · Pickle · cards:shinhan-list-0101**
  - 사유: 신한 진행중 목록 SPA 빈 목록, 열린 PR #1095(claude, 기간 연장 6건) 대기 — 중복 회피 위해 미수집
  - 재시도: PR #1095 머지 후 신한 상세 ID 검색 리드·목록 재확인
- **- · Pickle · cards:shinhan-list-0102**
  - 사유: 신한 진행중 목록 SPA 빈 목록, 열린 PR #1095(claude, 기간 연장 6건) 대기 — 중복 회피 위해 미수집
  - 재시도: PR #1095 머지 후 신한 상세 ID 검색 리드·목록 재확인
- **- · Pickle · cards:shinhan-list-1223**
  - 사유: 신한 진행중 목록 SPA 빈 목록 — 열린 PR #1095(기간 연장 6건)와 중복 회피 위해 12-28도 미수집
  - 재시도: PR #1095 머지 후 재확인
- **- · Pickle · cards:shinhan-list-1230**
  - 사유: 신한 진행중 목록 SPA 빈 목록, 열린 PR #1095(claude, 기간 연장 6건) 대기 중 — 중복 회피 위해 미수집
  - 재시도: PR #1095 머지 후 신한 상세 ID 검색 리드·목록 재확인
- **- · Pickle · hotels:ihg-offers-1223**
  - 사유: IHG member-offers URL이 onerewards tier-benefits로 리다이렉트 — 오퍼 목록 미확인(2X NO LIMITS는 기등록 ihg-2x-2027q1)
  - 재시도: IHG offers 페이지에서 신규 프로모 직접 확인
- **- · Pickle · hotels:marriott-ihg-0102**
  - 사유: Marriott offers.mi 404(브라우저·API 302/_404), IHG member-offers 404 — 두 체인 오퍼 목록 미점검
  - 재시도: 각 체인 공식 오퍼 페이지의 새 경로 확인 후 대조
- **- · Pickle · hotels:other-chains-1230**
  - 사유: 12-31 Accor deals-corner ko(570,476B) 7오퍼 모두 상시·기존 → 신규 0. Hilton·Marriott·Hyatt·IHG 브라우저/정적 대조는 오늘도 미실시
  - 재시도: 다음 회차에 각 체인 공식 오퍼 페이지 대조
- **- · Pickle · mirror:deploy.yml cache-restore sync**
  - 사유: 미러 deploy.yml의 Actions 캐시 복원 hunk — GitHub App에 workflows 권한 없어 푸시 거부(refusing to allow a GitHub App to create or update workflow)
  - 재시도: 저장소 소유자가 직접 반영하거나 workflows 권한 부여
- **- · Pickle · tests:picking-parity-0101**
  - 사유: paymorevent picking-parity 37건 중 1건 실패(ibk-033103 — public/ai/cards.json의 pickingRate가 현재 계산과 불일치, 당일 변경과 무관한 빌드 산출물 stale)
  - 재시도: 배포 빌드 산출물 갱신 또는 export 재생성 후 재확인
- **- · Pickle · travel:saturday-vendors-0102**
  - 사유: 토요일 몫 중 진에어·티웨이·이스타·에어프레미아·아시아나·대한항공, 면세점 4곳, 인천공항, brand-services 6~8개 미점검(제주항공·에어서울만 대조)
  - 재시도: 다음 토요일 회차에 남은 항공사·면세점·공항·brand-services 순차 수집
- **- · Pickle · youtube:captions**
  - 사유: 12-18 자막 요청 ReadTimeout·watch 페이지 LOGIN_REQUIRED — 캡션 기반 자동 요약 6편(오선 eSBa7CLx9Z4·atlWZJD0IHM, 올랜도 FUqfvFPR1cc·UijBPkEptDI·TUKdwFfjaGI, 위폴 47jqTJNO2Ew·E7CmQwehC8Y·yPdy5w1z5hU, 수페TV cSfDvFbQLwg)의 reviewed 승격 불가
  - 재시도: Mac 로컬 요약 동기화 또는 자막 허용 러너에서 재시도
- **- · Pickle · youtube:new-captions-0102**
  - 사유: 올랜도 킴 wW-9fRMGPcQ(2027-01-01) — 로컬 자막 IpBlocked, RSS 설명란 요점 없음. 운영 Cloudflare 빌드에도 요약이 안 붙어 목록 보류
  - 재시도: 자막 허용 러너 또는 설명란 요점 게시 후 4줄 요약 검토
- **- · Pickle · youtube:new-captions-1223**
  - 사유: 12-23 새 영상 3편(올랜도 SfbihIKeBmU·수페TV 8YXmEm2wQbo·디벨롭몽 8WjN50tX1AM)은 자막 기반 captions 자동 요약 — 제작자 설명에 요약 근거 없어 reviewed 승격 보류
  - 재시도: Mac 로컬 자막 요약 동기화 또는 설명·캡션 대조 후 reviewed
- **- · Pickle · youtube:new-captions-1224**
  - 사유: 오선 kRXrVBUfZ_4 「트럼프는 '두고 보겠다'…반도체 수출 규제에 엔비디아 4.6% 급락」(2026-12-22) — RSS 설명란은 앱 홍보·타임라인뿐, 자막 RequestBlocked/ReadTimeout → 요약 없어 목록 미노출
  - 재시도: 자막 공개 또는 설명란 요점 게시 후 4줄 요약 작성·reviewed 검토
- **- · Pickle · 신한카드 진행중 이벤트 목록**
  - 사유: PC pconts 목록 302→404, 모바일 MOBFW11011C02.shc는 총 건수 빈 렌더(서버 데이터 누락). 2026-12-23 열린 PR #1095(claude/shinhan-event-dates-2026-12-22, 기간 연장 6건)와 중복을 피해 미수집
  - 재시도: PR #1095 머지 후 신한 상세(/pconts/html/benefit/event/<id>_2239.html) 검색 리드·목록 재확인
- **- · Pickle · 우리카드 상품공시실·하나카드 공지목록·NH농협 공지 PDF·KB 상품공시실**
  - 사유: 우리 H1CCT211S00.do는 404/에러 페이지, 하나 MKANNC0020M.web 파라미터 필요, NH 공지 PDF 서비스 점검 HTML, KB 상품공시실 정적 안내 — 12-23도 미점검
  - 재시도: 사이트 복구·파라미터 확보 후 재확인
- **- · Pickle · 포포인츠 조선 서울역 윈터 스트로베리 나잇·명동 윈터 글로우(2027-02-28까지)**
  - 사유: josunhotel.com package/list.do·app.josunhotel.com/m/package/list.do가 200이나 목록이 ajax 전용이라 상세 packageId 주소 미확보
  - 재시도: 브라우저 네트워크에서 패키지 목록 ajax 응답 확인 후 packageId로 상세 등록
- **- · Pickle · 하나 페이워치·NH 이응패스 여민전 단종**
  - 사유: DB cardId 없음/발급사 불일치
  - 재시도: 카드 DB에 해당 상품이 생기면 등록

### 다른 경로로 처리 (workaround) — 7건

- **2026-11-29 · Grok · BC카드 이벤트(페이북)**
  - 사유: bccard.com 이벤트 목록은 페이북으로 넘어간다. GET web.paybooc.co.kr/web/evnt/lst-evnt-data?reqType=more&inqrDv=ING&pgeNo=1 이 진행 이벤트 84건 JSON을, evnt-dts 페이지의 const eventData가 상세(혜택·기간·대상·유의사항)를 준다
  - 대신 이렇게: 매 회차 이 JSON으로 신규 pybcUnifEvntNo만 비교
- **2026-11-29 · Grok · 네이버페이·카카오페이 이벤트 데이터 경로**
  - 사유: 두 페이지 모두 서버 렌더링 데이터로 상세가 읽힌다. 네이버: 상세 페이지 __NEXT_DATA__의 promotionDetail. 카카오: card-hub 상세 페이지의 self.__next_f 데이터 안 rewardGroup(events[]·targetCardProducts[])
  - 대신 이렇게: docs/data-update.md 3장 '간편결제사 카드 이벤트' 표대로 매일 확인
- **2026-11-29 · Grok · 롯데카드 '스크립트 페이지' 건너뜀 전반**
  - 사유: 롯데 카드 상세(LPCDADB_V100.lc?vtCdKndC=)는 서버 렌더링이라 curl+브라우저 UA로 상품설명 본문·심의필·제외 대상이 그대로 읽힌다. 이벤트 목록도 POST /app/LPBNFDA_A100.lc(pageNo, evnCtgSeq=9999)로 받아진다
  - 대신 이렇게: 롯데는 스크립트 사유로 건너뛰지 말고 이 경로로 수집
- **- · Claude · Claude 예약 실행 WebFetch — 카드 DB sourceUrl을 그대로 열기**
  - 사유: web-fetch는 대화에 '보인' 주소만 열 수 있어서, 카드 DB에서 읽은 shinhancard.com 상세 주소 12개가 전부 PROVENANCE_REQUIRED(권한 요청 시간 초과)로 막힘
  - 대신 이렇게: 먼저 WebSearch(allowed_domains shinhancard.com)로 카드 이름을 검색해 결과에 같은 주소가 나오면 그 주소로 WebFetch — 이번엔 이렇게 16개 열림. 검색에 안 나오는 주소(나라사랑 체크(유나) 2014054, 플리 1216829)는 못 엶
- **- · Claude · docDate 규칙 — 준법심의 날짜**
  - 사유: 하나카드 상세 페이지는 여신금융협회 심의필(2017~2024)과 별도로 해마다 준법심의(A-26-xxxx, 2026)를 다시 받음. 페이지 내용이 2026년에 다시 확인된 것이라 준법심의 날짜를 docDate로 씀(Claude 판단, HJ 확인 전)
  - 대신 이렇게: HJ가 여신협회 심의필만 인정하면 2026-11-28-hana-claude.json에서 CLUB SK(2025-03-26) 외 29종을 빼면 됨
  - 참고: docs/data-update.md 7장 docDate 줄
- **- · Pickle · cards:bc-2026110045**
  - 사유: BC 트렌드적립 가입 혜택(12-17~12-31) — 앱 서비스 신규 가입 유도(안드로이드 전용 500원 머니박스)라 카드 사용 혜택 아님으로 제외
  - 대신 이렇게: 가입 유도성 서비스 이벤트는 계속 제외
- **- · Pickle · cards:woori-t1-spike-1223**
  - 사유: 우리 T1 체크카드 신청 증정·카드의정석2 SPIKE 배구팬 혜택 — 카드 발급 홍보라 제외
  - 대신 이렇게: —

### 해결됨 (resolved) — 35건

- **2026-11-29 · Grok · G마켓 상품 페이지 최종가 확인(쿤룬 L5 등)**
  - 사유: item.gmarket.co.kr 상품 페이지가 curl 403이라 뽐뿌에 올라온 전자기기 후보의 공식 최종가(카드·쿠폰 차감 전후)를 확인하지 못함
  - 해결 방법: Mr. Deal은 2026-12-02 Ahn 결정으로 전체 폐지되어 재수집하지 않음(#775·#778).
  - 참고: https://github.com/uio412-source/my-website/pull/775
- **2026-11-29 · Grok · 뽐뿌 핫딜 게시판 HTML(zboard/view.php·목록)**
  - 사유: HTML은 nginx 403. 공개 RSS(rss.php?id=ppomppu·ppomppu4)는 열림. 국내판 최근 15건은 식품·생활용품 위주였고, 해외판은 미국 주소·배대지·VPN 전제가 많아 제외. G마켓 전자기기 후보는 판매처 페이지가 403이라 최종가를 확인하지 못해 보류
  - 해결 방법: Mr. Deal은 2026-12-02 Ahn 결정으로 전체 폐지되어 재수집하지 않음(#775·#778).
  - 참고: https://github.com/uio412-source/my-website/pull/775
- **2026-11-29 · Grok · 에펨코리아 핫딜**
  - 사유: HTML·RSS 모두 HTTP 430(에펨코리아 보안 시스템). 원글 permalink를 공식 출처로 확인하지 못함
  - 해결 방법: Mr. Deal은 2026-12-02 Ahn 결정으로 전체 폐지되어 재수집하지 않음(#775·#778).
  - 참고: https://github.com/uio412-source/my-website/pull/775
- **2026-11-29 · Grok · 쿨앤조이 지름 RSS**
  - 사유: RSS는 HTTP 200이지만 robots.txt가 User-agent: * Disallow: / 이라 일반 수집기가 쓸 수 없다
  - 해결 방법: Mr. Deal은 2026-12-02 Ahn 결정으로 전체 폐지되어 재수집하지 않음(#775·#778).
  - 참고: https://github.com/uio412-source/my-website/pull/775
- **2026-11-29 · Grok · 퀘이사존 지름 RSS**
  - 사유: 공식으로 보이는 RSS 주소가 Cloudflare 보안 확인 403. 우회하지 않음
  - 해결 방법: Mr. Deal은 2026-12-02 Ahn 결정으로 전체 폐지되어 재수집하지 않음(#775·#778).
  - 참고: https://github.com/uio412-source/my-website/pull/775
- **2026-11-29 · Grok · 클리앙 알뜰구매 공식 RSS**
  - 사유: 공식으로 보이는 /service/rss, /service/rss/jirum, /service/board/jirum/rss가 404·400. 제3자 RSS 생성기는 쓰지 않음
  - 해결 방법: Mr. Deal은 2026-12-02 Ahn 결정으로 전체 폐지되어 재수집하지 않음(#775·#778).
  - 참고: https://github.com/uio412-source/my-website/pull/775
- **2026-11-25 · Claude · 발레파킹 — 같은 카드사·브랜드·등급 안내문이 여러 개일 때 화면에 하나만 남던 문제**
  - 사유: merge_valet이 issuer+brand+tier가 같으면 무조건 덮어써서 KB Mastercard World가 39곳짜리(BeV III) 대신 13곳짜리만 표시됐음
  - 해결 방법: 대상 호텔이 더 많은 안내문을 남기고 카드별로 자기 안내의 호텔만 표시하도록 수정
  - 참고: #86 · #98에서 해결
- **- · Claude · hana-16937 하나증권 캐시백 투자 · hana-16773 에너지 더블 · hana-16729 국민연금증 연금하나 · hana-15125 CLUB H 아멕스 리저브 · hana-14410 밀리언달러 · hana-14247 햇살론 · hana-13913 스카이패스 아멕스 플래티늄 · hana-12943 원큐 · hana-12933 MULTI Oil · hana-12802 국민 행복**
  - 사유: 여신금융협회 심의필 2020~2023년 + 준법심의 2026년 — 오전 기록(Club Leaders 등)과 같은 경우, 기준일 규칙 확인 대기
  - 해결 방법: 2026-11-28 준법심의 날짜를 docDate로 써서 수집(2026-11-28-hana-claude.json)
  - 참고: #343
- **- · Claude · hana-9894 CLUB Signature SKYPASS · hana-16910/16912/16764/16762/16760 Club Leaders 10·15·3·5·8 · hana-17017 K-패스 하나 신용 · hana-7969 1Q Special+**
  - 사유: 여신금융협회 심의필이 2020~2024년(올해·작년 규칙 밖)인데 같은 페이지에 2026년 준법심의(카드사 자체 개정 심의)가 있음 — 어느 날짜를 docDate로 볼지 규칙 확인 필요
  - 해결 방법: 2026-11-28 준법심의 날짜를 docDate로 써서 수집(2026-11-28-hana-claude.json)
  - 참고: #343
- **- · Claude · shinhan-201902270001 The BEST+ · shinhan-202603060001 The CLASSIC Air**
  - 사유: Claude 세션에서 shinhancard.com은 Bash curl 프록시 403, WebFetch는 권한 요청 시간 초과. 신한 프리미엄 카드 상세에는 상품설명서 PDF 링크가 없고 브랜드 가이드 PDF(pconts/download/card/MO_26_*)만 있음
  - 해결 방법: 브라우저가 있는 에이전트(Pickle)가 상세 페이지 본문(심의필 날짜)으로 옮기거나, 상품공시실에서 상품설명서 PDF 확인
  - 참고: 2026-11-27 Claude 2차 — shinhancard.com 상세 페이지 WebFetch로 읽힘(심의필 2026.09.17·2026.08.21)
- **- · Pickle · NH농협카드 이벤트 목록**
  - 사유: card.nonghyup.com curl 000 연결 실패(점검 지속)
  - 해결 방법: 점검 종료 후 재시도
  - 참고: PR #1083 (12-21): 롯데 58건·현대 1쪽·신한 상세·NH 목록 70건 전수 대조 완료
- **- · Pickle · cards:bc-kt-enddates-1228**
  - 사유: BC KT 제휴카드 3건 종료일 2026-12-31 → 2027-01-31 (상세 API evntEndDtm 20270131235959 확인)
  - 해결 방법: —
  - 참고: PR #1132 (12-28)
- **- · Pickle · cards:hyundai/lotte/shinhan lists 12-18**
  - 사유: 현대카드 이벤트 페이지가 '일시적으로 이용 어려움' 안내(점검), 롯데 목록(LPBNFDA_V100.lc) 로딩 실패, 신한은 SPA 빈 목록 — 오늘 전수 대조 불가
  - 해결 방법: 12-19 회차 브라우저로 재시도
  - 참고: PR #1083 (12-21): 롯데 58건·현대 1쪽·신한 상세·NH 목록 70건 전수 대조 완료
- **- · Pickle · cards:nh-6670**
  - 사유: 박지훈의 ACTION을 CATCH!(2026-12-03~12-23, 응모) — 상세 조건이 JS 렌더로 노출되지 않아 등록 보류
  - 해결 방법: 브라우저로 IpCb2002R.act 상세 렌더 후 조건 확인
  - 참고: PR #1083 (12-21): 롯데 58건·현대 1쪽·신한 상세·NH 목록 70건 전수 대조 완료
- **- · Pickle · cards:nh-list-0101**
  - 사유: NH농협 카드 이벤트 목록 POST card.nonghyup.com/servlet/IpCb2001R.act RemoteDisconnected 3회 실패 — 12-31 수집분 71건이 최신
  - 해결 방법: 사이트 복구 후 POST 6쪽 재대조
  - 참고: PR #1169 (01-02): NH 목록 42건 6쪽 전수·DB 미매칭 27건 상세 IpCb2002R 확인 등록
- **- · Pickle · cards:woori-list-1230**
  - 사유: 우리카드 H1BNF202S00.do 정적 페이지 JS 렌더 — 12-30 이번 회차 미점검(12-29 06:10 브라우저 48건 대조 이후 변동 미확인)
  - 해결 방법: 브라우저로 bnf02/prgevnt 목록 재확인
  - 참고: PR #1152 (12-31): 브라우저 H1BNF202S00.do 더보기 2회 45건 전수 → 신규 1건(삼성월렛 해외결제 갤럭시 경품 30006632) 등록, 상세 movePrgEvntDtl.do?evntSrno=30006632 확인
- **- · Pickle · hotels:other-chains-0101**
  - 사유: Accor deals-corner ko 전일과 완전 동일(신규 0) 확인. Hilton offers 응답 7B 차단, Marriott·Hyatt·IHG 미점검 — 12-31 확인값 유지
  - 해결 방법: 다음 회차에 각 체인 공식 오퍼 페이지 대조
  - 참고: 01-02: Accor·Hilton·Hyatt 3곳 대조 완료(신규 0), Marriott offers.mi 404·IHG member-offers 404는 별도 open 기록
- **- · Pickle · mirror:hotels/events.json**
  - 사유: 미러 라이브 31건(개발·운영 29건). 예약 마감된 accor-2x-stay-dine-festive-2026(bookBy 12-13)·accor-qatar-link-1000-2026(bookBy 12-14)이 미러에서만 남음
  - 해결 방법: 미러 병합 코드가 bookBy 지난 항목을 제외하도록 맞춘 뒤 재생성
  - 참고: 미러 라이브 30건(12-19)·개발·운영과 동일 (PR #81 배포 후 확인)
- **- · Pickle · savings:domestic-0101**
  - 사유: 케이뱅크·카카오뱅크·토스뱅크 금리표 당일 브라우저 재확인
  - 해결 방법: —
  - 참고: 2027-01-01 브라우저 확인: 케이뱅크 내맘대로 12m 3.81% · 카카오뱅크 정기예금 1년 3.80% · 토스뱅크 먼저 이자 받는 정기예금 3.1/3.3/3.6% — 저장값 일치(변동 없음)
- **- · Pickle · savings:domestic-1230**
  - 사유: 케이뱅크·토스뱅크·카카오뱅크 금리표 당일 재확인 생략(서버 HTML에 금리 없음·브라우저 미실시). 저장값은 12-29 확인값 유지(케이뱅크 내맘대로 12개월 3.81% 등)
  - 해결 방법: 브라우저로 kbanknow.com·tossbank.com·kakaobank 상품 페이지 재확인
  - 참고: 12-31 브라우저 재확인: 케이뱅크 내맘대로 12m 3.81% · 카카오뱅크 정기예금 1년 3.80%·자유적금 3.85%+0.20%p · 토스뱅크 먼저 이자 3.1/3.3/3.6% — 저장값 일치
- **- · Pickle · savings:kbank-1228**
  - 사유: 케이뱅크 내맘대로 정기예금·주거래우대 자유적금·플러스박스 — kbanknow.com 상품 경로 404·SPA로 12-28 당일 미확인(저장값 12-16 유지)
  - 해결 방법: —
  - 참고: PR #1140 (12-29) — kbanknow.com 상품 페이지 브라우저로 확인, 내맘대로 정기예금 12개월 3.81% 반영
- **- · Pickle · stocks:prod-hindex-kr-1224**
  - 사유: 운영(mr-series.pages.dev) holdings/index.json 005930·000660이 12-22로 하루 뒤처짐(dev·mir는 12-23) — Cloudflare 빌드의 recent.py 경로 확인 필요
  - 해결 방법: 다음 배포에서 재확인, 계속 뒤처지면 cloudflare_build.sh 최근 종가 보관 경로 점검 PR
  - 참고: 06:42 운영 빌드에서 005930·000660 12-23(969·932) 정상화 — 3곳 hindex 11종 12-23
- **- · Pickle · stocks:prod-hlv-kr-1231**
  - 사유: 12-31 06:21 UTC 운영 Cloudflare 빌드 holdings_lv 005930·000660이 12-29 스테일(expectedDate 12-30), dev·mir는 12-30 정상
  - 해결 방법: 다음 Cloudflare 재빌드에서 12-30 정상화 확인
  - 참고: 06:40 UTC 운영 Cloudflare 빌드에서 holdings_lv 005930·000660 12-30 정상화 — dev·mir·prod 13종 12-30
- **- · Pickle · travel:mirror-pay-events-pay-0101**
  - 사유: 06:40 미러 빌드 pay-events-pay 5건(dev·prod 6건) — PAYCO 1건 일시 누락
  - 해결 방법: 06:52 workflow_dispatch 재빌드 후 6건 회복 확인
  - 참고: 06:52 workflow_dispatch 재빌드(21:53 UTC 배포)에서 양쪽 6건 회복 — dev·mir·prod 6건(네이버 4·토스 1·PAYCO 1)
- **- · Pickle · travel:prod-pay-events-pay-1230**
  - 사유: 운영 Cloudflare 21:42 UTC 빌드에서 PAYCO 2건(payco-GczmdbI·payco-1WnCp3J) 일시 누락 5건 — 직전 21:32 빌드 7건, dev·mir 7건, 로컬 재실행 7건(PAYCO 원본 695건 응답) → 다음 Cloudflare 빌드에서 7건 회복
  - 해결 방법: —
  - 참고: PR #1146 머지(06:46:43) 뒤 Cloudflare 빌드 21:47:53Z — prod pay-events-pay 7건 회복 확인(06:54 KST)
- **- · Pickle · travel:prod-pay-events-pay-1231**
  - 사유: 12-31 06:27 KST 운영 Cloudflare 빌드에서 PAYCO 1건(휴그랩 9% 할인) 누락으로 5건(dev·mir 6건) — PAYCO 조회 일시 0건 패턴
  - 해결 방법: 다음 Cloudflare 재빌드(dev 배포 후 cf-public 갱신)에서 6건 회복 확인; 계속 5건이면 deploy.yml workflow_dispatch
  - 참고: 06:49:04 KST 운영 Cloudflare 빌드(e167db9)에서 pe-pay 6건 회복(네이버 4·토스 1·PAYCO 1) — dev·mir·prod 6건
- **- · Pickle · youtube:new-captions-0101**
  - 사유: 오선 JZxw-1XA5tM(12-30), 올랜도 iszyp6h49gk·g8R_7xRFeAc(12-31), 디벨롭몽 fhopeL33O7c(12-31) — 자막 RequestBlocked·ReadTimeout, 설명란 요점 없음 → 요약 보류(목록 미노출). 오선 COPtdXP1Z9o(12-24) 기존 보류 유지
  - 해결 방법: 자막 허용 러너 또는 설명란 요점 게시 후 4줄 요약 검토
  - 참고: PR #1168 (01-02): 운영 빌드 자막 4줄 요약 6편 동기화(JZxw-1XA5tM·iszyp6h49gk·g8R_7xRFeAc·fhopeL33O7c·D4Em-FOL2ns·wbHPAujChLM)
- **- · Pickle · youtube:new-captions-1230**
  - 사유: 자막 RequestBlocked·RSS 설명란에 요점/챕터 4개 미만 — 오선 elBU1I3kssE(12-28)·COPtdXP1Z9o(12-24), 올랜도 JQ3BnrvuF6A·cl4deUPpi9c(12-29)·TdHTenQooWE(12-28, 설명란은 해시태그 3개뿐), 위폴 X5LWKnnNbn8(12-29, 타임라인 2줄), 수페TV p8DpyEWuKYg(12-29)
  - 해결 방법: 자막 허용 러너 또는 설명란 요점 게시 후 4줄 reviewed 검토
  - 참고: PR #1153 (12-31): 운영 Cloudflare 빌드(21:18 UTC)가 자막으로 요약한 11편(오선 3gjxlYeTT_U·elBU1I3kssE 포함) 저장소 동기화 — 6채널 최신 4편 4줄
- **- · Pickle · youtube:orlando-bRlqgs0jLDw**
  - 사유: 올랜도 킴 주간시황(2026-12-27) — 로컬 자막 ReadTimeout, 운영 Cloudflare 빌드가 생성한 자막 4줄 요약을 저장소·미러에 동기화
  - 해결 방법: —
  - 참고: PR #1133·미러 #105 (12-28)
- **- · Pickle · 미러 유튜브 5채널(디벨롭몽 누락)**
  - 사유: 미러 youtube_live.py 구버전이라 developmong 채널 미포함(개발·운영 6채널)
  - 해결 방법: 미러 tools/ungjup/youtube_live.py 동기화
  - 참고: PR #88 (12-23): 미러 youtube_live.py·test_youtube_live.py 6채널 동기화, 라이브 6채널 확인
- **- · Pickle · 미러·운영 holdings/index 삼성전자·SK하이닉스 12-18 스테일**
  - 사유: 12-23 06:16·06:28 배포에서는 미러·운영 005930·000660이 12-21이었으나 06:41~06:43 배포에서 3곳 모두 12-22로 정상화(11종 전체 12-22). 코드 동기화(PR #88) 후 재현 없음
  - 해결 방법: 다음 배포 로그의 관심종목 출력과 recent_closes.json 확인
  - 참고: 2026-12-23 06:41~06:43 배포(기록 PR #1103 전파 후) 후 3곳 holdings/index.json 005930·000660 모두 12-22(971·924) 확인 — 일시적 Yahoo KRX 응답 누락이었음
- **- · Pickle · 우리카드 진행중 목록 구 이벤트 17건 누락**
  - 사유: 이전 회차 목록 상단 30건까지만 확인해 31~45번째 구 여행·제휴 이벤트가 inbox에 없었음
  - 해결 방법: —
  - 참고: PR #1091 (12-22): 상세 원문 movePrgEvntDtl.do 확인 후 17건 등록
- **- · Pickle · 유튜브 신규 영상 bOMw1I1uuOw 요약**
  - 사유: 올랜도 킴 「(아이온큐,실스큐) 두 종목 매매전략은 어떻게?」(2026-12-21 10:28 KST) — youtube-transcript-api RequestBlocked, RSS 설명란은 앱 홍보·제휴링크뿐. 근거 없어 요약 보류(목록 미노출)
  - 해결 방법: Mac 로컬 자막 요약 동기화 또는 자막 허용 러너에서 재시도
  - 참고: 2026-12-23 기준 최신 4편 밖으로 밀려 노출 대상 아님(올랜도 채널 최신 4편: SfbihIKeBmU·Lz0zaGKDlj4·DJ0j1JtwoU8·xkJQWGHbNqs)
- **- · Pickle · 케이뱅크 내맘대로 정기예금·토스뱅크 예적금 금리**
  - 사유: SPA/JS 렌더로 당일 수치 미확인(12-16 저장값 유지). 케이뱅크 주거래우대 자유적금 3.70/4.30·플러스박스 1.81/2.50은 12-17 조회기준 페이지 일치 확인
  - 해결 방법: 브라우저 또는 finlife API로 재확인
  - 참고: 2026-12-23 공식 페이지 대조 일치 — 케이뱅크 내맘대로 정기예금 1m 3.10·3/6/12m 3.55/3.65/3.85(12-23 기준), 주거래우대 자유적금 3.70/4.30(12-22 기준), 토스뱅크 원하는 날 만기 1.8/3.3/3.4/3.5/3.8/3%·먼저 이자 받는 정기예금 3.1/3.3/3.6(12-23 기준) 저장값과 일치
- **- · Pickle · 호텔 체인 프로모 페이지(Marriott·IHG) 12-22**
  - 사유: 12-23: Accor deals-corner 8오퍼·Hyatt offers(홈즈&하이드어웨이스 2배·델타 1박 등)·Hilton 17오퍼·Marriott offers.mi 국내 패키지 3종 신규 없음 확인. IHG member-offers는 onerewards tier-benefits로 리다이렉트 → 미확인
  - 해결 방법: IHG offers 페이지에서 신규 프로모 직접 확인
  - 참고: 12-24 06:30 브라우저로 Hyatt·IHG·Marriott 공식 오퍼 확인 — 모두 기등록/상시 안내로 신규 없음

## 5. 기록하는 법 — `data/agent-notes/<내 파일>.json`

```json
{
  "agent": "Pickle",
  "role": "데이터 수집 + 코드·문서 (Claude 기반)",
  "updatedAt": "2026-11-25T20:10:00+09:00",
  "lock": {
    "areas": [
      "docs/",
      "tools/data/"
    ],
    "branch": "ai/pickle/agent-sync-board",
    "pr": null,
    "since": "2026-11-25T19:40:00+09:00",
    "note": "공용 현황판 구축"
  },
  "runs": [
    {
      "at": "2026-11-25T11:50:00+09:00",
      "kind": "card-terms",
      "pr": 94,
      "summary": "BC 바로카드 4종 · 혜택 22줄",
      "queueKeys": [
        "bc-104453",
        "bc-104063"
      ]
    }
  ],
  "skipped": [
    {
      "at": "2026-11-25",
      "target": "samsung-aap1483 삼성 상품설명서",
      "status": "open",
      "reason": "카드 상세가 Nuxt 런타임 렌더링이라 PDF 링크가 HTML에 없음. 파일명 추측 4건 404",
      "retry": "상품공시실 목록에서 카드명으로 찾기"
    }
  ]
}
```

- `status`는 `open`·`workaround`·`resolved` 중 하나. 해결되면 지우지 말고 `resolved`로 바꾸고 `ref`에 해결한 PR을 적습니다(다음 에이전트가 이력으로 봅니다).
- `lock`은 작업을 시작할 때 적고, PR을 머지하면 `null`로 비웁니다. 남의 잠금 영역은 피합니다.
- 기록을 고친 뒤 `python tools/data/agent_sync.py`를 실행해 이 현황판과 `data/agent-status.json`을 함께 커밋합니다.
