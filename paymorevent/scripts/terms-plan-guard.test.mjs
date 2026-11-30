import assert from 'node:assert/strict';
import test from 'node:test';
import {applyTermsPlans} from './verified-card-rules.mjs';

const id = 'fixture';
const existing = {id, rewardComponentsPending: true};
const plans = [{verified: true, rules: [{spendExcluded: false}]}];
const patch = {spendingPlans: plans, rewardComponentsPending: false};
const apply = (card, rule = patch) => applyTermsPlans([card], {patches: {[id]: rule}})[0];

test('a generated picking plan cannot clear fee review in list or detail', () => {
  assert.deepEqual(apply(existing), existing);
  const detail = {id, feeWaivers: [{verified: false}]};
  assert.deepEqual(apply(detail), detail);
  assert.deepEqual(apply({id}), {id, spendingPlans: plans});
});

test('an automatic plan with unverified included spend cannot override an exclusion', () => {
  const card = {id, benefitSpendExcluded: true};
  assert.deepEqual(apply(card), card);
  assert.deepEqual(apply({id}, {...patch, benefitSpendExcluded: true}), {id});
});
