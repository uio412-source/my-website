// 계산기 정확도(2026-12-11 HJ 요청): 상품설명서 정리본(card.terms, scripts/card-terms.mjs)의
// 혜택 줄을 계산 규칙(spendingPlans 규칙·rewardRates)에 구조화된 값으로 붙입니다.
//
//   perPaymentCap      건당(1회) 혜택 한도(원)      — '건당 3,300원', '1회 최대 5천원', capScope 건 + cap
//   perPaymentSpendCap 1회 이용금액 한도(원)        — '1회 이용금액 10만원 한도' (혜택 = min(결제, 이 금액) × 요율)
//   place              적용처(정리본 원문 그대로)
//   merchantOnly       적용처가 업종이 아니라 가맹점 이름 목록이면 true (스타벅스·투썸…, 아웃백·빕스…)
//   termsMatched       정리본 줄과 맞춘 규칙인지 (false면 계산기가 '확인 필요'로 표시)
// 카드에는 issueTarget(발급 대상 제한: 국제학생증·지역 주민·사업자 등)을 붙입니다.
//
// 정리본에 같은 이름의 칸(perPaymentCap·perPaymentSpendCap·merchants·issueTarget)이 있으면 그 값을 먼저 씁니다
// (docs/data-update.md 7장). 칸이 비었으면 정리본의 limits·conditions 원문에서 읽고, 못 읽으면 null로 둡니다 — 값을 지어내지 않습니다.

const won = (n, unit) => {
  const v = Number(String(n ?? '').replace(/,/g, ''));
  if (!Number.isFinite(v) || v <= 0) return null;
  return Math.round(v * (unit === '만' ? 10000 : unit === '천' ? 1000 : 1));
};
const NUM = String.raw`([\d,]+(?:\.\d+)?)\s*(만|천)?\s*원`;
/** 1회 이용금액 한도 — 결제금액 상한 */
const SPEND_CAP = new RegExp(String.raw`(?:1회|건당|회당|1건)\s*(?:이용|결제|주유|승인)\s*금액\s*(?:최대\s*)?` + NUM);
/** 건당 혜택 한도 — 뒤에 '이상·미만·이용·결제'가 오면 최소 결제 조건이라 읽지 않습니다 */
const TX_CAP = new RegExp(String.raw`(?:건당|1회|회당|1건)\s*(?:할인|적립|캐시백)?\s*(?:한도\s*)?(?:최대\s*)?` + NUM + String.raw`(?!\s*(?:이상|미만|초과|이용|결제|승인))`);
/** 하루 혜택 한도 — 한 건 결제에 이 금액을 넘기지 않습니다 */
const DAY_CAP = new RegExp(String.raw`(?:1일|일)\s*(?:할인|적립)?\s*(?:한도\s*)?(?:최대\s*)?` + NUM + String.raw`(?!\s*(?:이상|미만|초과|이용|결제|승인))`);

/** 적용처 어디에 있어도 넓은 범위(업종·전체)라는 말 */
const BROAD = /업종|가맹점|전체|모든|전\s*매장|국내|해외|일반|업소|이상|(?<!(?:정기|자동)\s*)결제\s*$|이용\s*$|온\s*[·∙]?\s*오프라인|공과금|관리비/;
/** 나열된 한 칸이 업종 이름인지 ('편의점', '대형 마트', '시내버스') — '이마트'·'카페베네'처럼 붙여 쓴 가게 이름은 업종이 아님 */
const CATEGORY = /^(?:.*\s)?(?:편의점|대형\s*마트|마트|슈퍼(?:마켓)?|음식점|식당|외식|카페|커피\s*전문점|커피|베이커리|제과점|주유소|충전소|대중\s*교통|(?:시내|광역|고속|공항)?\s*버스|(?:공항)?\s*철도|통행료|음원|도서|공연|영화|주유|의료|앱|지하철|택시|철도|기차|쇼핑몰|온라인\s*쇼핑(?:몰)?|백화점|병원|의원|약국|학원|서점|영화관|극장|통신\s*요금|통신|이동\s*통신|보험|렌탈|배달\s*앱|간편\s*결제|OTT|스트리밍|교통|여행|항공|호텔|면세점|숙박|미용실|세탁|동물\s*병원)$/;

/** 적용처가 가맹점 이름만 나열한 것인지 — 괄호 속 설명은 빼고 봅니다 */
export function merchantOnly(place) {
  const text = String(place ?? '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').trim();
  if (!text || BROAD.test(text)) return false;
  const split = t => t.split(/[·∙,、/]|\s+및\s+|\s+또는\s+/).map(s => s.trim()).filter(Boolean);
  // 'FOOD(음식점·베이커리)'처럼 괄호 안에 업종이 적혀 있으면 가맹점 목록이 아님
  const inner = [...String(place).matchAll(/\(([^)]*)\)|\[([^\]]*)\]/g)].flatMap(m => split(m[1] ?? m[2] ?? ''));
  if (inner.some(p => CATEGORY.test(p))) return false;
  // '지니 정기결제'·'SKT 자동이체'·'CU 오프라인 매장'은 가게 이름만 봅니다.
  const parts = split(text).map(p => p.replace(/\s*(?:정기\s*결제|자동\s*(?:결제|이체|납부)|(?:오프라인|온라인)?\s*매장|이용)$/, '').trim()).filter(Boolean);
  return parts.length > 0 && parts.every(p => p.length <= 14 && !CATEGORY.test(p));
}

const limitText = b => [b.limits, ...(b.conditions ?? [])].filter(Boolean).join(' · ');

/** 정리본 혜택 줄 하나 → 구조화된 계산 조건 */
export function benefitShape(b) {
  const text = limitText(b);
  const explicit = k => (typeof b[k] === 'number' && b[k] > 0 ? b[k] : null);
  let perPaymentSpendCap = explicit('perPaymentSpendCap');
  let perPaymentCap = explicit('perPaymentCap');
  if (perPaymentSpendCap === null) { const m = SPEND_CAP.exec(text); if (m) perPaymentSpendCap = won(m[1], m[2]); }
  if (perPaymentCap === null) {
    const m = TX_CAP.exec(text.replace(SPEND_CAP, ' '));
    const d = DAY_CAP.exec(text.replace(SPEND_CAP, ' '));
    const caps = [m && won(m[1], m[2]), d && won(d[1], d[2])].filter(v => v > 0);
    if (caps.length) perPaymentCap = Math.min(...caps);
  }
  // capScope 건 + cap은 건당 혜택 한도입니다(docs/data-update.md 7장). 원문의 1회 이용금액과 같은 금액이면
  // 결제금액 한도를 cap에 잘못 적은 줄이라 혜택 한도로 쓰지 않습니다.
  if (b.capScope === '건' && typeof b.cap === 'number' && b.cap > 0 && b.cap !== perPaymentSpendCap) perPaymentCap ??= b.cap;
  const merchants = Array.isArray(b.merchants) && b.merchants.length ? b.merchants : null;
  const only = merchants ? true : merchantOnly(b.place);
  return {
    // 목록 파일(card-list.json)을 가볍게: 가맹점 목록 혜택만 짧은 적용처를 남깁니다.
    place: only ? shortPlace(merchants ? merchants.join('·') : b.place) : null,
    merchantOnly: only,
    perPaymentCap,
    perPaymentSpendCap,
  };
}

/** '스타벅스·투썸플레이스·커피빈(국내 매장)' → '스타벅스·투썸플레이스 등' */
export function shortPlace(place) {
  const parts = String(place ?? '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').split(/[·∙,、/]/).map(p => p.trim()).filter(Boolean);
  return parts.length > 2 ? `${parts.slice(0, 2).join('·')} 등` : parts.join('·');
}

/** 값이 있는 칸만 (목록 파일 크기) */
const compact = shape => Object.fromEntries(Object.entries(shape).filter(([, v]) => v !== null && v !== false));

/** 상품설명서 혜택 표를 기계 변환한 규칙(tools/data/terms_to_plans.py)의 note */
const CONVERTED = /상품설명서 혜택 표에서 변환/;

const norm = s => String(s ?? '').replace(/\s+/g, '').toLowerCase();
const pctOf = s => { const m = /(\d+(?:\.\d+)?)\s*%/.exec(String(s ?? '')); return m ? Number(m[1]) : null; };

/** 계산 규칙 이름('커피 55%')에 맞는 정리본 줄 — 이름이 같고 요율이 같은 줄이 하나일 때만 */
// '딜리버리 · 전월 40만원'처럼 실적 구간을 붙인 이름은 구간 표기를 떼고 봅니다(2026-12-12).
const bare = s => norm(String(s ?? '').replace(/\s*·\s*전월\s*[\d,]+\s*만?\s*원.*$/, '').replace(/\s*\d+(?:\.\d+)?\s*%.*$/, ''));
// 2026-12-12: 같은 이름·요율 줄이 여럿이어도 값·한도·조건·적용처가 모두 같으면(변형별로 되풀이한 줄) 같은 줄로 봅니다.
const sameRow = b => JSON.stringify([norm(b.value), b.cap ?? null, b.capScope ?? null, norm(b.place), norm(limitText(b)), b.perPaymentCap ?? null, b.perPaymentSpendCap ?? null, b.merchants ?? null]);
function pick(same, rate) {
  const byRate = same.filter(b => rate === null || pctOf(b.value) === null || Math.abs(pctOf(b.value) - rate) < 0.01);
  if (byRate.length === 1) return byRate[0];
  if (byRate.length > 1 && new Set(byRate.map(sameRow)).size === 1) return byRate[0];
  return same.length === 1 ? same[0] : null;
}
function findBenefit(benefits, label, rate) {
  const name = bare(label);
  if (!name) return null;
  const found = pick(benefits.filter(b => norm(b.label) === name || norm(b.group) === name), rate);
  if (found) return found;
  // 2026-12-12: 위에서 못 맞춘 줄만 차례로 더 찾습니다(이미 맞춘 줄은 그대로).
  // ① 정리본 이름에도 요율이 붙은 줄('온라인쇼핑몰 1%') ② 이름과 묶음 이름이 겹치면 이름이 같은 줄 우선
  // ③ 이름이 '기본Ⅰ'처럼 구분 이름이고 규칙 이름이 적용처('국내/외 가맹점')인 줄
  for (const same of [
    benefits.filter(b => bare(b.label) === name),
    benefits.filter(b => bare(b.group) === name),
    benefits.filter(b => bare(b.place) === name),
  ]) {
    if (!same.length) continue;
    const hit = pick(same, rate);
    if (hit) return hit;
  }
  return null;
}

/** 발급 대상이 정해진 카드 — 정리본 issueTarget이 먼저, 없으면 카드 이름으로 */
const TARGETS = [
  [/ISIC|국제\s*학생증/i, '국제학생증 소지자'],
  [/시민\s*카드|도민\s*카드|구민\s*카드/, '해당 지역 주민'],
  [/나라사랑/, '병역 의무자'],
  [/국군\s*복지|군\s*복지/, '군인·군무원'],
  [/공무원연금/, '공무원연금 가입자'],
  [/공무원|교직원/, '공무원·교직원'],
  [/임직원/, '해당 회사 임직원'],
  [/\bBiz\b|비즈|SOHO|소호|사업자|법인/i, '사업자'],
];
export function issueTarget(card) {
  const explicit = card.terms?.issueTarget;
  if (typeof explicit === 'string' && explicit.trim()) return explicit.trim();
  for (const [re, label] of TARGETS) if (re.test(card.name ?? '')) return label;
  return null;
}

/** cards의 계산 규칙에 정리본 조건을 붙입니다 (card.terms가 붙은 뒤에 부릅니다) */
export function attachRuleTerms(cards) {
  const stats = {cards: 0, rules: 0, matched: 0, perPaymentCap: 0, perPaymentSpendCap: 0, merchantOnly: 0, issueTarget: 0};
  const out = cards.map(card => {
    const target = issueTarget(card);
    const benefits = card.terms?.benefits ?? [];
    const hasPlans = (card.spendingPlans ?? []).some(p => p.verified) || (card.rewardRates ?? []).some(r => r.verified);
    if (!hasPlans && !target) return card;
    let next = card;
    if (target) { next = {...next, issueTarget: target}; stats.issueTarget++; }
    if (!hasPlans) return next;
    stats.cards++;
    const shape = (label, rate, note) => {
      stats.rules++;
      const b = benefits.length ? findBenefit(benefits, label, rate) : null;
      // 정리본과 맞추지 못한 줄만 표시합니다(맞춘 줄은 칸을 늘리지 않음).
      // 손으로 검수한 규칙(기계 변환이 아닌 줄)은 표시하지 않습니다.
      if (!b) return CONVERTED.test(note ?? '') ? {termsMatched: false} : {};
      stats.matched++;
      const s = benefitShape(b);
      if (s.perPaymentCap) stats.perPaymentCap++;
      if (s.perPaymentSpendCap) stats.perPaymentSpendCap++;
      if (s.merchantOnly) stats.merchantOnly++;
      return compact(s);
    };
    const spendingPlans = card.spendingPlans?.map(plan => plan.verified
      ? {...plan, rules: plan.rules.map(rule => ({...rule, ...shape(rule.label, rule.ratePercent, rule.note)}))}
      : plan);
    const rewardRates = card.rewardRates?.map(rate => rate.verified
      ? {...rate, ...shape(rate.label, rate.spendUnit > 0 ? rate.rewardUnits * rate.unitValue / rate.spendUnit * 100 : null, rate.note)}
      : rate);
    return {...next, ...(spendingPlans ? {spendingPlans} : {}), ...(rewardRates ? {rewardRates} : {})};
  });
  return {cards: out, stats};
}
