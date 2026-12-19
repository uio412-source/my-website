import {sitePath} from './site-path';
import {eventSourceKey} from './event-identity';
import {applyRewardValuations} from './reward-valuation';
import type {Card, Offer, PickingScenario, RewardRate} from './catalog-types';
import {cardThemes,ELIGIBILITY_THEMES,paymentEligibility} from './card-themes';
import {rewardAtSpend} from './reward-calculation';
import {allocateSpending} from './spending-allocation';
export const ISSUERS=['삼성','국민','신한','우리','하나','현대','롯데','농협','BC','새마을'];
export const BENEFIT_KINDS=['적립','할인','마일리지','호텔제휴','통신 및 제휴','K패스'];
export function issuerGroup(issuer:string){
 if(/삼성/.test(issuer))return '삼성';if(/국민|KB/.test(issuer))return '국민';if(/신한/.test(issuer))return '신한';if(/우리/.test(issuer))return '우리';if(/하나/.test(issuer))return '하나';if(/현대/.test(issuer))return '현대';if(/롯데/.test(issuer))return '롯데';if(/농협|NH(?!N)/.test(issuer))return '농협';
 if(/새마을|MG새마을/.test(issuer))return '새마을';
 if(/BC|기업|IBK|iM뱅크|대구|경남|부산|신협/.test(issuer))return 'BC';return '기타';
}
export function benefitKinds(c:Card){if(c.benefitKinds)return c.benefitKinds;const text=[c.name,...c.benefits.map(b=>b.title+' '+b.category)].join(' ');return BENEFIT_KINDS.filter(k=>k==='적립'?/적립|포인트|캐시백/.test(text):k==='할인'?/할인/.test(text):k==='마일리지'?/마일|스카이패스/.test(text):k==='호텔제휴'?/호텔|리조트|메리어트|힐튼|아코르/.test(text):k==='통신 및 제휴'?/통신|SKT|KT|LG U|제휴/.test(text):/K[- ]?패스|K[- ]?PASS/i.test(text));}
export function picking(s:PickingScenario){
 if(!s.verified||!s.maximumVerified)return null;
 if(s.calculation==='unit-rate')return typeof s.grossBenefitRate==='number'&&Number.isFinite(s.grossBenefitRate)&&s.grossBenefitRate>=0?s.grossBenefitRate:null;
 if(s.calculation!=='tier-cap'||s.basis!=='minimum-tier'||!s.minimumEligibleSpend||s.monthlyBenefit===null||s.monthlyBenefit<0)return null;
 const total=s.totalSpend??s.minimumEligibleSpend;
 if(!(Number.isFinite(total)&&total>=s.minimumEligibleSpend))return null;
 const value=s.monthlyBenefit/total*100;
 // 실적 구간 한도를 잘못 붙인 값(예: 전월 40만원 구간에 100만원 구간의 한도) 같은 계산 사고를 막는 상한.
 return value<=20?value:null;
}
/** 놀이공원·스포츠 경기·골프처럼 흔하지 않고 이용률이 낮은 혜택. 피킹률 계산에서 뺍니다. */
export const NICHE_PICKING=/놀이공원|테마파크|에버랜드|롯데월드|서울랜드|워터파크|캐리비안|아쿠아리움|동물원|입장권|경기\s*관람|야구|축구|농구|배구|구단|(?<![A-Z])FC(?![A-Z])|메가스토어|골프|스키장|리프트|공연|뮤지컬|박물관|미술관|아카데미|문화센터|호텔스닷컴|익스피디아|아고다|호텔\s*객실|심야|동시\s*충족/i;
/** 정액·입장형 혜택 (Ahn 결정 2026-12-01, docs/data-update.md 14장 '정액·입장형 혜택 제외').
 * 일상 사용액에 비례하지 않아, 최소 결제금액을 가정해 %로 바꾸면 피킹률이 부풀려지는 혜택입니다.
 * ① 업종: 패밀리레스토랑·지정 외식 브랜드(아웃백·VIPS 등), 영화관, 아쿠아리움·전시·키즈파크·사우나 같은 입장형.
 *    혜택 이름의 업종이 모두 이 목록일 때만 뺍니다('통신·영화 5%'처럼 일상 업종과 묶인 요율은 남김).
 * ② 형태: 무료·동반·1+1·바우처·웰컴, 연 n회, 건당 정액(쿠폰형)은 비율과 관계없이 모두(Ahn 결정 2026-12-01 08:17).
 *    단 통신·보험·렌탈·구독·교통·공과금처럼 매달 같은 금액이 청구되는 자동납부 정액은 남깁니다. */
export const FLAT_PLACE=/패밀리\s*레스토랑|아웃백|빕스|VIPS|애슐리|CJ\s*(?:외식|푸드빌)|더\s*플레이스|매드포갈릭|온더보더|계절밥상|생어거스틴|TGI|베니건스|토니로마스|(?:특급\s*호텔|공항)\s*(?:레스토랑|뷔페|다이닝)|호텔\s*(?:식음료?|식음\s*업장|F\s*&\s*B)|영화|극장|CGV|메가\s*박스|롯데\s*시네마|씨네|시네마|전시|키즈\s*(?:파크|카페)|아쿠아|수족관|키자니아|찜질|사우나/i;
const GENERIC_AREA=/외식|문화|여가|놀이|엔터/;
/** 연 1~2회만 제공하는 부가 혜택 (Ahn 결정 2026-12-01, docs/data-update.md 14장).
 * 생일·기념일 이벤트, 연간 바우처·기프트, 연 1~2회 무료입장처럼 1년에 한두 번 나오는 혜택은
 * 월간 피킹률이 될 수 없습니다. '연 1회'뿐 아니라 '년 1회'·'매년 1회'·'연간 2회'·'연 1~2회' 표기를 모두 봅니다. */
export const ANNUAL_ONLY=/(?:연|년|매년|연간|1년)\s*(?:최대\s*)?(?:하\s*)?(?:1|2)\s*(?:[~∼-]\s*[12]\s*)?회|반기\s*(?:1|2)\s*회/;
const FLAT_FORM_LABEL=/무료|동반|1\s*\+\s*1|바우처|웰컴|(?:연|년|매년|연간|1년)\s*(?:최대\s*)?\d+\s*(?:[~∼-]\s*\d+\s*)?회/;
const FLAT_FORM_NOTE=/(?:연|년|매년|연간|1년)\s*(?:최대\s*)?\d+\s*(?:[~∼-]\s*\d+\s*)?회|동반\s*(?:\d\s*인|자)?\s*(?:까지\s*)?(?:할인|무료|포함)|무료\s*(?:입장|관람|음료|커피|증정)|1\s*\+\s*1/;
/** 건당 정액(쿠폰형)을 빼는 비율 기준(%). 2026-12-01 08:17 Ahn 결정으로 0 — 주유 3,000원÷3만원·마트 5,000원÷10만원도 모두 뺍니다. */
export const FLAT_COUPON_PERCENT=0;
const wonNumber=(t:string)=>Number(t.replace(/,/g,''));
/** '6,000원 ÷ 최소 결제 200,000원' 또는 이름 'N원' + '건당 N원 결제 가정' → 건당 정액 ÷ 최소 결제(%) */
export function flatCouponPercent(label?:string,note?:string){
 const m=/([\d,]+)\s*원\s*÷\s*최소\s*결제\s*([\d,]+)\s*원/.exec(note??'');
 if(m&&wonNumber(m[2])>0)return wonNumber(m[1])/wonNumber(m[2])*100;
 const a=/([\d,]+)\s*원(?!\s*당)/.exec(label??''),b=/건당\s*([\d,]+)\s*원\s*결제\s*가정/.exec(note??'');
 return a&&b&&wonNumber(b[1])>0?wonNumber(a[1])/wonNumber(b[1])*100:null;
}
/** 쿠폰으로 주는 % 할인·현장할인형 (Ahn 결정 2026-12-01 17:01, docs/data-update.md 14장). picking_audit.py 와 같은 식.
 * 쿠폰과 명시된 매장 즉시 할인만 제외합니다. 현장결제라는 채널 조건 자체는 할인 방식이 아닙니다. */
const ONSITE_DISCOUNT=/현장\s*(?:(?:에서|\(\s*즉시\s*\))\s*)?(?:즉시\s*)?(?:(?:최대\s*)?[\d,.]+\s*(?:%|(?:만\s*|천\s*)?원)\s*)?할인|현장\s*(?:결제|제시)\s*시\s*즉시\s*(?:[\d,.]+\s*%\s*)?할인/;
const COUPON_FORM=/(?:[eE]\s*-?\s*|전자\s*(?:할인\s*)?|모바일\s*|할인\s*|전용\s*|에누리\s*)쿠폰|쿠폰\s*\d*\s*(?:매|장)|(?:매|장)\s*(?:[eE]\s*-?\s*)?쿠폰|쿠폰\s*(?:발행|발급|지급|제공|다운|등록)/;
const CLAUSE_SKIP=/제외|(?:청구|결제일)\s*할인|중복\s*적용/;
// A local restriction (e.g. '일부 매장 제외') does not negate the discount itself.
const localRestriction=/\([^()]*?(?:매장|품목|지점|상품|브랜드)\s*제외\s*\)/g;
const isOnsite=(clause:string)=>ONSITE_DISCOUNT.test(clause)&&!CLAUSE_SKIP.test(clause.replace(localRestriction,''));
/** 면세점 할인 (Ahn 결정 2026-12-01 17:12 '면세점 할인도 빼'). 모든 카드사 공통, picking_audit.py duty_free_place()와 같은 식.
 * 혜택 이름·적용처의 업종 조각이 모두 면세점(또는 면세점 운영사 이름)일 때만 빼고 '해외·면세점'처럼 섞인 줄은 남깁니다. */
const DUTY_FREE=/면세/;
const DUTY_FREE_BRAND=/^(?:롯데|신라(?:\s*아이파크)?|신세계|현대(?:백화점)?|동화|HDC|SM|그랜드|JDC|제주|부산|인천\s*공항|공항|시내|출국장|인터넷)$/;
const DUTY_FREE_SKIP=/^(?:오프라인|온라인|인터넷|매장|일부\s*품목\s*제외|\d+)$/;
function dutyFreePlace(text:string){
 if(!text||!DUTY_FREE.test(text))return false;
 const parts=text.replace(RATE_WORDS,' ').split(/[·,/&]|\s및\s/).map(s=>s.trim()).filter(s=>s&&!DUTY_FREE_SKIP.test(s));
 return parts.length>0&&parts.every(s=>DUTY_FREE.test(s)||DUTY_FREE_BRAND.test(s));
}
function couponOnsite(label?:string,note?:string,summary=false):string|null{
 const main=label??'';
 if(main.includes('쿠폰')&&!CLAUSE_SKIP.test(main.replace(localRestriction,'')))return '쿠폰형 할인(e쿠폰 등)';
 if(isOnsite(main))return '현장할인형';
 if(summary)return null;
 for(const clause of (note??'').split(/[/;]/)){
  if(isOnsite(clause))return '현장할인형';
  if(!CLAUSE_SKIP.test(clause)&&COUPON_FORM.test(clause))return '쿠폰형 할인(e쿠폰 등)';
 }
 return null;
}
const RECURRING=/통신|휴대폰|핸드폰|알뜰폰|공과금|관리비|보험|렌탈|구독|자동\s*납부|자동\s*이체|정기\s*결제|교통|(?<![A-Z])OTT(?![A-Z])|넷플릭스|유튜브|멤버십|전기|가스|수도|학습지|학원|아파트/;
const RATE_WORDS=/\[[^\]]*\]|\([^)]*\)|\d[\d,.]*\s*(?:%|만\s*원|천\s*원|원)|할인|캐시백|적립|최대|청구|현장|결제|서비스|우대|특별|이용/g;
/** 혜택 이름의 업종 조각이 모두 정액·입장형 업종인지 ('CJ 외식 20%' 예, '영화·외식·편의점' 아니오) */
function flatPlace(text:string){
 const parts=text.replace(RATE_WORDS,' ').split(/[·,/&]|\s및\s/).map(s=>s.trim()).filter(Boolean);
 return parts.length>0&&parts.every(s=>FLAT_PLACE.test(s)||NICHE_PICKING.test(s));
}
/** 피킹률에서 빼는 이유. 손 검수 값(`pickingExclude`: 문자열이면 뺌, false면 남김)이 먼저입니다. */
export function pickingExclusion(label?:string,scope?:string,note?:string,override?:string|false,summary=false):string|null{
 if(override===false)return null;
 if(typeof override==='string'&&override)return override;
 const main=[label,scope].filter(Boolean).join(' ');
 if(NICHE_PICKING.test(main))return '이용률 낮은 업종';
 if(dutyFreePlace(label??'')||(scope&&dutyFreePlace(scope)))return '면세점 할인';
 if(flatPlace(label??'')||(scope&&flatPlace(scope)))return '정액·입장형 업종';
 const head=(note??'').split(/[/;]/)[0];
 if(GENERIC_AREA.test(main)&&flatPlace(head))return '정액·입장형 업종';
 // 연 1~2회 부가 혜택은 월간 피킹률이 아닙니다 — 자동납부 영역이어도 뺍니다.
 if(ANNUAL_ONLY.test(main)||ANNUAL_ONLY.test(note??''))return '연 1~2회 부가 혜택';
 // 쿠폰형 할인·현장할인형은 자동납부 판정보다 먼저 뺍니다(Ahn 결정 2026-12-01 17:01).
 const form=couponOnsite(main,note,summary);if(form)return form;
 // 매달 같은 금액이 청구되는 자동납부 정액(통신·렌탈·구독 등)은 남깁니다.
 if(RECURRING.test(main))return null;
 // 시나리오 이름은 합계라 이름의 금액·단어로 형태를 판정하지 않습니다.
 if((!summary&&FLAT_FORM_LABEL.test(label??''))||FLAT_FORM_NOTE.test(note??''))return '무료·동반·연 n회';
 const coupon=summary?null:flatCouponPercent(label,note);
 return coupon!==null&&coupon>=FLAT_COUPON_PERCENT?'건당 정액(쿠폰형)':null;
}
const rateOut=(r:RewardRate)=>pickingExclusion(r.label,r.serviceTitle,r.note,r.pickingExclude);
const ruleOut=(r:{label:string;note?:string;pickingExclude?:string|false})=>pickingExclusion(r.label,undefined,r.note,r.pickingExclude);
const componentOut=(p:NonNullable<PickingScenario['components']>[number])=>pickingExclusion(p.label,undefined,undefined,p.pickingExclude);
const scenarioOut=(s:PickingScenario)=>pickingExclusion(s.label,s.benefitScope,(s.components??[]).map(p=>p.label).join(' / '),s.pickingExclude,true);
/** 손 검수 시나리오의 구성 항목 중 정액·입장형(예: taptap O의 '영화' 1만원)은 합계에서 뺍니다. */
function withoutFlatParts(s:PickingScenario):PickingScenario{
 const out=(s.components??[]).filter(componentOut);
 if(!out.length)return s;
 // A standalone unit rate cannot be split by subtracting a cash component.
 if(s.calculation==='unit-rate'||s.monthlyBenefit===null)return {...s,verified:false};
 const cut=out.reduce((n,p)=>n+p.amount,0),rest=s.monthlyBenefit-cut;
 return {...s,monthlyBenefit:rest>0?rest:null,components:s.components!.filter(p=>!out.includes(p)),excluded:[...(s.excluded??[]),...out.map(p=>p.label)],
  assumptions:[`정액·입장형인 ${out.map(p=>p.label).join(', ')}(${wonText(cut)})은 계산에서 뺐어요.`,...s.assumptions]};
}
/** 구독·멤버십 영역은 한 달에 쓸 수 있는 돈이 정해져 있어, 이 금액까지만 쓴다고 봅니다. */
const SUBSCRIPTION=/멤버십|MEMBERSHIP|(?<![A-Z])OTT(?![A-Z])|스트리밍|디지털\s*(?:구독|콘텐츠)|넷플릭스|유튜브|유료앱|티빙|웨이브/i;
export const SUBSCRIPTION_SPEND=30000;
/** 전월실적 조건은 없지만 월 한도가 작은 혜택은 이 금액을 쓸 때로 계산합니다. */
export const REFERENCE_SPEND=300000;
const wonText=(n:number)=>Math.round(n).toLocaleString('ko-KR')+'원';
function rateCap(r:RewardRate){return r.monthlyCapUnits!==undefined?r.monthlyCapUnits*r.unitValue:r.monthlyCapValue;}
/** 피킹률에서 뺀 혜택 이름 (화면 안내용) */
export function pickingExcluded(c:Card){
 const names=[...(c.pickingScenarios??[]).filter(scenarioOut).map(s=>s.benefitScope||s.label),...(c.pickingScenarios??[]).filter(s=>!scenarioOut(s)).flatMap(s=>(s.components??[]).filter(componentOut).map(p=>p.label)),...(c.spendingPlans??[]).flatMap(p=>p.rules.filter(ruleOut).map(r=>r.label)),...(c.rewardRates??[]).filter(r=>r.verified&&rateOut(r)).map(r=>r.label)];
 return [...new Set(names.filter(Boolean))];
}
/** 혜택 표 한 줄이 피킹률에서 빠지는 혜택인지 (표에는 그대로 보이고 '피킹률 제외'만 붙음) */
export function benefitRowExcluded(r:{label:string;place?:string;name?:string;group?:string|null;value?:{main:string;sub:string};extras?:string[];lines?:string[]}){
 // 표 한 줄에는 금액 형태(정액·무료)만으로 붙이지 않습니다. 라운지·무이자할부처럼 원래 피킹률 밖인 줄까지 표시되기 때문.
 return flatPlace(r.label)||!!r.place&&flatPlace(r.place)||dutyFreePlace(r.label)||dutyFreePlace(r.place??'')
  ||!!couponOnsite([r.name??r.label,r.value?.main,r.value?.sub].filter(Boolean).join(' '),[r.place,r.group,...(r.extras??[]),...(r.lines??[])].filter(Boolean).join(' / '));
}
export function pickingOptions(c:Card){
 c=applyRewardValuations(c);
 if(c.sourceReviewPending)return [];
 if(c.rewardCoveragePending)return [];
 // An unresolved purchase fee component can change the maximum. Do not publish an understated total,
 // unless the reviewed plan says the reward model is complete without it (rewardComponentsPending:false,
 // e.g. terms-plans). Then the unverified waiver is left out and said so, the same as the list page (2026-12-11).
 // 해외 결제 수수료 면제를 확인한 카드(overseasFeeWaiver)는 카탈로그의 미확인 수수료 면제 줄을 그 값으로 대신합니다.
 const unverifiedFee=!c.overseasFeeWaiver&&!!(c.feeWaivers?.some(f=>!f.verified)||c.rewardRates?.some(r=>r.feeWaiver&&!r.feeWaiver.verified));
 if((unverifiedFee&&c.rewardComponentsPending!==false)||(c.feeWaivers===undefined&&c.rewardComponentsPending))return [];
 const waiver=overseasWaiver(c);
 if(waiver)c={...c,rewardRates:c.rewardRates?.map(r=>withOverseasWaiver(r,waiver))};
 const options=pickingOptionsCore(c);
 // 실적 조건 없는 면제: 해외 결제만 쓴 경우 면제율 자체가 하나의 경우입니다(해외 영역 요율이 있으면 그 요율에 이미 더함).
 if(waiver&&waiver.minimumSpend===0&&!c.rewardRates?.some(r=>r.feeWaiver?.label===WAIVER_LABEL))options.push({value:waiver.rate,scenario:{label:WAIVER_LABEL,monthlySpend:null,monthlyBenefit:null,annualFee:0,verified:true,maximumVerified:true,calculation:'unit-rate',basis:'minimum-tier',minimumEligibleSpend:0,grossBenefitRate:waiver.rate,benefitScope:WAIVER_LABEL,sourceUrl:waiver.sourceUrl,assumptions:[waiverText(waiver),'해외에서 결제한 금액에만 붙는 값이에요. 국내 결제 혜택과는 따로 보는 대안입니다.'],components:[]}});
 return unverifiedFee?options.map(o=>({...o,scenario:{...o.scenario,assumptions:[...(o.scenario.assumptions??[]),FEE_NOTE]}})):options;
}
// 해외 결제 수수료 면제 (HJ 2026-12-12 13:37). 규칙서: docs/data-update.md '해외 결제 수수료 면제는 해외 결제에 더함'.
export const WAIVER_LABEL='해외 결제 수수료 면제';
/** 해외 규칙으로 볼 이름: 해외·외화·국내외. '국내'만 적힌 줄은 아님 */
export const overseasLabel=(label:string)=>/해외|외화|국내외/.test(label)&&!/국내(?!외)/.test(label);
/** 요율 줄에 이미 확인된 feeWaiver가 있는 카드는 그쪽만 씁니다(이중 가산 방지). */
export function overseasWaiver(c:Card){
 const w=c.overseasFeeWaiver;
 if(!w||!(w.rate>0)||c.rewardRates?.some(r=>r.feeWaiver?.verified&&r.feeWaiver.label!==WAIVER_LABEL))return null;
 return w;
}
const waiverCache=new WeakMap<object,import('./catalog-types').FeeWaiver>();
function waiverRate(w:import('./catalog-types').OverseasFeeWaiver){
 let f=waiverCache.get(w);
 if(!f){f={label:WAIVER_LABEL,rate:w.rate,minimumSpend:w.minimumSpend,channel:'해외',sourceUrl:w.sourceUrl,note:waiverText(w),verified:true};waiverCache.set(w,f);}
 return f;
}
export function waiverText(w:import('./catalog-types').OverseasFeeWaiver){
 const parts=[w.brandFee!=null?`국제브랜드 ${formatPicking(w.brandFee)}%`:null,w.serviceFee!=null?`해외서비스 ${formatPicking(w.serviceFee)}%`:null].filter(Boolean).join(' + ');
 return `해외 결제 수수료 면제 ${formatPicking(w.rate)}%${parts?`(${parts})`:''}${w.condition?` · ${w.condition}`:''}.${w.note?' '+w.note:''}`;
}
function withOverseasWaiver(r:RewardRate,w:import('./catalog-types').OverseasFeeWaiver):RewardRate{
 if(r.feeWaiver||!overseasLabel(r.label)||w.minimumSpend>r.minimumSpend)return r;
 return {...r,feeWaiver:waiverRate(w)};
}
const FEE_NOTE='해외 결제 수수료 면제처럼 아직 확인하지 못한 수수료 혜택은 계산에서 뺐어요.';
function pickingOptionsCore(c:Card){
 const legacy=(c.pickingScenarios??[]).filter(s=>!scenarioOut(s)).map(withoutFlatParts).map(s=>{
  const value=picking(s);
  // Older reviewed flat discounts model the best case: eligible auto-pay
  // matches the discount exactly. Never apply this assumption over an explicit
  // total or to an unverified scenario, and distinguish it from the actual bill.
  // 둘째 달 기준(Ahn 결정 2026-12-01 08:17): 혜택받은 결제는 전월실적에 안 들어가므로 실적과 따로 써야 합니다.
  // 검수 총액은 보존하되, 실적 + 확인된 원매출보다 적으면 할인액만 더한 분모를 바로잡습니다.
  if(value!==null&&s.calculation==='tier-cap'&&(s.spendExcluded??c.benefitSpendExcluded??true)&&s.monthlyBenefit&&s.minimumEligibleSpend&&(s.totalSpend==null||s.totalSpend<=s.minimumEligibleSpend||s.totalSpend<s.minimumEligibleSpend+(s.benefitSpend??0))){
   // 할인 대상 금액은 원문의 최소 청구액(benefitSpend)이 있으면 그 값, 없으면 실적과 같은 금액으로 봅니다.
   // 렌탈·통신 같은 자동납부 정액도 같습니다(청구액 = 할인액 가정은 쓰지 않음, Ahn 결정 2026-12-01 08:38).
   const extra=s.benefitSpend??s.minimumEligibleSpend,total=s.minimumEligibleSpend+extra;
   const why=s.benefitSpend!=null?`원문 최소 청구액 기준으로 혜택받는 결제를 ${wonText(extra)}로 봤어요`:`혜택 대상 결제(자동납부 청구액 포함)를 실적과 같은 ${wonText(extra)}로 가정했어요`;
   return {scenario:{...s,benefitSpend:extra,totalSpend:total,monthlySpend:total,assumptions:[`할인받은 결제는 전월실적에 안 들어갑니다(둘째 달 기준). ${why}. 실적 ${wonText(s.minimumEligibleSpend)}을 더한 총 결제는 ${wonText(total)}입니다.`,...s.assumptions]},value:s.monthlyBenefit/total*100};
  }
  return {scenario:s,value};
 }).filter((x):x is {scenario:PickingScenario;value:number}=>x.value!==null);
 for(const plan of c.spendingPlans??[]){
  const dropped=plan.rules.filter(ruleOut).map(r=>r.label);
  const rules=plan.rules.filter(r=>!ruleOut(r)).map(r=>({...r,spendExcluded:r.spendExcluded??c.benefitSpendExcluded??true,maxSpend:r.maxSpend??(SUBSCRIPTION.test(r.label)?SUBSCRIPTION_SPEND:undefined)}));
  const result=rules.length?allocateSpending({...plan,rules}):null;if(!result||result.benefit<=0)continue;
  legacy.push({value:result.percentage,scenario:{label:plan.label,monthlySpend:result.totalSpend,monthlyBenefit:result.benefit,annualFee:0,verified:true,maximumVerified:true,calculation:'tier-cap',basis:'minimum-tier',minimumEligibleSpend:plan.minimumSpend,totalSpend:result.totalSpend,benefitSpend:result.extraSpend,excluded:dropped,sourceUrl:plan.sourceUrl,assumptions:[
   result.extraSpend?`혜택받은 결제 ${wonText(result.extraSpend)}은 전월실적에 안 들어가서, 실적 ${wonText(plan.budget)}을 따로 채운다고 보고 총 ${wonText(result.totalSpend)} 기준으로 나눴어요.`:`총 ${wonText(plan.budget)} 결제 안에서 영역·통합 한도를 적용했어요.`,
   ...result.allocations.map(a=>`${a.label}: ${wonText(a.spend)} 결제 → ${wonText(a.benefit)}${a.outside?' (실적 미포함)':''}`),
   ...(dropped.length?[`이용률이 낮거나 정액·입장형인 ${dropped.join(', ')}은 계산에서 뺐어요.`]:[]),...plan.notes],
   components:result.allocations.map(a=>({label:a.label,amount:a.benefit,cap:a.cap===null?'한도 없음':wonText(a.cap)}))}});
  // 해외 결제 수수료 면제: 해외 규칙에 배분된 결제 + (해외 이용이 실적에 들어가면) 실적을 채우고 남은 결제를 해외에 쓴 경우.
  const w=overseasWaiver(c);
  if(w&&(w.minimumSpend===0||plan.minimumSpend>=w.minimumSpend)&&!plan.rules.some(r=>/수수료/.test(r.label))){
   const abroad=result.allocations.filter(a=>overseasLabel(a.label)).reduce((n,a)=>n+a.spend,0);
   const left=w.countsTowardMinimumSpend&&!w.minimumSpendArea?result.remaining:0;
   const fee=(abroad+left)*w.rate/100;
   if(fee>0){
    const benefit=result.benefit+fee;
    legacy.push({value:benefit/result.totalSpend*100,scenario:{label:`${plan.label} · 해외 결제 수수료 면제 포함`,monthlySpend:result.totalSpend,monthlyBenefit:benefit,annualFee:0,verified:true,maximumVerified:true,calculation:'tier-cap',basis:'minimum-tier',minimumEligibleSpend:plan.minimumSpend,totalSpend:result.totalSpend,benefitSpend:result.extraSpend,excluded:dropped,sourceUrl:plan.sourceUrl,assumptions:[
     left>0?`실적 ${wonText(plan.budget)} 중 혜택 영역에 쓰고 남은 ${wonText(left)}을 해외에서 결제한 경우예요(해외 이용도 실적에 들어가요).`:`해외 혜택 영역에 쓴 결제에 수수료 면제를 더했어요.`,
     ...(abroad>0&&left>0?[`해외 혜택 영역 결제 ${wonText(abroad)}에도 면제를 더했어요.`]:[]),
     waiverText(w),`수수료 면제 ${wonText(fee)}를 더해 총 ${wonText(benefit)}입니다.`,...result.allocations.map(a=>`${a.label}: ${wonText(a.spend)} 결제 → ${wonText(a.benefit)}${a.outside?' (실적 미포함)':''}`),...plan.notes],
     components:[...result.allocations.map(a=>({label:a.label,amount:a.benefit,cap:a.cap===null?'한도 없음':wonText(a.cap)})),{label:WAIVER_LABEL,amount:fee,cap:'한도 없음'}]}});
   }
  }
 }
 const rates=(c.rewardRates??[]).filter(r=>r.verified&&r.spendUnit>0&&r.unitValue>0&&r.rewardUnits>=0&&!rateOut(r));
 // If a tiered service reaches its cap, a complete budget allocation is needed
 // to prove the card maximum. A basic unit rate alone would understate it.
 if(!c.rewardModelComplete&&rates.some(r=>r.minimumSpend>0&&r.monthlyCapValue!==null&&r.monthlyCapValue<r.minimumSpend*r.rewardUnits*r.unitValue/r.spendUnit))return legacy;
 // With a no-spend basic benefit, unit earning rates replace division by zero.
 // Each special rate retains its own prior-month requirement and cap; rates are alternatives.
 if(c.rewardModelComplete||rates.some(r=>r.minimumSpend===0))for(const r of rates){
  const rate=r.rewardUnits*r.unitValue/r.spendUnit,cap=rateCap(r);
  const fixed=rate>=1,sub=SUBSCRIPTION.test(r.label),excluded=r.spendExcluded??c.benefitSpendExcluded??true;
  // 전월실적을 다른 영역(예: 국내)에서 채워야 열리는 요율. 요율의 minimumSpend 는 그 다른 영역의
  // 금액이므로, 같은 금액을 이 영역에도 쓴 경우로 본다. 인정 근거가 없으면 실적용 결제에 기본 적립을 붙이지 않는다.
  // (예: 국내 100만원 초과 시 해외 4% — 국내 100만원을 해외에 쓴 것으로 계산하면 안 됨)
  if(r.minimumSpend>0&&r.minimumSpendArea){
   const result=rewardAtSpend(r,r.minimumSpend);if(!result)continue;
   const baseRate=(r.minimumSpendAreaRewardUnits??0)*r.unitValue/r.spendUnit,base=excluded?0:r.minimumSpend*baseRate;
   const points=Math.min(base+result.earning,cap??Infinity),total=r.minimumSpend*2,benefit=points+result.fee;
   legacy.push({value:benefit/total*100,scenario:{label:r.label,monthlySpend:total,monthlyBenefit:benefit,annualFee:0,verified:true,maximumVerified:true,calculation:'tier-cap',basis:'minimum-tier',minimumEligibleSpend:r.minimumSpend,totalSpend:total,benefitSpend:total-r.minimumSpend,benefitScope:r.label,sourceUrl:r.sourceUrl,assumptions:[
    `${r.minimumSpendArea} 전월실적 ${wonText(r.minimumSpend)}을 채워야 이 요율이 열려서, ${r.minimumSpendArea} ${wonText(r.minimumSpend)} + 같은 금액을 이 영역에 쓴 경우로 계산했어요${sub?' (구독료는 월 3만원까지)':''}.`,
    ...(base>0?[`${r.minimumSpendArea} 실적 ${wonText(r.minimumSpend)}에는 기본 적립 ${formatPicking(baseRate*100)}%(${wonText(base)})가 함께 붙어요.`]:[]),
    ...(cap!==null?[`국내·해외를 합친 한도 ${wonText(cap)}까지 반영했어요.`]:[]),
    ...(result.fee?[`동일 결제 수수료 면제 ${formatPicking(result.fee/r.minimumSpend*100)}% 포함.`,r.feeWaiver!.note]:[]),
    r.note,'영역별 요율은 대안입니다. 연회비·바우처·연간 보너스는 빼고 계산해요.'],components:[...(base>0?[{label:'기본 적립(실적 결제)',amount:Math.min(base,points),cap:'적용 조건 참조'}]:[]),{label:'적립·할인',amount:points-Math.min(base,points),cap:cap===null?'총 한도 없음':wonText(cap)},...(result.fee?[{label:'동일 거래 수수료 면제',amount:result.fee,cap:'적용 조건 참조'}]:[])]}});
   continue;
  }
  // A complete model may have an actual total or additional earning cap at
  // the minimum tier. Apply it to that spending amount instead of publishing
  // either the headline rate or cap/minimum without checking achievable value.
    // 한도 유무와 무관하게 실적 요율은 둘째 달 기준으로 '실적 + 혜택 결제'로 나눕니다(40만 실적·5%·2만 한도 → 80만에 2만 = 2.5%).
  if(r.minimumSpend>0&&(c.rewardModelComplete||r.additionalMonthlyCapValue!==undefined||fixed||excluded)){
   if(fixed&&cap===null)continue;
   const fill=cap===null?Infinity:cap/rate;
   let spend=fixed?cap!:r.minimumSpend;
   if(sub)spend=Math.min(spend,SUBSCRIPTION_SPEND);
   const outside=excluded;
   if(outside&&Number.isFinite(fill))spend=Math.min(fill,sub?SUBSCRIPTION_SPEND:Infinity);
   // 자동납부 정액(월 N원을 요율 1로 적은 줄)은 청구액을 실적과 같은 금액으로 봅니다(14장, 시나리오와 같은 값 — 2026-12-11 전수검사).
   if(outside&&fixed&&!sub)spend=r.minimumSpend;
   const result=rewardAtSpend(r,spend);if(!result)continue;
   const total=outside?r.minimumSpend+spend:r.minimumSpend;
   legacy.push({value:result.benefit/total*100,scenario:{label:r.label,monthlySpend:total,monthlyBenefit:result.benefit,annualFee:0,verified:true,maximumVerified:true,calculation:'tier-cap',basis:'minimum-tier',minimumEligibleSpend:r.minimumSpend,totalSpend:total,benefitSpend:total-r.minimumSpend,benefitScope:r.label,sourceUrl:r.sourceUrl,assumptions:[
    outside?`이 혜택을 받은 결제 ${wonText(spend)}은 전월실적에 안 들어가서, 실적 ${wonText(r.minimumSpend)} + ${wonText(spend)} = ${wonText(total)} 기준으로 계산했어요.`
     :spend<r.minimumSpend?`전월 ${wonText(r.minimumSpend)} 중 ${wonText(spend)}만 이 영역에 쓴다고 봤어요${sub?' (구독료는 월 3만원까지)':''}.`
     :`전월 ${wonText(r.minimumSpend)} 조건을 채우고 같은 금액을 이 영역에 쓴 경우.`,
    r.note,...(result.fee?[`동일 결제 수수료 면제 ${formatPicking(result.fee/spend*100)}% 포함.`,r.feeWaiver!.note]:[]),'영역별 요율은 대안입니다. 연회비·바우처·연간 보너스는 빼고 계산해요.'],components:[{label:'적립·할인',amount:result.earning,cap:cap===null?'총 한도 없음':wonText(cap)},...(result.fee?[{label:'동일 거래 수수료 면제',amount:result.fee,cap:'적용 조건 참조'}]:[])]}});continue;
  }
  const earning=rate*100;
  const waiver=r.feeWaiver?.verified&&r.feeWaiver.rate!==null&&r.feeWaiver.minimumSpend!==null&&r.feeWaiver.minimumSpend<=r.minimumSpend?r.feeWaiver:null;
  // A capped headline rate is not the maximum at the required spend tier.
  // Such products need a complete allocation scenario, including fallback rewards.
  if(r.minimumSpend>0&&cap!==null&&cap<r.minimumSpend*earning/100)continue;
  // No spend requirement but a small monthly cap: "10% (월 3천원)" is not a card
  // maximum. Value it at a typical month's spending instead.
  if(r.minimumSpend===0&&cap!==null&&cap/rate<REFERENCE_SPEND){
   const result=rewardAtSpend(r,REFERENCE_SPEND);if(!result)continue;
   legacy.push({value:result.percentage,scenario:{label:r.label,monthlySpend:REFERENCE_SPEND,monthlyBenefit:result.benefit,annualFee:0,verified:true,maximumVerified:true,calculation:'tier-cap',basis:'minimum-tier',minimumEligibleSpend:0,totalSpend:REFERENCE_SPEND,benefitScope:r.label,sourceUrl:r.sourceUrl,assumptions:[`전월실적 조건은 없지만 월 한도(${wonText(cap)})가 작아서, 한 달 ${wonText(REFERENCE_SPEND)} 결제 기준으로 계산했어요.`,r.note],components:[{label:'적립·할인',amount:result.benefit,cap:wonText(cap)}]}});
   continue;
  }
  const value=earning+(waiver?.rate??0);
  legacy.push({value,scenario:{label:r.label,monthlySpend:null,monthlyBenefit:null,annualFee:0,verified:true,maximumVerified:true,calculation:'unit-rate',basis:'minimum-tier',minimumEligibleSpend:r.minimumSpend,grossBenefitRate:value,benefitScope:r.label,sourceUrl:r.sourceUrl,assumptions:[`${r.spendUnit.toLocaleString('ko-KR')}원당 ${r.rewardUnits} ${r.rewardUnit} × ${r.unitValue}원 = ${formatPicking(earning)}%.`,...(waiver?[`동일 해외 결제 수수료 면제 ${formatPicking(waiver.rate!)}%를 더해 ${formatPicking(value)}%.`,waiver.note,`수수료 면제 공식 원문: ${waiver.sourceUrl}`]:[]),r.note,r.minimumSpend===0?'전월실적 조건 없음. 사용금액당 적립률로 계산합니다.':`해당 혜택 전월실적 ${r.minimumSpend.toLocaleString('ko-KR')}원 조건.`, '연회비·바우처·연간 기프트·보너스 및 비금전 서비스 가치는 제외.'],components:[]}});
 }
 return legacy;
}
export function bestPicking(c:Card){return pickingOptions(c).sort((a,b)=>b.value-a.value)[0]??null;}
export function formatPicking(n:number){return Number(n.toFixed(2)).toLocaleString('ko-KR',{maximumFractionDigits:2});}
export function pickingRange(c:Card){const options=pickingOptions(c);if(!options.length)return null;const values=options.map(x=>x.value);const min=Math.min(...values),max=Math.max(...values);return {min,max,label:min===max?formatPicking(max)+'%':formatPicking(min)+'~'+formatPicking(max)+'%'};}
export const EVENT_CATEGORIES=['해외/여행','포인트/캐시백','국세 / 지방세','통신사 등 제휴','기타'] as const;
export function eventCategory(o:Offer){
 if(o.category&&o.category!=='기타'&&EVENT_CATEGORIES.includes(o.category as typeof EVENT_CATEGORIES[number]))return o.category;
 const t=o.title+' '+o.benefitText;
 return /국세|지방세|세금/.test(t)?'국세 / 지방세':/해외|여행|항공|호텔|숙박/.test(t)?'해외/여행':/통신|제휴|SKT|KT|LG U/.test(t)?'통신사 등 제휴':/포인트|캐시백|머니/.test(t)?'포인트/캐시백':o.kind==='card'&&!!o.cardNames?.length?'통신사 등 제휴':'기타';
}
export function requiresEntry(o:Offer){return o.entryRequired??/응모|추첨|랜덤|출석/.test(o.title+' '+(o.participation??o.requirements).join(' '));}
export function offerStatus(o:Offer,today=new Date(Date.now()+9*3600000).toISOString().slice(0,10)){
 // 종료일이 지났으면 사람이 정한 상태(조건 재확인 등)보다 '종료'가 먼저입니다. 목록은 이미 빼는데 상세만 '조건 재확인'으로 뜨던 문제(2026-12-19 전수검사).
 if(o.status==='expired'||(o.endsAt&&o.endsAt<today))return '종료';
 if(o.status==='needs_review')return '조건 재확인';if(o.status==='official_hub')return '공식 이벤트 목록';
 if(o.startsAt&&o.startsAt>today)return '예정';
 if(!o.startsAt&&o.startsAtLabel==='수신일'&&o.endsAt)return '수신 대상';if(!o.endsAt&&o.status==='active')return '진행 중';if(!o.startsAt||!o.endsAt)return '기간 확인 필요';return '진행 중';
}
export function activeOffer(o:Offer,today?:string){return offerStatus(o,today)==='진행 중';}
export function currentMonthOffer(o:Offer,today=new Date(Date.now()+9*3600000).toISOString().slice(0,10)){return (o.status==='active'||o.status==='upcoming')&&(!!o.startsAt||o.startsAtLabel==='수신일')&&(o.endsAt?o.endsAt>=today:o.status==='active')&&(!o.startsAt||o.startsAt<=today.slice(0,7)+'-31');}
export function isAnnualFeeOffer(o:Offer){return o.annualFeeOnly??(o.kind==='cashback'&&/연회비/.test(o.title+' '+o.benefitText));}
export function rewardValue(o:Offer){
 if(isAnnualFeeOffer(o))return null;
 if(!o.rewards?.length)return o.cashbackAmount??null;
 const verified=o.rewards.filter(r=>r.verified&&r.unitValue===1&&!r.annualFee&&r.amount>=0);
 if(!verified.length)return null;
 const alternatives=new Map<string,number>();let total=0;
 for(const r of verified){if(r.choiceGroup)alternatives.set(r.choiceGroup,Math.max(alternatives.get(r.choiceGroup)??0,r.amount));else total+=r.amount;}
 return total+[...alternatives.values()].reduce((n,x)=>n+x,0);
}
export function visibleOffer(o:Offer){return !isAnnualFeeOffer(o);}
export function offerTags(o:Offer){return [issuerGroup(o.issuer)==='기타'?o.issuer:issuerGroup(o.issuer)+'카드',...(o.cardNames?.length?o.cardNames:[o.cardTarget?'카드사 공통(조건 확인)':'대상 확인']),...(/캐시백/.test(o.title+' '+o.benefitText)||o.kind==='cashback'?['캐시백']:[]),...(requiresEntry(o)?['응모형']:[])];}
export function eventPath(id:string){return sitePath(`events/${encodeURIComponent(id)}/`);}
const cardNameKey=(s:string)=>s.toLowerCase().replace(/[\s·]/g,'');
export function cardFamilyKey(c:Card){return c.issuer+'|'+(c.familyId??c.type+'|'+cardNameKey(c.name));}
export function groupCards(cards:Card[]){const map=new Map<string,{card:Card;variants:Card[]}>();for(const c of cards){const k=cardFamilyKey(c);const g=map.get(k);if(g)g.variants.push(c);else map.set(k,{card:c,variants:[c]});}return [...map.values()];}
const networkKey=(s:string)=>{const k=s.toLowerCase().replace(/[\s._-]/g,'');return /^(master|mastercard|마스터|마스터카드)$/.test(k)?'mastercard':/^(amex|americanexpress|아멕스)$/.test(k)?'amex':/^(unionpay|유니온페이|은련)$/.test(k)?'unionpay':k;};
export function offerApplies(c:Card,o:Offer){
 // Constraints apply to every path, including an explicit product ID.
 const t=o.cardTarget;
 if(t){
  if((c.issuerGroup??issuerGroup(c.issuer))!==issuerGroup(o.issuer))return false;
  if(t.types?.length&&!t.types.includes(c.type))return false;
  if(t.brands?.length&&!c.brands.some(b=>t.brands!.some(n=>networkKey(n)===networkKey(b))))return false;
  if(t.excludedNames?.some(n=>c.name.includes(n)))return false;
  if(t.excludedBrands?.some(b=>c.brands.some(n=>networkKey(n)===networkKey(b))))return false;
 }
 if(o.cardIds?.includes(c.id))return true;
 const names=[c.name,...(c.searchAliases??[])];
 if(o.issuer===c.issuer&&o.cardNames?.some(n=>names.some(name=>cardNameKey(n)===cardNameKey(name))))return true;
 if(t?.scope==='family')return !!c.familyId&&!!t.familyIds?.includes(c.familyId);
 return t?.scope==='issuer';
}
export function offerLinkLabel(o:Offer){return o.linkLabel??(o.cardTarget?.scope==='family'||o.cardIds?.length||o.cardNames?.length?'카드 전용':o.cardTarget?.brands?.length?o.cardTarget.brands.join('·')+' 제휴':o.cardTarget?.types?.length===1&&o.cardTarget.types[0]==='debit'?'체크카드 공통':'카드사 공통');}
export function linkedOffers(c:Card,offers:Offer[]){return dedupeOffers(offers.filter(o=>visibleOffer(o)&&activeOffer(o)&&offerApplies(c,o))).sort((a,b)=>Number(offerLinkLabel(b)==='카드 전용')-Number(offerLinkLabel(a)==='카드 전용')||(a.endsAt??'').localeCompare(b.endsAt??''));}
export function dedupeOffers(offers:Offer[]){
 const bySource=new Map<string,Offer>();
 for(const o of offers){
  const source=eventSourceKey(o);const key=source.includes('|')?o.issuer+'|'+source:JSON.stringify([o.issuer,o.kind,o.title,o.startsAt,o.endsAt,o.benefitText,o.requirements,o.cardIds??[],o.channel??'']);const prior=bySource.get(key);
  if(!prior){bySource.set(key,o);continue;}
  const newer=o.verifiedAt>prior.verifiedAt;
  const samePeriod=o.startsAt===prior.startsAt&&o.endsAt===prior.endsAt;
  if(newer||(samePeriod&&o.verificationLevel==='official_detail'&&prior.verificationLevel!=='official_detail'))bySource.set(key,o);
 }
 const seen=new Set<string>();return [...bySource.values()].filter(o=>{const key=JSON.stringify([o.issuer,o.kind,o.title,o.startsAt,o.endsAt,o.benefitText,o.requirements,o.cardIds??[],o.channel??'']);if(seen.has(key))return false;seen.add(key);return true;});
}
export function databaseChecklist(c:Card){
 if(c.documents===undefined&&c.databaseChecks)return c.databaseChecks;
 return [
  {label:'상품 일치 원문',complete:!!c.documents?.some(d=>d.kind!=='brand'&&d.identityStatus==='matched'&&d.readStatus==='read')},
  {label:'전월실적 조건',complete:c.minimumSpend!==null},
  {label:'실적 제외 원문',complete:c.spendExclusions.length>0},
  {label:'혜택 제외 원문',complete:c.benefitExclusions.length>0},
  {label:'상품권·세금·관리비 판정',complete:ELIGIBILITY_THEMES.every(t=>{const e=paymentEligibility(c,t);return e.spend!=='unknown'&&e.benefit!=='unknown';})},
  {label:'최고피킹률 산출',complete:!!bestPicking(c)},
  {label:'수수료 면제 조건',complete:!(c.feeWaivers?.length)||c.feeWaivers.every(f=>f.verified)},
 ];
}

export function summarize(c:Card){c=applyRewardValuations(c);const {documents,policyNotes,feeWaivers,...light}=c;return {...light,eligibilityRules:c.eligibilityRules,rewardComponentsPending:!!c.feeWaivers?.some(f=>!f.verified),databaseChecks:databaseChecklist(c),themeTags:cardThemes(c),paymentEligibility:Object.fromEntries(ELIGIBILITY_THEMES.map(t=>[t,paymentEligibility(c,t)])),issuerGroup:c.issuerGroup??issuerGroup(c.issuer),benefitKinds:benefitKinds(c),benefitCount:c.benefits.length,searchText:[c.description,...(c.searchAliases??[]),...c.benefits.map(b=>b.title+' '+b.detail)].join(' '),benefits:c.benefits.slice(0,2).map(b=>({...b,detail:b.detail.slice(0,80),spendExclusions:undefined,benefitExclusions:undefined})),description:c.description.slice(0,100),spendExclusions:[],benefitExclusions:[]};}
