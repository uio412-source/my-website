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

  // 5) 전월 인정액만 이월한 월별 합산과 한 번에 처리한 전체 내역이 같아야 한다.
  const months = [...new Set(tx.filter((t) => !t.cancelled).map((t) => t.month))];
  if (months.length > 1) {
    const carry = new Map();
    const perMonth = months.sort().map((m) => computeRanking(cards, tx.filter((t) => t.month === m), {top: cards.length, carry}).rows);
    const top = rows[0];
    const topInMonths = perMonth.map((rr) => rr.find((r) => r.name === top.name)?.benefit ?? 0);
    const sum = topInMonths.reduce((s, v) => s + v, 0);
    assert.ok(Math.abs(sum - top.benefit) <= Math.ceil(months.length / 2),
      `${name}: 월별 합산(${sum}) ≠ 전체(${top.benefit})`);
  }

  console.log(`✓ ${name}: ${tx.length}건, 사용액 ${spend.toLocaleString()}원, 1위 ${rows[0].name} ${rows[0].rate}%`);
  pass++;
}

// 6) 카드·혜택별 직전 달 실적. 일부만 할인돼도 적용된 매출 전액이 빠지고,
// 월 한도 소진 뒤 혜택 0원인 거래는 실적에 남는다. 구매액은 총지출에 한 번만 포함한다.
{
  const card = {id:'test', issuer:'테스트', name:'실적 구분', minimumSpend:100000,
    spendExclusions:['상품권 구매'], benefits:[{category:'온라인쇼핑', rate:'10%', cap:'월 1만원'}]};
  const charge = (month, amount, merchant='쿠팡', category='온라인쇼핑') =>
    ({date:`${month}-03`, month, merchant, amount, category});
  const dec = charge('2026-12',100000,'식당','기타');
  const jan = charge('2027-01',120000), feb = charge('2027-02',100000);
  const value = (tx,c=card) => computeRanking([c],tx).rows[0]?.benefit ?? 0;
  assert.equal(value([jan]), 0, '실적 미확인 시 첫 달 유예 금지');
  assert.equal(value([jan,dec]), 10000);
  assert.equal(value([dec,jan,feb]), 10000, '120000원 중 혜택 10000원만 빼면 안 됨');
  assert.equal(value([dec,jan,feb], {...card,benefitSpendExcluded:false}), 20000);
  assert.equal(value([dec,jan,feb], {...card,discountExcludedFromSpend:true}), 20000);
  assert.equal(value([dec,jan,charge('2027-01',100000),feb]), 20000);
  assert.equal(value([dec,jan,charge('2027-01',100000,'상품권몰','기타'),feb]), 10000);
  assert.equal(value([dec,feb]), 0);
  const partial = [dec, charge('2027-01', 90000), charge('2027-01',110000), feb];
  assert.equal(value(partial), 10000, '잔여 1천원만 할인되어도 11만원 원매출 전액 제외');
  assert.equal(value(partial, {...card,benefitSpendExcluded:false, benefits:[{...card.benefits[0],spendExcluded:true}]}),10000);
  assert.equal(value([dec,jan,feb], {...card,benefits:[{...card.benefits[0],spendExcluded:false}]}),20000);
  assert.equal(value([jan], {...card,benefits:[{...card.benefits[0], minimumSpend:0}]}), 10000);
  pass++;
}

// 개이득: 원매출을 실적과 혜택에 동시에 쓰지 않는다. 세 특화 영역은 한도를 공유한다.
for (const id of ['post-660109442101','post-660109442401']) {
  const product = cards.find(c => c.id === id);
  const charge = (month, merchant, amount) => ({date:`${month}-03`, month, merchant, amount, category:'기타'});
  const value = tx => computeRanking([product], tx).rows[0]?.benefit ?? 0;
  const basic = charge('2026-12', '국내 일반 식당', 100000);
  const dec = charge('2026-12', '무신사 공식몰 직접결제', 100000);
  const jan = charge('2027-01', '무신사 공식몰 직접결제', 33334);
  const ott = charge('2027-01', '넷플릭스 공식 홈페이지 정기결제', 15000);
  const feb = charge('2027-02', '지그재그 공식몰 직접결제', 33334);
  assert.equal(value([basic, jan]), 300, '기본 캐시백을 받은 매출을 실적으로 재사용하지 않음');
  assert.equal(value([dec]), 0);
  assert.equal(value([dec, jan, ott]), 10000);
  assert.equal(value([dec, {...jan, amount:120000}, feb]), 10000, '할인된 원매출 전체를 차감');
  assert.equal(value([dec, jan, {...dec, merchant:'넷플릭스 앱스토어', month:'2027-01', date:'2027-01-01'}, feb]), 20000);
  assert.equal(value([dec, feb]), 0, '비어 있는 달의 실적은 가정하지 않는다');
  assert.equal(value([dec, {...jan, amount:29999}, {...ott, amount:6999}]), 0);
  assert.equal(value([dec, {...jan, merchant:'무신사 네이버페이'}, {...ott, merchant:'넷플릭스 앱스토어'}]), 0);
  assert.equal(value([dec, {...jan, merchant:'쿠팡로켓와우 정기결제', amount:7890}]), 2367);
  assert.equal(value([{...dec, merchant:'해외 이용'}, jan]), 0);
  assert.equal(value([{...dec, amount:99999}, jan]), 0);
  assert.equal(value([dec, {...jan,amount:30000}, {...ott,amount:7000}]), 10000);
  pass++;
}
console.log(`\n${pass}/${cases.length + 3} 케이스 통과`);