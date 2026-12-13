// 계산 엔진 회귀 테스트 — 규칙(합계·정렬·중복·한도·결정성·월 분할)을 지키는지 확인한다.
//   node scripts/calc.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseTransactions, computeRanking} from '../lib/calc.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const cards = JSON.parse(fs.readFileSync(path.join(root, 'public/ai/cards.json'), 'utf8')).cards;
const fixture = (name) => parseTransactions(fs.readFileSync(path.join(root, 'data/fixtures', name), 'utf8'));

const cases = [
  {name: 'month', tx: fixture('month.csv'), minTx: 50},
  {name: 'year', tx: fixture('year.csv'), minTx: 600},
];

let pass = 0;
for (const {name, tx, minTx} of cases) {
  assert.ok(tx.length >= minTx, `${name}: 거래 파싱 ${tx.length}건 < ${minTx}`);
  const {spend, rows} = computeRanking(cards, tx);
  assert.ok(spend > 0, `${name}: 사용액 0`);
  assert.ok(rows.length > 0, `${name}: 결과 없음`);
  assert.ok(rows.length <= 10, `${name}: 10행 초과`);

  // 1) 정렬
  for (let i = 1; i < rows.length; i++) assert.ok(rows[i - 1].benefit >= rows[i].benefit, `${name}: 정렬 깨짐`);

  // 2) 중복 상품 없음
  const keys = rows.map((r) => `${r.issuer}|${r.name}`);
  assert.equal(new Set(keys).size, keys.length, `${name}: 중복 상품`);

  // 3) 혜택은 사용액을 넘지 않고 요율은 30% 이하
  for (const r of rows) {
    assert.ok(r.benefit <= spend, `${name}: 혜택 > 사용액`);
    assert.ok(r.rate >= 0 && r.rate <= 30, `${name}: 요율 범위 밖`);
  }

  // 4) 결정성(같은 입력 → 같은 결과)
  const again = computeRanking(cards, tx);
  assert.deepEqual(rows, again.rows, `${name}: 결과가 매번 달라짐`);

  // 5) 월 분할 = 월별 합산과 같아야 한다
  const months = [...new Set(tx.filter((t) => !t.cancelled).map((t) => t.month))];
  if (months.length > 1) {
    const perMonth = months.map((m) => computeRanking(cards, tx.filter((t) => t.month === m), {top: cards.length}).rows);
    const top = rows[0];
    const topInMonths = perMonth.map((rr) => rr.find((r) => r.name === top.name)?.benefit ?? 0);
    const sum = topInMonths.reduce((s, v) => s + v, 0);
    assert.ok(Math.abs(sum - top.benefit) <= Math.max(10, top.benefit * 0.02),
      `${name}: 월별 합산(${sum}) ≠ 전체(${top.benefit})`);
  }

  console.log(`✓ ${name}: ${tx.length}건, 사용액 ${spend.toLocaleString()}원, 1위 ${rows[0].name} ${rows[0].rate}%`);
  pass++;
}

// 6) 실적 제외 규칙: 상품권 결제는 실적에서 빠지고, "할인 금액 실적 제외" 카드는 혜택만큼 실적이 줄어든다.
{
  const card = {
    id: 'test-post', issuer: '테스트', name: '개이득형 체크', annualFeeMin: 0,
    minimumSpend: 300000, discountExcludedFromSpend: true,
    spendExclusions: ['상품권 구매'],
    benefits: [{category: '온라인쇼핑', rate: '10%', cap: '월 5만원'}],
  };
  const tx = [
    {date: '2026-12-01', month: '2026-12', merchant: '쿠팡', amount: 320000, category: '온라인쇼핑', cancelled: false},
    {date: '2026-12-02', month: '2026-12', merchant: '상품권몰', amount: 100000, category: '기타', cancelled: false},
  ];
  const {rows} = computeRanking([card], tx);
  // 실적 = 320,000(상품권 10만 제외) - 혜택 32,000 = 288,000 < 300,000 → 혜택 0
  assert.equal(rows.length, 0, '할인금액 실적제외 규칙이 적용되지 않음');
  console.log('✓ 실적제외: 상품권 제외 + 할인금액 차감 → 기준 미달 시 0');
  pass++;
}

console.log(`\n${pass}/${cases.length + 1} 케이스 통과`);
