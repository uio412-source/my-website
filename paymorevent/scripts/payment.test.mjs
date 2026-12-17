import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createJiti} from 'jiti';

const jiti = createJiti(import.meta.url);
const {defaults, buildIndex, rank, evaluate, limits, parseBenefit, numberKR} = await jiti.import('../lib/payment.ts');
const {matchEvents} = await jiti.import('../lib/payment-events.ts');
const calculate = (title, detail = '', patch = {}) =>
  evaluate(parseBenefit({category: '커피', title, detail}), {...defaults, ...patch});
const cards = JSON.parse(readFileSync(new URL('../dist/card-list.json', import.meta.url))).cards;
const index = buildIndex(cards);
const results = (patch = {}, mine = [], deals = []) => rank(cards, index, {...defaults, ...patch}, mine, deals).rows;

test('한도, 횟수, 최소 결제금액', () => {
  assert.equal(numberKR('2만 5천원'), 25000);
  assert.equal(limits('월 5천원').cap, 5000);
  assert.equal(limits('월 1만원 / 최대 3만원').cap, 10000);
  assert.equal(limits('1만원 한도').cap, 10000);
  const l = limits('건당 1천원 일 1회 월 3회 월 한도 2천원');
  assert.deepEqual([l.daily, l.monthly, l.cap, l.monthMax], [1, 3, 1000, 2000]);
  assert.equal(limits('한도 없음 · 전월실적 무관').cap, Infinity);
  assert.equal(calculate('10% 할인', '1회 이용금액 1만원 한도').value, 1000);
  assert.equal(calculate('10% 할인', '건당 6만원 이상').value, 0);
});
test('원화 환산과 숫자 경계', () => {
  assert.equal(calculate('1,500원당 1마일').value, 495);
  assert.equal(calculate('1,000원당 2P', '', {point: 2}).value, 200);
  assert.equal(calculate('호텔 1,000원당 2P').value, 800);
  assert.equal(calculate('항공 1,500원당 1마일', '', {airline: 20}).value, 660);
  // 아시아나 제휴카드는 2026-12-17 결제분부터 스카이패스 1:0.82 적립 → 100마일 × 15원 × 0.82
  assert.equal(calculate('아시아나 1,000원당 1마일', '', {amount: 100000}).value, 1230);
  assert.equal(calculate('대한항공 1,500원당 1마일 또는 아시아나 1,000원당 1마일', '', {amount: 100000}).value, 990);
  assert.equal(calculate('월 5천원').value, 5000);
  assert.equal(calculate('최대 8,000원').value, 8000);
  assert.equal(calculate('GS25 10% 캐시백').value, 5000);
  assert.equal(calculate('스마일페이 5% 할인').value, 2500);
  for (const t of ['무이자할부', '수수료 면제', '발레파킹', '라운지']) assert.equal(calculate(t + ' 1만원').value, 0);
});
test('구간 선택 및 최저 구간 추정', () => {
  const table = '3만원 이상 5만원 미만 5% · 5만원 이상 10%';
  assert.deepEqual(calculate(table), {value: 5000, estimated: false});
  assert.deepEqual(calculate(table, '', {amount: 20000}), {value: 1000, estimated: true});
});
test('빌드한 카드 전체와 실데이터 검산', () => {
  assert.equal(index.rules.length, cards.length);
  assert.deepEqual(new Set(index.categories), new Set(cards.flatMap((c) => c.benefits.map((b) => b.category))));
  const rows = results();
  for (const [id, value] of [
    ['bc-102040', 5000],
    ['mg-101353', 500],
    ['mg-deonaun', 6000],
    ['bc-104452', 495],
  ]) {
    const row = rows.find((r) => r.card.id === id);
    assert.equal(row?.base, value, id);
    console.log(id, row.b.title, row.base);
  }
  for (const rules of index.rules) for (const r of rules) assert.ok(Number.isFinite(evaluate(r, defaults).value));
  assert.ok(results({fee: 'free'}).every((r) => r.card.annualFeeMin === 0));
  assert.ok(results({type: 'debit'}).every((r) => r.card.type === 'debit'));
  assert.equal(results({mine: true}, ['bc-102040']).length, 1);
  assert.ok(results({qualified: false}).every((r) => !r.card.minimumSpend));
  assert.ok(
    results({category: '아파트관리비'}).every((r) => r.card.paymentEligibility['관리비'].benefit === 'allowed'),
  );
});
test('가맹점, 이벤트 기간, 대상 카드, 중복 가산 차단', () => {
  const offer = {
    issuer: 'BC 바로카드',
    kind: 'card',
    title: '테스트카페 10% 할인',
    benefitText: '10% 할인',
    cardIds: ['bc-102040'],
    endsAt: '2999-01-01',
  };
  const q = {...defaults, merchant: '테스트카페'};
  const deals = matchEvents(
    [
      offer,
      offer,
      {...offer, title: '테스트카페 종료', endsAt: '2000-01-01'},
      {...offer, title: '테스트카페 예정', startsAt: '2998-01-01'},
    ],
    q,
  );
  assert.equal(deals.length, 1);
  assert.equal(results(q, [], deals).find((x) => x.card.id === 'bc-102040').total, 10000);
  assert.equal(matchEvents([{...offer, entryRequired: true}], q)[0].value, 0);
});

test('원문에 금액이 빠진 커피 혜택과 두 구간 정액표', () => {
  const rows = results();
  for (const [id, value] of [
    ['lotte-P13571-A13571', 5000],
    ['nh-90010172', 2500],
    ['hana-18899', 500],
    ['internet-7', 150],
  ]) {
    assert.equal(rows.find((r) => r.card.id === id)?.base, value, id);
  }
  assert.equal(calculate('ONE PICK 캐시백', '건당 3천원/1만원 이상 시 100원/500원', {amount: 5000}).value, 100);
});
