// 실전 결제 계산기·월 소비 카드 조합 추천에 쓰는 계산 엔진.
// 카드 목록(card-list.json)의 구조화된 혜택(rewardRates)·혜택 표(benefits)·배분 계획(spendingPlans)에서
// '업종별 요율 + 월 한도 + 전월실적 조건'을 뽑아, 결제 금액·월 소비 배분에 대한 예상 혜택(원)을 계산합니다.
// 모든 값은 카드사 원문을 자동으로 분류한 추정치이며, 화면에서는 '예상'으로 표시합니다.
import type {Card, RewardRate} from './catalog-types';

export type SpendCategory = 'overseas' | 'online' | 'food' | 'mart' | 'fuel' | 'transit' | 'giftcard' | 'telecom' | 'other';

export type CategoryMeta = {id: SpendCategory; label: string; hint: string; share: number};

/** 결제 화면의 업종 = 조합 추천의 소비 영역. share 는 조합 추천의 기본 비중(%). */
export const CATEGORIES: CategoryMeta[] = [
  {id: 'online', label: '온라인몰', hint: '쇼핑몰·간편결제·앱 결제', share: 22},
  {id: 'food', label: '음식점·카페', hint: '외식·커피·배달', share: 18},
  {id: 'mart', label: '마트·편의점', hint: '대형마트·편의점·생활잡화', share: 14},
  {id: 'telecom', label: '통신·구독', hint: '통신요금·정기결제·구독', share: 10},
  {id: 'transit', label: '대중교통', hint: '버스·지하철·택시', share: 9},
  {id: 'overseas', label: '해외결제', hint: '해외 가맹점·외화 결제', share: 9},
  {id: 'fuel', label: '주유', hint: '주유소·충전소', share: 7},
  {id: 'giftcard', label: '상품권·상테크', hint: '상품권 구매·선불 충전', share: 4},
  {id: 'other', label: '기타', hint: '위에 없는 결제', share: 7},
];

export const CATEGORY_LABEL: Record<SpendCategory, string> = Object.fromEntries(CATEGORIES.map(c => [c.id, c.label])) as Record<SpendCategory, string>;

// 업종 판별 — 혜택 이름·적용처·설명에 쓰인 말로 분류합니다. 여러 업종이 함께 적힌 줄은 그 업종 모두에 해당합니다.
const RULES: {id: SpendCategory; re: RegExp}[] = [
  {id: 'giftcard', re: /상품권|기프트\s*카드|선불\s*카드|온누리|문화상품권|기프트콘/},
  {id: 'transit', re: /대중교통|교통|버스|지하철|택시|철도|KTX|SRT|교통\s*카드|고속버스|기차|하이패스|통행료/},
  {id: 'fuel', re: /주유|LPG|충전소|유류|휘발유|경유/},
  {id: 'telecom', re: /통신|이동통신|휴대폰|인터넷\s*요금|구독|정기결제|렌탈|보험|공과금|관리비|전기\s*요금|가스\s*요금|수도\s*요금/},
  {id: 'food', re: /외식|음식|식당|식음료|카페|커피|베이커리|디저트|패스트푸드|배달|푸드|주점|술집|프랜차이즈|레스토랑/},
  {id: 'mart', re: /마트|편의점|슈퍼|할인점|백화점|SSG|이마트|홈플러스|코스트코|생활\s*잡화|잡화|드럭스토어|올리브영|생필품/},
  {id: 'online', re: /온라인|인터넷\s*쇼핑|쇼핑|이커머스|간편결제|앱\s*스토어|구글\s*플레이|디지털\s*콘텐츠|스트리밍|넷플릭스|유튜브|배달\s*앱|쿠팡|무신사/},
  {id: 'overseas', re: /해외|외화|글로벌|해외\s*겸용/},
];
const GENERAL_ALL = /국내외|모든\s*가맹점|전\s*가맹점|가맹점\s*(?:구분|제한)\s*없|어디서나/;
// 브랜드만 적힌 혜택은 그 브랜드의 업종으로 고정 (설명의 넓은 문구에 끌려가지 않게)
const BRAND_CATS: {re: RegExp; cat: SpendCategory}[] = [
  {re: /CGV|롯데시네마|메가박스|씨네마|영화관/, cat: 'other'},
  {re: /스타벅스|커피빈|투썸|이디야|메가\s*커피|배달의\s*민족|요기요|쿠팡이츠|맥도날드|버거킹/, cat: 'food'},
  {re: /쿠팡|SSG|무신사|지그재그|에이블리|11번가|G마켓|옥션|알리|테무/, cat: 'online'},
  {re: /이마트|홈플러스|코스트코|GS25|CU|세븐일레븐|올리브영/, cat: 'mart'},
  {re: /넷플릭스|유튜브|티빙|웨이브|디즈니|멜론|지니뮤직/, cat: 'telecom'},
];
const GENERAL_DOMESTIC = /국내|일반\s*가맹점|전\s*업종|업종\s*무관/;

export type RuleScope = {all: true} | {all: false; domestic: boolean; cats: SpendCategory[]};

export type SpendRule = {
  label: string;
  scope: RuleScope;
  /** % (정액 혜택은 100%) */
  rate: number;
  /** 월 한도(원). 없으면 null */
  cap: number | null;
  /** 이 혜택의 전월실적 조건(원). 0 = 무실적, null = 확인 필요 */
  minSpend: number;
  /** true = 정액(월 N원) 혜택 */
  fixed: boolean;
  source: '영역 요율' | '혜택 표' | '배분 계획';
};

export type CardProfile = {
  card: Card;
  rules: SpendRule[];
  /** 카드 전체 전월실적 조건 (목록 값) */
  minimumSpend: number;
  annualFee: number | null;
  /** 검증된 배분 계획의 '월 통합 한도' — 카드 전체 혜택 상한 (높은 실적 구간부터) */
  planCaps: {minimumSpend: number; cap: number}[];
  /** '통합 월 5천~5만원'처럼 한도가 한 줄에 적힌 카드 전체 상한 */
  hardCap: number | null;
};

const money = (text: string | null | undefined) => {
  if (!text) return null;
  const m = /([\d,.]+)\s*(만|천)?\s*원/.exec(text);
  if (!m) return null;
  const base = Number(m[1].replace(/,/g, ''));
  return Number.isFinite(base) ? base * (m[2] === '만' ? 10000 : m[2] === '천' ? 1000 : 1) : null;
};
// 범위('0.5~2%')는 낮은 쪽을 씁니다 — 기본 구간만 확실히 적용되는 경우가 많아, 높은 쪽은 과대 추정이 됩니다.
const percent = (text: string | null | undefined) => {
  if (!text) return null;
  const m = /(\d+(?:\.\d+)?)\s*(?:~\s*(\d+(?:\.\d+)?))?\s*%/.exec(text);
  if (!m) return null;
  const low = Number(m[1]);
  return Number.isFinite(low) ? low : null;
};

/** 결제 할인·적립이 아닌 혜택(수수료 면제·바우처·라운지·연 n회 등) */
const NON_PAYMENT = /바우처|우대\s*서비스|금융우대|라운지|발레|무료\s*(?:입장|관람|주차|이용|음료|커피|제공)|동반\s*\d|환율|수수료|면세|1\s*\+\s*1|연\s*\d+\s*회|연간\s*\d|구독\s*서비스|기프트\s*서비스|웰컴|멤버십|보험|증정|포인트\s*전환|할부|많이\s*쓰는|자동\s*맞춤|택\s*1|패키지\s*중|보너스|연간|연말/;
const IS_BENEFIT = /할인|적립|캐시백|환급/;

/** 문구 안의 금액 전부 ('1만 5천원' → 15000) */
function amounts(text: string) {
  const out: {value: number; end: number}[] = [];
  const re = /(\d[\d,]*)\s*(?:(만)\s*(\d[\d,]*)?\s*(천)?|(천))?\s*원/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    let value = Number(m[1].replace(/,/g, ''));
    if (m[2]) value = value * 10000 + (m[3] ? Number(m[3].replace(/,/g, '')) * (m[4] ? 1000 : 1) : 0);
    else if (m[5]) value *= 1000;
    out.push({value, end: m.index + m[0].length});
  }
  return out;
}

/** 월 한도 문구 해석. '전월실적 40만원 이상' 같은 구간 값은 빼고, 마지막(가장 높은 구간) 한도를 씁니다.
 * 예: '월 할인한도 : 3천원' → 3000 · '일 1회 최대 5천원 / 월 4회 최대 2만원' → 20000 */
export function capOf(capText: string | null | undefined, detail: string): number | null {
  const text = capText ?? '';
  const list = amounts(text).filter(a => !/^\s*(?:이상|미만|이하|초과)/.test(text.slice(a.end, a.end + 6)));
  if (list.length) return list[list.length - 1].value;
  // 한도 칸이 구간 표만 담고 있을 때: 설명의 '최대 N원'을 씁니다.
  const biggest = [...detail.matchAll(/최대\s*([\d,]+\s*(?:만\s*[\d,]*\s*천?|천)?\s*원)/g)].map(m => amounts(m[1])[0]?.value ?? 0).filter(v => v > 0);
  if (biggest.length) return biggest[biggest.length - 1];
  // '일반 월 1만원 · 우대 월 2만원'처럼 월 한도가 설명에만 있는 경우 — 낮은 쪽(일반)을 씁니다.
  const monthly = /월\s*([\d,]+)\s*(만|천)?\s*원/.exec(detail);
  if (monthly) {
    const value = Number(monthly[1].replace(/,/g, '')) * (monthly[2] === '만' ? 10000 : monthly[2] === '천' ? 1000 : 1);
    if (value > 0) return value;
  }
  return null;
}

/** 혜택 문구 하나를 업종 범위로 */
export function scopeOf(text: string): RuleScope {
  // 전기차·수소차 충전은 주유소도 대중교통도 아니므로 '기타'로 둡니다.
  if (/전기차|수소차|EV\s*충전|충전요금/.test(text) && !/주유소|주유\s*할인/.test(text)) return {all: false, domestic: false, cats: ['other']};
  for (const {re, cat} of BRAND_CATS) if (re.test(text)) return {all: false, domestic: false, cats: [cat]};
  const cats: SpendCategory[] = [];
  for (const {id, re} of RULES) if (re.test(text)) cats.push(id);
  // '국내외'가 적힌 줄은 업종 없이 전체 혜택으로 봅니다(업종이 따로 적혀 있으면 그 업종).
  if (GENERAL_ALL.test(text) && (cats.length === 0 || (cats.length === 1 && cats[0] === 'overseas'))) return {all: true};
  if (cats.length) return {all: false, domestic: false, cats};
  if (GENERAL_DOMESTIC.test(text)) return {all: false, domestic: true, cats: []};
  return {all: false, domestic: false, cats: ['other']};
}
const isSpecific = (s: RuleScope) => !s.all && !s.domestic && !(s.cats.length === 1 && s.cats[0] === 'other');

/** 혜택 이름(적용처)을 우선 보고, 이름만으로 모호할 때만 설명에서 업종을 보충합니다.
 * 설명에는 '전월 국내외 가맹점 실적' 같은 상투 문구가 많아, 설명의 넓은 범위는 받지 않습니다. */
function scopeFrom(primary: string, secondary: string): RuleScope {
  const a = scopeOf(primary);
  if (isSpecific(a)) return a;
  const b = scopeOf(secondary);
  if (isSpecific(b)) return b;
  return a;
}

export function ruleApplies(rule: SpendRule, category: SpendCategory) {
  if (rule.scope.all) return true;
  if (rule.scope.cats.includes(category)) return true;
  if (rule.scope.domestic) return category !== 'overseas' && category !== 'giftcard';
  return false;
}

/** 영역 요율(rewardRates) → 규칙. 정액·입장형은 대표 피킹률과 같은 기준으로 뺍니다. */
function fromRewardRate(rate: RewardRate, cardMin: number): SpendRule | null {
  if (!rate.verified || rate.spendUnit <= 0 || rate.unitValue <= 0) return null;
  if (NON_PAYMENT.test(rate.label)) return null;
  const pct = rate.rewardUnits * rate.unitValue / rate.spendUnit * 100;
  if (!Number.isFinite(pct) || pct < 0) return null;
  const cap = (rate.monthlyCapUnits !== undefined && rate.monthlyCapUnits !== null
    ? rate.monthlyCapUnits * rate.unitValue
    : rate.monthlyCapValue ?? null) ?? capOf(null, rate.note ?? '');
  const scope = scopeFrom(rate.label, rate.note ?? '');
  // 한도를 못 찾은 큰 %·업종을 못 찾은 큰 %는 실제 청구액보다 크게 보일 수 있어 뺍니다.
  if (cap === null && pct >= 20) return null;
  if (cap === null && pct >= 5 && scope.all) return null;
  if (!scope.all && !scope.domestic && scope.cats.length === 1 && scope.cats[0] === 'other' && pct > 10) return null;
  return {
    label: rate.label,
    scope,
    rate: pct,
    cap: cap ?? null,
    minSpend: rate.minimumSpend ?? cardMin,
    fixed: false,
    source: '영역 요율',
  };
}

/** 혜택 표 한 줄(benefits) → 규칙. 결제 할인·적립이 아닌 줄(수수료 면제·바우처·연 n회)은 뺍니다.
 * '%'가 없고 'N원 할인·적립'이면 정액(월 N원)으로 봅니다. 한도를 못 찾은 큰 %(20% 이상)는 계산에서 뺍니다. */
function fromBenefit(b: Card['benefits'][number], cardMin: number): SpendRule | null {
  const text = `${b.title} ${b.detail}`;
  if (!IS_BENEFIT.test(text) || NON_PAYMENT.test(text)) return null;
  let rate = percent(b.rate) ?? percent(b.title) ?? percent(b.detail);
  if (rate === null) {
    const won = /([\d,]+)\s*원\s*(?:할인|캐시백|적립|환급|결제일\s*할인)/.exec(b.detail);
    if (!won) return null;
    // 정액 혜택은 매달 나오는 것만 (바우처·연간 호텔/골프/패션 같은 1회성은 뺍니다)
    if (!/월|매월|매달/.test(text)) return null;
    const amount = Number(won[1].replace(/,/g, ''));
    if (!(amount > 0) || amount >= 100000) return null;
    return {label: b.title, scope: scopeOf(text), rate: 100, cap: amount, minSpend: b.minimumSpend ?? cardMin, fixed: true, source: '혜택 표'};
  }
  if (rate <= 0 || rate > 100) return null;
  const cap = capOf(b.cap, b.detail);
  // 업종은 이름 → 적용처(설명) → 전체 순서로 찾습니다. '기본할인'처럼 이름만으로는 모호한 줄을 살립니다.
  const scope = scopeFrom(b.title, b.detail);
  const onlyOther = !scope.all && !scope.domestic && scope.cats.length === 1 && scope.cats[0] === 'other';
  // 한도를 못 찾은 큰 %·업종을 못 찾은 큰 %는 실제 청구액보다 크게 보일 수 있어 뺓니다.
  if (cap === null && rate >= 20) return null;
  if (cap === null && rate >= 5 && scope.all) return null;
  if (onlyOther && rate > 10) return null;
  return {label: b.title, scope, rate, cap, minSpend: b.minimumSpend ?? cardMin, fixed: false, source: '혜택 표'};
}

/** 배분 계획(spendingPlans) → 규칙 (실적 배분이 검증된 카드만). */
function fromPlans(card: Card): SpendRule[] {
  const out: SpendRule[] = [];
  for (const plan of card.spendingPlans ?? []) {
    if (!plan.verified) continue;
    for (const rule of plan.rules) {
      if (!(rule.ratePercent > 0) || rule.ratePercent > 100) continue;
      if (NON_PAYMENT.test(rule.label)) continue;
      out.push({
        label: rule.label,
        scope: scopeOf(rule.label),
        rate: rule.ratePercent,
        cap: rule.monthlyCap ?? null,
        minSpend: plan.minimumSpend ?? card.minimumSpend ?? 0,
        fixed: false,
        source: '배분 계획',
      });
    }
  }
  return out;
}

/** 같은 혜택이 표·요율에 겹치면 한 번만 (같은 이름·같은 요율·같은 한도) */
function dedupe(rules: SpendRule[]) {
  const seen = new Set<string>();
  return rules.filter(r => {
    const key = `${r.label.replace(/\s+/g, '')}|${r.rate.toFixed(3)}|${r.cap ?? ''}|${r.minSpend}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const profileCache = new WeakMap<Card, CardProfile>();

/** 검증된 배분 계획의 그룹 한도 합 = 그 실적 구간의 카드 전체 월 혜택 상한 */
function planCaps(card: Card): {minimumSpend: number; cap: number}[] {
  const out: {minimumSpend: number; cap: number}[] = [];
  for (const plan of card.spendingPlans ?? []) {
    if (!plan.verified) continue;
    const cap = plan.groups.reduce((n, group) => n + (Number.isFinite(group.cap) ? group.cap : 0), 0);
    if (cap > 0) out.push({minimumSpend: plan.minimumSpend, cap});
  }
  return out.sort((a, b) => b.minimumSpend - a.minimumSpend);
}

/** 혜택 이름에 '통합 월 5천~5만원'처럼 카드 전체 한도가 적힌 경우 그 상한 */
function sharedHardCap(card: Card): number | null {
  const won = (n: string | undefined, unit: string | undefined) => {
    const value = Number((n ?? '').replace(/,/g, ''));
    if (!Number.isFinite(value) || value <= 0) return null;
    return value * (unit === '만' ? 10000 : unit === '천' ? 1000 : 1);
  };
  let best: number | null = null;
  for (const benefit of card.benefits ?? []) {
    // '통합 월 5천~5만원(10만~100만원)' — 괄호 앞의 월 한도 범위 중 높은 쪽이 카드 전체 한도
    const range = /통합\s*월\s*([\d,]+)\s*(만|천)?\s*원?\s*[~∼-]\s*([\d,]+)\s*(만|천)?\s*원/.exec(benefit.title);
    const single = range ? null : /통합\s*월\s*([\d,]+)\s*(만|천)?\s*원/.exec(benefit.title);
    const value = range ? won(range[3], range[4]) : single ? won(single[1], single[2]) : null;
    if (value && (!best || value > best)) best = value;
  }
  return best;
}

/** 이번 달 그 카드에 spend를 쓸 때 적용되는 카드 전체 한도 (검증된 계획이 있을 때) */
export function planCapAt(profile: CardProfile, spend: number) {
  const tier = profile.planCaps.find(t => spend >= t.minimumSpend);
  return tier ? tier.cap : null;
}

export function cardProfile(card: Card): CardProfile {
  const cached = profileCache.get(card);
  if (cached) return cached;
  const cardMin = card.minimumSpend ?? 0;
  const rules = dedupe([
    ...(card.rewardRates ?? []).map(r => fromRewardRate(r, cardMin)).filter((r): r is SpendRule => !!r),
    ...(card.benefits ?? []).map(b => fromBenefit(b, cardMin)).filter((r): r is SpendRule => !!r),
    ...fromPlans(card),
  ]);
  const profile: CardProfile = {card, rules, minimumSpend: card.minimumSpend ?? 0, annualFee: card.annualFeeMin, planCaps: planCaps(card), hardCap: sharedHardCap(card)};
  profileCache.set(card, profile);
  return profile;
}

/** 이 결제에서 가장 큰 혜택을 주는 규칙 */
export function bestRule(profile: CardProfile, category: SpendCategory, amount: number) {
  let best: {rule: SpendRule; benefit: number} | null = null;
  // 검증된 계획의 가장 낮은 구간 월 통합 한도·이름에 적힌 통합 한도를 넘지 않게 합니다.
  const cardCap = profile.planCaps.length ? Math.min(...profile.planCaps.map(p => p.cap)) : null;
  for (const rule of profile.rules) {
    if (!ruleApplies(rule, category)) continue;
    const raw = rule.fixed ? Math.min(amount, rule.cap ?? amount) : amount * rule.rate / 100;
    let benefit = rule.cap !== null ? Math.min(raw, rule.cap) : raw;
    if (cardCap !== null) benefit = Math.min(benefit, cardCap);
    if (profile.hardCap !== null) benefit = Math.min(benefit, profile.hardCap);
    if (benefit <= 0) continue;
    if (!best || benefit > best.benefit || (benefit === best.benefit && rule.rate > best.rule.rate)) best = {rule, benefit};
  }
  return best;
}

/** 이번 달 카드에 실제로 쓰는 금액이 실적 조건을 넘는지 */
export function meetsMinimum(profile: CardProfile, rule: SpendRule | null, cardSpend: number) {
  const need = rule?.minSpend ?? profile.minimumSpend;
  if (!(need > 0)) return true;
  return cardSpend >= need;
}

export type PaymentPick = {
  profile: CardProfile;
  benefit: number;
  rate: number;
  ruleLabel: string;
  cap: number | null;
  /** 실적 조건까지 남은 금액 (0이면 충족) */
  spendGap: number;
  minimumSpend: number;
};

/** 한 건 결제: 금액·업종 → 카드별 예상 혜택 순위 */
export function rankPayment(cards: Card[], amount: number, category: SpendCategory, limit = 40): PaymentPick[] {
  const out: PaymentPick[] = [];
  if (!(amount > 0)) return out;
  const seen = new Set<string>();
  for (const card of cards) {
    if (card.discontinuedAt) continue;
    const profile = cardProfile(card);
    if (!profile.rules.length) continue;
    const best = bestRule(profile, category, amount);
    if (!best) continue;
    // 같은 상품의 브랜드·디자인 변형은 한 번만 (혜택이 같은 값이면)
    const key = `${card.issuer}|${card.familyId ?? card.familyName ?? card.name}`;
    const need = best.rule.minSpend > 0 ? best.rule.minSpend : profile.minimumSpend;
    const pick: PaymentPick = {
      profile,
      benefit: Math.round(best.benefit),
      rate: best.benefit / amount * 100,
      ruleLabel: best.rule.label,
      cap: best.rule.cap,
      spendGap: Math.max(0, need),
      minimumSpend: need,
    };
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(pick);
  }
  return out.sort((a, b) => b.benefit - a.benefit || b.rate - a.rate).slice(0, limit);
}

export type CategoryMix = Record<SpendCategory, number>;

/** 월 소비액과 비중 → 영역별 금액 */
export function mixAmounts(total: number, shares: CategoryMix) {
  const sum = CATEGORIES.reduce((n, c) => n + (shares[c.id] ?? 0), 0) || 1;
  const out = {} as CategoryMix;
  for (const c of CATEGORIES) out[c.id] = total * (shares[c.id] ?? 0) / sum;
  return out;
}

/**
 * 카드 한 장에 월 spend 를 mix 비중대로 쓸 때의 예상 혜택.
 * 업종마다 가장 유리한 혜택을 붙이고, 같은 혜택(한도)에 걸린 금액은 한도를 나눠 씁니다.
 * 카드 전체 전월실적을 못 채우면 실적 조건이 있는 혜택은 0으로 봅니다.
 */
export function cardMonthlyBenefit(profile: CardProfile, spend: number, mix: CategoryMix) {
  if (!(spend > 0)) return {benefit: 0, rows: [] as {category: SpendCategory; amount: number; benefit: number; label: string}[]};
  const amounts = mixAmounts(spend, mix);
  const gated = profile.minimumSpend > 0 && spend < profile.minimumSpend;
  type Pair = {category: SpendCategory; rule: SpendRule; rate: number; amount: number};
  const pairs: Pair[] = [];
  for (const c of CATEGORIES) {
    const amount = amounts[c.id];
    if (!(amount > 0)) continue;
    for (const rule of profile.rules) {
      if (!ruleApplies(rule, c.id) || rule.rate <= 0) continue;
      if (rule.minSpend > 0 && (gated || spend < rule.minSpend)) continue;
      if (rule.fixed && rule.cap === null) continue;
      pairs.push({category: c.id, rule, rate: rule.fixed ? 100 : rule.rate, amount});
    }
  }
  // 요율이 높은 혜택부터 붙이고, 업종은 한 혜택에만 씁니다.
  pairs.sort((a, b) => b.rate - a.rate || a.category.localeCompare(b.category));
  const used = new Set<SpendCategory>();
  const left = new Map<SpendRule, number | null>();
  for (const p of pairs) if (!left.has(p.rule)) left.set(p.rule, p.rule.cap);
  const rows: {category: SpendCategory; amount: number; benefit: number; label: string}[] = [];
  for (const p of pairs) {
    if (used.has(p.category)) continue;
    const room = left.get(p.rule);
    let benefit = p.rule.fixed ? Math.min(p.amount, p.rule.cap ?? 0) : p.amount * p.rule.rate / 100;
    if (room !== null && room !== undefined) benefit = Math.min(benefit, room);
    if (!(benefit > 0)) continue;
    if (room !== null && room !== undefined) left.set(p.rule, room - benefit);
    used.add(p.category);
    rows.push({category: p.category, amount: p.amount, benefit, label: p.rule.label});
  }
  // 검증된 배분 계획의 월 통합 한도·이름에 적힌 통합 한도가 있으면 카드 전체 합계를 그 한도로 맞춥니다.
  const total = rows.reduce((n, r) => n + r.benefit, 0);
  let cap = planCapAt(profile, spend);
  if (profile.hardCap !== null) cap = cap === null ? profile.hardCap : Math.min(cap, profile.hardCap);
  if (cap !== null && total > cap && total > 0) {
    const scale = cap / total;
    for (const row of rows) row.benefit = row.benefit * scale;
    return {benefit: cap, rows};
  }
  return {benefit: total, rows};
}

export type ComboCard = {profile: CardProfile; spend: number; benefit: number; share: number; rows: {category: SpendCategory; amount: number; benefit: number; label: string}[]};
export type Combo = {cards: ComboCard[]; total: number; benefit: number; rate: number};

function comboOf(profiles: CardProfile[], total: number, mix: CategoryMix, split: number[]): Combo {
  const cards: ComboCard[] = [];
  let benefit = 0;
  profiles.forEach((profile, i) => {
    const share = split[i] * total;
    const r = cardMonthlyBenefit(profile, share, mix);
    benefit += r.benefit;
    cards.push({profile, spend: share, benefit: r.benefit, share: split[i], rows: r.rows});
  });
  return {cards, total, benefit, rate: total > 0 ? benefit / total * 100 : 0};
}

/** 조합 후보: 한 장·두 장·세 장의 최적 배분을 찾습니다. */
export function recommendCombos(cards: Card[], total: number, mix: CategoryMix) {
  const ranked = cards
    .filter(c => !c.discontinuedAt)
    .map(card => ({card, single: cardMonthlyBenefit(cardProfile(card), total, mix).benefit}))
    .filter(x => x.single > 0)
    .sort((a, b) => b.single - a.single);
  const pool = ranked.slice(0, 24).map(x => cardProfile(x.card));
  const step = 0.1;
  const singles = ranked.slice(0, 5).map(({card}) => comboOf([cardProfile(card)], total, mix, [1]));

  const pairBest: Combo[] = [];
  for (let i = 0; i < pool.length; i++) for (let j = i + 1; j < pool.length; j++) {
    let best: Combo | null = null;
    for (let a = step; a <= 1 - step + 1e-9; a += step) {
      const c = comboOf([pool[i], pool[j]], total, mix, [a, 1 - a]);
      if (!best || c.benefit > best.benefit) best = c;
    }
    if (best) pairBest.push(best);
  }
  pairBest.sort((a, b) => b.benefit - a.benefit);

  const tripleBest: Combo[] = [];
  const top = pool.slice(0, 12);
  for (let i = 0; i < top.length; i++) for (let j = i + 1; j < top.length; j++) for (let k = j + 1; k < top.length; k++) {
    let best: Combo | null = null;
    for (let a = 0.1; a <= 0.8 + 1e-9; a += 0.1) for (let b = 0.1; a + b <= 0.9 + 1e-9; b += 0.1) {
      const c = comboOf([top[i], top[j], top[k]], total, mix, [a, b, 1 - a - b]);
      if (!best || c.benefit > best.benefit) best = c;
    }
    if (best) tripleBest.push(best);
  }
  tripleBest.sort((a, b) => b.benefit - a.benefit);

  return {
    one: singles[0] ?? null,
    oneAlternatives: singles.slice(1, 4),
    two: pairBest[0] ?? null,
    twoAlternatives: pairBest.slice(1, 4),
    three: tripleBest[0] ?? null,
    threeAlternatives: tripleBest.slice(1, 3),
    considered: ranked.length,
  };
}

/** 결과 요약 글 (복사·공유) */
export function comboSummary(combo: Combo, label: string) {
  const parts = combo.cards.filter(c => c.spend >= 1).map(c => {
    const name = c.profile.card.familyName ?? c.profile.card.name;
    return `${name} ${Math.round(c.spend / 10000).toLocaleString('ko-KR')}만원`;
  });
  return `[Mr.Cards] 월 ${label} 소비 추천 조합\n${parts.join(' + ')}\n예상 혜택 월 ${Math.round(combo.benefit).toLocaleString('ko-KR')}원 (${combo.rate.toFixed(2)}%)`;
}
