// 카드사 이벤트 한 줄(lib/event-view.ts) 단위 검사 — 제목·요약에서 혜택 금액과 이름을 바르게 읽는지.
// 실행: node --test scripts/event-view.test.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createJiti} from 'jiti';

const jiti = createJiti(import.meta.url, {moduleCache: false});
const {viewOf, valueIn} = await jiti.import('../lib/event-view.ts');

const ev = (title, benefitText = '', issuer = '테스트카드') => ({id: title, kind: 'card', issuer, title, benefitText, description: benefitText, requirements: [], tags: []});
const view = (title, benefitText) => {
  const v = viewOf(ev(title, benefitText));
  return {name: v.name, text: v.value?.text ?? null, won: v.value?.won ?? 0, kind: v.value?.kind ?? null};
};

test('추첨·찬스 금액은 확실히 받는 혜택보다 뒤', () => {
  // 신한 생활요금: 확실한 건 최대 2만원 캐시백, 100만원은 추첨
  const a = view('생활요금 정기결제로 최대 2만원 돌려받고 100만원 찬스!', '신규 자동납부 항목별 누적 5천원 이상 시 5천원 캐시백, 최대 2만원');
  assert.equal(a.text, '최대 2만원 캐시백');
  assert.equal(a.won, 20000);
  assert.equal(a.name, '생활요금 정기결제로 100만원 찬스');
  // 추첨뿐이면 금액 순위에 넣지 않고(won 0) 제목 안에서 강조
  const b = view('1만원 이상 결제하면 최대 10만원 당첨', '1만원 이상 결제 시 응모');
  assert.equal(b.kind, '추첨');
  assert.equal(b.won, 0);
  assert.equal(b.name, '1만원 이상 결제하면 최대 10만원 당첨');
  // 요약만 있을 때: 추첨·순위 경품
  const c = view('쓸수록 커지는 혜택 메리 체크마스', '체크 목표 달성 추첨 100명 1만원, 추가 이용 상위 10명 최대 50만원');
  assert.equal(c.text, '추첨 최대 50만원');
  assert.equal(c.won, 0);
});

test('제목 금액이 요약에서는 추첨이면 확실한 금액을 앞에', () => {
  const v = view('해외에서 위비트래블과 함께라면 최대 20만원 캐시백', '해외 결제 30만·70만원 이상 시 5천·3만원, 150만원 이상 추첨 20만원');
  assert.equal(v.text, '최대 3만원 캐시백 · 추첨 최대 20만원');
  assert.equal(v.won, 30000);
  assert.equal(v.name, '해외에서 위비트래블과 함께라면');
});

test('내는 가격은 혜택 금액이 아님', () => {
  const a = view('트래블러스 체크라면 공항 라운지 100원!', '100원 혜택');
  assert.equal(a.text, '100원에 이용');
  assert.equal(a.won, 0);
  assert.equal(a.name, '트래블러스 체크라면 공항 라운지');
  const b = view('하나 나라사랑카드(체크) · 서울랜드 이용권 15,600원!');
  assert.equal(b.text, '15,600원에 이용');
  assert.equal(b.won, 0);
  // 가격 뒤에 받는 혜택이 있으면 그 혜택
  assert.equal(view('커피패스 7,900원에 2만원 커피쿠폰').text, '2만원 쿠폰');
});

test('단위 없는 포인트·금액 목록·원당 마일', () => {
  assert.equal(view('착한가격업소 1만원 이상 결제 시 2,000 M포인트 사용').text, '2,000 M포인트 사용');
  const g = view('경남은행 BC카드 골프장 1만·2만원 할인');
  assert.equal(g.text, '최대 2만원 할인');
  assert.equal(g.name, '경남은행 BC카드 골프장');
  const s = view('트래블로그 SKYPASS 신용카드 · 트래블로그 SKYPASS 시즌서비스 1,500원당 최대 3Mile 적립');
  assert.equal(s.text, '1,500원당 최대 3마일');
  assert.equal(s.won, 0);
});

test('금액 바로 뒤의 "혜택"은 그대로, 쿠폰 목록은 쿠폰', () => {
  assert.equal(valueIn('다이소엔로카 이용하고 다이소 50% 할인 + 12만원 혜택')?.text, '12만원 혜택');
  assert.equal(view('신세계 제휴 하나카드 12월 출석 챌린지!', '13회 출석 시 VIA SHINSEGAE 50만원·패션 2만원·F&B 5천원 쿠폰').text, '50만원 쿠폰');
});

test('기존 읽기 유지', () => {
  assert.equal(view('올리브영 5만원 이상 결제 시 3천원 청구할인').text, '3,000원 청구할인');
  assert.equal(view('해외 결제 시 최대 11만 네이버페이 포인트드려요!').text, '최대 11만원 포인트');
  assert.equal(view('돌아온 해외이용수수료 최대 100만 포인트백').won, 1000000);
  assert.equal(view('삼성 Visa로 트립닷컴 최대 15% 즉시할인').text, '최대 15% 즉시할인');
  assert.equal(view('삼성카드 웰컴 회원을 위한 2~4개월 무이자할부 혜택').text, '무이자 최대 4개월');
  assert.equal(view('트래블로그 PRESTIGE 신용카드 · 트래블로그 PRESTIGE 시즌서비스 기프트 마일리지 5천 Mile').text, '5천 Mile');
  assert.equal(view('<네이버 X 현대카드 THE SIX> 결승전 티켓 구매자 한정 경품').text, '추첨 경품');
  assert.equal(valueIn('10만 돌파 기념 5% 할인')?.text, '5% 할인');
});

test('포인트·행운 추첨, 쓰면 받는 조건 금액', () => {
  const a = view('승차권 결제하면 5,000 포인트 찬스!', '5,000 서비스포인트(1인 1회) 추첨을 통해 4,000명에게 제공');
  assert.equal(a.kind, '추첨');
  assert.equal(a.won, 0);
  const b = view('스탬프를 모으면 최대 100만원 행운!', '1 1등(5명) 삼성카드 보너스 포인트 100만원 (스탬프 5개 획득 시) 2등(50명) 삼성카드 보너스 포인트 20만원');
  assert.equal(b.kind, '추첨');
  assert.equal(b.name, '스탬프를 모으면 최대 100만원 행운');
  const c = view('매주 퀴즈 맞히고 최대 3만 포인트 받기', '① 퀴즈 챌린지 미션 4개 정답 시, 추첨을 통해 30,000 포인트 지급 (100명)');
  assert.equal(c.text, '추첨 최대 3만 포인트');
  assert.equal(valueIn('12만원 쓰면 주유쿠폰 MY S-OIL 삼성카드로'), null);
  assert.equal(view('골프존카운티 1만원•2만원할인 20•40만원이상결제시').text, '최대 2만원 할인');
});

test('추첨 포인트 단위·띄어 쓴 구분점', () => {
  assert.equal(view('모니모페이로 결제하면 최대 100만 모니머니 행운').text, '추첨 최대 100만 모니머니');
  assert.equal(valueIn('최대 60만원 · 70만원 쓰고 40만원 받기')?.won, 600000);
  assert.equal(valueIn('70만원 쓰고 40만원 받기')?.won, 400000);
});

const {eventPeriod, eventDestination, previewFacts} = await jiti.import('../lib/event-preview.ts');

test('목록 기간은 연도 경계·수신일·상시를 구분한다', () => {
  const o = {startsAt: '2026-12-10', endsAt: '2027-01-03', status: 'active'};
  assert.equal(eventPeriod(o), '2026.12.10 ~ 2027.01.03');
  assert.equal(eventPeriod({...o, startsAt: null, startsAtLabel: '수신일'}), '수신일 ~ 2027.01.03');
  assert.equal(eventPeriod({...o, endsAt: null}), '2026.12.10부터 상시');
  assert.equal(eventPeriod({endsAt: o.endsAt}), '2027.01.03까지');
});

test('카드사 개별 페이지 우선, 목록은 따로 표시하고 JSON·비정상 링크는 열지 않는다', () => {
  const sourceUrl = 'https://m.hanacard.co.kr/MPAEVT100M.web';
  const detail = 'https://example.org/event?no=1';
  assert.equal(eventDestination({sourceUrl, sourceDetailUrl: detail}).href, detail);
  assert.equal(eventDestination({sourceUrl, sourceDetailUrl: detail + '.html'}).label, '이벤트 보러 가기');
  assert.equal(eventDestination({sourceUrl, sourceDetailUrl: 'https://example.org/a.json?x=1'}).label, '카드사 이벤트 목록');
  assert.equal(eventDestination({sourceUrl: detail, sourceDetailUrl: sourceUrl}).href, detail);
  assert.equal(eventDestination({sourceUrl: 'javascript:void(0)', sourceDetailUrl: 'https://example.org/a.json'}), undefined);
});

test('요약은 확인한 혜택·대상·조건을 담고 제목만으로 응모 여부를 단정하지 않는다', () => {
  const o = {...ev('겨울 출석 챌린지', '카드사 이벤트 안내'), verificationLevel: 'official_list', entryRequired: false};
  assert.deepEqual(previewFacts(o), [['행사명', o.title], ['참여', '참여 조건은 카드사 안내에서 확인해 주세요.']]);
  const detailed = {...o, benefitText: '매장 할인 쿠폰 증정', verificationLevel: 'official_detail', entryRequired: true,
    participation: ['2026.12.01 ~ 2026.12.31', '카드사 앱에서 3회 출석'], cardNames: ['겨울 카드']};
  assert.deepEqual(previewFacts(detailed), [['혜택', detailed.benefitText], ['대상', '겨울 카드'], ['참여', '응모 필요'], ['조건', '카드사 앱에서 3회 출석']]);
});
