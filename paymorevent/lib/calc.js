// 카드 혜택 계산 엔진(브라우저/노드 공용). 규칙: 규칙 기반으로만 계산하고 추정하지 않는다.
// 입력: 결제내역 텍스트(CSV/붙여넣기), 카드 목록(cards.json의 cards[])
// 출력: [{rank, name, issuer, rate, benefit, annualFee, owned?}...]

const CATS = [
  ['커피', /메가커피|스타벅스|컴포즈|투썸|이디야|커피|카페/i],
  ['편의점', /gs25|cu|세븐일레븐|이마트24|편의점/i],
  ['온라인쇼핑', /쿠팡|g마켓|지마켓|11번가|네이버쇼핑|무신사|지그재그|온라인|쇼핑/i],
  ['백화점', /롯데백화점|신세계|현대백화점|백화점/i],
  ['마트', /롯데마트|이마트|코스트코|홈플러스|마트/i],
  ['음식점', /식당|미미육|아리랑|김밥|치킨|피자|배달|음식점|외식/i],
  ['교통', /카카오t|티머니|지하철|버스|택시|ktx|srt|교통/i],
  ['통신', /skt|kt|lg\s*u\+|통신|인터넷|다우기술/i],
  ['구독', /넷플릭스|챗gpt|유튜브|디즈니|왓챠|구독|ott/i],
  ['주유', /오일뱅크|s-oil|주유|충전/i],
  ['해외', /openrouter|agoda|booking|amazon|gsiexpress|해외|외화/i],
  ['의료', /병원|약국|의료/i],
  ['공과금', /전력|도시가스|건강보험|공과금|관리비/i],
];

const won = (s) => {
  const m = String(s || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(만)?\s*원?/);
  if (!m) return null;
  return Math.round(parseFloat(m[1]) * (m[2] ? 10000 : 1));
};

export function categoryOf(merchant, given) {
  for (const [cat, re] of CATS) if (re.test(merchant)) return cat;
  return (given || '기타').trim();
}

// "카드 이용내역" 텍스트(CSV 또는 앱 붙여넣기)에서 {date, merchant, amount, category} 추출
export function parseTransactions(text) {
  const out = [];
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || /^\[/.test(line)) continue;

    // 1) 쉼표 구분(CSV) — 날짜, 업종, 가맹점, 금액, 비고
    const f = line.split(',').map((x) => x.trim());
    if (f.length >= 4 && /^\d{2,4}[./-]\d{1,2}[./-]\d{1,2}$/.test(f[0])) {
      const amount = parseInt(f[3].replace(/[^\d-]/g, ''), 10);
      if (!Number.isFinite(amount) || !amount) continue;
      const [y, m, d] = f[0].split(/[./-]/).map(Number);
      const year = y < 100 ? 2000 + y : y;
      const date = `${year}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const cancelled = amount < 0 || /취소|환불/.test(line);
      out.push({ date, month: date.slice(0, 7), merchant: f[2], amount, category: categoryOf(f[2], f[1]), cancelled });
      continue;
    }

    // 2) 앱 붙여넣기/OCR — "12/10 스타벅스 5,600원" (연도 없으면 올해)
    const dm = line.match(/(\d{2,4})[./-](\d{1,2})[./-](\d{1,2})/) || line.match(/(?<!\d)(\d{1,2})[./](\d{1,2})(?!\d)/);
    const am = line.match(/-?\d[\d,]*\s*원/);
    if (!dm || !am) continue;
    const amount = parseInt(am[0].replace(/[^\d-]/g, ''), 10);
    if (!amount) continue;
    const merchant = line.replace(dm[0], '').replace(am[0], '').replace(/\s+/g, ' ').trim();
    let year = 2026; let mon = 0; let day = 0;
    if (dm.length === 4) { year = dm[1].length === 4 ? +dm[1] : 2000 + +dm[1]; mon = +dm[2]; day = +dm[3]; }
    else { mon = +dm[1]; day = +dm[2]; }
    const date = `${year}-${String(mon).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    out.push({ date, month: date.slice(0, 7), merchant, amount, category: categoryOf(merchant), cancelled: amount < 0 || /취소|환불/.test(line) });
  }
  return out;
}

function rateOf(benefit) {
  const text = `${benefit.rate || ''} ${benefit.title || ''} ${benefit.detail || ''}`;
  // "7~20%" 같은 범위는 낮은 쪽을 쓴다(과대 계산 방지).
  const range = text.match(/(\d+(?:\.\d+)?)\s*~\s*(\d+(?:\.\d+)?)\s*%/);
  if (range) return parseFloat(range[1]) / 100;
  const pct = text.match(/(\d+(?:\.\d+)?)\s*%/);
  if (!pct) return 0;
  let rate = parseFloat(pct[1]);
  // "최대 30%"는 조건부라 그대로 쓰면 과대 계산된다. 기본 3%로 눌러 둔다.
  if (/최대/.test(text) && rate > 3) rate = 3;
  return Math.min(rate, 30) / 100;
}

function capOf(benefit) {
  const text = String(benefit.cap || '');
  const man = text.match(/월\s*(?:최대|통합)?\s*([\d.]+)\s*만\s*원/);
  const won = text.match(/월\s*(?:최대|통합)?\s*([\d,]+)\s*원/) || text.match(/([\d,]+)\s*원\s*(?:까지|한도)/);
  const perDay = text.match(/1일\s*(\d+)\s*회/);
  const monthly = man ? Math.round(parseFloat(man[1]) * 10000) : won ? parseInt(won[1].replace(/,/g, ''), 10) : null;
  return {
    // 한도 문구가 없는 고율 혜택은 대개 월 한도가 있다. 보수적으로 3만원을 적용한다.
    monthly: monthly ?? (rateOf(benefit) >= 0.05 ? 30000 : null),
    perDay: perDay ? parseInt(perDay[1], 10) : null,
  };
}

// 특정 업종 전용 혜택(반려동물·주유 등)이 다른 업종에 적용되지 않게 막는다.
const NARROW = /반려|펫|주유|충전|약국|병원|의료|항공|면세|골프|스키|학원|보험|렌터카|호텔|숙박|영화|도서|키즈|유아|통신/;
function narrowOk(text) { return NARROW.test(text); }

const CAT_ALIAS = {
  '커피': ['커피', '카페'],
  '편의점': ['편의점'],
  '온라인쇼핑': ['온라인', '쇼핑', '온라인쇼핑'],
  '백화점': ['백화점'],
  '마트': ['마트', '대형마트'],
  '음식점': ['음식점', '외식', '식당'],
  '교통': ['교통', '대중교통'],
  '통신': ['통신'],
  '구독': ['구독'],
  '주유': ['주유'],
  '해외': ['해외'],
  '의료': ['의료', '병원'],
  '공과금': ['공과금', '공공요금', '생활'],
};

function matchesCategory(benefit, category) {
  const c = String(benefit.category || '').trim();
  if (!c || c === '기타') return false;
  const allowed = CAT_ALIAS[category] || [category];
  if (allowed.includes(c)) return true;
  // 제목에 업종이 직접 적힌 경우만 인정한다("모든 가맹점" 같은 포괄 문구는 무시).
  const t = String(benefit.title || '');
  return allowed.some((a) => t.includes(a)) && !/모든|전\s*가맹점/.test(t);
}

const EXCLUDE_PATTERNS = {
  '상품권': /상품권/,
  '국세': /국세/,
  '지방세': /지방세/,
  '관리비': /관리비|아파트/,
  '현금서비스': /현금서비스|현금\s*서비스|단기카드대출/,
  '세금': /세금/,
};

// 카드의 제외 문구 목록 → 가맹점 매칭용 정규식
function exclusionRx(list) {
  if (!Array.isArray(list) || !list.length) return null;
  const names = new Set();
  for (const item of list) {
    for (const [name, rx] of Object.entries(EXCLUDE_PATTERNS)) {
      if (rx.test(String(item))) names.add(name);
    }
  }
  if (!names.size) return null;
  return new RegExp([...names].map((n) => EXCLUDE_PATTERNS[n].source).join('|'));
}

// 달이 건너뛰거나 연도가 바뀌어도 오직 직전 달 인정액만 사용한다.
function monthIndex(t) {
  const [year, month] = t.month.split('-').map(Number);
  return year * 12 + month;
}

// 실적에서 제외되는 금액은 할인액이 아니라 실제 혜택 적용 거래의 매출 전액이다.
// 실적 포함 / 할인액만 제외는 근거가 있는 예외로만 적용한다.
function creditedSpend(card, rule, amount, paid) {
  if (paid <= 0) return amount;
  if (rule.spendExcluded != null) return rule.spendExcluded ? 0 : amount;
  if (card.discountExcludedFromSpend) return Math.max(0, amount - paid);
  return card.benefitSpendExcluded === false ? amount : 0;
}

// 개이득: 사이트 둘째 달 비교 기준에서는 실적용 매출에 기본 캐시백을 중복하지 않는다.
// 공식 특화 원매출 제외, 통합한도, 건별 최소액과 결제 경로를 따로 확인한다.
function postCashback(tx, eligible) {
  const used = new Map();
  let benefit = 0;
  for (const t of tx) {
    const name = t.merchant.replace(/\s/g, '');
    if (/^(해외|공과금|세금|상품권|현금서비스)$/.test(t.category) || /해외|외화|선불교통|대학등록금|상품권|현금카드|공과금|국세|지방세|현금서비스/.test(name)) continue;
    const month = monthIndex(t);
    if (!eligible.has(month)) eligible.set(month, 0);
    const ott = /유튜브프리미엄|넷플릭스|웨이브|티빙|디즈니플러스|Netflix|Disney\+|YouTubePremium/i.test(name);
    const fashion = /무신사|지그재그|W컨셉|더블유컨셉|브랜디|WCONCEPT/i.test(name);
    const member = /네이버플러스|쿠팡로켓와우|쿠팡와우멤버십/.test(name);
    const direct = !/간편결제|네이버페이|카카오페이|토스페이|페이코|삼성페이|앱마켓|앱스토어|구글플레이|인앱|통신요금|통신사합산/.test(name);
    const qualified = (ott && direct && t.amount >= 7000 && /정기결제|정기구독/.test(name) && !/앱|모바일/.test(name))
      || (fashion && direct && t.amount >= 30000 && (!/오프라인|매장/.test(name) || /무신사/.test(name)))
      || (member && /정기결제|정기구독/.test(name));
    const paid = used.get(month) ?? 0;
    if (qualified && (eligible.get(month - 1) ?? 0) >= 100000 && paid < 10000) {
      const cashback = Math.min(10000 - paid, Math.floor(t.amount * 30 / 100));
      if (cashback > 0) {
        used.set(month, paid + cashback);
        benefit += cashback;
        continue;
      }
    }
    const basic = !ott && !fashion && !member ? Math.floor(t.amount * 3 / 1000) : 0;
    benefit += basic;
    if (!basic) eligible.set(month, (eligible.get(month) ?? 0) + t.amount);
  }
  return benefit;
}

// 월 단위 입력을 이어서 처리할 때만 같은 Map을 전달한다. 이전 달 인정액만 넘기고
// 새 달에는 월 한도와 일 횟수를 초기화한다. 전월 내역이 없으면 유예를 추정하지 않는다.
export function computeRanking(cards, transactions, { top = 10, ownedIds = new Set(), carry } = {}) {
  const tx = transactions.filter((t) => !t.cancelled && t.amount > 0).sort((a,b) => a.date.localeCompare(b.date));
  const spend = tx.reduce((s, t) => s + t.amount, 0);
  if (!spend) return { spend: 0, rows: [] };
  const months = new Map();
  for (const t of tx) {
    const month = monthIndex(t);
    if (!months.has(month)) months.set(month, []);
    months.get(month).push(t);
  }

  const results = [];
  for (const card of cards) {
    const post = card.id === 'post-660109442101' || card.id === 'post-660109442401';
    const eligible = new Map();
    const previous = carry?.get(card.id);
    if (previous && previous.month < monthIndex(tx[0])) eligible.set(previous.month, previous.amount);
    let total = post ? postCashback(tx, eligible) : 0;
    const spendRx = exclusionRx(card.spendExclusions);
    const benefitRx = exclusionRx(card.benefitExclusions);
    const rules = (card.benefits ?? []).map(b => ({b, rate:rateOf(b), cap:capOf(b)}))
      .filter(x => x.rate > 0).sort((x, y) => y.rate - x.rate);
    if (!post) for (const [month, payments] of months) {
      const prior = eligible.get(month - 1) ?? 0;
      const used = new Map(), dayCount = new Map();
      let qualified = 0;
      for (const t of payments) {
        const item = `${t.merchant} ${t.category}`;
        const counts = !spendRx?.test(item);
        // 실적 제외와 혜택 제외는 별개. 월 한도 잔액을 건마다 계산해야
        // 일부 할인된 건(전액 제외)과 한도 소진 후의 건(실적 인정)을 구분할 수 있다.
        let best = null;
        if (!benefitRx?.test(item)) for (const {b,rate,cap} of rules) {
          if (prior < (b.minimumSpend ?? card.minimumSpend ?? 0) || !matchesCategory(b, t.category)) continue;
          const text = `${b.title || ''} ${b.detail || ''}`;
          if (narrowOk(text) && !narrowOk(item) && text.match(NARROW)?.[0] !== t.category) continue;
          const key = b.shared ?? `${b.category}|${b.rate}`;
          const dayKey = `${t.date}|${t.merchant}|${key}`;
          if (cap.perDay && (dayCount.get(dayKey) ?? 0) >= cap.perDay) continue;
          const room = (cap.monthly ?? Infinity) - (used.get(key) ?? 0);
          const paid = Math.min(room, t.amount * rate);
          if (paid > (best?.paid ?? 0)) best = {b, key, dayKey, paid};
        }
        if (best) {
          const {b, key, dayKey, paid} = best;
          used.set(key, (used.get(key) ?? 0) + paid);
          dayCount.set(dayKey, (dayCount.get(dayKey) ?? 0) + 1);
          total += paid;
          if (counts) qualified += creditedSpend(card, b, t.amount, paid);
        } else if (counts) qualified += t.amount;
      }
      eligible.set(month, qualified);
    }
    if (carry) {
      const month = monthIndex(tx.at(-1));
      carry.set(card.id, {month, amount:eligible.get(month) ?? 0});
    }
    if (total > 0) results.push({
      id: card.id, name: card.name, issuer: card.issuer,
      benefit: Math.round(total), rate: +((total / spend) * 100).toFixed(2),
      annualFee: card.annualFeeMin ?? null, owned: ownedIds.has(card.id),
    });
  }
  // 같은 상품이 여러 id로 들어 있어도 한 번만 보여 준다.
  const seen = new Set();
  const unique = [];
  for (const r of results.sort((a, b) => b.benefit - a.benefit)) {
    const key = `${r.issuer}|${r.name}`.replace(/\s+/g, '');
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(r);
  }
  return { spend, rows: unique.slice(0, top) };
}