import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {ArrowUpRight, CheckIcon, Copy, FileText, Lock} from 'lucide-react';
import {SiteFooter, SiteHeader} from '@/components/customer-shell';
import {sitePath} from '@/lib/site-path';
import {SparkleStar} from '@/components/sparkle-icon';

const BASE_DB_URL = 'https://uio412-source.github.io/my-website/paymorevent';
const CARD_LIST_URL = `${BASE_DB_URL}/ai/cards.json`;
const DB_INDEX_URL = `${BASE_DB_URL}/ai/index.json`;
const CARD_DETAIL_TEMPLATE = `${BASE_DB_URL}/card-data/<id>.json`;

export const AI_ADVISOR_PROMPT = [
  '너는 카드 혜택 계산기다. 아래 결제내역과 카드 DB를 이용해 연간 최적 카드를 계산한다.',
  '',
  '[목표]',
  '- 후보를 내 카드로 좁히지 말고, 전체 카드 DB(1,400장 이상)를 먼저 훑어 연간 순이익 상위 10장을 뽑는다.',
  '- 내가 가진 카드는 후보에서 빼지 말고, 결과에 "보유"로 표시해 교체·추가 발급 판단에 쓰게 한다.',
  '',
  '[입력 결제내역 처리]',
  '- 사용자가 붙여넣는 결제내역은 카드사·간편결제(카카오페이·토스페이·엑셀·CSV·텍스트·캡처)마다 형식이 제각각이다.',
  '- 모든 거래에서 업종·가맹점명·금액(원)을 추출해 정규화하고, 취소·환불 건은 차감한다.',
  '- 여러 달 내역이면 월별로 나누어 월별 전월실적과 한도를 계산한 뒤 연간(12개월)으로 합산한다. 12개월 미만이면 월평균 소비 패턴을 12개월로 환산하고 가정에 명시한다.',
  '',
  '[참조 데이터 (공개 JSON)]',
  `- 전체 카드 목록(982KB, 1,400장 이상): ${CARD_LIST_URL}`,
  `- 위 파일을 못 읽으면 발급사별로 나뉜 같은 DB를 쓴다: ${DB_INDEX_URL}`,
  '  · index.json의 issuers[]에 발급사별 파일 주소·건수가 있다. 29개 파일을 차례로 받아 전체를 훑는다.',
  '- 붙여넣은 내 카드 데이터(JSON)는 "내가 이미 가진 카드"를 표시하는 용도로만 쓴다. 후보를 그 카드로 제한하지 않는다.',
  '- 발급사와 상품명을 구분하고 공백·괄호 기호·"카드"를 제거해 대소문자 구분 없이 name과 aliases를 모두 대조한다.',
  '- 정식 상품명 일치를 우선한다. 같은 별칭이 여러 카드에 해당하면 상품명을 다시 확인한다.',
  '- 전체 DB까지 확인해 실제로 없는 카드에만 "DB에 없음"이라고만 답한다. 추정하지 않는다.',
  '- URL을 읽지 못하면 누락으로 단정하지 말고 내 카드 데이터(JSON)를 요청한다.',
  '- 요약 설명은 최대 120자다. 생략된 조건은 상세에서 확인하고 확인할 수 없으면 "확인 필요"로 표시한다.',
  `- 카드 상세 (후보 카드 정밀 확인): ${CARD_DETAIL_TEMPLATE}`,
  '',
  '[필드 의미]',
  '- benefits[]: category(업종), rate(할인·적립률), cap(월 한도·건당 한도), minimumSpend(혜택별 전월실적)',
  '- minimumSpend: 카드 기본 전월실적 기준(원)',
  '- pickingScenarios[]: monthlySpend(월 이용액), monthlyBenefit(월 혜택), annualFee(연회비)',
  '[상세 JSON에 있는 경우에만 적용]',
  '- spendExclusions: 전월실적 제외 항목 목록',
  '- benefitExclusions: 혜택(할인·적립) 제외 항목 목록',
  '- paymentEligibility: 상품권(상품권 가능)·관리비·국세·지방세 각각의 spend(실적 인정) / benefit(혜택 적용) = allowed | excluded | unknown',
  '',
  '[계산 규칙]',
  '1. 카드별 전월실적 충족 여부를 먼저 판정한다(미달이면 그 카드의 혜택은 0원).',
  '2. 업종별 혜택률을 적용한 뒤, 반드시 월 한도(cap)와 건당 한도에서 잘라낸다(통합 한도는 영역 간 중복 합산 금지).',
  '3. 실적 제외(spendExclusions)·혜택 제외(benefitExclusions) 항목(상품권, 국세·지방세, 관리비 등)과 paymentEligibility 판정은 각각 규칙대로 제외한다.',
  '4. 12개월로 합산한 뒤 연회비를 차감해 연간 순이익을 계산한다.',
  '5. 피킹률 = 순이익 ÷ 연간 총사용액 × 100 (소수점 둘째 자리까지 표기).',
  '6. 데이터에 없는 값은 "확인 필요"로 표기하고 절대 추정하지 않는다.',
  '',
  '[출력 요구]',
  '- 스프레드시트(엑셀·구글 시트)로 바로 붙여넣을 수 있게 탭(TSV) 또는 쉼표(CSV) 구분 형식으로 출력한다.',
  '- 표 A: 업종 | 가맹점명 | 사용금액 | 혜택내역 (혜택내역에는 적용 카드·적용률·한도 도달 여부를 명시)',
  '- 표 B: 순위(1~10) | 카드명 | 발급사 | 연회비 | 연간 혜택 | 순이익 | 피킹률 | 보유 | 주의사항 (순이익 높은 순, 전체 DB 기준)',
  '- 마지막에 "이 계산의 가정"을 3줄 이내로 요약한다.',
  '',
  '---',
  '아래에 붙여넣는 내 결제내역을 위 규칙대로 계산해 줘:',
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
    desc: '가맹점별 혜택 적용 내역과 전체 DB 기준 연간 순이익·피킹률 상위 10장 순위표를 확인합니다.',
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
  {rank: '1', card: '샘플 카드 A', fee: '15,000원', annualBenefit: '420,000원', net: '405,000원', picking: '2.25%', note: '전월실적 50만원 · 관리비 제외'},
  {rank: '2', card: '샘플 카드 B', fee: '20,000원', annualBenefit: '398,000원', net: '378,000원', picking: '2.10%', note: '통합 한도 월 35,000원 · 상품권 제외'},
  {rank: '3', card: '샘플 카드 C', fee: '0원', annualBenefit: '306,000원', net: '306,000원', picking: '1.70%', note: '무실적 · 일부 업종 한도 확인 필요'},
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

  function copyButton(label: string, text: string) {
    return <button type="button" disabled={!text} className="mc-btn primary ai-copy-btn"
      aria-label={label} onClick={() => handleCopy(label, text)}>
      {copied === label ? <CheckIcon aria-hidden="true" /> : <Copy aria-hidden="true" />}
      {copied === label ? '복사됨' : label === '둘 다 복사' ? label : '복사'}
    </button>;
  }

  return <div className="pm-site mc">
    <a className="pm-skip" href="#main-content" onClick={e => { e.preventDefault(); main.current?.focus(); }}>본문으로 이동</a>
    <SiteHeader current="ai-advisor" />
    <main id="main-content" ref={main} className="mc-main ai-page" tabIndex={-1}>
      <section className="ai-hero" aria-labelledby="ai-page-title">
        <span className="ai-kicker"><SparkleStar />AI 카드 분석</span>
        <h1 id="ai-page-title">내 AI로 연간 최적 카드 계산하기</h1>
        <p className="ai-lead">
          내 결제내역을 내 AI에 붙여넣으면, 이 사이트의 카드 혜택 DB로 연간 가장 이득인 카드를 계산해 줍니다.
        </p>
      </section>

      <section className="ai-sec" aria-labelledby="ai-steps-title">
        <div className="ai-sec-head">
          <h2 id="ai-steps-title">3단계 사용 방법</h2>
        </div>
        <ol className="ai-steps">
          {STEPS.map(step => (
            <li key={step.num} className="ai-step">
              <span className="ai-step-num" aria-hidden="true">{step.num}</span>
              <h3>{step.title}</h3>
              <p>{step.desc}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="ai-sec" aria-labelledby="ai-select-title">
        <div className="ai-sec-head">
          <h2 id="ai-select-title">내 카드 선택</h2>
          <span aria-live="polite">{selected.length} / 12장</span>
        </div>
        <p className="ai-sec-sub">AI가 카드 정보를 못 읽는다면 이 JSON을 함께 붙여넣으세요.</p>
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
        <div className="ai-sec-head">
          <strong>붙여넣기 전 카드번호·이름을 가려 주세요.</strong>
          {copyButton('둘 다 복사', snippet && `${AI_ADVISOR_PROMPT}\n---\n${snippet}`)}
        </div>
        {[['프롬프트', AI_ADVISOR_PROMPT], ['내 카드 데이터(JSON)', snippet]].map(([title, content]) => (
          <div key={title} className="ai-prompt-box">
            <div className="ai-prompt-bar">
              <h3 className="ai-prompt-meta"><FileText aria-hidden="true" />{title}</h3>
              {copyButton(`${title} 복사`, content)}
            </div>
            <pre className="ai-prompt-code"><code>{content || '카드를 선택하면 여기에 JSON이 표시됩니다.'}</code></pre>
          </div>
        ))}
      </section>

      <section className="ai-sec" aria-labelledby="ai-sample-title">
        <div className="ai-sec-head">
          <h2 id="ai-sample-title">결과 예시 표</h2>
          <span className="ai-sample-badge">정적 샘플 · 실제 계산 아님</span>
        </div>
        <p className="ai-sec-sub">
          AI가 출력하는 표 형식을 미리 보여 드리는 예시입니다(연간 총사용액 1,800만원 기준 샘플이며 실제 카드 계산 결과가 아닙니다).
        </p>

        <div className="ai-sample-block">
          <h3 className="ai-sample-title">표 A. 결제내역별 혜택 적용 예시</h3>
          <div className="cd-table-wrap">
            <table className="cd-t ai-sample-table">
              <thead>
                <tr>
                  <th scope="col">업종</th>
                  <th scope="col">가맹점명</th>
                  <th scope="col">사용금액</th>
                  <th scope="col">혜택내역</th>
                </tr>
              </thead>
              <tbody>
                {SAMPLE_TABLE_A.map(row => (
                  <tr key={`${row.category}-${row.merchant}`}>
                    <td>{row.category}</td>
                    <td>{row.merchant}</td>
                    <td className="num">{row.amount}</td>
                    <td>{row.benefit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="ai-scroll-hint">표는 좌우로 밀어 전체 열을 볼 수 있어요.</p>
        </div>

        <div className="ai-sample-block">
          <h3 className="ai-sample-title">표 B. 연간 추천 순위 예시</h3>
          <div className="cd-table-wrap">
            <table className="cd-t ai-sample-table is-wide">
              <thead>
                <tr>
                  <th scope="col">순위</th>
                  <th scope="col">카드</th>
                  <th scope="col">연회비</th>
                  <th scope="col">연간 혜택</th>
                  <th scope="col">순이익</th>
                  <th scope="col">피킹률</th>
                  <th scope="col">주의</th>
                </tr>
              </thead>
              <tbody>
                {SAMPLE_TABLE_B.map(row => (
                  <tr key={row.rank}>
                    <td className="rank">{row.rank}</td>
                    <td>{row.card}</td>
                    <td className="num">{row.fee}</td>
                    <td className="num">{row.annualBenefit}</td>
                    <td className="num net">{row.net}</td>
                    <td className="num pick">{row.picking}</td>
                    <td>{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="ai-scroll-hint">표는 좌우로 밀어 전체 열을 볼 수 있어요.</p>
        </div>
      </section>

      <section className="ai-sec ai-privacy" aria-labelledby="ai-privacy-title">
        <div className="ai-privacy-head">
          <span className="ai-privacy-icon" aria-hidden="true"><Lock /></span>
          <h2 id="ai-privacy-title">프라이버시 모드 안내</h2>
        </div>
        <ul>
          <li>결제내역 파일을 <strong>서버로 보내지 않습니다.</strong> 이 페이지에는 파일 업로드 기능도, 서버 저장도 없습니다.</li>
          <li>모든 분석은 사용자가 직접 사용하는 AI(ChatGPT·Gemini·Claude 등) 안에서만 이루어집니다.</li>
          <li>AI에 붙여넣기 전 카드번호·이름·주민번호 등 개인정보는 반드시 마스킹하세요 (예: <code>1234-****-****-5678</code>).</li>
        </ul>
      </section>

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
