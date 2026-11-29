import assert from 'node:assert/strict';
import {test} from 'node:test';
import {listCard} from './card-list.mjs';
import {attachTerms} from './card-terms.mjs';

const c = {id:'ibk-756545', issuer:'IBK기업은행', name:'Shopping &amp Joy (쇼핑앤조이)', type:'credit', minimumSpend:null, benefits:[]};
const t = {cardId:c.id, name:'Shopping & Joy (쇼핑앤조이)', cardType:'credit', minimumSpend:300000, benefits:[{label:'할인', minimumSpend:200000}]};
const connected = (card, terms) => attachTerms([card], [terms]).cards[0];

test('same card with escaped ampersand receives official terms; filter sees the first tier', () => {
  const card = connected(c, t);
  assert.equal(card.terms.name, t.name);
  assert.equal(listCard(card, {}).minimumSpend, 200000);
  assert.ok(!('terms' in listCard(card, {})));
});

test('different product or credit/debit mismatch does not override list eligibility', () => {
  assert.equal(listCard(connected(c, {...t, name:'다른 상품'}), {}).minimumSpend, null);
  assert.equal(listCard(connected(c, {...t, cardType:'debit'}), {}).minimumSpend, null);
});

test('a zero does not replace a known positive gate from the catalogue', () => {
  assert.equal(listCard(connected({...c, minimumSpend:500000}, {...t, minimumSpend:0}), {}).minimumSpend, 500000);
  const zero = {...t, minimumSpend:0, benefits:[{label:'할인', minimumSpend:0}]};
  assert.equal(listCard(connected(c, zero), {}).minimumSpend, null);
  assert.equal(listCard(connected(c, {...zero, spendBasis:'전월 이용실적 조건 없음'}), {}).minimumSpend, 0);
});
