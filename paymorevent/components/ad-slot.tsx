// 광고(스폰서) 자리. 지금은 비어 있어 아무것도 그리지 않습니다(빈 점선 상자가 '깨진 화면'으로 보이지 않게).
// 채울 때는 SPONSORS에 한 줄만 넣으면 그 자리에 배너가 나옵니다. AdSense·제휴 배너는 그 렌더링 결과를
// iframe/이미지로 이 자리에 연결하세요. 금융상품 광고는 표시·심의 요건을 운영 전에 확인해야 합니다.
export type Sponsor = {id: string; label: string; text: string; href: string; imageUrl?: string};

/** 운영자가 채우는 스폰서 목록 */
export const SPONSORS: Sponsor[] = [];

export function AdSlot({placement}: {placement: 'list' | 'detail'}) {
  const sponsor = SPONSORS[0];
  if (!sponsor) return null;
  return <aside className="mc-ad" data-placement={placement} aria-label="광고">
    <span className="mc-ad-tag">광고</span>
    <a className="mc-ad-copy" href={sponsor.href} target="_blank" rel="sponsored noopener noreferrer">
      <b>{sponsor.label}</b> {sponsor.text}
    </a>
  </aside>;
}
