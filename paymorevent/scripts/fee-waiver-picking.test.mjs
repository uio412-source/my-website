// 목록과 상세 피킹률이 같은지: 확인 안 된 수수료 면제(feeWaivers)가 남은 상세 원본도,
// 검수 계획이 rewardComponentsPending:false로 모델 완성을 적었으면 면제분만 빼고 계산합니다(2026-12-11).
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createJiti} from 'jiti';

const jiti = createJiti(import.meta.url, {moduleCache: false});
const {pickingOptions, bestPicking} = await jiti.import('../lib/catalog-model.ts');

const plan = {label: '전월 30만원', minimumSpend: 300000, budget: 300000, verified: true, exclusiveStreamsVerified: true, groups: [],
  rules: [{id: 'a', label: '편의점 5%', ratePercent: 5, monthlyCap: 5000, groupIds: [], sourceUrl: 'https://example.com', note: ''}],
  sourceUrl: 'https://example.com', notes: []};
const card = extra => ({id: 't-1', issuer: '테스트', name: '테스트 카드', type: 'debit', annualFeeMin: 0, benefits: [], minimumSpend: 300000,
  spendExclusions: [], benefitExclusions: [], description: '', sourceUrl: 'https://example.com', tags: [], rewardRates: [],
  spendingPlans: [plan], rewardModelComplete: true, feeWaivers: [{label: '해외 수수료 면제', verified: false}], ...extra});

test('검수 계획이 모델 완성을 적으면 확인 안 된 수수료 면제는 빼고 계산한다', () => {
  const best = bestPicking(card({rewardComponentsPending: false}));
  assert.ok(best && best.value > 0);
  assert.ok(best.scenario.assumptions.some(a => a.includes('수수료 혜택은 계산에서 뺐어요')));
});

test('모델 완성 표시가 없으면 예전처럼 계산을 보류한다', () => {
  assert.deepEqual(pickingOptions(card({})), []);
  assert.deepEqual(pickingOptions(card({rewardComponentsPending: true})), []);
});
