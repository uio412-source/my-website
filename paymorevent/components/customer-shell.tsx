import {useEffect, useRef, useState, type MouseEvent} from 'react';
import {BadgePercent, BookOpen, CreditCard, Ticket, Wallet} from 'lucide-react';
import {sitePath} from '@/lib/site-path';
import {SparkleStar} from '@/components/sparkle-icon';

// Mr. Stocks와 같은 틀: 위는 한 줄 헤더(로고 · 메뉴), 휴대폰은 하단 탭바
export const SECTIONS = [
  {id: 'curation', label: '큐레이션', short: '큐레이션', Icon: BookOpen},
  {id: 'cards', label: '카드상품 검색', short: '카드', Icon: CreditCard},
  {id: 'cashback', label: '발급이벤트', short: '발급혜택', Icon: BadgePercent},
  {id: 'events', label: '카드사 이벤트', short: '이벤트', Icon: Ticket},
  {id: 'mine', label: '내 혜택', short: '내 혜택', Icon: Wallet},
  {id: 'calc', label: '카드 계산기', short: '계산기', Icon: SparkleStar},
  {id: 'ai-advisor', label: 'AI 카드 분석', short: 'AI 분석', Icon: SparkleStar},
] as const;

// 상단 메뉴·하단 탭바에서 뺀 섹션. 화면과 주소는 그대로 두고, 바닥글 '전체 메뉴'에서만 보여 줌
export const NAV_HIDDEN = new Set<string>(['cashback', 'calc', 'ai-advisor']);
export const NAV_SECTIONS = SECTIONS.filter(section => !NAV_HIDDEN.has(section.id));

type NavProps = {current?: string; onNav?: (id: string) => void};

// 새 탭·새 창으로 열려는 클릭(보조키)은 브라우저 기본 동작을 그대로 둔다
const isPlainClick = (event: MouseEvent<HTMLAnchorElement>) =>
  !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0;

function useNav({current, onNav}: NavProps) {
  return NAV_SECTIONS.map(section => ({
    ...section,
    href: sitePath() + '#' + section.id,
    active: current === section.id,
    // 목록 화면에서는 페이지를 새로 열지 않고 탭만 바꾸고 맨 위로
    onClick: onNav && section.id !== 'curation'
      ? (event: MouseEvent<HTMLAnchorElement>) => {
          if (!isPlainClick(event)) return;
          event.preventDefault();
          onNav(section.id);
          window.scrollTo({top: 0});
        }
      : undefined,
  }));
}

// Mr. 사이트 전환 (Stocks·Savings·Hotel & Travel은 assets/js/main.js에서 같은 메뉴를 만듦)
const SITES = [
  {id: 'cards', name: 'Cards & Pay', href: () => sitePath(), desc: '카드상품 · 이벤트 · 내 혜택'},
  {id: 'stocks', name: 'Stocks', href: () => sitePath('../ungjup.html'), desc: '인사이트 · 마켓뷰 · 관심종목 & 뉴스'},
  {id: 'savings', name: 'Savings', href: () => sitePath('../savings/'), desc: '예금 · 적금 · 파킹 · Earn'},
  {id: 'hotel-travel', name: 'Hotel & Travel', href: () => sitePath('../travel/prep.html'), desc: '여행준비 · 여행지 · 호텔검색 · 호텔이벤트'},
] as const;

function SiteSwitch() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !box.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close); };
  }, [open]);
  return <div className="site-switch" ref={box}>
    <a className="mc-logo" href={sitePath()} aria-label="Mr.Cards & Pay 홈">Mr.<span>Cards &amp; Pay</span></a>
    <button type="button" className="site-switch-btn" aria-label="다른 사이트로 이동" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(!open)}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
    </button>
    {open && <div className="site-switch-menu">
      {SITES.map(site => <a key={site.id} href={site.href()} aria-current={site.id === 'cards' ? 'true' : undefined}>
        <b>{site.id === 'cards' ? 'Mr.' : 'Mr. '}<span>{site.name}</span></b><small>{site.desc}</small>
      </a>)}
    </div>}
  </div>;
}

// 다크/라이트 전환: 기본 라이트, 사용자가 토글로 고를 때만 다크 (localStorage "theme" 공유)
function ThemeButton() {
  const isDark = () => document.documentElement.dataset.theme === 'dark';
  const [dark, setDark] = useState(isDark);
  useEffect(() => {
    const syncMeta = (mode: 'dark' | 'light') => {
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mode === 'dark' ? '#11151c' : '#eef2f8');
    };
    if (!document.documentElement.dataset.theme) document.documentElement.dataset.theme = 'light';
    syncMeta(isDark() ? 'dark' : 'light');
    const onStorage = (event: StorageEvent) => {
      if (event.key !== 'theme') return;
      const next = event.newValue === 'dark' ? 'dark' : 'light';
      document.documentElement.dataset.theme = next;
      syncMeta(next);
      setDark(next === 'dark');
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  const toggle = () => {
    const next = isDark() ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next === 'dark' ? '#11151c' : '#eef2f8');
    try { localStorage.setItem('theme', next); } catch { /* 저장 못 해도 이번 화면에는 적용 */ }
    setDark(next === 'dark');
  };
  return <button type="button" className="theme-btn" onClick={toggle} aria-label={dark ? '라이트 모드로 전환' : '다크 모드로 전환'} title="다크/라이트 모드">
    <svg className="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
    <svg className="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
  </button>;
}

export function SiteHeader(props: NavProps = {}) {
  const items = useNav(props);
  return <>
    <header className="mc-header">
      <div className="mc-container">
        <SiteSwitch />
        <div className="mc-head-right">
          <nav className="mc-nav" aria-label="주요 메뉴">
            <ul>
              {items.map(item => <li key={item.id}>
                <a href={item.href} aria-current={item.active ? 'page' : undefined} onClick={item.onClick}>{item.label}</a>
              </li>)}
            </ul>
          </nav>
          <ThemeButton />
        </div>
      </div>
    </header>
    {props.current === 'calc' && (
      <div className="ai-calc-strip">
        <a className="ai-calc-link" href={sitePath('#ai-advisor')}>
          <span className="ai-calc-link-icon" aria-hidden="true"><SparkleStar /></span>
          <span className="ai-calc-link-copy">
            <strong>정확한 계산은 AI 분석으로 →</strong>
            <small>내 결제내역과 카드 DB로 연간 순이익·피킹률을 계산해 보세요</small>
          </span>
        </a>
      </div>
    )}
    <nav className="mc-tabbar" aria-label="주요 메뉴">
      {items.map(({id, label, short, Icon, href, active, onClick}) =>
        <a key={id} href={href} aria-current={active ? 'page' : undefined} onClick={onClick} aria-label={label}>
          <Icon aria-hidden="true" /><span>{short}</span>
        </a>)}
    </nav>
    <a
      className="ai-fab"
      href={sitePath('#ai-advisor')}
      aria-label="AI 카드 분석"
      aria-current={props.current === 'ai-advisor' ? 'page' : undefined}
      title="AI 카드 분석"
    >
      <SparkleStar />
      <span className="ai-fab-tag" aria-hidden="true">AI</span>
    </a>
  </>;
}

const FAMILY_SITES = SITES.filter(site => site.id !== 'cards');

export function SiteFooter({current, onNav}: {current?: string; onNav?: (id: string) => void} = {}) {
  return <footer className="pm-footer">
    <div className="pm-footer-top">
      <div className="pm-footer-about">
        <a href={sitePath()} className="pm-footer-brand">Mr.<span>Cards &amp; Pay</span></a>
      </div>
      <nav className="pm-footer-nav" aria-labelledby="pm-footer-menu">
        <h2 id="pm-footer-menu" className="mc-sr">전체 메뉴</h2>
        <div className="pm-footer-group">
          <h3>카드 메뉴</h3>
          <ul>
            {SECTIONS.map(({id, label}) => <li key={id}>
              <a href={sitePath() + '#' + id} aria-current={current === id ? 'page' : undefined}
                onClick={onNav && id !== 'curation' && id !== 'ai-advisor' ? ((event: MouseEvent<HTMLAnchorElement>) => {
                  if (!isPlainClick(event)) return;
                  event.preventDefault();
                  onNav(id);
                  window.scrollTo({top: 0});
                  // 바닥글에서 옮겨 간 초점이 화면 맨 아래에 남지 않게 본문으로
                  document.getElementById('main-content')?.focus({preventScroll: true});
                }) : undefined}>
                {label}
              </a>
            </li>)}
          </ul>
        </div>
        <div className="pm-footer-group">
          <h3>다른 Mr. 서비스</h3>
          <ul>
            {FAMILY_SITES.map(site => <li key={site.id}>
              <a href={site.href()}>Mr. {site.name}<small>{site.desc}</small></a>
            </li>)}
          </ul>
        </div>
      </nav>
    </div>
    <div className="pm-footer-meta">
      <span>최종 이용 조건은 카드사 안내를 확인하세요.</span>
    </div>
  </footer>;
}
