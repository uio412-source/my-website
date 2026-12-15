// 동일 상품군 묶음 처리 테스트 — 같은 상품군에서 혜택까지 같은 카드만 한 줄로 묶이는지 확인한다.
//   node scripts/card-bundles.test.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {createJiti} from 'jiti';

const jiti = createJiti(import.meta.url);
const {seriesKey, benefitShape, sameBenefits, bundleKey, bundleCards, rowCount} = await jiti.import('../lib/card-bundles.ts');
const {listCard} = await jiti.import('./card-list.mjs');

// 카드 한 장을 목록 데이터(card-list.json)와 같은 필드로 만든다.
const benefit = (title, detail, rate = null, minimumSpend = null) => ({category: '기타', title, detail, rate, minimumSpend});
const card = (patch = {}) => ({
  id: 'test-1', issuer: 'iM뱅크', issuerGroup: 'BC', name: '테스트카드', type: 'credit',
  annualFeeMin: 0, minimumSpend: null, brands: ['국내전용'],
  benefits: [benefit('6대 홈쇼핑 할인 서비스', '6대 홈쇼핑 이용액의 6% 할인 · GS홈쇼핑, 현대홈쇼핑, 롯데홈쇼핑', '6%')],
  ...patch,
});
const imCredit = card({id: 'im-credit', name: '부자되세요 홈쇼핑카드(신용)', type: 'credit', annualFeeMin: 5000});
const imDebit = card({id: 'im-debit', name: '부자되세요 홈쇼핑카드(체크)', type: 'debit', annualFeeMin: 0, minimumSpend: 100000});
const imCreditTwin = card({...imCredit, id: 'im-credit-twin', annualFeeMin: 7000});
const busan = card({
  id: 'busan-1', issuer: '부산은행', name: 'BNK 부자되세요 홈쇼핑카드', minimumSpend: 200000,
  benefits: [benefit('한 장의 카드로 폭 넓게 즐기는 쇼핑 특화 카드', '한 장의 카드로 폭 넓게 즐기는 쇼핑 특화 카드')],
});
const apartmentNh = card({
  id: 'nh-apt', issuer: 'NH농협카드', name: '부자되세요 아파트카드(비씨)',
  benefits: [benefit('아파트관리비 할인', '전월 실적 40만원 이상 5천원 / 80만원 이상 1만원'), benefit('생활 할인', '하나로마트·클럽 등 5% 할인', '5%')],
});
const apartmentIm = card({
  id: 'im-apt', name: '부자되세요 아파트카드',
  benefits: [benefit('아파트 관리비 최대 1만원 할인', '전월실적 30만원 이상 5천원 / 60만원 이상 1만원'), benefit('생활서비스 5% 할인', '병원 업종 5% 청구할인, 약국 업종 5% 청구할인', '5%')],
});

test('상품군 이름: 발급사 접두어와 괄호 부가표기를 떼고 같은 상품군을 알아본다', () => {
  assert.equal(seriesKey('부자되세요 홈쇼핑카드(신용)'), seriesKey('부자되세요 홈쇼핑카드(체크)'));
  assert.equal(seriesKey('부자되세요 홈쇼핑카드(신용)'), seriesKey('부자되세요 홈쇼핑카드'));
  assert.equal(seriesKey('BNK 부자되세요 홈쇼핑카드'), seriesKey('부자되세요 홈쇼핑카드'));
  assert.equal(seriesKey('iM 부자되세요 홈쇼핑카드(신용)'), seriesKey('부자되세요 홈쇼핑카드'));
  // 다른 상품군은 다른 이름
  assert.notEqual(seriesKey('부자되세요 홈쇼핑카드'), seriesKey('부자되세요 아파트카드'));
  assert.notEqual(seriesKey('부자되세요 더 마일리지(체크)'), seriesKey('부자되세요 홈쇼핑카드'));
});

test('혜택 비교: 문구만 다르게 적은 같은 혜택은 같고, 요율·조건이 다르면 다르다', () => {
  // 실제 카드 DB(IBK·iM 국민행복카드)처럼 같은 상품을 은행별로 다르게 적은 문구
  const a = card({benefits: [benefit('의료 5% 청구할인', '병/의원·조산원 등; 대상: 산후조리원 업종(정부지원금 제외) 5% 청구할인 - 월 2회, 월 최대 20, 000원 한도', '5%')]});
  const b = card({benefits: [benefit('의료 5% 할인', '병/의원·조산원 등; 대상: 산후조리원 업종 (정부지원금 제외) 5% 청구할인 월 2회, 월 최대 2만원 한도', '5%')]});
  const c = card({benefits: [benefit('의료 3% 할인', '병/의원·조산원 등; 대상: 산후조리원 업종 (정부지원금 제외) 3% 할인(캐시백) 월 2회, 월 최대 1만5천원 한도', '3%')]});
  assert.equal(sameBenefits(a, b), true, '같은 혜택을 다르게 적은 경우');
  assert.equal(sameBenefits(a, c), false, '요율이 다르면 다른 혜택');
  // 혜택 줄 수가 다르면 비교하지 않는다
  assert.equal(sameBenefits(a, card({benefits: [...a.benefits, benefit('커피 20% 할인', '스타벅스 20% 할인', '20%')]})), false);
  // 소개 문구만 있는 카드는 혜택 구조가 같아도 '같은 혜택'으로 보지 않는다
  const plain = card({benefits: [benefit('쇼핑 특화 카드', '쇼핑 특화 카드')]});
  assert.equal(bundleKey(plain), null);
});

test('같은 상품군과 6%여도 신용·체크는 따로, 같은 조건의 신용 변형만 묶는다', () => {
  const bundles = bundleCards([imCredit, imDebit, imCreditTwin]);
  assert.deepEqual(bundles.map(bundle => bundle.members.map(member => member.id)), [['im-credit', 'im-credit-twin'], ['im-debit']]);
  assert.equal(bundleCards([imCredit, {...imDebit, minimumSpend: null}]).length, 2, '요약에 실적이 누락되어도 분리');
});
test('카드 종류가 같아도 실적·혜택별 실적·정액 한도가 다르면 따로 남긴다', () => {
  assert.equal(sameBenefits(imCredit, {...imCredit, minimumSpend: 200000}), false);
  const limit = (detail, cap, minimumSpend) => card({benefits: [{...benefit('6대 홈쇼핑 할인', detail, '6%', minimumSpend), cap}]});
  const detail = '대상 홈쇼핑 이용액 6% 할인, 월 최대 5만원 한도';
  assert.equal(sameBenefits(limit(detail, '5만원', 200000), limit(detail, '3만원', 200000)), false);
  assert.equal(sameBenefits(limit(detail, null, 200000), limit(detail, null, 100000)), false);
  assert.equal(sameBenefits(limit(detail, null, 200000), limit(detail.replace('5만원', '3만원'), null, 200000)), false);
});
test('혜택이 다른 같은 접두어 카드는 묶지 않는다 — 부자되세요 아파트카드(농협 40/80만원 · iM 30/60만원)', () => {
  assert.equal(seriesKey(apartmentNh.name), seriesKey(apartmentIm.name), '상품군 이름은 같다');
  assert.equal(sameBenefits(apartmentNh, apartmentIm), false, '혜택 대상·조건이 달라 같은 혜택이 아니다');
  const bundles = bundleCards([apartmentNh, apartmentIm]);
  assert.equal(bundles.length, 2);
  assert.ok(bundles.every(bundle => bundle.members.length === 1));
});

test('혜택 문구가 소개 한 줄뿐인 카드는 내용이 같은지 알 수 없어 묶지 않는다', () => {
  const plain = (id, patch) => card({id, issuer: '부산은행', name: '부자되세요 홈쇼핑카드',
    benefits: [benefit('쇼핑 특화 카드', '쇼핑 특화 카드')], ...patch});
  assert.equal(bundleKey(plain('a')), null);
  assert.equal(bundleCards([plain('a'), plain('b', {type: 'debit'})]).length, 2);
});

test('혜택이 같아도 카드사 묶음이 다르면 묶지 않는다', () => {
  const samsung = card({id: 'samsung-1', issuer: '삼성카드', issuerGroup: '삼성', name: '부자되세요 홈쇼핑카드'});
  const sc = card({id: 'sc-1', issuer: 'SC제일은행', issuerGroup: '기타', name: '부자되세요 홈쇼핑카드'});
  assert.equal(bundleCards([samsung, sc]).length, 2);
});

test('한 상품군 안에서 혜택이 같은 카드만 골라 묶고, 나머지는 따로 남긴다', () => {
  const bundles = bundleCards([imCredit, apartmentNh, imCreditTwin, busan]);
  assert.equal(bundles.length, 3);
  assert.deepEqual(bundles.map(bundle => bundle.members.map(member => member.id)), [['im-credit', 'im-credit-twin'], ['nh-apt'], ['busan-1']]);
});

test('혜택 구조(줄 수·요율)가 같아도 문구가 판이하면 따로 — 요율만 같은 남의 상품을 묶지 않는다', () => {
  const coffee = card({id: 'coffee', name: '부자되세요 커피카드', benefits: [benefit('커피 5% 할인', '스타벅스·투썸 5% 할인', '5%')]});
  const fuel = card({id: 'fuel', name: '부자되세요 커피카드', benefits: [benefit('주유 5% 할인', 'GS칼텍스·S-OIL 5% 할인', '5%')]});
  assert.equal(benefitShape(coffee), benefitShape(fuel));
  assert.equal(sameBenefits(coffee, fuel), false);
  assert.equal(bundleCards([coffee, fuel]).length, 2);
});

test('줄 수: 같은 카드의 변형(카드상품 키)과 묶음까지 접은 수를 센다', () => {
  const variant = card({id: 'kb-1', issuer: 'KB국민카드', issuerGroup: '국민', name: '틴업 체크카드', familyId: 'family-kb-1', familyName: '틴업 체크카드', type: 'debit'});
  const variant2 = card({id: 'kb-2', issuer: 'KB국민카드', issuerGroup: '국민', name: '틴업 체크카드(빛나핑)', familyId: 'family-kb-1', familyName: '틴업 체크카드', type: 'debit'});
  const cards = [imCredit, imDebit, variant, variant2, apartmentNh];
  assert.equal(rowCount(cards), 4, '부자되세요 홈쇼핑 2장 → 2줄, 틴업 변형 2장 → 1줄, 아파트카드 1줄');
  assert.equal(rowCount([]), 0);
});

test('실제 카드 DB: 부자되세요 계열은 혜택이 같은 카드만 한 줄로 묶인다', async t => {
  const snapshot = JSON.parse(await readFile(new URL('../data/catalog-snapshot.json', import.meta.url), 'utf8'));
  const images = JSON.parse(await readFile(new URL('../data/card-images.json', import.meta.url), 'utf8'));
  // 목록 화면이 받는 것과 같은 요약 카드로 판정한다
  const cards = snapshot.cards.map(entry => listCard(entry, images));
  const families = new Map();
  for (const entry of cards) families.set(entry.issuer + '|' + (entry.familyId ?? entry.type + '|' + entry.name.toLowerCase().replace(/[\s·]/g, '')), entry);
  const rows = bundleCards([...families.values()]);
  assert.ok(rows.length <= families.size, '묶으면 줄이 늘지 않는다');

  const homeShopping = rows.filter(bundle => seriesKey(bundle.card.name) === seriesKey('부자되세요 홈쇼핑카드'));
  const ids = homeShopping.flatMap(bundle => bundle.members.map(member => member.id));
  if (!ids.includes('im-311621') || !ids.includes('im-311651')) {
    t.skip('부자되세요 홈쇼핑카드(iM 신용·체크)가 DB에 없어 확인을 건너뜁니다');
    return;
  }
  // BC 공시: iM 신용/체크 전월실적 20/10만원, 월 통합 한도 30/18만원.
  const imCreditRow = homeShopping.find(bundle => bundle.members.some(member => member.id === 'im-311621'));
  const imDebitRow = homeShopping.find(bundle => bundle.members.some(member => member.id === 'im-311651'));
  assert.notEqual(imCreditRow, imDebitRow);
  const busanBundle = homeShopping.find(bundle => bundle.members.some(member => member.id === 'busan-0600000031'));
  assert.equal(busanBundle.members.length, 1);

  // 조건이 다른 아파트카드(농협 40/80만원 · iM 30/60만원)는 서로 다른 줄
  const apartment = rows.filter(bundle => bundle.members.some(member => member.id === 'nh-90000371' || member.id === 'im-311744'));
  assert.equal(apartment.length, 2);
});
