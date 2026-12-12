import {readFileSync} from 'node:fs';

// data/picking-review.json: hand-checked corrections to the picking-rate inputs.
// Applied after verified-card-rules so list and detail pages read the same values.
export function readPickingReview() {
  return JSON.parse(readFileSync(new URL('../data/picking-review.json', import.meta.url), 'utf8'));
}

export function applyPickingReview(cards, review) {
  const byId = new Map(cards.map((card, i) => [card.id, i]));
  const out = [...cards];
  const edit = (id, fn) => {
    if (!byId.has(id)) throw new Error(`picking-review.json: unknown card ${id}`);
    const i = byId.get(id);
    out[i] = fn(out[i]);
  };
  for (const [id, patch] of Object.entries(review.cardOverrides ?? {})) edit(id, card => ({...card, ...patch}));
  for (const id of review.benefitSpendExcluded.cards) edit(id, card => ({...card, benefitSpendExcluded: true}));
  // 원문에 '할인(캐시백) 적용 금액도 실적에 포함'이 있는 카드 — 둘째 달 기준 기본값(실적 제외)의 예외
  for (const id of review.benefitSpendIncluded?.cards ?? []) edit(id, card => ({...card, benefitSpendExcluded: false}));
  // 해외 결제 수수료 면제(HJ 2026-12-12): 카드 단위 값. 계산은 catalog-model.ts pickingOptions·spend-engine.ts가 합니다.
  for (const [id, waiver] of Object.entries(review.overseasFeeWaivers?.cards ?? {})) edit(id, card => ({...card, overseasFeeWaiver: waiver}));
  for (const fix of review.rules) {
    const re = new RegExp(fix.label);
    for (const id of fix.cards) edit(id, card => {
      let hits = 0;
      const rewardRates = (card.rewardRates ?? []).map(rate => re.test(rate.label) ? (hits++, {...rate, ...fix.set}) : rate);
      if (!hits) throw new Error(`picking-review.json: no rule /${fix.label}/ on ${id}`);
      return {...card, rewardRates};
    });
  }
  // 정리본에서 쿠폰형·현장할인형으로 판정한 혜택 줄 (tools/data/coupon_onsite.py, Ahn 결정 2026-12-01 17:01).
  for (const fix of review.plans) edit(fix.card, card => {
    let hit = false;
    const spendingPlans = (card.spendingPlans ?? []).map(plan => {
      if (plan.label !== fix.plan) return plan;
      hit = true;
      const rules = plan.rules.map(rule => {
        const set = fix.rules?.[rule.id];
        return set ? {...rule, ...set} : rule;
      });
      for (const id of Object.keys(fix.rules ?? {})) if (!plan.rules.some(rule => rule.id === id)) throw new Error(`picking-review.json: no rule ${id} in ${fix.card} ${fix.plan}`);
      return {...plan, notes: fix.notes ? [...(plan.notes ?? []), ...fix.notes] : plan.notes, groups: fix.groups ? [...plan.groups.filter(g => !fix.groups.some(n => n.id === g.id)), ...fix.groups] : plan.groups, rules: [...rules, ...(fix.add ?? [])]};
    });
    if (!hit) throw new Error(`picking-review.json: no plan "${fix.plan}" on ${fix.card}`);
    return {...card, spendingPlans};
  });
  for (const fix of review.termsExclusions ?? []) edit(fix.card, card => markTermsExclusion(card, fix.label, fix.reason));
  return out;
}

// picking_audit.py mark_terms_exclusion 과 같은 동작: 같은 이름의 요율·배분 규칙·시나리오에 pickingExclude.
// 손 검수로 pickingExclude:false(남김)를 적은 줄은 그대로 둡니다.
const sameBenefit = (label, name) => !!label && (label === name || label.startsWith(name + ' '));
export function markTermsExclusion(card, name, reason) {
  const mark = item => item.pickingExclude === false ? item : {...item, pickingExclude: reason};
  const out = {...card};
  if (card.rewardRates) out.rewardRates = card.rewardRates.map(r => sameBenefit(r.label, name) ? mark(r) : r);
  if (card.spendingPlans) out.spendingPlans = card.spendingPlans.map(p => ({...p, rules: p.rules.map(r => sameBenefit(r.label, name) ? mark(r) : r)}));
  if (card.pickingScenarios) out.pickingScenarios = card.pickingScenarios.map(s => s.components?.some(part => sameBenefit(part.label, name))
    ? {...s, components: s.components.map(part => sameBenefit(part.label, name) ? mark(part) : part)}
    : s.benefitScope === name || sameBenefit(s.label, name) ? mark(s) : s);
  return out;
}
