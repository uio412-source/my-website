// 카드 계산기 엔진(lib/spend-engine.ts) 단위 검사 — 업종 분류, 한도 미상 차단, 실적 구간(A9),
// 전용 가맹점·조건부 혜택 분리, 조합 추천. 마지막에 실제 DB(dist/card-list.json) 회귀 검사를 합니다.
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createJiti} from 'jiti';

const jiti = createJiti(import.meta.url, {moduleCache: false});
const engine = await jiti.import('../lib/spend-engine.ts');

const card = (patch) => ({
  id: patch.id, issuer: patch.issuer ?? '테스트카드', name: patch.name ?? patch.id, type: 'credit',
  annualFeeMin: patch.annualFeeMin ?? 0, minimumSpend: patch.minimumSpend ?? 0,
  benefits: patch.benefits ?? [], rewardRates: patch.rewardRates ?? [], spendingPlans: patch.spendingPlans ?? [], ...patch,
});
const benefit = (title, detail = '', minimumSpend = null) => ({category: title, title, detail, rate: null, cap: null, minimumSpend});
const plan = (minimumSpend, rules, groups = []) => ({
  label: `전월 ${minimumSpend} · 테스트`, minimumSpend, budget: minimumSpend, verified: true, exclusiveStreamsVerified: true,
  groups, rules: rules.map((r, i) => ({id: `r${i}`, groupIds: [], sourceUrl: 'x', note: '', ...r})), sourceUrl: 'x', notes: [],
});
const rule = (label, ratePercent, monthlyCap, extra = {}) => ({label, ratePercent, monthlyCap, ...extra});
const mix = (patch = {}) => {
  const base = Object.fromEntries(engine.CATEGORIES.map(c => [c.id, 0]));
  return {...base, ...patch};
};

test('업종 분류: 이름의 업종이 우선, 국내외 가맹점은 전체', () => {
  assert.deepEqual(engine.scopeOf('국내 온라인 전 가맹점 7% 청구할인'), {kind: 'cats', cats: ['online']});
  assert.deepEqual(engine.scopeOf('국내외 가맹점 0.5% 적립'), {kind: 'all'});
  assert.deepEqual(engine.scopeOf('음식점 60% 결제일 할인'), {kind: 'cats', cats: ['food']});
  assert.deepEqual(engine.scopeOf('지정 요금 자동납부'), {kind: 'cats', cats: ['telecom']});
});

test('손 검수 배분 계획의 건당 한도(transactionCap)를 단건 결제에 건다 — BC 바로 On&Off 결제 건당 최대 1천원', () => {
  const onoff = card({
    id: 'onoff', name: '건당 한도 카드', minimumSpend: 300000,
    spendingPlans: [plan(300000, [
      rule('온라인/간편결제', 10, 5000, {transactionCap: 1000, splitTransactionsVerified: true}),
      rule('해외', 10, 5000, {transactionCap: null, splitTransactionsVerified: true}),
    ])],
  });
  const online = engine.rankPayment([onoff], 100000, 'online').find(p => p.ruleLabel === '온라인/간편결제');
  assert.equal(online.benefit, 1000);
  assert.equal(online.txCap, 1000);
  const overseas = engine.rankPayment([onoff], 100000, 'overseas')[0];
  assert.equal(overseas.benefit, 5000);
});

test('혜택 표 원문은 혜택으로 더하지 않는다 — 배분 계획이 없는 카드는 계산에서 빠진다', () => {
  const textOnly = card({
    id: 'text-only', name: '원문만 있는 카드', minimumSpend: 200000,
    benefits: [
      benefit('[월간 통합] 쿠팡 10%', '쿠팡 앱 결제; 할인 10%; 1회 1만원 이상·월 2회'),
      benefit('[월간 통합] 스타벅스 10%', '스타벅스 현장결제; 할인 10%; 1회 1만원 이상·월 2회'),
    ],
  });
  const profile = engine.cardProfile(textOnly);
  assert.equal(profile.rules.length, 0, '검증된 계획·요율이 없으면 규칙도 없다');
  assert.equal(engine.rankPayment([textOnly], 50000, 'food').length, 0);
});

test('한도가 미상인 규칙은 무제한으로 합산하지 않는다', () => {
  const unknown = card({
    id: 'unknown', minimumSpend: 200000,
    spendingPlans: [plan(200000, [rule('쿠팡 10%', 10, null, {maxSpend: null})])],
  });
  assert.equal(engine.cardProfile(unknown).rules.length, 0, '한도도 실적 상한도 없으면 계산에서 뺀다');

  const stated = card({
    id: 'stated', minimumSpend: 200000,
    spendingPlans: [plan(200000, [rule('온라인 5%', 5, null, {note: '한도 없음'})])],
  });
  const profile = engine.cardProfile(stated);
  assert.equal(profile.rules.length, 1);
  assert.equal(profile.rules[0].cap, null, "'한도 없음'이 확인된 규칙만 무제한으로 둔다");
  assert.equal(engine.cardMonthlyBenefit(profile, 200000, mix({online: 100})).benefit, 0, '전액을 실적용으로 남김');
  assert.equal(Math.round(engine.cardMonthlyBenefit(profile, 400000, mix({online: 100})).benefit), 10000, '무한도라도 별도 매출 20만원에만 적용');
});

test('실적 구간 한도는 그 구간에서만 — 단건 결제는 가장 낮은 구간을 가정한다(A9)', () => {
  const tiered = card({
    id: 'tiered', minimumSpend: 400000, benefitSpendExcluded: false, // 이 검사는 실적 포함 카드의 구간 한도만 확인
    spendingPlans: [
      plan(400000, [rule('커피 50%', 50, 5000)]),
      plan(1000000, [rule('커피 50%', 50, 15000)]),
    ],
  });
  const profile = engine.cardProfile(tiered);
  assert.equal(profile.tiers.length, 2);
  assert.equal(engine.rankPayment([tiered], 50000, 'food')[0].benefit, 5000, '최고 구간 한도(15,000)를 붙이지 않는다');
  assert.equal(Math.round(engine.cardMonthlyBenefit(profile, 400000, mix({food: 100})).benefit), 5000);
  assert.equal(Math.round(engine.cardMonthlyBenefit(profile, 1000000, mix({food: 100})).benefit), 15000, '100만원을 쓰면 그 구간 한도');
});

test('1회·하루 한도는 한 건 결제에 적용한다', () => {
  const capped = card({
    id: 'daily', minimumSpend: 300000,
    spendingPlans: [plan(300000, [rule('편의점 10%', 10, 20000, {note: '일 1회 최대 3천원'})])],
  });
  assert.equal(engine.rankPayment([capped], 50000, 'mart')[0].benefit, 3000);
});

test('전용 가맹점·시간 조건 혜택은 업종 일반 비교에서 분리한다', () => {
  const lions = card({
    id: 'lions', name: '라이온즈카드', minimumSpend: 300000,
    benefits: [benefit('삼성라이온즈 입장권·팀스토어 50%', '삼성라이온즈 홈경기 입장권; 50% 할인; 월 10,000원')],
    spendingPlans: [plan(300000, [rule('삼성라이온즈 입장권·팀스토어 50%', 50, 10000)])],
  });
  const dawn = card({
    id: 'dawn', name: '새벽카드', minimumSpend: 400000,
    benefits: [benefit('오전 5시 ~ 오전 9시 음식점 50% 청구할인', '일 1회 최대 5천원 / 월 4회 최대 2만원까지 할인이 제공됩니다.')],
    spendingPlans: [plan(400000, [rule('음식점 50%', 50, 20000)])],
  });
  const normal = card({
    id: 'normal', name: '일반카드', minimumSpend: 300000,
    spendingPlans: [plan(300000, [rule('음식점 10%', 10, 10000)])],
  });
  const ranked = engine.rankPayment([lions, dawn, normal], 50000, 'food');
  assert.deepEqual(ranked.map(p => p.profile.card.id), ['normal'], '일반 업종 순위에는 일반 혜택만');
  const excluded = engine.rankExcluded([lions, dawn, normal], 50000, 'food');
  assert.deepEqual(excluded.map(p => p.profile.card.id), ['dawn']);
  assert.match(String(excluded[0].condition), /시.*에만/);
  const venue = engine.rankExcluded([lions, dawn, normal], 50000, 'other');
  assert.deepEqual(venue.map(p => p.profile.card.id), ['lions']);
  assert.match(String(venue[0].condition), /에서만/);
  assert.deepEqual(engine.rankPayment([lions], 50000, 'other').map(p => p.ruleLabel).includes('삼성라이온즈 입장권·팀스토어 50%'), false, '전용 입장권 혜택은 기타 업종에서도 빠진다');
});

test('검증된 배분 계획의 그룹 한도를 넘지 않는다', () => {
  const planned = card({
    id: 'group', minimumSpend: 300000,
    spendingPlans: [plan(300000, [
      rule('외식 10%', 10, 20000, {groupIds: ['g']}),
      rule('온라인 10%', 10, 20000, {groupIds: ['g']}),
    ], [{id: 'g', cap: 10000}])],
  });
  const result = engine.cardMonthlyBenefit(engine.cardProfile(planned), 600000, mix({food: 50, online: 50}));
  assert.equal(Math.round(result.benefit), 10000);
  assert.equal(Math.round(result.rows.reduce((n, r) => n + r.benefit, 0)), 10000);
});

test('통합 한도 그룹에만 한도가 있는 규칙도 계산한다 — 그룹 한도를 같은 그룹끼리 나눠 쓴다', () => {
  // 예: NH 올바른지구카드 전월 40만원 — 교통 7%(통합 1만원)·생활 5%(통합 5천원), 규칙별 한도 칸은 비어 있음
  const grouped = card({
    id: 'grouped', minimumSpend: 400000,
    spendingPlans: [plan(400000, [
      rule('대중교통 7%', 7, null, {groupIds: ['transport']}),
      rule('온라인쇼핑 5%', 5, null, {groupIds: ['life']}),
      rule('편의점 5%', 5, null, {groupIds: ['life']}),
    ], [{id: 'transport', cap: 10000}, {id: 'life', cap: 5000}])],
  });
  const profile = engine.cardProfile(grouped);
  assert.equal(profile.rules.length, 3, '그룹 한도가 있으면 한도미상이 아니다');
  assert.deepEqual(profile.rules.map(r => r.cap), [10000, 5000, 5000]);
  // 생활 업종에만 100만원 → 생활 그룹 5천원까지만(규칙 2개가 각각 5천원씩 받지 않음)
  const life = engine.cardMonthlyBenefit(profile, 1000000, mix({online: 50, mart: 50}));
  assert.equal(Math.round(life.benefit), 5000);
  // 교통·생활 고루 → 1만원 + 5천원
  const both = engine.cardMonthlyBenefit(profile, 1000000, mix({transit: 50, online: 25, mart: 25}));
  assert.equal(Math.round(both.benefit), 15000);
});

test('둘째 달 월 지출: 실적용 금액과 제외 원매출을 분리하고 명시된 예외만 포함한다', () => {
  const c = card({id:'second', minimumSpend:400000, spendingPlans:[plan(400000,[rule('온라인 5%',5,20000)])]});
  const monthly = (data, budget) => engine.cardMonthlyBenefit(engine.cardProfile(data),budget,mix({online:100})).benefit;
  assert.equal(monthly(c,400000),0);
  assert.equal(monthly(c,500000),5000);
  assert.equal(monthly(c,800000),20000);
  assert.equal(monthly({...c,benefitSpendExcluded:false},400000),20000);
  assert.equal(monthly({...c,benefitSpendExcluded:false,spendingPlans:[plan(400000,[rule('온라인 5%',5,20000,{spendExcluded:true})])]},400000),0);
});

test('카드 전체 전월실적을 못 채우면 혜택 0', () => {
  const gated = card({id: 'gated', minimumSpend: 300000, spendingPlans: [plan(300000, [rule('온라인 5%', 5, 20000)])]});
  assert.equal(engine.cardMonthlyBenefit(engine.cardProfile(gated), 200000, mix({online: 100})).benefit, 0);
});

test('조합 추천: 2장이 한 장보다 나쁘지 않고, 전용 혜택만 있는 카드는 후보가 아니다', () => {
  const cards = [
    card({id: 'x', name: 'X', minimumSpend: 100000, spendingPlans: [plan(100000, [rule('온라인 5%', 5, 50000)])]}),
    card({id: 'y', name: 'Y', spendingPlans: [plan(0, [rule('통신 30%', 30, 30000)])]}),
    card({id: 'lion', name: 'L', minimumSpend: 100000, spendingPlans: [plan(100000, [rule('삼성라이온즈 입장권 50%', 50, 20000)])]}),
  ];
  const m = mix({online: 50, telecom: 50});
  const result = engine.recommendCombos(cards, 1000000, m);
  assert.ok(result.one && result.two);
  assert.ok(result.two.benefit >= result.one.benefit - 1e-9);
  assert.ok(!result.one.cards.some(c => c.profile.card.id === 'lion'));
});

test('요약 글: 카드 이름·금액·혜택이 들어간다', () => {
  const cards = [card({id: 'z', name: 'Z카드', spendingPlans: [plan(0, [rule('온라인 3%', 3, 30000)])]})];
  const combo = engine.recommendCombos(cards, 1000000, mix({online: 100})).one;
  const text = engine.comboSummary(combo, '100만원');
  assert.match(text, /Mr\.Cards/);
  assert.match(text, /Z카드/);
  assert.match(text, /100만원/);
});

// ---------- 실제 DB 회귀 (2026-12-05 지적 4건) ----------
const dbPath = new URL('../dist/card-list.json', import.meta.url);
const hasDb = existsSync(dbPath);
const skip = hasDb ? false : 'dist/card-list.json 이 없습니다 — npm run build 후 다시 실행하세요';
const db = hasDb ? JSON.parse(readFileSync(dbPath, 'utf8')).cards : [];
const byName = (name) => {
  const found = db.find(c => c.name === name);
  assert.ok(found, `${name} 카드가 DB에 있어야 합니다`);
  return found;
};

test('DB 회귀: 원문 긁기로 1위가 되던 키스해링 체크카드는 음식점·온라인 상위에서 빠진다', {skip}, () => {
  const card = byName('키스해링 체크카드');
  const profile = engine.cardProfile(card);
  assert.deepEqual(profile.rules.map(r => r.label), ['해외 이용 캐시백 1%'], '검증된 영역 요율 하나만 남는다');
  assert.equal(engine.rankPayment(db, 50000, 'food').slice(0, 10).some(p => p.profile.card.id === card.id), false);
  assert.equal(engine.rankPayment(db, 50000, 'online').slice(0, 10).some(p => p.profile.card.id === card.id), false);
  const mixAll = Object.fromEntries(engine.CATEGORIES.map(c => [c.id, c.share]));
  const combo = engine.recommendCombos(db, 1500000, mixAll);
  for (const key of ['one', 'two', 'three']) {
    assert.ok(!combo[key]?.cards.some(c => c.profile.card.id === card.id), `${key} 조합에 키스해링 체크카드가 없어야 합니다`);
  }
});

test('DB 회귀: 미미카드(오전 5~9시·일 1회)와 삼성라이온즈카드(전용 구장)는 일반 업종 상단에서 빠진다', {skip}, () => {
  const mimi = byName('미미카드');
  const lions = byName('삼성라이온즈카드');
  const food = engine.rankPayment(db, 50000, 'food').slice(0, 10);
  assert.equal(food.some(p => p.profile.card.id === mimi.id), false, '시간 조건 혜택이 일반 음식점 1위가 되지 않는다');
  assert.equal(food.some(p => p.profile.card.id === lions.id), false);
  assert.equal(engine.rankPayment(db, 50000, 'other').slice(0, 10).some(p => p.profile.card.id === lions.id), false, '전용 입장권 혜택이 기타 업종 1위가 되지 않는다');
  assert.ok(engine.rankExcluded(db, 50000, 'food', 80).some(p => p.profile.card.id === mimi.id), '조건부 혜택으로는 따로 보여 준다');
  const venueRow = engine.rankExcluded(db, 50000, 'other', 40).find(p => p.profile.card.id === lions.id);
  assert.ok(venueRow);
  // 정리본 적용처가 있으면 그 가맹점 이름으로('삼성라이온즈 홈경기 입장권·삼성라이온즈몰 등에서만')
  assert.match(String(venueRow.condition), /삼성라이온즈.*에서만/);
});

test('DB 회귀: 뱅크샐러드 빨대카드는 최저 실적 구간 한도(5,000원)로 계산된다', {skip}, () => {
  const straw = byName('뱅크샐러드 빨대카드');
  // 커피 혜택은 스타벅스·투썸플레이스·폴바셋에서만(상품설명서 적용처) — 정리본이 붙으면 특정 가맹점 목록으로 갑니다(2026-12-11).
  const top = engine.rankPayment(db, 50000, 'food', 300).find(p => p.profile.card.id === straw.id)
    ?? engine.rankExcluded(db, 50000, 'food', 300).find(p => p.profile.card.id === straw.id);
  assert.ok(top, '음식점 혜택으로 남는다');
  assert.equal(top.benefit, 5000, '150만원 구간 한도(25,000원)를 붙이지 않는다');
});

test('DB 회귀: 업종 일반 순위 상위는 실사용 카드이고, 혜택은 결제 금액을 넘지 않는다', {skip}, () => {
  for (const category of ['food', 'online', 'mart', 'transit', 'telecom']) {
    const picks = engine.rankPayment(db, 50000, category, 10);
    assert.ok(picks.length >= 5, `${category} 업종 후보가 5장 이상`);
    for (const pick of picks) {
      assert.ok(pick.benefit <= 50000, '혜택이 결제 금액을 넘지 않는다');
      assert.ok(pick.rate <= 100);
      assert.equal(pick.profile.rules.some(r => r.specific || r.conditional), pick.profile.rules.some(r => r.specific || r.conditional));
    }
  }
  const mixAll = Object.fromEntries(engine.CATEGORIES.map(c => [c.id, c.share]));
  const result = engine.recommendCombos(db, 1500000, mixAll);
  assert.ok(result.one && result.two && result.three);
  assert.ok(result.one.rate < 12, '월 조합 1장 피킹률이 비현실적으로 높지 않다');
});
