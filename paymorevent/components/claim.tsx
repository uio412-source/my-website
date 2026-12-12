// 내 혜택의 첫 탭 '받을 혜택': 내 카드를 고르면 오늘 시작해서 받을 수 있는 카드사 이벤트만 먼저 보여 줌
// 대상 카드 판정은 lib/my-benefits.ts(내 혜택과 같음), 오늘 시작해도 되는지는 lib/claimable.ts
import {useMemo, useState} from 'react';
import {X} from 'lucide-react';
import type {Card, Offer} from '@/lib/catalog-types';
import {FIELD_ICON, nameOf} from './mine-labels';
import {CardArt, Empty} from '@/components/mc-ui';
import {eventPath} from '@/lib/catalog-model';
import {claimOf, namedTarget, type Claim, type ClaimKind} from '@/lib/claimable';
import {customerLines} from '@/lib/customer-copy';
import {conditionLines, viewOf} from '@/lib/event-view';
import type {MineMatch} from '@/lib/my-benefits';
import {toggleMine} from '@/lib/my-cards';
import {dday, today} from '@/lib/mc-text';

const PAGE = 5;
const GROUPS: {kind: ClaimKind; title: string; sub?: string}[] = [
  {kind: 'now', title: '지금 시작 가능', sub: '조건만 채우면 받아요'},
  {kind: 'cond', title: '대상 확인 후 시작', sub: '대상 카드나 이용 이력 조건을 공지에서 확인하세요'},
  {kind: 'soon', title: '곧 시작'},
  {kind: 'late', title: '이미 참여 중이면 가능', sub: '오늘 시작하면 최고 혜택은 못 채워요'},
  {kind: 'check', title: '재확인 중', sub: '참여 조건은 카드사 안내에서 확인해 주세요'},
];
type Row = {o: Offer; cards: Card[]; claim: Claim};

export function ClaimView({mine, matches, eventsLoading}: {mine: Card[]; matches: MineMatch[]; eventsLoading: boolean}) {
  const rows = useMemo(() => {
    const now = today();
    return matches
      .map((m): Row => {
        const ok = [...m.sure, ...m.maybe.filter(c => namedTarget(c, m.o))];
        return {o: m.o, cards: ok.length ? ok : m.maybe, claim: claimOf(m.o, ok.length > 0, now)};
      })
      .sort((a, b) => (a.o.endsAt ?? '9').localeCompare(b.o.endsAt ?? '9'));
  }, [matches]);

  return <div className="cm">
    <ul className="cm-cards" aria-label="내 카드">{mine.map(c => <li key={c.id}>
      <CardArt card={c}/><span>{nameOf(c)}</span>
      <button type="button" aria-label={`${nameOf(c)} 빼기`} onClick={() => toggleMine(c.id)}><X aria-hidden="true"/></button>
    </li>)}</ul>
    {eventsLoading ? <Empty title="이벤트를 불러오고 있어요…"/>
      : rows.length ? <>
        {rows.every(r => r.claim.kind === 'check') && <Empty title="지금 확인된 혜택이 없어요. 이 카드사 이벤트는 다시 확인하고 있어요."/>}
        {GROUPS.map(g => <ClaimGroup key={g.kind} {...g} rows={rows.filter(r => r.claim.kind === g.kind)} many={mine.length > 1}/>)}
      </>
      : <Empty title="지금 확인된 이벤트가 없어요."/>}
  </div>;
}

function ClaimGroup({kind, title, sub, rows, many}: {kind: ClaimKind; title: string; sub?: string; rows: Row[]; many: boolean}) {
  const [more, setMore] = useState(PAGE);
  if (!rows.length) return null;
  const list = <>
    <ul className="my-evs">{rows.slice(0, more).map(r => <ClaimRow key={r.o.id} row={r} many={many}/>)}</ul>
    {rows.length > more && <button type="button" className="my-more" onClick={() => setMore(n => n + 10)}>{rows.length - more}건 더 보기</button>}
  </>;
  const head = <><b>{title}</b><span>{rows.length}건</span>{sub && <small>{sub}</small>}</>;
  // 재확인 중인 이벤트는 지우지 않되 접어 둠
  return kind === 'check'
    ? <details className="cm-group" data-kind={kind}><summary className="cm-h">{head}</summary>{list}</details>
    : <section className="cm-group" data-kind={kind}><h2 className="cm-h">{head}</h2>{list}</section>;
}

function ClaimRow({row: {o, cards, claim}, many}: {row: Row; many: boolean}) {
  const v = viewOf(o);
  const Icon = FIELD_ICON[v.field];
  const d = dday(o.endsAt);
  const near = !!o.endsAt && (Date.parse(o.endsAt) - Date.parse(today())) / 864e5 <= 7;
  const lines = conditionLines(o, customerLines);
  // 대상 안내보다 무엇을 해야 하는지(결제·응모) 적힌 줄을 먼저
  const need = claim.why ?? lines.find(l => /응모|결제|이용\s*시|이상/.test(l) && !/(?:고객|제외|회원)$/.test(l)) ?? lines[0] ?? null;
  return <li><a className="my-ev" href={eventPath(o.id)}>
    <span className="my-ev-i" data-f={v.field}><Icon aria-hidden/></span>
    <span className="my-ev-t">
      <b>{v.name}</b>
      {v.value && v.name !== v.title ? <em>{v.value.text}</em> : null}
      {need && <small>{need}</small>}
      {many && <i>{cards.map(nameOf).join(' · ')}</i>}
    </span>
    <span className="my-ev-s">{d && <span className={'mc-dd' + (near ? ' soon' : '')}>{d}</span>}</span>
  </a></li>;
}
