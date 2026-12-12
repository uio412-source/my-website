import type {Offer} from './catalog-types';
import {customerLines} from './customer-copy';
import {conditionLines, decode, viewOf} from './event-view';
import {eventSummary} from './mc-text';

export function eventPeriod(o: Offer) {
  const start = o.startsAt?.replaceAll('-', '.') || o.startsAtLabel;
  const end = o.endsAt?.replaceAll('-', '.');
  if (end) return start ? `${start} ~ ${end}` : `${end}까지`;
  if (o.status === 'active') return start ? `${start}부터 상시` : '상시';
  return start ? `${start}부터` : '기간은 카드사에서 확인';
}

// 일부 카드사는 개별 행사 주소 대신 공통 목록 주소만 제공한다.
const listPaths = new Set([
  '/BON/DVIEW/HBBMCXCRVNEC0001', '/servlet/IpCb2001R.act', '/app/LPBNFDA_V100.lc',
  '/MPAEVT100M.web', '/dcpc/yh1/bnf/bnf02/prgevnt/H1BNF202S00.do', '/cpb/ev/CPBEV0101_01.hc',
  '/servlet/IpCb0005M.act', '/servlet/IPCB010501.menu', '/personal/event/ing/UHPPBE1401M0.jsp',
]);

export function eventDestination(o: Offer) {
  let list: {href: string; label: string} | undefined;
  for (const href of [o.sourceDetailUrl, o.sourceUrl]) {
    if (!href) continue;
    let url: URL;
    try { url = new URL(href); } catch { continue; }
    if (!/^https?:$/.test(url.protocol) || /\.json$/i.test(url.pathname)) continue;
    if (!url.search && listPaths.has(url.pathname)) list = {href, label: '카드사 이벤트 목록'};
    else return {href, label: '이벤트 보러 가기'};
  }
  return list;
}

export function previewFacts(o: Offer): [string, string][] {
  const v = viewOf(o);
  const summary = decode(eventSummary(o));
  const facts: [string, string][] = [];
  const benefit = /^(?:카드사 이벤트 안내|공식 안내에서 대상·참여 조건 확인)$/.test(summary) ? '' : summary;
  const headline = benefit || v.value?.text;
  if (headline) facts.push(['혜택', headline]);
  if (v.target && v.target !== `${o.issuer} 전체`) facts.push(['대상', v.target]);
  if (o.channel && o.channel !== '카드사 공식') facts.push(['경로', o.channel]);
  const steps = conditionLines(o, customerLines).map(decode)
    .filter(s => s !== summary && s !== v.target && s !== v.title && !s.startsWith('공식 진행 이벤트 목록 기준')).slice(0, 2);
  // 제목의 '추첨', '출석' 등만으로 별도 응모가 필요하다고 단정하지 않는다.
  const entry = o.entryRequired === true ? '응모 필요' :
    o.verificationLevel === 'official_detail' && v.entry === false ? '응모 없이 참여' : '';
  if (entry && !steps.some(s => /응모|신청/.test(s))) facts.push(['참여', entry]);
  if (steps.length) facts.push(['조건', steps.join(' · ')]);
  if (!facts.length) facts.push(['행사명', decode(o.title)]);
  if (!steps.length && !entry) facts.push(['참여', '참여 조건은 카드사 안내에서 확인해 주세요.']);
  return facts;
}
