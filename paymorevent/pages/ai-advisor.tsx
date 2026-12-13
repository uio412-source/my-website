import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {ArrowUpRight, CheckIcon, Copy, FileText, Lock} from 'lucide-react';
import {SiteFooter, SiteHeader} from '@/components/customer-shell';
import {sitePath} from '@/lib/site-path';
import {SparkleStar} from '@/components/sparkle-icon';

const BASE_DB_URL = 'https://uio412-source.github.io/my-website/paymorevent';
const CARD_LIST_URL = `${BASE_DB_URL}/ai/cards.json`;
const DB_INDEX_URL = `${BASE_DB_URL}/ai/index.json`;
const ALIAS_URL = `${BASE_DB_URL}/ai/aliases.json`;
const CARD_DETAIL_TEMPLATE = `${BASE_DB_URL}/card-data/<id>.json`;

export const AI_ADVISOR_PROMPT = [
  '카드 혜택 계산기. 아래 규칙대로만 계산한다.',
  '',
  '[계산]',
  '1) 주어진 결제내역 금액만 쓴다. 월평균·연환산·추정 금지.',
  '2) 취소·환불은 뺀다. 같은 날 같은 가맹점 중복 결제는 카드 한도가 "1일 1회"면 1건만 인정한다.',
  '3) 가맹점 업종이 카드 혜택 대상 업종일 때만 할인율을 적용한다.',
  '4) 한도는 월·건당·1일·통합 구분대로 적용하고, 넘는 금액은 잘라낸다.',
  '5) 혜택 제외 항목(상품권·국세·지방세·관리비·현금서비스 등)은 혜택 0. 전월실적 미달이면 그 카드 전체 0.',
  '6) 내역이 2개월 이상이면 월별로 나눠 계산한다. 카드 한도는 달마다 새로 차므로, 달마다 한도를 따로 적용한 뒤 합산한다.',
  '7) 카드별 혜택금 합계로 순위를 정하고, 혜택률 = 혜택금 ÷ 결제액 × 100.',
  '',
  '[데이터]',
  `- 전체 카드 DB: ${CARD_LIST_URL}`,
  `- 별칭표: ${ALIAS_URL}`,
  '- benefits[].cap 문구에 1일 1회·월 1회 같은 조건이 있으면 그대로 따른다.',
  '',
  '[출력] 표 하나만. 표 밖에 인사·설명·가정·주의·요약을 쓰지 않는다.',
  '| 순위 | 카드명 | 혜택률 | 혜택금 |',
  '| --- | --- | --- | --- |',
  '- 10줄까지. 보유 카드는 이름 뒤에 (보유).',
  '- 모르는 칸은 "확인 필요"라고만 쓴다.',
  '',
  '---',
  '아래 결제내역으로 계산해 줘:',
].join('\n');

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
  {name: 'minimumSpend', desc: '카드 기본 전월실적 기준(원). 미달 시 혜택을 0원으로 판정'},
  {name: 'aliases', desc: '상품명과 함께 대조할 다른 이름'},
  {name: 'spendExclusions (상세)', desc: '전월실적 산정에서 제외되는 결제 항목 목록'},
  {name: 'benefitExclusions (상세)', desc: '할인·적립 혜택에서 제외되는 결제 항목 목록'},
  {name: 'pickingScenarios[]', desc: '검증된 시나리오: monthlySpend(월 이용액) · monthlyBenefit(월 혜택) · annualFee(연회비)'},
  {name: 'paymentEligibility (상세)', desc: '상품권(상품권 가능) · 관리비 · 국세 · 지방세 각각의 spend / benefit = allowed | excluded | unknown'},
] as const;

type AdvisorCard = {
  id: string;
  issuer: string;
  name: string;
  aliases: string[];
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
        <div className="ai-cta-row">
          {copyButton('프롬프트 복사', AI_ADVISOR_PROMPT, '프롬프트 복사')}
          {copyButton('내 카드까지 복사', snippet && `${AI_ADVISOR_PROMPT}\n---\n${snippet}`,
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
                    <span>{card.name} <small>{card.issuer}</small></span>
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
          <pre className="ai-prompt-code"><code>{AI_ADVISOR_PROMPT}</code></pre>
        </details>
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
