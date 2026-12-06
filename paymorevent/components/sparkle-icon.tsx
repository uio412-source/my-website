import type {SVGProps} from 'react';

/**
 * 별빛(sparkle) 아이콘 — 제미나이처럼 네 방향으로 뻗은 네잎 별 모양.
 * 카드 계산기 메뉴처럼 '반짝 계산해 주는' 기능에 씁니다.
 * 평소에는 다른 메뉴처럼 외곽선, 지금 보고 있는 탭(aria-current="page")에서는 채웁니다.
 */
export function SparkleStar({className, ...props}: SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round"
    aria-hidden="true" className={className ? `sparkle-star ${className}` : 'sparkle-star'} {...props}>
    <path d="M12 1.9Q14.2 9.8 22.1 12Q14.2 14.2 12 22.1Q9.8 14.2 1.9 12Q9.8 9.8 12 1.9Z"/>
  </svg>;
}
