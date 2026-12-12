// UTC half-open intervals keep consecutive promotions from overlapping.
export function offersAt(asset, now) {
  return asset.offers.filter(o => now < Date.parse(o.end))
    .map(o => ({ ...o, status: now < Date.parse(o.start) ? "예정" : "진행 중" }));
}

const compareNumber = (a, b) => (b ?? -Infinity) - (a ?? -Infinity) || 0;
const dayCount = term => {
  const n = Number.parseInt(term);
  return term?.endsWith("개월") ? 365 * n / 12 : term?.endsWith("일") ? n : NaN;
};

function scheduledInterest(data, term, amount, rate) {
  const days = dayCount(term);
  if (!Number.isFinite(days) || days <= 0) return null;
  if (data.frequency === "weekly-step") {
    // This product increases each weekly payment, so the last week must fit the budget.
    const count = data.payments;
    const step = data.increments.filter(x => x * count <= amount * 12 / 52).at(-1);
    if (!step) return null;
    let interest = 0;
    for (let i = 0; i < count; i++) interest += (i + 1) * step * Math.max(0, days - i * 7);
    return interest / 365 * rate / 100;
  }
  const daily = data.frequency === "daily";
  if (!daily && data.frequency !== "monthly") return null;
  const count = daily ? data.payments : Number.parseInt(term);
  if (!daily && !term.endsWith("개월")) return null;
  const payment = Math.min(data.cap, daily ? amount / count : amount);
  // Deposits made at the start of each period earn interest for its remaining days.
  return payment * days * (count + 1) / 2 / 365 * rate / 100;
}

export function savingsScore(item, kind, amount) {
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const data = item.compare ?? {};
  if (amount < (data.minimum ?? 0)) return null;
  if (kind === "saving") return scheduledInterest(data, item.term, amount, item.rate);
  const { cap, tierThreshold, unlimited } = data;
  if (!Number.isFinite(cap) && !unlimited) return null;
  const counted = Number.isFinite(cap) ? Math.min(amount, cap) : amount;
  if (kind === "parking" && Number.isFinite(tierThreshold) && Number.isFinite(item.tier)) {
    return (Math.min(counted, tierThreshold) * item.rate + Math.max(0, counted - tierThreshold) * item.tier) / 100;
  }
  const days = kind === "parking" ? 365 : dayCount(item.term);
  return Number.isFinite(days) ? counted * item.rate / 100 * days / 365 : null;
}

export function comparison(items, kind, order, amount) {
  return items.flatMap(item => {
    const rates = Object.entries(item.rates).filter(([, rate]) => Number.isFinite(rate));
    const choices = rates.map(([term, rate]) => {
      const choice = { ...item, rate, term, periods: rates.map(([period]) => period) };
      return { ...choice, score: order === "best" ? savingsScore(choice, kind, amount) : null };
    });
    choices.sort((a, b) => compareNumber(a.score, b.score) || b.rate - a.rate);
    return choices.slice(0, 1);
  }).sort((a, b) => compareNumber(a.score, b.score) || b.rate - a.rate ||
    (a.name ?? "").localeCompare(b.name ?? "", "ko"));
}

export function earnComparable(asset, offer, amount, stale, now) {
  // Do not treat VIP, new-user or non-APR rewards as universally available.
  if (stale || !Number.isFinite(asset.apr) || !Number.isFinite(amount) || amount <= 0) return null;
  let interest = amount * asset.apr / 100 * 30 / 365;
  if (offer?.status === "진행 중" && offer.kind === "구간 우대") {
    const bonus = offer.rate.match(/^\+(\d+(?:\.\d+)?)%p(?:\s|$)/);
    const limit = offer.limit.match(/^(\d+(?:\.\d+)?)(천|만)?(?:\s|$)/);
    if (bonus && limit) {
      const units = Number(limit[1]) * (limit[2] === "천" ? 1000 : limit[2] === "만" ? 10000 : 1);
      const days = Math.min(30, Math.max(0, (Date.parse(offer.end) - now) / 86400000));
      interest += Math.min(amount, units) * Number(bonus[1]) / 100 * days / 365;
    }
  }
  return interest;
}
