import {useId, useLayoutEffect, useRef} from 'react';
import {ArrowUpRight, ChevronDown} from 'lucide-react';
import {eventPath, offerStatus} from '@/lib/catalog-model';
import type {Offer} from '@/lib/catalog-types';
import {eventDestination, eventPeriod, previewFacts} from '@/lib/event-preview';
import {viewOf} from '@/lib/event-view';
import {dday} from '@/lib/mc-text';
import {IssuerTile} from './mc-ui';
import {nameAndValue} from './event-row';

export function EventPreview({o, open, onToggle}: {o: Offer; open: boolean; onToggle: () => void}) {
  const id = useId();
  const heading = useRef<HTMLAnchorElement>(null);
  const row = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (open) row.current?.scrollIntoView({block: 'nearest'});
  }, [open]);
  const v = viewOf(o);
  const {name, value} = nameAndValue(v);
  const d = dday(o.endsAt);
  const soon = !!d && (d === 'D-DAY' || /^D-[1-7]$/.test(d));
  const upcoming = offerStatus(o) === '예정';
  const destination = open ? eventDestination(o) : undefined;
  const link = destination
    ? {href: destination.href, target: '_blank', rel: 'noopener noreferrer'}
    : {href: eventPath(o.id)};
  const action = destination?.label ?? '상세 정보 보기';
  return <article ref={row} className="ep-row" data-open={open} onKeyDown={e => {
    if (open && e.key === 'Escape') { onToggle(); heading.current?.focus(); }
  }}>
    <div className="ep-head">
      <a ref={heading} className="ep-title" aria-label={`${o.issuer} ${v.title} ${value ?? ''}, ${eventPeriod(o)}, ${open ? action : '요약 보기'}`}
        {...(open ? link : {role: 'button', tabIndex: 0, 'aria-expanded': false, 'aria-controls': id,
          onClick: (e: React.MouseEvent) => { e.preventDefault(); onToggle(); }, onKeyDown: (e: React.KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToggle(); }
          }})}>
        <IssuerTile issuer={o.issuer}/>
        <span className="ep-info">
          <span className="ep-meta">{o.issuer}{v.field !== '기타' && ' · ' + v.field}
            {upcoming ? <strong>시작 예정</strong> : d && d !== '종료' && <strong className={soon ? 'ep-soon' : 'ep-dday'}>{d}</strong>}
          </span>
          <b>{name}{value && <em> {value}</em>}{open && destination && <ArrowUpRight size={16} aria-hidden/>}</b>
          <span className="ep-period">{eventPeriod(o)}</span>
        </span>
      </a>
      <button className="ep-toggle" type="button" aria-expanded={open} aria-controls={id}
        aria-label={`${v.title} 요약 ${open ? '접기' : '펼치기'}`} onClick={onToggle}><ChevronDown size={19}/></button>
    </div>
    <div id={id} hidden={!open}>
      {open && <div className="ep-summary">
        <dl>{previewFacts(o).map(([term, text]) => <div key={term}><dt>{term}</dt><dd>{text}</dd></div>)}</dl>
        <div className="ep-actions">
          {destination && <a className="mc-link" href={eventPath(o.id)}>상세 조건</a>}
          <a className="mc-btn primary" {...link}>{action}{destination && <ArrowUpRight size={16} aria-label="새 창"/>}</a>
        </div>
      </div>}
    </div>
  </article>;
}
