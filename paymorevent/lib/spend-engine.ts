// 실전 결제 계산기·월 소비 카드 조합 추천에 쓰는 계산 엔진.
//
// 원칙(2026-12-05 Ahn 지적 반영):
// 1) 계산 근거는 검증된 배분 계획(spendingPlans.verified)과 영역 요율(rewardRates.verified)뿐입니다.
//    혜택 표(benefits)의 원문을 정규식으로 긁어 혜택 금액에 더하지 않습니다.
//    benefits 는 배분 계획 규칙의 '적용 조건'(시간대·일 회수)을 확인하는 데만 읽습니다.
// 2) 한도(cap)가 비었거나 미상인 규칙은 무제한으로 합산하지 않습니다.
//    - 원문에 '한도 없음'이 확인된 규칙만 무제한으로 계산하고,
//    - 실적 구간 상한(maxSpend)이 있으면 그 금액 × 요율을 한도로 씁니다.
//    - 손 검수 배분 계획에서 통합 한도 그룹(groupIds)에 묶인 규칙은 그 그룹 한도가 상한이고,
//      같은 그룹 규칙끼리 그룹 한도를 나눠 씁니다(2026-12-12, 묶음 한도만 있는 카드가 '한도미상'으로 빠지던 문제).
//    - 둘 다 없으면 계산에서 뺍니다.
// 3) 실적 구간 한도는 그 구간에서만 씁니다(A9). 단건 결제는 카드의 가장 낮은 실적 구간을 가정하고,
//    월 조합은 그 카드에 배분한 금액이 속한 구간을 씁니다.
// 4) 전용 가맹점·브랜드 혜택과 시간대·일 회수 조건 혜택은 업종 일반 비교에서 분리합니다.
//    (삼성라이온즈 입장권, 라온즈파크 식음매장, 오전 5~9시 음식점 50% 등이 일반 업종 상단을 차지하지 않게)
// 5) '건당 N원 이상'은 최소 결제 조건이지 건당 한도가 아닙니다(A15).
// 6) 상품설명서 정리본에서 구조화한 조건(scripts/rule-terms.mjs, 2026-12-11 HJ 요청)을 먼저 씁니다:
//    건당 혜택 한도(perPaymentCap)·1회 이용금액 한도(perPaymentSpendCap)·가맹점 목록 혜택(merchantOnly)·발급 대상 제한(issueTarget).
//    정리본 줄과 맞추지 못한 기계 변환 규칙은 '건당 조건 확인 필요'로 표시합니다.
// 모든 값은 카드사 원문을 정리한 추정치이며, 화면에서는 '예상'으로 표시합니다.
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

// 업종 판별 — 혜택 이름(적용처)에 쓰인 말로 분류합니다. 여러 업종이 함께 적힌 줄은 그 업종 모두에 해당합니다.
const RULES: {id: SpendCategory; re: RegExp}[] = [
  {id: 'giftcard', re: /상품권|기프트\s*카드|선불\s*카드|온누리|문화상품권|기프트콘/},
  {id: 'transit', re: /대중교통|교통|버스|지하철|택시|철도|KTX|SRT|교통\s*카드|고속버스|기차|하이패스|통행료/},
  {id: 'fuel', re: /주유|LPG|충전소|유류|휘발유|경유/},
  {id: 'telecom', re: /통신|이동통신|휴대폰|인터넷\s*요금|자동\s*납부|구독|정기결제|스트리밍|렌탈|보험|공과금|관리비|전기\s*요금|가스\s*요금|수도\s*요금|OTT|멤버십/},
  {id: 'food', re: /외식|음식|식당|식음료|식음매장|카페|커피|베이커리|디저트|패스트푸드|배달|푸드|주점|술집|프랜차이즈|레스토랑/},
  {id: 'mart', re: /마트|편의점|슈퍼|할인점|백화점|SSG|이마트|홈플러스|코스트코|생활\s*잡화|잡화|드럭스토어|올리브영|생필품|H&B/},
  {id: 'online', re: /온라인|인터넷\s*쇼핑|쇼핑|이커머스|간편결제|앱\s*스토어|구글\s*플레이|디지털\s*콘텐츠|배달\s*앱|쿠팡|무신사/},
  {id: 'overseas', re: /해외|외화|글로벌|해외\s*겸용/},
];
const GENERAL_ALL = /국내외|모든\s*가맹점|전\s*가맹점|가맹점\s*(?:구분|제한)\s*없|어디서나|일반\s*적격/;
const GENERAL_DOMESTIC = /국내|일반\s*가맹점|전\s*업종|업종\s*무관/;
// 브랜드만 적힌 혜택은 그 브랜드의 업종으로 고정 (설명의 넓은 문구에 끌려가지 않게)
const BRAND_CATS: {re: RegExp; cat: SpendCategory}[] = [
  {re: /CGV|롯데시네마|메가박스|씨네마|영화관|영화/, cat: 'other'},
  {re: /스타벅스|커피빈|투썸|이디야|메가\s*커피|배달의\s*민족|요기요|쿠팡이츠|맥도날드|버거킹/, cat: 'food'},
  {re: /쿠팡|SSG|무신사|지그재그|에이블리|11번가|G마켓|옥션|알리|테무/, cat: 'online'},
  {re: /이마트|홈플러스|코스트코|GS25|CU|세븐일레븐|올리브영/, cat: 'mart'},
  {re: /넷플릭스|유튜브|티빙|웨이브|디즈니|멜론|지니뮤직/, cat: 'telecom'},
];

/** 규칙이 적용되는 범위 — 전체 / 국내 전체 / 특정 업종. 전용 가맹점은 업종으로만 분류하고 따로 표시합니다. */
export type RuleScope = {kind: 'all'} | {kind: 'domestic'} | {kind: 'cats'; cats: SpendCategory[]};

/** 적용처 문구 하나를 업종 범위로 */
export function scopeOf(text: string): RuleScope {
  // 전기차·수소차 충전은 주유소도 대중교통도 아니므로 '기타'로 둡니다.
  if (/전기차|수소차|EV\s*충전|충전요금/.test(text) && !/주유소|주유\s*할인/.test(text)) return {kind: 'cats', cats: ['other']};
  for (const {re, cat} of BRAND_CATS) if (re.test(text)) return {kind: 'cats', cats: [cat]};
  const cats: SpendCategory[] = [];
  for (const {id, re} of RULES) if (re.test(text)) cats.push(id);
  // '국내외'가 적힌 줄은 업종 없이 전체 혜택으로 봅니다(업종이 따로 적혀 있으면 그 업종).
  if (GENERAL_ALL.test(text) && (cats.length === 0 || (cats.length === 1 && cats[0] === 'overseas'))) return {kind: 'all'};
  if (cats.length) return {kind: 'cats', cats};
  if (GENERAL_DOMESTIC.test(text)) return {kind: 'domestic'};
  return {kind: 'cats', cats: ['other']};
}

/** 결제 할인·적립이 아닌 혜택(수수료 면제·바우처·라운지·연 n회 등) */
const NON_PAYMENT = /바우처|우대\s*서비스|금융우대|라운지|발레|무료\s*(?:입장|관람|주차|이용|음료|커피|제공)|동반\s*\d|환율|수수료|면세|1\s*\+\s*1|연\s*\d+\s*회|연간\s*\d|구독\s*서비스|기프트\s*서비스|웰컴|멤버십|보험|증정|포인트\s*전환|할부|많이\s*쓰는|자동\s*맞춤|택\s*1|패키지\s*중|보너스|연말|당첨|추첨/;

/** 원문에 '한도 없음'이 확인된 줄 */
const NO_CAP_STATED = /한도\s*없음|한도\s*제한\s*없|제한\s*없음/;
/** 시간대·요일 조건 (그때만 혜택) */
const TIME_RANGE = /(?:(?:오전|오후)\s*)?\d{1,2}\s*시\s*[~∼-]\s*(?:(?:오전|오후)\s*)?\d{1,2}\s*시/;
const TIME_CONDITION = /오전\s*\d+\s*시|오후\s*\d+\s*시|심야|자정|시간대|주말|평일|매주|요일|공휴일/;
/** 1회(건당) 혜택 한도 — '건당 N원 이상'은 최소 결제 조건이라 읽지 않습니다(A15). */
const TX_CAP = /(?:1회|건당|회당)\s*최대\s*([\d,.]+)\s*(만|천)?\s*원|(?:1회|건당|회당)\s*([\d,.]+)\s*(만|천)?\s*원\s*(?:까지|한도)/;
/** 하루 혜택 한도('일 200원', '1일 최대 5천원') — 한 건 결제에 이 금액을 넘기지 않습니다. */
const DAY_CAP = /일\s*(?:최대\s*)?([\d,.]+)\s*(만|천)?\s*원(?!\s*(?:이상|미만|초과))/;
/** 전용 가맹점·브랜드·시설 (업종이 아니라 특정 가게에서만 통하는 혜택) */
const MERCHANTS = /삼성라이온즈|한화이글스|두산베어스|LG트윈스|롯데자이언츠|키움히어로즈|SSG랜더스|KT위즈|NC다이노스|KIA타이거즈|이마트|롯데마트|하나로마트|농협\s*하나로|홈플러스|코스트코|노브랜드|GS25|CU|세븐일레븐|스타벅스|투썸|이디야|커피빈|블루보틀|메가커피|빽다방|쿠팡|무신사|지그재그|에이블리|SSG(?:\.COM)?|G마켓|옥션|11번가|인터파크|신세계|롯데백화점|현대백화점|갤러리아|올리브영|다이소|넷플릭스|유튜브|디즈니|웨이브|티빙|왓챠|멜론|CGV|롯데시네마|메가박스|배달의민족|요기요|쿠팡이츠|에버랜드|롯데월드|서울랜드|라이온즈|이글스|라온즈파크|볼파크|팀스토어|입장권|카카오T|티맵|놀이공원/;

function won(text: string, n: string | undefined, unit: string | undefined) {
  const value = Number((n ?? '').replace(/,/g, ''));
  if (!Number.isFinite(value) || value <= 0) return null;
  return value * (unit === '만' ? 10000 : unit === '천' ? 1000 : 1);
}

/** '1회 최대 5천원' 같은 건당 한도 */
function transactionCap(text: string): number | null {
  const caps: number[] = [];
  const m = TX_CAP.exec(text);
  if (m) caps.push(won(text, m[1] ?? m[3], m[2] ?? m[4]) ?? 0);
  const d = DAY_CAP.exec(text);
  if (d) caps.push(won(text, d[1], d[2]) ?? 0);
  const values = caps.filter(v => v > 0);
  return values.length ? Math.min(...values) : null;
}

export type SpendRule = {
  spendExcluded?: boolean;
  label: string;
  scope: RuleScope;
  /** % */
  rate: number;
  /** 월 한도(원). null = 원문에 '한도 없음'이 확인된 규칙 */
  cap: number | null;
  /** 이 규칙을 쓸 수 있는 전월실적 구간. null = 구간 구분 없이 늘 쓸 수 있는 영역 요율 */
  tier: number | null;
  /** 한 달에 이 규칙에 쓸 수 있는 결제 금액 상한(실적 구간 상한) */
  maxSpend: number | null;
  /** 이 혜택의 전월실적 조건(원). 0 = 무실적 */
  minSpend: number;
  /** 1회(건당) 혜택 한도 — 한 건 결제에서 이 금액을 넘지 않습니다 */
  txCap: number | null;
  /** 1회 이용금액 한도 — 한 건 결제에서 이 금액까지만 요율을 곱합니다 */
  txSpendCap: number | null;
  /** 기계 변환 규칙인데 상품설명서 정리본 줄과 맞추지 못해 건당 조건을 확인하지 못함 */
  unchecked: boolean;
  /** 전용 가맹점·브랜드 혜택 — 업종 일반 비교에서 뺍니다 */
  specific: boolean;
  /** 시간대·일 회수 조건 혜택 — 업종 일반 비교에서 뺍니다 */
  conditional: boolean;
  /** 화면에 보여 줄 조건 ('전용 가맹점', '오전 5~9시' 등) */
  condition: string | null;
  /** 같은 통합 한도를 나눠 쓰는 그룹 키(배분 계획 순번|그룹 id). 비어 있으면 그룹 없음 */
  groups: string[];
  source: '영역 요율' | '배분 계획';
};

export type CardProfile = {
  card: Card;
  /** 카드의 모든 규칙(전용·조건부 포함) */
  rules: SpendRule[];
  /** 실적 구간(낮은 순). 구간이 없으면 빈 배열 */
  tiers: {minimumSpend: number; rules: SpendRule[]}[];
  /** 카드 전체 전월실적 조건 (목록 값) */
  minimumSpend: number;
  annualFee: number | null;
  /** 검증된 배분 계획의 그룹 한도 합 = 그 실적 구간의 카드 전체 월 혜택 상한 (높은 실적 구간부터) */
  planCaps: {minimumSpend: number; cap: number}[];
  /** '통합 월 5천~5만원'처럼 한도가 한 줄에 적힌 카드 전체 상한 */
  hardCap: number | null;
  /** 배분 계획 그룹 키 → 그 그룹의 월 통합 한도(원) */
  groupCaps: Record<string, number>;
  /** 해외 결제 수수료 면제(picking-review.json overseasFeeWaivers, HJ 2026-12-12): 해외결제 업종 혜택에 더합니다(한도 없음). */
  overseasFee: {rate: number; minSpend: number} | null;
};

export const OVERSEAS_FEE_LABEL = '해외 결제 수수료 면제';

export function ruleApplies(rule: SpendRule, category: SpendCategory) {
  if (rule.scope.kind === 'all') return true;
  if (rule.scope.kind === 'cats') return rule.scope.cats.includes(category);
  return category !== 'overseas' && category !== 'giftcard';
}

/** 혜택 표(benefits)에서 같은 혜택의 원문을 찾습니다 — 조건(시간대·일 회수)을 읽는 데만 씁니다. */
function benefitText(card: Card, label: string, rate: number): string {
  const base = label.replace(/\s*\d+(?:\.\d+)?\s*%.*$/, '').trim();
  const benefits = card.benefits ?? [];
  const line = (b: Card['benefits'][number]) => `${b.title} ${b.detail ?? ''}`;
  const byBase = base ? benefits.filter(b => b.title.includes(base)) : [];
  if (byBase.length) return byBase.map(line).join(' ');
  // 이름이 딱 맞지 않으면 그 요율이 적힌 혜택이 하나뿐일 때만 씁니다(오분류 방지).
  const byRate = benefits.filter(b => b.title.includes(`${rate}%`));
  return byRate.length === 1 ? line(byRate[0]) : '';
}

/** 적용처(규칙 이름)·원문으로 전용 가맹점·시간 조건을 가려냅니다. */
type RuleTerms = {perPaymentCap?: number | null; perPaymentSpendCap?: number | null; merchantOnly?: boolean; place?: string | null; termsMatched?: boolean};

function conditionsOf(label: string, note: string, source: string, terms: RuleTerms = {}) {
  // 정리본 적용처는 빌드 때 이미 짧게 줄여 둡니다('스타벅스·투썸플레이스 등').
  const listed = terms.merchantOnly && terms.place ? terms.place : null;
  const merchant = listed || (MERCHANTS.exec(label)?.[0] ?? null);
  const text = `${label} ${note} ${source}`;
  const timeText = TIME_RANGE.exec(text)?.[0] ?? TIME_CONDITION.exec(text)?.[0] ?? null;
  const parsed = transactionCap(text);
  const caps = [parsed, terms.perPaymentCap ?? null].filter((v): v is number => typeof v === 'number' && v > 0);
  const tx = caps.length ? Math.min(...caps) : null;
  const labels: string[] = [];
  if (merchant) labels.push(`${merchant}에서만`);
  if (timeText) labels.push(`${timeText.replace(/\s+/g, ' ')}에만`);
  return {
    specific: !!merchant,
    // 시간대·요일은 '그때만' 통하는 조건이라 일반 업종 비교에서 뺍니다.
    // '일 1회' 같은 회수 제한은 혜택 금액 한도(txCap)로만 걸고, 한 건 결제는 그대로 비교합니다.
    conditional: !!timeText,
    condition: labels.length ? labels.join(' · ') : null,
    txCap: tx,
    txSpendCap: typeof terms.perPaymentSpendCap === 'number' && terms.perPaymentSpendCap > 0 ? terms.perPaymentSpendCap : null,
  };
}

/** 영역 요율(rewardRates) → 규칙. 한도가 확인되지 않은 큰 요율은 뺍니다. */
function fromRewardRate(rate: RewardRate, cardMin: number): SpendRule | null {
  if (!rate.verified || rate.spendUnit <= 0 || rate.unitValue <= 0) return null;
  if (NON_PAYMENT.test(rate.label)) return null;
  const pct = rate.rewardUnits * rate.unitValue / rate.spendUnit * 100;
  if (!Number.isFinite(pct) || pct <= 0 || pct > 100) return null;
  const cap = (rate.monthlyCapUnits !== undefined && rate.monthlyCapUnits !== null
    ? rate.monthlyCapUnits * rate.unitValue
    : rate.monthlyCapValue ?? null);
  const note = rate.note ?? '';
  const uncapped = cap === null && NO_CAP_STATED.test(note);
  // 한도가 없거나 미상인 규칙이 무제한으로 합산되지 않게: '한도 없음'이 확인되면 그대로,
  // 확인되지 않았으면 2% 이하 기본 적립만 기본 혜택으로 인정합니다.
  if (cap === null && !uncapped && pct > 2) return null;
  const terms = rate as RewardRate & RuleTerms;
  const cond = conditionsOf(rate.label, note, '', terms);
  return {
    label: rate.label,
    scope: scopeOf(rate.label),
    rate: pct,
    cap,
    tier: null,
    maxSpend: null,
    txCap: cond.txCap,
    txSpendCap: cond.txSpendCap,
    unchecked: terms.termsMatched === false,
    minSpend: rate.minimumSpend ?? cardMin,
    spendExcluded: rate.spendExcluded,
    specific: cond.specific,
    conditional: cond.conditional,
    condition: cond.condition,
    groups: [],
    source: '영역 요율',
  };
}

/** 배분 계획(spendingPlans) → 규칙 (실적 구간별로). */
function fromPlans(card: Card): SpendRule[] {
  const out: SpendRule[] = [];
  (card.spendingPlans ?? []).forEach((plan, planIndex) => {
    if (!plan.verified) return;
    const groupCap = new Map((plan.groups ?? []).filter(g => Number.isFinite(g.cap) && g.cap >= 0).map(g => [g.id, g.cap]));
    for (const rule of plan.rules) {
      if (!(rule.ratePercent > 0) || rule.ratePercent > 100) continue;
      if (NON_PAYMENT.test(rule.label)) continue;
      const note = rule.note ?? '';
      const source = benefitText(card, rule.label, rule.ratePercent);
      const ruleTerms = rule as typeof rule & RuleTerms;
      // 손 검수 배분 계획의 건당 한도(transactionCap, '결제 건당 최대 1천원')도 단건 결제 상한으로 겁니다.
      const verifiedTx = typeof rule.transactionCap === 'number' && rule.transactionCap > 0 ? rule.transactionCap : null;
      const terms: RuleTerms = verifiedTx === null ? ruleTerms
        : {...ruleTerms, perPaymentCap: Math.min(verifiedTx, ruleTerms.perPaymentCap ?? Infinity)};
      const cond = conditionsOf(rule.label, note, source, terms);
      let cap = rule.monthlyCap ?? null;
      if (cap === null && rule.maxSpend) cap = Math.round(rule.maxSpend * rule.ratePercent / 100);
      const groupIds = (rule.groupIds ?? []).filter(id => groupCap.has(id));
      // 통합 한도 그룹에 묶인 규칙: 그 그룹 한도가 이 규칙의 월 상한(같은 그룹끼리는 cardMonthlyBenefit에서 나눠 씀)
      if (cap === null && groupIds.length) cap = Math.min(...groupIds.map(id => groupCap.get(id)!));
      const uncapped = cap === null && NO_CAP_STATED.test(note);
      // 한도 미상 규칙은 무제한으로 더하지 않습니다(계산에서 제외).
      if (cap === null && !uncapped) continue;
      out.push({
        label: rule.label,
        scope: scopeOf(rule.label),
        rate: rule.ratePercent,
        cap,
        tier: plan.minimumSpend,
        maxSpend: rule.maxSpend ?? null,
        txCap: cond.txCap,
        txSpendCap: cond.txSpendCap,
        unchecked: terms.termsMatched === false,
        minSpend: plan.minimumSpend ?? card.minimumSpend ?? 0,
        spendExcluded: rule.spendExcluded,
        specific: cond.specific,
        conditional: cond.conditional,
        condition: cond.condition,
        groups: groupIds.map(id => `${planIndex}|${id}`),
        source: '배분 계획',
      });
    }
  });
  return out;
}

/** 배분 계획 그룹 키 → 그룹 월 통합 한도 */
function groupCapsOf(card: Card): Record<string, number> {
  const out: Record<string, number> = {};
  (card.spendingPlans ?? []).forEach((plan, planIndex) => {
    if (!plan.verified) return;
    for (const g of plan.groups ?? []) if (Number.isFinite(g.cap) && g.cap >= 0) out[`${planIndex}|${g.id}`] = g.cap;
  });
  return out;
}

/** 같은 혜택이 여러 구간·요율에 겹치면 한 번만 (같은 이름·요율·한도·구간) */
function dedupe(rules: SpendRule[]) {
  const seen = new Set<string>();
  return rules.filter(r => {
    const key = `${r.label.replace(/\s+/g, '')}|${r.rate.toFixed(3)}|${r.cap ?? ''}|${r.tier ?? ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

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

/** 혜택 이름에 '통합 월 5천~5만원'처럼 카드 전체 한도가 적힌 경우 그 상한 — 상한으로만 씁니다. */
function sharedHardCap(card: Card): number | null {
  let best: number | null = null;
  for (const benefit of card.benefits ?? []) {
    // '통합 월 5천~5만원(10만~100만원)' — 괄호 앞의 월 한도 범위 중 높은 쪽이 카드 전체 한도
    const range = /통합\s*월\s*([\d,]+)\s*(만|천)?\s*원?\s*[~∼-]\s*([\d,]+)\s*(만|천)?\s*원/.exec(benefit.title);
    const single = range ? null : /통합\s*월\s*([\d,]+)\s*(만|천)?\s*원/.exec(benefit.title);
    const value = range ? won(benefit.title, range[3], range[4]) : single ? won(benefit.title, single[1], single[2]) : null;
    if (value && (!best || value > best)) best = value;
  }
  return best;
}

/** 이번 달 그 카드에 spend를 쓸 때 적용되는 카드 전체 한도 (검증된 계획이 있을 때) */
export function planCapAt(profile: CardProfile, spend: number) {
  const tier = profile.planCaps.find(t => spend >= t.minimumSpend);
  return tier ? tier.cap : null;
}

const profileCache = new WeakMap<Card, CardProfile>();

export function cardProfile(card: Card): CardProfile {
  const cached = profileCache.get(card);
  if (cached) return cached;
  const cardMin = card.minimumSpend ?? 0;
  const rules = dedupe(fromPlans(card));
  for (const rate of card.rewardRates ?? []) {
    const rule = fromRewardRate(rate, cardMin);
    if (rule) rules.push(rule);
  }
  const tierMins = [...new Set(rules.map(r => r.tier).filter((t): t is number => t !== null))].sort((a, b) => a - b);
  const profile: CardProfile = {
    card,
    rules,
    tiers: tierMins.map(minimumSpend => ({minimumSpend, rules: rules.filter(r => r.tier === minimumSpend)})),
    minimumSpend: cardMin,
    annualFee: card.annualFeeMin,
    planCaps: planCaps(card),
    hardCap: sharedHardCap(card),
    groupCaps: groupCapsOf(card),
    overseasFee: card.overseasFeeWaiver && card.overseasFeeWaiver.rate > 0 ? {rate: card.overseasFeeWaiver.rate, minSpend: card.overseasFeeWaiver.minimumSpend} : null,
  };
  profileCache.set(card, profile);
  return profile;
}

/** 그 실적 구간에서 쓸 수 있는 규칙 (구간 구분이 없는 영역 요율 포함) */
function rulesAtTier(profile: CardProfile, tier: number | null) {
  return profile.rules.filter(r => r.tier === null || r.tier === tier);
}

/** 단건 결제는 카드의 가장 낮은 실적 구간을 가정합니다 — 최고 구간 한도를 붙이지 않습니다(A9). */
export function baseTier(profile: CardProfile): number | null {
  return profile.tiers[0]?.minimumSpend ?? null;
}

/** 이번 달 spend 가 도달한 가장 높은 실적 구간 (없으면 null) */
export function tierAt(profile: CardProfile, spend: number): number | null {
  let found: number | null = null;
  for (const tier of profile.tiers) if (spend >= tier.minimumSpend) found = tier.minimumSpend;
  return found;
}

/** 한 건 결제에서 이 규칙이 주는 혜택 (한도·구간 상한 반영) */
function benefitOf(rule: SpendRule, amount: number, room: number | null, single = true) {
  let spendable = amount;
  if (rule.maxSpend !== null) spendable = Math.min(spendable, rule.maxSpend);
  // '1회 이용금액 10만원 한도'는 한 건 결제에서만 겁니다.
  if (single && rule.txSpendCap !== null) spendable = Math.min(spendable, rule.txSpendCap);
  let benefit = spendable * rule.rate / 100;
  // 1회(건당) 한도는 한 건 결제에서만 겁니다 — 월 합계는 결제를 나눠 쓸 수 있습니다.
  if (single && rule.txCap !== null) benefit = Math.min(benefit, rule.txCap);
  if (rule.cap !== null) benefit = Math.min(benefit, rule.cap);
  if (room !== null) benefit = Math.min(benefit, room);
  return benefit > 0 ? benefit : 0;
}

export type PaymentPick = {
  profile: CardProfile;
  benefit: number;
  rate: number;
  ruleLabel: string;
  cap: number | null;
  /** 실적 조건 금액 */
  minimumSpend: number;
  /** 전용 가맹점·조건부 혜택이면 이유 */
  condition: string | null;
  /** 건당 혜택 한도·1회 이용금액 한도 (화면 표시용) */
  txCap: number | null;
  txSpendCap: number | null;
  /** 건당 조건을 상품설명서 정리본과 맞춰 보지 못한 규칙 */
  unchecked: boolean;
};

function picksFor(cards: Card[], amount: number, category: SpendCategory, general: boolean, limit = Infinity): PaymentPick[] {
  const out: PaymentPick[] = [];
  if (!(amount > 0)) return out;
  const seen = new Set<string>();
  for (const card of cards) {
    if (card.discontinuedAt !== undefined) continue;
    const profile = cardProfile(card);
    // 해외결제는 수수료 면제를 같은 결제의 혜택에 더합니다(규칙이 없어도 면제만으로 순위에 듭니다).
    const fee = general && category === 'overseas' ? profile.overseasFee : null;
    if (!profile.rules.length && !fee) continue;
    // 발급 대상이 정해진 카드(국제학생증·지역 주민·사업자 등)는 일반 순위에서 빼고 조건부 목록에 둡니다.
    const target = card.issueTarget ?? null;
    if (general && target) continue;
    const tier = baseTier(profile);
    let best: {rule: SpendRule; benefit: number} | null = null;
    for (const rule of rulesAtTier(profile, tier)) {
      if (!ruleApplies(rule, category)) continue;
      if (general && (rule.specific || rule.conditional)) continue;
      if (!general && !target && !(rule.specific || rule.conditional)) continue;
      if (rule.minSpend > 0 && tier !== null && rule.minSpend > tier) continue;
      const benefit = benefitOf(rule, amount, null);
      if (benefit <= 0) continue;
      if (!best || benefit > best.benefit || (benefit === best.benefit && rule.rate > best.rule.rate)) best = {rule, benefit};
    }
    const feeOk = fee !== null && (fee.minSpend <= 0 || (tier !== null && tier >= fee.minSpend));
    if (!best && !feeOk) continue;
    let benefit = best?.benefit ?? 0;
    const cardCap = profile.planCaps.length ? Math.min(...profile.planCaps.map(p => p.cap)) : null;
    if (cardCap !== null) benefit = Math.min(benefit, cardCap);
    if (profile.hardCap !== null) benefit = Math.min(benefit, profile.hardCap);
    // 수수료 면제는 카드 혜택 한도와 따로입니다.
    const feeBenefit = feeOk ? amount * fee!.rate / 100 : 0;
    benefit += feeBenefit;
    // 같은 상품의 브랜드·디자인 변형은 한 번만
    const key = `${card.issuer}|${card.familyId ?? card.familyName ?? card.name}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const rule = best?.rule ?? null;
    const need = rule && rule.minSpend > 0 ? rule.minSpend : feeOk && !rule ? fee!.minSpend : profile.minimumSpend;
    out.push({
      profile,
      benefit: Math.round(benefit),
      rate: benefit / amount * 100,
      ruleLabel: [rule?.label, feeBenefit > 0 ? `${OVERSEAS_FEE_LABEL} ${fee!.rate}%` : null].filter(Boolean).join(' + '),
      cap: rule?.cap ?? null,
      minimumSpend: need,
      condition: [target ? `발급 대상: ${target}` : null, rule?.condition ?? null].filter(Boolean).join(' · ') || null,
      txCap: rule?.txCap ?? null,
      txSpendCap: rule?.txSpendCap ?? null,
      unchecked: rule?.unchecked ?? false,
    });
  }
  return out.sort((a, b) => b.benefit - a.benefit || b.rate - a.rate).slice(0, limit);
}

/** 한 건 결제: 금액·업종 → 카드별 예상 혜택 순위 (업종 일반 혜택만) */
export function rankPayment(cards: Card[], amount: number, category: SpendCategory, limit = 40): PaymentPick[] {
  return picksFor(cards, amount, category, true, limit);
}

/** 업종 일반 비교에서 뺀 전용 가맹점·조건부 혜택 — 결과에 따로 보여 줍니다. */
export function rankExcluded(cards: Card[], amount: number, category: SpendCategory, limit = Infinity): PaymentPick[] {
  return picksFor(cards, amount, category, false, limit);
}

/** 이번 달 카드에 실제로 쓰는 금액이 실적 조건을 넘는지 */
export function meetsMinimum(profile: CardProfile, rule: SpendRule | null, cardSpend: number) {
  const need = rule?.minSpend ?? profile.minimumSpend;
  if (!(need > 0)) return true;
  return cardSpend >= need;
}

export type CategoryMix = Record<SpendCategory, number>;

/** 월 소비액과 비중 → 영역별 금액 */
export function mixAmounts(total: number, shares: CategoryMix) {
  const sum = CATEGORIES.reduce((n, c) => n + (shares[c.id] ?? 0), 0) || 1;
  const out = {} as CategoryMix;
  for (const c of CATEGORIES) out[c.id] = total * (shares[c.id] ?? 0) / sum;
  return out;
}

export type BenefitRow = {category: SpendCategory; amount: number; benefit: number; label: string};

/**
 * 카드 한 장에 월 spend 를 mix 비중대로 쓸 때의 예상 혜택.
 * - 실적용 매출과 혜택 원매출을 분리한 뒤 충족 가능한 구간별로 비교합니다(A9).
 * - 업종마다 혜택이 가장 큰 규칙을 붙이고, 같은 규칙(한도)에 걸린 금액은 한도를 나눠 씁니다.
 * - 전용 가맹점·시간대·일 회수 조건 혜택은 일반 조합 계산에서 뺍니다.
 * - 전월실적을 못 채우면 해당 조건이 걸린 혜택만 제외합니다.
 */
export function cardMonthlyBenefit(profile: CardProfile, spend: number, mix: CategoryMix): {benefit: number; rows: BenefitRow[]} {
  if (!(spend > 0)) return {benefit: 0, rows: []};
  // 같은 월 예산을 둘째 달에도 유지할 수 있는 구간만 비교한다. 월 합계 모드에서는
  // 결제 분할이 가능하지만, 단건 원매출의 일부만 실적으로 돌리지는 않는다(calc.js).
  const amounts = mixAmounts(spend, mix);
  const thresholds = new Set([0, ...profile.rules.map(r => r.minSpend), profile.overseasFee?.minSpend ?? 0]);
  let best: {benefit: number; rows: BenefitRow[]} = {benefit: 0, rows: []};
  for (const minimum of thresholds) {
    if (minimum > spend) continue;
    const option = monthlyAtMinimum(profile, spend, amounts, minimum);
    if (option.benefit > best.benefit) best = option;
  }
  return best;
}

function monthlyAtMinimum(profile: CardProfile, spend: number, amounts: CategoryMix, minimum: number) {
  const tier = tierAt(profile, minimum);
  let available = spend - minimum, excludedAbroad = 0;
  const excluded = (rule: SpendRule) => rule.spendExcluded ?? profile.card.benefitSpendExcluded ?? true;
  const rules = rulesAtTier(profile, tier).filter(r => !r.specific && !r.conditional && r.rate > 0 && r.minSpend <= minimum);
  const fee = profile.overseasFee && (amounts.overseas ?? 0) > 0 && minimum >= profile.overseasFee.minSpend ? profile.overseasFee : null;
  if (!rules.length && !fee) return {benefit: 0, rows: []};
  const left = new Map<SpendRule, number | null>();
  for (const rule of rules) left.set(rule, rule.cap);
  // 통합 한도 그룹: 같은 그룹 규칙끼리 남은 그룹 한도를 나눠 씁니다.
  const groupLeft = new Map<string, number>();
  for (const rule of rules) for (const key of rule.groups) if (key in profile.groupCaps) groupLeft.set(key, profile.groupCaps[key]);
  const roomOf = (rule: SpendRule) => {
    let room = left.get(rule) ?? null;
    for (const key of rule.groups) {
      const g = groupLeft.get(key);
      if (g !== undefined) room = room === null ? g : Math.min(room, g);
    }
    return room;
  };
  const rows: BenefitRow[] = [];
  // 업종마다 실제 혜택이 가장 큰 규칙을 고릅니다(높은 요율이 한도에 걸려 손해인 경우 방지).
  const order = [...CATEGORIES].sort((a, b) => (amounts[b.id] ?? 0) - (amounts[a.id] ?? 0));
  for (const c of order) {
    const amount = amounts[c.id] ?? 0;
    if (!(amount > 0)) continue;
    let best: {rule: SpendRule; benefit: number} | null = null;
    for (const rule of rules) {
      if (!ruleApplies(rule, c.id)) continue;
      const room = roomOf(rule);
      const benefit = benefitOf(rule, excluded(rule) ? Math.min(available, amount) : amount, room, false);
      if (benefit <= 0) continue;
      if (!best || benefit > best.benefit) best = {rule, benefit};
    }
    if (!best) continue;
    const room = left.get(best.rule);
    if (room !== null && room !== undefined) left.set(best.rule, room - best.benefit);
    for (const key of best.rule.groups) {
      const g = groupLeft.get(key);
      if (g !== undefined) groupLeft.set(key, g - best.benefit);
    }
    // 이 한도를 채우는 데 필요한 결제액만 혜택 거래로 배분하고 나머지는 실적용으로 남긴다.
    const purchase = Math.min(amount, best.benefit * 100 / best.rule.rate);
    if (excluded(best.rule)) {
      available = Math.max(0, available - purchase);
      if (c.id === 'overseas') excludedAbroad = purchase;
    }
    rows.push({category: c.id, amount: purchase, benefit: best.benefit, label: best.rule.label});
  }
  let total = rows.reduce((n, r) => n + r.benefit, 0);
  let cap = planCapAt(profile, minimum);
  if (profile.hardCap !== null) cap = cap === null ? profile.hardCap : Math.min(cap, profile.hardCap);
  if (cap !== null && total > cap && total > 0) {
    const scale = cap / total;
    for (const row of rows) row.benefit = row.benefit * scale;
    total = cap;
  }
  // 해외 결제 수수료 면제: 해외결제 금액 전체에 붙고 카드 혜택 한도와 따로입니다(HJ 2026-12-12).
  if (fee) {
    const abroad = Math.min(amounts.overseas ?? 0, profile.card.overseasFeeWaiver?.countsTowardMinimumSpend ? spend : available + excludedAbroad);
    const benefit = abroad * fee.rate / 100;
    const row = rows.find(r => r.category === 'overseas');
    if (row) {row.benefit += benefit; row.label = `${row.label} + ${OVERSEAS_FEE_LABEL}`;}
    else rows.push({category: 'overseas', amount: abroad, benefit, label: OVERSEAS_FEE_LABEL});
    total += benefit;
  }
  return {benefit: total, rows};
}

export type ComboCard = {profile: CardProfile; spend: number; benefit: number; share: number; rows: BenefitRow[]};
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
    .filter(c => c.discontinuedAt === undefined && !c.issueTarget)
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