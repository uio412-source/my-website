import type {Card} from './catalog-types';

export type ScopeLabel = '인정' | '적용' | '제외' | '미확인' | '조건부' | '무실적' | '해당 없음';
export type Scope = {spend: ScopeLabel; benefit?: ScopeLabel; evidence?: string[]};

// 해외 수수료·ATM 인출, 교통카드 충전·고속버스만 언급한 문구는 일반 결제의 근거가 아니다.
const topics = {
  해외: /해외(?:가맹점|이용|결제|매출|일시불|온라인|오프라인|직구|적립|할인|캐시백|쇼핑|$)|국내(?:외|[·\/및]+해외)가맹점/,
  교통비: /대중교통|후불교통|교통요금|교통비|시내버스|지하철|^교통$|^버스$/,
};
const general = {
  해외: /^해외(?:가맹점)?(?:이용금액|이용액|결제금액|결제|매출|이용|가맹점)?$/,
  교통비: /^(?:대중교통|후불교통|교통비|교통요금)(?:요금|이용금액|이용액)?$/,
};

export function mainBenefits(card: Card) {
  if (!card.terms?.table) return [];
  const items = card.terms.benefits.map(row => {
    const kind = row.valueType;
    const showKind = kind !== '제공' && !row.label.includes(kind) && !row.value.includes(kind) && !/우대|면제|무료/.test(row.label);
    return [row.label, row.value, showKind && kind].filter(Boolean).join(' ');
  });
  return [...new Set(items)].slice(0, 4);
}

export function purchaseScope(card: Card, key: keyof typeof topics): Scope {
  if (key === '해외' && card.brands.length === 1 && card.brands[0] === '국내전용')
    return {spend: '해당 없음', benefit: '해당 없음'};
  const terms = card.terms;
  const matches = (text: string) => topics[key].test(text.replace(/\s/g, ''));
  const evidence: string[] = [];
  function status(label: string, included: string[], excluded: string[], benefit?: string): ScopeLabel {
    const yes = included.find(matches), no = excluded.find(matches);
    if (yes) evidence.push(label + ' 포함 · ' + yes);
    if (no) evidence.push(label + ' 제외 · ' + no);
    if (benefit) evidence.push(benefit);
    // 한 영역에 예외가 있거나 특정 가맹점에서만 받는 혜택이면 전체 인정으로 표시하지 않는다.
    if (benefit || (yes && no)) return '조건부';
    if (!yes && !no) return '미확인';
    if (!general[key].test((yes || no || '').replace(/\s/g, '').replace(/\(매출일자기준\)$/, ''))) return '조건부';
    return no ? '제외' : label === '실적' ? '인정' : '적용';
  }
  // '국내 결제(해외 가맹점 제외)'처럼 제외 조건만 일치하는 행은 혜택으로 쓰지 않는다.
  const applies = (s: string) => matches(s) && !/제외|미적용|불가|적립안됨/.test(s);
  const row = terms?.benefits.find(b => applies(b.label) || applies(b.place || ''));
  const benefit = row ? [row.label, row.place !== row.label && row.place, row.value].filter(Boolean).join(' · ')
    : card.benefits.find(b => applies(b.title))?.title;
  return {
    spend: status('실적', terms?.spendInclusions ?? [], terms?.spendExclusions?.length ? terms.spendExclusions : card.spendExclusions),
    benefit: status('혜택', terms?.benefitInclusions ?? [], terms?.benefitExclusions?.length ? terms.benefitExclusions : card.benefitExclusions, benefit),
    evidence,
  };
}
