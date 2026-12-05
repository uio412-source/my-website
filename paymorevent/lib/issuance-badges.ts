// 카드별 '발급 지원금 최대 N원' 배지 — 빌드 때 data/issuance-events.json에서 카드 ID별로 줄여 둔
// issuance-badges.json(scripts/issuance-badges.mjs)을 한 번만 받아 씁니다. 목록·카드 상세 공용.
import {sitePath} from './site-path';

export type IssuanceBadge = {
  amount: number;
  source: string;
  endsAt: string | null;
  title: string | null;
  spendCondition: string | null;
  url: string | null;
};

let request: Promise<Record<string, IssuanceBadge>> | undefined;

export function readIssuanceBadges(): Promise<Record<string, IssuanceBadge>> {
  request ??= fetch(sitePath('issuance-badges.json'), {signal: AbortSignal.timeout(15000)})
    .then(async response => {
      if (!response.ok) throw new Error('발급 지원금 정보를 불러오지 못했습니다.');
      const data = await response.json() as {cards?: Record<string, IssuanceBadge>};
      return data.cards && typeof data.cards === 'object' ? data.cards : {};
    })
    .catch(error => {
      request = undefined; // 다음 화면에서 다시 시도
      throw error;
    });
  return request;
}

/** 같은 상품의 다른 브랜드·디자인 변형에 붙은 배지도 함께 봅니다. */
export function badgeFor(badges: Record<string, IssuanceBadge>, ids: string[]): IssuanceBadge | null {
  let best: IssuanceBadge | null = null;
  for (const id of ids) {
    const badge = badges[id];
    if (badge && (!best || badge.amount > best.amount)) best = badge;
  }
  return best;
}
