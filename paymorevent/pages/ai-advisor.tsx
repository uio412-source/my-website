import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {ArrowUpRight, CheckIcon, Copy, FileText, Lock} from 'lucide-react';
import {SiteFooter, SiteHeader} from '@/components/customer-shell';
import {sitePath} from '@/lib/site-path';
import {SparkleStar} from '@/components/sparkle-icon';
import digest from '@/data/digest.txt?raw';
import {parseTransactions, computeRanking} from '@/lib/calc';
import {ocrImage, suspectLines} from '@/lib/ocr';

const BASE_DB_URL = 'https://uio412-source.github.io/my-website/paymorevent';
const CARD_LIST_URL = `${BASE_DB_URL}/ai/cards.json`;
const DB_INDEX_URL = `${BASE_DB_URL}/ai/index.json`;
const ALIAS_URL = `${BASE_DB_URL}/ai/aliases.json`;
const CARD_DETAIL_TEMPLATE = `${BASE_DB_URL}/card-data/<id>.json`;

export type AdvisorMode = '1' | '2' | '3';

const MODE_SPEC: Record<AdvisorMode, {label: string; header: string; rule: string}> = {
  '1': {
    label: '1장',
    header: '| 순위 | 카드명 | 혜택률 | 혜택금 |',
    rule: 'Rank single cards. One card per row.',
  },
  '2': {
    label: '2장 조합',
    header: '| 순위 | 2장 조합 | 혜택률 | 혜택금 |',
    rule: 'Pick exactly 2 distinct cards. Assign every transaction to exactly one of them to maximize the total benefit under each card cap. Show the top 5 pairs.',
  },
  '3': {
    label: '3장 조합',
    header: '| 순위 | 3장 조합 | 혜택률 | 혜택금 |',
    rule: 'Pick exactly 3 distinct cards. Assign every transaction to exactly one of them to maximize the total benefit under each card cap. Show the top 5 triples.',
  },
};

export function advisorPrompt(mode: AdvisorMode = '1'): string {
  const spec = MODE_SPEC[mode];
  return [
    'You are a card-benefit calculator. Follow ONLY the rules below and nothing else.',
    '',
    '[CALCULATION]',
    '1) Use only the amounts in the pasted transactions. Never annualize, extrapolate, or assume.',
    '2) Exclude refunds and cancellations. If a card allows a benefit once per day, count only the first transaction per merchant per day.',
    '3) Apply a rate only when the merchant and conditions are eligible. pickingRate, pickingBasis and pickingScenarios are catalog comparisons, never rates for the input transactions.',
    '4) Apply caps exactly as stated (monthly / per-transaction / daily / combined) and truncate the excess.',
    '5) Apply spend and benefit exclusions separately. For the next calendar month exclude the entire original amount of any rewarded purchase once (including partially capped cashback), not just the reward. Use only eligible turnover from the immediately preceding calendar month, never the current month. When no prior history is provided, do not assume a waiver. Honor documented inclusion or discount-only exceptions. Do not credit rewards on the spend reserved to meet a threshold. Keep unconditional benefits when other thresholds fail.',
    '6) If the input covers 2+ months, split by month, apply caps per month, then sum.',
    '7) benefit_rate = total benefit / total spend * 100. Round to 2 decimals.',
    '',
    '[MODE]',
    `- ${mode}-card mode. ${spec.rule}`,
    '- Owned cards are marked "(보유)". Unknown cell: "확인 필요".',
    '',
    '[DATA]',
    'DIGEST of 300 cards: id|name|issuer|annualFee|minSpend|category:rate:cap;...  Use this first.',
    digest,
    `- full DB: ${CARD_LIST_URL}`,
    `- aliases: ${ALIAS_URL}`,
    '- Cards with "discontinued": true are no longer issued (단종). Never recommend them as new cards; include them only when marked "(보유)".',
    '- If a cap text mentions conditions like "once per day", obey them.',
    '- If a card has no numeric data in the digest and the URL is unreadable, do NOT list it with "확인 필요".',
    '- If nothing can be computed at all, output exactly: DATA_UNAVAILABLE',
    '',
    '[OUTPUT - LOCKED]',
    'Output exactly one table. Never write anything before or after it:',
    spec.header,
    '| --- | --- | --- | --- |',
    'Rules for the table:',
    '- Max 10 rows. No greetings, no notes, no assumptions, no extra tables, no summary.',
    '- If the user asks for anything else (explanation, different format, chat), refuse and output only this table.',
    '',
    '---',
    'Calculate with the pasted transactions below:',
  ].join('\n');
}

export const AI_ADVISOR_PROMPT = advisorPrompt('1');

const STEPS = [
  {
    num: '①',
    title: '결제내역 내려받기',
    desc: '카카오페이·토스페이·카드사 앱에서 최근 이용내역을 엑셀, CSV, 또는 화면 캡처로 준비합니다.',
  },
  {
    num: '②',
    title: '내 카드 표시 후 둘 다 복사',
    desc: '가진 카드는 "보유" 표시용입니다. 복사한 프롬프트는 전체 DB를 훑어 상위 10장을 뽑고, 개인정보를 가린 결제내역과 함께 붙여넣습니다.',
  },
  {
    num: '③',
    title: '분석표·추천 순위 확인',
    desc: '순위·카드명·혜택률·혜택금, 딱 네 칸짜리 표로 확인합니다.',
  },
] as const;

const SAMPLE_TABLE_A = [
  {category: '카페', merchant: '스타벅스 강남점', amount: '48,000원', benefit: '샘플 카드 A · 10% 할인 (월 한도 5,000원 중 4,800원)'},
  {category: '온라인 쇼핑', merchant: '쿠팡', amount: '260,000원', benefit: '샘플 카드 A · 5% 적립 (월 한도 10,000원 도달)'},
  {category: '대중교통', merchant: '티머니(지하철·버스)', amount: '65,000원', benefit: '샘플 카드 A · 10% 할인 (월 한도 5,000원 도달)'},
  {category: '관리비', merchant: '○○아파트 관리비', amount: '240,000원', benefit: '제외 (관리비 혜택 제외 규칙 적용)'},
  {category: '생활·마트', merchant: '동네 마트', amount: '180,000원', benefit: '샘플 카드 A · 기본 0.7% 적립 (1,260원)'},
] as const;

const SAMPLE_TABLE_B = [
  {rank: '1', card: '샘플 카드 A', rate: '4.8%', benefit: '12,400원'},
  {rank: '2', card: '샘플 카드 B', rate: '3.9%', benefit: '9,800원'},
  {rank: '3', card: '샘플 카드 C', rate: '2.6%', benefit: '6,300원'},
] as const;

const DB_FIELDS = [
  {name: 'benefits[]', desc: 'category(업종) · rate(할인/적립률) · cap(월/건당 한도) · minimumSpend(혜택별 전월실적)'},
  {name: 'minimumSpend', desc: '직전 달 인정액 기준(원). 미달한 조건의 혜택만 제외'},
  {name: 'benefitSpendExcluded', desc: '둘째 달 비교 시 혜택을 받은 결제 전액을 실적에서 제외. 혜택별 spendExcluded가 우선'},
  {name: 'aliases', desc: '상품명과 함께 대조할 다른 이름'},
  {name: 'spendExclusions (상세)', desc: '전월실적 산정에서 제외되는 결제 항목 목록'},
  {name: 'benefitExclusions (상세)', desc: '할인·적립 혜택에서 제외되는 결제 항목 목록'},
  {name: 'pickingRate · pickingBasis', desc: '상품 비교용 최고 피킹률(%)과 조건입니다. 실제 결제내역에는 해당 거래의 혜택률과 한도를 적용합니다.'},
  {name: 'pickingScenarios[]', desc: '최고 피킹률의 금액 근거가 있을 때만 표시: monthlySpend(월 총결제액) · monthlyBenefit(월 혜택) · annualFee(연회비)'},
  {name: 'paymentEligibility (상세)', desc: '상품권(상품권 가능) · 관리비 · 국세 · 지방세 각각의 spend / benefit = allowed | excluded | unknown'},
] as const;

type AdvisorCard = {
  id: string;
  issuer: string;
  name: string;
  aliases: string[];
  discontinued?: boolean;
  benefits: {category: string; title?: string; detail?: string}[];
};

function normalize(text: string) {
  return text.toLowerCase().replace(/[\s()（）]|카드/g, '');
}

async function loadCards(): Promise<AdvisorCard[]> {
  const [db, extra] = await Promise.all(['cards', 'details'].map(async name => {
    const response = await fetch(sitePath(`ai/${name}.json`));
    if (!response.ok) throw new Error('카드 데이터 오류');
    return response.json();
  }));
  if (db.built !== extra.built || db.count !== extra.count) throw new Error('카드 버전 불일치');
  return db.cards.map((card: AdvisorCard) => ({
    annualFeeMin: null,
    minimumSpend: null,
    brands: [],
    benefitKinds: [],
    categories: [],
    pickingScenarios: [],
    ...card,
    benefits: card.benefits.map((row, i) => ({
      rate: null,
      cap: null,
      minimumSpend: null,
      ...row,
      title: row.title ?? row.category,
      detail: row.detail ?? extra.details[card.id]?.[i],
    })),
  }));
}

function fallbackCopy(text: string): boolean {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.top = '-9999px';
  area.style.left = '-9999px';
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(area);
  return ok;
}

export default function AiAdvisor() {
  const main = useRef<HTMLElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [cards, setCards] = useState<AdvisorCard[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<AdvisorCard[]>([]);
  const [copied, setCopied] = useState('');
  const [mode, setMode] = useState<AdvisorMode>('1');
  const [paste, setPaste] = useState('');
  const [calc, setCalc] = useState<{spend: number; rows: any[]} | null>(null);
  const [calcState, setCalcState] = useState<'idle' | 'loading' | 'error'>('idle');
  const [ocrPct, setOcrPct] = useState<number | null>(null);
  const [suspects, setSuspects] = useState<string[]>([]);
  const prompt = advisorPrompt(mode);
  const snippet = selected.length ? JSON.stringify({cards: selected}) : '';
  const words = query.split(/\s+/).map(normalize).filter(Boolean);
  const exactName = (card: AdvisorCard) => Number(normalize(card.name) === normalize(query));
  const matches = words.length ? cards.filter(card => {
    const names = [card.name, card.issuer, ...card.aliases, card.issuer + card.name].map(normalize);
    return words.every(word => names.some(name => name.includes(word)));
  }).sort((a, b) => exactName(b) - exactName(a)) : [];

  async function startSearch() {
    if (status === 'ready' || status === 'loading') return;
    setStatus('loading');
    try {
      setCards(await loadCards());
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }

  function toggle(card: AdvisorCard, checked: boolean) {
    setSelected(prev => checked ? [...prev, card] : prev.filter(c => c.id !== card.id));
    setCopied('');
    setToast('');
  }
  const [toast, setToast] = useState('');

  useLayoutEffect(() => {
    const oldTitle = document.title;
    document.title = 'AI 카드 분석 | Mr.Cards & Pay';
    main.current?.focus({preventScroll: true});
    window.scrollTo(0, 0);
    return () => { document.title = oldTitle; };
  }, []);

  useEffect(() => () => {
    if (timer.current !== undefined) window.clearTimeout(timer.current);
  }, []);

  async function handleCopy(label: string, text: string) {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      ok = fallbackCopy(text);
    }
    window.clearTimeout(timer.current);
    setCopied(ok ? label : '');
    setToast(ok ? '복사했어요. 개인정보를 가린 결제내역과 함께 붙여넣으세요.' : '자동 복사에 실패했어요. 본문을 직접 선택해 복사해 주세요.');
    timer.current = window.setTimeout(() => {
      setCopied('');
      setToast('');
    }, 2600);
  }

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    setOcrPct(0);
    try {
      const text = await ocrImage(file, (p) => setOcrPct(p));
      setPaste(text);
      setSuspects(suspectLines(text));
      setOcrPct(null);
      const tx = parseTransactions(text);
      if (tx.length) {
        const cards = await loadCards();
        const owned = new Set(selected.map((c) => c.id));
        setCalc(computeRanking(cards as any, tx, {top: 10, ownedIds: owned}));
      }
    } catch {
      setOcrPct(null);
      setCalcState('error');
    }
  }

  async function runCalc() {
    setCalcState('loading');
    try {
      const cards = await loadCards();
      const tx = parseTransactions(paste);
      if (!tx.length) throw new Error('no transactions');
      const owned = new Set(selected.map((c) => c.id));
      const result = computeRanking(cards as any, tx, {top: 10, ownedIds: owned});
      setCalc(result);
      setCalcState('idle');
    } catch {
      setCalcState('error');
    }
  }

  function copyButton(label: string, text: string, display?: string, ghost = false) {
    return <button type="button" disabled={!text} className={`mc-btn ai-copy-btn${ghost ? ' ai-copy-ghost' : ' primary'}`}
      aria-label={label} onClick={() => handleCopy(label, text)}>
      {copied === label ? <CheckIcon aria-hidden="true" /> : <Copy aria-hidden="true" />}
      {copied === label ? '복사됨' : display || '복사'}
    </button>;
  }

  return <div className="pm-site mc">
    <a className="pm-skip" href="#main-content" onClick={e => { e.preventDefault(); main.current?.focus(); }}>본문으로 이동</a>
    <SiteHeader current="ai-advisor" />
    <main id="main-content" ref={main} className="mc-main ai-page" tabIndex={-1}>
      <section className="ai-hero" aria-labelledby="ai-page-title">
        <span className="ai-kicker"><SparkleStar />AI 카드 분석</span>
        <h1 id="ai-page-title">내 AI로 최적 카드 찾기</h1>
        <p className="ai-lead">
          내 결제내역을 붙여넣으면, 전체 카드 혜택 DB에서 가장 이득인 카드를 표 하나로 계산해 줍니다.
        </p>
      </section>

      <section className="ai-sec ai-action" aria-labelledby="ai-act-title">
        <h2 id="ai-act-title" className="ai-action-title">복사 → 붙여넣기, 끝</h2>
        <ol className="ai-flow">
          <li><b>①</b> 결제내역 준비</li>
          <li><b>②</b> 프롬프트 복사</li>
          <li><b>③</b> 내 AI에 붙여넣기</li>
        </ol>
        <div className="ai-mode" role="tablist" aria-label="추천 모드">
          {(['1','2','3'] as AdvisorMode[]).map(m => (
            <button key={m} type="button" role="tab" aria-selected={mode === m}
              className={`ai-mode-btn${mode === m ? ' on' : ''}`} onClick={() => setMode(m)}>
              {m === '1' ? '1장' : `${m}장 조합`}
            </button>
          ))}
        </div>
        <div className="ai-cta-row">
          {copyButton('프롬프트 복사', prompt, '프롬프트 복사')}
          {copyButton('내 카드까지 복사', snippet && `${prompt}\n---\n${snippet}`,
            selected.length ? `내 카드 ${selected.length}장까지 복사` : '내 카드까지 복사', true)}
        </div>
        <p className="ai-sec-sub">카드번호·이름은 가리고 붙여넣으세요. 파일 업로드도 서버 저장도 없습니다.</p>

        <details className="ai-fold">
          <summary>내 카드 표시 <span aria-live="polite">{selected.length} / 12</span></summary>
          <div className="ai-fold-body">
            <p className="ai-sec-sub">가진 카드를 넣으면 순위표에 "보유"로 표시됩니다. (선택)</p>
            <input className="ai-search" type="search" aria-label="카드 검색" placeholder="카드명·카드사·별칭 검색"
              value={query} onFocus={startSearch} onChange={e => { setQuery(e.target.value); startSearch(); }} />
            {status === 'loading' && <p role="status">카드 목록을 불러오는 중입니다.</p>}
            {status === 'error' && <p role="alert">카드 목록을 불러오지 못했습니다. <button className="mc-btn" onClick={startSearch}>다시 시도</button></p>}
            {status === 'ready' && words.length > 0 && (
              matches.length ? <div className="ai-results">
                {matches.map(card => {
                  const checked = selected.some(c => c.id === card.id);
                  return <label key={card.id}>
                    <input type="checkbox" checked={checked} disabled={!checked && selected.length >= 12}
                      onChange={e => toggle(card, e.target.checked)} />
                    <span>{card.name} <small>{card.issuer}{card.discontinued ? ' · 단종' : ''}</small></span>
                  </label>;
                })}
              </div> : <p role="status">일치하는 카드가 없습니다. 다른 이름으로 검색해 보세요.</p>
            )}
            <div className="ai-chosen">
              {selected.map(card => <button key={card.id} aria-label={`${card.name} 선택 해제`}
                onClick={() => toggle(card, false)}>{card.name} ×</button>)}
            </div>
          </div>
        </details>

        <details className="ai-fold">
          <summary>프롬프트 미리보기</summary>
          <pre className="ai-prompt-code"><code>{prompt}</code></pre>
        </details>
      </section>

      <section className="ai-sec ai-calc" aria-labelledby="ai-calc-title">
        <h2 id="ai-calc-title">여기서 바로 계산</h2>
        <p className="ai-sec-sub">카드사·페이 앱에서 복사한 이용내역을 붙여넣으면 브라우저에서 바로 계산합니다. 서버로 보내지 않습니다.</p>
        <div className="ai-photo">
          <label className="ai-photo-btn">
            사진으로 불러오기
            <input type="file" accept="image/*" hidden onChange={(e) => onPhoto(e.target.files?.[0])} />
          </label>
          {ocrPct !== null && <span className="ai-sec-sub" role="status">사진 읽는 중… {ocrPct}%</span>}
          {suspects.length > 0 && <span className="ai-warn">금액이 안 읽힌 줄 {suspects.length}개 — 아래에서 고쳐 주세요</span>}
        </div>
        <textarea className="ai-paste" value={paste} onChange={(e) => setPaste(e.target.value)}
          placeholder={'2026-12-10 메가커피 2,000원\n2026-12-10 롯데마트 잠실 31,000원'} aria-label="결제내역 붙여넣기" />
        <div className="ai-cta-row">
          <button type="button" className="mc-btn primary ai-copy-btn" onClick={runCalc}
            disabled={!paste.trim() || calcState === 'loading'}>
            {calcState === 'loading' ? '계산 중…' : '계산하기'}
          </button>
          {calc && <span className="ai-sec-sub">결제액 {calc.spend.toLocaleString()}원</span>}
        </div>
        {calcState === 'error' && <p role="alert">내역을 읽지 못했어요. 날짜·가맹점·금액이 한 줄에 있는지 확인해 주세요.</p>}
        {calc && (
          <table className="cd-t ai-sample-table">
            <thead><tr><th scope="col">순위</th><th scope="col">카드명</th><th scope="col">혜택률</th><th scope="col">혜택금</th></tr></thead>
            <tbody>
              {calc.rows.map((r, i) => (
                <tr key={r.id}>
                  <td className="rank">{i + 1}</td>
                  <td>{r.name}{r.owned ? ' (보유)' : ''}</td>
                  <td className="num pick">{r.rate}%</td>
                  <td className="num net">{r.benefit.toLocaleString()}원</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <details className="ai-fold ai-fold-sec">
      <summary>결과 예시 보기</summary>
      <section className="ai-sec" aria-labelledby="ai-sample-title">
        <div className="ai-sec-head">
          <h2 id="ai-sample-title">결과 예시 표</h2>
          <span className="ai-sample-badge">정적 샘플 · 실제 계산 아님</span>
        </div>
        <p className="ai-sec-sub">
          AI가 출력하는 표 형식을 미리 보여 드리는 예시입니다(연간 총사용액 1,800만원 기준 샘플이며 실제 카드 계산 결과가 아닙니다).
        </p>

        <div className="ai-sample-block">
          <h3 className="ai-sample-title">추천 순위 예시</h3>
          <div className="cd-table-wrap">
            <table className="cd-t ai-sample-table is-wide">
              <thead>
                <tr>
                  <th scope="col">순위</th>
                  <th scope="col">카드명</th>
                  <th scope="col">혜택률</th>
                  <th scope="col">혜택금</th>
                </tr>
              </thead>
              <tbody>
                {SAMPLE_TABLE_B.map(row => (
                  <tr key={row.rank}>
                    <td className="rank">{row.rank}</td>
                    <td>{row.card}</td>
                    <td className="num pick">{row.rate}</td>
                    <td className="num net">{row.benefit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="ai-scroll-hint">표는 좌우로 밀어 전체 열을 볼 수 있어요.</p>
        </div>
      </section>

      </details>

      <section className="ai-sec ai-privacy" aria-labelledby="ai-privacy-title">
        <div className="ai-privacy-head">
          <span className="ai-privacy-icon" aria-hidden="true"><Lock /></span>
          <h2 id="ai-privacy-title">프라이버시 모드 안내</h2>
        </div>
        <ul>
          <li>분석은 <strong>당신이 쓰는 AI 안에서만</strong> 일어납니다. 업로드·서버 저장 없음.</li>
          <li>붙여넣기 전 카드번호·이름은 마스킹하세요 (예: <code>1234-****-****-5678</code>).</li>
        </ul>
      </section>

      <details className="ai-fold ai-fold-sec">
      <summary>제공 카드 DB 안내</summary>
      <section className="ai-sec" aria-labelledby="ai-db-title">
        <div className="ai-sec-head">
          <h2 id="ai-db-title">제공 카드 혜택 DB 안내</h2>
        </div>
        <div className="ai-db-card">
          <ul className="ai-db-urls">
            <li>
              <strong>카드 목록 JSON</strong>
              <p>전체 카드의 id·발급사·이름·연회비·전월실적·별칭·혜택 요약·피킹률 시나리오</p>
              <a className="ai-db-url" href={CARD_LIST_URL} target="_blank" rel="noopener noreferrer">
                {CARD_LIST_URL}<ArrowUpRight aria-hidden="true" />
              </a>
            </li>
            <li>
              <strong>개별 카드 상세 JSON</strong>
              <p>후보 카드의 세부 한도·실적 제외·혜택 제외·상품설명서 원문 (<code>ai/cards.json</code>의 <code>id</code>를 <code>&lt;id&gt;</code>에 대입)</p>
              <code className="ai-db-url">{CARD_DETAIL_TEMPLATE}</code>
            </li>
          </ul>

          <h3 className="ai-db-subhead">주요 필드 설명</h3>
          <dl className="ai-fields">
            {DB_FIELDS.map(field => (
              <div key={field.name}>
                <dt>{field.name}</dt>
                <dd>{field.desc}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      </details>
    </main>
    <SiteFooter current="ai-advisor" />
    {toast && (
      <div className="ai-toast" role="status" aria-live="polite">
        {copied && <CheckIcon aria-hidden="true" />}
        <span>{toast}</span>
      </div>
    )}
  </div>;
}
