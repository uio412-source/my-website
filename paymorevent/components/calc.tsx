"use client";
// 카드 계산기 — ⓪ 받을 혜택(components/claim.tsx, 첫 탭) ① 실전 결제 계산기(이 결제, 어느 카드가 가장 유리한가) ② 월 소비 카드 조합 추천(1~3장 배분)
// 계산은 lib/spend-engine.ts. 카드사 원문 혜택을 자동 분류한 '예상' 값이라 결과마다 근거(혜택 이름·한도·전월실적)를 함께 보여 줍니다.
import {lazy, Suspense, useCallback, useDeferredValue, useMemo, useRef, useState} from 'react';
import {ChartColumn, ChevronRight, Copy, CreditCard, FileSpreadsheet, Gift, Share2, Sparkles} from 'lucide-react';
import type {Card, Offer} from '@/lib/catalog-types';
import {ClaimView} from '@/components/claim';
import {CardArt, Chips, Empty} from '@/components/mc-ui';
import {WalletButton} from '@/components/wallet-toggle';
import {cardPath} from '@/lib/card-presentation';
import {MINE_KEY, useStoredIds} from '@/lib/my-cards';
import {won} from '@/lib/mc-text';
import {
  CATEGORIES, CATEGORY_LABEL, comboSummary, rankExcluded, rankPayment, recommendCombos,
  type CategoryMix, type Combo, type PaymentPick, type SpendCategory,
} from '@/lib/spend-engine';

// 이용내역 파일 올리기는 누를 때만 받습니다(엑셀 읽기 코드가 첫 화면에 실리지 않게).
const StatementUpload = lazy(() => import('@/components/statement-upload'));

const AMOUNTS = [10000, 30000, 50000, 100000, 200000];
const TOTALS = [1000000, 1500000, 2000000, 3000000];
const ASSUMPTIONS = ['전월실적 충족 가정', '이번 달 한도 미사용 가정', '조건부 혜택은 따로 표시', '연회비 미반영'];
const PRESETS: {id: string; label: string; shares: Partial<CategoryMix>}[] = [
  {id: 'single', label: '1인 가구', shares: {online: 22, food: 24, mart: 10, telecom: 10, transit: 9, overseas: 4, fuel: 2, giftcard: 4, other: 15}},
  {id: 'car', label: '차량 보유', shares: {online: 18, food: 16, mart: 16, telecom: 9, transit: 8, overseas: 6, fuel: 15, giftcard: 4, other: 8}},
  {id: 'online', label: '온라인 쇼핑 위주', shares: {online: 40, food: 14, mart: 12, telecom: 9, transit: 6, overseas: 6, fuel: 3, giftcard: 5, other: 5}},
];
const defaultMix = () => Object.fromEntries(CATEGORIES.map(c => [c.id, c.share])) as CategoryMix;
/** 입력칸 금액은 쉼표로 끊어 보여 줍니다(1500000 → 1,500,000) */
const commas = (digits: string) => digits ? Number(digits).toLocaleString('ko-KR') : '';
/** 1500000 → 150만원, 1234567 → 약 123만원 */
const manwon = (n: number) => `${n % 10000 ? '약 ' : ''}${Math.round(n / 10000).toLocaleString('ko-KR')}만원`;
const rateText = (value: number) => `${Number(value.toFixed(2)).toLocaleString('ko-KR')}%`;

/** 지갑에 담은 카드 + 같은 상품의 다른 브랜드·디자인 변형 */
function walletPool(cards: Card[], wallet: string[]) {
  const families = new Set(cards.filter(c => wallet.includes(c.id)).map(c => c.familyId).filter((v): v is string => !!v));
  return cards.filter(c => wallet.includes(c.id) || (!!c.familyId && families.has(c.familyId)));
}

export function CalcView({cards, events, eventsLoading, ready = true}: {cards: Card[]; events: Offer[]; eventsLoading: boolean; ready?: boolean}) {
  const [view, setView] = useState<'claim' | 'pay' | 'plan'>('claim');
  // 첫 화면용 카드 일부만 받은 상태에서 계산하면 1위가 잠깐 바뀌므로, 전체 목록이 오면 계산합니다.
  if (!ready) return <div className="cl">
    <Empty title="카드 목록을 불러오고 있어요. 잠시만 기다려 주세요."/>
  </div>;
  return <div className="cl">
    <div className="cl-tabs" role="group" aria-label="계산기 종류">
      <button type="button" aria-pressed={view === 'claim'} onClick={() => setView('claim')}><Gift aria-hidden="true"/>받을 혜택</button>
      <button type="button" aria-pressed={view === 'pay'} onClick={() => setView('pay')}><CreditCard aria-hidden="true"/>결제 계산</button>
      <button type="button" aria-pressed={view === 'plan'} onClick={() => setView('plan')}><ChartColumn aria-hidden="true"/>월 조합</button>
    </div>
    {view !== 'claim' && <p className="cl-intro">카드사 혜택을 <b>예상 금액</b>으로 계산해 가장 유리한 카드와 조합을 찾아 드려요.</p>}
    {view === 'claim' ? <ClaimView cards={cards} events={events} eventsLoading={eventsLoading}/> : view === 'pay' ? <PayCalc cards={cards}/> : <PlanCalc cards={cards}/>}
  </div>;
}

function Assumptions() {
  return <ul className="cl-assume" aria-label="계산 가정">{ASSUMPTIONS.map(a => <li key={a}>{a}</li>)}</ul>;
}

export function PayCalc({cards}: {cards: Card[]}) {
  const [amountText, setAmountText] = useState('50000');
  const [category, setCategory] = useState<SpendCategory>('food');
  const [walletOnly, setWalletOnly] = useState(false);
  const [more, setMore] = useState(5);
  const [excludedOpen, setExcludedOpen] = useState(false);
  const wallet = useStoredIds(MINE_KEY);
  const amount = Number(amountText) || 0;
  const deferredAmount = useDeferredValue(amount);
  const shownAmount = deferredAmount;
  const pending = amount !== deferredAmount;
  // 지갑에 담은 카드가 하나도 없으면 '내 지갑 카드로만'을 켜 둔 채 잠기지 않게 풉니다.
  const walletMode = walletOnly && wallet.length > 0;
  const pool = useMemo(() => walletMode ? walletPool(cards, wallet) : cards, [cards, wallet, walletMode]);
  const picks = useMemo(() => rankPayment(pool, deferredAmount, category, 40), [pool, deferredAmount, category]);
  // 전용 가맹점·시간 조건 혜택은 업종 일반 순위와 섞지 않고 따로 보여 줍니다.
  const excluded = useMemo(() => rankExcluded(pool, deferredAmount, category), [pool, deferredAmount, category]);
  const top = picks[0];
  const pickCategory = (id: SpendCategory) => { setCategory(id); setMore(5); setExcludedOpen(false); };
  const changeAmount = (value: string) => { setAmountText(value.replace(/[^\d]/g, '').slice(0, 9)); setMore(5); };
  const categoryLabel = CATEGORY_LABEL[category];
  const excludedWins = !!top && !!excluded[0] && excluded[0].benefit > top.benefit;

  return <>
    <section className="cl-panel" aria-label="결제 조건">
      <div className="cl-field">
        <span className="cl-label" id="cl-amount-label">결제 금액</span>
        <div className="cl-amount">
          <label className="cl-amount-in">
            <input inputMode="numeric" value={commas(amountText)} aria-labelledby="cl-amount-label"
              onChange={e => changeAmount(e.target.value)} placeholder="0"/>
            <span>원</span>
          </label>
          <div className="cl-quick">{AMOUNTS.map(v => <button key={v} type="button" aria-pressed={amount === v} onClick={() => { setAmountText(String(v)); setMore(5); }}>{v / 10000}만</button>)}</div>
        </div>
        {amount >= 10000 && <small className="cl-hint">{manwon(amount)}</small>}
      </div>
      <div className="cl-field">
        <span className="cl-label" id="cl-category-label">어디서 결제하나요</span>
        <Chips label="업종" items={CATEGORIES.map(c => ({value: c.id, label: c.label}))} value={category} onChange={pickCategory}/>
        <small className="cl-hint">{CATEGORIES.find(c => c.id === category)?.hint}</small>
      </div>
      <label className="mc-check cl-wallet-only">
        <input type="checkbox" checked={walletMode} disabled={!wallet.length}
          onChange={e => setWalletOnly(e.target.checked)}/>
        내 지갑 카드로만 비교{wallet.length > 0 ? ` (${wallet.length}장)` : ''}
      </label>
      {!wallet.length && <small className="cl-hint">카드 목록의 지갑 버튼으로 가진 카드를 담으면 내 카드끼리만 비교해요.</small>}
    </section>

    <p className="sr" role="status">{shownAmount > 0 && top ? `${categoryLabel} ${won(shownAmount)} 결제 기준 1위는 ${top.profile.card.familyName ?? top.profile.card.name}, 예상 혜택 ${won(top.benefit)}` : ''}</p>

    <div className={'cl-body' + (pending ? ' is-pending' : '')}>
    {amount <= 0
      ? <Empty title="결제 금액을 입력하면 카드별 예상 혜택을 계산해요."/>
      : walletMode && !wallet.length
        ? <Empty title="아직 담은 카드가 없어요." action={{label: '카드 담으러 가기', onClick: () => { location.hash = '#cards'; }}}/>
        : !picks.length
          ? <>
            <Empty title={`${categoryLabel}에서 바로 쓸 수 있는 일반 혜택 카드가 없어요.`}/>
            <ExcludedList picks={excluded} open/>
          </>
          : <section aria-label="결제 추천 결과">
            <div className="cl-best">
              <h3 className="cl-best-head"><Sparkles aria-hidden="true"/><span>{categoryLabel} {won(shownAmount)} 기준 가장 유리한 카드</span></h3>
              <PickRow pick={top} best/>
            </div>
            {excludedWins && <button type="button" className="cl-excl-anchor" onClick={() => {
              setExcludedOpen(true);
              document.getElementById('cl-specific')?.scrollIntoView({block: 'nearest', behavior: 'smooth'});
            }}>
              조건이 맞으면 더 받는 카드 {excluded.length}장 <span aria-hidden="true">↓</span>
            </button>}
            <Assumptions/>
            <ul className="cl-rows">
              {picks.slice(1, more).map(pick => <li key={pick.profile.card.id}><PickRow pick={pick} bestBenefit={top.benefit}/></li>)}
            </ul>
            {picks.length > more && <button type="button" className="mc-more" onClick={() => setMore(n => n + 10)}>더 보기 ({picks.length - more}장 남음)</button>}
            <ExcludedList picks={excluded} open={excludedOpen} onToggle={setExcludedOpen}/>
            <p className="mc-note">카드사 상품설명서의 <b>검증된 혜택 영역·월 한도·전월실적</b>으로 계산한 <b>예상</b> 값이에요. 전월실적은 카드마다 적힌 금액을 채웠다고 보고, 건당 할인 한도·1회 이용금액 한도는 상품설명서 값대로 걸었어요. 한도가 확인되지 않은 혜택, 특정 가맹점·시간대 한정 혜택, 발급 대상이 정해진 카드(학생·지역 주민·사업자 등)는 일반 비교에서 뺐습니다. 실제 적용은 카드사 기준을 확인하세요.</p>
          </section>}
    </div>
  </>;
}

/** 업종 일반 비교에서 뺀 전용 가맹점·조건부 혜택 */
function ExcludedList({picks, open = false, onToggle}: {picks: PaymentPick[]; open?: boolean; onToggle?: (open: boolean) => void}) {
  if (!picks.length) return null;
  const rows = picks.slice(0, 8);
  return <details className="cl-specific" id="cl-specific" open={open || undefined}
    onToggle={e => onToggle?.(e.currentTarget.open)}>
    <summary><span>특정 가맹점·발급 대상·조건부 혜택 {picks.length}장</span><small>조건이 맞을 때만 적용돼 순위에는 넣지 않았어요</small></summary>
    <ul className="cl-rows">
      {rows.map(pick => <li key={pick.profile.card.id}><PickRow pick={pick} muted/></li>)}
    </ul>
    {picks.length > rows.length && <p className="cl-specific-more">앞의 {rows.length}장만 보여 드려요. 업종을 바꾸거나 금액을 줄이면 더 좁혀집니다.</p>}
  </details>;
}

function PickRow({pick, best = false, bestBenefit, muted = false}: {pick: PaymentPick; best?: boolean; bestBenefit?: number; muted?: boolean}) {
  const {profile} = pick;
  const card = profile.card;
  const name = card.familyName ?? card.name;
  const gap = bestBenefit !== undefined ? bestBenefit - pick.benefit : 0;
  return <div className={'cl-row' + (best ? ' best' : '') + (muted ? ' is-muted' : '')}>
    <CardArt card={card}/>
    <div className="cl-row-t">
      <a className="cl-name" href={cardPath(card.id)}>{name}<ChevronRight aria-hidden="true"/></a>
      <small className="cl-sub">{card.issuer} · {pick.ruleLabel}</small>
    </div>
    <div className="cl-row-b">
      <b>{muted ? '조건 맞으면 ' : '약 '}{won(pick.benefit)}</b>
      <span>결제액의 {rateText(pick.rate)}</span>
      {gap > 0 && <span className="cl-gap">1위보다 −{won(gap)}</span>}
    </div>
    <div className="cl-conds">
      {pick.minimumSpend > 0 ? <span>전월 {won(pick.minimumSpend)} 채웠을 때</span> : <span>실적 조건 없음</span>}
      {pick.cap !== null && <span>월 한도 {won(Math.round(pick.cap))}</span>}
      {pick.txCap !== null && <span>건당 최대 {won(pick.txCap)}</span>}
      {pick.txSpendCap !== null && <span>1회 {won(pick.txSpendCap)} 결제분까지</span>}
      {pick.unchecked && <span className="cl-cond-tag">건당 조건 확인 필요</span>}
      {pick.condition && <span className="cl-cond-tag">{pick.condition}</span>}
    </div>
    <WalletButton id={card.id} compact/>
  </div>;
}

export function PlanCalc({cards}: {cards: Card[]}) {
  const [totalText, setTotalText] = useState('1500000');
  const [shares, setShares] = useState<CategoryMix>(defaultMix);
  const [walletOnly, setWalletOnly] = useState(false);
  const [notice, setNotice] = useState('');
  const [manual, setManual] = useState('');
  const wallet = useStoredIds(MINE_KEY);
  // 이용내역 파일로 채우기 전 값 — 파일을 모두 빼면 되돌립니다.
  const before = useRef<{totalText: string; shares: CategoryMix} | null>(null);
  const latest = useRef({totalText, shares});
  latest.current = {totalText, shares};
  const applyStatement = useCallback((monthly: number, next: CategoryMix) => {
    if (!before.current) before.current = latest.current;
    setTotalText(String(Math.min(999999999, Math.max(0, monthly))));
    setShares(next);
  }, []);
  const resetStatement = useCallback(() => {
    if (!before.current) return;
    setTotalText(before.current.totalText);
    setShares(before.current.shares);
    before.current = null;
  }, []);
  const total = Number(totalText) || 0;
  const mix = useDeferredValue(shares);
  const deferredTotal = useDeferredValue(total);
  const sum = CATEGORIES.reduce((n, c) => n + (shares[c.id] ?? 0), 0);
  const pool = useMemo(() => walletOnly ? walletPool(cards, wallet) : cards, [cards, wallet, walletOnly]);
  const result = useMemo(() => (deferredTotal > 0 && sum > 0 ? recommendCombos(pool, deferredTotal, mix) : null), [pool, deferredTotal, mix, sum]);

  const shareOf = (id: SpendCategory) => shares[id] ?? 0;
  const setShare = (id: SpendCategory, value: number) => setShares(prev => ({...prev, [id]: value}));
  const applyPreset = (patch: Partial<CategoryMix>) => setShares(() => ({...defaultMix(), ...patch}));

  const composeText = (combo: Combo) => `${comboSummary(combo, total >= 10000 ? `${Math.round(total / 10000)}만원` : `${total}원`)}\n${location.origin}${location.pathname}#calc`;
  const copy = async (text: string) => {
    setManual('');
    try {
      await navigator.clipboard.writeText(text);
      setNotice('추천 조합을 복사했어요. 카카오톡·메모에 붙여넣으세요.');
    } catch {
      setManual(text);
      setNotice('자동 복사를 사용할 수 없어요. 아래 내용을 복사하세요.');
    }
  };
  const shareCombo = async (combo: Combo) => {
    const text = composeText(combo);
    if (typeof navigator.share === 'function') {
      try { await navigator.share({title: 'Mr.Cards 월 소비 추천 조합', text}); return; } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    await copy(text);
  };

  if (!result || !result.one) {
    return <>
      <PlanPanel {...{totalText, setTotalText, shares, sum, setShare, applyPreset, walletOnly, setWalletOnly, wallet, total, applyStatement, resetStatement}}/>
      <div className="cl-body">
        <Empty title={total <= 0 ? '한 달 소비 금액을 입력해 주세요.' : walletOnly && !wallet.length ? '아직 담은 카드가 없어요.' : '이 조건의 혜택 규칙이 확인된 카드가 없어요. 비중을 조정해 보세요.'}
          action={walletOnly && !wallet.length ? {label: '카드 담으러 가기', onClick: () => { location.hash = '#cards'; }} : undefined}/>
      </div>
    </>;
  }

  const options = [result.one, result.two, result.three].filter((c): c is Combo => !!c);
  const topCombo = options.reduce((a, b) => b.benefit > a.benefit ? b : a);
  const gainVsOne = topCombo.benefit - result.one.benefit;
  const oneIsEnough = topCombo === result.one || gainVsOne < 1000;
  const best = oneIsEnough ? result.one : topCombo;
  return <>
    <PlanPanel {...{totalText, setTotalText, shares, sum, setShare, applyPreset, walletOnly, setWalletOnly, wallet, total, applyStatement, resetStatement}}/>
    <div className="cl-body">
    <p className="sr" role="status">{`월 ${won(total)} 소비 기준 추천은 ${best.cards.filter(c => c.spend >= 1).map(c => c.profile.card.familyName ?? c.profile.card.name).join(', ')}, 예상 혜택 ${won(Math.round(best.benefit))}`}</p>

    <div className="cl-sum" aria-label="장수별 예상 혜택">
      <div><span>한 장</span><b>{won(Math.round(result.one.benefit))}</b></div>
      <div className={best === result.two ? 'on' : ''}><span>두 장</span><b>{result.two ? won(Math.round(result.two.benefit)) : '–'}</b>{result.two && result.two.benefit > result.one.benefit && <small>+{won(Math.round(result.two.benefit - result.one.benefit))}</small>}</div>
      <div className={best === result.three ? 'on' : ''}><span>세 장</span><b>{result.three ? won(Math.round(result.three.benefit)) : '–'}</b>{result.three && result.three.benefit > (result.two?.benefit ?? 0) && <small>+{won(Math.round(result.three.benefit - (result.two?.benefit ?? 0)))}</small>}</div>
    </div>

    <article className="cl-combo primary">
      <header>
        <h3 className="cl-combo-t"><b>{oneIsEnough ? '한 장으로 충분해요' : `추천 조합 · ${best.cards.filter(c => c.spend >= 1).length}장`}</b>
          <small>{oneIsEnough ? '혜택 차이가 월 1,000원 미만이라 카드 하나로도 충분해요' : `한 장보다 월 ${won(Math.round(gainVsOne))} 더 받아요`}</small></h3>
        <span className="cl-combo-sum"><b>약 {won(Math.round(best.benefit))}</b><small>월 · {rateText(best.rate)}</small></span>
      </header>
      <ComboCards combo={best}/>
      <Assumptions/>
      <button type="button" className="mc-btn primary cl-share-btn" onClick={() => shareCombo(best)}><Share2 aria-hidden="true"/>이 조합 공유하기</button>
    </article>

    <div className="cl-more-results">
      {result.one !== best && <details className="cl-alt"><summary>한 장으로만 쓸 때 · {won(Math.round(result.one.benefit))}</summary><ComboBlockSimple combo={result.one}/></details>}
      {result.two && best !== result.two && <details className="cl-alt"><summary>2장 조합 · {won(Math.round(result.two.benefit))}</summary><ComboBlockSimple combo={result.two}/></details>}
      {result.three && best !== result.three && <details className="cl-alt"><summary>3장 조합 · {won(Math.round(result.three.benefit))} {result.two && result.three.benefit > result.two.benefit ? `(2장보다 +${won(Math.round(result.three.benefit - result.two.benefit))})` : ''}</summary><ComboBlockSimple combo={result.three}/></details>}
      {result.twoAlternatives.length > 0 && <details className="cl-alt"><summary>2장 조합 다른 후보 {result.twoAlternatives.length}개</summary>
        {result.twoAlternatives.map((c, i) => <ComboBlockSimple key={i} combo={c} title={`2장 조합 ${i + 2}위`}/>)}
      </details>}
    </div>

    <div className="cl-share">
      <button type="button" className="mc-btn" onClick={() => copy(composeText(best))}><Copy aria-hidden="true"/>결과 요약 복사</button>
      <p className="cd-share-status" role="status">{notice}</p>
      {manual && <textarea className="cl-manual" readOnly value={manual} aria-label="복사할 결과 요약" onFocus={e => e.currentTarget.select()}/>}
    </div>
    <p className="mc-note">월 소비를 업종 비중대로 카드에 나눠 쓸 때의 <b>예상 금액</b>이에요. 카드별 전월실적을 못 채우면 그 카드의 혜택은 0으로 봤고, 월 한도는 혜택마다 따로 적용했어요. 한도가 확인되지 않은 혜택과 특정 가맹점·시간대 한정 혜택, 발급 대상이 정해진 카드, 연회비·상품권 구매·현장할인은 계산에서 뺐고, {result.considered.toLocaleString('ko-KR')}장을 비교했어요.</p>
    </div>
  </>;
}

type PlanPanelProps = {
  totalText: string; setTotalText: (v: string) => void; shares: CategoryMix; sum: number;
  setShare: (id: SpendCategory, value: number) => void; applyPreset: (patch: Partial<CategoryMix>) => void;
  walletOnly: boolean; setWalletOnly: (v: boolean) => void; wallet: string[]; total: number;
  applyStatement: (monthly: number, shares: CategoryMix) => void; resetStatement: () => void;
};
function PlanPanel({totalText, setTotalText, shares, sum, setShare, applyPreset, walletOnly, setWalletOnly, wallet, total, applyStatement, resetStatement}: PlanPanelProps) {
  const [upload, setUpload] = useState(false);
  const [opened, setOpened] = useState(false);
  return <section className="cl-panel" aria-label="월 소비 조건">
    <div className="cl-field cl-upload">
      <button type="button" className="cl-upload-btn" aria-expanded={upload} onClick={() => { setUpload(v => !v); setOpened(true); }}>
        <FileSpreadsheet aria-hidden="true"/>
        <span><b>내 이용내역 파일로 채우기</b><small>카드사·카카오페이·토스 엑셀·CSV → 한 달 소비·업종 비중 자동 계산</small></span>
        <ChevronRight aria-hidden="true" className="cl-upload-chev"/>
      </button>
      {/* 접어도 올린 파일이 남도록 한 번 연 뒤에는 숨기기만 합니다. */}
      {opened && <div hidden={!upload}><Suspense fallback={<p className="cl-hint">불러오는 중…</p>}>
        <StatementUpload onApply={applyStatement} onReset={resetStatement}/>
      </Suspense></div>}
    </div>
    <div className="cl-field">
      <label className="cl-label" htmlFor="cl-total">한 달 카드 소비</label>
      <div className="cl-amount">
        <div className="cl-amount-in">
          <input id="cl-total" inputMode="numeric" value={commas(totalText)} aria-describedby="cl-total-format"
            onChange={e => setTotalText(e.target.value.replace(/[^\d]/g, '').slice(0, 9))} placeholder="0"/>
          <span>원</span>
        </div>
        <div className="cl-quick">{TOTALS.map(v => <button key={v} type="button" aria-pressed={total === v} onClick={() => setTotalText(String(v))}>{v / 10000}만</button>)}</div>
      </div>
      <small className="cl-hint" id="cl-total-format">{total > 0 ? manwon(total) : '예: 1,500,000'}</small>
    </div>
    <div className="cl-field">
      <div className="cl-mix-head"><span className="cl-label">어디에 쓰나요 <small>합계 {sum}%</small></span><button type="button" className="mc-link" onClick={() => applyPreset({})}>기본 비중으로</button></div>
      <div className="cl-presets">{PRESETS.map(p => <button key={p.id} type="button" onClick={() => applyPreset(p.shares)}>{p.label}</button>)}</div>
      <ul className="cl-mix">
        {CATEGORIES.map(c => <li key={c.id}>
          <label>
            <span className="cl-mix-name">{c.label}<b>{shareOfLabel(shares, sum, c.id)}%</b><small>{won(Math.round(total * (shares[c.id] ?? 0) / 100))}</small></span>
            <input type="range" min={0} max={60} step={1} value={shares[c.id] ?? 0}
              aria-label={`${c.label} 비중`} aria-valuetext={`${shares[c.id] ?? 0}%, ${won(Math.round(total * (shares[c.id] ?? 0) / 100))}`}
              onChange={e => setShare(c.id, Number(e.target.value))}/>
          </label>
        </li>)}
      </ul>
      {sum !== 100 && <small className="cl-hint">비중 합계가 {sum}%예요. 총액의 {sum}%만 나눠 계산해요.</small>}
    </div>
    <label className="mc-check cl-wallet-only">
      <input type="checkbox" checked={walletOnly} disabled={!wallet.length} onChange={e => setWalletOnly(e.target.checked)}/>
      내 지갑 카드로만 조합{wallet.length > 0 ? ` (${wallet.length}장)` : ''}
    </label>
  </section>;
}

const shareOfLabel = (shares: CategoryMix, sum: number, id: SpendCategory) => sum > 0 ? Math.round((shares[id] ?? 0) / sum * 100) : 0;

/** 조합의 카드 줄 — 이 카드로 어디에 쓰면 좋은지(혜택 큰 업종)까지 */
function ComboCards({combo}: {combo: Combo}) {
  return <ul className="cl-combo-cards">
    {combo.cards.filter(c => c.spend >= 1).map(({profile, spend, benefit, share, rows}) => {
      const card = profile.card;
      const areas = [...rows].sort((a, b) => b.benefit - a.benefit).slice(0, 2).map(r => CATEGORY_LABEL[r.category]);
      return <li key={card.id}>
        <CardArt card={card}/>
        <span className="cl-combo-t2">
          <a href={cardPath(card.id)}>{card.familyName ?? card.name}</a>
          <small>{card.issuer} · 월 {won(Math.round(spend))} ({Math.round(share * 100)}%)</small>
          {areas.length > 0 && <small className="cl-combo-area">여기에 쓰세요: {areas.join(' · ')}</small>}
        </span>
        <span className="cl-combo-b"><b>{won(Math.round(benefit))}</b></span>
      </li>;
    })}
  </ul>;
}

function ComboBlockSimple({combo, title}: {combo: Combo; title?: string}) {
  return <div className="cl-combo simple">
    <header>
      <h3 className="cl-combo-t"><b>{title ?? combo.cards.filter(c => c.spend >= 1).map(c => c.profile.card.familyName ?? c.profile.card.name).join(' + ')}</b></h3>
      <span className="cl-combo-sum"><b>{won(Math.round(combo.benefit))}</b><small>{rateText(combo.rate)}</small></span>
    </header>
    <ComboCards combo={combo}/>
  </div>;
}
