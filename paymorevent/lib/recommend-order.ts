// Mr. Cards 목록 '추천순' 점수: 보편적으로 쓰기 좋으면서 피킹률이 높은 카드를 위로 올립니다.
// - 피킹률은 화면이 이미 계산해 둔 bestPicking() 값을 그대로 받아 씁니다. 여기서 다시 계산하지 않습니다.
// - 발급이 끝난 카드(discontinuedAt)는 크게 감점하고, 가입 대상이 정해진 카드·구단/지역/전용 카드도 감점합니다.
// - 일상 영역(간편결제·편의점·커피·교통·통신·외식·배달·쇼핑·마트·주유)을 넓게 덮고 전가맹점 기본혜택이 있는 카드는 가점합니다.
// - 연회비·전월실적 부담이 낮으면 소폭 가점합니다.
// 가중치와 근거는 docs/recommend-order.md에 정리했습니다.
import type {Card} from './catalog-types';
import {generalReward, RESTRICTED} from './card-themes';

export type RecommendSignals = {
  /** 화면이 계산한 최대 피킹률(catalog-model bestPicking). 없으면 null */
  best: number | null;
  /** 목록에 보여 줄 혜택 줄 수 */
  highlights: number;
  /** 이 카드에 걸린 진행 중 카드사 이벤트 수 */
  events: number;
  /** 실물 카드 이미지가 있는지 */
  hasImage: boolean;
  /** 커뮤니티 추천카드 표시가 있는지 */
  communityPick: boolean;
};

export type RecommendScore = {
  score: number;
  /** 혜택이 닿는 일상 영역 이름 (칩·설명에 씀) */
  dailyAreas: string[];
  discontinued: boolean;
  restricted: boolean;
  narrow: boolean;
};

/** 일상에서 자주 쓰는 영역. 하나라도 걸리면 '보편적 사용성'으로 봅니다. */
const DAILY_AREAS: readonly (readonly [string, RegExp])[] = [
  ['간편결제', /간편결제|카카오\s*페이|네이버\s*페이|토스\s*페이|삼성\s*페이|페이코|PAYCO/i],
  ['편의점', /편의점|GS\s*25|CU\b|세븐\s*일레븐|이마트\s*24/i],
  ['커피', /커피|스타벅스|카페|투썸|이디야|빽다방|커피빈/i],
  ['교통', /교통|지하철|버스|K\s*[- ]?패스|택시|티머니|기후동행|고속버스|SRT|KTX/i],
  ['통신', /통신|SKT|SK\s*텔레콤|KT\b|LG\s*U\+|유플러스|알뜰폰|휴대폰|인터넷/i],
  ['외식', /외식|음식점|식당|레스토랑|식음료|베이커리|패스트푸드|프랜차이즈|주점|술집/i],
  ['배달', /배달|요기요|배달의\s*민족|배민|쿠팡\s*이츠/i],
  ['쇼핑', /쇼핑|백화점|아울렛|온라인몰|쿠팡|11번가|G마켓|G\s*마켓|네이버\s*쇼핑|무신사|이커머스/i],
  ['마트', /마트|이마트|홈플러스|롯데마트|하나로|코스트코/i],
  ['주유', /주유|휘발유|정유|GS\s*칼텍스|S\s*OIL|현대\s*오일뱅크|SK\s*에너지/i],
];
const MAX_DAILY_AREAS = 10;
/** 피킹률 변별 구간(%). 실측: 중간값 1.67% · 90분위 3.89% · 최대 13.85%라 2~10%는 위쪽이 비어 변별이 안 됩니다. */
const PICKING_FLOOR = 1.5;
const PICKING_CEIL = 8;
/** 스포츠 구단·지역·전용 카드(카드 자체가 좁은 대상만 씁니다) */
export const SPORTS_TEAM = /두산\s*베어스|LG\s*트윈스|키움\s*히어로|SSG\s*랜더스|KIA\s*타이거즈|삼성\s*라이온즈|롯데\s*자이언츠|한화\s*이글스|NC\s*다이노스|KT\s*위즈|울산\s*현대|전북\s*현대|FC\s*서울|수원\s*삼성|인천\s*유나이티드|대구FC|경남\s*FC|부산\s*아이파크|서울\s*이랜드|광주FC|제주\s*유나이티드|대전\s*하나|강원FC|김천\s*상무|포항\s*스틸러스|성남FC|K리그|축덕|프로야구|야구단|축구단|배구단|농구단|구단/i;
export const NARROW_TARGET = /지역화폐|지역\s*주민|거주자|관내|단디|전용\s*카드|전용카드|경차|보조금/i;

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const hasValue = (n: number | null | undefined): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;

/** 혜택이 닿는 일상 영역. 카드사 이벤트 문구는 보지 않고 카드 자체 혜택만 봅니다. */
export function dailyAreas(card: Pick<Card, 'benefits' | 'rewardRates'>): string[] {
  const text = [
    ...card.benefits.map(benefit => benefit.title + ' ' + benefit.detail),
    ...(card.rewardRates ?? []).map(rate => rate.label),
  ].join(' ');
  return DAILY_AREAS.filter(([, pattern]) => pattern.test(text)).map(([name]) => name);
}

/** 발급이 끝난 카드. discontinuedAt이 null이어도(종료일 미상) 발급은 끝난 카드입니다. */
export function isDiscontinued(card: Pick<Card, 'discontinuedAt'>): boolean {
  return card.discontinuedAt !== undefined;
}

/** 가입 대상이 정해진 카드(공무원·법인·학생증·지역 주민 등) */
export function isRestricted(card: Pick<Card, 'name' | 'issueTarget'>): boolean {
  return RESTRICTED.test(card.name) || !!card.issueTarget;
}

/** 특정 구단·지역·용도 전용 카드 */
export function isNarrow(card: Pick<Card, 'name'>): boolean {
  return SPORTS_TEAM.test(card.name) || NARROW_TARGET.test(card.name);
}

/**
 * 추천순 점수. 같은 입력이면 늘 같은 값이 나옵니다(정렬이 흔들리지 않게).
 * 피킹률 값은 신호로 받은 best를 그대로 쓰고, 카드 혜택에서 다시 계산하지 않습니다.
 */
export function recommendScore(card: Card, signals: RecommendSignals): RecommendScore {
  const areas = dailyAreas(card);
  const general = generalReward(card) ? 1 : 0;
  const discontinued = isDiscontinued(card);
  const restricted = isRestricted(card);
  const narrow = isNarrow(card);
  // 보편성: 일상 영역 수에 전가맹점 기본혜택을 두 영역으로 쳐서 폭을 잽니다(최대 6).
  const breadth = Math.min(areas.length + general * 2, 6) / 6;
  // 피킹률: 있으면 기본점 + 구간 점수, 좁게 쓰는 카드는 같은 피킹률이라도 덜 올립니다.
  const picking = signals.best === null ? 0
    : (12 + 78 * clamp01((signals.best - PICKING_FLOOR) / (PICKING_CEIL - PICKING_FLOOR))) * (0.4 + 0.6 * breadth);
  const coverage = Math.min(areas.length, MAX_DAILY_AREAS) * 3 + general * 10;
  const burden = (card.annualFeeMin === 0 ? 8 : hasValue(card.annualFeeMin) && card.annualFeeMin <= 20000 ? 3 : 0)
    + (card.minimumSpend === 0 ? 6 : 0);
  const quality = (card.normalization?.qualityScore ?? 0) / 20;
  const score = picking + coverage + burden + quality
    + (signals.communityPick && !discontinued ? 10 : 0)
    + (signals.hasImage ? 12 : 0)
    + Math.min(signals.highlights, 3) * 3
    + Math.min(signals.events, 5) * 3
    - (discontinued ? 150 : 0)
    - (restricted ? 70 : 0)
    - (narrow ? 40 : 0);
  return {score, dailyAreas: areas, discontinued, restricted, narrow};
}
