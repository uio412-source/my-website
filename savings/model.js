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
