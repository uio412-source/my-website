// 발급 지원금 배지(scripts/issuance-badges.mjs) — 카드 매칭·기간·최대 금액 선택 검사
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {buildIssuanceBadges} from './issuance-badges.mjs';

const snapshot = {cards: [
  {id: 'kb-1', issuer: 'KB국민카드', name: 'KB국민 WE:SH Travel', familyName: 'WE:SH Travel'},
  {id: 'kb-2', issuer: 'KB국민카드', name: 'KB국민 굿데이카드', familyName: '굿데이카드'},
  {id: 'sh-1', issuer: '신한카드', name: '신한카드 Deep Dream', familyName: 'Deep Dream'},
  {id: 'old-1', issuer: '신한카드', name: '신한카드 단종', discontinuedAt: '2026-01-01'},
]};
const event = (patch) => ({
  id: 'e', source: '아정당', issuer: 'KB국민카드', cardName: null, title: '', benefitAmount: 100000,
  startsAt: '2026-12-01', endsAt: '2026-12-31', url: 'https://example.com', ...patch,
});

test('카드 이름이 적힌 이벤트만 그 카드에 붙는다', () => {
  const data = buildIssuanceBadges(snapshot, {updatedAt: '2026-12-01', events: [
    event({id: 'e1', cardName: 'KB국민 WE:SH Travel 카드, KB국민 굿데이카드', benefitAmount: 500000}),
  ]}, '2026-12-05');
  assert.equal(data.cards['kb-1'].amount, 500000);
  assert.equal(data.cards['kb-2'].amount, 500000);
  assert.equal(data.cards['sh-1'], undefined);
});

test('카드사 이름뿐인 이벤트는 카드별 배지에 붙이지 않는다', () => {
  const data = buildIssuanceBadges(snapshot, {updatedAt: '2026-12-01', events: [
    event({id: 'e2', cardName: 'KB국민카드', benefitAmount: 1030000}),
  ]}, '2026-12-05');
  assert.equal(Object.keys(data.cards).length, 0);
});

test('끝난 이벤트·단종 카드는 빼고, 같은 카드는 더 큰 금액', () => {
  const data = buildIssuanceBadges(snapshot, {updatedAt: '2026-12-01', events: [
    event({id: 'e3', cardName: '신한카드 Deep Dream', benefitAmount: 300000, issuer: '신한카드'}),
    event({id: 'e4', cardName: '신한카드 Deep Dream', benefitAmount: 200000, issuer: '신한카드', endsAt: '2026-11-30'}),
    event({id: 'e5', cardName: '신한카드 단종', benefitAmount: 900000, issuer: '신한카드'}),
  ]}, '2026-12-05');
  assert.equal(data.cards['sh-1'].amount, 300000);
  assert.equal(data.cards['old-1'], undefined);
});
