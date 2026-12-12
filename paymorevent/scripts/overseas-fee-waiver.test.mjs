// 해외 결제 수수료 면제를 피킹률·계산기에 더하는지 (HJ 2026-12-12 13:37 '해외수수료 면제인 카드는 해외결제시 가산해서 피킹률 계산해').
// 규칙서: docs/data-update.md '해외 결제 수수료 면제는 해외 결제에 더함'.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createJiti} from 'jiti';

const jiti = createJiti(import.meta.url, {moduleCache: false});
const {pickingOptions, bestPicking} = await jiti.import('../lib/catalog-model.ts');
const engine = await jiti.import('../lib/spend-engine.ts');

const plan = (rules, minimumSpend = 300000) => ({label: `전월 ${minimumSpend / 10000}만원`, minimumSpend, budget: minimumSpend, verified: true, exclusiveStreamsVerified: true, groups: [],
  rules: rules.map((r, i) => ({id: `r${i}`, groupIds: [], sourceUrl: 'https://example.com', note: '', ...r})), sourceUrl: 'https://example.com', notes: []});
const waiver = extra => ({rate: 1.2, brandFee: 1, serviceFee: 0.2, minimumSpend: 0, countsTowardMinimumSpend: true, sourceUrl: 'https://example.com', checkedAt: '2026-12-12', ...extra});
const card = extra => ({id: 't-1', issuer: '테스트', name: '테스트 카드', type: 'debit', annualFeeMin: 0, benefits: [], minimumSpend: 300000,
  spendExclusions: [], benefitExclusions: [], description: '', sourceUrl: 'https://example.com', tags: [], rewardRates: [], spendingPlans: [], ...extra});

test('실적을 채우고 남은 결제를 해외에 쓰면 면제분을 더한다 (해외 이용이 실적에 들어갈 때)', () => {
  // 30만 실적 중 6천원 한도 20% 영역 3만 → 남은 27만을 해외에: 27만 × 1.2% = 3,240
  const c = card({spendingPlans: [plan([{label: '커피 20%', ratePercent: 20, monthlyCap: 6000, spendExcluded: false}])], overseasFeeWaiver: waiver()});
  const best = bestPicking(c);
  assert.match(best.scenario.label, /해외 결제 수수료 면제 포함/);
  assert.equal(best.scenario.monthlyBenefit, 6000 + 270000 * 0.012);
  assert.ok(Math.abs(best.value - (6000 + 3240) / 300000 * 100) < 1e-9);
  // 면제 없는 원래 경우도 남아 있다
  assert.ok(pickingOptions(c).some(o => o.scenario.label === '전월 30만원' && Math.abs(o.value - 2) < 1e-9));
});

test('해외 이용이 실적에서 빠지는 카드는 남은 실적 결제를 해외로 돌리지 않는다 (더나은 체크)', () => {
  const c = card({benefitSpendExcluded: false, overseasFeeWaiver: waiver({rate: 0.25, brandFee: undefined, serviceFee: 0.25, countsTowardMinimumSpend: false}),
    spendingPlans: [plan(['간편결제', '온라인쇼핑', '커피전문점'].map(l => ({label: `${l} 20%`, ratePercent: 20, monthlyCap: 6000})))]});
  const best = bestPicking(c);
  assert.equal(best.scenario.label, '전월 30만원');
  assert.equal(Math.round(best.value * 100) / 100, 6);
});

test('해외 영역 요율에는 같은 결제의 면제율을 더하고, 면제율만의 경우도 따로 둔다', () => {
  const rate = {label: '해외 가맹점', spendUnit: 100, rewardUnits: 2, rewardUnit: '원', unitValue: 1, minimumSpend: 0, monthlyCapValue: null, sourceUrl: 'x', note: '', verified: true};
  const withRate = card({minimumSpend: 0, rewardRates: [rate], rewardModelComplete: true, overseasFeeWaiver: waiver()});
  assert.ok(Math.abs(bestPicking(withRate).value - 3.2) < 1e-9);
  const plain = card({minimumSpend: 0, rewardRates: [{...rate, label: '국내 가맹점', rewardUnits: 0.3}], rewardModelComplete: true, overseasFeeWaiver: waiver()});
  const best = bestPicking(plain);
  assert.equal(best.scenario.label, '해외 결제 수수료 면제');
  assert.equal(best.value, 1.2);
});

test('요율 줄에 이미 확인된 수수료 면제가 있으면 두 번 더하지 않는다', () => {
  const rate = {label: '해외 기본 적립', spendUnit: 100, rewardUnits: 3, rewardUnit: '원', unitValue: 1, minimumSpend: 0, monthlyCapValue: null, sourceUrl: 'x', note: '', verified: true,
    feeWaiver: {label: '해외 수수료 면제', rate: 1.25, minimumSpend: 0, channel: '해외', sourceUrl: 'x', note: '', verified: true}};
  const c = card({minimumSpend: 0, rewardRates: [rate], rewardModelComplete: true, overseasFeeWaiver: waiver({rate: 1.25})});
  assert.equal(Math.max(...pickingOptions(c).map(o => o.value)), 4.25);
});

test('계산기: 해외결제에 수수료 면제를 혜택과 함께 더한다', () => {
  const c = card({minimumSpend: 0, overseasFeeWaiver: waiver(),
    rewardRates: [{label: '해외 가맹점', spendUnit: 100, rewardUnits: 2, rewardUnit: '원', unitValue: 1, minimumSpend: 0, monthlyCapValue: 10000, sourceUrl: 'x', note: '', verified: true}]});
  const pick = engine.rankPayment([c], 100000, 'overseas')[0];
  assert.equal(pick.benefit, 2000 + 1200);
  assert.match(pick.ruleLabel, /해외 결제 수수료 면제/);
  // 면제만 있는 카드도 해외결제 순위에 든다
  const only = card({id: 't-2', name: '면제만', minimumSpend: 0, overseasFeeWaiver: waiver()});
  assert.equal(engine.rankPayment([only], 100000, 'overseas')[0].benefit, 1200);
  assert.equal(engine.rankPayment([only], 100000, 'online').length, 0);
  const profile = engine.cardProfile(c);
  const month = engine.cardMonthlyBenefit(profile, 500000, Object.fromEntries(engine.CATEGORIES.map(x => [x.id, x.id === 'overseas' ? 100 : 0])));
  assert.equal(Math.round(month.benefit), 10000 + 6000);
});
