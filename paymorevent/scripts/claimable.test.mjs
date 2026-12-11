// 카드 계산기 '받을 혜택' 판정(lib/claimable.ts) 검사. 실행: node --test scripts/claimable.test.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createJiti} from 'jiti';

const jiti = createJiti(import.meta.url, {moduleCache: false, alias: {'@': new URL('..', import.meta.url).pathname}});
const {claimOf, daysNeeded, hasPersonalTerms, lastChecked, namedTarget} = await jiti.import('../lib/claimable.ts');
const T = '2026-12-11';
const ev = (x = {}) => ({id: 'x', kind: 'card', issuer: '하나카드', title: '커피 5천원 할인', benefitText: '', description: '', requirements: ['응모 후 3만원 이상 결제'], tags: [],
  startsAt: '2026-12-01', endsAt: '2026-12-31', verifiedAt: '2026-12-10', verificationLevel: 'official_detail', status: 'active', ...x});
const attend = {title: '12월 출석 챌린지! 13회 출석 시 50만원', requirements: ['ID당 1일 1회 출석'], endsAt: '2026-12-13'};

test('출석 일수가 남은 날보다 많으면 이미 참여 중일 때만', () => {
  assert.equal(claimOf(ev(attend), true, T).kind, 'late');
  assert.equal(claimOf(ev(attend), true, '2026-12-01').kind, 'now');   // 1~13일 = 13일, 딱 채울 수 있음
  assert.equal(claimOf(ev(attend), true, '2026-12-02').kind, 'late');
});
test('하루 한 번인지 모르는 횟수·개월은 세지 않음', () => {
  assert.equal(daysNeeded(ev({title: '13회 출석 시 쿠폰', requirements: []})), null);
  assert.equal(daysNeeded(ev({title: 'OTT 2개월 연속 정기결제'})), null);
  assert.equal(daysNeeded(ev({title: '3일 연속 이용 시 5배'})), 3);
});
test('2주 넘었거나 제목만 알면 재확인 중, 대상이 안 적혔으면 단정하지 않음', () => {
  assert.equal(claimOf(ev(), true, T).kind, 'now');
  assert.equal(claimOf(ev(), false, T).kind, 'cond');
  assert.equal(claimOf(ev({verifiedAt: '2026-11-27'}), true, T).kind, 'now');    // 14일째
  assert.equal(claimOf(ev({verifiedAt: '2026-11-26'}), true, T).kind, 'check');
  assert.equal(claimOf(ev({verificationLevel: 'official_list', description: '공식 목록의 행사명·기간을 확인했습니다.', requirements: []}), true, T).kind, 'check');
});
test('시작 전 이벤트와 가장 최근 확인일', () => {
  assert.deepEqual(claimOf(ev({startsAt: '2026-12-15'}), true, T), {kind: 'soon', why: '12월 15일 시작'});
  assert.equal(lastChecked(ev({verifiedAt: '2026-11-01', detailVerifiedAt: '2026-12-05T10:00:00'})), '2026-12-05');
});
test('공지에 개인 신용·체크카드가 대상이라고 적힌 경우만 대상으로 봄', () => {
  const card = (x = {}) => ({type: 'credit', brands: ['Visa'], name: '테스트', issuer: 'KB국민카드', ...x});
  const o = line => ev({requirements: [line]});
  assert.equal(namedTarget(card(), o('KB국민 개인 신용/체크카드 고객')), true);
  assert.equal(namedTarget(card({type: 'debit'}), o('롯데 개인 신용카드로 결제')), false);
  assert.equal(namedTarget(card(), o('KB국민 JCB 개인 신용카드 고객')), false);
  assert.equal(namedTarget(card({brands: ['국내전용']}), o('KB국민 개인 신용카드, 비씨 제외')), false);
  assert.equal(namedTarget(card({brands: ['국내전용', 'Visa']}), o('KB국민 Visa 개인 신용카드')), false);
  assert.equal(namedTarget(card({brands: []}), o('KB국민 개인 신용카드 고객, 제외 카드: 기업, 비씨')), false);
  assert.equal(namedTarget(card({brands: ['국내전용', 'Visa']}), o('국내외겸용 개인 신용카드')), false);
  assert.equal(namedTarget(card(), o('응모 후 3만원 이상 결제')), false);
});
test('이용 이력·초대 조건이 있으면 지금 시작 가능이라고 하지 않음', () => {
  assert.equal(hasPersonalTerms(ev({requirements: ['이전 6개월 해당 서비스 결제 이력 없음']})), true);
  assert.equal(claimOf(ev({requirements: ['첫 결제 고객']}), true, T).kind, 'cond');
  assert.equal(hasPersonalTerms(ev()), false);
});
