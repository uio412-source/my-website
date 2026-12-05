// 카드 계산기 엔진(lib/spend-engine.ts) 단위 검사 — 한도 문구 해석, 업종 분류, 순위, 조합.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createJiti} from 'jiti';

const jiti = createJiti(import.meta.url, {moduleCache: false});
const engine = await jiti.import('../lib/spend-engine.ts');

const card = (patch) => ({
  id: patch.id, issuer: patch.issuer ?? '테스트카드', name: patch.name ?? patch.id, type: 'credit',
  annualFeeMin: patch.annualFeeMin ?? 0, minimumSpend: patch.minimumSpend ?? 0,
  benefits: patch.benefits ?? [], rewardRates: patch.rewardRates ?? [], ...patch,
});
const benefit = (title, detail, rate, cap = null, minimumSpend = null) => ({category: title, title, detail, rate, cap, minimumSpend});

test('한도 문구: 월/일 구간 표에서 실제 한도만 읽는다', () => {
  assert.equal(engine.capOf('월 할인한도 : 3천원', ''), 3000);
  assert.equal(engine.capOf(null, '일 1회 최대 5천원 / 월 4회 최대 2만원'), 20000);
  assert.equal(engine.capOf('전월 이용금액(일시불+할부) / 금액한도; 40만원 이상 / 5천원', ''), 5000);
  assert.equal(engine.capOf('전월 이용금액 40만원 이상, 일시불+할부 / 30% / 1만 5천원', ''), 15000);
  assert.equal(engine.capOf(null, '한도 없음'), null);
});

test('업종 분류: 이름의 업종이 우선, 국내외 가맹점은 전체', () => {
  assert.deepEqual(engine.scopeOf('국내 온라인 전 가맹점 7% 청구할인'), {all: false, domestic: false, cats: ['online']});
  assert.deepEqual(engine.scopeOf('국내외 가맹점 0.5% 적립'), {all: true});
  assert.deepEqual(engine.scopeOf('음식점 60% 결제일 할인'), {all: false, domestic: false, cats: ['food']});
  assert.deepEqual(engine.scopeOf('기본할인'), {all: false, domestic: false, cats: ['other']});
});

test('결제 계산기: 결제 할인 아닌 줄(금융우대·연 n회)은 계산에서 빼고, 금액 큰 순으로 세운다', () => {
  const cards = [
    card({
      id: 'a', name: '커피 20%', benefits: [
        benefit('커피전문점 20% 청구할인', '월 최대 1만원', '20%', '월 최대 10,000원'),
        benefit('금융우대 서비스', 'ATM 수수료 면제 70%', '70%'),
      ],
    }),
    card({id: 'b', name: '기본 1%', benefits: [benefit('국내외 가맹점 1% 적립', '한도 없음', '1%')]}),
    card({id: 'c', name: '한도 없는 20%', benefits: [benefit('음식점 20% 할인', '음식점 업종', '20%')]}),
  ];
  const ranked = engine.rankPayment(cards, 50000, 'food', 10);
  assert.deepEqual(ranked.map(p => p.profile.card.id), ['a', 'b'], '한도를 못 찾은 큰 %(c)와 비결제 혜택은 빠진다');
  assert.equal(ranked[0].benefit, 10000);
  assert.equal(ranked[0].rate, 20);
});

test('결제 계산기: 같은 상품의 변형은 한 번만', () => {
  const cards = [
    card({id: 'v1', familyId: 'fam', benefits: [benefit('음식점 10% 할인', '', '10%')]}),
    card({id: 'v2', familyId: 'fam', benefits: [benefit('음식점 10% 할인', '', '10%')]}),
  ];
  assert.equal(engine.rankPayment(cards, 30000, 'food').length, 1);
});

test('조합 추천: 2장이 한 장보다 나쁘지 않고, 전월실적 못 채운 카드는 혜택 0', () => {
  const cards = [
    card({id: 'x', name: 'X', minimumSpend: 100000, benefits: [benefit('온라인 5% 할인', '월 최대 5만원', '5%', '월 최대 50,000원', 100000)]}),
    card({id: 'y', name: 'Y', benefits: [benefit('통신 30% 할인', '월 최대 3만원', '30%', '월 최대 30,000원')]}),
  ];
  const mix = {online: 50, food: 0, mart: 0, telecom: 50, transit: 0, overseas: 0, fuel: 0, giftcard: 0, other: 0};
  const result = engine.recommendCombos(cards, 1000000, mix);
  assert.ok(result.one && result.two);
  assert.ok(result.two.benefit >= result.one.benefit - 1e-9);
  const low = engine.cardMonthlyBenefit(engine.cardProfile(cards[0]), 50000, mix);
  assert.equal(low.benefit, 0, '전월실적 10만원을 못 채우면 실적 조건 혜택은 0');
});

test('요약 글: 카드 이름·금액·혜택이 들어간다', () => {
  const cards = [card({id: 'z', name: 'Z카드', benefits: [benefit('온라인 3% 할인', '', '3%')]})];
  const mix = {online: 100, food: 0, mart: 0, telecom: 0, transit: 0, overseas: 0, fuel: 0, giftcard: 0, other: 0};
  const combo = engine.recommendCombos(cards, 1000000, mix).one;
  const text = engine.comboSummary(combo, '100만원');
  assert.match(text, /Mr\.Cards/);
  assert.match(text, /Z카드/);
  assert.match(text, /100만원/);
});

test('검증된 배분 계획의 월 통합 한도를 넘지 않는다', () => {
  const planned = card({
    id: 'plan', minimumSpend: 300000,
    benefits: [benefit('외식 10% 할인', '', '10%'), benefit('온라인 10% 할인', '', '10%')],
    spendingPlans: [{label: '배분', minimumSpend: 300000, budget: 300000, verified: true, exclusiveStreamsVerified: true,
      groups: [{id: 'g', cap: 10000}], rules: [], sourceUrl: 'x', notes: []}],
  });
  const mix = {online: 50, food: 50, mart: 0, telecom: 0, transit: 0, overseas: 0, fuel: 0, giftcard: 0, other: 0};
  const result = engine.cardMonthlyBenefit(engine.cardProfile(planned), 600000, mix);
  assert.equal(result.benefit, 10000);
  assert.equal(Math.round(result.rows.reduce((n, r) => n + r.benefit, 0)), 10000, '업종별 표시 합도 한도에 맞춰 진다');
});

test('혜택 이름의 "통합 월 5천~5만원"은 높은 쪽을 카드 전체 한도로 본다', () => {
  const capped = card({
    id: 'shared', minimumSpend: 100000,
    benefits: [
      benefit('[통합 월 5천~5만원(10만~100만원)] 외식 10%', '할인 10%', '10%'),
      benefit('[통합 월 5천~5만원(10만~100만원)] 온라인 10%', '할인 10%', '10%'),
    ],
  });
  const profile = engine.cardProfile(capped);
  assert.equal(profile.hardCap, 50000);
  const mix = {online: 50, food: 50, mart: 0, telecom: 0, transit: 0, overseas: 0, fuel: 0, giftcard: 0, other: 0};
  assert.equal(engine.cardMonthlyBenefit(profile, 1000000, mix).benefit, 50000);
  assert.equal(engine.rankPayment([capped], 1000000, 'food')[0].benefit, 50000);
});

test('정액 혜택은 매달 나오는 것만 — 연 1회 바우처(호텔·골프)는 뺀다', () => {
  const voucher = card({id: 'v', benefits: [
    benefit('호텔 250,000원', '연 1회 호텔 숙박권 할인 250,000원', null),
    benefit('통신요금 할인', '매월 통신요금 16,000원 할인', null),
  ]});
  const labels = engine.cardProfile(voucher).rules.map(r => r.label);
  assert.deepEqual(labels, ['통신요금 할인']);
});

test('설명에만 있는 월 한도("일반 월 1만원")도 읽는다', () => {
  assert.equal(engine.capOf(null, '할인 25~50%; 일반 월 1만원 · 우대 월 2만원'), 10000);
});
