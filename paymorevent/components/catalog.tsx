"use client";
// Mr. Cards 목록 화면: 카드상품 검색 · 발급이벤트 · 카드사 이벤트 · 내 혜택
import {useDeferredValue, useEffect, useMemo, useState} from 'react';
import '@/app/event-browser.css';
import {EventPreview} from '@/components/event-preview';
import {CreditCard, Wallet} from 'lucide-react';
import {readCardSummaries, readSearchableCards} from '@/pages/data';
import type {Card, Offer} from '@/lib/catalog-types';
import {SiteHeader, SiteFooter} from '@/components/customer-shell';
import {CardArt, Chips, Empty, IssuerTile, SearchBox, Tabs, cardImage} from '@/components/mc-ui';
import {
  BENEFIT_KINDS, activeOffer, benefitKinds, bestPicking, cardFamilyKey, currentMonthOffer, dedupeOffers,
  formatPicking, groupCards, issuerGroup, offerApplies, rewardValue, visibleOffer,
} from '@/lib/catalog-model';
import {FIELDS, endBucket, viewOf} from '@/lib/event-view';
import {EventGroups} from '@/components/event-row';
import {IssuanceView} from '@/components/issuance';
import {ELIGIBILITY_THEMES, hotelTier, useFit} from '@/lib/card-themes';
import {browseThemes} from '@/lib/customer-copy';
import {cardPath} from '@/lib/card-presentation';
import {recommendScore} from '@/lib/recommend-order';
import {bundleCards, rowCount, type CardBundle} from '@/lib/card-bundles';
import {valetRules} from '@/lib/hotel-valet';
import {sitePath} from '@/lib/site-path';
import {CompareDock, CompareToggle} from '@/components/compare';
import {MineView} from '@/components/mine';
import {CalcView} from '@/components/calc';
import {WalletButton} from '@/components/wallet-toggle';
import {AdSlot} from '@/components/ad-slot';
import {badgeFor, readIssuanceBadges, type IssuanceBadge} from '@/lib/issuance-badges';
import {MINE_KEY, useStoredIds} from '@/lib/my-cards';
import {spendShort} from '@/lib/card-value';
import {cardTickerFeatures, curatedCardFeatures} from '@/lib/card-feature-ticker';
import {ISSUER_FILTERS, feeLabel, typeLabel, headlineAmount, highlights, issuerFilterLabel, koReading, RESTRICTED, searchScore, today, won} from '@/lib/mc-text';
import sources from '@/data/personal-benefit-sources.json';
import communityCardPicks from '@/data/community-card-picks.json';

const COMMUNITY_PICKS: Readonly<Record<string, {reason: string}>> = communityCardPicks;

type Tab = 'cards' | 'cashback' | 'events' | 'mine' | 'calc';
const SECTIONS: Record<Tab, {title: string; sub: string}> = {
  cards: {title: '카드상품 검색', sub: ''},
  cashback: {title: '발급이벤트', sub: ''},
  events: {title: '카드사 이벤트', sub: ''},
  mine: {title: '내 혜택', sub: ''},
  calc: {title: '카드 계산기', sub: ''},
};
const THEMES = ['무실적', 'K패스', '통신', '해외', '마일리지', '라운지', '마티나골드', '호텔 등급', '호텔 발레', '상품권 가능', '관리비', '국세', '지방세'] as const;
/** 이 필터들은 '왜 해당되는지'를 카드 줄에 한 줄로 보여 줌 (예: "혜택 O · 기본 1% 적립") */
const whyFor = (c: Card, t: string) => t === '호텔 등급' ? hotelTier(c) : (ELIGIBILITY_THEMES as readonly string[]).includes(t) ? useFit(c, t) : null;
const EXPLAINED = new Set<string>(['호텔 등급', ...ELIGIBILITY_THEMES]);
const PAGE = 30;
const PAUSE_CARD_TICKERS_KEY = 'mrcards.pause-card-tickers';

function CardFeatureTicker({features}: {features: string[]}) {
  if (!features.length) return null;
  const rolling = features.length > 1;
  const labels = features.join(' · ');
  const duration = Math.max(12, Math.min(28, Math.round(labels.length * .34)));
  const segment = (repeat: boolean) => <span className="mc-ticker-copy" data-repeat={repeat || undefined}>
    {features.map(feature => <span key={feature}>{feature}</span>)}
  </span>;
  // The scrolling copy is decorative; each feature is available in a static accessible copy.
  return <span className="mc-card-ticker" aria-hidden="true" data-rolling={rolling || undefined}>
    <span className="mc-ticker-track" style={rolling ? {animationDuration: `${duration}s`} : undefined}>
      {segment(false)}{rolling && segment(true)}
    </span>
  </span>;
}
/** 묶인 카드(같은 상품군·같은 혜택) 줄의 사실 표시: 카드 종류·연회비·전월실적이 카드마다 다르면 범위로 */
function bundleFacts(bundle: CardBundle): string[] {
  const card = bundle.card;
  const restricted = bundle.members.some(member => RESTRICTED.test(member.name));
  if (bundle.members.length === 1) {
    return [typeLabel(card.type), feeLabel(card.annualFeeMin), spendShort(card), card.discontinuedAt !== undefined ? '발급 종료' : '', restricted ? '가입 대상 제한' : ''].filter((v): v is string => !!v);
  }
  const types = [...new Set(bundle.members.map(member => typeLabel(member.type)))].join('·');
  const fees = bundle.members.map(member => member.annualFeeMin).filter((fee): fee is number => fee !== null);
  const feeText = !fees.length ? null
    : Math.min(...fees) === Math.max(...fees) ? feeLabel(Math.min(...fees))
    : `연회비 ${Math.min(...fees) === 0 ? '무료' : won(Math.min(...fees))}~${won(Math.max(...fees))}`;
  const spends = [...new Set(bundle.members.map(spendShort).filter((v): v is string => !!v))];
  const spendText = spends.length === 1 ? spends[0] : spends.length ? '전월실적 카드마다 다름' : null;
  const issuers = new Set(bundle.members.map(member => member.issuer)).size;
  return [types, feeText, spendText, issuers > 1 ? `발급사 ${issuers}곳` : '', restricted ? '가입 대상 제한' : ''].filter((v): v is string => !!v);
}
const groupOf = (issuer: string) => issuerGroup(issuer);
// 카드사 줄 칩: 카드사 타일을 붙여 혜택 칩과 구분
const ISSUER_NAME: Record<string, string> = {삼성: '삼성카드', 국민: 'KB국민카드', 신한: '신한카드', 우리: '우리카드', 하나: '하나카드', 현대: '현대카드', 롯데: '롯데카드', 농협: 'NH농협카드', BC: 'BC카드'};
const issuerItems = (groups: string[], counts?: Record<string, number>) =>
  groups.map(g => ({value: g, label: issuerFilterLabel(g), issuer: ISSUER_NAME[g], count: counts?.[g]}));

export default function Catalog({initialCards, initialEvents, eventsLoading = false}: {initialCards: Card[]; initialEvents: Offer[]; eventsLoading?: boolean}) {
  const [cards, setCards] = useState(initialCards);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const initialTab = (): Tab => { const h = location.hash.slice(1); return h === 'cashback' || h === 'events' || h === 'mine' || h === 'calc' ? h : 'cards'; };
  const [tab, setTab] = useState<Tab>(initialTab);
  const [fullCards, setFullCards] = useState(false); // 처음엔 첫 화면용 카드 일부만, 전체 목록은 뒤이어 받음
  useEffect(() => {
    let on = true;
    // 내 카드 찾기는 검색 글이 필요 없어서 카드 목록만 먼저 오면 바로 씀(검색 글은 뒤이어 붙음)
    readCardSummaries().then(d => { if (on) { setCards(c => c.length < d.length ? d : c); setFullCards(true); setLoadFailed(false); } }, () => on && setLoadFailed(true));
    if (tab !== 'calc') readSearchableCards().then(d => { if (on) { setCards(d); setFullCards(true); } }, () => on && setLoadFailed(true));
    return () => { on = false; };
  }, [attempt, tab]);
  const events = useMemo(() => dedupeOffers(initialEvents), [initialEvents]);

  useEffect(() => {
    const sync = () => setTab(initialTab());
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  const go = (t: Tab | 'ai-advisor') => {
    // AI 계산은 카탈로그 탭이 아니라 별도 페이지다. 탭으로 바꾸면 SECTIONS에 없어 빈 화면이 되므로 실제 이동한다.
    if (t === 'ai-advisor') { location.href = sitePath() + '#ai-advisor'; return; }
    if (!(t in SECTIONS)) return;
    setTab(t); history.replaceState(null, '', location.pathname + location.search + '#' + t); window.scrollTo({top: 0});
  };

  const retry = () => { setLoadFailed(false); setAttempt(a => a + 1); };
  return <div className="pm-site mc">
    <a className="pm-skip" href="#main-content">본문으로 이동</a>
    <SiteHeader current={tab} onNav={id => go(id as Tab)}/>
    <main id="main-content" className="mc-main" tabIndex={-1}>
      <div className="mc-head"><h1>{SECTIONS[tab].title}</h1>{SECTIONS[tab].sub && <p>{SECTIONS[tab].sub}</p>}</div>
      {loadFailed && tab !== 'calc' && <div className="mc-alert" role="status">전체 카드 목록을 불러오지 못했어요. <button type="button" onClick={retry}>다시 불러오기</button></div>}
      {tab === 'cards' && <CardsView cards={cards} events={events} onOpenCashback={() => go('cashback')}/>}
      {tab !== 'cards' && (eventsLoading && (tab === 'cashback' || tab === 'events')
        ? <Empty title="이벤트를 불러오고 있어요…"/>
        : tab === 'cashback' ? <CashbackView events={events}/> : tab === 'mine' ? <MineView cards={cards} events={events} eventsLoading={eventsLoading} ready={fullCards}/> : tab === 'calc' ? <CalcView cards={cards} ready={fullCards} events={events} loading={eventsLoading} failed={loadFailed} retry={retry}/> : <EventsView events={events} cards={cards}/>)}
    </main>
    <SiteFooter current={tab} onNav={id => go(id as Tab)}/>
  </div>;
}

// ======================= 카드상품 검색 =======================
function CardsView({cards, events, onOpenCashback}: {cards: Card[]; events: Offer[]; onOpenCashback: () => void}) {
  const [q, setQ] = useState('');
  const query = useDeferredValue(q);
  // 혜택 태그는 여러 개 고를 수 있음(고른 태그를 모두 만족하는 카드). 다시 누르면 해제, '전체'는 모두 해제
  const [themes, setThemes] = useState<string[]>(() => new URLSearchParams(location.search).get('valet') ? ['호텔 발레'] : []);
  const [issuer, setIssuer] = useState('all');
  const [type, setType] = useState<'all' | 'credit' | 'debit' | 'prepaid'>('all');
  const [fee, setFee] = useState('all'), [spend, setSpend] = useState('all'), [brand, setBrand] = useState('all'), [kind, setKind] = useState('all');
  const [withEvents, setWithEvents] = useState(false);
  const [mineOnly, setMineOnly] = useState(false);
  const wallet = useStoredIds(MINE_KEY);
  const [badges, setBadges] = useState<Record<string, IssuanceBadge>>({});
  useEffect(() => {
    let on = true;
    readIssuanceBadges().then(data => { if (on) setBadges(data); }, () => {});
    return () => { on = false; };
  }, []);
  const [sort, setSort] = useState('best');
  const [more, setMore] = useState(PAGE);
  const [panel, setPanel] = useState(false);
  // '외 N종 보기'로 펼친 묶음 (대표 카드 id)
  const [openBundles, setOpenBundles] = useState<string[]>([]);
  const toggleBundle = (id: string) => setOpenBundles(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const [tickersPaused, setTickersPaused] = useState(() => {
    try { return localStorage.getItem(PAUSE_CARD_TICKERS_KEY) === '1'; } catch { return false; }
  });
  const toggleTickers = () => {
    const next = !tickersPaused;
    setTickersPaused(next);
    try { localStorage.setItem(PAUSE_CARD_TICKERS_KEY, next ? '1' : '0'); } catch { /* session preference still applies */ }
  };

  // 카드마다 한 번만 계산 (검색할 때마다 다시 하지 않게)
  const live = useMemo(() => {
    const byIssuer = new Map<string, Offer[]>();
    for (const o of events) if (visibleOffer(o) && activeOffer(o)) { const g = groupOf(o.issuer); byIssuer.set(g, [...(byIssuer.get(g) ?? []), o]); }
    return byIssuer;
  }, [events]);
  const meta = useMemo(() => {
    const m = new Map<string, {themes: string[]; best: number | null; events: number; hl: string[]; rec: number; text: [string, number][]}>();
    for (const c of cards) {
      const best = bestPicking(c)?.value ?? null;
      const hl = highlights(c, 3);
      const n = (live.get(groupOf(c.issuer)) ?? []).filter(o => offerApplies(c, o)).length;
      // 추천순: 보편적으로 쓰기 좋고 피킹률이 높은 카드가 위로 (정책·가중치는 lib/recommend-order.ts)
      // 피킹률은 위에서 계산한 best(bestPicking 값)를 그대로 넘깁니다.
      const rec = recommendScore(c, {best, highlights: hl.length, events: n, hasImage: !!cardImage(c), communityPick: Object.hasOwn(COMMUNITY_PICKS, c.id)}).score;
      m.set(c.id, {
        themes: browseThemes(c), best, events: n, hl, rec,
        text: [[(c.familyName ?? c.name) + ' ' + koReading(c.familyName ?? c.name), 100], [(c.searchAliases ?? []).join(' '), 80], [c.issuer + ' ' + groupOf(c.issuer), 40],
          [c.benefits.map(b => b.title).join(' '), 30], [browseThemes(c).join(' ') + ' ' + c.brands.join(' ') + ' ' + typeLabel(c.type), 25],
          [(c.searchText ?? '') + ' ' + c.benefits.map(b => b.detail).join(' '), 8]],
      });
    }
    return m;
  }, [cards, live]);
  const brands = useMemo(() => [...new Set(cards.flatMap(c => c.brands))].filter(b => b && b !== '국내전용').sort(), [cards]);
  // 내 지갑은 같은 상품의 다른 변형(브랜드·디자인)까지 포함해 거릅니다.
  const walletKeys = useMemo(() => new Set(cards.filter(c => wallet.includes(c.id)).map(cardFamilyKey)), [cards, wallet]);
  const familyIds = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const card of cards) { const key = cardFamilyKey(card); const list = map.get(key); if (list) list.push(card.id); else map.set(key, [card.id]); }
    return map;
  }, [cards]);

  const filtered = useMemo(() => {
    const out: {c: Card; score: number}[] = [];
    // 관리비 전용 할인 > 혜택 O(기본 적립·할인) > 실적만 O
    const elig = themes.filter(t => (ELIGIBILITY_THEMES as readonly string[]).includes(t));
    const benefitFirst = (c: Card) => elig.reduce((n, t) => { const w = whyFor(c, t); return n + (!w ? 0 : w.startsWith('혜택 O · 관리비') ? 2 : w.startsWith('혜택') ? 1 : 0); }, 0);
    for (const c of cards) {
      const m = meta.get(c.id)!;
      if (issuer !== 'all' && groupOf(c.issuer) !== issuer) continue;
      if (type !== 'all' && c.type !== type) continue;
      if (fee !== 'all' && !(c.annualFeeMin !== null && c.annualFeeMin <= Number(fee))) continue;
      if (spend !== 'all' && !(c.minimumSpend !== null && c.minimumSpend <= Number(spend))) continue;
      if (brand !== 'all' && !c.brands.includes(brand)) continue;
      if (kind !== 'all' && !benefitKinds(c).includes(kind)) continue;
      if (withEvents && !m.events) continue;
      if (mineOnly && !walletKeys.has(cardFamilyKey(c)) && !wallet.includes(c.id)) continue;
      if (!themes.every(t => t === '호텔 발레' ? valetRules(c.id).length > 0 : EXPLAINED.has(t) ? whyFor(c, t) : m.themes.includes(t))) continue;
      const score = searchScore(query, m.text);
      if (!score) continue;
      out.push({c, score});
    }
    const by: Record<string, (a: {c: Card; score: number}, b: {c: Card; score: number}) => number> = {
      // 상품권·관리비 등은 혜택까지 되는 카드를 실적만 되는 카드보다 위로
      best: (a, b) => (query ? b.score - a.score : 0) || benefitFirst(b.c) - benefitFirst(a.c) || meta.get(b.c.id)!.rec - meta.get(a.c.id)!.rec || a.c.name.localeCompare(b.c.name, 'ko'),
      picking: (a, b) => (meta.get(b.c.id)!.best ?? -1) - (meta.get(a.c.id)!.best ?? -1),
      fee: (a, b) => (a.c.annualFeeMin ?? Infinity) - (b.c.annualFeeMin ?? Infinity),
      events: (a, b) => meta.get(b.c.id)!.events - meta.get(a.c.id)!.events,
      name: (a, b) => a.c.name.localeCompare(b.c.name, 'ko'),
    };
    out.sort(by[sort]);
    // 같은 카드의 브랜드·디자인 변형은 하나로
    const seen = new Set<string>();
    const rows = out.filter(({c}) => { const k = cardFamilyKey(c); if (seen.has(k)) return false; seen.add(k); return true; }).map(x => x.c);
    // 동일 상품군·동일 혜택 카드는 대표 1장으로 묶어 한 줄로 (lib/card-bundles.ts)
    return bundleCards(rows);
  }, [cards, meta, query, themes, issuer, type, fee, spend, brand, kind, withEvents, mineOnly, wallet, walletKeys, sort]);
  useEffect(() => { setMore(PAGE); setOpenBundles([]); }, [query, themes, issuer, type, fee, spend, brand, kind, withEvents, mineOnly, sort]);

  const pickTheme = (t: string) => setThemes(p => t === 'all' ? [] : p.includes(t) ? p.filter(x => x !== t) : [...p, t]);
  const advanced = [fee, spend, brand, kind].filter(v => v !== 'all').length + Number(withEvents);
  const anything = !!q || themes.length > 0 || issuer !== 'all' || type !== 'all' || advanced > 0 || mineOnly;
  const reset = () => { setQ(''); setThemes([]); setIssuer('all'); setType('all'); setFee('all'); setSpend('all'); setBrand('all'); setKind('all'); setWithEvents(false); setMineOnly(false); };
  const families = useMemo(() => rowCount(cards), [cards]);
  const visibleCards = filtered.slice(0, more);
  const hasRollingTicker = visibleCards.some(bundle => {
    const m = meta.get(bundle.card.id)!;
    return cardTickerFeatures(bundle.card.id, m.best, m.hl).length > 1;
  });

  return <>
    <SearchBox value={q} onChange={setQ} placeholder="카드명·혜택 검색 (예: 스타벅스, ㅅㅎ)"/>
    <div className="mc-filters">
      <Chips label="혜택" multi items={[{value: 'all', label: '전체'}, ...THEMES.map(t => ({value: t, label: t}))]} value={themes.length ? themes : ['all']} onChange={pickTheme}/>
      <Chips label="카드사" issuers items={[{value: 'all', label: '전체'}, ...issuerItems(ISSUER_FILTERS)]} value={issuer} onChange={setIssuer}/>
    </div>
    <div className="mc-bar">
      <Tabs label="카드 종류" items={[{value: 'all', label: '전체'}, {value: 'credit', label: '신용'}, {value: 'debit', label: '체크'}, {value: 'prepaid', label: '선불'}]} value={type} onChange={setType}/>
      <button type="button" className="mc-btn" aria-expanded={panel} onClick={() => setPanel(p => !p)}>필터{advanced > 0 && <b>{advanced}</b>}</button>
      <button type="button" className="mc-btn mc-mine-btn" aria-pressed={mineOnly} onClick={() => setMineOnly(v => !v)}><Wallet aria-hidden="true"/>내 지갑 카드만{wallet.length > 0 ? ` (${wallet.length})` : ''}</button>
      {anything && <button type="button" className="mc-link" onClick={reset}>초기화</button>}
    </div>
    {panel && <div className="mc-panel">
      <Field label="연회비" value={fee} set={setFee} options={[['all', '전체'], ['0', '없음'], ['20000', '2만원 이하'], ['50000', '5만원 이하'], ['100000', '10만원 이하']]}/>
      <Field label="전월실적" value={spend} set={setSpend} options={[['all', '전체'], ['0', '무실적'], ['300000', '30만원 이하'], ['500000', '50만원 이하']]}/>
      <Field label="혜택 방식" value={kind} set={setKind} options={[['all', '전체'], ...BENEFIT_KINDS.map(k => [k, k] as [string, string])]}/>
      <Field label="브랜드" value={brand} set={setBrand} options={[['all', '전체'], ...brands.map(b => [b, b] as [string, string])]}/>
      <label className="mc-check"><input type="checkbox" checked={withEvents} onChange={e => setWithEvents(e.target.checked)}/>진행 중 이벤트 있는 카드만</label>
    </div>}
    {themes.includes('호텔 발레') && <p className="mc-note">서울 호텔별로 어떤 카드가 되는지는 <a href={sitePath('../hotels/valet.html')}>Mr. Hotel & Travel 발레파킹 지도</a>에서 볼 수 있어요.</p>}

    <div className="mc-listhead">
      <span className="mc-count">{filtered.length.toLocaleString('ko-KR')}<small>/{families.toLocaleString('ko-KR')}종</small></span>
      <div className="mc-list-tools">
        {hasRollingTicker && <button type="button" className="mc-ticker-toggle" aria-label="카드 특징 자막 일시정지" aria-pressed={tickersPaused} title={tickersPaused ? '카드 특징 자막 재생' : '카드 특징 자막 일시정지'} onClick={toggleTickers}>
          {tickersPaused ? <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16"><path d="M5 3.5 12 8l-7 4.5z" fill="currentColor"/></svg>
            : <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16"><path d="M6 4v8m4-8v8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>}
        </button>}
        <select className="mc-select" aria-label="정렬" value={sort} onChange={e => setSort(e.target.value)}>
          <option value="best">{q ? '검색 정확도순' : '추천순'}</option><option value="picking">최대 피킹률 높은순</option>
          <option value="fee">연회비 낮은순</option><option value="events">이벤트 많은순</option><option value="name">이름순</option>
        </select>
      </div>
    </div>
    <AdSlot placement="list"/>
    {filtered.length ? <div className="mc-rows" data-tickers-paused={tickersPaused || undefined}>{visibleCards.map(bundle => {
      const c = bundle.card;
      const m = meta.get(c.id)!;
      const others = bundle.members.slice(1);
      const open = others.length > 0 && openBundles.includes(c.id);
      const panelId = `mc-bundle-${c.id}`;
      const recommendation = c.discontinuedAt === undefined && Object.hasOwn(COMMUNITY_PICKS, c.id) ? COMMUNITY_PICKS[c.id] : undefined;
      const ticker = cardTickerFeatures(c.id, m.best, m.hl);
      const curated = curatedCardFeatures(c.id);
      // 발급 지원금은 묶인 카드 중 가장 큰 금액(그 카드로 발급할 수 있는 금액)
      const badge = badgeFor(badges, bundle.members.flatMap(member => familyIds.get(cardFamilyKey(member)) ?? [member.id]));
      const facts = bundleFacts(bundle);
      const why = [...new Set(themes.filter(t => EXPLAINED.has(t)).map(t => whyFor(c, t)).filter((w): w is string => !!w))];
      // 묶인 카드는 카드마다 피킹률이 다를 수 있어 범위로 보여 줌
      const picks = bundle.members.map(member => meta.get(member.id)!.best).filter((v): v is number => v !== null);
      const pickMin = picks.length ? Math.min(...picks) : null;
      const pickMax = picks.length ? Math.max(...picks) : null;
      // 줄 전체가 링크(이름의 ::after가 줄을 덮음)이고, 묶음 펼치기·비교 버튼만 따로 눌림
      const row = <div className="mc-row mc-cardrow">
        <CardArt card={c}/>
        <span className="mc-body">
          <span className="mc-card-kicker"><span className="mc-issuer">{c.issuer}</span><CardFeatureTicker features={ticker}/></span>
          <a className="mc-name mc-stretch" href={cardPath(c.id)}>{c.familyName ?? c.name}{recommendation && <> <span className="mc-community-pick" title={`커뮤니티 추천 · ${recommendation.reason}`} aria-label={`커뮤니티 추천카드: ${recommendation.reason}`}>추천카드</span></>}</a>
          <span className="mc-facts">{facts.join(' · ')}</span>
          {why.map(w => <span key={w} className="mc-why">{w}</span>)}
          {curated.length > 0 && <span className="mc-ticker-transcript">주요 특징: {curated.join(' · ')}</span>}
          {m.hl.length > 0 && <span className="mc-hl">{m.hl.map(h => <i key={h}>{h}</i>)}</span>}
          {others.length > 0 && <button type="button" className="mc-bundle-btn" aria-expanded={open} aria-controls={panelId} onClick={() => toggleBundle(c.id)}>
            같은 혜택 {bundle.members.length}종 <small>{open ? '접기' : '펼쳐 보기'}</small>
          </button>}
          {badge && <button type="button" className="mc-issline" title={`${badge.source} · ${badge.spendCondition ?? '조건 확인'} — 발급이벤트에서 비교`} onClick={onOpenCashback}>
            발급 지원금 최대 {won(badge.amount)}<small>{badge.source}</small>
          </button>}
        </span>
        <span className="mc-side">
          {pickMax !== null && <span className="mc-pick"><small>최대 피킹률</small>{pickMin === pickMax ? `${formatPicking(pickMax)}%` : `${formatPicking(pickMin!)}~${formatPicking(pickMax)}%`}</span>}
          {m.events > 0 && <span className="mc-pill">이벤트 {m.events}</span>}
          <WalletButton id={c.id} compact/>
          <CompareToggle id={c.id} compact/>
        </span>
      </div>;
      return <div key={c.id} className="mc-entry">{row}
        {open && <ul className="mc-bundle-list" id={panelId}>
          {others.map(member => {
            const mm = meta.get(member.id)!;
            const memberFacts = [member.issuer, typeLabel(member.type), feeLabel(member.annualFeeMin), spendShort(member), member.discontinuedAt !== undefined ? '발급 종료' : '', RESTRICTED.test(member.name) ? '가입 대상 제한' : ''].filter((v): v is string => !!v);
            return <li key={member.id}>
              <span className="mc-body">
                <a className="mc-name" href={cardPath(member.id)}>{member.familyName ?? member.name}</a>
                <span className="mc-facts">{memberFacts.join(' · ')}</span>
              </span>
              <span className="mc-side">
                {mm.best !== null && <span className="mc-pick"><small>최대 피킹률</small>{formatPicking(mm.best)}%</span>}
                <WalletButton id={member.id} compact/>
                <CompareToggle id={member.id} compact/>
              </span>
            </li>;
          })}
        </ul>}
      </div>;
    })}</div> : <Empty title="조건에 맞는 카드가 없어요. 조건을 줄여 보세요." action={{label: '전체 카드 보기', onClick: reset}}/>}
    {filtered.length > more && <button type="button" className="mc-more" onClick={() => setMore(n => n + PAGE)}>더 보기 ({(filtered.length - more).toLocaleString('ko-KR')}개 남음)</button>}
    <CompareDock cards={cards} events={events}/>
    {visibleCards.some(bundle => bundle.members.length > 1) && <p className="mc-note">같은 상품군에서 혜택까지 같은 카드는 한 줄로 묶었어요. '같은 혜택 N종 펼쳐 보기'를 누르면 카드 종류·발급사만 다른 카드를 볼 수 있어요.</p>}
    <p className="mc-note">둘째 달 피킹률 = 월 혜택 ÷ 총결제액 × 100. 실적에서 빠지는 혜택 결제는 실적 충족액에 더합니다.</p>
  </>;
}

function Field({label, value, set, options}: {label: string; value: string; set: (v: string) => void; options: [string, string][]}) {
  return <label className="mc-field"><span>{label}</span><select value={value} onChange={e => set(e.target.value)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>;
}

// ======================= 발급이벤트 =======================
// ① 발급 지원금 비교: 네이버페이·카카오페이·아정당·뽐뿌에서 모은 발급 이벤트 표(내 카드사 상태로 참여 가능 판정)
// ② 카드사 발급 캐시백: 카드사 공지에서 모은 신규 발급 캐시백 목록
function CashbackView({events}: {events: Offer[]}) {
  const [view, setView] = useState<'issuance' | 'offers'>('issuance');
  const [q, setQ] = useState('');
  const [issuer, setIssuer] = useState('all');
  const [channel, setChannel] = useState('all');
  const [sort, setSort] = useState('amount');
  const base = useMemo(() => events.filter(o => o.kind === 'cashback' && visibleOffer(o) && activeOffer(o)), [events]);
  const channels = useMemo(() => [...new Set(base.map(o => o.channel ?? '카드사 공식'))], [base]);
  const list = useMemo(() => base
    .filter(o => (issuer === 'all' || groupOf(o.issuer) === issuer) && (channel === 'all' || (o.channel ?? '카드사 공식') === channel))
    .map(o => ({o, amount: headlineAmount(o, rewardValue(o)), score: searchScore(q, [[o.title, 100], [o.issuer + ' ' + (o.cardNames ?? []).join(' '), 50], [o.benefitText + ' ' + o.description + ' ' + (o.channel ?? ''), 20], [o.requirements.join(' '), 5]])}))
    .filter(x => x.score)
    .sort((a, b) => sort === 'amount' ? b.amount - a.amount : (a.o.endsAt ?? '9').localeCompare(b.o.endsAt ?? '9')), [base, q, issuer, channel, sort]);
  const counts = useMemo(() => base.reduce((m, o) => { const g = groupOf(o.issuer); m[g] = (m[g] ?? 0) + 1; return m; }, {} as Record<string, number>), [base]);
  return <>
    <div className="mc-bar">
      <Tabs label="발급 이벤트 보기" items={[{value: 'issuance', label: '발급 지원금 비교'}, {value: 'offers', label: '카드사 캐시백', count: base.length}]} value={view} onChange={v => setView(v as 'issuance' | 'offers')}/>
    </div>
    {view === 'issuance' ? <IssuanceView/> : <>
      <SearchBox value={q} onChange={setQ} placeholder="카드·카드사 검색"/>
      <div className="mc-filters">
        <Chips label="카드사" issuers items={[{value: 'all', label: '전체', count: base.length}, ...issuerItems(ISSUER_FILTERS.filter(g => counts[g]), counts)]} value={issuer} onChange={setIssuer}/>
        {channels.length > 1 && <Chips label="채널" items={[{value: 'all', label: '전체'}, ...channels.map(c => ({value: c, label: c}))]} value={channel} onChange={setChannel}/>}
      </div>
      <div className="mc-bar">
        <span className="mc-count">{list.length}<small>건</small></span>
        <select className="mc-select" aria-label="정렬" value={sort} onChange={e => setSort(e.target.value)}><option value="amount">혜택 큰 순</option><option value="end">마감 임박순</option></select>
      </div>
      {list.length ? <EventGroups list={list.map(x => x.o)} grouped={false} amountOf={o => list.find(x => x.o === o)?.amount || null}/>
        : <Empty title="지금 진행 중인 발급 이벤트가 없어요."/>}
      <p className="mc-note">금액은 공지의 최대치예요. 조건은 이벤트를 눌러 확인하세요.</p>
    </>}
  </>;
}

// ======================= 카드사 이벤트 =======================
function EventsView({events, cards}: {events: Offer[]; cards: Card[]}) {
  const [q, setQ] = useState('');
  const query = useDeferredValue(q);
  const [field, setField] = useState('all');
  const [issuer, setIssuer] = useState('all');
  const [soon, setSoon] = useState(false);
  const [sort, setSort] = useState('end');
  const [more, setMore] = useState(PAGE);
  // 내 카드로 찾기: 이름을 치면 후보가 뜨고, 고르면 그 카드에 해당하는 이벤트만
  const [mine, setMine] = useState<Card | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [showMine, setShowMine] = useState(false);
  const [mq, setMq] = useState('');
  useEffect(() => {
    const id = new URLSearchParams(location.search).get('card');
    if (id && cards.length && !mine) setMine(cards.find(c => c.id === id) ?? null);
  }, [cards]);
  const suggestions = useMemo(() => mq.trim()
    ? groupCards(cards).map(g => ({c: g.card, s: searchScore(mq, [[g.card.familyName ?? g.card.name, 100], [g.card.issuer + ' ' + (g.card.searchAliases ?? []).join(' '), 40]])}))
      .filter(x => x.s).sort((a, b) => b.s - a.s).slice(0, 8).map(x => x.c) : [], [cards, mq]);
  const mineFamily = useMemo(() => mine ? cards.filter(c => cardFamilyKey(c) === cardFamilyKey(mine)) : [], [cards, mine]);

  const base = useMemo(() => events.filter(o => o.kind === 'card' && visibleOffer(o) && currentMonthOffer(o)), [events]);
  const now = today();
  // 혜택 큰 순: 금액(원) 있는 것 → 비율(%) → 나머지. 금액과 %는 서로 비교하지 않음
  const val = (o: Offer) => { const v = viewOf(o).value; return !v ? 0 : v.won ? 2e9 + v.won : v.pct ? 1e9 + v.pct : 1; };
  const list = useMemo(() => {
    const seen = new Set<string>();
    return base
      .filter(o => { const v = viewOf(o); return (field === 'all' || v.field === field) && (issuer === 'all' || groupOf(o.issuer) === issuer) &&
        (!soon || (!!o.endsAt && (Date.parse(o.endsAt) - Date.parse(now)) / 864e5 <= 7)) && (!mine || mineFamily.some(c => offerApplies(c, o))); })
      .map(o => { const v = viewOf(o); return {o, score: searchScore(query, [[v.title, 100], [(v.merchant ?? '') + ' ' + o.issuer + ' ' + groupOf(o.issuer) + ' ' + (o.cardNames ?? []).join(' '), 60], [v.field + ' ' + (v.value?.text ?? '') + ' ' + (o.channel ?? '') + (v.entry ? ' 응모' : ''), 30], [o.benefitText + ' ' + o.description, 10]])}; })
      .filter(x => x.score)
      // 카드사가 같은 행사를 두 번 올린 경우(같은 제목·마감일) 하나만
      .filter(({o}) => {
        const key = [o.issuer, viewOf(o).title, o.endsAt].join('|');
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => (query ? b.score - a.score : 0) ||
        (sort === 'new' ? (b.o.startsAt ?? '').localeCompare(a.o.startsAt ?? '') : sort === 'amount' ? val(b.o) - val(a.o) : (a.o.endsAt ?? '9').localeCompare(b.o.endsAt ?? '9') || val(b.o) - val(a.o)))
      .map(x => x.o);
  }, [base, query, field, issuer, soon, mine, mineFamily, sort, now]);
  useEffect(() => { setMore(PAGE); setOpenId(null); }, [query, field, issuer, soon, mine, sort]);
  const fieldCount = useMemo(() => base.reduce((m, o) => { const f = viewOf(o).field; m[f] = (m[f] ?? 0) + 1; return m; }, {} as Record<string, number>), [base]);
  const issCount = useMemo(() => base.reduce((m, o) => { const g = groupOf(o.issuer); m[g] = (m[g] ?? 0) + 1; return m; }, {} as Record<string, number>), [base]);
  const grouped = sort === 'end' && !query;
  const bucketCount = useMemo(() => grouped ? list.reduce((m, o) => { const b = endBucket(o.endsAt, now, o.status === 'active'); m[b] = (m[b] ?? 0) + 1; return m; }, {} as Record<string, number>) : undefined, [list, grouped, now]);
  const pickMine = (c: Card | null) => {
    setMine(c); setMq(''); setShowMine(false);
    const u = new URL(location.href); c ? u.searchParams.set('card', c.id) : u.searchParams.delete('card');
    history.replaceState(null, '', u.pathname + u.search + u.hash);
  };
  const filtered = q || field !== 'all' || issuer !== 'all' || soon || mine;
  const reset = () => { setQ(''); setField('all'); setIssuer('all'); setSoon(false); pickMine(null); };

  return <div className="ep-browser">
    <div className="ep-tools">
      <SearchBox value={q} onChange={setQ} placeholder="가맹점, 카드사, 혜택 검색"/>
      <select className="mc-select" aria-label="카드사" value={issuer} onChange={e => setIssuer(e.target.value)}>
        <option value="all">카드사 전체</option>
        {ISSUER_FILTERS.filter(g => issCount[g]).map(g => <option key={g} value={g}>{issuerFilterLabel(g)}</option>)}
      </select>
      <select className="mc-select" aria-label="분야" value={field} onChange={e => setField(e.target.value)}>
        <option value="all">분야 전체</option>
        {FIELDS.filter(f => fieldCount[f]).map(f => <option key={f} value={f}>{f}</option>)}
      </select>
      <button type="button" aria-controls="ep-mine" aria-expanded={showMine || !!mine} onClick={() => {
        if (mine) pickMine(null);
        else { setShowMine(!showMine); setMq(''); }
      }}><CreditCard size={16}/>내 카드{mine && ' ×'}</button>
    </div>
    <div className="mc-mine" id="ep-mine" hidden={!mine && !showMine}>
      {mine
        ? <div className="mc-mine-on"><span>내 카드</span><b>{mine.familyName ?? mine.name}</b><small>{mine.issuer}</small><button type="button" className="mc-link" onClick={() => pickMine(null)}>해제</button></div>
        : showMine && <div className="mc-mine-q" onKeyDown={e => { if (e.key === 'Escape') { setShowMine(false); setMq(''); } }}>
          <input autoFocus value={mq} onChange={e => setMq(e.target.value)} placeholder="카드 이름 입력" aria-label="내 카드 이름"/>
          {mq.trim() && !suggestions.length && <p className="mc-note">일치하는 카드가 없어요.</p>}
          {suggestions.length > 0 && <ul className="mc-suggest">{suggestions.map(c => <li key={c.id}><button type="button" onClick={() => pickMine(c)}><IssuerTile issuer={c.issuer} size="sm"/>{c.familyName ?? c.name}<small>{typeLabel(c.type)}</small></button></li>)}</ul>}
        </div>}
    </div>
    <div className="ep-bar">
      <span aria-live="polite">{list.length}건</span>
      {filtered && <button type="button" className="mc-link" onClick={reset}>초기화</button>}
      <label className="mc-check"><input type="checkbox" checked={soon} onChange={e => setSoon(e.target.checked)}/>7일 안 마감</label>
      <select className="mc-select" aria-label="정렬" value={sort} onChange={e => setSort(e.target.value)}><option value="end">마감 임박순</option><option value="amount">혜택 큰 순</option><option value="new">새로 시작한 순</option></select>
    </div>
    {list.length ? <EventGroups list={list.slice(0, more)} grouped={grouped} counts={bucketCount}
      renderRow={o => <EventPreview key={o.id} o={o} open={openId === o.id} onToggle={() => setOpenId(openId === o.id ? null : o.id)}/>}/>
      : <Empty title={mine ? '이 카드로 참여할 수 있는 이벤트가 없어요.' : '조건에 맞는 이벤트가 없어요.'} action={{label: '조건 초기화', onClick: reset}}/>}
    {list.length > more && <button type="button" className="mc-more" onClick={() => setMore(n => n + PAGE)}>더 보기 ({list.length - more}건 남음)</button>}
    <p className="mc-note">표시된 최대 혜택은 참여 조건에 따라 달라질 수 있어요.</p>
    <details className="mc-links">
      <summary>카드사 앱의 내 맞춤 혜택 바로가기</summary>
      <div>{sources.filter(s => issuer === 'all' || groupOf(s.issuer) === issuer).map(s => <a key={s.issuer} href={s.url} target="_blank" rel="noopener noreferrer"><IssuerTile issuer={s.issuer} size="sm"/>{s.label} ↗</a>)}</div>
    </details>
  </div>;
}
