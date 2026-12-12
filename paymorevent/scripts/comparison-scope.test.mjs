import {test} from 'node:test';
import assert from 'node:assert/strict';
import {purchaseScope, mainBenefits} from '../lib/comparison-scope.ts';

const card = (terms = {}) => ({
  brands: ['Visa'], benefits: [], spendExclusions: [], benefitExclusions: [],
  terms: {table: true, benefits: [], ...terms},
});

test('해외 수수료와 충전·고속버스는 해외 결제와 일반 교통비에서 분리한다', () => {
  const c = card({spendExclusions: ['해외서비스 수수료', '교통카드 충전', '고속버스']});
  assert.equal(purchaseScope(c, '해외').spend, '미확인');
  assert.equal(purchaseScope(c, '교통비').spend, '미확인');
  assert.equal(purchaseScope({...c, brands:['국내전용']}, '해외').benefit, '해당 없음');
});

test('실적 제외와 교통 할인은 동시에 표시할 수 있다', () => {
  const c = card({spendExclusions:['대중교통'], benefits:[{label:'대중교통', place:'버스·지하철', value:'10%', valueType:'할인'}]});
  const result = purchaseScope(c, '교통비');
  assert.equal(result.spend, '제외');
  assert.equal(result.benefit, '조건부');
  assert.ok(result.evidence.some(t => t.includes('버스·지하철')));
  assert.deepEqual(mainBenefits(c), ['대중교통 10% 할인']);
});

test('해외 제외 문구가 혜택으로 바뀌지 않고, 혼합된 조건은 단정하지 않는다', () => {
  const c = card({spendInclusions:['해외 이용금액(매출일자 기준)'], benefitExclusions:['해외 가맹점 이용금액'],
    benefits:[{label:'간편결제', place:'국내 가맹점(해외 가맹점 제외)', value:'10%'}]});
  assert.equal(purchaseScope(c, '해외').spend, '인정');
  assert.equal(purchaseScope(c, '해외').benefit, '제외');
  c.terms.spendExclusions = ['해외 일시불의 할부 전환 거래'];
  assert.equal(purchaseScope(c, '해외').spend, '조건부');
});
