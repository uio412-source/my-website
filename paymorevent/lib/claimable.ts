// 카드 계산기 '받을 혜택': 내 카드 이벤트를 '오늘 시작해도 되는지'로 나눔. 모르는 건 '재확인 중'으로 두고 단정하지 않음
// - now   지금 시작 가능: 공지에 내 카드(또는 그 카드사 '개인 신용·체크카드')가 대상으로 적혀 있고, 조건까지 봤고, 2주 안에 확인함
// - cond  대상 확인 후 시작: 조건은 봤지만 내 카드가 대상인지, 이용 이력·초대 조건에 맞는지 모름
// - soon  곧 시작: 시작일이 아직 안 됨
// - late  이미 참여 중이면: 출석·연속 이용 일수가 남은 날보다 많아 오늘 시작하면 못 채움
// - check 재확인 중: 확인한 지 2주가 넘었거나 제목·기간만 앎
import type {Card, Offer} from './catalog-types';
import {viewOf} from './event-view';
import {BRAND_RX, brandKey} from './my-benefits';

export type ClaimKind = 'now' | 'cond' | 'soon' | 'late' | 'check';
export type Claim = {kind: ClaimKind; why: string | null};
export const FRESH_DAYS = 14;
const DAY = 864e5;
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

/** 가장 최근에 확인한 날(목록·상세 중 늦은 쪽) */
export function lastChecked(o: Offer) {
  return [o.verifiedAt, o.listingVerifiedAt, o.detailVerifiedAt].filter((d): d is string => !!d).map(d => d.slice(0, 10)).sort().at(-1) ?? null;
}

/** 제목·혜택에 적힌 '13회 출석'·'3일 연속' → 하루 한 번씩 채워야 하는 날 수. 하루 한 번인지 모르는 '회'는 세지 않음 */
export function daysNeeded(o: Pick<Offer, 'title' | 'benefitText' | 'requirements'>) {
  const head = `${o.title} ${o.benefitText ?? ''}`;
  const perDay = /(?:1일|하루|매일)\s*(?:에\s*)?(?:1|한)\s*(?:회|번)/.test(head + ' ' + (o.requirements ?? []).join(' '));
  const found: number[] = [];
  for (const m of head.matchAll(/(\d+)\s*(회|일)\s*(?:이상\s*|연속\s*)?출석|출석\s*(\d+)\s*(회|일)|(\d+)\s*일\s*연속/g)) {
    const n = Number(m[1] ?? m[3] ?? m[5]);
    if ((m[2] ?? m[4]) === '회' && !perDay) continue;
    found.push(n);
  }
  return found.length ? Math.max(...found) : null;
}

const notice = (o: Offer) => [o.title, o.benefitText, o.description, ...(o.participation ?? []), ...(o.requirements ?? [])].filter(Boolean).join(' ');

/** 조건을 정리한 공지에 '개인 신용·체크카드'처럼 이 종류의 카드 전체가 대상으로 적혀 있는지.
    한 상품에 브랜드가 여럿이면 이용자가 무엇을 가졌는지 모르므로, 공지의 브랜드·해외겸용·BC 제외 조건을 모든 브랜드가 만족할 때만 인정 */
export function namedTarget(card: Card, o: Offer) {
  if (!viewOf(o).detailed || card.type === 'prepaid') return false;
  const text = notice(o);
  const m = text.match(/개인\s*(?:회원\s*)?(신용|체크|카드)([^.。\n]{0,14})/);
  if (!m) return false;
  const around = m[1] + m[2];
  const open = m[1] === '카드';
  if (!open && !(card.type === 'credit' ? /신용/ : /체크/).test(around)) return false;
  const brands = card.brands.filter(Boolean);
  const abroad = brands.length > 0 && !brands.includes('국내전용');
  const named = BRAND_RX.filter(([, rx]) => rx.test(text)).map(([k]) => k);
  if (named.length && !(brands.length && brands.every(b => named.includes(brandKey(b))))) return false;
  if (/(?:국내외|해외)\s*겸용/.test(text) && !abroad) return false;
  if (/비씨|BC/i.test(text) && /제외/.test(text) && !(abroad && !brands.some(b => /^bc/i.test(b)))) return false;
  return true;
}

/** 이용 이력·초대 여부처럼 사이트가 알 수 없는 자격 조건이 있는지 */
export const hasPersonalTerms = (o: Offer) =>
  /이력\s*(?:이\s*)?(?:없|미보유)|미이용|신규|첫\s*(?:결제|이용|구매|\d)|최초\s*(?:결제|이용|등록)|(?:문자|LMS|알림|안내)[^.。]{0,10}받으신|선정\s*고객|초대/i.test(notice(o));

export function claimOf(o: Offer, sure: boolean, today: string): Claim {
  if (o.startsAt && o.startsAt > today) return {kind: 'soon', why: `${Number(o.startsAt.slice(5, 7))}월 ${Number(o.startsAt.slice(8, 10))}일 시작`};
  const need = daysNeeded(o);
  if (need && o.endsAt) {
    const left = daysBetween(today, o.endsAt) + 1; // 오늘 포함
    if (need > left) return {kind: 'late', why: `${need}일을 채워야 하는데 ${left}일 남았어요`};
  }
  const seen = lastChecked(o);
  if (!seen || daysBetween(seen, today) > FRESH_DAYS || !viewOf(o).detailed) return {kind: 'check', why: null};
  return {kind: sure && !hasPersonalTerms(o) ? 'now' : 'cond', why: null};
}
