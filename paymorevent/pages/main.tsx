import {Component, lazy, Suspense, useEffect, useState, useSyncExternalStore, type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import {SiteHeader, SiteFooter} from '@/components/customer-shell';
import type {Card, Offer} from '@/lib/catalog-types';
import {sitePath} from '@/lib/site-path';
import {readCard, readCardSummaries} from './data';
import {normalizeBrands} from '@/lib/network-brand';
import {isAd} from '@/lib/ad-events';
import '@/app/mr-cards.css';
import '@/app/mr-cards-dark.css';
import '@/app/mc.css';
import '@/app/mc-wallet.css';
import '@/app/card-comparison.css';
import '@/app/mc-glass.css';
import '@/app/ai-advisor.css';

// 첫 화면을 빨리 띄우려고 화면 코드와 큰 데이터(이벤트 2MB, 첫 카드 목록)는 따로 받습니다.
// 머리글·바닥글과 공통 CSS만 먼저 오고, 나머지는 필요한 화면에서 동시에 내려받습니다.
const loadCatalog = () => import('@/components/catalog');
const loadCardDetail = () => import('./card-detail');
const loadEventDetail = () => import('./event-detail');
const Catalog = lazy(loadCatalog);
const CardDetail = lazy(loadCardDetail);
const EventDetail = lazy(loadEventDetail);
let eventsRequest: Promise<Offer[]> | undefined;
// 광고성 이벤트(보험 가입·금융상품·가입 유도·여행사 패키지 …)는 받자마자 뺌 → 목록·상세·내 카드·비교 어디에도 안 나옴
// 받기에 실패하면 약속을 비워 다음 화면 이동·다시 시도 때 새로 받음(한 번 실패가 새로고침 전까지 남지 않게)
const readEvents = () => eventsRequest ??= import('@/data/events.json')
  .then(module => (module.default as Offer[]).filter(o => !isAd(o.title)))
  .catch((err: unknown) => { eventsRequest = undefined; throw err; });
const readHomeCards = () => import('@/data/home-cards.json').then(module => (module.default as Card[]).map(c => ({...c, brands: normalizeBrands(c.brands)})));
const catalogRoute = /^(cards|events)\/([a-zA-Z0-9][a-zA-Z0-9._-]*)\/?$/;

class PageBoundary extends Component<{children: ReactNode}, {failed: boolean}> {
  state = {failed: false};
  static getDerivedStateFromError() { return {failed: true}; }
  render() {
    if (this.state.failed) {
      return (
        <div className="mc-main" role="alert">
          <p>AI 카드 분석을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.</p>
          <p><button type="button" onClick={() => location.reload()}>다시 시도</button></p>
        </div>
      );
    }
    return this.props.children;
  }
}

function Status({message}: {message: string}) {
  return <div className="pm-site mc">
    <SiteHeader />
    <main className="mc-main mc-detail">
      <p className="mc-empty" role="status">{message}</p>
      <a className="mc-back" href={sitePath()}>← Mr.Cards &amp; Pay 홈으로</a>
    </main>
    <SiteFooter />
  </div>;
}

function Detail({kind, id}: {kind: 'cards' | 'events'; id: string}) {
  const [data, setData] = useState<{cards: Card[]; card: Card | null; events: Offer[]} | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let mounted = true;
    (kind === 'cards' ? loadCardDetail() : loadEventDetail()).catch(() => {}); // 화면 코드도 데이터와 동시에 받기
    Promise.all([readCardSummaries(), kind === 'cards' ? readCard(id) : Promise.resolve(null), readEvents()])
      .then(([cards, card, events]) => {
        if (!mounted) return;
        setData({cards, card, events});
        const name = card?.name ?? events.find(event => event.id === id)?.title;
        if (name) document.title = `${name} | Mr.Cards & Pay`;
      })
      .catch(() => { if (mounted) setFailed(true); });
    return () => { mounted = false; };
  }, [kind, id]);

  if (failed) return <Status message="상세 정보를 불러오지 못했습니다." />;
  if (!data) return <Status message="상세 정보를 불러오고 있습니다." />;
  const loading = <Status message="상세 정보를 불러오고 있습니다." />;
  if (kind === 'events') {
    const offer = data.events.find(event => event.id === id);
    if (!offer) return <Status message="이벤트를 찾을 수 없습니다." />;
    return <Suspense fallback={loading}><EventDetail offer={offer} cards={data.cards} events={data.events} /></Suspense>;
  }
  if (data.card) return <Suspense fallback={loading}><CardDetail card={data.card} catalog={{cards: data.cards, events: data.events}} /></Suspense>;
  return <Status message="카드를 찾을 수 없습니다." />;
}

// 목록 화면: 화면 코드와 첫 카드 목록을 먼저 받아 바로 그리고, 이벤트는 그다음에 받아 채움
// (이벤트 탭 주소로 들어오면 이벤트도 처음부터 같이 받음)
function Home() {
  const [cards, setCards] = useState<Card[] | null>(null);
  const [events, setEvents] = useState<Offer[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let mounted = true;
    const fail = () => { if (mounted) setFailed(true); };
    const first = Promise.all([readHomeCards(), loadCatalog()]);
    first.then(([data]) => { if (mounted) setCards(data); }, fail);
    (/^#(events|cashback|mine)$/.test(location.hash) ? readEvents() : first.then(readEvents))
      .then(data => { if (mounted) setEvents(data); }, fail);
    return () => { mounted = false; };
  }, []);
  if (failed) return <Status message="화면을 불러오지 못했습니다. 새로고침해 주세요." />;
  const loading = <Status message="카드 목록을 불러오고 있습니다." />;
  if (!cards) return loading;
  return <Suspense fallback={loading}><Catalog initialCards={cards} initialEvents={events ?? NO_EVENTS} eventsLoading={!events} /></Suspense>;
}
const NO_EVENTS: Offer[] = [];

// 큐레이션·AI 카드 분석 링크는 카드·이벤트 데이터가 없어도 열리도록 목록과 분리한다.
const Curation = lazy(() => import('./curation'));
const loadAiAdvisor = () => import('./ai-advisor');
const AiAdvisor = lazy(loadAiAdvisor);
// 첫 화면이 뜬 뒤 AI 페이지 청크를 미리 받아 두면 메뉴 클릭이 즉시 열린다(약 18KB).
setTimeout(() => { loadAiAdvisor().catch(() => {}); }, 1800);
function watchHash(sync: () => void) {
  window.addEventListener('hashchange', sync);
  return () => window.removeEventListener('hashchange', sync);
}
function Landing() {
  const hash = useSyncExternalStore(watchHash, () => location.hash);
  const aiPreview = new URLSearchParams(location.search).has('ai');
  if (hash === '#calc') { location.replace(sitePath() + (aiPreview ? '#ai-advisor' : '')); return null; }
  if ((hash === '#ai-advisor' || hash.startsWith('#ai-advisor/')) && !aiPreview) {
    location.replace(sitePath());
    return null;
  }
  if (hash === '#ai-advisor' || hash.startsWith('#ai-advisor/')) {
    return (
      <PageBoundary>
        <Suspense fallback={<Status message="AI 카드 분석을 불러오고 있어요."/>}><AiAdvisor/></Suspense>
      </PageBoundary>
    );
  }
  const slug = hash === '#curation' ? '' : hash.startsWith('#curation/') ? hash.slice('#curation/'.length) : null;
  if (slug === null) return <Home/>;
  return <Suspense fallback={<Status message="글을 불러오고 있어요."/>}><Curation slug={slug}/></Suspense>;
}

const pathname = window.location.pathname;
const relativePath = pathname.startsWith(sitePath()) ? pathname.slice(sitePath().length) : '';
const detail = catalogRoute.exec(relativePath);
const root = createRoot(document.getElementById('root')!);

if (detail) {
  // 상세 경로에서 #calc·#ai-advisor로 들어오면 상세 대신 AI 계산 페이지로 보낸다(호스트별 HTML 처리 차이를 우회).
  const h = location.hash;
  if (h === '#calc' || h === '#card-calc' || h.indexOf('#ai-advisor') === 0) {
    location.replace(sitePath() + (new URLSearchParams(location.search).has('ai') ? '#ai-advisor' : ''));
  } else {
    const kind = detail[1] === 'cards' ? 'cards' : 'events';
    root.render(<Detail kind={kind} id={detail[2]} />);
  }
} else if (relativePath === '' || relativePath === 'index.html') {
  root.render(<Landing />);
} else {
  root.render(<Status message="페이지를 찾을 수 없습니다." />);
}
