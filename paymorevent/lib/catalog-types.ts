export type Benefit = { spendExclusions?:string[]; benefitExclusions?:string[]; kind?:"benefit"|"voucher"; minimumSpendVerified?:boolean; sourceUrl?:string; category: string; title: string; detail: string; rate: string | null; cap: string | null; minimumSpend: number | null };
export type CardDocument = {url:string;kind:'product'|'terms'|'brand'|'service';format:'pdf'|'html';readStatus:'read'|'unreadable'|'not_checked';identityStatus:'matched'|'unconfirmed'|'brand';checkedAt:string;pages?:number|null;sha256?:string;excerpts:{field:'benefits'|'spendExclusions'|'benefitExclusions';scope:string;text:string;page?:number}[]};
export type EligibilityRule = import('./card-themes').PaymentEligibility & {item:string;scope:string;basis:'explicit'|'full_exclusion_list'|'manual'|'extracted';checkedAt:string};
export type DatabaseAudit = {documentsRead:number;pdfRead:number;spendSections:number;benefitSections:number;reviewStatus:'reviewed'|'partial'|'unreviewed';checkedAt:string;processedAt?:string;note:string};
export type FeeWaiver = {label:string;rate:number|null;minimumSpend:number|null;channel:string;sourceUrl:string;note:string;verified:boolean};
/** 카드 전체 해외 결제 수수료 면제(picking-review.json overseasFeeWaivers, HJ 2026-12-12). rate = 면제되는 % 수수료 합(국제브랜드+해외서비스, 정액 제외) */
export type OverseasFeeWaiver = {rate:number;brandFee?:number;serviceFee?:number;minimumSpend:number;minimumSpendArea?:string;countsTowardMinimumSpend:boolean;condition?:string;note?:string;sourceUrl:string;checkUrl?:string;checkedAt:string};
export type RewardRate = {label:string;spendUnit:number;rewardUnits:number;rewardUnit:string;unitValue:number;minimumSpend:number;monthlyCapValue:number|null;sourceUrl:string;note:string;verified:boolean;feeWaiver?:FeeWaiver;fallbackRewardUnits?:number;additionalMonthlyCapValue?:number;additionalMonthlyCapUnits?:number;monthlyCapUnits?:number;specialRewardCapUnits?:number;minimumSpendScope?:string;minimumSpendInclusive?:boolean;maximumSpendExclusive?:number;eligibilityRequirement?:string;sharedCapGroup?:string;yearlyCapUnits?:number;serviceTitle?:string;channel?:string;
 /** 전월실적을 이 영역이 아닌 다른 곳(예: '국내')에서 채우는 요율. minimumSpend 는 그 다른 영역의 금액입니다. */
 minimumSpendArea?:string;
 /** 위 실적 금액에 붙는 기본 적립 (rewardUnits 단위·spendUnit당). 예: 국내 실적 100만원에 국내 기본 1.2% */
 minimumSpendAreaRewardUnits?:number;
 /** 이 혜택을 받은 결제는 전월실적에서 빠짐 (picking-review.json) */ spendExcluded?:boolean;
 /** 피킹률 정액·입장형 제외 손 검수: 문자열(이유)이면 뺌, false면 자동 판정과 달리 남김 (catalog-model.ts pickingExclusion) */ pickingExclude?:string|false};
export type NetworkService = {
  id:string;network:string;tier:string;provider:'international_network'|'issuer_selection'|'issuer_card';
  category:'airport_lounge'|'airport_valet'|'hotel_valet'|'airport_transfer'|'dining'|'other';title:string;
  scope:'domestic_airports'|'worldwide_airports'|'incheon_airport'|'domestic_hotels'|'domestic'|'other';
  coverageText:string;benefitMode?:'free'|'discount'|'paid';holderIncluded:boolean|null;guestCount:number|null;
  matinaGold:'included'|'discounted'|'excluded'|'unknown'|'not_applicable';
  minimumSpend:number|null;minimumSpendBasis?:string;usageCountBasis?:string;dailyLimit:number|null;monthlyLimit:number|null;annualLimit:number|null;
  sharedLimitGroup:string|null;conditions:string[];sourceUrl:string;verifiedAt:string;verified:boolean;
};
export type Card = {
  sourceReviewPending?:boolean;
  /** 총 지출만으로 혜택 영역별 전월 인정액이 정해지지 않을 때 검증된 배분 예시만 표시. */
  pickingExampleOnly?:boolean;
  pickingAuditNote?:string;
  pickingSpendBasis?: 'weekly' | 'two-month-lag';
  /** 상품의 조건부 한도. 실제 소비 배분이 검증된 대표 피킹률과 합산하지 않습니다. */
  conditionalPickingCap?: {minimumSpend:number; monthlyCap:number; conditions:string};
  spendingPlans?:import('./spending-allocation').AllocationPlan[];
  normalizationExceptions?:('no_spend_requirement'|'no_benefit_exclusions')[];
  calculationValidation?:{passed:boolean;checkedAt:string;evidence:string[]};
  normalization?:{stage:string;qualityScore:number;missing:string[];serviceCount:number;modelCount:number};
  rewardComponentsPending?:boolean;
  rewardCoveragePending?:boolean;rewardCoverageNote?:string;
  databaseChecks?:{label:string;complete:boolean}[];
  rewardRates?:RewardRate[];feeWaivers?:FeeWaiver[];overseasFeeWaiver?:OverseasFeeWaiver;rewardModelComplete?:boolean;policyNotes?:string[];
  networkServices?:NetworkService[];
  documents?:CardDocument[]; eligibilityRules?:EligibilityRule[]; databaseAudit?:DatabaseAudit;
  searchAliases?:string[];
  themeTags?:string[]; paymentEligibility?:Record<string,import('./card-themes').PaymentEligibility>;
  familyId?: string; familyName?: string;
  issuerGroup?: string; benefitKinds?: string[];
  /** 할인·적립받은 결제가 전월실적에서 빠지는지. 피킹률 계산에서 값이 없으면 빠짐(true)으로 봅니다(둘째 달 기준, Ahn 결정 2026-12-01). false는 원문에 '할인분도 실적 포함'이 있을 때만 (picking-review.json benefitSpendIncluded) */ benefitSpendExcluded?: boolean; conditionEvidence?: {url:string; checkedAt:string; spendStatus:string; benefitStatus:string}; pickingScenarios?: PickingScenario[];
  id: string; issuer: string; name: string; type: "credit" | "debit" | "prepaid";
  annualFeeMin: number | null; annualFeeText: string; brands: string[];
  benefits: Benefit[]; minimumSpend: number | null; spendExclusions: string[];
  benefitExclusions: string[]; description: string; sourceUrl: string;
  termsUrl: string | null; imageUrl: string | null; tags: string[];
  issuanceStatus: "confirmed" | "catalog" | "unknown"; verifiedAt: string;
  discontinuedAt?: string | null; discontinuationSourceUrl?: string;
  /** 발급 대상 제한(국제학생증 소지자·지역 주민·사업자 등) — 빌드 때 scripts/rule-terms.mjs가 붙임. 계산기 일반 순위에서 뺌 */ issueTarget?: string | null;
  verificationNote: string; eligibility?:string[]; searchText?:string; benefitCount?:number;
  /** 상품설명서 정리본(카드 상세 card-data/<id>.json에만, scripts/card-terms.mjs) */ terms?: import('./card-terms').CardTerms;
  /** 데이터 출처(카드 상세 card-data/<id>.json에만, scripts/card-terms.mjs의 dataSource): guide = 상품설명서 원본 확인, page = 공식 페이지 기준 */ dataSource?: {kind: 'guide' | 'page'; checkedAt: string | null};
};
export type Offer = {
  verificationLevel?: 'official_list' | 'official_detail';
  startsAtLabel?:string;
  usageEndsAt?:string;
  detailVerifiedAt?:string; listingVerifiedAt?:string;
  linkLabel?:string; eligibilityLabel?:string;
  activation?:{method:string;cycle:"once"|"quarterly";url?:string};
  evidenceDigest?:string;
  sourceDetailUrl?: string;
  category?: "응모형" | "해외/여행" | "포인트/캐시백" | "국세 / 지방세" | "통신사 등 제휴" | "기타";
  rewards?: Reward[]; annualFeeOnly?: boolean; entryRequired?: boolean;
  cardTarget?: {scope:"issuer"|"family"; familyIds?:string[]; types?: ("credit"|"debit")[]; brands?: string[]; excludedNames?: string[]; excludedBrands?: string[]};
  channel?: string; cashbackAmount?: number | null; cashbackIsMaximum?:boolean; cardIds?: string[]; cardNames?: string[]; participation?: string[];
  id: string; kind: "card" | "hotel" | "cashback"; issuer: string; chain: string | null;
  title: string; description: string; benefitText: string; tags: string[];
  startsAt: string | null; endsAt: string | null; bookingEndsAt: string | null;
  stayEndsAt: string | null; requirements: string[]; sourceUrl: string;
  imageUrl: string | null; status: "active" | "official_hub" | "upcoming" | "expired" | "needs_review";
  verifiedAt: string; verificationNote: string;
};
export type Reward = {kind:"cash"|"gift"|"point"|"coupon"; label:string; amount:number; unitValue:1; verified:boolean; sourceUrl:string; conditions:string[]; choiceGroup?:string; annualFee?:boolean};
export type PickingScenario = {label:string; monthlySpend:number|null; monthlyBenefit:number|null; annualFee:number; annualServiceValue?:number; miles?:number|null; sourceUrl:string; assumptions:string[]; verified:boolean; maximumVerified?:boolean; basis?:"minimum-tier"; minimumEligibleSpend?:number; benefitScope?:string; grossBenefitRate?:number; status?:string; calculation?:"tier-cap"|"unit-rate"; components?:{label:string;amount:number;cap:string;pickingExclude?:string|false}[]; totalSpend?:number; excluded?:string[]; pickingExclude?:string|false;
 /** 둘째 달 기준(Ahn 결정 2026-12-01 08:17): 혜택받은 결제가 실적에 들어가면 false(원문 근거). 기본은 빠짐 */ spendExcluded?:boolean;
 /** 이 혜택을 받으려고 쓰는 금액(할인 대상 결제). 모르면 실적과 같은 금액으로 가정 */ benefitSpend?:number};
export type Coverage = {issuer: string; sourceUrl: string; listedCount: number; fullyEnumerated: boolean; notes: string};
