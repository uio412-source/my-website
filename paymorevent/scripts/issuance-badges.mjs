// 발급 지원금 배지: data/issuance-events.json(네이버페이·카카오페이·아정당·뽐뿌 발급 이벤트)에서
// 카드마다 지금 진행 중인 이벤트 중 가장 큰 금액 하나를 골라 카드 ID별로 줄여 둡니다.
// 목록·카드 상세가 이 파일(issuance-badges.json) 하나만 받아 배지를 그립니다.
import {readFileSync} from 'node:fs';

const EVENT_FILE = 'data/issuance-events.json';
const OUT_FILE = 'issuance-badges.json';

const ISSUER = [
  [/^BC|비씨|바로/, 'BC카드'], [/NH|농협/, 'NH농협카드'], [/KB|국민/, 'KB국민카드'], [/IBK|기업은행/, 'IBK기업은행'],
  [/신한/, '신한카드'], [/삼성/, '삼성카드'], [/현대/, '현대카드'], [/롯데/, '롯데카드'], [/우리/, '우리카드'], [/하나/, '하나카드'],
];
const issuerKey = issuer => {
  const s = (issuer || '').replace(/\s+/g, '');
  for (const [re, name] of ISSUER) if (re.test(s)) return name;
  return s;
};
const nameKey = value => (value || '')
  .replace(/&(?:amp|#38);/g, '&')
  .replace(/\(주\)|주식회사/g, '')
  .replace(/\s+/g, '')
  .replace(/카드$/, '')
  .replace(/[()（）·・,.\-_/]/g, '')
  .toLowerCase();

/** 이벤트의 카드 이름 목록을 카드 DB의 상품 이름과 맞춥니다(같은 이름·부분 이름). */
function matchCards(cards, event) {
  const names = String(event.cardName ?? '').split(/[,、/]/).map(n => n.trim()).filter(Boolean);
  const issuerName = nameKey(event.issuer);
  const keys = names.map(nameKey).filter(k => k.length >= 4 && !(names.length === 1 && k === issuerName));
  // 카드 이름이 카드사 이름뿐인 이벤트('KB국민카드 최대 103만원')는 특정 상품 대상이 아니라
  // 카드사 전체 프로모션 최대치이므로 카드별 배지에 붙이지 않습니다(발급이벤트 표에서 봅니다).
  if (!keys.length) return [];
  const out = [];
  for (const card of cards) {
    const cardKeys = [card.familyName, card.name].filter(Boolean).map(nameKey);
    if (keys.some(k => cardKeys.some(c => c && (c === k || c.includes(k) || k.includes(c))))) out.push(card);
  }
  return out;
}

export function buildIssuanceBadges(snapshot, events, today) {
  const cards = snapshot.cards ?? [];
  const best = new Map();
  for (const event of events.events ?? []) {
    if (!(event.benefitAmount > 0)) continue;
    if (event.endsAt && event.endsAt < today) continue;
    if (event.startsAt && event.startsAt > today) continue;
    if (event.status === 'expired' || event.status === 'needs_review') continue;
    for (const card of matchCards(cards, event)) {
      if (issuerKey(card.issuer) !== issuerKey(event.issuer)) continue;
      if (card.discontinuedAt !== undefined) continue;
      const prior = best.get(card.id);
      if (prior && prior.amount >= event.benefitAmount) continue;
      best.set(card.id, {
        amount: event.benefitAmount,
        source: event.source,
        endsAt: event.endsAt ?? null,
        title: event.cardName || event.title,
        spendCondition: event.spendCondition ?? null,
        url: event.url ?? null,
      });
    }
  }
  return {
    updatedAt: events.updatedAt ?? today,
    cards: Object.fromEntries([...best.entries()].sort((a, b) => b[1].amount - a[1].amount)),
  };
}

/** 빌드(또는 dev 서버)에서 파일 내용 만들기 */
export function buildIssuanceBadgeFile(root = new URL('../', import.meta.url)) {
  const snapshot = JSON.parse(readFileSync(new URL('data/catalog-snapshot.json', root), 'utf8'));
  const events = JSON.parse(readFileSync(new URL(EVENT_FILE, root), 'utf8'));
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  return JSON.stringify(buildIssuanceBadges(snapshot, events, today));
}

export {OUT_FILE as ISSUANCE_BADGE_FILE};
