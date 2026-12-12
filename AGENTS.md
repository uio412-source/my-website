Warning: truncated output (original token count: 16480)
Total output lines: 201

# AI 작업 지침 (Claude · ChatGPT · Gemini 공통)

이 저장소를 수정하는 모든 AI 도구와 사람은 아래 규칙을 따릅니다.

## 프로젝트 개요
- **Mr. Stocks**: 줍줍 지표 차트와 관심종목 시세을 보여 주는 **정적 웹사이트**입니다. 빌드 도구나 프레임워크 없이 HTML, CSS, JS만 씁니다.
- 모바일 우선입니다. 폭 720px 이하에서는 위 메뉴 대신 하단 탭바가 나옵니다. 메뉴는 **마켓뷰 · 관심종목 & 뉴스 · 분배금 계산 · 자동매매** 네 가지입니다(2026-11-28 HJ 요청으로 이름 변경, 파일은 그대로 `ungjup.html`·`holdings.html`·`dividend.html`. 2026-12-06 HJ 지시로 AI 트레이딩 메뉴를 뺐고, 2026-12-12 자동매매(`autotrade.html`)를 넣었습니다. 예전 주소 `ai-trading.html`은 자동매매로 넘어갑니다).
- **명언 배너**: Mr. Stocks 차트 페이지(`ungjup.html`) 맨 위 `<div id="qroll">`에만 '공포에 사라' 취지의 투자자 명언이 7초마다 바뀝니다(`assets/js/quotes.js`의 `QUOTES`, 스타일은 `style.css`의 `.qroll`). 마우스를 올리거나 키보드 포커스면 멈추고, 누르면 다음. 명언은 출처(주주서한·인터뷰·책)를 `src`에 적고, 출처가 확인 안 된 말은 `by`에 '…의 말로 알려짐', `src`에 '출처 확인 안 됨'으로 적습니다. 명언마다 말한 사람의 사진을 `img`에 적으면 배너 왼쪽에 원형 사진으로 함께 나오고(사진이 없거나 못 불러오면 글자만), 사진은 `assets/img/quotes/`에 두며 출처·라이선스는 같은 폴더의 `CREDITS.md`에 적습니다.
- **Mr.Cards & Pay**(옛 이름 Mr. Cards·페이모먼트): 같은 저장소의 `paymorevent/` 폴더에 있는 카드 혜택 사이트로 `/my-website/paymorevent/`에 배포됩니다. 메뉴는 **카드상품 검색 · 발급이벤트 · 카드사 이벤트 · 내 혜택** 네 가지입니다(호텔 기능은 제거, 주소 `#cards`·`#cashback`·`#events`·`#mine`). React·Vite로 빌드하며(`npm ci`, `npm run build`), 링크·이미지 경로는 `lib/site-path.ts`의 함수를 씁니다. 헤더·하단 탭바·글꼴·색은 Mr. Stocks와 같게 `paymorevent/app/mr-cards.css`와 `components/customer-shell.tsx`에서 맞춥니다.
  - **화면**(2026-11 개편): 목록 `components/catalog.tsx`(카드상품 검색·발급이벤트·카드사 이벤트), 상세 `pages/card-detail.tsx`(표준 양식: 머리(큰 카드 이미지·카드사·이름) → 기본 정보 표(종류·연회비·전월실적·최고 피킹률) → 혜택 격자 표(카드사 상품설명서처럼 `구분 | 적용처 | 혜택 | 한도·조건`, 묶음은 가로 머리줄, '통합' 한도는 세로로 합친 칸, 기본 정보와 같은 전월실적은 칸마다 되풀이하지 않음. 한 줄은 `mc-text.ts`의 `benefitRow`) → 피킹률 표 → 결제별 인정 표 → 이벤트 표 → 원문(접힘, 띄어쓰기·문장부호만 다르거나 다른 줄에 통째로 들어 있는 같은 안내는 `lib/customer-copy.ts`의 `uniqueLines`로 하나만). 모든 정보는 같은 표 모양 `.cd-t`로만 보여 주고 설명 문단·카드 소개 문구(DB `description`)는 쓰지 않습니다. 이름 앞 카드사명은 빼고 위에 따로 표시)·`pages/event-detail.tsx`(카드 상세와 같은 머리 + 정보 표 + 참여 조건 번호 목록, 기간만 되풀이하는 조건 줄은 뺌), 공통 조각 `components/mc-ui.tsx`(필터 `Chips`는 줄마다 왼쪽에 이름이 붙고, `issuers`면 카드사 타일 칩), 스타일 `app/mc.css` 하나. 카드상품 검색의 혜택 태그는 여러 개 고를 수 있습니다(고른 태그를 **모두** 만족하는 카드만, 고른 칩은 ✓ 표시, 다시 누르면 해제, '전체'는 모두 해제). 상품권·관리비·국세·지방세·호텔 등급을 여러 개 고르면 카드 줄의 이유도 태그마다 한 줄씩 붙습니다. 목록 혜택 칩은 상세 혜택 표와 같은 말(`highlights` → `benefitRow`의 '구분 값')을 씁니다. 공무원·교육청·국민행복·법인·학생증처럼 가입 대상이 정해진 카드는 `mc-text.ts`의 `RESTRICTED`로 추천순에서 아래로 내리고 '가입 대상 제한'을 붙입니다. DB 원문을 화면용으로 거르는 규칙(혜택이 아닌 안내 항목 숨김, 빈 값 "확인 중" 표시 안 함, 이벤트 요약 문구)과 검색(여러 단어·초성·동의어·이름 우선 점수)은 `lib/mc-text.ts`에 있습니다.
  - **상품설명서 정리본**(2026-11-27, `scripts/card-terms.mjs` · `lib/card-terms.ts`): 배포 때 `inbox.py merge`가 만든 `data/card-terms.json`(커밋 안 함)을 `publish-detail-pages.mjs`가 카드 상세 JSON의 `terms`로 붙입니다(카드 DB와 이름·신용/체크가 같을 때만, 목록·피킹률은 아직 카드 DB). 상세의 전월실적·실적/혜택 제외·상품설명서 링크는 정리본 우선(카드 전월실적 0은 카드 DB 혜택에 실적 조건이 없을 때만), 혜택 표는 `terms.table`(카드 DB 혜택을 60% 넘게 담았거나 두 배 넘게 자세함)일 때만 정리본으로 그리고(통합 한도 `shared`는 세로로 합친 칸, 실적 구간 한도 줄, 긴 조건은 원문 '혜택 조건'), 바닥 출처를 '카드사 상품설명서 · 기준일'로.
  - **상품설명서 정리본 정밀 칸**(2026-12-11, HJ 요청 · 규칙서 `docs/data-update.md` 7장 '정밀 칸 작성 예시와 지킬 것'): 계산기가 카드 전체 순위를 내도록 혜택 줄마다 건당 한도 `perPaymentCap`·1회 이용금액 한도 `perPaymentSpendCap`·건당 최소 결제 `minPayment`·횟수 `countLimit`/`countScope`·연 한도 `annualCap`·가맹점 `merchants`, 카드마다 실적 포함/제외·혜택 포함/제외·바우처 `vouchers`·근거 `sources`·같은 상품 묶음 `variantGroup`·미확인 `unverified`를 적습니다. 지킬 것: 원문 혜택 개수와 맞추기, 한 영역은 한 줄(줄을 나누면 영역 한도가 중복으로 더해짐), 건당 정액은 `tiers.cap`이 아니라 `perPaymentCap`+월 횟수, 횟수만 통합이면 `shared`+`sharedCap`. Claude가 이 칸이나 뜻을 바꾸면 같은 PR에서 7장과 이 줄을 함께 고칩니다(Pickle이 7장대로 수집). **출처 표시**(2026-12-11 HJ): 카드 상세 머리에 '상품설명서 원본 확인'(드라이브 원본, `sources.fileId` 또는 `data/guide-archive.json`) / '공식 페이지 기준'(원본 없이 공식 페이지만, `url`·`collectedAt` 필수)과 확인일을 작은 글씨로 보여 줍니다(`scripts/card-terms.mjs` `dataSource`, 7장 '출처 표시').
  - **광고성 이벤트는 안 보임**(`lib/ad-events.ts`의 `isAd`, 제목 기준): 보험 가입·보험료 조회·보장분석 상담, 대출·리볼빙·분할납부·할부금융·투자·연금 등 금융상품, 통신·인터넷·멤버십·구독 가입·상담·견적·대리점, 여행사 패키지(하나투어·모두투어 …)·해외직구 쿠폰(알리·테무)·가전·교육 제휴, 홍보·정보성 글(MD 추천·라방·기부·운세·마케팅 수신 동의 …). `pages/main.tsx`가 이벤트를 받자마자 빼서 목록·상세·내 카드·비교 어디에도 안 나옵니다. 보험료·요금 **자동납부·자동이체**와 카드 자체 **무료 보험**은 남깁니다. Mr. Travel 혜택·여행준비도 같은 규칙(`tools/travel/ads.py`, 바꾸면 둘 다)으로 뺍니다.
  - **카드사 이벤트**(2026-11-24 개편, `lib/event-view.ts` · `components/event-row.tsx`): 카드사 목록에서 제목·기간만 긁어 온 이벤트가 많아서, 제목(없으면 요약)에서 **혜택**(`eventValue`: '최대 3만원 캐시백'·'10% 즉시할인'·'무이자 최대 6개월'·'1+1'·'추첨 경품', 금액은 원·$·엔·위안·동 환산해 정렬, '10만 돌파'·'5만 명'처럼 혜택이 아닌 숫자는 안 읽음. 2026-12-05부터 추첨·찬스·순위 경품 금액('100만원 찬스'·'최대 100만원 행운'·'추첨 20만원'·'상위 10명 최대 50만원')은 확실히 받는 금액 뒤로 — 추첨뿐이면 '추첨 최대 N원'으로 보이고 혜택 큰 순에서는 금액으로 세지 않으며, 제목 금액이 요약에서 추첨이면 '최대 3만원 캐시백 · 추첨 최대 20만원'. '7,900원에'·'이용권 15,600원' 같은 내는 가격은 'N원에 이용', '12만원 쓰면'·'30만·70만원 이상' 같은 조건 금액은 안 읽음. 고치면 `cd paymorevent && node --test scripts/event-view.test.mjs`), **분야**(`FIELDS`: 쇼핑·해외·여행·외식·카페·생활·납부·교통·차·문화·레저·페이·포인트·무이자 할부·기타, 키워드는 `FIELD_RX`), **가맹점**(`MERCHANTS`), 응모 여부·대상 카드(모르면 `null`)를 뽑습니다. 광고 문구·카드사 자기 이름·HTML 엔티티는 `cleanTitle`이 지웁니다.
    - 목록 한 줄: 이름(제목에서 혜택을 뗀 나머지, `eventName`이 혜택 앞뒤 찌꺼기('상당'·'(CNY)'·'결제일 할인받아요'·'까지')와 범위 앞 숫자('2~4개월'의 '2~')도 같이 뗌. 숫자 사이 '~'는 범위라 `cleanTitle`이 남김) → 혜택(빨강) → 카드사·분야·응모·대상·결제 경로 → D-day. 혜택을 떼어 내지 못한 제목은 제목 안의 숫자 부분만 강조(같은 말을 두 줄로 쓰지 않음). 마감순일 때는 '3일 안·일주일 안·한 달 안·한 달 넘게'로 묶고, 혜택 큰 순은 금액 → % → 나머지 순. 같은 카드사·제목·마감일 중복은 하나만.
    - 상세: 이름 → 혜택(크게) → 기간·참여·대상 표(모르는 값은 '카드사 안내 확인'으로, 단정하지 않음) → 받는 조건(카드사 상세·수집기가 정리한 이벤트만) → 대상 카드 → **같은 가맹점의 다른 카드사 이벤트**(혜택 큰 순) → 같은 카드사의 같은 분야 이벤트. 제목·기간만 아는 이벤트는 그렇다고 한 줄 알림.
    - 맨 위 확인일은 카드사마다 달라서 가장 오래된 날~최근 날로 한 줄에 보여 줍니다(2주 넘은 카드사가 있으면 '일부는 2주 넘게 지난 정보'). 목록·상세 아래 안내도 한 줄씩만.
  - **발급 지원금 비교**(발급이벤트 화면의 첫 탭, 2026-11-28, `components/issuance.tsx` · `lib/issuance-events.ts` · `data/issuance-events.json`): 네이버페이(`card.pay.naver.com`)·카카오페이 카드연구소(`card-hub.kakaopay.com`)·아정당(`www.ajd.co.kr/card`)·뽐뿌(카드업체 게시판)에서 모은 발급 지원금/캐시백 이벤트를 표로 보여 주고, 브라우저에 저장한 **카드사별 내 상태**로 참여 가능 여부를 판정합니다.
    - 수집: `python3 tools/data/fetch_issuance_events.py`(출처별 `--only`, `--limit`, `--dry-run`). 결과는 `paymorevent/data/issuance-events.json` 하나에 담고, 이 파일은 스크립트가 만듭니다(손으로 고치지 마세요). 매월 1일 09:00 예약 작업 '🎁 월간 발급 이벤트 업데이트'가 이 스크립트를 돌립니다.
    - 이벤트 항목: `issuer` · `cardName` · `source`(네이버페이/카카오페이/아정당/뽐뿌) · `title` · `benefitText`·`benefitAmount` · `spendCondition` · `noPaymentMonths`(직전 N개월 무실적) · `noRewardMonths`(N개월 내 이벤트 혜택 수령 제한) · `excludeCanceledMonths`(탈회 N개월 제한) · `allowExistingHolder`(`false` 신규만 / `true` 보유자도 가능 / `'target_card_only'` 대상 카드만 이력 없으면 가능) · `eligibilityRuleText`(원문 조건 문장) · `period`(`startsAt`·`endsAt`) · `url`. 원문에서 읽지 못한 값은 `null`로 두고 **추측해 채우지 않습니다**(화면은 '조건 미확인'으로 표시).
    - 판정(`judge`): 카드사별 ① 마지막 결제일(또는 '결제 이력 없음') ② 보유 상태(미보유/보유 중/탈회+탈회일) ③ 최근 이벤트 혜택 수령일(또는 '수령 이력 없음') ④ '대상 카드로는 결제한 적 없음' 체크를 이벤트 조건과 견줘 ✅ 참여 가능 / ⚠️ 대상 카드 미사용 시 가능 / ⏳ N일 뒤 가능(가능 예정일) / ❌ 조건 미충족(사유) / ⚪ 정보 미입력·조건 미확인을 냅니다. 결제일·탈회일·수령일에서 풀리는 날을 계산해 가장 늦은 날이 이벤트 종료일을 넘으면 ❌ '이벤트 종료 전 불가'입니다.
    - 입력값은 브라우저 `mrcards.issuance.profiles`에만 저장합니다(서버로 보내지 않음). BC바로·농협·국민 표기는 `issuerKey`로 한 카드사로 묶습니다.
    - 뽐뿌는 서버가 스크립트 요청을 403으로 막습니다. 그래서 스크립트는 `--ppomppu-file <목록 JSON>`(브라우저로 카드업체 목록을 읽어 `[{"title","url","date"}]`로 저장한 파일)을 받고, 없거나 실패하면 지난 수집의 뽐뿌 항목을 그대로 둡니다. 뽐뿌 업체글은 금액·조건이 이미지·쪽지라 `benefitAmount`가 비고 '업체 문의'로 표시됩니다.
  - **내 혜택**(메뉴 이름, 화면 제목은 '내 카드 이벤트 모아보기', 2026-11-25, `#mine`, `components/mine.tsx` · `lib/my-benefits.ts`): 가진 카드를 등록하면(브라우저 `mrcards.mine`, 최대 12장, `lib/my-cards.ts`의 `toggleMine`) 그 카드로 지금 받을 수 있는 카드사 이벤트(`kind: 'card'`, 발급 이벤트는 이미 가진 카드라 뺌)를 **카드별로 묶어** 보여 줍니다. 등록은 맨 위 카드 찾기(영어 카드명은 `mc-text.ts`의 `koReading`으로 한글 읽기도 검색: '딥드림' → Deep Dream, '케이패스' → K-패스, 초성 가능, 끝의 '카드'는 무시, 같은 상품의 다른 이름도 찾음, 전체 카드 목록을 받은 뒤에 찾음) 또는 카드 상세의 `+ 내 카드` 버튼(같은 상품의 다른 변형이 등록돼 있으면 등록된 것으로 봄).
    - 판정(`myEvents`): 광고성(`isAd`)과 **새로 발급·첫 이용 회원 대상 홍보**(`isIssuePromo`: 연회비 캐시백·면제, 출시 기념, '한번 써보세요', 카드 신청하고 …)는 뺍니다(이미 가진 카드라 해당 없음). **대상 확인** = 같은 상품의 브랜드·디자인 변형까지 넣어 `offerApplies`가 참(대상 카드로 적힘·카드사 전체 대상). **확인 필요** = 같은 카드사 이벤트인데 공지에 대상 카드가 안 적힘(`cardTarget`·`cardIds`·`cardNames` 모두 없음). 이 중 문구로 빠지는 건 `textExcludes`가 뺍니다: 체크카드는 '체크…제외' 목록·'개인 신용카드'만 적힘·무이자 할부·제목의 신용카드 전용, 신용카드는 '신용…제외'·제목의 체크카드 전용, 브랜드를 아는 카드는 제목에 다른 브랜드(Visa·Mastercard·아멕스·유니온페이·JCB)만 있으면. 다른 카드 전용 이벤트는 안 보임. 같은 카드사·제목·마감일은 하나만(대상 확인 쪽을 남김).
    - 화면: 카드 찾기 → 카드마다 묶음(카드 이미지·이름·이벤트 수·7일 안 마감 수, 오른쪽 +/− 단추로 접고 펼침, 펼친 카드는 브라우저 `mrcards.mine.open`에 기억) → 펼치면 이벤트 줄(분야 아이콘 · 이름 · 혜택 · D-day, 대상 카드로 적힌 이벤트는 위로 올리고 '내 카드' 표시, 6건 뒤 '더 보기') → 카드 상세·발레파킹 N곳·빼기. 통계·필터·설명 문단은 두지 않습니다(텍스트 최소). 카드가 없으면 한 줄 안내 + 카드 찾기.
  - **카드 화면 보강**(2026-11-21):
    - 상세 머리: 발급 캐시백 배지(진행 중 최대 금액·D-day) · 월 최대 혜택 배지, 버튼 `카드사에서 신청 · 상품설명서 · 비교 담기 · 공유`. 기본 정보 표에 '월 최대 혜택' 줄. 휴대폰 폭(520px 이하)에서는 혜택 표를 3칸(구분+적용처 작은 글씨 | 혜택 | 한도·조건)으로 그립니다.
    - **내 지출로 계산**(피킹률 표 아래, `lib/card-value.ts`의 `benefitAt`): 한 달 지출(30·50·100·150·200만원·직접 입력)을 고르면 한 달·1년 혜택, 연회비, 1년 남는 돈. 그 금액 안에서 채울 수 있는 가장 큰 피킹률 구간 또는 국내 기본율 × 지출(실적 조건·월 한도 지킴) 중 큰 값.
    - **카드 상세 조작**: 상단에는 DB에 기록된 발급 브랜드 배지, 하단에는 링크 복사와 기기 공유 메뉴(카카오톡 선택)를 둡니다. 발급 종료가 확인된 상품은 상단에 `단종(YY.MM.DD)` 또는 날짜 미확인 시 `단종`으로 표시하고, 종료일이 미래면 예정으로 구분합니다.
    - **카드 비교**(`components/compare.tsx`): 목록 줄·상세의 `+ 비교`로 최대 3장 담고, 화면 아래 비교함에서 표로 비교(연회비·전월실적·피킹률·주요 혜택·상품권/관리비/세금·호텔 등급·발레·이벤트). 비교함은 브라우저 `mrcards.compare`에만 저장(`lib/my-cards.ts`, 내 혜택의 `mrcards.mine`도 같은 곳).
    - 목록 줄은 이름 링크가 줄 전체를 덮는 구조(`.mc-stretch`)라 줄 안에 버튼을 둘 수 있습니다. 세로 카드 이미지는 `CardArt`가 가로로 눕혀 보여 줍니다. 목록·비교의 전월실적은 `spendShort`(혜택별 실적 중 가장 작은 값, 상세와 같은 기준)로 씁니다.
  - **카드 계산기 계산 원칙(2026-12-06, `lib/spend-engine.ts` · `components/calc.tsx`)**: 결제 계산·월 소비 조합은 **검증된 배분 계획(`spendingPlans.verified`)·영역 요율(`rewardRates.verified`)만**으로 계산합니다. 혜택 표(`benefits`)의 원문을 정규식으로 긁어 혜택 금액에 더하지 마세요(12-05 '키스해링 체크카드'가 한도 없는 10%로 1위가 된 원인). `benefits`는 배분 계획 규칙의 적용 조건(시간대·요일)을 확인할 때만 읽습니다.
    - **한도 미상 차단**: 월 한도가 없으면 원문 '한도 없음'이 확인된 규칙만 무제한으로 계산하고, 실적 구간 상한(`maxSpend`)이 있으면 그 금액×요율을 한도로 씁니다. 둘 다 없으면 계산에서 뺍니다. 영역 요율은 2% 이하 기본 적립만 한도 없이 인정합니다.
    - **실적 구간(A9)**: 단건 결제는 카드의 가장 낮은 실적 구간을 가정하고(최고 구간 한도를 붙이지 않음), 월 조합은 그 카드에 배분한 금액이 속한 구간의 규칙만 씁니다. 그룹 한도(`groups[].cap`)와 카드 통합 한도는 합계 상한으로 겁니다.
    - **1회·하루 한도**: '1회/건당 최대 N원'·'일 N원'은 한 건 결제의 혜택 상한으로만 걸고(A15의 '건당 N원 이상'은 최소 결제 조건이라 읽지 않음), 월 합계에는 걸지 않습니다.
    - **분리**: 특정 가맹점·브랜드(이마트·스타벅스·라이온즈 입장권·라온즈파크 식음매장 등)와 시간대·요일 조건(오전 5~9시 등) 혜택은 업종 일반 순위·조합에서 빼고 `rankExcluded`로 '특정 가맹점·조건부 혜택'에 따로 보여 줍니다. A10(공통 제휴)·A11(연 1~2회 부가혜택)도 계산에서 뺍니다.
    - 고치면 `cd paymorevent && node --test scripts/spend-engine.test.mjs` (실제 `dist/card-list.json`으로 키스해링 체크·미미카드·삼성라이온즈카드·뱅크샐러드 빨대카드 회귀 검사 — 빌드 뒤 실행).
  - **다크 모드**: Mr. Stocks와 같은 `theme` 저장값을 같이 씁니다(한쪽에서 바꾸면 다른 쪽도 같음). 색은 `app/mr-cards.css`의 `--mc-*` 변수만 쓰고(`app/mc.css`에 색 값을 직접 쓰지 마세요), 다크 값은 `scripts/dark-theme.mjs`의 `tokens`에서 `app/mr-cards-dark.css`로 생성합니다. 변수를 추가·변경했다면 `paymorevent/`에서 `npm run theme`을 실행해 함께 커밋하세요.
  - **첫 화면 속도**: `pages/main.tsx`는 화면(목록·카드 상세·이벤트 상세)과 큰 데이터(`data/events.json`, `data/home-cards.json`)를 `import()`로 나눠 받습니다. 이 파일들을 다시 맨 위 `import`로 불러오지 마세요(첫 화면 JS가 다시 2.5MB가 됩니다).
  - **ピ킹률**(`lib/catalog-model.ts`의 `pickingOptions`): 놀이공원·스포츠 경기·골프·호텔 예약사이트처럼 이용률 낮은 혜택은 `NICHE_PICKING`으로 빼고, 구독·멤버십은 월 3만원까지만 쓴다고 봅니다. 할인받은 결제가 전월실적에서 빠지는 카드는 그 결제를 실적 밖에서 더 쓴다고 보고 분모에 더합니다. 손으로 검수한 수정(한도·통합한도·실적 제외)은 `data/picking-review.json`에 이유와 함께 적으면 빌드 때 덮어씁니다.
  - **정액·입장형 혜택 제외(2026-12-01 Ahn 결정)**: 아웃백·VIPS 등 패밀리레스토랑, 영화관, 놀이공원·아쿠아리움·전시 입장, 무료·동반·연 n회·쿠폰형 건당 정액(비율 무관), 쿠폰으로 주는 % 할인(e쿠폰 등)·원문 '현장할인' 혜택(2026-12-01 17:01)·면세점 할인(적용처가 면세점뿐인 줄, 2026-12-01 17:12 전 카드사)·호텔 식음료·호텔 객실 할인(2026-12-11)은 혜택 표에는 그대로 두고 피킹률에서만 뺍니다(`pickingExclusion()` ↔ `picking_audit.py` `picking_exclusion()`, 기준표는 `docs/data-update.md` 14장). 수집 때는 원문대로 적고, 판정이 틀린 줄만 `pickingExclude`로 고칩니다. 라벨은 '외식'인데 적용처가 아웃백·빕스뿐인 줄도 빼며, 검사 A8이 0건이어야 합니다.
  - **연 1~2회 부가 혜택 제외(2026-12-01 Ahn 결정)**: 1년에 한두 번만 주는 혜택(생일·기념일 이벤트, 연간 바우처·기프트·캐시백, 연 1~2회 라운지·무료입장·할인)은 **월간 피킹률이 아닙니다**. 혜택 표에는 그대로 두고 계산에서만 뺍니다(`catalog-model.ts` `ANNUAL_ONLY` ↔ `picking_audit.py` `ANNUAL_ONLY`, '연 1회'만 아니라 '년 1회'·'매년 1회'·'연간 2회'·'연 1~2회'·'반기 1회' 표기를 모두 봅니다. 자동납부 영역이어도 뺍니다). 두 변환기(`terms_to_plans.py`·`terms_to_rules.py`)는 이런 줄을 계획에 옮기지 않고, 전수 검사 **A11**이 '연 1~2회 부가 혜택이 계산에 남은 카드'를 보여 줍니다 — 0건이어야 합니다. 기준표·사례(`ibk-756118` AK IBK)는 `docs/data-update.md` 14장.
  - **둘째 달 기준(2026-12-01 08:17 Ahn 결정)**: 항공 마일리지 적립은 예외로 카드마다 원문대로(정리본 `spendExclusions`에 적립·마일리지가 적힌 카드만 실적에서 뺌, 2026-12-11 HJ, `terms_to_plans.py` `MILE_SPEND_EXCLUDED`). 그 밖의 혜택받은 결제는 전월실적에서 빠지는 것이 기본이라 피킹률은 `혜택 ÷ (실적 + 할인 대상 결제)`입니다(40만 실적·5%·2만 한도 → 80만에 2만 = 2.5%). 원문에 '할인분도 실적 포함'이 있을 때만 `picking-review.json` `benefitSpendIncluded`(근거 필수). 렌탈·통신 등 자동납부 정액도 청구액을 실적과 같은 금액으로 봅니다(원문 최소 청구액이 있으면 `benefitSpend`, 08:38 결정). 요율 1·월 한도로 적은 자동납부 정액 `rewardRates` 줄도 '실적 + 실적'으로 나눕니다(2026-12-11). 기준은 `docs/data-update.md` 14장.
  - **혜택 표 → 배분 계획 자동 변환**(`tools/data/terms_to_plans.py`, 2026-11-30): 월 한도·실적 구간·통합 한도·건당 조건이 있는 카드는 이 스크립트가 `terms-plans.json.gz`로 옮깁니다(빌드 때 손 검수 계획이 없는 카드에만 적용, `scripts/verified-card-rules.mjs`). 변환 뒤에는 `python3 tools/data/picking_audit.py`로 A2·A4·C1·C2가 0인지 확인하고, 5% 초과(A3)는 계획의 한도 근거를 함께 봅니다. 항공 마일리지는 **대한항공 스카이패스 1마일 20원·아시아나클럽 1마일 15원·싱가포르항공 크리스플라이어 1마일 18원**(다른 항공사는 HJ 지시로 널리 인용되는 평가값의 가운데 값, 출처는 규칙서 14장)으로 비율로 바꾸고(대한항공·아시아나 택1 줄은 스카이패스 기준, 마일 한도도 원으로, 2026-12-11 HJ 결정, 계획 가정 줄에 표시, 값은 `MILE_WON`. 값 칸이 `1마일`뿐이면 같은 줄에 적힌 기준 금액(`1,000원당`)을 쓰고, `1 HANA Mile = 11원`처럼 원문에 원 가치가 적힌 자체 마일은 그 값으로), 이용료를 내는 부가 적립 서비스(`PAID_ADDON`)·값을 정하지 않은 마일리지·`최대 N원`(비율 없음)·`연 1회`(그 밖의 연·년·매년·연간 n회)·`택1` 줄은 옮기지 않고 계획 `notes`에 이유를 적습니다. **주유 `리터당 N원`(숫자 하나, 원·하나머니)은 휘발유 리터당 2,000원으로 가정해 비율로 바꿉니다(리터당 60원 = 3%, 2026-12-11 HJ 결정).** `2만원당 200하나머니`·`1만원당 1,500원`·`1,000원당 12P`·`리터당 60포인트` 같은 적립 단위 표기는 **1점 1원이 원문(같은 줄·같은 카드의 `1P=1원`)이나 하나머니·포인트리·마이신한포인트·L.POINT 이름으로 확인될 때만** 비율로 바꾸고(`unit_to_won`, 본보이·힐튼·M포인트 등 근거 없는 포인트는 그대로 뺌), `월 n회`만 있는 줄은 'N원 결제 n번'으로 한도를 잡습니다(2026-12-11, 규칙서 14장 '적립 단위 표기'). 한도는 `cap`(5만원 이상이면 결제금액 한도로 보고 × 요율), '월 N리터'(N × 2,000원 결제·N × 리터당 금액 한도), '1회 주유금액 10만원 · 월 2회'(10만원 × 2회 결제), '월 이용금액 20만원까지' 중 있는 것으로 정하고, 아무 근거도 없고 '한도 없음'도 없으면 옮기지 않습니다. 계획 `notes`에 "주유 리터당 할인은 휘발유 리터당 2,000원으로 가정"이 붙습니다. 리터당 `최대 N원`·`N~M원`·유종별 금액·포인트는 아직 옮기지 않습니다. `1회 이용금액 2만원 한도`처럼 **건(capScope 건) 한도로 적힌 '1회 N원'은 할인액이 아니라 결제금액 한도**라서 비율을 곱해 건당 할인액으로 바꿉니다(10%×2만원=2,000원). '이용금액 1,500원 미만 절사'·'최소 결제 금액은 10만원 이상'처럼 금액 뒤에 미만·이상이 붙은 말은 결제금액 한도로 읽지 않습니다(`picking_audit.py` `USAGE_LIMIT_PATTERNS`, 2026-12-11). **월 한도 없이 연간 금액 한도만 있는 줄(`할인금액 연 100만원 한도`·`annualCap`)은 월 혜택이 아니라 옮기지 않고, 괄호 속 법인 한도는 읽지 않으며, 가족카드 회원 전용 줄은 빼고 `notes`에 적습니다(2026-12-11).** **월 한도 없이 '월 2회'처럼 횟수만 제한된 줄과 월 한도가 있다는데 금액을 못 읽은 줄('상세 한도는 상품설명서 기준')은 한도 없는 요율로 옮기지 않습니다(2026-12-11 전수검사).** 한도 칸이 비어 있지 않아도 조건·한도에 실적·한도를 '상품설명서 기준(참조·확인)'으로만 적은 줄은 무실적·무한도로 읽지 않고 계획에서 빼고 `notes`에 적습니다(`UNSTATED_TERMS`). 횟수 줄은 '1회 이용금액 상한 × 요율 × 횟수'(없으면 '건당 최소 결제 × 횟수')를 월 한도로 쓰고, 둘 다 없으면 계획에서 빼고 `notes`에 적습니다. '한도 없음'·'제한 없음'이 적힌 줄만 한도 없이 옮깁니다. 기본 줄만 무실적이고 영역 혜택에 실적 조건이 있는 카드는 카드 `minimumSpend`에 그 조건 금액을 적고 기본 줄만 `minimumSpend: 0`으로 둡니다(카드 값이 0이면 변환을 건너뜀). `spendBasis`의 '교통카드는 전전월 이용분' 안내는 전월 실적으로 봅니다(`qualification_period.py` `two_month_lag`, 2026-12-11). **건당 한도(`capScope: "건"`)는 한 번만 받는 한도가 아닙니다(2026-12-11 HJ 결정).** 전월실적 안에서 결제를 나눠 건당 한도를 여러 번 다 받는다고 보고 계산합니다: '월 n회'가 있으면 `건당 한도 × n`, '1일 n회'만 있으면 `× n × 30일`, '월 N원' 한도가 있으면 그 금액까지, 둘 다 없으면 한도 없이(예산 안에서) 계산합니다. 단, 5% 초과 줄은 월 한도 근거가 없으면 예전처럼 1회만 셉니다. '1일 1회'만 있는 줄의 혜택 결제 상한(`maxSpend`)도 1회가 아니라 30회로 봅니다.
  - **피킹률·혜택 데이터 작성 규칙 (2026-11-28, 모든 에이전트 공통)**: 카드 한 장의 숫자가 틀리면 사이트 전체의 신뢰가 깨집니다. 아래 여섯 가지를 어기는 데이터는 넣지 마세요.
    1. **실적 조건의 영역과 혜택의 영역을 구분합니다.** `minimumSpend`는 그 요율을 받는 영역의 실적입니다. 조건이 다른 영역(예: "국내 전월실적 100만원 초과 시 해외 4%")이면 `minimumSpendArea: '국내'`와 그 실적에 붙는 기본 적립 `minimumSpendAreaRewardUnits`(예: 1.2)를 적습니다. 그러면 계산은 "국내 실적 100만원 + 같은 금액을 해외에" 기준이 되고, 국내 실적에 붙는 기본 적립도 함께 더합니다. **국내 실적 조건을 해외 결제로 채운 것으로 계산하면 안 됩니다**(클래시 트래블카드가 5.25%로 보이던 원인).
    2. **해외 결제 수수료 면제(`feeWaiver`)는 적립률에 섞지 않습니다.** `rewardUnits`는 표에 적힌 적립·할인률만, 면제는 `feeWaiver`(rate·minimumSpend·공식 원문 URL·note)로 적습니다. 계산은 `verified`이고 `feeWaiver.minimumSpend <= 요율 minimumSpend`일 때만 면제를 더하며, 화면 가정 줄에 "동일 결제 수수료 면제 1.25% 포함"과 원문이 나옵니다. 확인하지 못한(`verified` 아님) 면제는 더하지 않습니다. 이때 `rewardComponentsPending: false`(예: terms-plans 검수 완료)면 면제를 뺀 피킹률을 내고 가정 줄에 "아직 확인하지 못한 수수료 혜택은 계산에서 뺐어요"를 붙이며, 값이 없거나 `true`면 피킹률을 비웁니다. 목록과 상세가 같은 규칙을 씁니다(2026-12-11).
    3. **`rewardRates`를 일부만 넣고 `rewardModelComplete`를 빼지 않습니다.** 한도가 걸린 요율이 있는데 완성 표시가 없으면 `pickingOptions`가 피킹률을 비우거나(안전) 낮은 기본률만 내보냅니다. 모델을 다 채웠으면 `rewardModelComplete: true`, 아직이면 `rewardCoveragePending: true` + `rewardCoverageNote`로 이유를 적습니다.
    4. **통합 한도(`shared`)를 영역별로 더하지 않습니다.** "생활 통합 월 1만원"을 영역 4개에 각각 적용해 4배로 세는 것이 대표적 사고입니다. 통합 한도·영역 한도·실적 제외는 `data/picking-review.json`의 `plans`(groups·rules)로 배분하고, `tools/data/terms_to_rules.py`는 통합 한도·건당/횟수 제한이 있는 카드를 자동 변환에서 뻡니다.
    5. **5%를 넘는 피킹률은 한도·근거가 있을 때만.** 한도 없는 5% 초과, 캡을 다 채우는 비현실적 가정은 넣지 않습니다. 계산 결과가 5%를 넘으면 그 근거(한도·구간·실적 조건)를 `note`·`calculationValidation.evidence`에 적습니다.
    6. **바꾸기 전에 전수 검사를 돌립니다.** `python3 tools/data/picking_audit.py`(화면과 같은 순서로 `verified-card-rules` → `terms-rules` → `picking-review`를 덮어 계산). A1(수수료 면제 합산)·A2(실적 영역 불일치)·A3(5% 초과)에 새 카드가 생겼으면 이유를 적거나 고칩니다. 결과 요약은 `docs/picking-audit.md`, 상세는 같은 명령의 출력입니다.
    7. **'최대 N원'은 가장 높은 실적 구간의 한도입니다.** 실적 구간(tiers)이 있는 혜택은 **구간마다 그 구간의 한도**로 계산합니다. `최대 5만원`을 전월 40만원 구간에 붙이면 5만원÷40만원=12.5%라는 없는 피킹률이 됩니다(2026-12-01 이마트 신한카드 사례). `terms_to_plans.py`·`terms_to_rules.py`가 구간 한도를 먼저 보도록 고쳐 두었으니, 새 변환기를 만들 때도 최고 구간 한도를 최저 구간에 붙이지 마세요. `picking_audit.py`의 **A9**(구간 한도와 시나리오 금액 불일치)와 **A16**(비율 줄의 구간 한도로 만든 '월 N원' 시나리오 — 비율 줄은 배분 계획만 계산, 2026-12-11)이 0건인지 확인하고, 구간 없이 정액 한도만 있는 혜택은 5%를 넘으면 피킹률로 쓰지 않습니다.
    8. **가맹점·카드사 공통 안내는 카드 혜택이 아닙니다.** BC TOP가맹점 최대 10% TOP포인트 적립, 비씨카드 홈페이지 할인쿠폰(국내 면세점 5~15%)처럼 **가맹점·카드사가 회원 전체에게 주는 안내**는 혜택 표·피킹률에 넣지 않습니다(카드가 직접 주는 '전 가맹점 0.1~0.3% TOP포인트'는 넣습니다). `inbox.py merge`가 자동으로 빼고 `picking_audit.py` **A10**이 남은 것을 잡습니다 — A10이 0건인지 확인하세요.
    9. **`capScope: "건"`은 실제 건당 혜택 한도에만 씁니다(2026-12-01 Pickle).** '1회 이용금액 2만원 한도'·'건당 10만원 한도' 같은 **결제금액 한도**는 `cap`이 아니라 `limits`·`conditions`에 적고(10%×2만원이면 `cap` 2,000원), '지난달 이용금액의 5%'처럼 금액이 정해지지 않은 월 한도는 `cap: null`·`capScope: "월"`로 둡니다. 잘못 적으면 화면 한도 칸에 약관에 없는 '건당 N원'이 뜨고 계산도 부풀려집니다. `picking_audit.py` **A15**가 0건인지 확인하세요(기준·사례: `docs/data-update.md` 14장).
  - **혜택 표·결제 판정 표시 규칙 (2026-11-28, 모든 에이전트 공통)**: 데이터가 맞아도 화면에서 읽히지 않으면 틀린 것과 같습니다. 아래 세 가지를 지키고, 고친 뒤에는 `cd paymorevent && node scripts/label-audit.mjs`로 확인하세요(라벨 깨짐·적용처가 문장·추상 문구·`?` 남은 카드 수를 카드별로 보여 줍니다).
    1. **혜택 줄에 추상 문구만 두지 않습니다.** `benefits`든 `card-terms`든 "선택 옵션 대상 업종"·"… 자세히보기"·"대상 업종"처럼 **실제 업종·가맹점이 없는 줄**은 넣지 마세요. 선택형 카드는 옵션별 대상(예: 앤마일리지 국내형 = 백화점·주유·커피·편의점·택시, 각 적립처 이름)과 한도(통합 월 2,000마일)를 줄마다 적습니다. 요약 문구만 있는 항목은 원문(서비스 안내 페이지)을 읽어 채우거나, 못 채우면 넣지 않습니다.
    2. **라벨(구분 칸)이 깨지지 않는지 봅니다.** `mc-text.ts`의 `shortLabel()`이 제목에서 율·금액·동사를 떼어 구분 칸을 만듭니다. `1,000원당 스카이패스 1 마일리지`처럼 **`~원당` 단위**가 앞에 오는 제목은 단위 구간을 통째로 떼도록 고쳐 두었으니(2026-11-28), 새 제목을 넣을 때 "당 스카이패스"·"당 캐쉬백" 같은 조각이 남는지 `label-audit.mjs`로 확인하세요. 혜택 한 줄의 적용처 칸에 혜택 문장이 통째로 들어가면(원문을 문장으로만 적은 카드) `benefits[].detail`을 `적용처 / 혜택 / 조건` 순서로 끊어 적습니다.
    3. **`benefit: allowed`인데 `spend: unknown`(`?`)으로 두지 않습니다.** `paymentEligibility`를 적을 때는 `spendExclusions`(실적 제외)와 `benefitExclusions`(혜택 제외)를 **항목 단위로** 채우고, 그 결과를 `spend`·`benefit`에 반영하세요. **전월 이용금액 조건이 없는 카드(무실적)**는 카드 값·혜택·요율 어디에도 양수 실적이 없으면 `lib/card-themes.ts`의 `spendFreeCard()`가 실적 칸을 ✓(실적을 따지지 않음)로 채웁니다 — 그래도 카드 DB의 `minimumSpend`를 0으로 확인해 두어야(원문 근거) 이 규칙이 적용됩니다. 실적 조건이 있는 카드는 상품설명서의 실적 제외 목록을 읽어 `spend`를 정하고, 확인 전이면 `?`로 두되 `note`에 무엇을 못 봤는지 적습니다.
  - **에이전트 상호 검수(Audit, 2026-11-28)**: ChatGPT·Claude·Pickle은 서로의 데이터를 믿고 덮어쓰지 않고, 아래를 확인한 뒤 자기 기록에 남깁니다.
    - 작업 전: `docs/agent-sync.md`의 잠금·실패 로그와 `data/collect-queue.json`(`todo`)·`data/inbox`의 key·열린 PR을 보고, **다른 에이전트가 방금 올린/머지한 카드**를 같은 값으로 다시 만들지 않습니다.
    - 작업 중: 카드를 고쳤으면 그 카드만 `python3 tools/data/picking_audit.py --card <id>`로 계산을 확인하고, 전수 검사에서 새 A1·A2·A3가 나오지 않았는지 봅니다(모델을 고쳤으면 `docs/picking-audit.md`도 같이 갱신).
    - PR 전: `python3 tools/data/inbox.py validate`(수집 PR), JSON 무결성, `data/terms-rules.json.gz`를 다시 만들었으면 `python3 tools/data/terms_to_rules.py --dry-run`의 숫자를 PR 본문에 적습니다.
    - 기록: `data/agent-notes/<내 파일>.json`의 `runs`에 한 일·검수 결과(`picking`: 검사한 카드 수·새 문제 수), `skipped`에 고치지 못한 카드와 이유를 남기고 `python tools/data/agent_sync.py`로 현황판을 갱신합니다. 다른 에이전트 PR을 검수했으면 `runs`에 `kind: 'audit'`로 그 PR 번호와 결론(통과/지적)을 적습니다.
  - **이렇게 써도 될까?**(`lib/card-themes.ts`의 `PAYMENT_CHECKS`·`paymentCheck`): 관리비·4대보험·국세·지방세·공과금·자동차 구매·상품권·등록금·월세·무이자할부·혜택받은 결제. 상품권·관리비·세금은 저장된 판정을, 나머지는 원문 제외 목록에서 찾습니다(제외 목록 전체를 확인한 카드만 '목록에 없음 = 인정'). 카드 단위 저장 판정(`paymentEligibility`)이 있으면 범위별 규칙(`eligibilityRules`)보다 먼저이고, 규칙은 판정이 '미확인'인 항목만 채웁니다(`paymentVerdict`) — 상품설명서의 계산 예시 문장이 '가능' 규칙으로 파싱돼 하나 CLUB H가 상품권 가능으로 보이던 문제(2026-11-25 수정)를 막기 위한 규칙입니다. 목록의 **쓰임 필터**(`card-themes.ts`의 `useFit`)는 실제로 써서 남는 게 있는 카드만 보여 주고, 카드 줄에 이유를 한 줄로 붙입니다(예: "혜택 O · 기본 1% 적립", "실적 O · 전월 30만원 채우기"):
    - 국세·지방세: 혜택 O + 국내 전 가맹점 기본 적립·할인(`generalReward`)
    - 상품권(상테크)·관리비: 혜택 O + 기본 혜택(관리비는 관리비 전용 할인도), 또는 실적 O + 채울 전월실적·연간 실적 혜택. 가입 대상 제한 카드(`RESTRICTED`)는 뺌. 관리비 전용 할인 → 혜택 O → 실적만 O 순서로 정렬
    - 호텔 등급: 호텔 멤버십 등급을 주는 카드만(`HOTEL_TIERS`, Mr. Hotels `hotels.js`의 `P.*.cards`와 같은 내용이니 같이 고치세요)
    - 혜자카드·교통·쇼핑·커피 필터는 없앴습니다(검색어로는 그대로 찾힘).
  - **카드 브랜드 이름 통일**(`lib/network-brand.ts`): 카드 DB의 `brands`는 카드사 표기 그대로라(제이씨비·유피아이·UPI·Union Pay(K-WORLD)·S&·URS·더블류 …) 앱이 카드를 읽을 때(`pages/data.ts`·`main.tsx`) 결제망 이름 하나로 바꿉니다: Mastercard · Visa · American Express(신한 S& 포함) · JCB(신한 URS·NH 더블류 = JCB 네트워크) · UnionPay(유피아이·UPI·K-WORLD) · Diners Club · 국내전용(우리카드 'BC' 포함). BC Global·L·Global은 그대로. 연회비 줄의 브랜드 이름도 `brandText`로 같게 씁니다. 새 표기가 생기면 `networkBrand`에 넣으세요.
  - **카드 목록 데이터**: 원본은 `data/catalog-snapshot.json`이고, 앱은 빌드 때 여기서 만든 `card-list.json`(목록·상세 공통)·`card-search.json`(목록 검색)만 받습니다. 요약 카드에서 새 필드를 읽으려면 `scripts/card-list.mjs`의 `LIST_FIELDS`에 추가하세요.
  - **카드 종류**(2026-11-28): `type`은 `credit`(신용)·`debit`(체크)·`prepaid`(선불). 선불은 Npay 머니카드·PAYCO 포인트 카드·트래블월렛·코나카드(트래블제로)·모빌카드·한패스처럼 **핀테크가 내는 충전식 카드**로, 카드사 상품으로만 채운 처음 카드 DB에 빠져 있던 것을 회사 공식 페이지·보도자료 기준으로 넣었습니다. 라벨은 `mc-text.ts`의 `typeLabel`(목록 종류 탭 '선불', 상세·비교·내 혜택 같은 말), Mr. Travel 트래블카드도 '선불'로 나옵니다. 여신금융협회 상품설명서가 없어 수집 대기열(`queue.py`)에서 빼고, 상품설명서 정리본(`card-terms`)은 회사 공식 페이지·보도자료로 `issuer` 회사명·`cardType: prepaid`로 받습니다(2026-12-11, `inbox.py` `PREPAID_ISSUERS`, 규칙서 7장). 정리본이 없는 선불카드는 피킹률 모델이 없어 `rewardCoveragePending`입니다. 새 선불카드는 카드 상세(`cards.json.gz`)에 Card를 넣고 목록(`catalog-snapshot.json`)에는 `catalog-model.ts`의 `summarize()` 결과를 넣으세요(두 파일 id가 같아야 빌드가 통과).
  - **사이트 전환 메뉴**(로고 옆 ▾): Mr. Stocks·Hotels·Travel은 `assets/js/main.js`, Mr. Cards는 `components/customer-shell.tsx`에 있습니다. 문구를 바꾸거나 사이트를 추가하면 두 곳을 같이 고치세요.
  - **DB 작업 진행률**(모든 화면 바닥글 아래 작은 상자, `customer-shell.tsx`의 `DbProgress`): 빌드 때 `scripts/db-progress.mjs`가 `data/collect-queue.json`을 몇 숫자로 줄여 넣습니다(`vite.config.ts`의 `__DB_PROGRESS__`, 못 읽으면 숨김). 줄은 상품설명서(`cards` 중 done) · 브랜드 서비스(`brandPrograms` 중 done, valet-only는 아직) · 이벤트 출처(`eventSources` 중 `lastCollected`가 최근 7일 안), 전체 % = 세 줄 완료 건수 합 ÷ 전체 건수 합. 배포 때 `inbox.py merge` 다음에 `queue.py`를 한 번 더 돌려(커밋 안 함) 머지 직후 숫자도 맞춥니다.
- **Mr. Hotels**: `hotels/` 폴더, `/my-website/hotels/`에 배포. 메뉴는 **호텔 · 이벤트 · 발레파킹** 세 가지(`index.html` · `events.html` · `valet.html`, 예전 `list.html`은 `index.html`로 넘어감)이며 헤더·하단 탭바는 Mr. Stocks와 같은 마크업을 각 HTML에 복사해 씁니다. 화면은 `assets/js/hotels.js`(body의 `data-page`로 분기), 스타일은 `portfolio.css`의 `wl-*`(탭·목록·타일)에 `assets/css/hotels.css`를 더합니다.
  - 등급 기준·혜택·제휴카드는 `hotels.js`의 `P`(등급별 `card`, 프로그램별 `cards`·`cardNote`), 호텔별 조식·라운지·룸업글 여부와 메모는 `flags`, 호텔 목록은 `hotels/directory.json`, 이벤트는 `hotels/events.json`(공식 프로모션을 요약해 화면에서 바로 읽게 함. `endsAt`이 지난 행사는 자동으로 숨김. 등록·예약 마감 `bookBy`가 남아 있으면 D-day·정렬은 그 날 기준)에서 고칩니다. 이벤트 카드의 조건 줄(`points`)은 위 예약·투숙 기간을 되풀이만 하는 줄은 빼고 2줄까지 보이고 나머지는 '조건 N개 더 보기'로 접힙니다(`hotels.js`의 `pointList`).
  - **호텔 지도**(`index.html`, `data-page="map"`, `hotels.js`의 `mapPage`): Mr. Travel 세계지도처럼 **전세계 → 나라 → 도시 → 동네** 순서로 들어가는 지도 중심 검색기. 거품 숫자는 호텔 수이고, 겹치는 거품은 합치며(누르면 확대), 이름표는 빈 자리(아래·위·오른쪽·왼쪽)에만 붙이고 자리가 없으면 숨깁니다(이름은 지도 아래 칩에). 동네 단계에서는 호텔 핀(숫자는 성급, 나의 등급에서 조식이나 라운지가 되면 진한 핑크, 룸업글만이면 테두리, 없으면 회색)을 동네 중심 둘레에 놓고, 핀이나 목록 줄을 누르면 카드(사진·성급·1박 평균가·등급별 조식·라운지·룸업글 표·다른 예약 경로·공식 페이지)가 열립니다. 주소는 `?at=나라/도시/동네#프로그램`.
    - 위치: 호텔 `area`(동네)를 `hotels/areas.json`의 `cities.<도시>.areas` 좌표에 맞춥니다(이름이 다르면 `alias`). 정확한 좌표가 있으면 `areas.json`의 `hotels`에 `"프로그램:호텔id": [위도, 경도]`로 넣으면 그 자리에 찍힙니다. 새 도시는 `cities`에 `country`·`place`(`travel/places.json` id)·`box`(서·남·동·북)·`areas`를 넣고 `tools/hotels/map.py`로 `hotels/map.json`(도시·나라 땅·강·서울 구 경계)을 다시 만들어 커밋하세요(준비물은 파일 맨 위 설명).
    - 1박 평균가: 호텔에 `price`(만원)·`priceAt`(날짜)이 있으면 그 값을, 없으면 "수집 전"과 5성급이면 `travel/places.json`의 도시 5성급 1박 참고 범위를 보여 줍니다.
  - **등급표**: 오른쪽 위 `등급표` 단추로 여는 창(`tierDialog`). 프로그램별 등급 달성 방법·보너스·조식/라운지/업그레이드/체크아웃·국내 제휴카드. 등급 줄을 누르면 나의 등급으로 저장되고 지도에 바로 반영됩니다.
  - 지도 아래 목록: 나라·도시 단계는 도시 카드, 도시·동네 단계는 `호텔명 | 성급 | 위치 | 조식 | 라운지 | 룸업글`을 핑크 점으로 보여 줍니다. 대표 이미지는 호텔의 `image` → `hotels/images.json` → `same`(다른 체인 목록의 같은 호텔) 순서로 찾고, 없거나 깨지면 성급 타일을 보여 줍니다.
  - `hotels/images.json`은 배포 때 `tools/hotels/images.py`가 `image`가 없는 호텔(Marriott, HOTELLUX 독립 호텔은 `site`)의 공식 페이지 og:image를 찾아 채웁니다. Marriott·리츠칼튼 공식 페이지는 봇을 막아(403) og:image를 못 읽는 경우가 많아, 그때는 호텔 코드·슬러그로 공식 사진 목록(`…/photos/jcr:content.roomimages.json`, Scene7 사진 주소)을 대신 읽습니다. 실패해도 배포는 계속됩니다.
  - 선택한 프로그램·등급은 브라우저 `mrhotels.program`, `mrhotels.tier.<프로그램>`에 저장해 지도·등급표·이벤트가 같이 씁니다.
  - **발레파킹**(`hotels/valet.html`, `assets/js/hotel-valet.js`·`hotel-valet.css`): …480 tokens truncated…s`와 맞춰 연결하니, 안내문 표기가 다르면 그 호텔에 별칭을 넣으세요. 같은 카드사·브랜드·등급이라도 **안내문마다 대상 호텔이 다르면 각각 따로** 남기고(카드마다 자기 안내의 호텔만 표시), 같은 안내문을 다시 수집했을 때는 **대상 호텔이 더 많은 쪽**을 남깁니다. 카드 이름은 안내문마다 표기가 달라도('신한카드 The BEST+'='The BEST+', 'BeV III'='BeV Ⅲ 카드') 카드사명·'카드'·™®·기호·대소문자를 뺀 이름(`inbox.py`의 `card_key` = `hotel-valet.js`의 `cardNorm`, '+'는 남김)으로 **한 장으로 묶고**, 카드 DB id(`catalogId`)는 정확한 이름 → 느슨한 이름(카드 DB에서 한 장으로만 맞을 때) 순서로 찾아 Mr. Cards 카드 상세·'호텔 발레' 필터와 연결합니다. 예전 저장값(표기가 다른 카드키)은 묶인 카드로 옮깁니다.
    - **지도**: `hotels/map.json`의 서울 구 경계·강과 `proj`(위도·경도 → 지도 좌표, world.json과 같은 값. `tools/hotels/map.py`가 같이 씀) 위에 호텔 핀. 핀 위치는 `valet.json` 호텔의 `ll`([위도, 경도], 주소 기준 대략 위치)이고 없으면 구 가운데 둘레에 놓으니 새 호텔은 `ll`을 넣어 주세요(넣은 점이 그 구 경계 안에 드는지 확인). 핀 색은 조건 없이 무료(초록)·이용 시 무료와 금액 조건(초록 테두리)·실적 채우면(노랑 테두리)·안 됨(회색), 카드를 안 고르면 파랑. 겹치는 핀은 숫자 거품(누르면 확대), 끝까지 확대해도 겹치는 같은 건물·단지는 둘레에 펼칩니다. 구를 누르거나 구 칩을 고르면 그 구로 확대, 핀을 누르면 아래 말풍선(→ 목록에서 조건 보기).
    - 호텔 지도와 연결: `valet.json` 호텔의 `directory`(`프로그램:호텔id`, `hotels/directory.json` 키)가 있으면 호텔 지도 카드에 '무료 발레파킹 · 카드 N종' 줄이 생겨 `valet.html?hotel=호텔ID`로 넘어가고, 발레 목록 펼침의 '호텔 지도에서 등급 혜택 보기'는 `./?at=한국/서울/구&h=프로그램:호텔id`로 그 호텔 카드를 엽니다(`hotels.js`가 `h`를 읽고 주소에서 지움).
- **Mr. Travel**: `travel/` 폴더, `/my-website/travel/`에 배포. 메뉴는 **여행지 · 여행준비** 두 칸뿐이고(`index.html` · `prep.html`), 헤더·하단 탭바는 Mr. Stocks와 같은 마크업을 각 HTML에 복사해 씁니다. 화면은 `assets/js/travel.js`(body의 `data-page`로 분기), 스타일은 `portfolio.css`의 `wl-*`에 `assets/css/travel.css`를 더합니다.
  - **카드 혜택은 두지 않습니다(2026-12-06 HJ 지시)**: Mr. Travel 화면에는 카드 혜택 메뉴·안내·상세 줄을 두지 않습니다. 카드 혜택 화면은 Mr. Cards(`paymorevent/`)가 맡고, Mr. Travel에서 카드 혜택으로 나가는 링크(헤더·탭바 `카드 혜택 ↗`, 모바일 전환 안내 `.tv-notice`, 여행지 상세 `.tv-bn`, 여행준비 머리 카드 비교 링크)와 `travel/benefits.json`·`tools/travel/benefits.py`는 제거했습니다. 사이트 전환 메뉴(`main.js`, 다른 Mr 서비스로 가는 공통 메뉴)와 404의 서비스 목록은 그대로 둡니다.
  - **여행지**: `travel/places.json`(나라별 월별 시즌 `season` 0=비수기·1=보통·2=성수기, 왕복 항공권 `air`·5성급 1박 `hotel` 참고 시세(만원), 비행시간·시차·통화·입국 조건)을 직접 고칩니다. 바꾸면 `checked` 날짜도 고치세요. 입국 조건은 한국 여권 관광 기준 `entry`(짧게) · 한시 조건이 끝나는 날 `entryUntil`(60일 안이면 노란 D-day, 지나면 빨간 '한시 기한 지남 · 연장됐는지 확인'으로 바뀜, 몽골 2026-12-31 · 중국은 2026-12-01 중국 외교부 발표로 2028-12-31) · 출발 전 할 일 `apply`(입국신고·전자여행허가의 **정부 공식 사이트만**, `t` 이름·`u` 주소·`d` 무료/유료·언제부터 같은 짧은 설명)이고, 다시 확인하면 `entryChecked` 날짜를 고치세요(한 나라만 다시 확인했으면 그 나라에 `entryChecked`를 넣으면 그 나라만 그 날짜로 보임). 상세의 월별 칸 아래 항공권·5성급 1박 월별 참고가(만원)는 나라에 `airM`·`hotelM`(12칸 배열)이 있으면 그 값을, 없으면 `air`·`hotel` 범위를 시즌에 맞춰 나눈 추정값(비수기 15%·보통 35%·성수기 60% 지점)을 보여 줍니다. 지도는 `travel/world.json`(태평양 중심 Natural Earth 선 지도)이며 `tools/travel/world.mjs`로 다시 만듭니다. 핀 위치는 `travel.js`의 `project()`가 같은 투영식으로 계산합니다.
  - 마지막으로 고른 나라는 브라우저 `mrtravel.place`에 저장합니다. 여행지 화면 `index.html#JP`처럼 주소로 바로 열 수 있습니다.
  - **여행준비**(`prep.html`): 1 항공권 예매 → 2 호텔 예약 → 3 공항 이동 → 4 면세점 → 5 공항 라운지 순서. `travel/prep.json`은 배포 때 `tools/travel/prep.py`가 카드사 이벤트(`events.json`, inbox 합친 뒤)·카드 DB·`hotels/events.json`에서 만듭니다. 분류 키워드는 `prep.py`의 `RX`, 항공사·면세점 공식 사이트 목록은 `AIRLINES`·`DUTY_FREE`. 라운지는 카드 이름(한·영 동의어)으로 찾고 '해외 공항(귀국편)'·'국내 공항'으로 거릅니다(PP·라운지키·전 세계 문구면 해외). **공항 발레파킹·주차 할인 카드**(3 공항 이동)는 카드마다 공항(인천·김포·김해·청주)과 조건(전월실적·월/연 횟수·호텔 발레와 통합 여부)을 줄로 보여 주고 카드 이름 검색·공항 칩으로 거릅니다. 값은 `prep.py`의 `service_term`(선택 서비스 `brand-services`·카드 DB `networkServices`의 `minimumSpend`·`monthlyLimit`·`annualLimit`·`sharedWith`·`coverage`)과 `benefit_term`(혜택 원문, 발레가 든 조각만)이 읽고, 원문에 없는 값은 비워 '카드사 안내 확인'으로 둡니다(`minimumSpend` 0 = 실적 무관). 같은 카드가 브랜드만 다르고 조건이 같으면 한 줄(브랜드 이름 묶음), 다르면 브랜드별로 따로. 주차요금 할인(우리카드 '공항 주차 1만원 할인' 등)은 발레가 아니라 `kind: parking`으로 따로 적습니다. 카드사 이벤트 줄에는 원문 요약을 안 쓰고(호텔 체인·항공사·면세점 자체 행사만 한 줄), 라운지 카드는 서비스 2줄까지 한 줄씩 말줄임.
- **Mr. Deal(핫딜·온누리·브랜드·상품권 일정 포함)은 2026-12-02 Ahn 결정으로 전체 폐지. 관련 수집·게시를 하지 않는다.** `pay/`·`tools/pay/`·`assets/js/pay.js` 등 관련 코드와 데이터는 저장소에서 제거했습니다. 안내는 [docs/hot-deals.md](docs/hot-deals.md).
- **데이터 수집**: 외부 AI·사람은 큰 DB를 직접 고치지 않고 `data/inbox/<종류>/YYYY-MM-DD-<출처>.json`만 추가하는 PR을 올립니다. 양식·찾는 요령·실행 한도·하루 순서(매일 카드사 이벤트 + 간편결제사(네이버페이·카카오페이·토스페이) 카드 이벤트·상품공시실·상품설명서 10종, 토요일 여행 이벤트·브랜드 서비스)는 `docs/data-update.md`. PR 검사는 `.github/workflows/data-check.yml`(`tools/data/inbox.py validate`), 배포 때 `tools/data/inbox.py merge`가 합칩니다(결과는 커밋 안 함).
  - **자동 머지**(`.github/workflows/data-automerge.yml` → `tools/data/automerge.py`): `ai/chatgpt/data-*` 브랜치 PR이 열리면 10분 기다린 뒤, 바뀐 파일이 전부 `data/inbox` 새 JSON이고 main의 `inbox.py validate`를 통과하면 머지하고 배포(`deploy.yml`)를 직접 실행합니다(GITHUB_TOKEN 머지는 push 배포를 안 일으켜서). 안 맞으면 머지하지 않고 PR에 이유를 댓글로 남기며, 3시간마다 놓친 PR을 다시 봅니다. 이 저장소 브랜치 PR에서 `pull_request`로 돌고(2026-12-02부터 GitHub가 공개 저장소의 `pull_request_target`을 기본으로 막아 바꿈, 포크 PR은 제외), 스크립트는 main 것을 체크아웃해 실행하므로 PR 쪽 코드는 실행하지 않습니다. 이 두 파일을 고칠 때 이 원칙(PR에서는 inbox JSON만 가져옴)을 지키세요. 머지 뒤에는 수집 대기열(`data/collect-queue.json`)을 다시 만들어 그 파일만 커밋합니다(실패해도 머지·배포에는 영향 없음).
  - 종류: `card-events`·`hotel-events`(이벤트 DB) · `travel-events`(항공사·면세점·공항 자체 이벤트 → `travel/vendor-events.json`, 여행준비) · `brand-services`(국제브랜드·카드사 선택 서비스: 호텔 발레·공항 라운지·공항 커피 등 → `paymorevent/data/brand-services.json`, 서울 호텔 발레는 `hotels/valet.json`에도 자동 추가) · `card-terms`(상품설명서 표준 정리 → `paymorevent/data/card-terms.json`) · `card-products`(검토 대기열, 자동 반영 안 함).
  - 무엇을 먼저 모을지는 `data/collect-queue.json`(수집 대기열, `tools/data/queue.py`로 생성·커밋). 수집 파일에 대기열 key를 `queueKey`로 적으면 다음 실행 때 건너뜁니다. 카드사·도메인 목록과 서비스 분류는 `inbox.py`의 `ISSUERS`·`CARD_DOMAINS`·`SERVICE_CATS`에서 고칩니다.
  - **여러 에이전트 조율**: ChatGPT·Pickle·Claude가 함께 모읍니다. 시작 전에 대기열(`todo`만)·`data/inbox/`의 key·열린 PR(`gh pr list --state open`) 셋을 확인하는 규칙과 에이전트별 파일·브랜치 접미사(Pickle은 `-pickle`)는 `docs/data-update.md` 9장에 있습니다. **무엇이 됐고 무엇이 안 됐는지(사유·재시도 방법)는 공용 현황판 `docs/agent-sync.md`에 모입니다** — 시작 전에 잠금·실패 로그를 보고, 끝나면 `data/agent-notes/<내 파일>.json`에 적고 `python tools/data/agent_sync.py`로 갱신합니다. 수집 PR을 머지한 뒤 `automerge.py`가 대기열을 따로 만들어 그 파일만 담은 PR을 곧바로 머지합니다(대기열이 낡아 같은 항목을 또 모으는 일 방지).
- `main` 브랜치에 merge되면 GitHub Actions(`.github/workflows/deploy.yml`)가 GitHub Pages로 자동 배포합니다.
- **매일 개선**: Claude가 매일 한 건 이상 개선·확장을 골라 PR → 머지 → 배포 확인까지 진행합니다. 사이트별 목적·고르는 기준·후보·한 일은 `docs/roadmap.md`에 있고, 작업할 때마다 그 파일을 같이 고칩니다.

## 폴더 구조
```
index.html            ungjup.html로 이동만 함
ungjup.html           마켓뷰 (지수별 줍줍 구간·줍줍LV, 참고자료)
holdings.html         관심종목 & 뉴스 (시세·등락률·줍줍LV·뉴스)
dividend.html         분배금 계산 (보유 종목별 예상 배당금·배당률, 월별 배당, 금융소득종합과세 한도)
wealth.html           이전 주소에서 관심종목으로 이동
autotrade.html        자동매매 (매일 모으기·줍줍LV 연계·주식:현금 비중 설정, 과거 분석, 실행기 설정 내보내기)
ai-trading.html       이전 주소에서 자동매매로 이동
assets/js/autotrade.js 자동매매 페이지 (설정은 브라우저 mrstocks.autotrade.v1)
assets/css/autotrade.css 자동매매 페이지 스타일
tools/autotrade/      자동매매 실행기 (사용자 PC에서 실행, 키는 .env — 저장소에 넣지 않음)
assets/css/style.css  공통 스타일·색상 변수 (색은 :root 변수에서만 변경)
assets/css/ungjup.css 차트 페이지 스타일
assets/css/portfolio.css 관심종목 페이지 스타일 (배당 페이지도 목록·시트·타일에 함께 씀)
assets/css/dividend.css 배당 페이지 스타일
assets/js/main.js     공통 스크립트
assets/js/quotes.js   Mr. Stocks 차트(ungjup.html) 맨 위 명언 배너 (관심종목·배당에는 없음)
assets/img/quotes/    명언 배너 인물 사진(출처·라이선스는 CREDITS.md)
assets/js/ungjup.js   차트 (캔버스, 외부 라이브러리 없음)
assets/js/covered.js  차트 하단 '커버드콜 vs 본주' 기간별 총수익 비교
assets/js/watchlist.js 관심종목 페이지
assets/js/dividend.js  배당 페이지
assets/js/travel.js    Mr. Travel (여행지 지도 · 여행준비)
travel/               Mr. Travel 페이지와 데이터 (places.json·world.json은 직접 관리, prep.json은 배포 때 생성)
tools/travel/prep.py     Mr. Cards·Hotels 데이터 → travel/prep.json (여행준비)
tools/travel/world.mjs   세계지도 → travel/world.json (지도 바꿀 때만)
tools/data/inbox.py      수집 파일(data/inbox) 검사·배포 때 합치기
tools/data/automerge.py  수집 PR(ai/chatgpt/data-*) 검사 후 자동 머지·배포 실행
tools/data/queue.py      수집 대기열 → data/collect-queue.json
tools/data/agent_sync.py 에이전트 현황판 → docs/agent-sync.md · data/agent-status.json
paymorevent/data/picking-review.json 손 검수한 피킹률 수정(한도·통합한도·실적 제외)
paymorevent/data/terms-rules.json.gz 상품설명서 정리본에서 기계 변환한 요율 모델(tools/data/terms_to_rules.py)
tools/data/picking_audit.py 피킹률·혜택 전수 검사(화면의 pickingOptions 와 같은 계산)
docs/picking-audit.md   피킹률 전수 검사 결과 요약(에이전트 검수 기록)
data/agent-notes/     에이전트별 작업 기록(chatgpt·claude·pickle.json — 자기 파일만 고침)
tools/ungjup/build.py 데이터 생성기 (Yahoo Finance → data/ungjup/*.json)
tools/ungjup/extras.py 종목 검색 목록(symbols.json)·종목별 뉴스(news.json) 생성
tools/ungjup/dividends.py 종목별 최근 12개월 주당 배당금(dividends.json) 생성
tools/ungjup/covered.py   커버드콜 vs 본주 종가·분배금(covered.json) 생성
data/watchlist.json   기본 관심종목 목록 (종목명과 티커)
data/dividend_extra.json (선택) 배당 데이터를 꼭 계산할 추가 티커 목록 ["SCHD", "005930.KS"]
data/dividend-profiles.json 배당 프로필(User1·2·3) 기본 보유 내역(증권사 화면 평가금액·손익·수량)
data/ungjup/          생성된 지수 데이터, 종목별 시세·LV(holdings_lv.json), 줍줍LV 기준표(lv_model.json), symbols.json, news.json
assets/img/           이미지
```

## 작업 규칙
**작업 전·후 공통 (모든 AI 도구)**: 시작 전에 `docs/agent-sync.md`·`data/agent-status.json`(잠금·실패 로그·다음 시작점)·`data/collect-queue.json`(`todo`만)·`data/inbox/`의 key·열린 PR(`gh pr list --state open`)을 확인합니다. 끝나면 `data/agent-notes/<내 이름>.json`(chatgpt·claude·pickle)에 한 일·실패·잠금을 적고 `python tools/data/agent_sync.py`로 현황판을 갱신해 같은 PR에 넣습니다. 카드 혜택·피킹률을 건드렸으면 `python3 tools/data/picking_audit.py`로 검수하고(새 A1·A2·A3가 없는지) 결과를 같은 기록의 `runs`에 남깁니다(검수 항목은 위 Mr. Cards '피킹률·혜택 데이터 작성 규칙' 6번·'에이전트 상호 검수'). 브랜치·파일 접미사 규칙과 기록 형식은 `docs/data-update.md` 9장에 있습니다.

1. **`main`에 직접 push하지 마세요.** 브랜치(`ai/<도구>/<작업내용>`, 예: `ai/claude/update-hero`)에서 작업하고 Pull Request를 만드세요.
2. PR 설명에는 **무엇을, 왜** 바꿨는지와 어떤 AI 도구로 작업했는지 적으세요.
3. 한 PR에는 한 가지 작업만 담으세요. 같은 파일을 여러 도구가 동시에 고치지 않도록 합니다.
4. 새 페이지를 추가하면 **모든 페이지의 상단 `<nav class="nav">`와 하단 `<nav class="tabbar">`**에 링크를 추가하세요. 헤더는 각 HTML 파일에 복사되어 있습니다.
5. 색상은 CSS 변수(`var(--color-...)`)만 사용하고 값을 직접 쓰지 마세요. 다크 모드가 함께 동작해야 합니다.
6. 모바일(폭 360px)에서 가로 스크롤이 생기지 않는지 확인하세요.
7. 이미지는 `assets/img/`에 넣고, 가능한 한 500KB 이하로 압축하며 `alt` 속성을 반드시 적으세요.
8. API 키, 비밀번호, 개인정보는 절대 커밋하지 마세요.
9. 화면에 보이는 문구는 한국어로 씁니다.

## 자동매매
- **구조**: 주문은 사용자 PC의 실행기(`tools/autotrade/run.py`, Python 표준 라이브러리만)가 냅니다. 웹 페이지(`autotrade.html`)는 설정·미리보기·과거 분석만 하고 설정을 `autotrade.json`으로 내보냅니다. **API 키는 페이지·저장소·GitHub Actions에 절대 넣지 않습니다**(공개 저장소, Binance는 미국 IP를 451로 막음). 키는 PC의 `.env`에만.
- 대상: Binance 현물(`quoteOrderQty` 시장가, Auto-Invest API는 종료됨), 메리츠증권 Open API(국내·미국 주식, **모의투자 없음·정수 주 주문만**, 모든 호출에 `mac_address` 헤더, 성공은 HTTP가 아니라 `rsp_cd`·`warn_cls_code`로 판정, 경고가 오면 자동 재전송하지 않고 사람에게 넘김). 필드는 공식 저장소 `meritz-securities/open-api`의 `catalog.json`·`corrections.json` 기준.
- 규칙(`tools/autotrade/engine.py`, 네트워크 없는 순수 함수, `test_engine.py`): ① 계획마다 하루 1회 모으기(같은 날 중복 없음) ② 줍줍LV 연계 켜면 그 계획 기준 자산의 음영에 따라 배수(기본 평상시 1·관심 1.5·줍줍 2) ③ 계좌(브로커·통화)별 주식:현금 목표(기본 70:30) — 평상시엔 팔지 않고 경고만, 관심 음영에서 부족분·기간 계산(준비), 줍줍 음영에서 부족분을 D일에 나눠 매수(매일 남은 부족분 ÷ 남은 날, 하루 상한 = 처음 부족분 × 2 / D), 주식은 목표 비중까지만 ④ D = 90 − (LV − 700)/300 × 60을 30~90일로 자름(깊을수록 짧게), 평상시 20거래일이면 에피소드 끝 ⑤ 하루 합계 상한(원 환산), 거래소 최소 주문 미만은 건너뜀, `STOP` 파일이면 주문 없음.
- 실주문은 설정 `live: true` + `--live` + 환경변수 `AUTOTRADE_LIVE=1` 세 가지가 모두 있어야 나가고, 그 외에는 모의 실행(상태 저장 안 함)입니다. 이 안전장치를 줄이지 마세요.
- 페이지의 '깊은 조정에서 사면?'은 배포된 `data/ungjup/<자산>.json`으로 음영별 1년·3년 뒤 수익, 줍줍 음영 진입 뒤 전 52주 고점 회복, 매일 같은 금액 vs 줍줍LV 배수 모으기 평단을 계산합니다. 과거 통계일 뿐이라 생존 편향·투자 권유 아님 안내를 지우지 마세요.
- 엔진·브로커를 고치면 `cd tools/autotrade && python3 -m unittest -v`.

## 관심종목 데이터
- 기본 목록은 `data/watchlist.json`에서 수정합니다. `name`에 종목명, `symbol`에 Yahoo Finance 티커(국내는 `005930.KS` 형식)를 넣으면 다음 배포 때 최근 일봉 기준 가격과 전일 대비 등락률, 줍줍LV가 계산됩니다.
- 뉴스는 배포 때 Google 뉴스 한국어 최근 7일 기사를 종목별로 최대 3개 가져옵니다. 검색어를 지정하려면 종목에 `news_q`를 추가하세요.
- 종목 검색 목록은 미국의 Nasdaq Trader 공식 목록과 국내 네이버 증권 시가총액 목록으로 구성합니다. 7일마다 새로 받고 `--symbols`로 강제 갱신할 수 있습니다. 미국 종목 한글 이름은 `extras.py`의 `US_KO`에 추가하세요.
- 화면 구성: 오늘 등락 분포 → 보기 탭(전체·국내·해외·줍줍권)·정렬 → 한 줄 목록. 종목을 누르면 상세 시트(줍줍LV 게이지·RSI·52주 고점/200일선 대비·뉴스·삭제)가 열립니다. 뉴스 피드는 종목당 최대 2건, 최신 12건이며 데스크톱은 오른쪽 열, 모바일은 가로로 넘기는 카드입니다.
- 화면에서 추가하거나 삭제한 관심종목은 브라우저의 `mrstocks.watchlist.v1`에 저장됩니다. 배포 데이터에 없는 종목은 시세와 뉴스 검색 링크로 연결됩니다.

## 배당
- **프로필**(제목 아래 탭 User1 · User2 · User3, 2026-11-28 HJ 요청): 보유 종목과 금융소득 설정을 프로필마다 따로 저장합니다(User1은 예전 저장값 `mrstocks.dividend.v1`·`mrstocks.dividend.fintax` 그대로, User2·3은 키 뒤에 `.u2`·`.u3`). 고른 프로필은 `mrstocks.dividend.profile`.
  - 기본값은 `data/dividend-profiles.json`: 증권사 화면의 **원화 평가금액 `value`·평가손익 `pnl`·수량 `qty`**를 그대로 옮겨 적고, 화면이 평단 = (value − pnl) ÷ qty로 계산합니다(해외 종목은 원화 평단 `costKrw`로 두어 환율 변동까지 포함한 손익, 시세가 없으면 value ÷ qty를 현재가로 쓰고 '*' 표시). 이 브라우저에서 종목을 고치면 저장값이 우선이고, 바닥 안내의 '… 기준으로 되돌리기'로 기본값으로 돌아갑니다. 새 화면 사진이 오면 이 파일의 `items`·`asOf`만 고치세요. **공개 저장소라 이름·계좌번호 같은 개인정보는 넣지 않습니다.**
- 보유 종목(종목·수량·취득가)은 브라우저에만 저장됩니다(위 프로필 키). 취득가를 비우면 현재가로 계산합니다. 세전/세후 선택은 `mrstocks.dividend.tax`, 목록 정렬(연 배당금 순 ↔ 평가금액 순)은 `mrstocks.dividend.sort`.
- 주당 배당금은 배포 때 `dividends.py`가 Yahoo 배당 이력으로 계산합니다: 최근 365일 배당락 기준 합계(상장 1년 미만은 평균 × 지급 주기로 연환산). 하루 한 번만 새로 받고 `build.py --dividends`로 강제 갱신.
- 계산 대상(배당 유니버스): 관심종목 + `data/dividend_extra.json` + 코스피 시총 상위 200·코스닥 40 + 이름에 배당·커버드콜·인컴·리츠 등이 들어간 국내 ETF + `dividends.py`의 `US_DIV`. 목록에 없는 종목은 화면에서 연간 주당 배당금을 직접 입력합니다.
- 화면: 프로필 탭 → 요약(투자금 | 연 배당금 | 배당률, 월 평균·현재가 기준 배당률, 아래 줄에 평가금액·평가손익) → 월별 예상 배당금(배당락 월 기준) → 보유 종목(연 배당금 순 또는 평가금액 순, 줄마다 평가금액·배당 주기 + 아래 칸 수량·평단·현재가·수익률. 해외 종목은 원화 평단이 있으면 원화로, 없으면 달러로). 미국 종목은 오늘 환율(`fx.USDKRW`)로 원화 환산, 세후는 국내 15.4%·미국 15% 단순 적용.
- **금융소득종합과세 한도**(보유 종목 아래, `dividend.js`의 `ftItems`·`ftCompute`, 2026년 지급분 국내 세법): 보유 종목의 세전 연 배당금을 분류해 2,000만원 판정 금액·남은 한도와, 넘으면 비교과세(종합과세 방식 vs 금융소득 전체×14%) 기준 5월 추가 세금(지방세 포함 추정)을 보여 줍니다. 입력: 예금·채권 이자, 국내상장 해외·기타 ETF 매도 차익, 다른 종합소득 과세표준(모두 만원). 설정은 브라우저 `mrstocks.dividend.fintax`에만 저장.
  - 분류(`autoKind`, 종목별로 바꿀 수 있음): 국내 주식(배당가산 대상) · 리츠·인프라 · **국내 커버드콜 ETF**(국내 옵션 이익 비과세 → 과세 비중만 합산, 기본값은 기초지수 배당 연 2% ÷ 분배율로 추정 `KR_DIV_YIELD`, 증권사 '과세표준'으로 고칠 수 있음) · 국내상장 ETF(해외지수 커버드콜 포함 전액 과세) · 해외 주식·ETF(ROC 포함 전액, 외국납부세액공제 추정). ETF는 이름 앞 운용사 브랜드(`ETF_BRAND`), 해외 여부는 `FOREIGN_RX`로 판단.
  - 계좌가 ISA·연금이면 제외, 국내 주식은 '고배당기업 분리과세 신청'을 켜면 2,000만원 판정에서 빼고 14·20·25·30% 누진으로 따로 계산.
  - 세율 상수: 원천징수 14%, 배당가산율 `GROSS` 10%(2027년 지급분부터 11%로 바꿀 것), 기본세율 `BRACKETS`, 고배당 분리과세 `SEP`. 세법이 바뀌면 이 상수와 아래 안내 문구(`renderFtNotes`)를 같이 고치세요. 안내 문구는 한 줄씩 짧게 쓰고 기본으로 접힌 '세금 계산 기준'(`.ft-basis`) 안에 둡니다.

## 커버드콜 vs 본주 (차트 하단)
- 묶음: 코스피200(KODEX 200 · KODEX 200타겟위클리커버드콜 · TIGER 200타겟위클리커버드콜) · 나스닥100(QQQ · GPIQ · JEPQ · QQQI) · S&P500(SPY · JEPI · SPYI). 화면 종목명은 상장 정식 명칭 그대로 씁니다(휴대폰에서는 종목명이 한 줄 전체를 쓰고 길면 줄바꿈). 종목·묶음은 `tools/ungjup/covered.py`의 `GROUPS`만 고치면 됩니다(색은 `covered.js`의 `COLORS` 순서, 한 묶음 최대 5개). `asset`은 위 지수 카드 id로, 그 카드를 고르면 같은 묶음이 열립니다(사용자가 다른 묶음을 직접 고르면 따라가지 않음).
- `covered.py`는 `build.py` 마지막 단계에서 실행되어 `data/ungjup/covered.json`(배포 때 생성, 커밋 안 함)을 만듭니다: 묶음 안에서 **가장 먼저 상장한 커버드콜**의 상장일부터 본주 거래일에 맞춘 종가(배당 미반영)와 배당락일 분배금. 늦게 상장한 종목은 상장 전이 `null`이고 `first`(첫 거래일 위치)를 따로 가지므로, 종목을 새로 넣어도 다른 종목의 비교 기간이 줄지 않습니다. 화면은 기간 시작일에 아직 상장 전인 종목을 그래프에서 빼고 목록에 "상장이라 이 기간은 비교 못 해요", 표에 '–'로 보여 줍니다. 커버드콜 하나를 못 받으면 그 종목만 빼고(본주를 못 받으면 묶음 전체를 지난 데이터로 유지), 파일이 없으면 화면에서 이 구역을 숨깁니다.
- 화면(`assets/js/covered.js`): 기간(1·3·6개월·올해·1·3년·상장후, 함께 거래된 이력이 모자라면 비활성) → 총수익 선 그래프 → 종목별 총수익·본주 대비 %p·주가·분배금 몫·최대낙폭 → 기간별 총수익 표(열을 누르면 그래프 기간 변경). 총수익은 분배금을 배당락일 종가에 재투자한 세전 기준, 미국 ETF는 달러 기준. 선택은 브라우저 `mrstocks.cc`에 저장.
- **줍줍구간 배당 재매수**(기간 버튼 옆 on/off, `mrstocks.cc`의 `dip`): 켜면 묶음의 모든 종목을 "분배금을 바로 사지 않고 연 3%(`covered.js`의 `RATE`, 달력일 복리) 현금으로 모았다가, 위 지수 카드의 진한 핑크 줍줍 구간(zone 2)인 날 종가에 모아 둔 현금을 전부 산다(구간 안에서 받은 분배금은 그날 바로), 끝의 남은 현금은 이자 포함 평가"로 다시 계산합니다(`dipSim`). 그래프에 줍줍 구간을 핑크로 칠하고, 종목별로 바로 재투자 대비 %p · 줍줍 매수 횟수 · 남은 현금 비중을 보여 주며 기간별 표도 같은 방식으로 바뀝니다. 줍줍 구간은 `covered.py`가 같은 배포에서 `build.py`가 쓴 `data/ungjup/<asset>.json`의 `z`를 읽어 `dip`(공통 거래일 위치 `[시작, 끝]` 범위)으로 넣습니다. 없으면 스위치가 비활성.

## 줍줍 지표
- 데이터는 배포 워크플로가 하루 두 번(한국시간 06:40, 16:40) `tools/ungjup/build.py`로 갱신합니다.
- 자산 추가·변경은 `build.py`의 `ASSETS` 목록만 고치면 페이지에 자동으로 나타납니다.
- **줍줍LV(v2)** = 지금의 하락 스트레스가 "전체 자산(지수+관심종목) 과거 모든 날 중 몇 번째인가"를 1~1000으로 나타낸 값입니다.
  1. 52주 고점 대비 하락률, 200일선 아래 이격(위면 0)을 자산의 평소 변동성으로 나누고, 과매도 = max(0, 50 − RSI)
  2. 셋을 공통 백분위로 바꿔 0.5·하락률 + 0.3·이격 + 0.2·과매도로 합치고 3일 평활
  3. 그 점수의 공통 백분위 × 999 + 1 → LV 900 = 과거 전체에서 상위 10%
- 구간 이름: 1~399 평온 · 400~699 조정 · 700~899 깊은 조정 · 900~1000 줍줍권
- 기준표와 자산별 평소 변동성은 `data/ungjup/lv_model.json`에 고정되어 있습니다. 다시 만들 때만 `python tools/ungjup/build.py --fit`을 실행하고 PR에 이유를 적으세요. 상장 200일 미만 종목은 있는 기간으로 200일선을 근사하고 "추정"으로 표시합니다.
- 차트 색은 `style.css`의 `--chart-*`, `--lv-*` 변수를 씁니다. 줍줍 음영은 핑크(`--chart-zone1/2`, 진한 구간 하단 띠 `--chart-zone-strip`)입니다.
- **머리줄 새로고침 버튼**(`main.js`, 테마 버튼 왼쪽): 누르면 캐시를 건너뛰고(`?v=시각`, `cache: no-store`) 서버의 최신 데이터 파일을 다시 받아 지금 화면을 그대로 다시 그립니다. 결과는 토스트로 알려 주고, 이미 최신이면 GitHub Actions 배포 페이지(지금 다시 계산) 링크를 보여 줍니다.
  - 페이지 스크립트는 데이터를 `window.MS.getJSON(url)`로 불러오고, `datarefresh` 이벤트를 받으면 `e.detail.tasks.push(Promise)`로 다시 그리는 작업을 넣으세요. 이벤트 연결은 한 번만 하세요(다시 그릴 때 중복되지 않게).
- **배포 버전 도장**: 배포 때 `tools/stamp_version.py`가 모든 HTML에 `<meta name="mrs-build">`와 CSS·JS 주소의 `?v=커밋`을 붙이고 `version.json`을 만듭니다. `main.js`가 페이지를 열 때·탭으로 돌아올 때·새로고침 버튼을 누를 때 `version.json`과 비교해, 브라우저에 옛 페이지가 남아 있으면 한 번 자동으로 새로 불러옵니다. 그러니 HTML에 `?v=2` 같은 버전을 직접 붙이지 마세요.
- 다크/라이트 모드는 오른쪽 위 버튼으로 바꾸며 `<html data-theme>`과 localStorage에 저장됩니다. 색을 추가할 때는 `style.css`의 다크 블록 두 곳(시스템 설정용, `data-theme="dark"`용)에 모두 넣으세요.

## 로컬 미리보기
```
python3 -m http.server 8000
```
브라우저에서 http://localhost:8000 을 엽니다.
