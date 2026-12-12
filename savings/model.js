// UTC half-open intervals keep consecutive promotions from overlapping.
export function offersAt(asset, now) {
  return asset.offers.filter(o => now < Date.parse(o.end))
    .map(o => ({ ...o, status: now < Date.parse(o.start) ? "예정" : "진행 중" }));
}

export function comparison(items, filter, order) {
  return items.flatMap(item => {
    const term = filter === "전체" ? Object.keys(item.rates)[0] : filter;
    const rate = item.rates[term];
    return rate == null ? [] : [{ ...item, rate, term }];
  }).sort((a, b) => {
    if (order === "최고금리순") return b.max - a.max;
    if (order === "기본금리순") return b.rate - a.rate;
    if (order === "이름순") return a.name.localeCompare(b.name, "ko");
    return 0;
  });
}

const TERM_ORDER = { "31일": 1, "1개월": 2, "3개월": 3, "6개월": 6, "12개월": 12, "24개월": 24, "36개월": 36 };
const termRank = t => TERM_ORDER[t] ?? (parseInt(t, 10) || 999);

export function periodRows(item) {
  const entries = Object.entries(item.rates || {}).sort(([a], [b]) => termRank(a) - termRank(b));
  return entries.map(([term, base]) => ({
    term,
    base,
    max: item.maxRates?.[term] ?? (item.max != null && entries.length === 1 ? item.max : null)
  }));
}

export function summarizeProduct(item, tab) {
  const rows = periodRows(item);
  const prefer12 = rows.find(r => r.term === "12개월");
  const base = prefer12 ? prefer12.base : Math.max(...rows.map(r => r.base));
  const maxFromRates = Math.max(...rows.map(r => r.max ?? r.base));
  const max = item.max != null ? Math.max(item.max, maxFromRates) : maxFromRates;
  const termSummary = tab === "parking"
    ? "수시"
    : rows.length > 1
      ? `${rows[0].term}~${rows[rows.length - 1].term}`
      : (rows[0]?.term ?? "—");
  const sector = item.sector || (item.rates?.CMA != null ? "증권사" : item.bank?.includes("저축은행") ? "저축은행" : "1금융권");
  return { ...item, sector, baseRate: base, maxRate: max, termSummary, periodRows: rows };
}

export function filterProducts(items, filter, order, tab = "deposit", query = "") {
  const q = (query || "").trim().toLowerCase();
  return items
    .map(item => summarizeProduct(item, tab))
    .filter(p => {
      if (filter && filter !== "전체") {
        if (filter === "특판") { if (!p.special) return false; }
        else if (filter === "은행") { if (p.sector !== "1금융권") return false; }
        else if (filter === "CMA") { if (p.sector !== "증권사" && !p.rates?.CMA) return false; }
        else { if (p.sector !== filter) return false; }
      }
      if (q && !`${p.bank} ${p.name} ${p.terms || ""} ${p.detail || ""}`.toLowerCase().includes(q)) return false;
      return true;
    })
    .sort((a, b) => {
      if (order === "최고금리순") return (b.maxRate - a.maxRate) || (b.baseRate - a.baseRate);
      if (order === "기본금리순") return (b.baseRate - a.baseRate) || (b.maxRate - a.maxRate);
      if (order === "이름순") return a.name.localeCompare(b.name, "ko");
      return 0;
    });
}
