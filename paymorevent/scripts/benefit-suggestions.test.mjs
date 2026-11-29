import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {mineSuggestions, suggestionReward, suggestionSpend} from '../lib/benefit-suggestions.ts';

const json = path => JSON.parse(readFileSync(new URL(path, import.meta.url)));
const feed = json('../data/benefit-suggestions.json');
const catalog = json('../data/catalog-snapshot.json').cards;
const sourceEvent = {
  id:'lotte-202611-overseas-11man', issuer:'롯데카드', kind:'card', verificationLevel:'official_detail',
  status:'active', startsAt:'2026-11-06', endsAt:'2026-12-31', verifiedAt:'2026-11-28',
  sourceUrl:'https://www.lottecard.co.kr/app/LPBNFDA_V300.lc?evnBultSeq=11390'
};
const supportEvent = {
  ...sourceEvent, id:'lotte-trip-to-loca-2026', startsAt:'2026-01-01',
  sourceUrl:'https://www.lottecard.co.kr/app/LPBNFDA_V300.lc?evnBultSeq=8011'
};
const day = feed.suggestions[0].verifiedAt;
const events = [sourceEvent,supportEvent];
const card = id => catalog.find(c => c.id === id);
const [first, second] = feed.suggestions;
const ams = card(first.cardId);
const resolve = (cards, all = events, when = day, data = feed) => mineSuggestions(data, cards, all, when);

test('real card resolves for registered exact Mastercard, with points and cumulative threshold', () => {
  const [one] = resolve([ams]);
  assert.equal(one.data.id,first.id);
  assert.equal(one.verifyBrand,false);
  assert.equal(suggestionSpend(one.data),'80만원 이상 누적 결제');
  assert.equal(suggestionReward(one.data),'11만 네이버페이P');
  assert.match(one.data.cardBenefit,/월 한도는 전월 지정 쇼핑액의 5%/);
  assert.equal(resolve([]).length,0);
  assert.equal(resolve([{...ams,id:'similar-card'}]).length,0);
  assert.equal(resolve([{...ams,brands:['Visa']}]).length,0);
  assert.equal(resolve([{...ams,type:'debit'}]).length,0);
});

test('Trip to LOCA needs both live issuer offers, dedupes verified variants and never treats AMEX as Mastercard', () => {
  const mixed = card(second.cardId), one = card(second.variantCardIds[0]);
  assert.equal(resolve([mixed])[0].verifyBrand,true);
  assert.equal(resolve([one,mixed])[0].verifyBrand,false);
  assert.equal(resolve([one,mixed]).length,1);
  assert.equal(resolve([one],[sourceEvent]).length,0);
  assert.equal(resolve([one],[sourceEvent,{...supportEvent,endsAt:'2026-11-30'}]).length,0);
  assert.equal(resolve([card('lotte-P15678-A15678')]).length,0);
});

test('expired, upcoming, stale-source, non-detailed and mismatched source records are hidden', () => {
  assert.equal(resolve([ams],events,'2026-12-31').length,1);
  assert.equal(resolve([ams],events,'2027-01-01').length,0);
  assert.equal(resolve([ams],events,'2026-11-28').length,0);
  for (const e of [
    {...sourceEvent,status:'ended'},
    {...sourceEvent,verifiedAt:'2026-12-01'},
    {...sourceEvent,verificationLevel:'official_list'},
    {...sourceEvent,sourceUrl:'https://www.lottecard.co.kr/fake'},
  ]) assert.equal(resolve([ams],[e],'2026-11-30').length,0);
  assert.equal(resolve([ams],events,day,{schemaVersion:1,suggestions:[{...first,eventReward:{amount:110000,unit:'cash'}},null]}).length,0);
});
