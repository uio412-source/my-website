import {createHash} from 'node:crypto';

// data/catalog-snapshot.json stays the source of truth for the card list.
// At build time this module derives the two light files the app downloads:
//   card-list.json   - what the list, its filters and sorting, and the detail
//                      pages' family/linked-event logic read from each card
//   card-search.json - the search text, which only the list's search box reads
// Everything else (prose, evidence, audit data) is shown only on a card's own
// page, which loads card-data/<id>.json.

export const CARD_LIST_FILE = 'card-list.json';
export const CARD_SEARCH_FILE = 'card-search.json';

const LIST_FIELDS = [
  // Identity, card families (cardFamilyKey, groupCards) and offerApplies
  'id', 'issuer', 'issuerGroup', 'name', 'type', 'familyId', 'familyName', 'searchAliases',
  // Filters
  'brands', 'annualFeeMin', 'minimumSpend', 'issuanceStatus', 'discontinuedAt', 'discontinuationSourceUrl', 'termsUrl',
  // Calculator: issue-target restriction (scripts/rule-terms.mjs)
  'issueTarget',
  // Benefit chips and hashtags (browseThemes, featureTags, cardThemes, benefitKinds)
  'tags', 'themeTags', 'benefitKinds', 'networkServices',
  // Picking rate (pickingOptions)
  'pickingScenarios', 'pickingSpendBasis', 'spendingPlans', 'benefitSpendExcluded', 'overseasFeeWaiver',
  'rewardModelComplete', 'rewardCoveragePending', 'rewardComponentsPending', 'sourceReviewPending',
];
// minimumSpend: 목록·비교 표의 전월실적을 상세와 같게(혜택별 실적 중 가장 작은 값) 보여 주려고
const BENEFIT_FIELDS = ['category', 'title', 'detail', 'kind', 'minimumSpend', 'rate'];
// Explanations attached to reward rules. The picking rate calculation never reads them.
const PROSE_FIELDS = new Set(['note', 'sourceUrl']);
const STATUSES = new Set(['allowed', 'excluded', 'unknown']);

const pick = (record, fields) => Object.fromEntries(fields.filter(field => record[field] !== undefined).map(field => [field, record[field]]));
const withoutProse = record => Object.fromEntries(Object.entries(record).filter(([field]) => !PROSE_FIELDS.has(field)));
// 정액·입장형 제외(lib/catalog-model.ts pickingExclusion)는 요율 note의 '연 n회'·'N원 ÷ 최소 결제'·적용처를 읽습니다.
// 목록과 상세가 같은 피킹률을 내도록 그런 단서가 있는 note만 남깁니다(판정보다 넓은 단서).
const FLAT_NOTE_HINT = /÷|쿠폰|현장|결제\s*가정|연\s*\d+\s*회|동반|무료|1\s*\+\s*1|패밀리|아웃백|빕스|VIPS|애슐리|CJ|플레이스|매드포갈릭|온더보더|계절밥상|TGI|베니건스|토니로마스|레스토랑|뷔페|다이닝|영화|극장|CGV|메가|시네마|씨네|전시|키즈|아쿠아|수족관|키자니아|찜질|사우나/i;

// The filters only compare spend/benefit verdicts. Sources and notes are shown
// in the detail page's eligibility table, which uses the full card.
function verdict(entry, where) {
  if (!STATUSES.has(entry?.spend) || !STATUSES.has(entry?.benefit)) throw new Error(`Unexpected payment eligibility: ${where}`);
  return {spend: entry.spend, benefit: entry.benefit};
}

export function listCard(card, cachedImages) {
  const slim = pick(card, LIST_FIELDS);
  // Same accepted terms used by the detail page; don't copy unbound terms or
  // infer a zero from a missing threshold. Compare and filter on the first tier.
  const termSpend = card.terms?.minimumSpend;
  if (termSpend != null) {
    const positive = [termSpend, ...card.terms.benefits.map(benefit => benefit.minimumSpend)]
      .filter(spend => typeof spend === 'number' && Number.isFinite(spend) && spend > 0);
    slim.minimumSpend = positive.length ? Math.min(...positive) : termSpend;
  }
  // CardArtwork prefers data/card-images.json; imageUrl only matters for cards it does not cover.
  if (!Object.hasOwn(cachedImages, card.id)) slim.imageUrl = card.imageUrl ?? null;
  slim.benefits = card.benefits.map(benefit => pick(benefit, BENEFIT_FIELDS));
  if (card.rewardRates) slim.rewardRates = card.rewardRates.map(rate => ({...withoutProse(rate), ...(FLAT_NOTE_HINT.test(rate.note ?? '') ? {note: rate.note} : {}), ...(rate.feeWaiver ? {feeWaiver: withoutProse(rate.feeWaiver)} : {})}));
  if (card.feeWaivers) slim.feeWaivers = card.feeWaivers.map(withoutProse);
  if (card.normalization) slim.normalization = {qualityScore: card.normalization.qualityScore};
  if (card.paymentEligibility) slim.paymentEligibility = Object.fromEntries(Object.entries(card.paymentEligibility).map(([theme, entry]) => [theme, verdict(entry, `${card.id} ${theme}`)]));
  if (card.eligibilityRules) slim.eligibilityRules = card.eligibilityRules.map(rule => ({item: rule.item, ...verdict(rule, `${card.id} ${rule.item}`)}));
  return slim;
}

/** Returns the derived files' contents and a content hash for cache busting. */
export function buildCardFiles(snapshot, cachedImages) {
  if (!Array.isArray(snapshot?.cards) || !snapshot.cards.length) throw new Error('catalog-snapshot.json has no cards');
  const ids = new Set();
  for (const card of snapshot.cards) {
    if (typeof card.id !== 'string' || ids.has(card.id)) throw new Error(`Invalid or duplicate card ID in catalog-snapshot.json: ${card.id}`);
    ids.add(card.id);
  }
  const list = JSON.stringify({cards: snapshot.cards.map(card => listCard(card, cachedImages))});
  // Same text the list's search joins in: c.searchText ?? c.description (join turns a missing value into '').
  const search = JSON.stringify({searchText: Object.fromEntries(snapshot.cards.map(card => [card.id, card.searchText ?? card.description ?? '']))});
  const version = createHash('sha256').update(list).update('\0').update(search).digest('hex').slice(0, 12);
  return {version, files: {[CARD_LIST_FILE]: list, [CARD_SEARCH_FILE]: search}};
}