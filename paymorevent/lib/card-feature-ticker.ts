import tickerData from '../data/card-feature-tickers.json';

const curated: Record<string, {features: string[]; sourceUrl: string; evidence: string}> = tickerData;
export function curatedCardFeatures(id: string): string[] {
  return Object.hasOwn(curated, id) ? curated[id].features : [];
}

export function cardTickerFeatures(id: string, picking: number | null, highlights: string[]): string[] {
  const features = curatedCardFeatures(id);
  if (features.length) return features;
  // Unknown rates do not count as 3%; the displayed rounding is not the threshold.
  return picking !== null && picking >= 3 ? highlights.filter(Boolean) : [];
}
