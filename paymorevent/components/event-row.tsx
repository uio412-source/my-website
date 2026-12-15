// 카드사 이벤트 한 줄: 어디서(이름) · 얼마나(혜택) · 카드사·분야·응모·대상 · 남은 날
import type {ReactNode} from 'react';
import type {Offer} from '@/lib/catalog-types';
import {IssuerTile} from '@/components/mc-ui';
import {eventPath, rewardValue} from '@/lib/catalog-model';
import {viewOf, type EventView} from '@/lib/event-view';
import {dday, today, won, ymd} from '@/lib/mc-text';

/** 이름과 혜택 한 줄. 제목에서 혜택을 못 떼어 냈으면 제목 안의 혜택 부분만 강조(같은 말을 두 번 쓰지 않음) */
export function nameAndValue(v: EventView, amount?: number | null): {name: ReactNode; value: string | null} {
  const value = amount ? `${v.o.cashbackIsMaximum || /최대/.test(v.o.title) ? '최대 ' : ''}${won(amount)}${v.o.kind === 'cashback' ? ' 캐시백' : ''}` : v.value?.text ?? null;
  // 혜택을 제목에서 못 떼어 냈으면(여러 개·문장 속) 제목 안의 그 부분만 강조
  const core = v.value?.raw || v.value?.text.replace(/^(?:최대|월 최대|총)\s*/, '').split(' ')[0];
  if (v.name === v.title && core && v.title.includes(core) && !amount) {
    const i = v.title.indexOf(core);
    return {name: <>{v.title.slice(0, i)}<em>{core}</em>{v.title.slice(i + core.length)}</>, value: null};
  }
  return {name: v.name, value};
}

/** note: 내 혜택 화면에서 어느 내 카드로 받는지 한 줄(카드사·분야 줄 앞에 붙음) */
export function EventRow({o, amount, hideField, note}: {o: Offer; amount?: number | null; hideField?: boolean; note?: ReactNode}) {
  const v = viewOf(o);
  const d = dday(o.endsAt);
  const soon = !!o.endsAt && (Date.parse(o.endsAt) - Date.parse(today())) / 864e5 <= 7;
  const {name, value} = nameAndValue(v, amount ?? (o.kind === 'cashback' ? rewardValue(o) : null));
  return <a className="mc-row ev-row" href={eventPath(o.id)}>
    <IssuerTile issuer={o.issuer}/>
    <span className="mc-body">
      <b className="ev-name">{name}</b>
      {value && <span className="ev-val">{value}</span>}
      <span className="ev-meta">
        {note}
        <span>{o.issuer}</span>
        {o.kind === 'cashback' ? <span>신규 발급</span> : !hideField && v.field !== '기타' && <span>{v.field}</span>}
        {v.entry && <span className="warn">응모</span>}
        {v.target && v.target !== `${o.issuer} 전체` && <span>{v.target}</span>}
        {o.channel && o.channel !== '카드사 공식' && <span>{o.channel}</span>}
      </span>
    </span>
    <span className="mc-side">
      {d && <span className={'mc-dd' + (soon ? ' soon' : '')}>{d}</span>}
      <small className="mc-end">{o.endsAt ? '~' + ymd(o.endsAt) : o.status === 'active' ? '상시' : ''}</small>
    </span>
  </a>;
}

/** 한 줄 목록: 마감순·혜택순 모두 한 덩어리로 보여 줌(기간별 묶음 없음) */
export function EventGroups({list, hideField, amountOf, noteOf, renderRow}: {list: Offer[]; hideField?: boolean; amountOf?: (o: Offer) => number | null; noteOf?: (o: Offer) => ReactNode; renderRow?: (o: Offer) => ReactNode}) {
  const row = renderRow ?? ((o: Offer) => <EventRow key={o.id} o={o} hideField={hideField} amount={amountOf?.(o)} note={noteOf?.(o)}/>);
  return <div className="mc-rows">{list.map(row)}</div>;
}
