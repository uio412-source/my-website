import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {test} from 'node:test';
import {listCard} from './card-list.mjs';
import {markTermsExclusion} from './picking-review.mjs';
registerHooks({resolve(s,c,next){try{return next(s,c)}catch(e){if(e.code==='ERR_MODULE_NOT_FOUND'&&s.startsWith('.'))return next(s+'.ts',c);throw e;}}});
const {bestPicking,pickingExclusion,pickingExcluded,benefitRowExcluded}=await import('../lib/catalog-model.ts');
const card={id:'fixture',benefits:[],rewardModelComplete:true};
const rate=(label,rewardUnits,note='')=>({label,rewardUnits,note,spendUnit:100,rewardUnit:'원',unitValue:1,verified:true,minimumSpend:0,monthlyCapValue:null});

test('list and detail exclude actual onsite discounts but retain statement discounts',()=>{
  for(const note of ['현장(즉시)할인','현장에서 5% 할인','현장 결제 시 즉시 10% 할인','현장할인(일부 매장 제외)']){
    const raw={...card,rewardRates:[rate('제휴점',10,note),rate('백화점',2,'현장할인 적용 후 결제일 할인')]};
    for(const view of [raw,listCard(raw,{})]){
      assert.equal(bestPicking(view).value,2);
      assert.deepEqual(pickingExcluded(view),['제휴점']);
    }
  }
  assert.equal(pickingExclusion('편의점',null,'현장결제 시 5% 할인'),null);
  assert.equal(pickingExclusion('이용',null,'현장할인 대상 제외'),null);
});

test('retains benefit row, marks it, and excludes matching component from mixed scenario',()=>{
  const row={label:'문화센터',extras:['5% 현장(즉시)할인'],value:{main:'5%',sub:'할인'}};
  assert.equal(benefitRowExcluded(row),true);
  assert.equal(benefitRowExcluded({label:'백화점',extras:['현장할인 적용 후 5% 청구할인']}),false);
  const scenario={label:'합산',calculation:'tier-cap',basis:'minimum-tier',verified:true,maximumVerified:true,totalSpend:400000,minimumEligibleSpend:300000,monthlyBenefit:20000,assumptions:[],components:[{label:'문화센터',amount:15000},{label:'결제일 할인',amount:5000}]};
  const raw=markTermsExclusion({...card,benefits:[{title:row.label,detail:row.extras[0]}],pickingScenarios:[scenario]},'문화센터','현장할인형');
  for(const view of [raw,listCard(raw,{})]){
    assert.equal(bestPicking(view).value,1.25);
    assert.deepEqual(pickingExcluded(view),['문화센터']);
    assert.equal(view.benefits.length,1);
  }
  assert.equal(bestPicking(markTermsExclusion({...card,pickingScenarios:[{...scenario,calculation:'unit-rate',grossBenefitRate:5,monthlyBenefit:null}]},'문화센터','현장할인형')),null);
});
