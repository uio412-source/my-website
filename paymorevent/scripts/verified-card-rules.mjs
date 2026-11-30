import {existsSync, readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {applyPickingReview, readPickingReview} from './picking-review.mjs';
import {applyReviewedIssuance} from './issuance-status.mjs';

// Build the list and detail pages from the same reviewed product records.
export function readVerifiedCardRules() {
  const path = new URL('../data/verified-card-rules.json.gz', import.meta.url);
  return JSON.parse(gunzipSync(readFileSync(path)));
}

// 상품설명서 정리본(data/card-terms.json)에서 기계 변환한 요율 모델(tools/data/terms_to_rules.py).
// 요율 모델이 아직 없는 카드에만 붙습니다 — 손으로 검수한 값(verified-card-rules·picking-review)이 먼저입니다.
export function readTermsRules() {
  const path = new URL('../data/terms-rules.json.gz', import.meta.url);
  if (!existsSync(path)) return {patches: {}};
  return JSON.parse(gunzipSync(readFileSync(path)));
}

export function applyTermsRules(cards, {patches}) {
  if (!patches || !Object.keys(patches).length) return cards;
  return cards.map(card => {
    const patch = patches[card.id];
    if (!patch || card.rewardRates?.length || card.spendingPlans?.some(plan => plan.verified)) return card;
    return {...card, ...patch};
  });
}

// 상품설명서 혜택 표를 기계 변환한 배분 계획(tools/data/terms_to_plans.py).
// 손 검수한 배분 계획이 있는 카드는 건드리지 않습니다.
export function readTermsPlans() {
  const path = new URL('../data/terms-plans.json.gz', import.meta.url);
  if (!existsSync(path)) return {patches: {}};
  return JSON.parse(gunzipSync(readFileSync(path)));
}

export function applyTermsPlans(cards, {patches}) {
  if (!patches || !Object.keys(patches).length) return cards;
  return cards.map(card => {
    const patch = patches[card.id];
    if (!patch || card.spendingPlans?.some(plan => plan.verified)) return card;
    // Generating a spend plan cannot establish fee terms which still need review.
    if (card.rewardComponentsPending || card.feeWaivers?.some(fee => !fee.verified)) return card;
    // A card-level excluded-spend warning plus explicit included streams is ambiguous.
    // Preserve already-reviewed data rather than silently putting those purchases in the budget.
    const excluded = patch.benefitSpendExcluded ?? card.benefitSpendExcluded;
    if (excluded && patch.spendingPlans?.some(plan => plan.rules.some(rule => rule.spendExcluded === false))) return card;
    const {rewardComponentsPending: _ignored, ...calculation} = patch;
    return {...card, ...calculation};
  });
}

export function applyVerifiedCardRules(cards, {patches}, {summary = false} = {}, termsRules = readTermsRules()) {
  const remaining = new Map(Object.entries(patches));
  const result = cards.map((card) => {
    const patch = remaining.get(card.id);
    if (!patch) return card;
    remaining.delete(card.id);
    if (!summary) return {...card, ...patch};

    const {documents, policyNotes, ...fields} = patch;
    const updated = {...card, ...fields};
    if (patch.benefits) {
      updated.benefitCount = patch.benefits.length;
      updated.searchText = [card.searchText, ...patch.benefits.map((benefit) => benefit.title)].filter(Boolean).join(' ');
    }
    return updated;
  });
  if (remaining.size) throw new Error('Verified rules without matching product IDs: '+[...remaining.keys()].join(', '));
  // 기계 변환한 요율 모델은 손 검수 패치 뒤에, 아직 요율이 없는 카드에만.
  const withTerms = applyTermsPlans(applyTermsRules(result, termsRules), readTermsPlans());
  // Hand-checked picking-rate corrections (data/picking-review.json) go on top.
  return applyReviewedIssuance(applyPickingReview(withTerms, readPickingReview()));
}
