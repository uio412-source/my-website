import type {Card, Offer} from './catalog-types';
import {offerApplies} from './catalog-model';
import {clean, limits, numberKR, type Deal, type Query} from './payment';
import travel from '../../travel/pay-events.json';

function eventValue(text: string, amount: number) {
  if (/추첨|최대|선착순|누적|이상|부터|신규|응모|무이자|쿠폰|전용|첫\s*결제|경품|\$|~|기본.*추가/.test(text)) return 0;
  const s = text.replace(/,/g, '');
  const rates = [...s.matchAll(/(\d+(?:\.\d+)?)\s*%/g)];
  const fixed = [
    ...s.matchAll(/(\d+(?:\.\d+)?[만천]?)\s*원\s*(?:즉시|청구|결제일)?\s*(?:할인|캐시백|환급|적립|혜택|지급|$)/g),
  ];
  if (rates.length + fixed.length !== 1) return 0;
  return Math.min(
    limits(s).cap,
    rates.length ? Math.floor((amount * Number(rates[0][1])) / 100) : numberKR(fixed[0][1]),
  );
}

export function matchEvents(events: Offer[], q: Query): Deal[] {
  const today = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
  const merchant = clean(q.merchant);
  const matches = (s: string) =>
    merchant
      ? clean(s).includes(merchant)
      : !/^(기타|기본|할인|포인트|적립|여행)$/.test(q.category) && clean(s).includes(clean(q.category));
  const active = (start: string | null, end: string | null) => end && end >= today && (!start || start <= today);
  const deals: Deal[] = [];
  for (const e of travel.events) {
    const text = e.title + ' ' + e.benefit;
    if (!active(e.start, e.end) || !matches(text)) continue;
    const brand = /유니온페이|은련/.test(text)
      ? 'UnionPay'
      : /비자|visa/i.test(text)
        ? 'Visa'
        : /마스터/.test(text)
          ? 'Mastercard'
          : '';
    const value =
      e.register ||
      (!merchant && e.places.length > 0) ||
      /전용|추첨|최대|응모|신규|회원|이상|트래블|GOAT|mobi|선착순/.test(text)
        ? 0
        : eventValue(e.benefit || e.title, q.amount);
    const applies = (c: Card) =>
      (c.issuer === e.issuer ||
        (e.issuer === 'BC카드' && c.issuer.startsWith('BC')) ||
        (c.issuerGroup !== '기타' && c.issuerGroup !== 'BC' && !!c.issuerGroup && e.issuer.includes(c.issuerGroup))) &&
      (!brand || c.brands.includes(brand)) &&
      (!e.places.length || c.brands.some((b) => b !== '국내전용'));
    deals.push({title: e.issuer + ' · ' + e.title, url: e.url, value, applies});
  }
  for (const e of events) {
    if (
      e.kind !== 'card' ||
      e.status === 'expired' ||
      !active(e.startsAt, e.endsAt) ||
      !matches(e.title + ' ' + e.benefitText)
    )
      continue;
    const value =
      e.entryRequired || /추첨|최대|선착순|응모|이상|신규|누적/.test(e.title)
        ? 0
        : eventValue(/%|[만천0-9]원/.test(e.benefitText) ? e.benefitText : e.title, q.amount);
    deals.push({title: e.issuer + ' · ' + e.title, url: e.sourceUrl, value, applies: (c) => offerApplies(c, e)});
  }
  return deals.sort((a, b) => b.value - a.value).filter((d, i, all) => all.findIndex((x) => x.title === d.title) === i);
}
