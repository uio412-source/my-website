// 목록 '추천순' 정책 테스트 — 보편적으로 쓰기 좋고 피킹률이 높은 카드가 위로 오는지 확인한다.
//   node scripts/recommend-order.test.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createJiti} from 'jiti';

const {recommendScore, dailyAreas, isDiscontinued, isNarrow, isRestricted} = await createJiti(import.meta.url).import('../lib/recommend-order.ts');

// 카드 한 장을 최소 필드만 채워 만든다. 실제 카드 DB(data/catalog-snapshot.json) 대신 정책만 본다.
const card = (patch = {}) => ({
  id: 'test-card', issuer: '신한카드', name: '테스트카드', type: 'credit',
  annualFeeMin: 10000, annualFeeText: '1만원', brands: ['국내전용'],
  benefits: [{category: '생활', title: '편의점 5% 할인', detail: 'GS25·CU 5% 할인', rate: '5%', cap: null, minimumSpend: null}],
  minimumSpend: 300000, spendExclusions: [], benefitExclusions: [], description: '', sourceUrl: '',
  termsUrl: null, imageUrl: null, tags: [], issuanceStatus: 'confirmed', verifiedAt: '2026-12-15',
  normalization: {stage: 'done', qualityScore: 50, missing: [], serviceCount: 0, modelCount: 0},
  ...patch,
});
const signals = (patch = {}) => ({best: 4, highlights: 2, events: 0, hasImage: true, communityPick: false, ...patch});
const score = (patch, sig) => recommendScore(card(patch), signals(sig)).score;

test('피킹률은 받은 값만 쓴다 — 혜택에 요율이 있어도 best가 없으면 피킹 점수 0', () => {
  const withRate = score({}, {best: null});
  const withBest = score({}, {best: 4});
  assert.ok(withBest > withRate, `${withBest} > ${withRate}`);
  // best를 넘기지 않은 카드끼리는 혜택 요율이 달라도 피킹 점수가 붙지 않는다.
  const cheap = score({rewardRates: [{label: '기본 5% 적립'}]}, {best: null});
  const plain = score({}, {best: null});
  assert.equal(cheap, plain);
});

test('피킹률이 높을수록 점수가 오르고, 상한(8%)을 넘으면 더 오르지 않는다', () => {
  const a = score({}, {best: 2}), b = score({}, {best: 5}), c = score({}, {best: 8}), d = score({}, {best: 30});
  assert.ok(a < b && b < c, `${a} < ${b} < ${c}`);
  assert.equal(c, d);
});

test('발급이 끝난 카드는 같은 카드보다 크게 아래로 (종료일 미상 null도 포함)', () => {
  const live = score({}, {});
  assert.ok(score({discontinuedAt: '2026-06-30'}, {}) <= live - 100);
  assert.ok(score({discontinuedAt: null}, {}) <= live - 100);
  assert.equal(isDiscontinued({discontinuedAt: null}), true);
  assert.equal(isDiscontinued({}), false);
});

test('가입 대상이 정해진 카드·구단·지역·전용 카드는 아래로', () => {
  const live = score({}, {});
  assert.ok(score({name: '신한카드 공무원카드'}, {}) <= live - 50);
  assert.ok(score({issueTarget: '지역 주민'}, {}) <= live - 50);
  assert.ok(score({name: '한화이글스 신한카드'}, {}) <= live - 30);
  assert.ok(score({name: '대구단디 체크카드'}, {}) <= live - 30);
  assert.equal(isNarrow({name: 'LG트윈스 신한카드 체크'}), true);
  assert.equal(isRestricted({name: '신한카드 공무원카드'}), true);
  // 보편 카드 이름은 걸리지 않는다(예: KIA 자동차 경차 카드와 구단 카드 구분)
  assert.equal(isNarrow({name: '삼성카드 SFC iD SELECT ALL 카드'}), false);
  assert.equal(isNarrow({name: '카카오페이 체크카드'}), false);
});

test('일상 영역을 넓게 덮는 카드가 위로 — 같은 피킹률이면 영역 수가 많을수록 높다', () => {
  const narrow = score({benefits: [{category: '뷰티', title: '화장품 12% 적립', detail: '아모레퍼시픽 매장 12% 적립', rate: '12%', cap: null, minimumSpend: null}]}, {});
  const wide = score({benefits: [
    {category: '편의점', title: '편의점 5% 할인', detail: 'GS25 5% 할인', rate: '5%', cap: null, minimumSpend: null},
    {category: '커피', title: '커피 20% 할인', detail: '스타벅스 20% 할인', rate: '20%', cap: null, minimumSpend: null},
    {category: '교통', title: '대중교통 10% 할인', detail: '버스·지하철 10% 할인', rate: '10%', cap: null, minimumSpend: null},
    {category: '통신', title: '통신요금 5% 할인', detail: 'SKT·KT·LG U+ 5% 할인', rate: '5%', cap: null, minimumSpend: null},
  ]}, {});
  assert.ok(wide > narrow);
  assert.deepEqual(dailyAreas({benefits: []}), []);
});

test('전가맹점 기본혜택·간편결제는 보편성 가점', () => {
  const withoutGeneral = score({}, {});
  const withGeneral = score({benefits: [{category: '전가맹점', title: '국내 전 가맹점 1% 적립', detail: '국내 전 가맹점 1% 적립', rate: '1%', cap: null, minimumSpend: null}],
    rewardRates: [{label: '국내 전 가맹점 1% 적립', spendUnit: 1000, rewardUnits: 10, rewardUnit: 'P', unitValue: 1, minimumSpend: 0, monthlyCapValue: null, sourceUrl: '', note: '', verified: true}]}, {});
  assert.ok(withGeneral > withoutGeneral);
});

test('연회비·전월실적 부담이 낮으면 소폭 가점', () => {
  assert.ok(score({annualFeeMin: 0, minimumSpend: 0}, {}) > score({annualFeeMin: 10000, minimumSpend: 300000}, {}));
  assert.ok(score({annualFeeMin: 10000, minimumSpend: 0}, {}) > score({annualFeeMin: 100000, minimumSpend: 300000}, {}));
});

test('커뮤니티 추천카드·실물 이미지·혜택 정리·진행 이벤트는 가점, 종료 카드에는 추천 가점 없음', () => {
  const base = score({}, {});
  assert.ok(score({}, {communityPick: true}) > base);
  assert.ok(score({discontinuedAt: '2026-06-30'}, {communityPick: true}) < base);
  assert.ok(score({}, {hasImage: false}) < base);
  assert.ok(score({}, {highlights: 3}) > score({}, {highlights: 0}));
  assert.ok(score({}, {highlights: 5}) === score({}, {highlights: 3}));
  assert.ok(score({}, {events: 4}) > score({}, {events: 0}));
  assert.ok(score({}, {events: 9}) === score({}, {events: 5}));
});

test('같은 입력이면 늘 같은 점수 — 정렬이 흔들리지 않는다', () => {
  const once = recommendScore(card(), signals());
  const twice = recommendScore(card(), signals());
  assert.deepEqual(once, twice);
});
