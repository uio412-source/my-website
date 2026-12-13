# 🤝 GPT · Claude · Pickle 공용 작업 현황판

_자동 생성 2026-12-13 16:23 KST · `python tools/data/agent_sync.py` · 기계용 JSON은 [`data/agent-status.json`](../data/agent-status.json)_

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
| [#1000](https://github.com/uio412-source/my-website/pull/1000) | Exclusions | 실적 제외 규칙·전수검사·내 혜택 안내 | 2026-12-13 16:21 | 20파일 · paymorevent/ 18 · tools/ai 2 | 머지 |
| [#999](https://github.com/uio412-source/my-website/pull/999) | First-cards | 첫 화면 Mr.Cards 고정 | 2026-12-13 16:18 | 1파일 · 루트 1 | 머지 |
| [#998](https://github.com/uio412-source/my-website/pull/998) | Travel0 | 여행 0단계·환율·결제수단 카드 | 2026-12-13 16:16 | 6파일 · assets/ 2 · travel/ 2 · .github/ 1 외 1곳 | 머지 |
| [#997](https://github.com/uio412-source/my-website/pull/997) | ChatGPT | Stocks 기존 분배금·자동매매 주소에서 마켓뷰로 이동 | 2026-12-13 16:14 | 7파일 · 루트 4 · data/ 2 · docs/ 1 | 머지 |
| [#996](https://github.com/uio412-source/my-website/pull/996) | Layers | 해외이벤트 레이어·리스트 보기 | 2026-12-13 16:08 | 3파일 · assets/ 2 · travel/ 1 | 머지 |
| [#995](https://github.com/uio412-source/my-website/pull/995) | Hide | 계산기 운영 숨김 | 2026-12-13 16:01 | 3파일 · paymorevent/ 3 | 머지 |
| [#994](https://github.com/uio412-source/my-website/pull/994) | Std | 계산 표준화 + 사진 입력 | 2026-12-13 15:31 | 9파일 · paymorevent/ 8 · .github/ 1 | 머지 |
| [#993](https://github.com/uio412-source/my-website/pull/993) | Conservative | 계산 엔진 보수화(과대계산 방지) | 2026-12-13 15:11 | 1파일 · paymorevent/ 1 | 머지 |
| [#992](https://github.com/uio412-source/my-website/pull/992) | Engine2 | 계산 엔진 보정(한도·전용업종 가드) | 2026-12-13 15:06 | 1파일 · paymorevent/ 1 | 머지 |
| [#991](https://github.com/uio412-source/my-website/pull/991) | En2 | AI 계산 개편: 엔진·다이제스트·조합 모드 | 2026-12-13 15:03 | 6파일 · paymorevent/ 5 · tools/ai 1 | 머지 |
| [#990](https://github.com/uio412-source/my-website/pull/990) | En | AI 계산 개편: 엔진·다이제스트·조합 모드 | 2026-12-13 15:02 | 6파일 · paymorevent/ 5 · tools/ai 1 | 닫힘 |
| [#989](https://github.com/uio412-source/my-website/pull/989) | En | AI 계산: 영문 프롬프트·출력 고정·조합 모드·UI | 2026-12-13 14:54 | 2파일 · paymorevent/ 2 | 머지 |
| [#988](https://github.com/uio412-source/my-website/pull/988) | Monthly | AI 계산: 월별 분할 규칙 | 2026-12-13 14:48 | 1파일 · paymorevent/ 1 | 머지 |
| [#987](https://github.com/uio412-source/my-website/pull/987) | Rules | AI 계산 규칙 보강(중복·한도·제외) | 2026-12-13 14:47 | 1파일 · paymorevent/ 1 | 머지 |
| [#986](https://github.com/uio412-source/my-website/pull/986) | Strict | AI 프롬프트 초간단(16줄) | 2026-12-13 14:46 | 1파일 · paymorevent/ 1 | 머지 |
| [#985](https://github.com/uio412-source/my-website/pull/985) | Terse | AI 답변 최소화: 표 하나 + 연환산 금지 + 별칭표 | 2026-12-13 14:35 | 8파일 · paymorevent/ 7 · tools/ai 1 | 머지 |
| [#984](https://github.com/uio412-source/my-website/pull/984) | Simple3 | AI 계산 페이지 여백 정리 | 2026-12-13 13:52 | 1파일 · paymorevent/ 1 | 머지 |
| [#983](https://github.com/uio412-source/my-website/pull/983) | Simple2 | AI 계산 페이지 여백 정리 | 2026-12-13 13:51 | 33파일 · paymorevent/ 32 · tools/ai 1 | 닫힘 |
| [#982](https://github.com/uio412-source/my-website/pull/982) | Simple | AI 계산 페이지 단순화 | 2026-12-13 13:42 | 33파일 · paymorevent/ 32 · tools/ai 1 | 머지 |
| [#981](https://github.com/uio412-source/my-website/pull/981) | Full-db | AI 계산: 전체 DB에서 상위 10장 + 발급사별 분할 | 2026-12-13 12:59 | 32파일 · paymorevent/ 31 · tools/ai 1 | 머지 |
| [#980](https://github.com/uio412-source/my-website/pull/980) | Pay-collect | 페이사 해외결제 이벤트 실제 수집 | 2026-12-13 12:15 | 4파일 · .github/ 1 · assets/ 1 · tools/travel 1 외… | 머지 |
| [#979](https://github.com/uio412-source/my-website/pull/979) | Nav-fix | 계산기 메뉴 클릭 빈 화면 수정 | 2026-12-13 12:13 | 2파일 · paymorevent/ 2 | 머지 |
| [#978](https://github.com/uio412-source/my-website/pull/978) | Calc-entry3 | 계산기 진입: 상세 라우트에서도 AI 계산으로(라우터 처리) | 2026-12-13 10:27 | 1파일 · paymorevent/ 1 | 머지 |
| [#977](https://github.com/uio412-source/my-website/pull/977) | Calc-entry2 | 계산기 진입: 상세 페이지에서도 AI 계산으로 | 2026-12-13 10:21 | 1파일 · paymorevent/ 1 | 머지 |
| [#976](https://github.com/uio412-source/my-website/pull/976) | Calc-entry | 계산기 진입 안정화: #calc 정규화 + 청크 실패 자동복구 | 2026-12-13 10:17 | 1파일 · paymorevent/ 1 | 머지 |

_(최근 25건만. 전체는 `data/agent-status.json`의 `recentPRs`.)_

## 3. 지금 진행 중 · 잠금 · 다음 시작점

### 잠금 (작업 중인 영역 — 끝나면 `lock`을 `null`로 비웁니다)

| 에이전트 | 영역 | 브랜치 | PR | 시작 | 지난 시간 | 메모 |
|---|---|---|---|---|---|---|
| Grok | `paymorevent/data/picking-review.json(삼성 카드만)`, `docs/samsung-audit-2026-12-03.md`, `data/inbox/card-events/*-grok.json`, `data/inbox/card-terms/2026-12-03-*-grok.json` | `ai/grok/samsung-audit-2026-12-03 · ai/chatgpt/data-2026-12-03-grok` | - | 2026-12-03 07:30 | 249시간 ⚠ 확인 필요 | 평일 7시 점검·삼성카드 전수 대조 |

_6시간이 넘은 잠금은 이미 끝난 작업일 수 있습니다. 내 것이면 `lock`을 비우고, 남의 것이면 그 에이전트 기록을 봅니다._

### 열린 PR

| PR | 에이전트 | 브랜치 | 만든 시각 | 영역(파일) | 내용 |
|---|---|---|---|---|---|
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

### 수집 대기열 (`data/collect-queue.json`, built 2026-12-13)

대기열은 만든 시점 기준입니다. `data/inbox/`에 key가 있으면 이미 한 항목이니 그 key는 빼고 고릅니다. `built`가 최근 수집 PR보다 이르면 inbox에 이미 있는 key가 `todo`로 남아 있을 수 있습니다 — 그럴 때는 `python tools/data/queue.py`로 갱신해 PR 하나로 올립니다.

- **다음 시작점** — cards `internet-1` · brandPrograms `shinhan-mastercard-titanium`
- **남은 카드** 13 / 1463종 · **브랜드 프로그램** todo 24 · valet-only 1 / 88개 · **이벤트 출처** 한 번이라도 모은 곳 26 / 30곳
- **최근 수집일** — card-terms 2026-12-13 · brand-services 2026-12-02 · card-events 2026-12-12 · hotel-events 2026-12-12 · travel-events 2026-12-05 · card-products 2026-12-11

### 에이전트별 마지막 반영

| 에이전트 | 기록 파일 | 마지막 머지 PR | 반영 시각 | 다시 볼 것(open/workaround) |
|---|---|---|---|---|
| ChatGPT | `data/agent-notes/chatgpt.json` | #997 Stocks 기존 분배금·자동매매 주소에서 마켓뷰로 이동 | 2026-12-13 16:14 | 0건 |
| Claude | `data/agent-notes/claude.json` | - | - | 38건 |
| Pickle | `data/agent-notes/pickle.json` | - | - | 222건 |
| Grok | `data/agent-notes/grok.json` | - | - | 50건 |
| Ai-advisor | **없음 — 만들어 주세요** | #968 Cards & Pay: AI 카드 분석 페이지 + 플로팅 메뉴 | 2026-12-13 09:45 | 0건 |
| Calc-entry | **없음 — 만들어 주세요** | #976 계산기 진입 안정화: #calc 정규화 + 청크 실패 자동복구 | 2026-12-13 10:17 | 0건 |
| Calc-entry2 | **없음 — 만들어 주세요** | #977 계산기 진입: 상세 페이지에서도 AI 계산으로 | 2026-12-13 10:21 | 0건 |
| Calc-entry3 | **없음 — 만들어 주세요** | #978 계산기 진입: 상세 라우트에서도 AI 계산으로(라우터 처리) | 2026-12-13 10:27 | 0건 |
| Calc-layout | **없음 — 만들어 주세요** | #974 계산기 레이아웃 수정: 입력 좌/결과 우 | 2026-12-13 10:00 | 0건 |
| Cleanup | **없음 — 만들어 주세요** | #972 계산기 정리: 플로팅 아이콘·월 조합 제거 | 2026-12-13 09:52 | 0건 |
| Compact-db | **없음 — 만들어 주세요** | #973 내 AI로 계산: 컴팩트 DB·카드 선택기·기존 계산기 대체 | 2026-12-13 09:59 | 0건 |
| Conservative | **없음 — 만들어 주세요** | #993 계산 엔진 보수화(과대계산 방지) | 2026-12-13 15:11 | 0건 |
| Curation-reboot | **없음 — 만들어 주세요** | #964 큐레이션 개편: 새 글 3편 + 일러스트 | 2026-12-13 08:47 | 0건 |
| En | **없음 — 만들어 주세요** | #989 AI 계산: 영문 프롬프트·출력 고정·조합 모드·UI | 2026-12-13 14:54 | 0건 |
| En2 | **없음 — 만들어 주세요** | #991 AI 계산 개편: 엔진·다이제스트·조합 모드 | 2026-12-13 15:03 | 0건 |
| Engine2 | **없음 — 만들어 주세요** | #992 계산 엔진 보정(한도·전용업종 가드) | 2026-12-13 15:06 | 0건 |
| Exclusions | **없음 — 만들어 주세요** | #1000 실적 제외 규칙·전수검사·내 혜택 안내 | 2026-12-13 16:21 | 0건 |
| First-cards | **없음 — 만들어 주세요** | #999 첫 화면 Mr.Cards 고정 | 2026-12-13 16:18 | 0건 |
| Full-db | **없음 — 만들어 주세요** | #981 AI 계산: 전체 DB에서 상위 10장 + 발급사별 분할 | 2026-12-13 12:59 | 0건 |
| Gold-covered | **없음 — 만들어 주세요** | #961 insights: 골드(GLD vs GLDI) 비교 + 지수… | 2026-12-13 08:12 | 0건 |
| Hide | **없음 — 만들어 주세요** | #995 계산기 운영 숨김 | 2026-12-13 16:01 | 0건 |
| Layers | **없음 — 만들어 주세요** | #996 해외이벤트 레이어·리스트 보기 | 2026-12-13 16:08 | 0건 |
| Layout-fixes | **없음 — 만들어 주세요** | #963 레이아웃 수정 + 장학 Earn 자동화(최대 APR·한도) | 2026-12-13 08:41 | 0건 |
| Leftovers | **없음 — 만들어 주세요** | #970 정리: 라운지 내카드 키(mrcards.mine) 우선, 큐… | 2026-12-13 09:46 | 0건 |
| Light-cards | **없음 — 만들어 주세요** | #962 라이트 기본 · 카드 페이지 첫화면 · 상세페이지 개선 | 2026-12-13 08:18 | 0건 |
| Monthly | **없음 — 만들어 주세요** | #988 AI 계산: 월별 분할 규칙 | 2026-12-13 14:48 | 0건 |
| Nav-fix | **없음 — 만들어 주세요** | #979 계산기 메뉴 클릭 빈 화면 수정 | 2026-12-13 12:13 | 0건 |
| Pay-brand | **없음 — 만들어 주세요** | #971 해외이벤트: 페이사·국제 브랜드사 추가 | 2026-12-13 09:50 | 0건 |
| Pay-collect | **없음 — 만들어 주세요** | #980 페이사 해외결제 이벤트 실제 수집 | 2026-12-13 12:15 | 0건 |
| Qa-fix | **없음 — 만들어 주세요** | #975 QA: 호텔·여행 핀 색 통일 | 2026-12-13 10:10 | 0건 |
| Rules | **없음 — 만들어 주세요** | #987 AI 계산 규칙 보강(중복·한도·제외) | 2026-12-13 14:47 | 0건 |
| Simple | **없음 — 만들어 주세요** | #982 AI 계산 페이지 단순화 | 2026-12-13 13:42 | 0건 |
| Simple2 | **없음 — 만들어 주세요** | - | - | 0건 |
| Simple3 | **없음 — 만들어 주세요** | #984 AI 계산 페이지 여백 정리 | 2026-12-13 13:52 | 0건 |
| Std | **없음 — 만들어 주세요** | #994 계산 표준화 + 사진 입력 | 2026-12-13 15:31 | 0건 |
| Strict | **없음 — 만들어 주세요** | #986 AI 프롬프트 초간단(16줄) | 2026-12-13 14:46 | 0건 |
| Terse | **없음 — 만들어 주세요** | #985 AI 답변 최소화: 표 하나 + 연환산 금지 + 별칭표 | 2026-12-13 14:35 | 0건 |
| Ticker-names | **없음 — 만들어 주세요** | #966 마켓뷰 표시명 한글화 + 자막 티커 조정 | 2026-12-13 08:51 | 0건 |
| Travel-events | **없음 — 만들어 주세요** | #965 여행: 해외이벤트 페이지 | 2026-12-13 08:48 | 0건 |
| Travel-flow | **없음 — 만들어 주세요** | #967 여행 준비 6단계 플로우 (유리 UI) | 2026-12-13 08:55 | 0건 |
| Travel0 | **없음 — 만들어 주세요** | #998 여행 0단계·환율·결제수단 카드 | 2026-12-13 16:16 | 0건 |
| Wepoll-insight | **없음 — 만들어 주세요** | - | - | 0건 |

## 4. 실패 · 보류 · 제외 로그 (같은 삽질 금지)

상태 — `open` 다시 볼 것 · `workaround` 다른 경로로 처리함 · `resolved` 해결됨

### 다시 볼 것 (open) — 285건

- **2026-12-13 · Pickle · NH농협카드 이벤트 목록(card.nonghyup.com/content/CardEventList.do)**
  - 사유: 응답이 '홈페이지 제공서비스 일시 중단 안내' 페이지(점검 추정), m.card.nonghyup.com은 연결 실패
  - 재시도: 점검 종료 후 재시도
- **2026-12-13 · Pickle · mg-deonaun 더나은 체크카드**
  - 사유: 상세 주소에 PRDT_CD가 없어 MG 카드 상세 정적 청크(PMW<코드>Prdt)로 열리지 않음
  - 재시도: MG 상품몰 목록에서 PRDT_CD 확인 후 정적 청크로 판독
- **2026-12-13 · Pickle · travel-events**
  - 사유: 12-05 이후 새 수집 없음(항공사 프로모션 페이지 동적 렌더)
  - 재시도: 대한항공·아시아나·마이리얼트립 프로모션 페이지를 브라우저로 확인
- **2026-12-13 · Pickle · 신한카드 진행중 이벤트 목록(MOBFW11011C02.shc)**
  - 사유: 브라우저에서 '진행중 이벤트' 목록이 0건으로 렌더(총 건 비어 있음), 페이지가 부르는 logic/json/evnEndList03.json은 curl로 404 페이지
  - 재시도: PC 이벤트 목록 경로(pconts)나 앱 API 확인, 또는 목록 ajax 요청 주소를 네트워크 응답에서 확보
- **2026-12-13 · Pickle · 우리 42·광주 35·현대 20장 (원문 껍데기)**
  - 사유: termsUrl 요청이 셸/약관만 반환(NHN·SPA 렌더). 정리본 숫자 대조에 쓸 혜택 표가 없음
  - 재시도: 브라우저 탭 textContent(우리)·같은 출처 iframe(광주)·가이드북 PDF(현대)로 10~15장씩
- **2026-12-12 · Claude · **
  - 사유: 변환기가 새 정리본을 옮기지 못함(무실적 기본과 조건부 혜택 구분·혼합 실적 기간·구간별 통합 한도 근거 부족·옮길 줄 없음) — 예전 계획 유지, 정리본 원문 재검수 필요
- **2026-12-11 · Claude · **
- **2026-12-11 · Claude · **
- **2026-12-11 · Pickle · 이응패스 여민전 체크카드(2026-12-31 중단, 하나카드 공지 MKANNC0020M.web?AN_NO=14582)**
  - 사유: 공지는 하나카드 발급 카드 기준이고 DB의 nh-90010565는 NH농협 발급 카드라 다른 상품에 적용할 수 없음
  - 재시도: 하나카드 발급 이응패스 여민전이 DB에 등록되면 그 ID로 반영
- **2026-12-11 · Pickle · 하나 페이워치 하나카드 단종 반영(공지 OPP35150001D.web?AN_NO=14578, 2026-11-30 중단)**
  - 사유: catalog-snapshot.json에 해당 cardId가 없음(하나 leaflet·상품공시실 목록에도 카드 없음)
  - 재시도: 카드 DB에 추가된 뒤 card-products discontinued로 등록
- **2026-12-02 · Pickle · A14 잔여 5건 — samsung-abp1689·woori-102861·mg-104064·woori-500102·shinhan-201910140001**
  - 사유: 통합 한도 이름(shared)만 있고 금액(cap·limits)이 정리본에 없어 그룹만 묶으면 계산이 0이 됨. 자동 계획이 예산의 3~7배 결제를 가정(1.33·0.75·4.17·3.75·4.17%). docs/picking-audit-2026-12-02.md
  - 재시도: 상품설명서 표의 통합 한도 금액을 card-terms로 수집한 뒤 plans 그룹 반영
- **2026-12-02 · Pickle · BC 대기열 bc-mastercard-titanium·world·world-elite 3건**
  - 사유: BC VIP 브랜드 라인업은 플래티늄·e플래티늄·다이아몬드·시그니처·인피니트 축으로 확인돼 해당 등급 안내장이 없음
  - 재시도: BC 고객센터(1566-7890) 또는 상품공시실에서 등급 운영 여부 확인 후 대기열에서 내리기
- **2026-12-02 · Pickle · BC 인피니트·시그니처·다이아몬드 브랜드 안내장**
  - 사유: bccard.com/down/individual/customer/에 플래티늄(46_261023)·e플래티늄(60_260101) 계열만 확인. VIP 브랜드 페이지(vip0162·vip0163)는 본문 스크립트 렌더
  - 재시도: BC 서비스 변경안내(notice_*.pdf) 첨부나 상품공시실에서 등급별 안내장 주소 확인
- **2026-12-02 · Pickle · MG새마을금고 mg-15273·mg-15417**
  - 사유: 하나카드 leaflet URL(m.hanacard.co.kr/leaflet/15/<코드>_<날짜>.pdf) 404 — 15417은 카드 DB URL도 404
  - 재시도: MG 상품몰에서 PRDT_CD 확인 후 상세·안내장 확보
- **2026-12-02 · Pickle · NH농협 국제브랜드 안내 2026년판 5건**
  - 사유: VISA_Platinum/Signature·Mastercard_WorldElite/Titanium·UnionPay_Diamond_260101.pdf 모두 302. 2025년판(251001 등)만 게시
  - 재시도: 카드 상세 채움특별서비스(해외브랜드) 링크에서 2026년판 주소 확인
- **2026-12-02 · Pickle · hana-19161 MOVING카드 PLAY모드 쇼핑 한도 분리**
  - 사유: 온라인쇼핑·딜리버리·트렌디패션 각 월 1만 하나머니 한도가 한 칸(1만)으로 합쳐져 피킹률이 낮게 계산됨(과대 아님)
  - 재시도: 요율 세 줄로 나눠 5.11% 재계산 — 5% 초과 근거 함께 기록
- **2026-12-02 · Pickle · hana-7969·hana-8552·hana-8554 요율 확인 대기**
  - 사유: 남은 혜택(플러스 적립·영화·주유)이 리터당·정액이라 모델을 덮지 못해 피킹률이 표시되지 않음
  - 재시도: 남은 혜택을 배분 계획에 넣거나 rewardCoverageNote 근거를 원문과 맞춘 뒤 pending 해제
- **2026-12-02 · Pickle · hyundai-mcje2 CJ 가맹점 할인 전월실적**
  - 사유: 가이드북에 '신규 회원은 발급월·익월 전월 이용금액 무관'만 있고 일반 회원의 전월 이용금액 금액이 적혀 있지 않음(모델은 무실적으로 5.0%)
  - 재시도: 현대카드 상품 페이지·상담 안내에서 CJ 할인 실적 조건 확인
- **2026-12-02 · Pickle · hyundai-smekbnk 케이뱅크 BUSINESS 현대카드 모델**
  - 사유: 배분 계획이 '1.5 M포인트 = 1 H-Coin' 환산을 전제로 5.47%를 표시 — 환산 근거가 원문(가이드북)에서 확인되지 않음
  - 재시도: 카드 상세의 H-Coin 전환 안내에서 환산비율 확인 후 유지/정정
- **2026-12-02 · Pickle · nh-90010476 zgm.일본여행중 국내 1% 월 10만 포인트 한도**
  - 사유: 원문에 국내 적립 월 10만 포인트 한도가 있는데 요율에 한도 없음(금액 커 영향 작음)
  - 재시도: monthlyCapValue 반영
- **2026-12-02 · Pickle · 경남은행 3종(kn-0000203120·209893·211223)**
  - 사유: FPMCARD020103 상세가 스크립트 렌더(본문 800자)
  - 재시도: 브라우저로 상세 렌더 후 혜택 표 확인
- **2026-12-02 · Pickle · 광주은행 4종(kj-CDR20171202013·20171202016·20250922002·20250922003)**
  - 사유: 상세·약관 kjbank.com/ib20/mnu/FPMCARD020103 HTTP 400(모바일·파라미터 제거 모두)
  - 재시도: 모바일 사이트·상품공시실 PDF에서 카드별 안내장 주소 확인
- **2026-12-02 · Pickle · 부산은행 busan-0600000031**
  - 사유: 상세 스크립트 렌더(본문 800자)
  - 재시도: 브라우저 렌더
- **2026-12-02 · Pickle · 삼성카드 samsung-aap1724·aap1742·aap1919**
  - 사유: 카탈로그에 상세·약관 URL 없음, static11 PDF 파일명 추측 404
  - 재시도: 삼성카드 상품공시실 목록에서 카드별 PDF 링크 확인
- **2026-12-02 · Pickle · 우리카드 woori-102722 트래블월렛**
  - 사유: 카드 DB의 cardClause PDF가 로그인/오류 HTML
  - 재시도: 우리카드 상세·상품공시실에서 약관 링크 확인
- **2026-12-01 · Pickle · brand-services 나머지 대기열 22건(삼성3·현대4·우리3·하나3·NH2·BC7, KB MC Titanium valet-only)**
  - 사유: 이번 런에서 처리하지 못했습니다. 하나·KB의 World Elite·AMEX Gold·The Platinum은 앞선 확인에서 안내장이 없는 것으로 기록됐고(PR #713으로 대기열 6건 제거), BC·현대·삼성·우리는 안내장 경로 확인부터 필요합니다
  - 재시도: 발급사별 브랜드 안내장 목록 페이지에서 등급별 PDF URL을 먼저 확보한 뒤 pymupdf로 추출(이미지 PDF는 PNG 렌더 판독)
- **2026-12-01 · Pickle · 신한카드 MC Titanium·MC World Elite·AMEX Gold·AMEX The Platinum 브랜드 선택서비스**
  - 사유: 신한 브랜드 안내장 번호대(00770~01208)를 확인한 결과 Visa Signature/Platinum·Mastercard World/Platinum·AMEX Platinum/Platinum Elite·UPI Diamond만 있고 이 4등급 안내장이 없습니다(2026-11-25 확인 기록과 동일)
  - 재시도: 카드 상품 목록에서 해당 등급 발급 상품이 확인되면 그 카드 상세의 안내장 링크로 재시도. 없으면 대기열에서 내리기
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
- **2026-11-30 · Pickle · IHG·하얏트 호텔 프로모션**
  - 사유: ihg.com/ko/offers, world.hyatt.com/ko/offers.html 모두 셸에서 403(브라우저 UA·헤더 포함)
  - 재시도: 브라우저 세션으로 렌더하거나 호텔 체인 공식 앱 공지 확인
- **2026-11-30 · Pickle · hana-16798 대구로 카드**
  - 사유: 통합검색에서 '대구로 카드'가 카드 1건으로 확인되나, 상세(CD_PD_SEQ=16798)는 PC·모바일 모두 '내게 맞는 카드 찾기' 메인으로 리다이렉트되어 혜택표에 접근 불가
  - 재시도: 카드사가 상세를 다시 노출하거나 대구로 카드 상품설명서 PDF가 공시되면 수집
  - 참고: https://m.hanacard.co.kr/MKCDCM1000M.web?CD_PD_SEQ=16798
- **2026-11-30 · Pickle · internet-1 카카오뱅크 모임 체크카드**
  - 사유: 상시 혜택 없이 기간 프로모션(5만원 이상 결제 시 300원 또는 3,000원 랜덤 캐시백, 2026.01.01~2026.12.31)만 존재. 준법감시인 심의필 26-1631(2026.9.8~2026.12.31)
  - 재시도: 프로모션 종료 후 상시 혜택이 생기면 수집
  - 참고: https://www.kakaobank.com/products/moimcheckcard
- **2026-11-30 · Pickle · internet-3·4·5·6 토스뱅크 체크·K-패스·모임·개인사업자 체크카드**
  - 사유: 상품공시실(tossbank.com/customer/product-disclosure?tab=PRODUCT_DISCLOSURE)에 카드별 '상품약관'만 있고 상품설명서(혜택표)가 없음. 상품 페이지 혜택은 기간 프로모션(스위치 캐시백 시즌6 ~2027-01-20, K-패스 추가 캐시백 ~2027-03-31)뿐
  - 재시도: 상품설명서가 공시되면 수집
  - 참고: https://www.tossbank.com/customer/product-disclosure
- **2026-11-30 · Pickle · jb-debit 9종(1ST TRIPLE 체크·K패스 체크·PLUS YOUNG·군산교육·스마트캐시백·원프렌즈 개인체크·해피포인트·국민행복)**
  - 사유: 전북은행 상품설명서 목록(scmanuallist.act) 45건 중 카드 항목 20건이 전부 신용카드이고 체크카드 상품설명서가 없음. 카드몰(m.jbbank.co.kr/JBN/P_M_CARD_MALL) 체크카드는 '둘과넷' 1종뿐
  - 재시도: 체크카드 상품설명서가 공시되거나 카드몰에 체크 상품이 다시 노출되면 수집
- **2026-11-30 · Pickle · lotte-P11162-A11162 더케이 손해보험 롯데카드 · lotte-P10636-A10636 현대해상하이카다이렉트 롯데카드**
  - 사유: 공식 상세 페이지가 '존재하지 않는 상품입니다'만 반환(2026-11-30 curl 재확인). 신규 발급 중단을 명시한 공지·시행일은 미확인
  - 재시도: 롯데카드 상품공시실 판매중단 목록에서 시행일·공지 확인 후 card-products로 정리
  - 참고: https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P11162-A11162
- **2026-11-30 · Pickle · post-600107330301 우체국 남원사랑 체크카드**
  - 사유: 상품안내서 PDF(카드상품안내서-우체국 남원사랑 체크카드-19000101.pdf)에 심의필 날짜가 없고 PDF 메타데이터가 2021-04-28 생성·2023-04-23 수정. 상품 페이지(상품안내·약관/설명서·유의사항) 어디에도 심의필 표기 없음 — docDate를 근거 있게 채울 수 없음
  - 재시도: 새 상품안내서(심의필 포함)가 게시되면 수집. 혜택 표(온라인쇼핑·홈쇼핑·대형마트·편의점·반려동물·레저 10%, 우체국 5%, 월 5천/1만/2만원)는 PDF에서 판독 완료
  - 참고: https://mall.epostbank.go.kr/IPCDCI0000.do?gds_cd=600107330301
- **2026-11-30 · Pickle · suhyup-244 비자플래티늄카드(개인)**
  - 사유: 목록에 '판매중지상품' 배지, 상세 심의필은 준법감시 상제 2024-2984호(2024.11.14, 유효기간 2026.10.31 종료). 부가서비스(영화 2,000원·주유 리터당 60원 등)는 있으나 유효 심의필이 없어 정리본 등록 불가
  - 재시도: 상품(약관)공시실 PBM00248에서 판매중지 시행일·신규 공지 확인 후 card-products로 단종 정리
  - 참고: https://www.suhyup-bank.com/ib20/mnu/FPD00040
- **2026-11-30 · Pickle · 같은 행사 중복 수집(하나·KB·롯데 등)**
  - 사유: 여러 회차·여러 에이전트가 같은 행사를 다른 제목·다른 id로 담아 events.json에 중복 행이 남음(같은 상세 URL에 최대 130행). merge는 id·정규화 제목·상세 URL로만 합치고, 제목이 조금 다르면 새 행이 됨
  - 재시도: 수집 시 행사 번호가 있으면 같은 id 재사용. 정리(중복 제거)는 merge 규칙 개선이 필요해 이슈 #391에 제안
- **2026-11-30 · Pickle · 수협은행 카드 상세(33종)**
  - 사유: 브라우저로는 목록·상세(혜택·심의필)가 렌더되나 연회비가 화면에 없고 스냅샷이 매우 커 카드당 수집 비용이 큼. The Aureum은 바우처 4종·라이프스타일 5%·월 통합한도(5천/1.5만/4.5만)·심의필 2026-C1h-17196 확인
  - 재시도: 상품약관 PDF(이미지)를 PNG 렌더해 연회비 표를 읽는 방식으로 회차당 2~3종
- **2026-11-30 · Pickle · 신세계면세점·현대면세점 이벤트**
  - 사유: ssgdfs.com 메인은 200이나 이벤트 목록이 스크립트 렌더, hddfs.com 이벤트 경로 404
  - 재시도: 브라우저 렌더
- **2026-11-30 · Pickle · 신한카드 이벤트 JSON(/logic/json/evnEndList03.json)**
  - 사유: MOBFW11011C02.js가 부르는 JSON 경로가 404(참조·모바일 UA 포함)
  - 재시도: 브라우저로 이벤트 목록을 렌더해 네트워크 요청 주소 확인
- **2026-11-30 · Pickle · 에어부산 이벤트 목록**
  - 사유: airbusan.com 이벤트 목록 403, m.airbusan.com 204(빈 응답)
  - 재시도: 브라우저로 홈→이벤트 진입
- **2026-11-30 · Pickle · 인천공항 이벤트(airport.kr/ap/ko/evt/eventList.do)**
  - 사유: 셸 응답은 페이지 셸(메뉴)뿐이고 이벤트 목록은 스크립트 렌더
  - 재시도: 브라우저로 렌더해 목록 확인(회차 1회 시도 예정)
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
- **2026-11-29 · Pickle · hyundai-kale2t2·kale2t3 대한항공카드 120·300**
  - 사유: 카드가 연결한 문서(c=03210·03211)가 상품설명서가 아니라 'Mastercard 프리미엄서비스 안내'(국내 공항 라운지 연 2회)임
  - 재시도: 대한항공카드 상품설명서(가이드북) 코드를 카드 상세 외 경로(상품공시실·고객센터)에서 확인
- **2026-11-29 · Pickle · hyundai-mrdsc Kia Members 경차전용카드**
  - 사유: 카드 상세(CPCCR0201_01.hc?cardWcd=MRDSC)에 상품설명서 pdf_link가 렌더되지 않음(guideCardCheck3 미해당)
  - 재시도: 카드사(1577-6000)에 상품설명서 요청 또는 다른 제휴 카드 가이드북(02714) 내 경차전용 항목 확인
- **2026-11-29 · Pickle · hyundai-msce2 현대카드M-경차전용카드 Edition2**
  - 사유: 카드가 연결한 약관 PDF(T_ATW-20220506-…V10.pdf)의 심의필이 2022-07-27로 '올해·작년 문서' 규칙 밖
  - 재시도: 2025~2026년판 약관·가이드북이 올라오면 같은 카드 상세의 pdf_link에서 교체
- **2026-11-29 · Pickle · 신협 제휴 신용카드 7종(cu-credit-1~7)**
  - 사유: 신협 신용카드 목록(cu.co.kr selectCardList.do?searchCardTyCode=credit)은 카드별 cardSn을 HTML·JS에 싣지 않고 클릭 핸들러도 비어 있어 상세 주소를 알 수 없다. selectCard.do?cardSn=7~30을 전수 확인했으나 나온 것은 체크카드 변형(홈쇼핑·더마일리지·CU biz·CUbig hybrid)뿐
  - 재시도: 브라우저로 목록을 렌더한 뒤 카드 클릭 시 이동하는 cardSn을 확인하면 체크카드와 같은 정적 경로로 7종 즉시 수집
- **2026-11-28 · Pickle · KB 91** 이미지 PDF 14종**
  - 사유: 텍스트 추출이 1~1,000자로 표가 이미지이고 일부는 공통 설명서라 혜택 확인 불가
  - 재시도: PDF 페이지 렌더 판독으로 순차 수집
- **2026-11-28 · Pickle · KB국민카드 남은 50종 상품설명서**
  - 사유: 후보 12종 PDF 확인 결과 6종은 이미지 PDF(텍스트 2~1,043자), 나머지는 심의필 2020~2024년판뿐
  - 재시도: 심의필 2025~2026년판이 올라오면 img2.kbcard.com/obj/card/download/<gdsno>__prdctOpmn_<날짜>.pdf 교체
- **2026-11-28 · Pickle · SC제일은행 sc-4420 신세계이마트 삼성카드 2 · sc-4753 글로벌 삼성체크**
  - 사유: 안내장 심의필이 2016-07-19·2018-02-21로 '올해·작년 문서' 규칙 밖
  - 재시도: 2025~2026년판 안내장이 올라오면 교체
- **2026-11-28 · Pickle · SC제일은행 sc-4420·sc-4753**
  - 사유: 상품 안내장 심의필이 2016·2018년판이라 규칙(올해·작년 문서) 밖
  - 재시도: 2025~2026년판 안내장 확보 시 수집
- **2026-11-28 · Pickle · mg-deonaun(더나은 체크) 상품몰 PRDT_CD**
  - 사유: 새마을금고 상품몰 목록이 스크립트로만 그려져 코드(PRDT_CD)를 확인하지 못함
  - 재시도: 상품몰에서 '더나은' 검색 후 코드 확인해 sourceUrl 교체
- **2026-11-28 · Pickle · samsung-aap1483 (삼성카드 taptap O)**
  - 사유: 카드 DB 혜택 '옵션패키지 상세보기'가 원문 요약 문구뿐(대상 업종·가맹점 없음) — picking_audit C1에 남음
  - 재시도: 삼성카드 taptap O 상세의 옵션패키지 서비스 안내(static11 svc)를 읽어 옵션별 업종·한도를 적기
- **2026-11-28 · Pickle · woori-dear-shopper 카드 상세 주소(카드 코드)**
  - 사유: 단종으로 우리카드 상품 상세 HTML이 카드 코드별로 내용을 그려 주지 않아(모든 코드가 같은 껍데기) 디어쇼퍼 코드를 확인하지 못함. 혜택은 상품안내장 내용으로 채움
  - 재시도: 카드사(1588-9955·1599-0031)에 카드 코드 확인 또는 상품안내장 PDF 링크 확보
- **2026-11-28 · Pickle · 롯데카드 브랜드서비스 나머지 등급(VISA_SIGNATURE 외)**
  - 사유: image.lottecard.co.kr/webapp/file/<BRAND>_<등급>_<NN>_select_service_260514.pdf 이름 규칙으로 216건을 확인했으나 VISA_SIGNATURE_02만 존재
  - 재시도: 해당 등급 롯데카드 상세 페이지에서 select_service PDF 링크 확인(카드 상세에 링크가 있는 카드만 노출)
- **2026-11-28 · Pickle · 삼성카드 상품설명서 140종**
  - 사유: 카드 상세 딥링크가 홈으로 리다이렉트되고 브라우저로도 상세 진입 불가, static11 PDF 파일명 추측 404 (2026-11-28 브라우저 재확인)
  - 재시도: 상품공시실 목록에서 카드별 PDF 링크를 직접 확인하거나 다른 에이전트가 확보한 링크 사용
- **2026-11-28 · Pickle · 삼성카드 상품설명서(138종)**
  - 사유: 카드 상세가 스크립트로 그려지고 static11 PDF 파일명 추측이 404
  - 재시도: 카드 상세 API·상품공시실 목록에서 PDF 링크 확인
- **2026-11-28 · Pickle · 상품설명서 정리본은 있는데 피킹률이 비는 카드 613장(B1) · 요율 모델이 미완성이라 피킹률이 비는 카드 51장(A4)**
  - 사유: 통합 한도(shared)·건당/횟수 제한·혼합 표기(최대 N원, 0.x~y%) 카드는 자동 변환이 부풀려질 수 있어 건너뜀. A4 카드는 기존 요율 모델 일부만 있어 손 검수 필요
  - 재시도: 카드별로 상품설명서 원문 표를 보고 verified-card-rules.json.gz(요율·혜택·계획)나 picking-review.json(plans·groups)에 근거와 함께 추가 → python3 tools/data/picking_audit.py --card <id>로 확인
- **2026-11-28 · Pickle · 신한카드 D-day 브랜드·연회비 표기**
  - 사유: 공식 상세 페이지에서 연회비 표가 접혀 있어(브랜드별 금액 미노출) 18,000원·VISA로 기재 — 가족카드 연회비 없음만 공식 확인
  - 재시도: 카드사(1544-7000) 또는 카드 실물 브랜드 확인 후 brands·annualFeeText 교체
- **2026-11-28 · Pickle · 신협 체크카드 8종(cu-1120·1080·1140·1040·5·4·1·2)**
  - 사유: 안내문이 발급 안내(서류·한도)뿐이고 혜택표가 없어 card-terms로 담을 수 없음
  - 재시도: 카드 상세 페이지에서 혜택 표 확인 후 별도 수집
- **2026-11-28 · Pickle · 우리카드 95종·하나카드 55종 termsUrl**
  - 사유: 우리는 카드Clause 업로드 경로가 오류 페이지, 하나는 공통 약관 PDF만 연결
  - 재시도: 카드 상세 페이지에서 상품설명서 링크 재확인
- **2026-11-28 · Pickle · 우리카드·롯데카드·신한카드·BC카드 카드 상세 상품설명서**
  - 사유: 상세 페이지 HTML에 상품설명서 링크가 없고 스크립트로만 그려짐(우리 H1CRD101S02·롯데 LPCDADB_V100·신한 pconts·BC CreditCardMain 모두)
  - 재시도: 브라우저로 상세 탭을 렌더해 PDF 링크 확인
- **2026-11-28 · Pickle · 카드사 이벤트(신한·삼성·현대·하나·NH·BC·IBK)**
  - 사유: 목록이 ajax/스크립트 렌더로 정적 수집 불가(브라우저로 KB만 성공)
  - 재시도: 브라우저로 목록 페이지를 렌더해 다음 회차 수집
- **2026-11-28 · Pickle · 하나카드 브랜드서비스 World Elite·AMEX Gold·AMEX The Platinum**
  - 사유: leaflet 코드(WE·AG·AT·TP·AA·AM·PA)와 날짜 8종 조합 256건을 확인했으나 파일 없음. 하나 leaflet에는 AE(PLATINUM ELITE)·MW·MP·MT·VS·VI·VP·AP·UD만 존재
  - 재시도: 해당 등급 카드 상세(hana-15125·13913 등)에서 leaflet 링크 확인, 없으면 상품설명서 PDF로 대체
- **2026-11-28 · Pickle · 현대카드 AMEX PLATINUM ELITE(안내서 c=03184)**
  - 사유: 표지·제목은 PLATINUM ELITE 서비스 안내서이나 본문 '전월 이용금액 산정 기준'에 American Express® Green Card Edition2가 적혀 있어 대상 카드 확정 불가
  - 재시도: AMEX PLATINUM ELITE 해당 카드 상세에서 같은 안내서의 대상 카드 표기를 확인한 뒤 수집
- **2026-11-28 · Pickle · 현대카드 hyundai-american-express-platinum-elite(안내서 c=03184)**
  - 사유: 표지는 PLATINUM ELITE지만 본문 대상 카드가 Green Card Edition2
  - 재시도: 대상 카드 확정 후 수집
- **2026-11-27 · Pickle · BC카드 4종**
  - 사유: KaPick·그린카드 상세에 혜택 표 없음, 후불하이패스 2종은 2023년 심의필
  - 재시도: 브라우저로 상세·탭을 렌더하거나 공식 PDF 목록 페이지에서 직접 링크 확인
- **2026-11-27 · Pickle · KB 나머지 상품설명서(kb-04285 스카이패스 티타늄·kb-09138 HERITAGE Classic·kb-09152 가온플래티늄·kb-09113/09114 KB Pay 챌린지·kb-09115/09116 AMEX Blue/Rose Gold)**
  - 사유: 마일리지·스탬프 표가 이미지이거나 여러 장에 걸쳐 있어 이번 회차에 확정하지 못함
  - 재시도: 표 페이지만 고해상도로 렌더해 값 확인 후 수집
- **2026-11-27 · Pickle · KB 남은 상품설명서**
  - 사유: 심의필이 2024년 이전인 판본뿐이라 '올해·작년 문서' 규칙 밖
  - 재시도: 브라우저로 상세·탭을 렌더하거나 공식 PDF 목록 페이지에서 직접 링크 확인
- **2026-11-27 · Pickle · KB 상품설명서 3종(kb-09250 The Easy·kb-09561 WE:SH Travel·kb-09570 WE:SH Daily)**
  - 사유: 카드사가 지금 올려 둔 최신 판본이 2020-10-08·2024-09-23·2024-07-01 심의필이라 '올해·작년 문서' 규칙 밖
  - 재시도: 2025~2026년판이 올라오면 대기열 termsUrl(img2.kbcard.com/obj/card/download/<gdsno>__prdctOpmn_<날짜>.pdf)에서 교체
- **2026-11-27 · Pickle · KB 상품설명서 심의필 2024년 이전 6종(kb-09174 청춘대로 톡톡·kb-09061 굿데이·kb-09063 굿데이올림·kb-00235 에버온EV·kb-02065 국민행복·kb-02083 LG헬로비전Ⅱ)**
  - 사유: 카드사가 올린 최신 판본의 심의필이 2024년(또는 2022년)이라 '올해·작년 문서' 규칙 밖
  - 재시도: 2025~2026년판이 올라오면 img2.kbcard.com/obj/card/download/<gdsno>__prdctOpmn_<날짜>.pdf 에서 교체
- **2026-11-27 · Pickle · KB 상품설명서 이미지 PDF 6종(kb-07998 노리2 학생증·kb-09701 On the Go·kb-01664 노리·kb-09298 YOU Wish up·kb-09106 Biz Prime·kb-02066 국민행복체크)**
  - 사유: 텍스트 추출이 2~1,043자로 거의 안 됨(이미지 PDF), kb-02066은 혜택 표 없음
  - 재시도: fitz로 페이지를 PNG(폭 1400px)로 렌더해 눈으로 읽어 옮기기(회차당 2~3건씩)
- **2026-11-27 · Pickle · SC제일은행 가이드북 5종(sc-4420 신세계이마트·sc-4753 글로벌 체크·sc-5349 스페셜마일리지·sc-5944/5945 M/X CHECK·sc-6266 ZERO·sc-6273 대한항공 060·sc-6277 현대카드M)**
  - 사유: 카드별 혜택 표가 이미지이거나 여러 장에 흩어져 있어 이번 회차에 판독·정리하지 못함
  - 재시도: PDF 페이지를 PNG로 렌더해 표를 읽고 카드별로 나눠 수집
- **2026-11-27 · Pickle · hana-mastercard-world**
  - 사유: 같은 안내문의 호텔 객실·F&B 할인·골프·쇼핑 혜택은 hotel_benefit 등 별도 정리 필요
  - 재시도: 다음 회차에 다른 경로(상품설명서 PDF·상세 표)로 확인
- **2026-11-27 · Pickle · hyundai-lgehc**
  - 사유: 혜택 1줄뿐
  - 재시도: 다음 회차에 다른 경로(상품설명서 PDF·상세 표)로 확인
- **2026-11-27 · Pickle · kb-01664 노리 체크 · kb-07998 노리2 학생증 · kb-02066 국민행복체크**
  - 사유: 이미지 PDF를 렌더해 봐도 혜택 표 판독이 어려움(kb-02066은 혜택 표 자체가 없음)
  - 재시도: 카드 상세 페이지의 혜택 표(텍스트)로 대체 수집
- **2026-11-27 · Pickle · kb-09298 YOU Wish up 체크카드**
  - 사유: 할인한도 표의 2구간(80만원) 칸이 병합돼 있어 구간별 한도를 확정할 수 없음
  - 재시도: 카드 상세 페이지 본문(할인한도 안내)으로 2구간 한도 확인
- **2026-11-27 · Pickle · kb-09821 마라톤카드 · kb-04131(요청 302 SCDSA002)**
  - 사유: 마라톤카드는 연회비 표가 이미지로만 있어 금액 확인 불가, kb-04131은 PDF가 아닌 안내 페이지 응답
  - 재시도: 마라톤카드는 홈페이지 카드 상세의 연회비 표(텍스트)로 확인, kb-04131은 카드 상세에서 상품설명서 링크 재확인
- **2026-11-27 · Pickle · lotte 나머지 65종 상세 혜택 탭**
  - 사유: 혜택 표가 탭 클릭 뒤 스크립트로 그려져 정적 HTML에 없음(요약 문구만 노출)
  - 재시도: 브라우저로 상세·탭을 렌더하거나 공식 PDF 목록 페이지에서 직접 링크 확인
- **2026-11-27 · Pickle · lotte-P15584-A15584**
  - 사유: 준법심의 2024년 이전
  - 재시도: 다음 회차에 다른 경로(상품설명서 PDF·상세 표)로 확인
- **2026-11-27 · Pickle · nh-90010006**
  - 사유: nh-90000319 국민행복카드는 A/B/C 타입별 혜택이 한 페이지에 섞여 있어 제외
  - 재시도: 다음 회차에 다른 경로(상품설명서 PDF·상세 표)로 확인
- **2026-11-27 · Pickle · nh-90010033**
  - 사유: nh-90010003·nh-90000240 혜택 탭 없음, nh-90010461 영역별 적립률 표 판독 불가 — 상품공시실 PDF로 재확인
  - 재시도: 다음 회차에 다른 경로(상품설명서 PDF·상세 표)로 확인
- **2026-11-27 · Pickle · nh-90010058**
  - 사유: nh-90000239 국민연금증카드: 카드 상세에 혜택 표 없이 공통 확인사항만 있음 — 상품공시실 상품설명서로 재확인 필요
  - 재시도: 다음 회차에 다른 경로(상품설명서 PDF·상세 표)로 확인
- **2026-11-27 · Pickle · nh-90010490**
  - 사유: nh-90010565 이응패스-여민전: 카드 혜택 없이 지역화폐·교통패스 안내만 있음
  - 재시도: 다음 회차에 다른 경로(상품설명서 PDF·상세 표)로 확인
- **2026-11-27 · Pickle · nh-90010526**
  - 사유: nh-90010576 NH글로벌위드: 카드서비스 표 없이 상품안내장 링크만 — 다음 회차에 안내장 PDF 확인
  - 재시도: 다음 회차에 다른 경로(상품설명서 PDF·상세 표)로 확인
- **2026-11-27 · Pickle · nh-90010570**
  - 사유: nh-90000319·nh-90000320 국민행복카드: 국가 바우처 통합카드로 카드사 혜택 표 없음(피킹률 0 오표시 방지 위해 미수집)
  - 재시도: 다음 회차에 다른 경로(상품설명서 PDF·상세 표)로 확인
- **2026-11-27 · Pickle · nh-90010570 서울교육사랑카드**
  - 사유: 서비스 팩(쇼핑·일상·복지) 표가 병합 셀이라 영역별 월 할인한도를 개별 확인할 수 없음(온라인 쇼핑만 '월 1만원' 표기)
  - 재시도: 카드 상세의 팩별 상세 안내(또는 상품설명서 PDF)에서 영역별 할인한도 확인
- **2026-11-27 · Pickle · shinhan-199902110001**
  - 사유: shinhan-201803300001 PREMIER GOLD EDITION: 상세 페이지에 OVERVIEW·카드디자인만 있고 혜택 표 없음
  - 재시도: 다음 회차에 다른 경로(상품설명서 PDF·상세 표)로 확인
- **2026-11-27 · Pickle · shinhan-201509030001**
  - 사유: 신한 상세 페이지는 실적·혜택 제외 항목을 항목화해 싣지 않아 제외 목록을 빈 배열로 두었음(상품설명서 PDF로 보완 필요)
  - 재시도: 다음 회차에 다른 경로(상품설명서 PDF·상세 표)로 확인
- **2026-11-27 · Pickle · shinhan-202007270001**
  - 사유: shinhan-201803300001 혜택표 없음 · shinhan-202101270001/0002 국민행복 국가바우처 전용
  - 재시도: 다음 회차에 다른 경로(상품설명서 PDF·상세 표)로 확인
- **2026-11-27 · Pickle · 브랜드서비스 안내서(하나 leaflet·롯데 select_service)**
  - 사유: 디렉터리 목록이 없고 등급별 파일명·날짜를 알 수 없어 404(2026-02-09·260514 판본 확인)
  - 재시도: 브라우저로 상세·탭을 렌더하거나 공식 PDF 목록 페이지에서 직접 링크 확인
- **2026-11-27 · Pickle · 삼성카드 140종**
  - 사유: 카드 상세 SPA·딥링크가 홈으로 리다이렉트, static11 PDF 파일명 추측 모두 404
  - 재시도: 브라우저로 상세·탭을 렌더하거나 공식 PDF 목록 페이지에서 직접 링크 확인
- **2026-11-27 · Pickle · 신한카드 3종**
  - 사유: PREMIER GOLD는 혜택 표 없음, 국민행복 2종은 국가바우처 전용
  - 재시도: 브라우저로 상세·탭을 렌더하거나 공식 PDF 목록 페이지에서 직접 링크 확인
- **2026-11-27 · Pickle · 우리카드 97종·하나카드 81종 상세**
  - 사유: 카드 상세가 JS로 그려져 상품설명서 표를 정적으로 받을 수 없음
  - 재시도: 브라우저로 상세·탭을 렌더하거나 공식 PDF 목록 페이지에서 직접 링크 확인
- **2026-11-27 · Pickle · 우리카드(95)·하나카드(111)·현대카드(100) 대기열 termsUrl**
  - 사유: 대기열이 가리키는 주소가 상품설명서가 아님 — 우리는 카드Clause HTML, 하나는 표준약관 PDF(credit_card_260512.pdf 45쪽), 현대는 브랜드 선택서비스 안내서
  - 재시도: 카드 상세(pc.wooricard.com·hanacard·hyundaicard)를 브라우저로 렌더해 '상품설명서' PDF 링크를 카드별로 다시 찾아 queue.py 입력 갱신
- **2026-11-27 · Pickle · 카드사 이벤트(삼성·현대 모바일·BC 페이북·신한)**
  - 사유: 목록이 ajax/앱 전용으로 정적 수집 불가(브라우저 렌더로 하나·롯데·NH·KB·현대만 확보)
  - 재시도: 브라우저로 상세·탭을 렌더하거나 공식 PDF 목록 페이지에서 직접 링크 확인
- **2026-11-27 · Pickle · 하나카드 선택서비스 5개 등급(hana-visa-platinum·mastercard-world-elite·amex-gold·amex-platinum-elite·amex-the-platinum)**
  - 사유: 카드 상세 7장(hana-9894·13913·17503·17766·17768·17811·10764)을 확인했으나 해당 등급 leaflet PDF가 없음(VP/ME/AG 계열 404). 2021년판 02768_20210208.pdf만 노출
  - 재시도: m.hanacard.co.kr/MKCDCM1000M.web?CD_PD_SEQ=… 페이지에 leaflet/[코드]/…pdf 링크가 있는 카드를 찾아 수집(현재 확인된 코드: MW·MP·MT·VS·VI·AP·UD)
- **2026-11-27 · Pickle · 현대카드 AMEX 3종(ampte2·amgle2·amgre2) card-terms**
  - 사유: 혜택이 브랜드 서비스(라운지·발레파킹·리무진)뿐이고 연회비 표를 확정하지 못해 card-terms 대신 brand-services로 남김
  - 재시도: 브라우저로 상세·탭을 렌더하거나 공식 PDF 목록 페이지에서 직접 링크 확인
- **2026-11-27 · Pickle · 호텔 이벤트(Marriott·Hilton·IHG·Accor)**
  - 사유: 공식 프로모션 페이지가 여행지 소개만 노출하고 날짜·조건이 없거나 403
  - 재시도: 브라우저로 상세·탭을 렌더하거나 공식 PDF 목록 페이지에서 직접 링크 확인
- **2026-11-26 · Pickle · BC 인피니트 브랜드서비스 2026년판**
  - 사유: 공개된 BC INFINITE SERVICE GUIDE가 2025년판(2025-C1a-08892, 유효 2025-12-31)뿐이라 그대로 담고 validThrough 2025-12-31 표기
  - 재시도: vip.bccard.com의 2026년판 가이드 확인 후 같은 id(bc-visa-infinite)로 교체
- **2026-11-26 · Pickle · BC 플래티늄·다이아몬드 선택서비스 2026년판**
  - 사유: notice_20260522_1~3.pdf는 신구조문대비표라 2025(변경 전)·2026(변경 후) 열이 섞여 추출되고, vip.bccard.com 국내 발렛파킹 페이지는 2012년 문서라 쓸 수 없음
  - 재시도: vip.bccard.com 카드별 안내장 PDF 또는 개정 후 단일 판본을 받아 bc-mastercard-platinum·bc-visa-platinum 등으로 수집
- **2026-11-26 · Pickle · BC 후불하이패스 2종(bc-103132 SIM·bc-103183 카드형) 상품설명서**
  - 사유: 공개된 상품설명서가 2023-C1a-07886/07875(2023.07.18) 한 판본이고 혜택 표 없이 연회비(국내전용 2,000원)만 있음 — 올해·작년 문서 규칙 밖
  - 재시도: 카드사가 2025~2026년판을 올리면 같은 경로(bccard.com/down/individual/customer/<gdsno>.pdf)로 교체
- **2026-11-26 · Pickle · NH농협카드 Mastercard Platinum 안내문**
  - 사유: card.nonghyup.com/file/ebank/form/pdf/Mastercard_Platinum_250910.pdf 본문이 Mastercard World 안내문과 동일(심의필 2025-C1a-12536·12377)해 Platinum 자료로 쓸 수 없음
  - 재시도: NH농협카드 상품공시실에서 Platinum 전용 안내장을 찾아 교체. 없으면 대기열 key를 내리기
- **2026-11-26 · Pickle · NH농협카드 국제브랜드 안내문 2026년판**
  - 사유: 공개된 파일이 2025년판(심의필 2025-08-27·28, 유효 2025-12-31)뿐. 규칙상 작년 문서는 허용되어 그대로 담고 validThrough를 2025-12-31로 표기
  - 재시도: card.nonghyup.com/file/ebank/form/pdf/<Brand>_<Tier>_<YYMMDD>.pdf 규칙으로 2026년판 확인 후 같은 id로 교체
- **2026-11-26 · Pickle · card-events 롯데·NH농협·BC·IBK 이벤트 목록**
  - 사유: 이벤트 목록 표가 ajax로만 그려져 정적 HTML에 이벤트가 없음(bccard.com·card.nonghyup.com·lottecard.co.kr)
  - 재시도: 브라우저로 목록을 렌더한 뒤 상세 페이지까지 확인해 수집(66·67·68행 참고)
- **2026-11-26 · Pickle · samsung-aap1483 삼성카드 taptap O 등 삼성 상품설명서(대기열 맨 앞 10종)**
  - 사유: 삼성 카드 상세가 SPA(Nuxt)로 그려져 딥링크가 홈으로 리다이렉트. static11 파일명 추측 2026-11-26 6건(2606_MASTER_P/T/VISA_P/VISA_S/MASTER_WE/AMEX_G_005_all.pdf) 모두 404 — 기존 4건과 합쳐 10건 실패
  - 재시도: ① 카드 상세를 브라우저로 렌더한 뒤 네트워크 응답(_next/data·api)에서 PDF 주소를 찾기 ② 삼성카드 고객센터 > 상품공시실 목록을 열어 카드명으로 검색해 내려받기 ③ 그래도 없으면 이 줄에 날짜만 더하고 다음 카드로
- **2026-11-26 · Pickle · 롯데 VISA Signature·Mastercard World Elite / NH Visa·Platinum 계열 선택서비스**
  - 사유: 롯데는 <BRAND>_<TIER>_01_select_service_260514.pdf 규칙 밖(404). NH는 <Brand>_<Tier>_250910.pdf 형태가 302→/error/error.html
  - 재시도: 카드사 카드 상세 페이지에서 안내 PDF 링크를 직접 확인. 롯데는 VISA_INFINITE_01·MasterCard_TITANIUM_01만 규칙 확인됨
- **2026-11-26 · Pickle · 하나카드 나머지 등급 선택서비스(Visa/Signature/Infinite·Mastercard·AMEX 계열)**
  - 사유: m.hanacard.co.kr/leaflet/·/leaflet/MW/·/leaflet/index.do 모두 404(디렉터리 목록 없음). MW001~003만 수집됨
  - 재시도: 카드 상세 페이지를 브라우저로 렌더해 leaflet PDF 링크를 카드별로 확인(파일명 MW001_20260209.pdf 규칙은 디렉터리·등급 코드를 알아야 함)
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
- **- · Pickle · BC 후불하이패스 SIM·카드형(bc-103132·bc-103183)**
  - 사유: 상세 페이지에 통행료 결제 안내만 있고 혜택(할인·적립) 표가 없음(2023-07-18 심의필)
  - 재시도: BC 상품설명서 PDF 목록에서 확인(올해·작년 문서만)
- **- · Pickle · BC카드 카드-events 출처**
  - 사유: bccard.com 이벤트 화면이 '페이북에서 더 많은 혜택' 안내만 남고 목록은 페이북 앱 전용(RNowEventList.do 404)
  - 재시도: 페이북 앱·웹 이벤트 목록의 실제 주소를 확보하면 수집
- **- · Pickle · BC카드·신한카드·면세점·인천공항 이벤트**
  - 사유: 목록이 스크립트 렌더(BC 200 셸, 신한 JSON 404)
  - 재시도: 브라우저로 목록 렌더 후 상세만 수집
- **- · Pickle · Hyatt 호텔 프로모션(world.hyatt.com/offers)**
  - 사유: 페이지가 빈 문서로만 로드(10초 대기 후에도 노드 0)
  - 재시도: 다른 로케일(hyatt.com/en-US/offers) 또는 브라우저 재시도
- **- · Pickle · IBK 인피니트 아시아나클럽(ibk-225021)**
  - 사유: BC카드 상세가 [BC공통]으로 나오고 '상세혜택은 고객센터(1588-4000)·발급은행 확인' 안내만 있어 혜택 표 없음
  - 재시도: IBK기업은행 홈페이지 카드 상품설명서 PDF 직접 확인
- **- · Pickle · KB 11·NH 10·현대 3·SC 2·광주 2·전북 23·MG 16·우체국 12종**
  - 사유: 상세 페이지가 모두 스크립트 렌더(전월·연회비 문자열 0건) 또는 400/SSL 오류
  - 재시도: 브라우저 렌더 또는 각 사 상품설명서 PDF 경로 확보
- **- · Pickle · KB 보탬e(09084)·톡톡 my point(09206)**
  - 사유: 상품설명서 PDF가 2023년판 이하
  - 재시도: KB 상품공시실 개정 이력 확인
- **- · Pickle · KB 톡톡 my point(09206)·보탬e(09084)**
  - 사유: 상품설명서 PDF가 2023년판(20230901·20230630), 페이지 심의필도 2022-C1a-03251(2022.04.29)로 '올해·작년 문서' 기준 밖
  - 재시도: 2025년 이후 판본·심의필이 올라오면 수집
- **- · Pickle · KB국민카드 상품설명서 PDF 7종(kb-04131·04918·04919·09084·04331·07998 등)**
  - 사유: 골든라이프올림(04451)만 텍스트 추출 가능. 나머지는 표가 이미지이거나 DRM(SCDSA002)으로 열리지 않고 OCR 도구가 없음
  - 재시도: 이미지 PDF는 OCR(Tesseract kor) 가능한 환경에서 처리하거나 브라우저에서 표를 직접 읽기
- **- · Pickle · KREAM 우리카드(woori-102098)·KREAM 체크카드(woori-103117)·카드의정석 K-LIFE CHECK(woori-102490)**
  - 사유: 공시실 최신 상품설명서가 2024.03.20·2024.03.20·2024.05.29 판본뿐
  - 재시도: 최신 판본 갱신 시 수집
- **- · Pickle · MG 체크카드 9종(mg-104566 외)**
  - 사유: leaflet/15에 해당 제품 PDF 없음(체크카드는 경로 밖으로 보임)
  - 재시도: mbank 카드 상세 '상품안내서' 링크를 브라우저로 열어 PDF 경로 확인
- **- · Pickle · MG새마을금고 16종(mg-*)**
  - 사유: mbank.kfcc.co.kr/CARD/06/PMWCARD060201?PRDT_CD=… 응답이 5.5KB 오류/리다이렉트 수준이라 상세 데이터 없음
  - 재시도: 브라우저로 상세 렌더 또는 제휴 하나카드 상품설명서 PDF
- **- · Pickle · anti: 신한·삼성·현대·NH·BC 카드 이벤트**
  - 사유: 신한 MOBFW11011C02.shc·현대 CPBEV0101_06.hc·하나 2페이지 이후·NH IpCb0005M.act·BC EvntBnftSubMainActn.do는 목록을 스크립트/암호화 파라미터로 그려 정적 수집 실패
  - 재시도: 브라우저로 각 사 이벤트 목록을 열어 1페이지씩 확인(하나는 스크롤로 다음 20건)
- **- · Pickle · brandPrograms: 하나카드 Mastercard World Elite·AMEX Gold·AMEX The Platinum, NH Visa Infinite·Mastercard Platinum·World Elite**
  - 사유: 카드사가 해당 등급 안내문을 발행하지 않음. 하나 leaflet 코드는 MW(World)·MP(Platinum)·MT(Titanium)·AP(AMEX Platinum)·AE(Platinum Elite)뿐이고 AG·WE·ME 파일이 없으며, NH는 Mastercard_Platinum_250910.pdf가 World 안내문과 동일 문서
  - 재시도: 대기열 자동 산정에서 계속 todo로 남으므로 이 항목들은 수집 대상에서 제외하고 queue 자체를 정리하는 편이 낫다
  - 참고: PR #573·#583
- **- · Pickle · card-events:신한카드·삼성카드·NH농협카드**
  - 사유: 신한 목록은 {{=$data}} 템플릿+AJAX, 삼성 목록 500 오류
  - 재시도: 각 사 목록의 AJAX 엔드포인트(신한 MOBFW11011C02 호출 API, 삼성 event JSON) 확인 후 12월 이벤트
- **- · Pickle · card-terms 롯데카드 3종·하나카드 2종·토스뱅크 3종·카카오뱅크 1종·부산은행 2종·우체국 3종**
  - 사유: 상세 페이지 혜택 표가 JS로만 그려지고 HTML/PDF에 혜택 본문이 없음(롯데·하나·토스·카카오 확인)
  - 재시도: 브라우저 렌더로 혜택 표·전월실적·실적 제외 확인
  - 참고: data/collect-queue.json
- **- · Pickle · card-terms 수협은행 24종**
  - 사유: 카드 목록·상세가 Nexacro/JS로만 그려지고 상품설명서 PDF 링크가 HTML에 없음(모바일 m.suhyup-bank.com/ib20/mnu/WBK… 도 동일)
  - 재시도: 브라우저로 상품별 상세 렌더 후 혜택 표·실적 제외를 옮기기(카드 1장당 3~4회 조작)
  - 참고: data/collect-queue.json
- **- · Pickle · card-terms 전북은행 23종**
  - 사유: m.jbbank.co.kr 카드몰이 SPA이고 데이터 요청이 M_COM_ERROR_MSG.jct로 실패, 상품별 딥링크 없음
  - 재시도: 브라우저에서 카드몰 목록 → 상품 선택 후 상세 렌더
  - 참고: data/collect-queue.json
- **- · Pickle · data/collect-queue.json cards todo 22장**
  - 사유: 대부분 termsUrl 없음(카카오뱅크·토스뱅크·수협·전북은행 HTML 구조 상이), KB 보탬e는 스캔 PDF(텍스트 161자)라 이번 회차에 수집하지 않음
  - 재시도: 다음 시작점 kb-09084 — 발급사별 상세 HTML/공시실 링크 확보 후 수집
- **- · Pickle · hana/busan/jb/mg/post/internet 카드 상품설명서**
  - 사유: 하나·부산·전북·새마을금고·우체국·카카오뱅크·케이뱅크 카드 상세는 React/SPA·iframe(ib20) 구조로 정적 HTML에 상품설명서 링크가 없음
  - 재시도: 각 사 상품공시실의 약관/설명서 API를 브라우저 네트워크로 확인
- **- · Pickle · hotel-events(마리어트·힐튼·IHG·아코르·하얏트)**
  - 사유: 마리어트 offers는 인기 여행지·패키지 카드만 노출되고 기간이 있는 프로모션 목록이 없음. IHG·하얏트는 403, 힐튼·아코르는 스크립트 렌더
  - 재시도: 각 체인 프로모션 페이지를 브라우저로 열어 기간 있는 오퍼만 추출
- **- · Pickle · hotel-events: IHG·Hyatt·Marriott**
  - 사유: IHG·Hyatt 오퍼 페이지는 상시 프로모션(사이버 세일·가입 보너스)만 있고 기간이 표기된 프로모션이 없으며, Marriott은 목록에 마감일이 없어 상세를 하나씩 열어야 함
  - 재시도: 상세 페이지를 열어 stay/booking 기간이 있는 프로모션만 골라 수집
- **- · Pickle · hotel-events:IHG**
  - 사유: content/kr/ko/offers는 기간 없는 상시 콘텐츠만 노출
  - 재시도: 오퍼 상세(예: 사이버 세일) 페이지를 브라우저로 열어 예약 마감일 확인
- **- · Pickle · hotel-events:Marriott**
  - 사유: ko/offers.mi는 국내 패키지·상시 안내만, /offers/promotions/ 403·/loyalty/promotions.mi 404
  - 재시도: 브라우저로 marriott.com 프로모션 메뉴에서 기간 있는 글로벌 프로모션 상세 열기
- **- · Pickle · hyundai-mcje2**
  - 사유: 같은 이유로 CJ 쇼핑 전월실적·적립 구조 확인 불가(1일차 A15 정정은 유지)
  - 재시도: 상품설명서 PDF로 재대조
- **- · Pickle · hyundai-smekbnk**
  - 사유: 현대카드 상세 페이지가 스크립트 렌더(HTML 1.3천 자)라 혜택 표를 못 읽음
  - 재시도: 상품설명서 PDF(termsUrl) 또는 hyundaicard.com/cpu/ug 문서로 3일차 재시도
- **- · Pickle · iM뱅크 26종(im-*) 상품설명서**
  - 사유: bccard.com 카드 상세에 혜택 표는 정적으로 있고 web_fetch로 읽히나, 준법감시인 심의필이 2021년판(iM ONE 21-356, 2021.09.14)이라 '올해·작년 문서' 규칙 밖
  - 재시도: 상품공시실의 최신 심의필 PDF(2025~2026)로 docDate 근거를 확보한 카드만 수집
- **- · Pickle · kb-04409 CHALLENGE BAG 상품설명서**
  - 사유: 정리본 docDate 2023-03-23·원문 2022-06-17판
  - 재시도: KB 상품공시실 최신판 확인 후 재수집
- **- · Pickle · kb-09084 보탬e 전용카드**
  - 사유: 지방보조금 전용 카드로 혜택 표가 없고 포인트·교통 기능도 없음(SMS 수수료 면제만)
  - 재시도: 필요 시 카드사 상세 페이지 재확인(2026-11-28 확인)
- **- · Pickle · kb-mastercard-world-elite · kb-american-express-gold · kb-american-express-the-platinum**
  - 사유: KB 선택서비스 안내장(stpul) 시리즈 00121~00140·A0015~A0040을 전부 확인했으나 해당 3개 등급의 선택서비스 안내장이 없음(00123 Amex Ultra(TANTUM), 00129/00130 MC Diamond, 00133 Visa Signature, 00127 MC World(BeV V)만 존재)
  - 재시도: KB 상품공시실에서 World Elite·Amex Gold·The Platinum 발급 카드의 상품설명서를 찾아 확인
- **- · Pickle · kj-CDR20240710001 오일모아카드 연회비**
  - 사유: 카드사 페이지 표기(국내 1.4천원·해외 1.5천원)와 기본+제휴 합계(1.1+3.0 / 1.2+3.0)가 불일치
  - 재시도: 카드사(1577-3650) 확인 후 annualFee 교체
- **- · Pickle · lotte 카드 33종 상품설명서**
  - 사유: LPCDADB_V100.lc 상세 HTML에 상품설명서 링크 없음(브랜드 안내장만 image.lottecard.co.kr/webapp/file/ 경로)
  - 재시도: 롯데카드 상품공시실(약관) 화면의 상품설명서 링크를 브라우저로 확인
- **- · Pickle · mg-15486 MG+ W 하나카드 상품설명서**
  - 사유: leaflet/15/<PRDT_CD>_2025~2026 전 날짜 없음(파일 미게시)
  - 재시도: 하나카드 고객센터 문의 또는 카드 상세 약관 링크 재확인
- **- · Pickle · nh-mastercard-platinum · nh-visa-infinite · nh-mastercard-world-elite**
  - 사유: NH 국제브랜드 PDF에서 Mastercard_Platinum_250910.pdf 본문이 'Mastercard World' 등급 안내였고, VISA_Infinite_250910.pdf·Mastercard_WorldElite_250910.pdf는 점검 안내문(35자)으로 내려감
  - 재시도: NH농협카드 상품공시실에서 해당 등급 최신판(2026년판) 링크 확인
- **- · Pickle · samsung**
  - 사유: 삼성카드 카드 상세가 /home/card/cardinfo/PGHPPCCCardCardinfoDetails001로 302 리다이렉트되고 상품안내장 PDF 링크는 filedownload.do 토큰(grpNo)으로만 내려와 정적 수집 불가. 상품공시실 목록(UHPPCI0141M0·UHPPCI0261M0)도 스크립트로만 그려짐
  - 재시도: 브라우저로 카드 상세를 열어 상품안내장 filedownload 링크를 받아 138종부터 진행
- **- · Pickle · suhyup 카드 33종**
  - 사유: suhyup-bank.com FPD00040 요청이 TLS 단계에서 실패(응답 000)
  - 재시도: http1.1·모바일 도메인으로 재시도 또는 브라우저
- **- · Pickle · suhyup-806·suhyup-236·suhyup-786·suhyup-956 외 수협 5장**
  - 사유: m.suhyup-bank.com 상세가 PC 접속을 error_mobile.html로 돌려보내 본문 없음
  - 재시도: 상품공시실 PDF 또는 모바일 UA 전용 수집 경로 확보 후
- **- · Pickle · suhyup-956 The Aureum(더 아우름) 카드**
  - 사유: 카드 상세에서 주요혜택(프리미엄 바우처 4종·라이프스타일 패키지 5%·월 통합 한도 5천/1.5만/4.5만원)·심의필 2026-C1h-17196(유효 2026.11.20~2027.11.19)은 확인했으나 카드 상세 어디에도 연회비 금액이 없고 상품약관 PDF(product_info_*)가 이미지 2쪽(텍스트 0자)이라 연회비 미확인
  - 재시도: 상품(약관)공시실(PBM00248)에서 연회비 표가 있는 판본을 찾거나 PDF를 이미지 렌더해 판독한 뒤 card-terms로 담기
- **- · Pickle · terms-plans.json.gz 전체 재생성**
  - 사유: 커밋본 971장 → 재생성 617장(2026-12-03). 정책상 전체 재생성 금지
  - 재시도: 전체 재생성 PR에서 바뀐 카드·사유 대조(참고: MOVING PLAY 6.12%·LIFE 6.11%)
- **- · Pickle · travel-events:에어부산·신세계면세점·현대면세점**
  - 사유: airbusan.com 403, ssgdfs.com 406, hddfs.com 404로 목록 접근 실패
  - 재시도: 브라우저 세션으로 이벤트 목록 진입(로그인 불필요 페이지)
- **- · Pickle · travel-events:인천공항**
  - 사유: airport.kr/ap/ko/evnt/evntList.do가 메인으로 리다이렉트
  - 재시도: 공항 홈페이지 고객소통 > 이벤트 메뉴에서 실제 목록 경로 확인
- **- · Pickle · woori 카드 72종 상품설명서**
  - 사유: 상품공시실(H1CCT211S09.do) 약관 목록이 pwkjson+암호화 응답이라 curl로 호출되지 않고, 팝업(H1CCT211P01.do)은 window.opener 값이 필요함. 브라우저에서 행 클릭→다운로드로만 받을 수 있음(1장당 브라우저 3회)
  - 재시도: 브라우저로 상품공시실 검색→상품설명서 다운로드를 카드별로 반복(5~10장 단위 배치)
- **- · Pickle · woori-102488 표시 5.3%**
  - 사유: 해외 추가 1마일 월 1,000마일 한도 → 5.3%는 해외 월 100만원까지만 유효(초과 3.3%)
  - 재시도: spendingPlans로 '해외 100만원' 시나리오 추가
- **- · Pickle · 롯데카드 59종(lotte-*)**
  - 사유: LPCDADB_V100.lc 정적 HTML에는 카드 요약만 있고 '카드혜택' 탭 내용(혜택표·실적·제외)은 탭 클릭 시 JS로 붙는다(전월·제외 문자열 0건, m.lottecard도 동일)
  - 재시도: 브라우저로 혜택 탭을 열어 읽거나, 탭 ajax 주소를 네트워크 응답에서 확보
- **- · Pickle · 롯데카드 5종(카카오뱅크 롯데 터치·후불하이패스Ⅱ·더케이손보·현대해상하이카·개인택시)**
  - 사유: 카드 상세의 혜택 영역이 탭·캐러셀로 그려져 정적 HTML에 없고, 브라우저에서도 탭 내용이 스냅숏에 펼쳐지지 않아 표를 확보하지 못함
  - 재시도: 브라우저에서 '혜택 모아보기' 탭을 열고 각 혜택 카드를 눌러 원문 확인
- **- · Pickle · 롯데카드 남은 5종(카카오뱅크 롯데 터치·후불하이패스Ⅱ·더케이손보·현대해상하이카·개인택시)**
  - 사유: 혜택 탭이 캐러셀로만 그려져 브라우저 스냅숏에 표가 펼쳐지지 않음
  - 재시도: '혜택 모아보기' 탭을 열어 각 혜택 카드를 눌러 확인
- **- · Pickle · 롯데카드 더케이 손해보험·현대해상하이카다이렉트 롯데카드**
  - 사유: 상세 페이지가 3KB 안내문만 반환(판매 중단 추정)
  - 재시도: card-products(상품공시실)에서 판매중단 여부 확인 후 단종 처리
- **- · Pickle · 롯데카드 더케이손해보험·현대해상하이카다이렉트 롯데카드(lotte-P11162·P10636)**
  - 사유: 공식 상세 페이지가 '존재하지 않는 상품입니다'로 응답(발급 종료로 추정되나 신규 발급 중단을 명시한 공지 URL 없음)
  - 재시도: 롯데카드 상품공시실의 판매중단 목록에서 시행일·공지 확인 후 card-products로 정리
  - 참고: https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P11162-A11162
- **- · Pickle · 롯데카드 카카오뱅크 롯데 터치카드(lotte-P13984)**
  - 사유: 터치카드 페이지에는 연회비 6,000원·이용처만 있고 캐시백은 '카카오뱅크 롯데카드 상품설명서'를 보라고 안내. 카카오뱅크 롯데카드(P13686) 페이지에서 기본 0.5%·스페셜 5%(지난달 40만원 이상, 월 30만원 한도) 확인했으나 두 페이지 모두 심의필(문서 기준일) 표기가 없어 docDate를 채우지 못함
  - 재시도: 상품설명서 PDF에서 심의필 날짜 확보 후 터치카드·카카오뱅크 롯데카드 함께 정리
  - 참고: https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P13686-A13686
- **- · Pickle · 부산은행 19종(busan-*)**
  - 사유: 목록(FPMCRD122010000)은 정적이지만 카드 메타데이터(data-mkpd_cd)만 있고 상세는 PDT_DTL 클릭 시 ajax로 열린다
  - 재시도: 브라우저로 상세를 열어 상품설명서 본문 확인
- **- · Pickle · 부산은행 19종(busan-*)**
  - 사유: 목록은 정적이지만 상세는 pdtDtlForm 위젯 호출(callWidget)로만 열려 셸에서 재현 실패
  - 재시도: 브라우저로 목록에서 상세를 열어 상품설명서 확인
- **- · Pickle · 부산은행 19종·MG새마을금고 16종·토스뱅크 4종 카드 상품설명서**
  - 사유: 부산은행 URL은 카드 목록 페이지로 혜택 표가 없고, MG·토스뱅크는 SPA(스크립트 렌더)라 정적 요청으로 혜택 데이터를 받을 수 없음
  - 재시도: 브라우저로 상세 페이지를 렌더해 읽거나 내부 API 확인
- **- · Pickle · 부산은행 19종·전북은행 23종**
  - 사유: websquare(부산)·로그인 필요(전북)로 셸에서 표를 읽을 수 없음
  - 재시도: 브라우저 렌더 + 상품안내서 PDF 경로 확인
- **- · Pickle · 부산은행 국민행복카드(신용)(busan-0600000062)**
  - 사유: 카드 목록 29종 중 1페이지에 신용 국민행복카드가 없어 2·3페이지 확인 필요. 체크(0600000128)는 수집 완료
  - 재시도: 목록 2페이지에서 카드 클릭 → 상품안내·서비스안내 탭(브라우저 렌더, 표가 그대로 읽힘)
  - 참고: https://www.busanbank.co.kr/ib20/mnu/FPMCRD122010000?ibs_current_page=1
- **- · Pickle · 브랜드 서비스 프로그램 45종(카드사×브랜드×등급)**
  - 사유: 안내문 PDF 주소가 목록 페이지에 정적으로 없고 파일명 규칙(예: hana /leaflet/VV/…_2026MMDD.pdf, samsung <YYMM>_<BRAND>_<…>.pdf)만 확인됨
  - 재시도: 각 사 상품설명서 목록·다운로드 페이지에서 실제 파일 주소를 확인
- **- · Pickle · 삼성 AMEX THE PLATINUM 2604_AMEX_T_002**
  - 사유: 같은 등급인데 라운지 O·호텔 28곳·전월 50만원 조건으로 2605판과 다르고 대상 카드 이름이 없음
  - 재시도: 삼성카드 카드 상세에서 어느 카드가 쓰는 안내문인지 대조해 -02로 분리
- **- · Pickle · 삼성카드 상품설명서 138종(samsung-*)**
  - 사유: 카드 상세(PGHPPCCCardCardinfoDetails001?code=…)가 SPA 껍데기만 내려주고 상품설명서 PDF 링크·API 경로가 HTML에 없음(apis.samsungcard.com 호스트만 노출). static11 파일명 추측은 계속 404
  - 재시도: 브라우저로 카드 상세를 렌더한 뒤 네트워크 응답에서 PDF 주소를 찾거나, 상품공시실 목록에서 카드명으로 검색
- **- · Pickle · 삼성카드 이벤트 목록(UHPPBE1403M0.jsp)**
  - 사유: 수집 시점에 '일시적으로 서비스가 지연되고 있습니다' 오류 페이지 반환
  - 재시도: 잠시 후 브라우저로 재시도
- **- · Pickle · 삼성카드 이벤트 목록(UHPPBE1403M0.jsp)**
  - 사유: '일시적으로 서비스가 지연되고 있습니다' 에러 페이지
  - 재시도: 삼성카드 홈 > 이벤트 메뉴에서 새 경로 확인
- **- · Pickle · 수협 비자플래티늄카드 (개인)(suhyup-244)**
  - 사유: 수협은행 신용카드 목록에 '판매중지상품' 배지로만 표시되고 상세혜택 탭이 비어 있음. 신규 발급 중단 시행일을 명시한 공식 공지 URL을 확보하지 못해 discontinued로 기록하지 않음
  - 재시도: 상품(약관)공시실(PBM00248)에서 판매중지 공지를 찾아 시행일·URL 확보 후 card-products에 기록
  - 참고: https://www.suhyup-bank.com/ib20/mnu/FPD00040
- **- · Pickle · 수협은행 33종**
  - 사유: 브라우저 렌더는 되나 카드당 스냅숏이 매우 큼
  - 재시도: 상품설명서 PDF 경로를 먼저 찾아 PDF로 일괄 수집
- **- · Pickle · 수협은행 33종(suhyup-* 상세)**
  - 사유: 상세 페이지가 브라우저 해시 라우트로만 열리고(셸 curl은 호스트 접속 자체가 000) 카드 상세 어디에도 연회비 금액이 없음. 연회비는 상품약관 PDF에만 있는데 그 PDF가 이미지 2쪽(텍스트 0자)이라 annualFee를 채울 수 없음
  - 재시도: 상품약관 PDF를 PNG로 렌더해 연회비 표를 판독하는 방식으로 회차당 3~4종씩. The Aureum(suhyup-956)은 혜택·심의필(2026-C1h-17196)까지 확인됨, 연회비만 남음
- **- · Pickle · 수협은행 33종·전북은행 23종 카드 상품설명서**
  - 사유: 카드 상세 URL 접속이 응답 없음(000, connection refused/timeout) — 3회 시도 모두 실패
  - 재시도: 브라우저 세션으로 접속하거나 카드사 API 확인
- **- · Pickle · 수협은행 신용·체크 카드 상세(www.suhyup-bank.com/ib20/mnu/FPD00040·FPD00041)**
  - 사유: PC 사이트가 iframe SPA(Nexacro)라 crawler(web_fetch)로는 본문이 오지 않고, 모바일(m.suhyup-bank.com)은 '스마트폰에서만 이용'으로 막힘. 브라우저로 목록→카드 클릭→탭(주요혜택·상세혜택·서비스제공조건·발급안내) 순서로 읽으면 전문 확보됨. 카드별 URL 딥링크(#905)는 목록으로 떨어져 클릭이 필요
  - 재시도: 브라우저에서 FPD00040/FPD00041 목록 → 카드 클릭 → 상세혜택·발급안내 탭 클릭 순으로 수집. 탭 전환은 변경분 스냅샷이라 저렴
  - 참고: suhyup-239·905·976·244 등
- **- · Pickle · 수협은행·전북은행·부산은행·MG새마을금고 카드 상세**
  - 사유: suhyup-bank.com 접속 불가, jbbank·busanbank·mbank는 SPA(Next.js·자체 프레임워크)로 상세 API 미확인
  - 재시도: 각 사이트의 상세 API(JSON) 탐색 또는 카드 상세 화면 브라우저 렌더
- **- · Pickle · 신세계면세점 이벤트 목록(ssgdfs.com)**
  - 사유: ssgdfs.com/kr/main/event·wkr.ssgdfs.com/kr/main 모두 '페이지를 찾을 수 없어요' 404
  - 재시도: 홈에서 이벤트 메뉴로 진입해 실제 경로 확인
- **- · Pickle · 신세계면세점·현대면세점·인천공항·진에어·티웨이·에어서울 여행 이벤트**
  - 사유: 이벤트 목록이 정적 HTML에 없음(ssgdfs 406·hddfs 목록 404·airport.kr 140바이트 셸·jinair/flyairseoul 403·twayair 404)
  - 재시도: 브라우저로 각 사 홈에서 이벤트 메뉴로 진입해 목록을 렌더한 뒤 수집(현대면세점 상세 페이지는 날짜가 없어 목록 화면 필요)
- **- · Pickle · 신협-신한카드 제휴 신용카드 7종(cu-credit-1~7)**
  - 사유: cu.co.kr 신용카드 목록이 카드별 주소(cardSn)를 HTML에 싣지 않고 클릭 핸들러도 비어 있어 상세 URL을 확인하지 못함(추천 카드 7개 이름만 노출). 신용 목록은 ajax로 그려짐
  - 재시도: 브라우저로 https://www.cu.co.kr/product/ad/card/selectCardList.do?mi=100512&searchCardTyCode=credit 를 렌더해 카드 클릭 시 이동하는 cardSn을 확인한 뒤 selectCard.do?cardSn=… 로 수집
- **- · Pickle · 에어부산 이벤트 목록**
  - 사유: https://www.airbusan.com/content/individual/event/eventList 접속 시 ERR_ABORTED(리다이렉트 실패)
  - 재시도: airbusan.com 홈에서 이벤트 메뉴로 정상 진입해 목록 URL 확인
- **- · Pickle · 에어서울 이벤트 목록**
  - 사유: https://flyairseoul.com/C/CK/KO/event/list → HTTP 403(봇 차단)
  - 재시도: 브라우저 세션으로 홈에서 이벤트 메뉴 진입
- **- · Pickle · 에어프레미아·에어서울 이벤트 상세 본문**
  - 사유: 상세 페이지 본문이 이미지로만 올라와 숫자형 조건(17만원 구성, 할인 운임)을 읽을 수 없음
  - 재시도: 이미지에 적힌 표를 눈으로 읽어 옮기거나 카드사 공식 페이지의 같은 행사 확인
- **- · Pickle · 우리 화물복지·유류구매 등 image_pdf 13장**
  - 사유: cardClause PDF가 이미지 PDF(텍스트 0~1자)
  - 재시도: 3·4일차처럼 브라우저 렌더 textContent 경로 유지
- **- · Pickle · 우리WON모바일 카드(woori-103457)**
  - 사유: 공시실 최신 상품안내장 심의필이 2024-C1a-12806(2024.10.17)로 '올해·작년' 규칙 밖
  - 재시도: 2025년 이후 판본이 올라오면 수집
- **- · Pickle · 우리카드 99종(woori-*)**
  - 사유: 카드 상세(H1CRD101S02.do) 본문은 AES 암호화 JSON(searchCrdDtl.pwkjson, elHeader.inOutDataEnc=true)로만 내려오고, 셸에서 직접 POST하면 ERROR.SYS.002. upload/cardClause PDF 링크도 error.html로 막힘
  - 재시도: 브라우저 세션에서 상세 탭을 렌더해 표를 읽는 방법뿐(카드 1장당 스냅샷 3천 토큰)
- **- · Pickle · 우리카드 KREAM·U&I 체크카드**
  - 사유: cardId별 혜택 목록이 비어 있고 이미지 안내만 제공
  - 재시도: 카드 상세 화면을 브라우저로 열어 혜택 이미지·문구 확인
- **- · Pickle · 우리카드 상품공시실 데이터 API(getMainDataList.pwkjson)**
  - 사유: 셸 POST 시 ERROR.SYS.002(요청 암호화 필요, inOutDataEnc true) — 상품 목록을 한 번에 받아올 수 없음
  - 재시도: 브라우저에서 상품명 검색 → 상품설명서 팝업 → 다운로드 클릭 경로만 사용(카드 1종당 4~5회 클릭)
- **- · Pickle · 우리카드 트래블월렛 우리카드(woori-102722)·우리 트래블월렛 체크카드(woori-500096)**
  - 사유: 공시실 상품설명서 최신 등록일이 2023.07.07 판본뿐이라 '올해·작년 문서' 규칙 밖
  - 재시도: 2025~2026년판이 등록되면 같은 경로(상품공시실 검색 → 상품설명서 팝업)로 수집
- **- · Pickle · 우리카드 트래블월렛 우리카드·체크(woori-102722·woori-500096)**
  - 사유: 공시실 최신 등록일이 2023.07.07 판본뿐(7차 런과 동일)
  - 재시도: 없음(판본 갱신 시)
- **- · Pickle · 우체국 남원사랑 체크카드(post-600107330301)·드림플러스 아시아나·에버리치 삼성체크**
  - 사유: 상품 페이지가 JS로만 렌더되지만 브라우저로는 카드혜택·월캐시백한도·발급안내가 모두 읽힘(남원사랑: 온라인쇼핑·홈쇼핑·대형마트·편의점·동물병원·레저 10%, 우체국 5%, 30/50/100만원 구간 5천/1만/2만원). 다만 페이지에 심의필 날짜가 없고 '약관/설명서 > 상품안내서' 링크가 javascript:void(0)이라 docDate를 확보하지 못해 정리본을 넣지 않음
  - 재시도: 약관/설명서 탭의 '저장' 버튼으로 상품안내서 PDF를 내려받아 첫 장의 심의필 날짜 확인 후 card-terms 작성
  - 참고: https://mall.epostbank.go.kr/IPCDCI0000.do?gds_cd=600107330301
- **- · Pickle · 우체국 드림플러스 아시아나(post-650103900101)**
  - 사유: 상품안내서가 2023-06-02판
  - 재시도: 최신판 게시 여부 확인 후 수집
- **- · Pickle · 우체국예금 11종 카드 상품설명서**
  - 사유: 에버리치 삼성체크만 혜택 표·준법심의가 노출되고 나머지 11종은 혜택 영역이 스크립트로 그려지며 상품설명서 다운로드 링크도 주석 처리됨
  - 재시도: 브라우저 렌더 또는 삼성카드 쪽 상품설명서 PDF로 대체
- **- · Pickle · 우체국예금 12종(post-*)**
  - 사유: mall.epostbank.go.kr 상세(IPCDCI0000.do)에 연회비·전월 문자열 0~1건으로 혜택 데이터 없음
  - 재시도: 브라우저 렌더 후 데이터 요청 주소 확인
- **- · Pickle · 우체국예금 체크카드 12종(post-*)**
  - 사유: 상품 상세(mall.epostbank.go.kr/IPCDCI0000.do?gds_cd=…)가 서버에서 빈 템플릿만 내려주고 혜택·연회비는 화면 스크립트가 별도 요청으로 채움 — 그 요청 주소가 페이지 JS(IPCDCI0000.js)에 없음
  - 재시도: 브라우저로 상세를 렌더한 뒤 네트워크 응답에서 데이터 요청 주소를 찾아 직접 호출하거나, 렌더된 표를 읽어 수집
- **- · Pickle · 인천공항 이벤트 목록(airport.kr)**
  - 사유: ap/ko/evt/list.do는 140바이트 빈 응답, 홈은 인트로 팝업 레이어가 덮고 고객소통 메뉴에는 이벤트 항목이 없음 — 실제 이벤트 경로를 찾지 못함
  - 재시도: airport.kr 고객소통 > 이벤트 메뉴로 직접 진입해 목록 URL 확인(브라우저)
- **- · Pickle · 인터넷은행(카카오뱅크·케이뱅크·토스뱅크) 체크카드 12종**
  - 사유: 상품 페이지가 마케팅 요약만 제공하고 전월실적·한도 표가 없어 card-terms 정리본 품질이 낮음
  - 재시도: 상품설명서 PDF(각 사 상품공시)에서 표를 받아 정리
- **- · Pickle · 전북은행 23종(jb-*)**
  - 사유: m.jbbank.co.kr/JBN/P_M_CARD_MALL은 셸에서 카드 관련 문자열 0건(스크립트 렌더), www.jbbank.co.kr ib20 경로는 404
  - 재시도: 브라우저로 카드몰을 렌더해 상세 URL 패턴 확인
- **- · Pickle · 전북은행 4TRACK·K패스·LG전자베스트케어·SK OIL&LPG·1st플래티늄 계열**
  - 사유: 전북은행 카드몰(CRCD_GBPR_CARD_01) 현재 목록에는 신세계TV쇼핑·1st TRIPLE·SSG·1st·둘과넷·콩심은데콩 등만 남아 있고, 해당 상품 페이지(CRCD_GBPR_CARD_05·09~16)는 404. 상품설명서 PDF는 jbbbs_downFiles(hash,파일명) POST 방식이라 crawler로 내려받지 못함
  - 재시도: 상품설명서 목록(scmanuallist.act)의 hash·파일명으로 브라우저에서 다운로드 후 PDF 텍스트 추출(4TRACK 322101700·1st With 311032220·SK OIL&LPG 311032580·LG 311032520)
  - 참고: https://www.jbbank.co.kr/scmanuallist.act
- **- · Pickle · 진에어 이벤트 목록**
  - 사유: https://www.jinair.com/event/eventList → HTTP 403
  - 재시도: 브라우저로 jinair.com 홈에서 프로모션 메뉴 진입
- **- · Pickle · 카드사 이벤트·호텔 이벤트 출처(BC·카카오페이·페이북·Marriott·Hilton·IHG·Accor·Hyatt)**
  - 사유: 6차 런에서 BC 이벤트 페이지를 브라우저로 열었으나 '진행중인 이벤트'에 1건만 노출되고 목록은 ajax로만 채워짐. 호텔 프로모션 페이지는 여행지 소개만 노출
  - 재시도: 브라우저에서 각 사 이벤트 목록의 더보기/상세를 열어 수집
- **- · Pickle · 카드의정석 TEN(woori-103686)**
  - 사유: 상품공시실 최신 상품설명서 등록일이 2024.07.16이라 '올해·작년 문서' 규칙 밖
  - 재시도: 다음 판본이 2025년 이후로 올라오면 수집
- **- · Pickle · 카드의정석2 오하CHECK(woori-500054)**
  - 사유: 2026.06.12 판본은 확보했으나 T-WON 체크와 같은 4구분 5% 캐시백 구성이라 중복 기록을 피해 이번 회차에는 담지 않음
  - 재시도: 다른 카드와 함께 별도 배치로 담기
- **- · Pickle · 카카오페이 카드 이벤트 목록**
  - 사유: card-hub.kakaopay.com/events/current/credit HTML에 rewardGroupId가 없고 스크립트로만 렌더됨
  - 재시도: 브라우저로 목록 렌더 후 행사별 상세(/events/current/credit/detail/<rewardGroupId>) 확인
- **- · Pickle · 케이뱅크·카카오뱅크·토스뱅크 카드(internet-*)**
  - 사유: kbanknow.com·kakaobank.com·tossbank.com 상품 페이지는 홍보 요약만 서버 렌더되고 상품설명서 혜택 표는 스크립트로만 그려짐(kakaobank.com은 셸 접속 000). kbank는 준법감시인 심의필 2026-2353(2026.10.28)만 확인
  - 재시도: 브라우저로 상품 페이지를 렌더해 '상품설명서' PDF 링크를 확인한 뒤 PDF 텍스트 추출
- **- · Pickle · 티웨이항공 이벤트 목록**
  - 사유: https://www.twayair.com/app/event/eventList → 404(경로 아님)
  - 재시도: twayair.com 홈에서 이벤트 메뉴로 실제 경로 확인
- **- · Pickle · 피킹률 미계산 338장(B1)**
  - 사유: 혜택 줄이 1,500원당 마일·리터당·'최대 N원'(비율 없음)·연 1회·택1 위주라 % 배분 계획으로 옮길 수 없음
  - 재시도: 마일리지 단위 요율(reward-valuations) 모델과 정액 시나리오를 손으로 검수해 채우기
  - 참고: docs/picking-audit.md
- **- · Pickle · 하나카드 26종(hana-*)**
  - 사유: m.hanacard.co.kr/MKCDCM1000M.web?CD_PD_SEQ=… 를 셸로 받으면 연회비·전월·심의필 문자열이 0건(스크립트 렌더)
  - 재시도: 브라우저 렌더 후 상품설명서 PDF(/ATTACH/WWW/pdf/provision/…) 확인
- **- · Pickle · 하나카드 대구로 카드(hana-16798)·키움증권 하나카드(hana-kiwoom), 부산은행 2종, 우체국 3종, 카카오뱅크 모임 체크, 토스뱅크 4종**
  - 사유: 상세 페이지가 JS로만 렌더되거나(하나 m.hanacard.co.kr, 우체국 mall.epostbank.go.kr, 부산은행 카드상세) crawler가 SSL 오류(www.kakaobank.com), 토스는 페이지에 요율·한도가 탭 안쪽에만 있음
  - 재시도: 브라우저로 각 상세 페이지를 열어 카드혜택·연회비·실적 표를 읽고, 토스는 '상품 안내' 탭을 펼쳐 요율 확인
  - 참고: https://m.hanacard.co.kr/MKCDCM1000M.web?CD_PD_SEQ=16798
- **- · Pickle · 하나카드 카드 상세(m.hanacard.co.kr/MKCDCM1000M.web)**
  - 사유: 상세 화면이 JS 템플릿만 반환(EUC-KR)하고 카드서비스 내용은 /content/html/ip/cc/service/*.html include로 나뉘어 있어 카드별 매핑이 필요
  - 재시도: 카드별 서비스 include 파일 이름을 htmlElementArray에서 읽어 해당 HTML만 받아 파싱
- **- · Pickle · 현대카드 3종(Kia Members 경차전용·대한항공카드 120·300)**
  - 사유: 카드 페이지에 혜택 요약은 있으나 상품설명서 기준일(준법심의·심의필)이 노출되지 않아 docDate를 근거 없이 정할 수 없음
  - 재시도: 상품설명서 PDF 링크를 찾아 심의필 날짜 확보 후 수집

### 다른 경로로 처리 (workaround) — 25건

- **2026-12-01 · Pickle · PDF 글자 깨짐(신한 등)**
  - 사유: pypdf로는 글리프 매핑이 없어 깨지지만 PyMuPDF(get_text)로는 같은 PDF가 정상 추출됩니다. 표가 이미지인 PDF(KB 상품설명서 등)는 페이지를 PNG(140dpi)로 렌더해 판독
  - 대신 이렇게: 다음부터 이 순서로 처리 — docs/data-update.md 11장에 기록
  - 참고: PR #710
- **2026-11-30 · Pickle · suhyup-403·suhyup-496 국고보조금전용(e나라도움) 신용·체크, suhyup-976 보탬e 지방보조금**
  - 사유: 카드 상세 '주요혜택' 탭에 "현장할인, 청구할인 등 별도의 상품서비스는 제공되지 않습니다" 명문 — 카드사 부가서비스 없음(전용 결제수단)
  - 대신 이렇게: 정책카드로 등록 대상 아님(대기열만 유지)
  - 참고: https://www.suhyup-bank.com/ib20/mnu/FPD00040
- **2026-11-30 · Pickle · 페이북(BC) 이벤트 상세**
  - 사유: evnt-dts 페이지가 앱 안내만 렌더하고 혜택 본문이 HTML/API에 없음(상세 데이터 404) — 목록 값(제목·기간·분류)만 담음
  - 대신 이렇게: BC카드 앱 또는 카드사 자체 이벤트 상세가 공개되면 conditions 보강
- **2026-11-30 · Pickle · 하나카드 이벤트 목록 제목**
  - 사유: 목록 HTML은 제목을 잘라서 내려줌(예: '홈쇼핑 혜택') — DB 제목과 글자 대조 시 신규로 오인됨
  - 대신 이렇게: 상세 페이지 제목으로 대조하거나 목록 제목을 그대로 쓰지 말 것
- **2026-11-29 · Grok · BC카드 이벤트(페이북)**
  - 사유: bccard.com 이벤트 목록은 페이북으로 넘어간다. GET web.paybooc.co.kr/web/evnt/lst-evnt-data?reqType=more&inqrDv=ING&pgeNo=1 이 진행 이벤트 84건 JSON을, evnt-dts 페이지의 const eventData가 상세(혜택·기간·대상·유의사항)를 준다
  - 대신 이렇게: 매 회차 이 JSON으로 신규 pybcUnifEvntNo만 비교
- **2026-11-29 · Grok · 네이버페이·카카오페이 이벤트 데이터 경로**
  - 사유: 두 페이지 모두 서버 렌더링 데이터로 상세가 읽힌다. 네이버: 상세 페이지 __NEXT_DATA__의 promotionDetail. 카카오: card-hub 상세 페이지의 self.__next_f 데이터 안 rewardGroup(events[]·targetCardProducts[])
  - 대신 이렇게: docs/data-update.md 3장 '간편결제사 카드 이벤트' 표대로 매일 확인
- **2026-11-29 · Grok · 롯데카드 '스크립트 페이지' 건너뜀 전반**
  - 사유: 롯데 카드 상세(LPCDADB_V100.lc?vtCdKndC=)는 서버 렌더링이라 curl+브라우저 UA로 상품설명 본문·심의필·제외 대상이 그대로 읽힌다. 이벤트 목록도 POST /app/LPBNFDA_A100.lc(pageNo, evnCtgSeq=9999)로 받아진다
  - 대신 이렇게: 롯데는 스크립트 사유로 건너뛰지 말고 이 경로로 수집
- **2026-11-29 · Pickle · hyundai-ampte2·amgle2·amgre2 AMEX 3종 card-terms**
  - 사유: 연결 문서(c=03186·03185·03184)가 '2026년 선택제공서비스 안내서'로 혜택이 브랜드 서비스뿐이고 연회비 표가 없음
  - 대신 이렇게: 2026-11-28 판단 유지 — card-terms 대신 brand-services로 남김
- **2026-11-29 · Pickle · 삼성카드 상품설명서 PDF(termsUrl)**
  - 사유: 카드 상세 페이지 본문에 상품설명서 PDF 링크가 없다(wcms html 조각만 연결). 대신 페이지가 게재한 연회비·서비스 표·이용조건·제외 대상과 여신금융협회 심의필(또는 심의번호) 날짜로 card-terms를 만든다
  - 대신 이렇게: 삼성카드 상품공시실에서 카드별 상품설명서 PDF 목록을 찾으면 termsUrl·docDate를 PDF 기준으로 교체
- **2026-11-28 · Pickle · NH농협카드 VISA Platinum·VISA Signature·Mastercard Platinum 브랜드서비스**
  - 사유: 안내문(VISA_Platinum_251001.pdf·VISA_Signature_251001.pdf·Mastercard_Platinum_251001.pdf)은 확보했으나 '국내 호텔 발레파킹' 대상 호텔 목록이 안내문에 없어 hotel_valet 필수 항목을 채울 수 없음
  - 대신 이렇게: 카드 상세·상품설명서에서 대상 호텔 목록을 확인한 뒤 수집
- **2026-11-28 · Pickle · kb-liiv-mate 공식 상품 상세**
  - 사유: 리브메이트 신용카드는 2019-08 신규 발급 중단으로 상품 상세 페이지가 내려감(KB 카드 상품 목록에도 없음)
  - 대신 이렇게: 필요 시 카드사에 2017년판 상품설명서 요청. 현재는 공식 상품설명서 기준 값과 공지 주소로 기록
- **2026-11-28 · Pickle · 피킹률 5% 초과 8건(A3: kb-04409 11%·kb-04260 6.67%·shinhan-202102250002 6.0%·hyundai-smecn 6.6%·woori-102488 5.3%·nh-90010505 5.33%·nh-90010515 6.17%·nh-90010051 6.0%)**
  - 사유: 한도(월 캡)·추가 적립 한도가 있는 영역 요율이라 계산값은 맞지만, 5% 초과는 근거를 남겨야 함
  - 대신 이렇게: 각 카드 note·calculationValidation.evidence에 한도 근거를 적고, 한도 없는 요율이 생기면 계산에서 뺄 것
- **2026-11-28 · Pickle · 현대카드 상품 가이드북·브랜드 안내서 일괄 확보 경로(다음 회차용)**
  - 사유: 현대카드 상세 페이지는 스크립트로 그려지지만 안내문 PDF는 https://www.hyundaicard.com/cpu/ug/CPUUG2001_0405.hc?cDS=00&c=<5자리 코드> 로 바로 받을 수 있음. 코드 03000~03200 조회에서 PDF 146건(중복 제거 69종) 확인 — 03182 코스트코 리워드 비즈니스 Edition2 가이드북, 03183 후불하이패스 가이드북, 03184 AMEX PLATINUM ELITE 안내서, 03185 AMEX Gold 안내서, 03186 The Platinum 안내서
  - 대신 이렇게: 코드별 표지 제목을 읽어 카드 DB와 대조해 가이드북인 것을 card-terms로 회차당 6~8종 수집
- **2026-11-27 · Pickle · 삼성카드 aap1910·신한카드 PC_26_01197 (Mastercard 프리미엄 서비스 안내)**
  - 사유: 발레·라운지 항목이 없고 국내 특급호텔 객실·F&B 할인 목록(각 44·43곳) 위주라 brand-services 양식으로 담지 않음
  - 대신 이렇게: hotel_benefit 카테고리로 호텔 목록을 담는 방식을 정한 뒤 다음 회차에 수집
- **2026-11-26 · Pickle · BC 상품설명서 이미지 PDF(로스트아크 101686·페이북머니 101681·102095·후불하이패스 103132·103183)**
  - 사유: 이미지 PDF 5종 중 3종(101686 로스트아크·101681 페이북머니·102095 밥바라밥)을 PNG로 렌더해 옮김. 나머지 2종(후불하이패스 103132·103183)은 2023-07-18 심의필 문서뿐이라(올해·작년 규칙 밖) 제외
  - 대신 이렇게: fitz로 페이지를 PNG(폭 1400px)로 렌더해 눈으로 읽어 옮긴다. BC 다운로드는 200이어도 본문이 HTML(302 안내)일 수 있으니 file 명령으로 실제 PDF 확인
  - 참고: #133
- **2026-11-26 · Pickle · BC·IBK 상품설명서 PDF 경로**
  - 사유: bccard.com/down/individual/customer/<gdsno>.pdf 는 BC 바로카드만 유효. IBK·MG 등 타 은행 gdsno(103039·104506·225018 등)는 302/HTML
  - 대신 이렇게: BC 바로카드 gdsno만 이 경로 사용. 다른 은행 카드는 해당 은행 카드 상세 페이지에서 PDF 링크 확인
- **2026-11-26 · Pickle · KB 선택서비스 Mastercard World Elite·Amex Gold·Amex The Platinum**
  - 사유: img2.kbcard.com/obj/card/download/00123~00134_stpul_20260511.pdf 11종을 전수 확인 — Amex는 Ultra(00123)·Platinum(00124), Mastercard는 World/Platinum/Diamond만 있고 World Elite·Amex Gold·The Platinum 약관 없음
  - 대신 이렇게: 대기열 해당 key는 내리는 편이 맞음(등급 자체 미운영)
- **2026-11-25 · Pickle · BC 상품설명서 6건(101874·101877·101881·101883·104063·104453)**
  - 사유: PDF가 이미지로만 되어 있어 텍스트 추출이 안 됨
  - 대신 이렇게: 공식 상품 페이지 본문으로 대체 확인(내용 일치 확인함). 글자 추출이 꼭 필요하면 OCR이 필요하고, 보통은 상품 페이지 본문으로 충분
- **- · Claude · Claude 예약 실행 WebFetch — 카드 DB sourceUrl을 그대로 열기**
  - 사유: web-fetch는 대화에 '보인' 주소만 열 수 있어서, 카드 DB에서 읽은 shinhancard.com 상세 주소 12개가 전부 PROVENANCE_REQUIRED(권한 요청 시간 초과)로 막힘
  - 대신 이렇게: 먼저 WebSearch(allowed_domains shinhancard.com)로 카드 이름을 검색해 결과에 같은 주소가 나오면 그 주소로 WebFetch — 이번엔 이렇게 16개 열림. 검색에 안 나오는 주소(나라사랑 체크(유나) 2014054, 플리 1216829)는 못 엶
- **- · Claude · docDate 규칙 — 준법심의 날짜**
  - 사유: 하나카드 상세 페이지는 여신금융협회 심의필(2017~2024)과 별도로 해마다 준법심의(A-26-xxxx, 2026)를 다시 받음. 페이지 내용이 2026년에 다시 확인된 것이라 준법심의 날짜를 docDate로 씀(Claude 판단, HJ 확인 전)
  - 대신 이렇게: HJ가 여신협회 심의필만 인정하면 2026-11-28-hana-claude.json에서 CLUB SK(2025-03-26) 외 29종을 빼면 됨
  - 참고: docs/data-update.md 7장 docDate 줄
- **- · Pickle · card-events: BC카드**
  - 사유: BC카드 진행중 이벤트 목록(`evntPgrsListInqrActn.do`)이 빈 화면으로 렌더되고 '페이북에서 확인' 안내만 노출 — 카드사 자체 이벤트는 페이북으로 이전
  - 대신 이렇게: 페이북(web.paybooc.co.kr) 이벤트 목록으로 대체 수집(11-29 Grok이 수집 완료)
- **- · Pickle · kb-04918·kb-04919 기후동행카드·체크**
  - 사유: 서울시 후불 기후동행카드 교통패스 상품 안내로 카드사 혜택 표가 없음
  - 대신 이렇게: 교통패스 상품으로 card-terms 대상 아님(2026-11-28 확인)
- **- · Pickle · kb-09084 보탬e전용카드**
  - 사유: 상품설명서 PDF(09084__prdctOpmn_20230630.pdf) 확인 결과 부가서비스 없음 — benefits 1개 이상 규칙상 등록 불가
  - 대신 이렇게: 결제전용 카드로 별도 표기 규칙이 생기면 등록
  - 참고: data/inbox/card-terms/2026-11-30-kb-pickle-last.json
- **- · Pickle · kj-CDR20240710002 에듀플러스·kj-CDR20250319001 기아챔피언스 연회비**
  - 사유: 같은 표기 불일치(1.4·1.5천원 vs 기본+제휴 합계)
  - 대신 이렇게: 합계 기준(4,100·4,200원)으로 기재, 카드사 확인 필요
- **- · Pickle · 우리카드 상품설명서 PDF(pc.wooricard.com/upload/cardClause)**
  - 사유: referer·세션 쿠키를 붙여도 error.html로 리다이렉트(WAF). 대신 카드 상세 화면이 쓰는 searchCrdDtl.pwkjson API가 카드혜택 탭 원문(WCMS)·연회비·심의필 날짜를 그대로 반환
  - 대신 이렇게: 다음부터 같은 API로 수집(헤더 Proworks-Body: Y, Proworks-Lang: ko). 브라우저 불필요
  - 참고: PR #551~#562

### 해결됨 (resolved) — 20건

- **2026-12-11 · Pickle · hotel-events 신년 패키지(포시즌스 서울 신한카드 제휴·글래드 2027 GLAD NEW YEAR)**
  - 사유: 공식 페이지가 shinhancard.com·glad-hotels.com이라 hotel-events 인정 도메인 밖이었음
  - 해결 방법: 인정 도메인을 넓힌 뒤 등록 — HOTEL_EVENT_DOMAINS(독립 호텔+카드사 공식)로 해결
  - 참고: PR #844
- **2026-12-01 · Pickle · '최대 N원'을 최저 실적 구간에 붙이던 카드 43장**
  - 사유: terms_to_plans·terms_to_rules가 실적 구간(tiers)별 한도를 쓰지 않아 최고 구간 한도가 최저 구간 실적에 붙었습니다(이마트 신한카드 40만원 구간 5만원→12.5%). 구간별 생성으로 고쳐 A9 0건
  - 해결 방법: 새 변환기는 '최대 N원'을 최고 구간 한도로만 보고, 최저 구간에 붙이지 않기 — AGENTS.md 규칙 7
  - 참고: PR #719
- **2026-12-01 · Pickle · 가맹점·카드사 공통 제휴 안내(BC TOP가맹점 적립·비씨 홈페이지 할인쿠폰)**
  - 사유: 카드 혜택이 아닌 공통 안내가 혜택 표·피킹률에 들어가 있었습니다(The Gallery Card 10%). merge 단계에서 자동 제외로 고침
  - 해결 방법: 새 수집 파일에 TOP가맹점 줄이 있어도 merge가 빼고 로그를 남깁니다. picking_audit A10 0건 확인
  - 참고: PR #721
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
- **2026-11-26 · Pickle · 발레파킹 서울 호텔 이름 표기 불일치 3곳(노보텔 앰배서더 서울 용산·노보텔 스위트 앰배서더 서울 용산·이비스 스타일 앰배서더 서울 용산)**
  - 사유: #128 배포 로그에서 hotels/valet.json에 없는 표기로 나와 호텔 연결 실패
  - 해결 방법: 복합 호텔(서울드래곤시티)은 안내문 표기를 aliases에 그대로 넣기
  - 참고: #130 (별칭 3개 추가, 이후 배포 '못 찾음' 0건)
- **2026-11-25 · Claude · 발레파킹 — 같은 카드사·브랜드·등급 안내문이 여러 개일 때 화면에 하나만 남던 문제**
  - 사유: merge_valet이 issuer+brand+tier가 같으면 무조건 덮어써서 KB Mastercard World가 39곳짜리(BeV III) 대신 13곳짜리만 표시됐음
  - 해결 방법: 대상 호텔이 더 많은 안내문을 남기고 카드별로 자기 안내의 호텔만 표시하도록 수정
  - 참고: #86 · #98에서 해결
- **2026-11-25 · Pickle · bc-103112 — 대기열 이름(K-패스 카드)과 상품설명서 내용(BC 바로 모두의카드) 불일치**
  - 사유: PDF 본문이 '모두의카드' 혜택 안내라 카드명이 맞지 않아 보류했음. 실제로는 2026-10-28 약관 개정으로 이름이 바뀐 같은 카드였고 카드 ID가 유지됨
  - 해결 방법: 카드명이 다르면 먼저 카드사 약관 개정·명칭 변경 공지를 확인(카드 ID로 찾기)
  - 참고: ChatGPT #97(수집) · #99(전월실적 제외 정정)
- **2026-11-25 · Pickle · 발레파킹 서울 호텔 이름 표기 불일치 5곳(글래드 여의도·노보텔 앰배서더 동대문·레스케이프 호텔·코트야드 바이 메리어트 서울 타임스퀘어·코트야드 서울 타임스퀘어)**
  - 사유: 안내문 표기 그대로 넣어 hotels/valet.json에서 호텔을 못 찾음(4곳은 별칭 없음, 글래드 여의도는 목록에 없던 호텔)
  - 해결 방법: 호텔 이름이 안 맞으면 hotels/valet.json의 aliases에 안내문 표기를 넣기(새 호텔이면 ll 좌표와 함께 등록)
  - 참고: #86 (별칭 4개 추가·글래드 여의도 신규 등록, 못 찾음 0건)
- **2026-11-25 · Pickle · 신한 Titanium · AMEX Gold·PLATINUM ELITE·The Platinum 안내장**
  - 사유: 신한 카드 상세 8장을 확인했지만 해당 등급 안내장이 없음. 신한 AMEX는 PLATINUM·PLATINUM ELITE 공통 안내장 1종(유형1 클래식+급)만 운영
  - 해결 방법: 없는 안내장이므로 다시 찾지 말 것 — 대기열 key는 내리거나 valet-only로 두고 다른 등급으로 넘어가기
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
- **- · Pickle · C2 신한카드 The CLASSIC+**
  - 사유: 상품설명서 정리본의 전월실적이 0(무실적)인데 카드 DB 값이 null이었음
  - 해결 방법: verified-card-rules에 minimumSpend 0 기록(완료)
  - 참고: PR #685
- **- · Pickle · the OPUS blue(woori-500049) 상품설명서(2026.10.30)**
  - 사유: RAONKUPLOAD 전송 창(38%)까지만 뜨고 downloads/에 파일이 저장되지 않음(카드의정석2는 1~2분 뒤 저장됨)
  - 해결 방법: 다운로드 클릭 후 전송이 끝날 때까지 기다렸다가(다른 카드 팝업을 열어 페이지 이벤트를 발생시키면 저장됨) 파일 확인, 안 되면 다시 클릭
  - 참고: PR #487
- **- · Pickle · 수협 보탬e·국고보조금(e나라도움)·국민행복카드**
  - 사유: 지방/국고 보조금·국가바우처 전용 카드로 카드사 자체 혜택 표가 없음
  - 해결 방법: 수집 대상에서 제외(대기열에 남겨 두되 혜택 표 확인 시에만 담기)
  - 참고: 2026-11-30 정리본 PR — e나라도움·보탬e는 페이지에 부가서비스 없음 명문 확인, 국민행복 신용/체크는 상세혜택 탭 A/B/C 혜택표를 수집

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
