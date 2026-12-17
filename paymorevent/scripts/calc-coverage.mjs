// 카드 계산기가 상품설명서 값으로 정확히 계산할 수 있는 카드가 몇 장인지 셉니다.
//   node --experimental-strip-types paymorevent/scripts/calc-coverage.mjs [--list 확인필요|모델없음|한도미상]
// data/card-terms.json은 배포 때 tools/data/inbox.py merge가 만듭니다. 없으면 정리본 없이 셉니다.
import {readFileSync} from 'node:fs';
import {attachTerms, readCardTerms} from './card-terms.mjs';
import {attachRuleTerms} from './rule-terms.mjs';
import {applyVerifiedCardRules, readVerifiedCardRules} from './verified-card-rules.mjs';
import {cardProfile} from '../lib/spend-engine.ts';

const snapshot = JSON.parse(readFileSync(new URL('../data/catalog-snapshot.json', import.meta.url), 'utf8'));
const terms = readCardTerms();
const withRules = applyVerifiedCardRules(snapshot.cards, readVerifiedCardRules(), {summary: true});
const {cards, stats} = attachRuleTerms(attachTerms(withRules, terms).cards);

const groups = {'완전 계산': [], '확인 필요': [], '한도미상': [], '모델없음': []};
let restricted = 0, perPayment = 0;
for (const card of cards) {
  if (card.discontinuedAt !== undefined) continue;
  if (card.issueTarget) restricted++;
  const verified = (card.spendingPlans ?? []).some(p => p.verified) || (card.rewardRates ?? []).some(r => r.verified);
  if (!verified) { groups['모델없음'].push(card); continue; }
  const profile = cardProfile(card);
  if (!profile.rules.length) { groups['한도미상'].push(card); continue; }
  if (profile.rules.some(r => r.txCap !== null || r.txSpendCap !== null)) perPayment++;
  const complete = card.rewardModelComplete && !card.rewardCoveragePending && !card.rewardComponentsPending;
  (complete && !profile.rules.some(r => r.unchecked) ? groups['완전 계산'] : groups['확인 필요']).push(card);
}
const total = Object.values(groups).reduce((n, g) => n + g.length, 0);
const pct = n => `${(n / total * 100).toFixed(1)}%`;
console.log(`발급 중 카드 ${total}장 (상품설명서 정리본 ${terms.length}종)`);
for (const [name, list] of Object.entries(groups)) console.log(`  ${name.padEnd(6)} ${String(list.length).padStart(5)}장 ${pct(list.length)}`);
console.log(`  건당 한도·1회 이용금액 한도가 걸린 카드 ${perPayment}장 · 발급 대상 제한 ${restricted}장`);
console.log(`  계산 규칙 ${stats.rules}줄 중 정리본과 맞춘 줄 ${stats.matched} · 건당 한도 ${stats.perPaymentCap} · 1회 이용금액 한도 ${stats.perPaymentSpendCap} · 가맹점 목록 ${stats.merchantOnly}`);
const flag = process.argv.indexOf('--list');
if (flag > 0) for (const card of groups[process.argv[flag + 1]] ?? []) console.log(`${card.id}\t${card.issuer}\t${card.name}`);
