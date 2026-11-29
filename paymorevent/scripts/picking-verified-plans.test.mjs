import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyTermsRules, readTermsRules, readVerifiedCardRules } from './verified-card-rules.mjs';

test('verified manual plan cannot be overwritten by stale auto conversion', () => {
  const verified = {id:'test', rewardRates:[], spendingPlans:[{verified:true}], rewardCoveragePending:false};
  const auto = {patches:{test:{rewardRates:[{rewardUnit:'원'}], rewardCoveragePending:true}}};
  assert.equal(applyTermsRules([verified],auto)[0],verified);
  assert.equal(applyTermsRules([{...verified,spendingPlans:[{verified:false}]}],auto)[0].rewardRates[0].rewardUnit,'원');
});

test('historical auto rows cannot overwrite exact reviewed Hyundai cards', () => {
  const ids=['hyundai-mimb','hyundai-smekkob','hyundai-smekkobp','hyundai-smecn'];
  const {patches}=readVerifiedCardRules();
  const cards=ids.map(id=>({id,...patches[id]}));
  assert.deepEqual(applyTermsRules(cards,readTermsRules()),cards);
  const budget=patches['hyundai-mimb'].spendingPlans.find(p=>p.minimumSpend===1000000);
  assert.equal(budget.rules[0].maxSpend,200000);
  assert.equal(Math.round(budget.rules[0].monthlyCap*1.5),10000);
});
