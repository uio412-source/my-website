// 카드 비교: 비교 담기 버튼 · 아래 비교함 막대 · 비교 표(최대 3장)
import {useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {readCard} from '@/pages/data';
import {mainBenefits, purchaseScope, type Scope} from '@/lib/comparison-scope';
import {badgeFor, readIssuanceBadges, type IssuanceBadge} from '@/lib/issuance-badges';
import {sitePath} from '@/lib/site-path';
import {CardArt} from '@/components/mc-ui';
import {bestPicking, cardFamilyKey, eventPath, formatPicking, linkedOffers, rewardValue} from '@/lib/catalog-model';
import {hotelTier, paymentCheck, spendFreeCard} from '@/lib/card-themes';
import {cardPath} from '@/lib/card-presentation';
import {valetRules} from '@/lib/hotel-valet';
import {COMPARE_KEY, COMPARE_MAX, clearCompare, toggleCompare, useStoredIds} from '@/lib/my-cards';
import {highlights, today, typeLabel, won, ymd} from '@/lib/mc-text';
import {spendSummary} from '@/lib/card-value';
import type {Card, Offer} from '@/lib/catalog-types';

/** 비교 담기/빼기. 가득 차면 잠깐 알려 줌 */
export function CompareToggle({id, compact}: {id: string; compact?: boolean}) {
  const ids = useStoredIds(COMPARE_KEY);
  const on = ids.includes(id);
  const [full, setFull] = useState(false);
  useEffect(() => { if (!full) return; const t = setTimeout(() => setFull(false), 1800); return () => clearTimeout(t); }, [full]);
  return <button type="button" className={'mc-cmp' + (compact ? ' compact' : ' mc-btn')} aria-pressed={on}
    onClick={e => { e.preventDefault(); e.stopPropagation(); if (!toggleCompare(id)) setFull(true); }}>
    {full ? `최대 ${COMPARE_MAX}장` : on ? (compact ? '비교 ✓' : '비교함에 담김 ✓') : (compact ? '+ 비교' : '+ 비교 담기')}
  </button>;
}

/** 화면 아래 비교함 막대 + 비교 표 */
export function CompareDock({cards, events}: {cards: Card[]; events: Offer[]}) {
  const ids = useStoredIds(COMPARE_KEY);
  const [open, setOpen] = useState(false);
  const byId = useMemo(() => new Map(cards.map(c => [c.id, c])), [cards]);
  const picked = ids.map(id => byId.get(id)).filter((c): c is Card => !!c);
  useEffect(() => { if (picked.length < 2) setOpen(false); }, [picked.length]);
  if (!picked.length) return null;
  return <>
    <div className="mc-dock" role="region" aria-label="비교함">
      <div className="mc-dock-cards">{picked.map(c => <CardArt key={c.id} card={c}/>)}{Array.from({length: COMPARE_MAX - picked.length}, (_, i) => <span key={i} className="mc-dock-empty" aria-hidden="true"/>)}</div>
      <span className="mc-dock-n"><b>{picked.length}</b>/{COMPARE_MAX}</span>
      <button type="button" className="mc-link" onClick={clearCompare}>비우기</button>
      <button type="button" className="mc-btn primary" disabled={picked.length < 2} onClick={() => setOpen(true)}>{picked.length < 2 ? '1장 더 담기' : '비교하기'}</button>
    </div>
    {open && picked.length >= 2 && <CompareSheet cards={picked} catalog={cards} events={events} onClose={() => setOpen(false)}/>}
  </>;
}

const payments = [
  ['상품권', '상품권 가능'], ['관리비', '관리비'], ['국세', '국세'], ['지방세', '지방세'],
  ['해외', '해외'], ['혜택 적용 결제건', '할인받은 이용금액'], ['교통비', '교통비'],
] as const;

function scopeFor(c: Card, key: string): Scope {
  const free = spendFreeCard(c) && !c.terms?.minimumSpend && !c.terms?.benefits.some(b => (b.minimumSpend ?? 0) > 0);
  if (key === '해외' || key === '교통비') {
    const result = purchaseScope(c, key);
    if (free && result.spend !== '해당 없음') result.spend = '무실적';
    return result;
  }
  const check = paymentCheck(c, key);
  const apt = key === '관리비' && c.terms?.benefits.find(b => /^(아파트|APT)?관리비$/i.test(b.label.replace(/\s/g, '')));

  const evidence = [check.spendEvidence, check.benefitEvidence].filter((v): v is string => !!v);
  return {
    spend: free ? '무실적' : check.spend === 'allowed' ? '인정' : check.spend === 'excluded' ? '제외' : '미확인',
    benefit: apt ? '조건부' : check.benefit === 'na' ? undefined : check.benefit === 'allowed' ? '적용' : check.benefit === 'excluded' ? '제외' : '미확인',
    evidence: [...new Set(apt ? [...evidence, [apt.place || apt.label, apt.value, apt.valueType].join(' ')] : evidence)],
  };
}

function ScopeCell({scope}: {scope: Scope}) {
  const {spend, benefit, evidence} = scope;
  if (spend === '해당 없음') return <span className="mute">국내전용</span>;
  const lines = <span className="cmp-pair">
    <span>실적 <b data-state={spend}>{spend}</b></span>
    {benefit && <span>혜택 <b data-state={benefit}>{benefit}</b></span>}
  </span>;
  return evidence?.length ? <details className="cmp-proof"><summary>{lines}</summary>
    {evidence.map(t => <p key={t}>{t}</p>)}
  </details> : lines;
}

function Support({badge}: {badge: IssuanceBadge | null | undefined}) {
  if (badge === undefined) return <span className="mute">불러오는 중</span>;
  if (!badge) return <span className="mute">미확인</span>;
  return <>
    <a href={badge.url || sitePath('#cashback')} target="_blank" rel="noopener noreferrer">
      최대 {badge.amount % 1000 ? badge.amount.toLocaleString('ko-KR') + '원' : won(badge.amount)} ↗
    </a>
    <small>{badge.source}{badge.endsAt && <> · {ymd(badge.endsAt)}까지</>}</small>
    {badge.spendCondition && <small>{badge.spendCondition}</small>}
  </>;
}

function CompareSheet({cards, catalog, events, onClose}: {cards: Card[]; catalog: Card[]; events: Offer[]; onClose: () => void}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [details, setDetails] = useState<Record<string, Card | null>>({});
  const [badges, setBadges] = useState<Record<string, IssuanceBadge> | null>();
  useEffect(() => {
    ref.current?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    let active = true;
    readIssuanceBadges().then(data => { if (active) setBadges(data); }, () => { if (active) setBadges(null); });
    return () => { active = false; document.body.style.overflow = previous; };
  }, []);
  // 목록에는 제외 항목과 약관이 없어서 비교를 연 시점에 선택한 카드만 읽는다.
  const ids = cards.map(c => c.id).join(',');
  useEffect(() => {
    let active = true;
    for (const id of ids.split(',')) {
      if (id in details) continue;
      readCard(id).catch(() => null).then(card => {
        if (active) setDetails(d => ({...d, [id]: card}));
      });
    }
    return () => { active = false; };
  }, [ids]);

  const day = today();
  const info = cards.map(summary => {
    const detail = details[summary.id];
    const c = detail ?? summary;
    const hl = mainBenefits(c);
    const spend = spendSummary(c).spendInfo;
    const family = cardFamilyKey(c);
    const variants = catalog.filter(v => cardFamilyKey(v) === family);
    const offers = linkedOffers(c, events);
    const cashback = offers.filter(o => o.kind === 'cashback').sort((a, b) => (rewardValue(b) ?? 0) - (rewardValue(a) ?? 0));
    const badge = badges && badgeFor(badges, variants.map(v => v.id).filter(id => {
      const end = badges[id]?.endsAt;
      return !end || end >= day;
    }));
    return {c, detail, pick: bestPicking(c)?.value ?? null, cashback, badge, spend, hl: hl.length ? hl : highlights(c, 4), tier: hotelTier(c), valet: valetRules(c.id).length > 0};
  });
  type Column = typeof info[number];
  type Row = [string, (x: Column) => ReactNode];
  const fees = info.map(x => x.c.annualFeeMin).filter((v): v is number => v != null);
  const picks = info.map(x => x.pick).filter((v): v is number => v !== null);
  const minFee = new Set(fees).size > 1 ? Math.min(...fees) : null;
  const maxPick = new Set(picks).size > 1 ? Math.max(...picks) : null;
  const unknown = <span className="mute">미확인</span>;
  const basic: Row[] = [
    ['연회비', ({c}) => c.annualFeeMin == null ? unknown : <b className={c.annualFeeMin === minFee ? 'best' : undefined}>{c.annualFeeMin ? c.annualFeeMin.toLocaleString('ko-KR') + '원~' : '없음'}</b>],
    ['전월실적', ({c, spend}) => c.pickingSpendBasis ? (c.pickingSpendBasis === 'weekly' ? '주 단위' : '전전월 기준')
      : <>{spend.main === '–' ? unknown : spend.main}{spend.sub && <small>{spend.sub}</small>}</>],
    ['피킹률', ({c, pick}) => pick === null ? unknown : <><b className={pick === maxPick ? 'best up' : 'up'}>{formatPicking(pick)}%</b>
      <small>{c.pickingExampleOnly ? '배분 예시' : c.conditionalPickingCap ? '대표' : '최대'}</small></>],
    ['주요 혜택', ({hl}) => hl.length ? <ul>{hl.map(h => <li key={h}>{h}</li>)}</ul> : unknown],
  ];
  if (info.some(x => x.tier)) basic.push(['호텔 등급', x => x.tier?.split(' · ')[0] ?? unknown]);
  if (info.some(x => x.valet)) basic.push(['호텔 발레', x => x.valet ? '제공' : unknown]);
  const scope: Row[] = payments.map(([label, key]) => [label, ({c, detail}) =>
    detail === undefined ? <span className="mute">불러오는 중</span> : !detail ? unknown : <ScopeCell scope={scopeFor(c, key)}/>]);
  const issuance: Row[] = [
    ['발급 지원금', x => <Support badge={x.badge}/>],
    ['카드사 캐시백', ({cashback}) => cashback.length ? cashback.map(o => <a className="cmp-event" key={o.id} href={eventPath(o.id)}>
      {rewardValue(o) ? '최대 ' + rewardValue(o)?.toLocaleString('ko-KR') + '원' : o.title} ↗{o.endsAt && <small>{ymd(o.endsAt)}까지</small>}
    </a>) : unknown],
  ];
  function section(title: string, rows: Row[], hint?: string) {
    return <tbody>
      <tr className="cmp-section"><th scope="rowgroup" colSpan={info.length + 1}>{title}{hint && <span>{hint}</span>}</th></tr>
      {rows.map(([label, cell]) => <tr key={label}><th scope="row">{label}</th>
        {info.map(x => <td key={x.c.id}>{cell(x)}</td>)}</tr>)}
    </tbody>;
  }
  return <dialog ref={ref} className="mc-sheet" aria-label="카드 비교" onClose={onClose} onClick={e => { if (e.target === ref.current) ref.current?.close(); }}>
    <div className="mc-sheet-in">
      <header className="mc-sheet-head"><h2>카드 비교 <span>{info.length}장</span></h2><button type="button" className="mc-x" aria-label="닫기" onClick={() => ref.current?.close()}>×</button></header>
      <div className="mc-sheet-body">
        <table className="cd-t mc-cmpt" data-n={info.length}>
          <thead><tr><th scope="col">비교 항목</th>{info.map(({c, detail}) => <th key={c.id} scope="col">
            <a href={cardPath(c.id)}><CardArt card={c}/><small>{c.issuer} · {typeLabel(c.type)}</small><b>{c.familyName ?? c.name}</b></a>
            {detail === null && <small>상세 정보 불러오기 실패</small>}
            <button type="button" className="mc-link" aria-label={c.name + ' 비교에서 빼기'} onClick={() => toggleCompare(c.id)}>빼기</button>
          </th>)}</tr></thead>
          {section('상품 기본정보', basic)}
          {section('실적 및 혜택 범위', scope, '실적 인정과 혜택 적용은 별도예요. 밑줄을 누르면 근거가 열려요.')}
          {section('발급 이벤트', issuance, '신규 발급·이용 조건과 중복 적용 여부를 확인하세요.')}
        </table>
        <p className="cd-foot">둘째 달 피킹률은 월 혜택을 총결제액으로 나눈 값입니다. 실적에서 빠지는 결제는 원매출 전액을 따로 더합니다. 미확인은 약관 근거가 부족하다는 뜻입니다.</p>
      </div>
    </div>
  </dialog>;
}
