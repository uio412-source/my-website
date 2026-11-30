import type {Card, Offer} from './catalog-types';

type RewardUnit = 'naver-pay-point' | 'krw-cashback' | 'krw-statement-credit' | 'krw-voucher';
export type BenefitSuggestion = {
  id: string; cardId: string; variantCardIds?: string[]; eventId: string; supportingEventId?: string;
  brand: string; startsAt: string; endsAt: string; thresholdWon: number; spendScope: 'single' | 'cumulative';
  eventReward: {amount: number; unit: RewardUnit}; cardBenefit: string; stacking: 'confirmed' | 'conditional';
  conditions: string[]; feeText?: string; verifiedAt: string; sources: {card: string; event: string}; priority?: number;
};
export type MineSuggestion = {data: BenefitSuggestion; cards: Card[]; verifyBrand: boolean; stackConfirmed: boolean};

export const kstToday = () => new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
const nonempty = (v: unknown): v is string => typeof v === 'string' && !!v.trim();
const validDay = (v: unknown): v is string => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(v + 'T00:00:00Z');
  return Number.isFinite(+d) && d.toISOString().slice(0, 10) === v;
};
const positive = (v: unknown) => typeof v === 'number' && Number.isSafeInteger(v) && v > 0;
const url = (v: unknown) => {
  if (!nonempty(v)) return '';
  try {
    const u = new URL(v);
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return '';
    u.hash = '';
    u.searchParams.sort();
    return u.href;
  } catch { return ''; }
};
const brandKey = (v: string) => {
  const n = v.toLowerCase().replace(/[\s._-]/g, '');
  if (/^(?:mastercard|master|마스터카드|마스터)$/.test(n)) return 'mastercard';
  if (/^(?:amex|americanexpress|아멕스)$/.test(n)) return 'amex';
  if (/^(?:unionpay|유니온페이|은련)$/.test(n)) return 'unionpay';
  return n === '비자' ? 'visa' : n;
};
const units: Record<RewardUnit, string> = {
  'naver-pay-point': ' 네이버페이P', 'krw-cashback': '원 캐시백', 'krw-statement-credit': '원 청구할인', 'krw-voucher': '원 상품권',
};
const numberLabel = (n: number) => n % 10000 === 0 ? `${n / 10000}만` : n.toLocaleString('ko-KR');
export const suggestionSpend = (d: BenefitSuggestion) => `${numberLabel(d.thresholdWon)}원 이상 ${d.spendScope === 'cumulative' ? '누적 결제' : '한 번에 결제'}`;
export const suggestionReward = (d: BenefitSuggestion) => numberLabel(d.eventReward.amount) + units[d.eventReward.unit];

function activeVerified(o: Offer | undefined, today: string): o is Offer {
  return !!o && o.kind === 'card' && o.verificationLevel === 'official_detail' && o.annualFeeOnly !== true &&
    (o.status === 'active' || o.status === 'upcoming') && validDay(o.startsAt) && validDay(o.endsAt) &&
    o.startsAt <= today && today <= o.endsAt;
}

// 추천은 편집 검수된 조합만. 기존 내 이벤트의 카드사명 유추나 비슷한 카드 이름은 사용하지 않음.
export function mineSuggestions(payload: unknown, mine: Card[], events: Offer[], today = kstToday()): MineSuggestion[] {
  const feed = payload as {schemaVersion?: number; suggestions?: BenefitSuggestion[]} | null;
  if (feed?.schemaVersion !== 1 || !Array.isArray(feed.suggestions) || !validDay(today)) return [];
  const byEvent = new Map(events.map(e => [e.id, e]));
  const matched: MineSuggestion[] = [];
  const seen = new Set<string>();
  for (const d of feed.suggestions.filter(Boolean).slice().sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0) ||
      String(a.endsAt).localeCompare(String(b.endsAt), 'en') || String(a.id).localeCompare(String(b.id), 'en'))) {
    if (!nonempty(d.id) || !nonempty(d.cardId) || !nonempty(d.eventId) || !nonempty(d.brand) ||
      seen.has(d.id) || !positive(d.thresholdWon) || !positive(d.eventReward?.amount) ||
      !Object.hasOwn(units, d.eventReward.unit) || !nonempty(d.cardBenefit) ||
      !['confirmed', 'conditional'].includes(d.stacking) || !['single', 'cumulative'].includes(d.spendScope) ||
      !validDay(d.verifiedAt) || !validDay(d.startsAt) || !validDay(d.endsAt) ||
      d.verifiedAt > today || d.startsAt > today || d.endsAt < today || !url(d.sources?.card) || !url(d.sources?.event) ||
      !Array.isArray(d.conditions) || !d.conditions.length || !d.conditions.every(nonempty) ||
      (d.variantCardIds != null && (!Array.isArray(d.variantCardIds) || !d.variantCardIds.every(nonempty)))) continue;
    const e = byEvent.get(d.eventId);
    if (!activeVerified(e, today) || e.startsAt! > d.startsAt || e.endsAt! < d.endsAt ||
        (validDay(e.verifiedAt) && e.verifiedAt > d.verifiedAt) ||
        url(e.sourceDetailUrl ?? e.sourceUrl) !== url(d.sources.event)) continue;
    if (d.supportingEventId) {
      const support = byEvent.get(d.supportingEventId);
      if (!activeVerified(support, today) || support.id === e.id || support.startsAt! > d.startsAt || support.endsAt! < d.endsAt ||
          (validDay(support.verifiedAt) && support.verifiedAt > d.verifiedAt) ||
          url(support.sourceDetailUrl ?? support.sourceUrl) !== url(d.sources.card)) continue;
    }
    const key = `${d.eventId}|${d.cardId}|${brandKey(d.brand)}`;
    if (seen.has(key)) continue;
    const ids = new Set([d.cardId, ...(d.variantCardIds ?? [])]);
    const cards = mine.filter(c => ids.has(c.id) && c.type === 'credit' && c.issuer === e.issuer &&
      c.brands.some(b => brandKey(b) === brandKey(d.brand)));
    if (!cards.length) continue;
    const verifyBrand = !cards.some(c => new Set(c.brands.map(brandKey)).size === 1);
    seen.add(key);
    seen.add(d.id);
    matched.push({data: d, cards, verifyBrand, stackConfirmed: d.stacking === 'confirmed'});
  }
  return matched;
}
