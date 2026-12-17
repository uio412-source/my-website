import type {Benefit, Card, RewardRate} from './catalog-types';

export const defaults = {
  amount: 50000,
  category: '커피',
  merchant: '',
  issuer: '',
  type: '',
  fee: '',
  brand: '',
  confirmed: true,
  qualified: true,
  mine: false,
  sort: 'rate',
  mile: 15,
  point: 1,
  hotel: 8,
  airline: 15,
};
export type Query = typeof defaults;
// 아시아나 제휴카드는 2026-12-17 결제(이용)분부터 아시아나 마일 대신 대한항공 스카이패스로 1:0.82 적립됩니다
// (아시아나항공 2026-11-20 안내·KB국민카드 약관 개정). 아시아나 마일로 적힌 혜택은 항공마일 값 × 0.82로 계산합니다.
export const ASIANA_TO_SKYPASS = 0.82;
const ASIANA = /아시아나|ASIANA/i,
  SKYPASS = /스카이패스|SKY\s*PASS|대한항공/i;
/** 아시아나 마일만 적립하는 줄·카드인지(대한항공과 함께 적힌 택1 줄은 스카이패스 기준이라 아님) */
export const asianaOnly = (text: string) => ASIANA.test(text) && !SKYPASS.test(text);
export const clean = (s: string) => s.toLowerCase().replace(/\s/g, '');
const money = String.raw`(\d+(?:\.\d+)?(?:천만|만(?:\d+천?)?|천)?)원`;
const rx = (s: string) => new RegExp(s.replaceAll('#', money), 'g');
export function numberKR(s: string): number {
  const [head, rest] = s.replace(/[,\s원]/g, '').split('만');
  if (rest != null) return numberKR(head) * 10000 + numberKR(rest);
  return head.endsWith('천')
    ? Number(head.slice(0, -1)) * 1000
    : head.endsWith('백')
      ? Number(head.slice(0, -1)) * 100
      : Number(head);
}
const compact = (s: string) => s.replace(/(\d)\s+(?=\d)/g, '$1·').replace(/[\s,]/g, '');
export function limits(text: string) {
  const s = compact(text);
  const values = (pattern: string) => [...s.matchAll(rx(pattern))].map((m) => numberKR(m[1]));
  const count = (period: string) =>
    Math.min(Infinity, ...[...s.matchAll(new RegExp(period + '(\\d+)회', 'g'))].map((m) => +m[1]));
  const daily = count('일'),
    monthly = count('월');
  const perPayment = Math.min(Infinity, ...values('(?:건당|1회당)(?:최대|할인|한도)*#(?!이상|이용금액|결제분)'));
  const monthCap = Math.min(
    Infinity,
    ...values('(?<!전)월(?:간|통합|할인|적립|캐시백|한도|최대|는|:|·)*#(?!이상|미만|당|구간)'),
  );
  const spend = Math.min(
    Infinity,
    ...values('(?:1회|건당)(?:최대)?(?:이용|결제|주유)금액(?:한도)?#(?!이상)'),
    ...values('#(?:이용금액까지|결제분까지)'),
  );
  const min = Math.max(0, ...values('(?:건당|1회|결제시|건별)(?:결제금액|이용금액)?#이상'));
  const cap = Math.min(
    Infinity,
    ...values(
      '(?:(?<!전)월|일|최대|건당|1회당|한도)(?:간|통합|할인|적립|캐시백|한도|최대|는|:|·)*#(?!이상|미만|당|이용금액|결제분|구간)',
    ),
    ...values('(?<!이용금액)(?<!결제금액)#(?:한도|/월|/건)'),
  );
  // 월 전체로는 건당 한도 × 월 횟수까지, 이번 결제는 한 번만.
  const monthMax = Math.min(monthCap, monthly === 0 || perPayment === 0 ? 0 : perPayment * monthly);
  return {daily, monthly, spend, min, cap: Math.min(cap, monthMax), monthMax};
}
const extra =
  /면제|무이자|발레(?:파킹)?|라운지|환율.?우대|환전.?우대|바우처|축하금|연간|연\s*\d+\s*만?원|연\s*1회|분기별|라이트할부|장기할부|플랜할인|보장|공항.?의전|연\s*1장|동시적립.*배/;
const chains = /스타벅스|커피빈|투썸|이디야|할리스|메가커피|빽다방|엔제리너스|카페베네|파스쿠찌/g;
export function parseBenefit(b: Pick<Benefit, 'category' | 'title' | 'detail'>) {
  const raw = b.title + ' · ' + (b.detail || '');
  const s = compact(raw).replaceAll('스마일페이', '간편결제'),
    title = compact(b.title);
  const limit = limits(raw);
  const unit = s.match(
    /(\d+(?:백만|천만|만|천)?)원당(?:최대)?(\d+(?:\.\d+)?(?:천|만)?)(?:[~∼-]\d+[천만]?)?(?:스카이패스|아시아나|AIR|호텔)?(마일|포인트|P|점|원|하나머니)/i,
  );
  const paired = s.match(/건당(\d+[만천]?)원\/(\d+[만천]?)원이상시(\d+[만천]?)원\/(\d+[만천]?)원/);
  const flatTiers = paired
    ? [
        {from: numberKR(paired[2]), value: numberKR(paired[4])},
        {from: numberKR(paired[1]), value: numberKR(paired[3])},
      ]
    : [];
  const tiers = [...s.matchAll(rx('#(?:이상[~∼-]?|[~∼-])(?:#(?:미만|이하)?)?[·:|]?(\\d+(?:\\.\\d+)?)%'))]
    .filter((m) => !/(전월|지난달|실적)[^;·]{0,12}$/.test(s.slice(0, m.index)))
    .map((m) => ({
      from: numberKR(m[1]),
      to: m[2] ? numberKR(m[2]) + (m[0].includes('이하') ? 1 : 0) : Infinity,
      rate: +m[3],
    }))
    .sort((a, b) => b.from - a.from);
  const rates = [...(title.includes('%') ? title : s).matchAll(/(\d+(?:\.\d+)?)%?(?:[~∼-]\d+(?:\.\d+)?)?%/g)]
    .map((m) => +m[1])
    .filter((n) => n <= 100);
  const flat =
    title.match(rx('#(?!당|이상|미만|구간|한도|까지)'))?.[0] ??
    s.match(rx('#(?=할인|캐시백|청구할인|환급|적립)'))?.[0] ??
    s.match(rx('(?:최대|(?<!전)월)#(?!이상|미만|당|구간|까지)'))?.[0].replace(/최대|월/, '');
  const points = s.match(/(\d+(?:천|만)?)(?:P\b|포인트|마일|하나머니)/i);
  const currency =
    unit?.[3] === '원' || (!unit && !rates.length && flat) || (/(?:캐시백|할인)/.test(title) && !/적립/.test(title));
  const kind = currency
    ? null
    : /마일/.test(s) && !/포인트/.test(title)
      ? /항공|스카이패스|아시아나|KAL|크리스플라이어/i.test(s)
        ? 'airline'
        : 'mile'
      : /호텔|본보이|힐튼|메리어트/.test(s) && /포인트|\dP/i.test(s)
        ? 'hotel'
        : /포인트|\dP\b|하나머니|페이북머니/i.test(s)
          ? 'point'
          : null;
  const unitCap = s.match(/(?:월|건당)(?:적립|최대|한도|·|:)*(\d+(?:천|만)?)(?:P\b|마일|포인트|하나머니)/i);
  return {
    limit,
    source: '',
    minimum: 0,
    tiers,
    flatTiers,
    rates,
    unitCap: unitCap ? numberKR(unitCap[1]) : Infinity,
    range: /\d%?[~∼-]\d+(?:\.\d+)?%/.test(title),
    unit: unit && numberKR(unit[1]) > 0 ? [numberKR(unit[1]), numberKR(unit[2])] : null,
    kind,
    asiana: kind === 'airline' && asianaOnly(s),
    fixed: flat ? numberKR(flat) : points ? numberKR(points[1]) : 0,
    extra:
      /리터당|L당|안내$/.test(title) ||
      extra.test(b.title) ||
      (!rates.length && !unit && extra.test(s)) ||
      /연1회|분기별|비자발급수수료/.test(s),
    general:
      /^(?:(?:국내외?|국내·외)?(?:전|모든)가맹점|기본적립(?:\d|국내|·국내)|기본할인\(국내전가맹점)/.test(s) &&
      !/추가|특별|해외전용|해외이용금액|^해외/.test(title),
    chains: raw.match(chains) ?? [],
    conditional: /시간대|오전|오후|요일|사이렌오더|전용|자동납부|선택형/.test(raw),
  };
}
type Rule = ReturnType<typeof parseBenefit>;
export function evaluate(r: Rule, q: Query) {
  const {cap, spend, daily, monthly, min} = r.limit;
  if (q.amount < min || !daily || !monthly || r.extra) return {value: 0, estimated: false};
  const amount = Math.min(q.amount, spend);
  const tier = r.tiers.find((t) => q.amount >= t.from && q.amount < t.to);
  const rate = tier?.rate ?? (r.tiers.length ? Math.min(...r.tiers.map((t) => t.rate)) : Math.min(...r.rates));
  const factor = r.kind ? q[r.kind] * (r.asiana ? ASIANA_TO_SKYPASS : 1) : 1;
  const raw = r.flatTiers.length
    ? (r.flatTiers.find((t) => amount >= t.from)?.value ?? 0)
    : r.unit
      ? Math.floor(amount / r.unit[0]) * r.unit[1] * factor
      : Number.isFinite(rate)
        ? (amount * rate * factor) / 100
        : r.fixed * factor;
  return {
    value: Math.floor(Math.min(cap, raw, r.kind ? (factor === 0 ? 0 : r.unitCap * factor) : Infinity) + 1e-8),
    estimated: r.range || (!!r.tiers.length && !tier) || (!r.tiers.length && new Set(r.rates).size > 1),
  };
}

// 전 가맹점 기본 요율은 업종별 혜택과 중복해서 더하지 않는다.
function basicRate(rate: RewardRate) {
  if (!rate.verified || rate.spendUnit <= 0 || rate.channel || rate.eligibilityRequirement) return false;
  const label = compact(rate.label);
  return (
    label === '일반결제' ||
    /^(?:국내외?|기본|전가맹점|모든가맹점)(?:모든가맹점|전가맹점|가맹점|기본|청구|할인|적립|캐시백|[\d.%]+|원당|마일|포인트리?)*$/.test(
      label,
    )
  );
}

function rateBenefit(rate: RewardRate, card: Card) {
  const title =
    card.benefits.find((b) => compact(b.title) === compact(rate.serviceTitle || rate.label))?.title ?? rate.label;
  const detail =
    rate.spendUnit === 100
      ? rate.rewardUnits + '% (' + rate.rewardUnit + ')'
      : rate.spendUnit + '원당 ' + rate.rewardUnits + rate.rewardUnit;
  const b = {title, detail, minimumSpend: rate.minimumSpend, category: '', rate: null, cap: null};
  const r = parseBenefit(b);
  r.general = true;
  r.limit.cap = rate.monthlyCapValue ?? Infinity;
  r.unitCap = rate.monthlyCapUnits ?? Infinity;
  r.kind =
    rate.rewardUnit === '원'
      ? null
      : /마일/i.test(rate.rewardUnit)
        ? /스카이패스|항공|아시아나/.test(card.name + rate.rewardUnit)
          ? 'airline'
          : 'mile'
        : /호텔|힐튼|본보이/.test(card.name + rate.rewardUnit)
          ? 'hotel'
          : 'point';
  r.asiana =
    r.kind === 'airline' &&
    (asianaOnly(rate.rewardUnit) || (!ASIANA.test(rate.rewardUnit) && !SKYPASS.test(rate.rewardUnit) && asianaOnly(card.name)));
  r.rates = rate.spendUnit === 100 ? [rate.rewardUnits] : [];
  r.unit = rate.spendUnit === 100 ? null : [rate.spendUnit, rate.rewardUnits];
  return {b, r};
}

export function buildIndex(cards: Card[]) {
  const categories = new Set<string>();
  const rules = cards.map((card) =>
    card.benefits.map((b) => {
      categories.add(b.category);
      const r = parseBenefit(b);
      // 아시아나 카드의 '1,000원당 1마일'처럼 항공사 이름이 줄에 없으면 카드 이름으로 정합니다.
      if ((r.kind === 'airline' || r.kind === 'mile') && !SKYPASS.test(b.title + b.detail) && asianaOnly(card.name)) {
        r.kind = 'airline';
        r.asiana = true;
      }
      const missing = !r.extra && !r.unit && !r.rates.length && !r.fixed && !r.flatTiers.length;
      if (missing) {
        const rates = card.rewardRates?.filter((x) => x.verified && x.serviceTitle === b.title && x.spendUnit > 0);
        if (rates?.length === 1) {
          const x = rates[0],
            fallback = rateBenefit(x, card);
          Object.assign(r, {
            unit: fallback.r.unit,
            rates: fallback.r.rates,
            kind: fallback.r.kind,
            asiana: fallback.r.asiana,
            unitCap: fallback.r.unitCap,
            source: x.label,
            minimum: x.minimumSpend,
          });
          r.limit.cap = Math.min(r.limit.cap, x.monthlyCapValue ?? Infinity);
        }
      }
      // 목록 원문이 짧아진 경우에도 동일 영역·요율의 검증된 한도는 지킨다.
      for (const plan of card.spendingPlans ?? []) {
        if (!plan.verified) continue;
        for (const x of plan.rules) {
          if (
            missing &&
            !r.unit &&
            !r.rates.length &&
            compact(x.label).replace(/[\d.]+%$/, '') === b.category &&
            x.monthlyCap != null
          ) {
            r.rates = [x.ratePercent];
            r.source = x.label;
            r.minimum = plan.minimumSpend;
          }
          if (!(x.label.includes(b.category) || x.label === b.title) || !r.rates.includes(x.ratePercent)) continue;
          r.limit.cap = Math.min(
            r.limit.cap,
            x.monthlyCap ?? Infinity,
            x.perPaymentCap ?? Infinity,
            ...plan.groups.filter((g) => x.groupIds.includes(g.id)).map((g) => g.cap),
          );
          r.limit.spend = Math.min(r.limit.spend, x.perPaymentSpendCap ?? Infinity);
        }
      }
      return r;
    }),
  );
  const basic = cards.map((card) => card.rewardRates?.filter(basicRate).map((rate) => rateBenefit(rate, card)) ?? []);
  return {
    basic,
    categories: [...categories].filter(Boolean).sort((a, b) => a.localeCompare(b, 'ko')),
    rules,
    issuers: [...new Set(cards.map((c) => c.issuer))].sort(),
  };
}
export type Index = ReturnType<typeof buildIndex>;
export type Deal = {title: string; url: string; value: number; applies: (card: Card) => boolean};
export function rank(cards: Card[], index: Index, q: Query, wallet: string[], deals: Deal[]) {
  const merchant = clean(q.merchant);
  const payment = q.category + ' ' + merchant;
  const theme = /상품권/.test(payment)
    ? '상품권 가능'
    : /관리비/.test(payment)
      ? '관리비'
      : /지방세/.test(payment)
        ? '지방세'
        : /국세/.test(payment)
          ? '국세'
          : '';
  const taxes = !theme && /세금/.test(payment);
  const extras = new Set<string>();
  let matched = 0;
  const rows = cards.flatMap((card, i) => {
    const fee = card.annualFeeMin;
    if (
      // 발급이 끝난 카드(discontinuedAt가 null이어도)는 내 지갑으로 볼 때만 둡니다.
      (!q.mine && card.discontinuedAt !== undefined) ||
      (q.confirmed && card.issuanceStatus !== 'confirmed') ||
      (q.mine && !wallet.includes(card.id)) ||
      (q.issuer && card.issuer !== q.issuer) ||
      (q.type && card.type !== q.type) ||
      (q.fee && (fee == null || fee > (q.fee === 'free' ? 0 : 100000))) ||
      (q.brand && !card.brands.some((b) => (q.brand === 'local' ? b === '국내전용' : b !== '국내전용'))) ||
      (!q.qualified && (card.minimumSpend ?? 0) > 0) ||
      (theme && card.paymentEligibility?.[theme]?.benefit !== 'allowed') ||
      (taxes && ['국세', '지방세'].some((k) => card.paymentEligibility?.[k]?.benefit !== 'allowed'))
    )
      return [];
    let best = -1,
      base = 0,
      estimated = false,
      applicable = false;
    for (const [j, r] of index.rules[i].entries()) {
      const b = card.benefits[j];
      if (
        !q.qualified &&
        ((b.minimumSpend ?? 0) > 0 ||
          r.minimum > 0 ||
          /(?:전월|지난달)(?:이용|실적|금액|카드|\s)*\d+[만천,]/.test(b.title + b.detail))
      )
        continue;
      if (r.extra) {
        extras.add(card.name + ' · ' + b.title);
        continue;
      }
      if (
        b.category !== q.category &&
        !(r.general && !/해외|연간|쿠폰/.test(q.category)) &&
        !(/^(커피|카페)$/.test(q.category) && /^(커피|카페)$/.test(b.category))
      )
        continue;
      if (merchant && r.chains.length && !r.chains.some((c) => merchant.includes(c))) continue;
      if (q.amount >= r.limit.min && r.limit.daily && r.limit.monthly) applicable = true;
      const result = evaluate(r, q);
      if (Number.isFinite(result.value) && result.value > base) {
        base = result.value;
        best = j;
        estimated = result.estimated;
      }
    }
    let b = card.benefits[best],
      rule = index.rules[i][best];
    for (const entry of index.basic[i]) {
      if (/해외/.test(q.category) && !/국내외/.test(entry.b.title)) continue;
      if (!q.qualified && entry.b.minimumSpend > 0) continue;
      const result = evaluate(entry.r, q);
      if (result.value > base) {
        base = result.value;
        b = entry.b;
        rule = entry.r;
        estimated = false;
      }
    }
    const deal = deals.find((d) => d.value > 0 && d.applies(card));
    if (applicable || base || deal) matched++;
    if (!base && !deal) return [];
    const total = base + (deal?.value ?? 0);
    const scenario = card.pickingScenarios
      ?.filter((s) => s.verified && s.monthlyBenefit != null && (q.qualified || !(s.minimumEligibleSpend ?? 0)))
      .sort((a, b) => b.monthlyBenefit! - a.monthlyBenefit!)[0];
    const net = scenario && fee != null ? scenario.monthlyBenefit! * 12 - fee : null;
    const efficiency = fee ? total / fee : null;
    const score = q.sort === 'annual' ? (net ?? -Infinity) : q.sort === 'fee' ? (efficiency ?? -Infinity) : total;
    return [
      {
        card,
        theme: taxes ? '국세·지방세' : theme,
        base,
        deal,
        total,
        score,
        net,
        efficiency,
        scenario,
        b,
        rule,
        estimated,
      },
    ];
  });
  rows.sort((a, b) => b.score - a.score || b.total - a.total);
  return {rows, matched, extras: [...extras]};
}
