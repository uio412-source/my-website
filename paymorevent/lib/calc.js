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

export function computeRanking(cards, transactions, { top = 10, ownedIds = new Set() } = {}) {
  const tx = transactions.filter((t) => !t.cancelled && t.amount > 0);
  const spend = tx.reduce((s, t) => s + t.amount, 0);
  if (!spend) return { spend: 0, rows: [] };
  const months = [...new Set(tx.map((t) => t.month))];

  const results = [];
  for (const card of cards) {
    let total = 0;
    let ok = true;
    const spendRx = exclusionRx(card.spendExclusions);
    const benefitRx = exclusionRx(card.benefitExclusions);
    for (const month of months) {
      const all = tx.filter((t) => t.month === month);
      // 실적 산정에서 빠지는 결제(상품권·국세·관리비 등)는 제외한다.
      const mtx = spendRx ? all.filter((t) => !spendRx.test(t.merchant)) : all;
      const monthSpend = mtx.reduce((s, t) => s + t.amount, 0);
      if (card.minimumSpend && monthSpend < card.minimumSpend) continue; // 실적 미달 → 0
      const catTotals = new Map();
      const dayCount = new Map();
      for (const t of mtx) {
        if (benefitRx && benefitRx.test(t.merchant)) continue; // 혜택 제외 항목
        // 같은 결제에 여러 혜택이 걸리면 가장 높은 율 하나만 쓴다(중복 적용 금지).
        const b = (card.benefits || [])
          .filter((x) => matchesCategory(x, t.category) && rateOf(x) > 0)
          .filter((x) => {
            const narrow = `${x.title || ''} ${x.detail || ''}`;
            if (!narrowOk(narrow)) return true;
            return narrowOk(`${t.merchant} ${t.category}`) || (narrow.match(NARROW) || [''])[0] === `${t.category}`;
          })
          .sort((a, b2) => rateOf(b2) - rateOf(a))[0];
        if (!b) continue;
        const key = `${b.category}|${b.rate}`;
        const dayKey = `${t.date}|${t.merchant}|${key}`;
        const cap = capOf(b);
        if (cap.perDay) {
          const n = dayCount.get(dayKey) || 0;
          if (n >= cap.perDay) continue;
          dayCount.set(dayKey, n + 1);
        }
        catTotals.set(key, (catTotals.get(key) || 0) + t.amount * rateOf(b));
      }
      let monthBenefit = 0;
      for (const [key, value] of catTotals) {
        const b = (card.benefits || []).find((x) => `${x.category}|${x.rate}` === key);
        const cap = capOf(b || {});
        monthBenefit += cap.monthly ? Math.min(value, cap.monthly) : value;
      }
      // "할인받은 금액은 실적 제외" 카드: 받은 혜택만큼 실적이 줄어 다음 달 기준에 영향.
      if (card.discountExcludedFromSpend && card.minimumSpend) {
        const effective = monthSpend - monthBenefit;
        if (effective < card.minimumSpend) continue;
      }
      total += monthBenefit;
    }
    if (total <= 0) ok = false;
    if (ok) results.push({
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
