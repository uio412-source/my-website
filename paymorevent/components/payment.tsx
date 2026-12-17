import {useMemo, useState} from 'react';
import type {Card, Offer} from '@/lib/catalog-types';
import {ASIANA_TO_SKYPASS, defaults, rank, type Query} from '@/lib/payment';
import {matchEvents} from '@/lib/payment-events';
import {paymentIndex} from '@/pages/data';
import {MINE_KEY, useStoredIds} from '@/lib/my-cards';
import {cardPath} from '@/lib/card-presentation';
import {CardArt} from './mc-ui';
import {WalletButton} from './wallet-toggle';

const format = new Intl.NumberFormat('ko-KR', {maximumFractionDigits: 2});
const num = (v: number) => format.format(v);
const won = (v: number | null) => (v == null ? '미확인' : num(v) + '원');
const units = {mile: '마일', point: 'P', hotel: '호텔 P', airline: '항공마일'};
const sorts = {rate: '이번 결제 혜택률', annual: '연간 순이익', fee: '연회비 대비 효율'};
const options = (items: string[]) => Object.fromEntries(items.map((s) => [s, s]));

export default function Payment({cards, events, loading}: {cards: Card[]; events: Offer[]; loading: boolean}) {
  const [q, set] = useState<Query>(defaults);
  const [extrasOpen, showExtras] = useState(false);
  const categorySelect = useMemo(
    () => (
      <label>
        업종
        <select
          value={q.category}
          onChange={(e) => {
            const category = e.target.value;
            set((current) => ({...current, category}));
          }}
        >
          {paymentIndex.categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
    ),
    [q.category],
  );
  const wallet = useStoredIds(MINE_KEY);
  const {rows, matched, extras, deals, elapsed} = useMemo(() => {
    const start = performance.now();
    const deals = matchEvents(events, q);
    const result = rank(cards, paymentIndex, q, wallet, deals);
    return {...result, deals, elapsed: performance.now() - start};
  }, [cards, events, q, wallet]);
  const top = rows[0];
  const select = (key: keyof Query, label: string, items: Record<string, string>) => (
    <label>
      {label}
      <select value={String(q[key])} onChange={(e) => set({...q, [key]: e.target.value})}>
        {Object.entries(items).map(([v, t]) => (
          <option value={v} key={v}>
            {t}
          </option>
        ))}
      </select>
    </label>
  );
  const check = (key: 'mine' | 'confirmed' | 'qualified', label: string) => (
    <label className="pc-check">
      <input type="checkbox" checked={q[key]} onChange={(e) => set({...q, [key]: e.target.checked})} />
      {label}
    </label>
  );
  return (
    <div className="pc">
      <section className="cl-panel">
        <label className="cl-label" htmlFor="pc-amount">
          결제 예정금액
        </label>
        <div className="cl-amount">
          <div className="cl-amount-in">
            <input
              id="pc-amount"
              inputMode="numeric"
              value={q.amount ? num(q.amount) : ''}
              onChange={(e) => set({...q, amount: Number(e.target.value.replace(/\D/g, '').slice(0, 9))})}
            />
            <span>원</span>
          </div>
          <div className="cl-quick">
            {[3, 5, 10, 30, 50].map((n) => (
              <button key={n} aria-pressed={q.amount === n * 10000} onClick={() => set({...q, amount: n * 10000})}>
                {n}만
              </button>
            ))}
          </div>
        </div>
        <div className="pc-grid">
          {categorySelect}
          <label>
            가맹점명
            <input
              placeholder="선택 · 가맹점 또는 세목"
              value={q.merchant}
              onChange={(e) => set({...q, merchant: e.target.value})}
            />
          </label>
          {select('sort', '정렬 기준', sorts)}
        </div>
        <div className="pc-line">
          {check('qualified', '전월실적 충족')}
          {check('mine', '보유 카드만')}
          {check('confirmed', '발급 확인만')}
        </div>
        <details>
          <summary>필터 · 발급사, 카드 타입, 연회비, 브랜드</summary>
          <div className="pc-grid">
            {select('issuer', '발급사', {'': '전체', ...options(paymentIndex.issuers)})}
            {select('type', '카드 타입', {'': '전체', credit: '신용', debit: '체크', prepaid: '선불'})}
            {select('fee', '연회비', {'': '전체', free: '무료', low: '10만원 이하'})}
            {select('brand', '브랜드', {'': '전체', local: '국내전용', global: '해외겸용'})}
          </div>
        </details>
        <details>
          <summary>환산 가정 · 원화 가치</summary>
          <div className="pc-grid">
            {(Object.keys(units) as (keyof typeof units)[]).map((k) => (
              <label key={k}>
                1{units[k]} (원)
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={q[k]}
                  onChange={(e) => set({...q, [k]: Math.max(0, Number(e.target.value))})}
                />
              </label>
            ))}
          </div>
        </details>
      </section>
      {!q.amount ? (
        <p>결제 예정금액을 입력해 주세요.</p>
      ) : loading ? (
        <p>이벤트를 확인하고 있어요…</p>
      ) : (
        <>
          <p className="pc-count" role="status" data-ms={elapsed}>
            검토 카드 {num(cards.length)}장 → 조건 일치 {num(matched)}장 → 계산 완료 {num(rows.length)}장
          </p>
          <p className="pc-note">
            금액을 산출한 카드만 순위에 표시합니다. 한도와 횟수가 남은 1건 기준입니다. 가맹점·시간 등 원문 조건 충족을
            가정해 카드 혜택과 이벤트를 각각 가장 큰 한 건씩 적용합니다.
          </p>
          {q.sort === 'annual' && (
            <p className="pc-note">
              검증된 월 시나리오 최대 혜택 × 12 − 최저 연회비. 카드마다 필요한 지출이 다릅니다. 자료가 없으면 뒤에
              표시합니다.
            </p>
          )}
          {q.sort === 'fee' && (
            <p className="pc-note">이번 혜택 ÷ 최저 연회비. 무료·연회비 미확인 카드는 뒤에 표시합니다.</p>
          )}
          {!top && (
            <p className="cl-panel">
              {q.mine && !wallet.length
                ? '내 혜택에서 보유 카드를 먼저 등록해 주세요.'
                : '이 조건에 맞는 결제 혜택이 없습니다.'}
            </p>
          )}
          {rows
            .slice(0, 5)
            .map(({card, theme, b, rule, estimated, base, deal, total, net, scenario, efficiency}, i) => (
              <article key={card.id} className="cl-panel">
                {!i && <h2>최고의 조합 · {sorts[q.sort as keyof typeof sorts]} 기준</h2>}
                <div className="pc-row">
                  <a href={cardPath(card.id)}>
                    <CardArt card={card} />
                    <span>
                      <small>
                        {i + 1}위 · {card.issuer}
                      </small>
                      {card.name}
                    </span>
                  </a>
                  <strong>
                    {won(total)}
                    <small>{num((total / q.amount) * 100)}%</small>
                  </strong>
                </div>
                {deal && (
                  <a className="mc-link" href={deal.url} target="_blank" rel="noreferrer">
                    + {deal.title}
                  </a>
                )}
                <div className="pc-chips">
                  <span>카드 {won(base)}</span>
                  {rule && !b.category && <span>기본 요율</span>}
                  {deal && <span>이벤트 +{won(deal.value)}</span>}
                  <span>연회비 {won(card.annualFeeMin)}</span>
                  {rule?.kind && <span>가정 환산</span>}
                  {estimated && <span>구간 추정</span>}
                  {rule && (rule.chains.length > 0 || rule.conditional) && <span>이용 조건 확인</span>}
                  {rule && !Number.isFinite(rule.limit.cap) && !/한도\s*없/.test(b.detail) && <span>한도 미확인</span>}
                  {q.sort === 'annual' && <span>연간 순이익 {won(net)}</span>}
                  {q.sort === 'fee' && (
                    <span>효율 {efficiency == null ? '비교 제외' : num(efficiency * 100) + '%'}</span>
                  )}
                </div>
                <details>
                  <summary>계산에 쓴 근거</summary>
                  {theme && <p>{theme} 혜택 인정</p>}
                  {deal && (
                    <p>
                      {deal.title} · +{won(deal.value)}
                    </p>
                  )}
                  {b && (
                    <>
                      <b>{b.title}</b>
                      <p>{b.detail}</p>
                      {rule.source && <p>검증 요율 · {rule.source}</p>}
                      {rule.kind && (
                        <p>
                          1{units[rule.kind]} = {won(q[rule.kind])}
                          {rule.asiana &&
                            ` · 아시아나 마일은 12-17 결제분부터 스카이패스 ${ASIANA_TO_SKYPASS}마일로 적립돼 ${won(q[rule.kind] * ASIANA_TO_SKYPASS)}로 계산`}
                        </p>
                      )}
                      {Number.isFinite(rule.limit.cap) && <p>적용 한도 {won(rule.limit.cap)}</p>}
                      {Number.isFinite(rule.limit.spend) && <p>결제 인정액 상한 {won(rule.limit.spend)}</p>}
                    </>
                  )}
                  <p>
                    전월실적 {won(rule?.minimum || (b?.minimumSpend ?? card.minimumSpend))} · 최저 연회비{' '}
                    {won(card.annualFeeMin)}
                  </p>
                  {scenario && (
                    <p>
                      {scenario.label} · 월 지출 {won(scenario.totalSpend ?? scenario.monthlySpend)} · 월 혜택{' '}
                      {won(scenario.monthlyBenefit)}
                    </p>
                  )}
                  <WalletButton id={card.id} compact />
                </details>
              </article>
            ))}
          <details>
            <summary>이벤트만 보기 · {deals.length}건</summary>
            {deals.map((d) => (
              <p key={d.title}>
                <a href={d.url} target="_blank" rel="noreferrer">
                  {d.title}
                </a>{' '}
                · {rows.some((r) => r.deal === d) ? won(d.value) : '대상·조건 확인'}
              </p>
            ))}
          </details>
          <details onToggle={(e) => showExtras(e.currentTarget.open)}>
            <summary>부가 혜택 · {extras.length}건</summary>
            <p>필터에 맞는 카드의 별도 서비스입니다. 이번 결제에는 0원으로 반영합니다.</p>
            {extrasOpen && extras.map((x) => <p key={x}>{x} · 0원</p>)}
          </details>
        </>
      )}
    </div>
  );
}
