import assert from 'node:assert/strict';
import {test} from 'node:test';
import {attachRuleTerms, benefitShape, issueTarget, merchantOnly} from './rule-terms.mjs';

test('가맹점 이름만 나열한 적용처만 가맹점 목록으로 본다', () => {
  for (const place of ['스타벅스·투썸플레이스·커피빈·폴바셋(국내 매장, 스타벅스 공식 앱 사이렌오더 포함)', '아웃백·빕스·애슐리', '넷플릭스·왓챠·유튜브·멜론·지니 정기결제', '이마트·롯데마트'])
    assert.equal(merchantOnly(place), true, place);
  for (const place of ['음식점 업종(주점 제외)', '편의점(GS25·CU)', '시내버스·지하철·택시', '스타벅스·투썸·커피빈 등 커피전문점', '전 가맹점', '1만원 이상 결제(전월 10만원 이상 3천원 한도)', 'FOOD(음식점·베이커리), SHOPPING(백화점·대형마트)'])
    assert.equal(merchantOnly(place), false, place);
});

test('건당 혜택 한도와 1회 이용금액 한도를 나눠 읽는다', () => {
  assert.equal(benefitShape({place: '커피', limits: '1~10월 11,000원·11~12월 22,000원, 건당 3,300원'}).perPaymentCap, 3300);
  const visit = benefitShape({place: '외식', limits: '통합 월 1회(150만원 이상 2회) · 1회 이용금액 10만원'});
  assert.equal(visit.perPaymentSpendCap, 100000);
  assert.equal(visit.perPaymentCap, null, '이용금액 한도를 혜택 한도로 읽지 않는다');
  assert.equal(benefitShape({place: '커피', conditions: ['건당 1만원 이상 결제 시']}).perPaymentCap, null, '최소 결제 조건은 한도가 아니다');
  assert.equal(benefitShape({place: '영화', cap: 4000, capScope: '건'}).perPaymentCap, 4000);
  assert.equal(benefitShape({place: '커피', perPaymentCap: 2500, limits: '건당 3,300원'}).perPaymentCap, 2500, '정리본 칸이 먼저');
});

test('발급 대상 제한은 정리본 칸이 먼저, 없으면 카드 이름으로', () => {
  assert.equal(issueTarget({name: 'Hola ISIC 국제학생증 체크카드'}), '국제학생증 소지자');
  assert.equal(issueTarget({name: '용인시민카드(신용)'}), '해당 지역 주민');
  assert.equal(issueTarget({name: '아무카드', terms: {issueTarget: '용인시 거주자'}}), '용인시 거주자');
  assert.equal(issueTarget({name: '신한카드 Mr.Life'}), null);
});

test('계산 규칙에 정리본 조건을 붙이고, 맞추지 못한 기계 변환 규칙만 표시한다', () => {
  const card = {
    id: 'x', name: '테스트 카드',
    terms: {benefits: [{label: '커피', place: '스타벅스·투썸플레이스·커피빈', value: '55%', limits: '건당 3,300원'}]},
    spendingPlans: [{verified: true, minimumSpend: 300000, groups: [], rules: [
      {id: 'a', label: '커피 55%', ratePercent: 55, monthlyCap: 11000, groupIds: [], note: '상품설명서 혜택 표에서 변환 · 월 한도 11,000원'},
      {id: 'b', label: '주유 5%', ratePercent: 5, monthlyCap: 5000, groupIds: [], note: '상품설명서 혜택 표에서 변환 · 월 한도 5,000원'},
      {id: 'c', label: '해외 2%', ratePercent: 2, monthlyCap: 5000, groupIds: [], note: '손 검수'},
    ]}],
  };
  const [out] = attachRuleTerms([card]).cards;
  const [coffee, fuel, abroad] = out.spendingPlans[0].rules;
  assert.equal(coffee.perPaymentCap, 3300);
  assert.equal(coffee.merchantOnly, true);
  assert.equal(coffee.place, '스타벅스·투썸플레이스 등');
  assert.equal(fuel.termsMatched, false);
  assert.equal(abroad.termsMatched, undefined, '손 검수 규칙은 표시하지 않는다');
});
