// 카드 상세 — 머리(이미지·카드사·이름) → 핵심 숫자 칸(연회비·전월실적·피킹률·월 최대) → 구역 바로가기
//   → 혜택 표 → 피킹률 표 → 내 지출 계산 → 결제별 인정(인정·실적만·안 됨 묶음) → 이벤트 → 원문
// 혜택·피킹률은 같은 모양의 표(.cd-t·.cd-g)로 보여 주고, 설명 문단은 두지 않는다(2026-12-12 HJ '보기 불편' → 숫자 칸·묶음으로 정리).
import {Fragment, useEffect, useState, type ReactNode} from 'react';
import {CreditCard} from 'lucide-react';
import {assetPath, sitePath} from '@/lib/site-path';
import {SiteHeader, SiteFooter} from '@/components/customer-shell';
import {CardArt} from '@/components/mc-ui';
import {CompareDock, CompareToggle} from '@/components/compare';
import {MineToggle} from '@/components/mine';
import {AdSlot} from '@/components/ad-slot';
import {badgeFor, readIssuanceBadges, type IssuanceBadge} from '@/lib/issuance-badges';
import {benefitAt, firstSpend, monthlyMax} from '@/lib/card-value';
import {activeOffer, benefitRowExcluded, cardFamilyKey, dedupeOffers, eventPath, formatPicking, linkedOffers, pickingExcluded, pickingOptions, rewardValue} from '@/lib/catalog-model';
import {PAYMENT_CHECKS, paymentCheck, spendFreeCard, type PaymentCheck} from '@/lib/card-themes';
import {annualFeeRows, cardPath, networkBrands} from '@/lib/card-presentation';
import {customerLines, uniqueLines} from '@/lib/customer-copy';
import {pendingValet, valetHotelResults, valetMapPath, valetQuota, valetRules} from '@/lib/hotel-valet';
import {termRows} from '@/lib/card-terms';
import {discontinuedBadge} from '@/lib/issuance-status';
import {benefitRow, cardMinimumSpend, cleanBenefits, dday, headlineAmount, pickLabel, typeLabel, won, ymd, type BenefitRow} from '@/lib/mc-text';
import type {Card, Offer} from '@/lib/catalog-types';
import {viewOf} from '@/lib/event-view';
import {nameAndValue} from '@/components/event-row';

/** 카드사 상품설명서처럼: 구분 | 적용처 | 혜택 | 한도. 묶음([일상] 등)은 가로 머리줄, 통합 한도는 세로로 합친 칸 */
function BenefitGrid({rows, common, extra, narrow, markExcluded = true}: {rows: BenefitRow[]; common: string | null; extra: ReactNode; narrow: boolean; markExcluded?: boolean}) {
  const groups: {name: string | null; rows: BenefitRow[]}[] = [];
  for (const r of rows) { const last = groups[groups.length - 1]; if (last && last.name === r.group) last.rows.push(r); else groups.push({name: r.group, rows: [r]}); }
  // 세로로 합친 한도 칸(span)에는 묶음 공통 한도만, 줄마다 다른 조건(횟수·건당 최소)은 그 줄의 구분·적용처 칸에
  const limitCell = (r: BenefitRow, inSpan: boolean) => {
    const lines = [...(r.limit ? [r.limit + (r.tiers.length ? ' (실적별)' : '')] : []), ...(r.spend && r.spend !== common ? [r.spend] : []), ...(inSpan ? [] : r.extras)];
    const tiers = r.tierText ?? [];
    return lines.length || tiers.length ? <>{lines.map((l, i) => <span key={i}>{l}</span>)}{tiers.map((t, i) => <span key={'t' + i} className="tier">{t}</span>)}</> : <span className="mute">–</span>;
  };
  // 휴대폰 폭에서는 적용처를 구분 칸 아래 작은 글씨로 넣어 3칸으로 (4칸이면 글자가 한두 자씩 끊김)
  const n = narrow ? 3 : 4;
  return <table className={'cd-g cd-ben' + (narrow ? ' narrow' : '')}>
    {narrow ? <colgroup><col className="c-label"/><col className="c-val"/><col className="c-lim"/></colgroup>
      : <colgroup><col className="c-label"/><col/><col className="c-val"/><col className="c-lim"/></colgroup>}
    <thead><tr><th scope="col">구분</th>{!narrow && <th scope="col">적용처</th>}<th scope="col">혜택</th><th scope="col">한도·조건</th></tr></thead>
    <tbody>{groups.map((g, gi) => <Fragment key={gi}>
      {g.name && <tr className="cd-g-grp"><th colSpan={n} scope="rowgroup">{g.name}</th></tr>}
      {g.rows.map((r, i) => {
        const key = (x: BenefitRow) => x.sharedKey ? x.sharedKey + '|' + (x.spend ?? '') : x.shared && x.limit ? x.limit + '|' + (x.spend ?? '') : null;
        const k = key(r);
        if (k && i > 0 && key(g.rows[i - 1]) === k) return <tr key={i}>{cells(r, false, 1, true)}</tr>;
        let span = 1;
        while (k && i + span < g.rows.length && key(g.rows[i + span]) === k) span++;
        return <tr key={i}>{cells(r, true, span, span > 1)}</tr>;
      })}
    </Fragment>)}{extra}</tbody>
  </table>;
  function cells(r: BenefitRow, withLimit: boolean, span = 1, inSpan = false) {
    const own = <>{inSpan && r.extras.length ? <small className="cd-g-place">{r.extras.join(' · ')}</small> : null}{markExcluded && benefitRowExcluded(r) ? <small className="cd-g-ex" title="현장할인·쿠폰·건당 정액·입장형 등은 혜택 안내에 남기고 최대 피킹률에서는 뺍니다">최대 피킹률 제외</small> : null}</>;
    return <>
      {narrow ? <th scope="row" className="wide">{r.label}{r.place && <small className="cd-g-place">{r.place}</small>}{own}</th>
        : r.place ? <><th scope="row">{r.label}</th><td>{r.place}{own}</td></> : <th scope="row" colSpan={2} className="wide">{r.label}{own}</th>}
      <td className="cd-g-val">{r.value.main ? <><b className={r.value.main.length > 7 ? 'long' : undefined}>{r.value.main}</b>{r.value.sub && <small>{r.value.sub}</small>}</> : <span className="mute">–</span>}</td>
      {withLimit && <td className="cd-g-lim" rowSpan={span > 1 ? span : undefined}>{limitCell(r, inSpan)}</td>}
    </>;
  }
}

type Check = {key: string; label: string; check: PaymentCheck};
/** 결제별 인정 — 표 11줄 대신 '실적·혜택 모두 인정 / 실적만 / 안 됨' 묶음. 근거가 있으면 칩을 눌러 펼침 */
const PAY_GROUPS: {id: string; tone: 'ok' | 'part' | 'no'; label: string; match: (s: string, b: string) => boolean}[] = [
  {id: 'both', tone: 'ok', label: '실적·혜택 모두 인정', match: (s, b) => s === 'allowed' && b === 'allowed'},
  {id: 'spend', tone: 'part', label: '실적만 인정 · 혜택 없음', match: (s, b) => s === 'allowed' && (b === 'excluded' || b === 'na')},
  {id: 'spend-q', tone: 'part', label: '실적 인정 · 혜택은 확인 안 됨', match: (s, b) => s === 'allowed' && b === 'unknown'},
  {id: 'benefit', tone: 'part', label: '혜택만 · 실적에서 빠짐', match: (s, b) => s === 'excluded' && b === 'allowed'},
  {id: 'benefit-q', tone: 'part', label: '혜택 인정 · 실적은 확인 안 됨', match: (s, b) => s === 'unknown' && b === 'allowed'},
  {id: 'none', tone: 'no', label: '실적·혜택 모두 안 됨', match: (s, b) => s === 'excluded' && (b === 'excluded' || b === 'na')},
  {id: 'none-q', tone: 'no', label: '실적에서 빠짐 · 혜택은 확인 안 됨', match: (s, b) => s === 'excluded' && b === 'unknown'},
  {id: 'nob-q', tone: 'no', label: '혜택 없음 · 실적은 확인 안 됨', match: (s, b) => s === 'unknown' && (b === 'excluded' || b === 'na')},
];
function PayGroups({checks}: {checks: Check[]}) {
  const [open, setOpen] = useState<string | null>(null);
  const evidence = (c: PaymentCheck) => c.spendEvidence && c.spendEvidence === c.benefitEvidence ? [['실적·혜택', c.spendEvidence]]
    : [['실적', c.spendEvidence], ['혜택', c.benefitEvidence]].filter(([, t]) => t) as string[][];
  return <div className="cd-pay">
    {PAY_GROUPS.map(g => {
      const items = checks.filter(c => g.match(c.check.spend, c.check.benefit));
      if (!items.length) return null;
      const shown = items.find(c => c.key === open);
      return <div key={g.id} className={'cd-pay-g ' + g.tone}>
        <p className="cd-pay-h"><span aria-hidden="true">{g.tone === 'ok' ? '✓' : g.tone === 'no' ? '✕' : '△'}</span>{g.label}</p>
        <ul>{items.map(c => {
          const ev = evidence(c.check);
          return <li key={c.key}>{ev.length
            ? <button type="button" aria-expanded={open === c.key} onClick={() => setOpen(v => v === c.key ? null : c.key)}>{c.label}<small aria-hidden="true">근거</small></button>
            : <span>{c.label}</span>}</li>;
        })}</ul>
        {shown && <ul className="cd-pay-ev">{evidence(shown.check).map(([k, t]) => <li key={k}><b>{shown.label} · {k}</b> {t}</li>)}</ul>}
      </div>;
    })}
  </div>;
}

/** 폭이 좁은 화면인지 (혜택 표를 3칸으로) */
function useNarrow(q = '(max-width: 520px)') {
  const [on, setOn] = useState(() => typeof matchMedia === 'function' && matchMedia(q).matches);
  useEffect(() => { const m = matchMedia(q); const f = () => setOn(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, [q]);
  return on;
}

/** 카카오톡은 지원 브라우저의 기기 공유 메뉴에서 선택한다. */
function CardShare({title, id}: {title: string; id: string}) {
  const [notice, setNotice] = useState('');
  const [manual, setManual] = useState('');
  const cardUrl = () => new URL(cardPath(id), window.location.origin).href;

  const copy = async (forKakao = false) => {
    const url = cardUrl();
    setManual('');
    try {
      await navigator.clipboard.writeText(url);
      setNotice(forKakao ? '링크를 복사했어요. 카카오톡 대화에 붙여넣으세요.' : '카드 링크를 복사했어요.');
    } catch {
      setManual(url);
      setNotice(forKakao ? '아래 링크를 복사해 카카오톡 대화에 붙여넣으세요.' : '자동 복사를 사용할 수 없어요. 아래 링크를 복사하세요.');
    }
  };

  const shareKakao = async () => {
    setNotice('');
    setManual('');
    if (typeof navigator.share !== 'function') return copy(true);
    try {
      await navigator.share({title: title + ' | Mr.Cards & Pay', url: cardUrl()});
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) await copy(true);
    }
  };

  return <section className="cd-share" aria-labelledby="cd-share-title">
    <h2 id="cd-share-title">이 카드 공유</h2>
    <div className="cd-share-actions">
      <button type="button" className="cd-share-button" onClick={() => copy()}>
        <span className="cd-share-icon"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 13a4 4 0 0 0 6 .5l4-4a4 4 0 0 0-5.7-5.7l-2.2 2.2"/><path d="M14 11a4 4 0 0 0-6-.5l-4 4a4 4 0 0 0 5.7 5.7l2.2-2.2"/></svg></span>링크 복사
      </button>
      <button type="button" className="cd-share-button" aria-describedby="cd-kakao-hint" onClick={shareKakao}>
        <span className="cd-share-icon kakao"><svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3a9.5 9.5 0 0 0-9.5 8.4c0 3 1.9 5.5 4.8 6.8l-.9 3.3c0 .2.2.4.4.3l3.8-2.6 1.4.1c5.2 0 9.5-3.7 9.5-8.2S17.2 3 12 3Z"/></svg></span>카톡 공유
      </button>
    </div>
    <p id="cd-kakao-hint" className="mc-sr">공유 메뉴에서 카카오톡을 선택하세요.</p>
    {manual && <input className="cd-share-url" aria-label="공유할 카드 링크" value={manual} readOnly onFocus={e => e.currentTarget.select()} />}
    <p className="cd-share-status" role="status">{notice}</p>
  </section>;
}

const signedWon = (n: number) => (n < 0 ? '−' : '+') + (Math.abs(n) >= 10000 ? `${Number((Math.abs(n) / 10000).toFixed(1)).toLocaleString('ko-KR')}만원` : `${Math.round(Math.abs(n)).toLocaleString('ko-KR')}원`);
const SPENDS = [300000, 500000, 1000000, 1500000, 2000000];

/** 한 달 지출을 고르면 월·1년 혜택과 연회비를 뺀 1년 남는 돈 */
function Calculator({picks, card}: {picks: ReturnType<typeof pickingOptions>; card: Card}) {
  const fee = card.annualFeeMin;
  const start = firstSpend(picks);
  const [spend, setSpend] = useState(() => SPENDS.find(v => !start || v >= start) ?? SPENDS[SPENDS.length - 1]);
  const [custom, setCustom] = useState('');
  const got = benefitAt(picks, spend, card);
  const monthly = got ? Math.round(got.benefit) : 0, yearly = monthly * 12, net = yearly - (fee ?? 0);
  return <section className="cd-sec" id="cd-calc">
    <h2>내 지출로 계산</h2>
    <div className="cd-calc-pick" role="group" aria-label="한 달 카드 지출">
      {SPENDS.map(v => <button key={v} type="button" aria-pressed={!custom && spend === v} onClick={() => { setCustom(''); setSpend(v); }}>{won(v)}</button>)}
      <label className={'cd-calc-in' + (custom ? ' on' : '')}><input inputMode="numeric" placeholder="직접" value={custom} aria-label="한 달 지출 직접 입력(만원)"
        onChange={e => { const v = e.target.value.replace(/[^\d]/g, '').slice(0, 4); setCustom(v); if (v) setSpend(Number(v) * 10000); }}/>만원</label>
    </div>
    <table className="cd-t cd-calc">
      <tbody>
        <tr><th scope="row">한 달 혜택</th><td className="cd-t-num">{got ? <><b>{won(monthly)}</b><small>{pickLabel(got.basis)}</small></> : <span className="mute">{start ? `${won(start)}부터 혜택` : '–'}</span>}</td></tr>
        <tr><th scope="row">1년 혜택</th><td className="cd-t-num">{got ? won(yearly) : '–'}</td></tr>
        <tr><th scope="row">연회비</th><td className="cd-t-num">{fee ? '−' + won(fee) : '없음'}</td></tr>
        <tr className="cd-calc-net"><th scope="row">1년 남는 돈</th><td className="cd-t-num"><b className={net >= 0 ? 'plus' : 'minus'}>{signedWon(net)}</b></td></tr>
      </tbody>
    </table>
    <p className="cd-foot">한 달 {won(spend)}을 혜택 한도에 맞춰 나눠 쓸 때 받을 수 있는 최대치예요. 현장할인·쿠폰과 바우처·라운지 같은 서비스는 뺐어요.</p>
  </section>;
}

/** 연회비: 모두 같으면 한 값, 다르면 "브랜드 금액 · …" */
function feeText(card: Card) {
  const rows = annualFeeRows(card).filter(r => r.amount !== '미확인');
  if (card.annualFeeMin === 0 && rows.every(r => /없음|면제|^0원/.test(r.amount))) return {main: '없음', sub: ''};
  const main = card.annualFeeMin === null ? '–' : won(card.annualFeeMin);
  const named = rows.filter(r => r.label !== '연회비' && r.label !== '연회비 안내' && r.amount.length <= 14);
  const sub = named.length > 1 && new Set(named.map(r => r.amount)).size > 1 ? named.map(r => `${r.label.replace(/\s*\(.*?\)\s*/g, '')} ${r.amount}`).join(' · ') : '';
  return {main: main + (sub ? '~' : ''), sub};
}

export default function CardDetail({card, catalog}: {card: Card; catalog: {cards: Card[]; events: Offer[]}}) {
  const variants = catalog.cards.filter(c => cardFamilyKey(c) === cardFamilyKey(card));
  const offers = dedupeOffers((variants.length ? variants : [card]).flatMap(c => linkedOffers(c, catalog.events)));
  const benefits = cleanBenefits(card).filter(b => !b.voucher || b.rate || b.lines.length);
  const picks = pickingOptions(card).sort((a, b) => b.value - a.value)
    .filter((p, i, all) => all.findIndex(q => q.value.toFixed(2) === p.value.toFixed(2) && q.scenario.minimumEligibleSpend === p.scenario.minimumEligibleSpend) === i);
  const best = picks[0];
  const top = monthlyMax(picks);
  const narrow = useNarrow();
  // 지금 받을 수 있는 발급 캐시백 중 가장 큰 것
  const cashback = offers.filter(o => o.kind === 'cashback' && activeOffer(o)).map(o => ({o, amount: headlineAmount(o, rewardValue(o))})).sort((a, b) => b.amount - a.amount)[0];
  const dropped = pickingExcluded(card);
  const valet = valetRules(card.id), valetPending = pendingValet(card.id);
  const services = (card.networkServices ?? []).filter(s => s.category !== 'hotel_valet');
  const checks = PAYMENT_CHECKS.map(item => ({...item, check: paymentCheck(card, item.key)}))
    .filter(({check}) => check.spend !== 'unknown' || (check.benefit !== 'unknown' && check.benefit !== 'na'));
  const spend = cardMinimumSpend(card);
  // 위에 카드사를 따로 쓰니 이름 앞의 카드사명은 뺌 ("삼성카드 taptap O" → "taptap O")
  const title = card.name.replace(new RegExp('^' + card.issuer.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s+'), '') || card.name;
  const fee = feeText(card);
  // 상품설명서 정리본(lib/card-terms.ts): 전월실적·실적/혜택 제외는 정리본이 있으면 정리본으로,
  // 혜택 표는 정리본이 카드 DB 혜택을 대부분 담고 있을 때만(terms.table) 정리본으로
  const terms = card.terms;
  const issuance = card.discontinuationSourceUrl
    ? discontinuedBadge('discontinued', card.discontinuedAt)
    : terms?.status === 'discontinued' && terms.discontinuationSourceUrl
      ? discontinuedBadge('discontinued', terms.discontinuedAt)
      : null;
  const termTable = terms?.table ? termRows(terms) : null;
  const specialPicking = card.pickingSpendBasis;
  const weeklyPicking = specialPicking === 'weekly';
  const termSpend = terms?.minimumSpend ?? null;
  // 카드 값보다 혜택별 조건이 실제에 가까움: 혜택에 전월실적이 걸려 있으면 그 최소값을 보여 줌
  const benefitSpends = (termSpend !== null ? terms!.benefits : card.benefits).map(b => b.minimumSpend).filter((v): v is number => typeof v === 'number');
  const positive = [...new Set([...(termSpend ? [termSpend] : []), ...benefitSpends.filter(v => v > 0)])].sort((a, b) => a - b);
  const spendInfo = positive.length
    ? {main: won(positive[0]) + ' 이상', sub: benefitSpends.includes(0) || termSpend === 0 ? '일부 혜택은 실적 무관' : positive.length > 1 ? '혜택별로 다름' : ''}
    : termSpend === 0 ? {main: '없음', sub: ''}
    : {main: spend.value === null ? '–' : spend.value === 0 ? '없음' : won(spend.value) + (spend.varies ? '~' : ' 이상'), sub: ''};
  const brands = networkBrands(card.brands ?? []);
  const [allBenefits, setAllBenefits] = useState(false);
  const [allPicks, setAllPicks] = useState(false);
  const [badge, setBadge] = useState<IssuanceBadge | null>(null);
  // 카드별 발급 지원금 배지(빌드 때 카드 ID로 줄여 둔 파일) — 같은 상품 변형 중 가장 큰 금액
  useEffect(() => {
    let on = true;
    readIssuanceBadges().then(data => {
      if (on) setBadge(badgeFor(data, [card.id, ...variants.map(v => v.id)]));
    }, () => {});
    return () => { on = false; };
  }, [card.id]);
  // SPA에서도 검색 결과 제목·설명에 카드명·최대 피킹률·전월실적이 들어가게
  useEffect(() => {
    const first = positive[0] ?? termSpend;
    const title = `${card.name}${best ? ` 최대 피킹률 ${formatPicking(best.value)}%` : ''} · 혜택·전월실적 | Mr.Cards & Pay`;
    document.title = title;
    const description = `${card.issuer} ${card.name}의 혜택·연회비·전월실적${first ? `(${won(first)} 이상)` : ''}과 최대 피킹률${best ? ` ${formatPicking(best.value)}%` : ''}, 진행 중인 이벤트를 확인하세요.`;
    const meta = (selector: string, attr: 'name' | 'property', key: string, value: string) => {
      let node = document.head.querySelector<HTMLMetaElement>(selector);
      if (!node) { node = document.createElement('meta'); node.setAttribute(attr, key); document.head.appendChild(node); }
      node.setAttribute('content', value);
    };
    meta('meta[name="description"]', 'name', 'description', description);
    meta('meta[property="og:title"]', 'property', 'og:title', title);
    meta('meta[property="og:description"]', 'property', 'og:description', description);
    meta('meta[property="og:url"]', 'property', 'og:url', new URL(cardPath(card.id), location.origin).href);
  }, [card.id, card.name, card.issuer, best?.value, positive[0], termSpend]);
  const SHOW = 10;
  const allRows = termTable ?? benefits.map(benefitRow);
  const rows = allBenefits ? allRows : allRows.slice(0, SHOW);
  // 기본 정보의 전월실적과 같은 조건은 혜택 칸마다 되풀이하지 않음
  const common = positive.length ? '전월 ' + won(positive[0]) : spend.value === 0 || termSpend === 0 ? '실적 무관' : null;
  const eligibility = uniqueLines((card.eligibility ?? []).flatMap(customerLines));
  const spendOut = uniqueLines((terms?.spendExclusions.length ? terms.spendExclusions : card.spendExclusions).flatMap(customerLines));
  const benefitOut = uniqueLines((terms?.benefitExclusions.length ? terms.benefitExclusions : card.benefitExclusions).flatMap(customerLines));
  const termsUrl = terms?.termsUrl ?? card.termsUrl;
  const spendRule = uniqueLines([terms?.spendBasis, terms?.grace].filter((v): v is string => Boolean(v)));
  const termConds = termTable?.filter(r => r.lines.length) ?? [];
  const hasOrig = benefits.length > 0 || termConds.length > 0 || spendRule.length > 0 || variants.length > 1 || eligibility.length > 0 || spendOut.length > 0 || benefitOut.length > 0;

  return <div className="pm-site mc"><SiteHeader current="cards"/><main className="mc-main mc-detail cd">
    <a href={sitePath('#cards')} className="mc-back">← 카드 목록</a>

    <header className="cd-head">
      <div className="cd-head-art"><CardArt card={card} large/></div>
      <div className="cd-head-t">
        <p>{card.issuer} · {typeLabel(card.type)}</p>
        <h1>{title}</h1>
        {card.dataSource && <p className="cd-src">{card.dataSource.kind === 'guide' ? '상품설명서 원본 확인' : '공식 페이지 기준'}{card.dataSource.checkedAt ? ` · ${ymd(card.dataSource.checkedAt)}` : ''}</p>}
      </div>
      <div className="cd-head-more">
        {brands.length > 0 && <ul className="cd-networks" aria-label="발급 브랜드">
          {brands.map(brand => <li key={brand.key}>
            {brand.image
              ? <img src={assetPath(brand.image)} alt={brand.label} title={brand.label} width="44" height="20" />
              : <><CreditCard size={15} aria-hidden="true" />{brand.label}</>}
          </li>)}
        </ul>}
        {(issuance || badge || cashback) && <div className="cd-badges">
          {issuance && <span className={'cd-badge ' + (issuance.ended ? 'discontinued' : 'scheduled')}>{issuance.label}</span>}
          {badge && <a className="cd-badge is-iss" href={badge.url ?? sitePath('#cashback')} target={badge.url ? '_blank' : undefined} rel={badge.url ? 'noopener noreferrer' : undefined}>
            발급 지원금 최대 {won(badge.amount)}{badge.url ? ' ↗' : ''}{badge.source && <small>{badge.source} 발급 이벤트</small>}
          </a>}
          {cashback && <a className="cd-badge gift" href={eventPath(cashback.o.id)}>발급 캐시백{cashback.amount ? ` 최대 ${won(cashback.amount)}` : ''}{dday(cashback.o.endsAt) && <small>{dday(cashback.o.endsAt)}</small>}</a>}
        </div>}
        <div className="cd-actions">
          <a className="mc-btn primary" href={card.sourceUrl} target="_blank" rel="noopener noreferrer">{issuance?.ended ? '카드사 상품 안내 ↗' : '카드사에서 신청 ↗'}</a>
          {termsUrl && <a className="mc-btn" href={termsUrl} target="_blank" rel="noopener noreferrer">상품설명서</a>}
          <CompareToggle id={card.id}/>
          <MineToggle id={card.id} family={variants.map(v => v.id)}/>
        </div>
      </div>
    </header>

    <dl className="cd-stats">
      <div><dt>연회비</dt><dd><b>{fee.main}</b>{fee.sub && <small>{fee.sub}</small>}</dd></div>
      <div><dt>{specialPicking ? '캐시백 실적' : '전월실적'}</dt><dd>{specialPicking
        ? <><b>{weeklyPicking ? '주 단위' : '전전월'}</b>{terms?.spendBasis && <small>{terms.spendBasis}</small>}</>
        : <><b>{spendInfo.main}</b>{spendInfo.sub && <small>{spendInfo.sub}</small>}</>}</dd></div>
      {best && <div className="hl"><dt>{card.pickingExampleOnly ? '배분 예시 피킹률' : card.conditionalPickingCap ? '대표 피킹률' : '최대 피킹률'}</dt><dd><b className="up">{formatPicking(best.value)}%</b>{card.conditionalPickingCap && <small>아래 조건부 혜택은 제외한 예시</small>}</dd></div>}
      {!best && card.pickingAuditNote && <div><dt>최대 피킹률</dt><dd><b>검수 중</b><small>{card.pickingAuditNote}</small></dd></div>}
      {card.conditionalPickingCap ? <div className="wide"><dt>조건부 월 최대</dt><dd><b>{won(card.conditionalPickingCap.monthlyCap)}</b><small>전월 실적 {won(card.conditionalPickingCap.minimumSpend)} 이상 · 같은 달 적격 지출도 {won(card.conditionalPickingCap.minimumSpend)}이고 세 한도를 채우면 {formatPicking(card.conditionalPickingCap.monthlyCap / card.conditionalPickingCap.minimumSpend * 100)}%</small><small>{card.conditionalPickingCap.conditions}</small></dd></div>
        : top && <div><dt>{card.pickingExampleOnly ? '예시 월 혜택' : '월 최대 혜택'}</dt><dd><b>{won(Math.round(top.benefit))}</b><small>월 {won(top.spend)} 쓰고 한도를 다 채울 때</small></dd></div>}
    </dl>

    <nav className="cd-jump" aria-label="이 카드 구역 바로가기">
      {allRows.length > 0 && <a href="#cd-ben">혜택</a>}
      {best && <a href="#cd-pk">피킹률</a>}
      {best && !specialPicking && !card.pickingExampleOnly && <a href="#cd-calc">내 지출 계산</a>}
      {checks.length > 0 && <a href="#cd-pay">결제별 인정</a>}
      {offers.length > 0 && <a href="#cd-ev">이벤트 {offers.length}</a>}
      {hasOrig && <a href="#cd-orig">원문·제외</a>}
    </nav>

    <AdSlot placement="detail"/>

    <section className="cd-sec" id="cd-ben">
      <h2>혜택<small>{allRows.length}</small></h2>
      {allRows.length ? <BenefitGrid rows={rows} common={common} narrow={narrow} extra={<>
          {services.map(s => <tr key={s.id}>
            <th scope="row" colSpan={narrow ? 1 : 2} className="wide">{s.title}</th>
            <td className="cd-g-val"><b>{s.benefitMode === 'discount' ? '할인' : s.benefitMode === 'paid' ? '유료' : '무료'}</b></td>
            <td className="cd-g-lim">{[s.minimumSpend ? `전월 ${won(s.minimumSpend)}` : '', s.annualLimit ? `연 ${s.annualLimit}회` : s.monthlyLimit ? `월 ${s.monthlyLimit}회` : '', s.guestCount ? `동반 ${s.guestCount}인` : ''].filter(Boolean).map(c => <span key={c}>{c}</span>)}</td>
          </tr>)}
          {valet.map(p => {
            const v = p.cards.find(x => x.catalogId === card.id);
            return <tr key={p.id}>
              <th scope="row" colSpan={narrow ? 1 : 2} className="wide">호텔 발레파킹 <a href={valetMapPath(v ? `${p.id}:${v.key}` : card.id)}>서울 {valetHotelResults(p).length}곳 →</a>
                {valet.length > 1 && <small>{p.brand} {p.tier.replace(/\s*\d+$/, '')} 발급 시</small>}</th>
              <td className="cd-g-val"><b>무료</b></td>
              <td className="cd-g-lim"><span>전월 {won(p.minimumSpend)}</span><span>{valetQuota(p)}</span></td>
            </tr>;
          })}
          {valetPending && <tr><th scope="row" colSpan={narrow ? 1 : 2} className="wide">호텔 발레파킹</th><td className="cd-g-val"><span className="mute">확인 중</span></td><td className="cd-g-lim"><span className="mute">–</span></td></tr>}
        </>}/> : <p className="cd-empty">정리된 혜택 없음 · 카드사 페이지 참고</p>}
      {allRows.length > SHOW && <button type="button" className="mc-more" onClick={() => setAllBenefits(v => !v)}>{allBenefits ? '접기' : `${allRows.length - SHOW}개 더 보기`}</button>}
    </section>

    {best && <section className="cd-sec" id="cd-pk">
      <h2>최대 피킹률</h2>
      <table className="cd-t cd-pk">
        <thead><tr><th scope="col">사용처</th><th scope="col">월 혜택</th><th scope="col">최대 피킹률</th></tr></thead>
        <tbody>{(allPicks ? picks : picks.slice(0, 4)).map((p, i) => {
          const spent = p.scenario.totalSpend ?? p.scenario.minimumEligibleSpend ?? p.scenario.monthlySpend;
          return <tr key={i} className={i === 0 ? 'best' : undefined}>
            <th scope="row"><b>{p.scenario.benefitScope ?? pickLabel(p.scenario.label)}</b>{spent ? <small>월 {won(spent)} 사용</small> : null}</th>
            <td className="cd-t-num"><span>{p.scenario.monthlyBenefit ? won(Math.round(p.scenario.monthlyBenefit)) : '–'}</span></td>
            <td className="cd-t-num"><b>{formatPicking(p.value)}%</b></td>
          </tr>;
        })}</tbody>
      </table>
      {picks.length > 4 && <button type="button" className="mc-more" onClick={() => setAllPicks(v => !v)}>{allPicks ? '접기' : `${picks.length - 4}개 더 보기`}</button>}
      <p className="cd-foot">한 달 혜택 ÷ 쓴 금액{dropped.length > 0 && ` · 제외: ${dropped.join(', ')}`}</p>
    </section>}

    {best && !specialPicking && !card.pickingExampleOnly && <Calculator picks={picks} card={card}/>}
    {best && card.pickingExampleOnly && <p className="cd-foot">{best.scenario.assumptions.join(' ')}</p>}
    {best && specialPicking && <p className="cd-foot">{best.scenario.assumptions.join(' ')}</p>}

    {checks.length > 0 && <section className="cd-sec" id="cd-pay">
      <h2>결제별 인정<small>{specialPicking ? '실적 인정 · 혜택' : '전월실적 · 혜택'}</small></h2>
      <PayGroups checks={checks}/>
      {spendFreeCard(card) && <p className="cd-foot">실적 조건이 없는 카드는 전월실적을 인정으로 표시해요</p>}
    </section>}

    {offers.length > 0 && <section className="cd-sec" id="cd-ev">
      <h2>이벤트<small>{offers.length}</small></h2>
      <table className="cd-t cd-ev">
        <tbody>{offers.slice(0, 5).map(o => <tr key={o.id} className="cd-t-has" onClick={() => { location.href = eventPath(o.id); }}>
          <th scope="row"><a href={eventPath(o.id)}><b>{nameAndValue(viewOf(o)).name}</b></a>{nameAndValue(viewOf(o)).value && <small className="cd-ev-val">{nameAndValue(viewOf(o)).value}</small>}</th>
          <td className="cd-t-num">{dday(o.endsAt) && <b>{dday(o.endsAt)}</b>}<small>{o.endsAt ? '~' + ymd(o.endsAt) : o.status === 'active' ? '상시' : ''}</small></td>
        </tr>)}</tbody>
      </table>
      {offers.length > 5 && <a className="mc-more" href={sitePath('?card=' + encodeURIComponent(card.id) + '#events')}>{offers.length - 5}건 더 보기</a>}
    </section>}

    {hasOrig && <section className="cd-sec" id="cd-orig">
      <h2>원문·제외</h2>
      {variants.length > 1 && <details className="mc-acc"><summary>다른 브랜드·디자인<small>{variants.length}</small></summary><div className="mc-variants">{variants.map(v => <a key={v.id} href={cardPath(v.id)} aria-current={v.id === card.id ? 'page' : undefined}>{v.name}<small>{v.brands.join('·')}</small></a>)}</div></details>}
      {termConds.length > 0 && <details className="mc-acc"><summary>혜택 조건</summary><dl className="cd-orig">{termConds.map((r, i) => <div key={i}><dt>{r.group ? `[${r.group}] ` : ''}{r.label}</dt>{r.lines.map((l, j) => <dd key={j}>{l}</dd>)}</div>)}</dl></details>}
      {!termTable && benefits.some(b => b.lines.length || b.cap) && <details className="mc-acc"><summary>혜택 원문</summary><dl className="cd-orig">{benefits.map((b, i) => <div key={i}><dt>{b.title}</dt>{[b.cap && b.cap !== '한도 없음' ? '한도: ' + b.cap : '', ...b.lines].filter(Boolean).map((l, j) => <dd key={j}>{l}</dd>)}</div>)}</dl></details>}
      {spendRule.length > 0 && <details className="mc-acc"><summary>전월실적 기준</summary><ul className="mc-b-lines">{spendRule.map((t, i) => <li key={i}>{t}</li>)}</ul></details>}
      {eligibility.length > 0 && <details className="mc-acc"><summary>발급 대상</summary><ul className="mc-b-lines">{eligibility.map((t, i) => <li key={i}>{t}</li>)}</ul></details>}
      {spendOut.length > 0 && <details className="mc-acc"><summary>전월실적 제외<small>{Math.min(spendOut.length, 30)}</small></summary><ul className="mc-b-lines">{spendOut.slice(0, 30).map((t, i) => <li key={i}>{t}</li>)}</ul></details>}
      {benefitOut.length > 0 && <details className="mc-acc"><summary>혜택 제외<small>{Math.min(benefitOut.length, 30)}</small></summary><ul className="mc-b-lines">{benefitOut.slice(0, 30).map((t, i) => <li key={i}>{t}</li>)}</ul></details>}
    </section>}

    <p className="cd-foot">{termTable ? <>출처 카드사 상품설명서 · {ymd(terms!.docDate)} 기준</> : <>출처 카드사 공식 · {ymd(card.verifiedAt) || '확인일 미상'}</>}</p>
    <CardShare title={title} id={card.id}/>
    <CompareDock cards={catalog.cards} events={catalog.events}/>
  </main><SiteFooter/></div>;
}
