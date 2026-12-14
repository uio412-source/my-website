import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createJiti} from 'jiti';
import {listCard} from './card-list.mjs';
import {readCardDetails} from './card-details.mjs';
import {attachTerms, readCardTerms} from './card-terms.mjs';
import {attachRuleTerms} from './rule-terms.mjs';
import {applyVerifiedCardRules, readVerifiedCardRules} from './verified-card-rules.mjs';

const {pickingOptions, bestPicking} = await createJiti(import.meta.url).import('../lib/catalog-model.ts');
const rules = readVerifiedCardRules();
const raw = JSON.parse(readFileSync(new URL('../data/catalog-snapshot.json', import.meta.url)));
const detail = new Map(readCardDetails(rules).cards.map(c => [c.id, c]));
const reviewed = applyVerifiedCardRules(raw.cards, rules, {summary:true});
const list = attachRuleTerms(attachTerms(reviewed, readCardTerms()).cards).cards.map(c => listCard(c, {}));
const options = c => pickingOptions(c).map(({value, scenario:s}) =>
  [s.label, s.minimumEligibleSpend, s.monthlySpend, s.monthlyBenefit, value.toFixed(8)]);

test('목록·비교와 상세에서 모든 카드의 피킹률 구간, 분모, 월 혜택이 일치한다', () => {
  assert.equal(list.length, detail.size);
  const mismatch = list.filter(c => !detail.has(c.id) || JSON.stringify(options(c)) !== JSON.stringify(options(detail.get(c.id))));
  assert.deepEqual(mismatch.map(c => c.id), []);
});

test('모든 피킹률의 분모·구성액을 검산하고 공개 AI 데이터와 대조한다', () => {
  const exported = JSON.parse(readFileSync(new URL('../public/ai/cards.json', import.meta.url)));
  const rates = new Map(exported.cards.map(c => [c.id, c.pickingRate]));
  assert.equal(rates.size, list.length);
  for (const c of list) {
    assert.ok(rates.has(c.id), c.id);
    const best = bestPicking(c);
    if (!best) assert.equal(rates.get(c.id), undefined, c.id);
    else assert.ok(Math.abs(best.value - rates.get(c.id)) < 1e-6, c.id);
    for (const {value, scenario:s} of pickingOptions(c)) {
      if (s.calculation === 'unit-rate') continue;
      assert.ok(s.monthlySpend > 0 && s.monthlySpend >= s.minimumEligibleSpend, c.id);
      assert.ok(Math.abs(value - s.monthlyBenefit * 100 / s.monthlySpend) < 1e-6, c.id);
      if (s.components?.length) assert.ok(Math.abs(s.monthlyBenefit - s.components.reduce((sum, x) => sum + x.amount, 0)) < .01, c.id);
    }
  }
});

test('전 카드: 실적 제외 구간의 분모는 인정 실적과 혜택 매출을 모두 충당한다', () => {
  const exported = JSON.parse(readFileSync(new URL('../public/ai/cards.json', import.meta.url)));
  const flags = new Map(exported.cards.map(c => [c.id,c.benefitSpendExcluded]));
  for (const c of list) {
    assert.equal(flags.get(c.id), c.benefitSpendExcluded !== false, c.id);
    for (const {scenario:s} of pickingOptions(c)) {
      const min = s.minimumEligibleSpend ?? 0;
      if (!min || !s.monthlyBenefit) continue;
      const plan = c.spendingPlans?.find(p=>s.label === p.label || s.label.startsWith(`${p.label} · 해외 결제 수수료 면제`));
      const rate = c.rewardRates?.find(r=>r.label===s.label && r.minimumSpend===min);
      const exception = s.spendExcluded === false || c.benefitSpendExcluded === false ||
        plan?.rules.some(r=>r.spendExcluded === false) || rate?.spendExcluded === false;
      if (!exception) assert.ok(s.monthlySpend > min, `${c.id}: ${s.label} 실적 재사용`);
      if (s.benefitSpend > 0 && !exception) assert.ok(s.monthlySpend + .001 >= min + s.benefitSpend, c.id);
    }
  }
  const snapshot = {verified:true,maximumVerified:true,calculation:'tier-cap',basis:'minimum-tier',label:'실적 제외',
    minimumEligibleSpend:100000,benefitSpend:33334,monthlyBenefit:10000,totalSpend:110000,monthlySpend:110000,assumptions:[]};
  const result = bestPicking({id:'regression',benefits:[],pickingScenarios:[snapshot]});
  assert.equal(result.scenario.totalSpend, 133334, '할인액만 더한 기존 분모는 원매출 기준으로 보정');
});

test('비교·상세: 개이득 원매출 제외 판정과 약관상 포함 예외를 구분한다', async () => {
  const {paymentCheck} = await createJiti(import.meta.url).import('../lib/card-themes.ts');
  for (const c of detail.values()) {
    const result = paymentCheck(c, '할인받은 이용금액');
    if (c.benefitSpendExcluded != null) assert.equal(result.spend, c.benefitSpendExcluded ? 'excluded' : 'allowed', c.id);
    if (c.id === 'post-660109442101' || c.id === 'post-660109442401') {
      assert.equal(result.spend, 'excluded');
      assert.match(result.spendEvidence, /원매출/);
    }
  }
});

test('개이득 둘째 달: 실적 10만원은 혜택에 다시 쓰지 않고 특화 원매출 전체를 더한다', () => {
  for (const id of ['post-660109442101', 'post-660109442401']) {
    const card = detail.get(id), best = bestPicking(card);
    assert.equal(best?.scenario.minimumEligibleSpend, 100000);
    assert.equal(best.scenario.totalSpend, 100000 + Math.ceil(10000 / 0.3));
    assert.equal(best.scenario.monthlyBenefit, 10000);
    assert.equal(best.value.toFixed(2), '7.50');
    assert.equal(best.scenario.benefitSpend, 33334);
    assert.equal(best.scenario.totalSpend - best.scenario.benefitSpend, 100000);
    assert.ok(pickingOptions(card).some(o => o.value === 0.3 && !o.scenario.minimumEligibleSpend));
    assert.ok(card.spendExclusions.some(x => x.includes('원매출')));
  }
});

test('탑마트는 수·목 조건을 지키고 교통할인을 무실적 요율로 쓰지 않는다', () => {
  for (const [id, base, wed] of [['shinhan-202103120001',1.5,2], ['shinhan-202103120002',2,2.5], ['shinhan-202103120003',1,1.2]]) {
    const card = detail.get(id), options = pickingOptions(card);
    const noMinimum = options.filter(o => !o.scenario.minimumEligibleSpend);
    assert.equal(Math.max(...noMinimum.map(o => o.value)), base);
    const plans = options.filter(o => o.scenario.monthlySpend);
    const tiers = card.type === 'credit' ? [[300000,3000],[500000,5000]] : [[300000,0]];
    assert.equal(plans.length, tiers.length);
    for (const [min, cap] of tiers) {
      const row = plans.find(o => o.scenario.minimumEligibleSpend === min).scenario;
      assert.equal(row.monthlySpend, min + min + (cap ? 100000 : 0));
      assert.equal(Math.round(row.monthlyBenefit), min * wed / 100 + cap);
    }
  }
});

test('나라사랑 3종: 군마트 일 한도와 월 공용 한도, Life 5개 실적 구간을 구분한다', () => {
  for (const id of ['shinhan-202511280001','shinhan-202606170001','shinhan-202608120001']) {
    const c = detail.get(id);
    assert.deepEqual(c.spendingPlans.map(p => p.minimumSpend), [100000,200000,500000,700000,1000000]);
    for (const [idx, plan] of c.spendingPlans.entries()) {
      const px = plan.rules.filter(r => r.label.includes('군마트'));
      const life = plan.rules.find(r => r.label.startsWith('대중교통'));
      assert.ok(px.some(r => r.label.includes('3만원 이상')));
      assert.ok(!px.some(r => r.label.includes('3만원 미만') && r.monthlyCap > 31000));
      const pool = px[0].groupIds[0];
      assert.ok(pool && px.every(r => r.groupIds.includes(pool)));
      assert.equal(plan.groups.find(g => g.id === pool).cap, 100000);
      assert.equal(plan.groups.find(g => life.groupIds.includes(g.id)).cap, [5000,20000,30000,40000,50000][idx]);
    }
  }
});

test('BC 4번째 구간: KaPick 생픽은 별도 한도, SEVEN FLEX는 월 통합 한도를 쓴다', () => {
  const pick = detail.get('bc-103862');
  assert.deepEqual(pick.spendingPlans.map(p => p.minimumSpend), [150000,300000,600000,1000000]);
  assert.deepEqual(pick.spendingPlans.map(p => p.rules.find(r => r.label.startsWith('생픽 '))?.monthlyCap), [3000,3000,6000,6000]);
  const flex = detail.get('bc-101883');
  assert.deepEqual(flex.spendingPlans.map(p => p.groups[0].cap), [10000,20000,30000,50000]);
  assert.equal(bestPicking(flex).scenario.monthlyBenefit, 50000);
  assert.equal(bestPicking(flex).scenario.minimumEligibleSpend, 1200000);
});

test('실적 조건이 있는 무한도 할인도 원매출과 실적을 분리한다', () => {
  const basis = {label:'온라인 할인', minimumSpend:300000, monthlyCapValue:null, spendUnit:100, rewardUnits:2, rewardUnit:'원', unitValue:1, verified:true};
  const c = {id:'regression', rewardModelComplete:true, rewardRates:[basis], benefits:[]};
  assert.equal(bestPicking(c).value, 1);
  assert.equal(bestPicking(c).scenario.totalSpend, 600000);
  assert.equal(bestPicking({...c,benefitSpendExcluded:false}).value, 2);
  assert.equal(bestPicking({...c,rewardRates:[{...basis, minimumSpend:0}]}).value, 2);
});

test('피킹률 표의 결제액·혜택금은 원 단위로 표시하고 목록 기본률을 보존한다', async () => {
  const {won, highlights} = await createJiti(import.meta.url).import('../lib/mc-text.ts');
  assert.equal(won(133334), '133,334원');
  assert.equal(won(10300), '10,300원');
  assert.equal(won(300000), '30만원');
  const card = list.find(c => c.id === 'post-660109442101');
  assert.equal(highlights(card)[0], '국내 전 가맹점 0.3%');
});

test('해외 면제 누락과 미확인 면제 보류를 구분한다', () => {
  const card = list.find(c => c.id === 'hana-17811');
  assert.equal(bestPicking(card)?.value, 1.2);
  assert.equal(bestPicking({...card, overseasFeeWaiver:undefined, feeWaivers:undefined, rewardComponentsPending:true}), null);
  const travel = list.find(c => c.id === 'kb-09563');
  assert.equal(bestPicking(travel).value.toFixed(2), '4.58');
  assert.equal(bestPicking({...travel, overseasFeeWaiver:undefined}).value.toFixed(2), '3.33');
});
