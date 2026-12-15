// 동일 상품군 묶음 처리 — Ahn 2026-12-15 "동일 상품군(부자되세요) 같은 혜택이면 묶음처리하자"
//
// 같은 상품군 카드(발급사·디자인만 다른 카드)가 목록에서 여러 줄을 차지하지 않도록,
// 아래 세 가지가 모두 맞을 때만 대표 카드 1장으로 묶습니다. 하나라도 다르면 따로 남깁니다.
//   ① 상품군 이름이 같다 — 발급사 접두어(BC·BNK·NH·iM·IBK…)와 괄호 부가표기((신용)·(체크)·(비씨)·(캐릭터형))를 뗀 이름
//   ② 혜택이 실질적으로 같다 — 카드 종류·전월실적·금액 조건·요율이 같고, 혜택마다 이름·설명의 말이 충분히 겹친다(아래 SIMILARITY)
//   ③ 같은 카드사 묶음(issuerGroup)이다 — BC 계열 지역은행처럼 한 상품군을 여러 은행이 발급하는 경우
// ② 덕분에 이름이 비슷해도 혜택이 다른 카드는 묶이지 않습니다. 예: 부자되세요 아파트카드는
// 농협(전월 40만/80만원, 하나로마트·클럽)과 iM(30만/60만원, 병원·약국)이 달라 각각 남습니다.
// 반대로 IBK·iM의 국민행복카드처럼 같은 정부 복지카드를 은행별로 문구만 다르게 적은 경우는 묶입니다.
//
// 피킹률은 묶음 판정에 쓰지 않습니다. 혜택이 같아도 연회비가 달라 피킹률은 다를 수 있고,
// 화면은 화면이 계산한 bestPicking 값을 그대로 보여 줍니다.
import type {Card} from './catalog-types';
import {cardFamilyKey, issuerGroup} from './catalog-model';

/** 상품명 앞에 붙는 발급사 이름. 같은 상품군을 여러 은행이 발급할 때 이름 앞에 붙습니다. */
const ISSUER_PREFIX = ['BC 바로', 'BNK', 'SC제일은행', 'IBK', 'NH', 'iM', 'MG', 'KB', 'BC'];

/** 괄호 부가표기: (신용)·(체크)·(비씨)·(캐릭터형)·(유류세 환급) 등 상품군이 아닌 변형 표기 */
const PARENTHETICAL = /\([^)]*\)/g;
/** 이름 비교에서 무시하는 글자 (띄어쓰기·가운뎃점·붙임표·전각 기호) */
const NAME_NOISE = /[\s·・,._\-－–~&＆＋+]/g;
/** 혜택 문구를 말(토큰)로 나눌 때 남기는 글자: 한글·영문·숫자 */
const WORD_SPLIT = /[^0-9a-z가-힣]+/;

/**
 * 혜택 문구가 '실질적으로 같다'고 보는 기준 (토큰 자카드 유사도).
 * 실측(2026-12-15 카드 DB): 같은 상품을 은행별로 적은 IBK·iM 국민행복카드 0.71~0.95,
 * 혜택이 다른 부자되세요 아파트카드(농협·iM) 0.10~0.17로 확실히 갈립니다.
 */
export const SIMILARITY = 0.65;

/** 같은 상품군인지 볼 때 비교하는 상품군 이름. 남는 글자가 없으면 ''. */
export function seriesKey(name: string): string {
  // 괄호 안에 발급사 이름이 들어간 이름도 있으므로 접두어를 먼저 떼고 괄호를 뗍니다.
  let text = name.toLowerCase().replace(NAME_NOISE, '');
  for (const prefix of ISSUER_PREFIX) {
    const token = prefix.toLowerCase().replace(NAME_NOISE, '');
    if (token && text.startsWith(token)) { text = text.slice(token.length); break; }
  }
  return text.replace(PARENTHETICAL, '').replace(NAME_NOISE, '').trim();
}

/** 요율 표기 비교용: '5%'·'5 %'·'5％'를 모두 '5'로 */
const rateKey = (rate: string | null | undefined) => (rate ?? '').toLowerCase().replace(WORD_SPLIT, '');

/**
 * 혜택 구조(거친 키): 혜택 줄 수와 요율 목록. 이게 다르면 문구를 볼 것도 없이 다른 혜택입니다.
 */
export function benefitShape(card: Pick<Card, 'benefits'>): string {
  return `${card.benefits.length}:${card.benefits.map(benefit => rateKey(benefit.rate)).sort().join(',')}`;
}

/** 혜택 한 줄의 말 묶음 (괄호 안 부연은 빼고, 한 글자 말은 버림 — '5%', '·' 같은 조각) */
function words(title: string | null | undefined, detail: string | null | undefined): Set<string> {
  const text = `${title ?? ''} ${detail ?? ''}`.toLowerCase().replace(PARENTHETICAL, ' ');
  return new Set(text.split(WORD_SPLIT).filter(word => word.length > 1));
}

function overlap(a: Set<string>, b: Set<string>): number {
  if (!a.size && !b.size) return 1;
  let shared = 0;
  for (const word of a) if (b.has(word)) shared++;
  return shared / (a.size + b.size - shared);
}

/** 혜택 내용이 실제로 있는지. 이름과 설명이 같은 소개 문구 한 줄뿐인 카드는
 * 혜택이 같다고 볼 근거가 없으므로 묶지 않습니다. */
function hasBenefitDetail(card: Pick<Card, 'benefits'>): boolean {
  return card.benefits.some(benefit => {
    if (rateKey(benefit.rate)) return true;
    const detail = (benefit.detail ?? '').toLowerCase().replace(/[\s·・,，.。()\[\]\-–~%％]/g, '');
    return detail.length >= 8 && detail !== (benefit.title ?? '').toLowerCase().replace(/[\s·・,，.。()\[\]\-–~%％]/g, '');
  });
}

/** 숫자 표기가 다른 금액도 원 단위로 맞추되, 문장 속 금액 순서를 보존합니다. */
function moneyKey(value: string | null | undefined): string {
  const normalized = (value ?? '').normalize('NFKC').replace(/(?<=\d),\s*(?=\d{3}\b)/g, '');
  return [...normalized.matchAll(/(?:(\d+(?:\.\d+)?)\s*만\s*)?(?:(\d+)\s*천\s*)?(\d+\s*)?원/g)]
    .filter(match => match[1] || match[2] || match[3])
    .map(match => Number(match[1] ?? 0) * 10000 + Number(match[2] ?? 0) * 1000 + Number(match[3] ?? 0))
    .join(',');
}

const capKey = (cap: string | null | undefined) =>
  (cap ?? '').replace(/(?<=\d),\s*(?=\d{3}\b)/g, '').normalize('NFKC').replace(/\s+/g, '');
type ComparableCard = Pick<Card, 'benefits' | 'type' | 'minimumSpend'>;

/** 두 카드의 혜택이 실질적으로 같은지: 혜택 줄 수·요율이 같고, 혜택마다 문구가 충분히 겹친다 */
export function sameBenefits(
  a: ComparableCard,
  b: ComparableCard,
  threshold = SIMILARITY,
): boolean {
  // Different credit/debit products can have identical summary text that omits issuer terms.
  if (a.type !== b.type || (a.minimumSpend ?? null) !== (b.minimumSpend ?? null)) return false;
  if (!a.benefits.length || !b.benefits.length) return false;
  if (benefitShape(a) !== benefitShape(b)) return false;
  const used = new Set<number>();
  for (const mine of a.benefits) {
    let best = -1;
    let bestScore = -1;
    const mineWords = words(mine.title, mine.detail);
    const mineAmounts = moneyKey(mine.detail);
    b.benefits.forEach((other, index) => {
      if (used.has(index) || rateKey(other.rate) !== rateKey(mine.rate)) return;
      if ((mine.minimumSpend ?? null) !== (other.minimumSpend ?? null) ||
          capKey(mine.cap) !== capKey(other.cap) || mineAmounts !== moneyKey(other.detail)) return;
      const score = overlap(mineWords, words(other.title, other.detail));
      if (score > bestScore) { bestScore = score; best = index; }
    });
    if (best < 0 || bestScore < threshold) return false;
    used.add(best);
  }
  return true;
}

/** 묶음 후보 키(거친 묶음). 이 키가 같은 카드끼리만 혜택을 자세히 비교합니다. 묶을 수 없는 카드는 null. */
export function bundleKey(card: Card): string | null {
  const series = seriesKey(card.name);
  if (!series || !card.benefits.length || !hasBenefitDetail(card)) return null;
  return [card.issuerGroup ?? issuerGroup(card.issuer), series, benefitShape(card)].join('::');
}

export type CardBundle = {
  /** 대표 카드 — 지금 정렬에서 가장 앞선 카드. 목록 한 줄로 보입니다. */
  card: Card;
  /** 묶인 카드 전부. members[0]이 대표 카드입니다. */
  members: Card[];
};

/**
 * 목록 순서를 지키며 묶습니다. 같은 묶음의 첫 카드가 대표가 되므로, 정렬(추천순·피킹률순 등)과
 * 검색 결과의 우선순위가 그대로 유지됩니다.
 */
export function bundleCards(cards: Card[]): CardBundle[] {
  const candidates = new Map<string, CardBundle[]>();
  const bundles: CardBundle[] = [];
  for (const card of cards) {
    const key = bundleKey(card);
    const sameKey = key ? candidates.get(key) : undefined;
    if (sameKey) {
      const host = sameKey.find(bundle => sameBenefits(bundle.card, card));
      if (host) { host.members.push(card); continue; }
    }
    const bundle: CardBundle = {card, members: [card]};
    if (key) {
      if (sameKey) sameKey.push(bundle);
      else candidates.set(key, [bundle]);
    }
    bundles.push(bundle);
  }
  return bundles;
}

/** 목록에 실제로 보이는 줄 수: 같은 카드의 변형(카드상품 키)을 하나로 접고, 위 묶음까지 접은 수 */
export function rowCount(cards: Card[]): number {
  const seen = new Set<string>();
  const families: Card[] = [];
  for (const card of cards) {
    const key = cardFamilyKey(card);
    if (seen.has(key)) continue;
    seen.add(key);
    families.push(card);
  }
  return bundleCards(families).length;
}
