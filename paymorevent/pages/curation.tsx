import {useLayoutEffect, useRef} from 'react';
import {ArrowLeft, ArrowRight} from 'lucide-react';
import {SiteHeader, SiteFooter} from '@/components/customer-shell';
import {sitePath} from '@/lib/site-path';
import '@/app/curation.css';

type Photo = {image: string; alt: string};
type Story = {
  title: string;
  category: string;
  date: string;
  cover: Photo;
  lead: string;
  sections: {heading: string; text: string; photo?: Photo}[];
  action?: {tab: 'cards' | 'mine' | 'events' | 'calc' | 'cashback'; label: string};
};

const files = import.meta.glob<Story>('../curation/*.json', {eager: true, import: 'default'});
const posts = Object.entries(files).map(([path, post]) => ({
  ...post, slug: path.split('/').pop()!.replace(/\.json$/, ''),
})).sort((a, b) => b.date.localeCompare(a.date) || b.slug.localeCompare(a.slug));
const pathTo = (slug = '') => sitePath(slug ? '#curation/' + slug : '#curation');
const photoPath = (photo: Photo) => sitePath('assets/img/curation/' + photo.image);

function Feed() {
  return <>
    <div className="mc-head"><h1>큐레이션</h1></div>
    <div className="cu-feed">
      {posts.map(({slug, title, category, cover}, i) =>
        <a key={slug} href={pathTo(slug)} className="cu-tile">
          <div><img src={photoPath(cover)} alt={cover.alt} width="640" height="640" loading={i < 4 ? 'eager' : 'lazy'}/></div>
          <span>{category}</span>
          <h2>{title}</h2>
        </a>)}
    </div>
  </>;
}

function Article({post}: {post: Story}) {
  return <article className="cu-story">
    <header>
      <div>
        <span>{post.category}</span>
        <h1>{post.title}</h1>
        <p>{post.lead}</p>
        <time dateTime={post.date}>{post.date.replaceAll('-', '. ')}</time>
      </div>
      <img src={photoPath(post.cover)} alt={post.cover.alt} width="640" height="640"/>
    </header>
    <div className="cu-copy">
      {post.sections.map(({heading, text, photo}) => <section key={heading}>
        {photo && <img src={photoPath(photo)} alt={photo.alt} loading="lazy"/>}
        <h2>{heading}</h2>
        <p>{text}</p>
      </section>)}
      {post.action && <a className="mc-btn primary" href={sitePath('#' + post.action.tab)}>{post.action.label}<ArrowRight size={17}/></a>}
      <a className="cu-back" href={pathTo()}><ArrowLeft size={16}/>큐레이션 목록</a>
    </div>
  </article>;
}

export default function Curation({slug}: {slug: string}) {
  const post = posts.find(p => p.slug === slug);
  const main = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const oldTitle = document.title;
    document.title = (post?.title ?? '큐레이션') + ' | Mr.Cards & Pay';
    main.current?.focus({preventScroll: true});
    window.scrollTo(0, 0);
    return () => { document.title = oldTitle; };
  }, [slug, post]);

  return <div className="pm-site mc">
    <a className="pm-skip" href="#main-content" onClick={e => { e.preventDefault(); main.current?.focus(); }}>본문으로 이동</a>
    <SiteHeader current="curation"/>
    <main id="main-content" ref={main} className="mc-main cu" tabIndex={-1}>
      {slug && <a className="cu-back" href={pathTo()}><ArrowLeft size={16}/>큐레이션</a>}
      {!slug ? <Feed/> : post ? <Article post={post}/> : <h1>글을 찾을 수 없어요.</h1>}
    </main>
    <SiteFooter current="curation"/>
  </div>;
}
