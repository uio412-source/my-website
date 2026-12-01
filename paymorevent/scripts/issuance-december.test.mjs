import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
registerHooks({resolve(spec, ctx, next) {
  try { return next(spec, ctx); }
  catch (err) { if (spec.startsWith('.') && !/\.[a-z]+$/.test(spec)) return next(spec + '.ts', ctx); throw err; }
}});
const {judge, ruleLine, EMPTY_PROFILE, issuerKey} = await import('../lib/issuance-events.ts');
const {events} = JSON.parse(readFileSync(new URL('../data/issuance-events.json',import.meta.url), 'utf8'));
const byId = id => events.find(e => e.id === 'naver-' + id);
const ibk = byId('20261124003002404251'), hana = byId('20261124003003880019');
const now = '2026-12-20', clear = {...EMPTY_PROFILE, noPayment:true, noReward:true};
test('IBK core spend and issuer-wide fixed payment window are distinct from the subminimum', () => {
  assert.match(ibk.spendCondition, /20만원.*간편결제 1만원/);
  assert.equal(issuerKey(ibk.issuer), 'IBK기업은행');
  assert.match(ruleLine(ibk), /신용카드 전체.*직전 2년/);
  assert.equal(judge(ibk, {...clear, noPayment:false, lastPayment:'2026-06-01',targetCardUnused:true},now).status, 'blocked');
  assert.equal(judge(ibk, {...clear, noPayment:false, lastPayment:'2026-11-30'},now).status, 'blocked');
  assert.equal(judge(ibk, {...clear, noPayment:false, lastPayment:'2026-05-31'},now).status, 'ok');
  assert.equal(judge(ibk, {...clear, noPayment:false, lastPayment:'2026-12-05'},now).manualReview, true);
  assert.equal(judge(ibk, {...clear, noReward:false, lastReward:'2024-11-01'},now).status, 'unknown');
});
test('Hana fixed reward date remains in the compact summary without turning it into N rolling months', () => {
  assert.equal(hana.noRewardMonths, null);
  assert.match(ruleLine(hana), /2024\.01\.01/);
  assert.match(hana.benefitText, /기본 3만P.*최대 22만원/);
  assert.match(hana.note, /리볼빙/);
  assert.equal(judge(hana, {...clear, noReward:false, lastReward:'2023-12-31'},now).status, 'ok');
  assert.equal(judge(hana, {...clear, noReward:false, lastReward:'2024-01-01'},now).manualReview, true);
});
