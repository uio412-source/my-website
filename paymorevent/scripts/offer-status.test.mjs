// 이벤트 상태 표시(lib/catalog-model.ts offerStatus) 검사. 실행: node --test scripts/offer-status.test.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createJiti} from 'jiti';

const jiti = createJiti(import.meta.url, {moduleCache: false, alias: {'@': new URL('..', import.meta.url).pathname}});
const {offerStatus, activeOffer} = await jiti.import('../lib/catalog-model.ts');
const T = '2026-12-19';
const ev = (x = {}) => ({id: 'x', kind: 'card', issuer: '삼성카드', title: 'T 라이트 삼성카드 추가할인', benefitText: '', description: '', requirements: [], tags: [],
  startsAt: '2026-10-01', endsAt: '2026-12-31', status: 'active', ...x});

test('종료일이 지난 조건 재확인 이벤트는 상세에서도 종료', () => {
  assert.equal(offerStatus(ev({status: 'needs_review', endsAt: '2026-10-31'}), T), '종료');
  assert.equal(offerStatus(ev({status: 'needs_review', endsAt: '2026-12-18'}), T), '종료');
});
test('종료일 전이거나 종료일이 없으면 조건 재확인 그대로', () => {
  assert.equal(offerStatus(ev({status: 'needs_review', endsAt: '2026-12-19'}), T), '조건 재확인');
  assert.equal(offerStatus(ev({status: 'needs_review', endsAt: null}), T), '조건 재확인');
  assert.equal(activeOffer(ev({status: 'needs_review'}), T), false);
});
test('공식 이벤트 목록·진행 중·예정은 그대로', () => {
  assert.equal(offerStatus(ev({status: 'official_hub', startsAt: null, endsAt: null}), T), '공식 이벤트 목록');
  assert.equal(offerStatus(ev(), T), '진행 중');
  assert.equal(offerStatus(ev({startsAt: '2026-12-20'}), T), '예정');
  assert.equal(offerStatus(ev({status: 'expired', endsAt: '2027-01-31'}), T), '종료');
});
