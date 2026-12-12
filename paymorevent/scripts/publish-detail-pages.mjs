import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {CARD_LIST_FILE, CARD_SEARCH_FILE} from './card-list.mjs';
import {applyVerifiedCardRules, readVerifiedCardRules} from './verified-card-rules.mjs';
import {attachTerms, dataSource, readCardTerms, readGuideArchive} from './card-terms.mjs';

const dist = new URL('../dist/', import.meta.url);
const rules = readVerifiedCardRules();
// 상품설명서 정리본(data/card-terms.json, 배포 때 tools/data/inbox.py merge가 만듦)을 카드 상세에만 붙입니다(scripts/card-terms.mjs).
const termed = attachTerms(applyVerifiedCardRules(JSON.parse(gunzipSync(await readFile(new URL('../data/cards.json.gz', import.meta.url)))), rules), readCardTerms());
const archive = readGuideArchive();
const cards = termed.cards.map(card => ({...card, dataSource: dataSource(card, archive)}));
const events = JSON.parse(await readFile(new URL('../data/events.json', import.meta.url), 'utf8'));
const page = await readFile(new URL('index.html', dist), 'utf8');
// 카드 목록의 원본은 저장소의 data/catalog-snapshot.json. dist에 12.5MB를 내보내지 않고 여기서 직접 읽습니다.
const source = JSON.parse(await readFile(new URL('../data/catalog-snapshot.json', import.meta.url), 'utf8'));
const snapshot = {...source, cards: applyVerifiedCardRules(source.cards, rules, {summary: true})};

function validateIds(records) {
  if (!records.length) throw new Error('Empty publishing snapshot');
  const ids = new Set();
  for (const record of records) {
    if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(record.id) || ids.has(record.id)) {
      throw new Error(`Invalid or duplicate record ID: ${record.id}`);
    }
    ids.add(record.id);
  }
  return ids;
}

const cardIds = validateIds(cards);
validateIds(events);
for (const summary of snapshot.cards) {
  if (!cardIds.has(summary.id)) throw new Error(`Missing card details: ${summary.id}`);
}

// The app reads the list from these files, built from the snapshot by vite.config.ts.
const list = JSON.parse(await readFile(new URL(CARD_LIST_FILE, dist), 'utf8'));
const search = JSON.parse(await readFile(new URL(CARD_SEARCH_FILE, dist), 'utf8'));
if (list.cards.map(card => card.id).join('\n') !== snapshot.cards.map(card => card.id).join('\n')) throw new Error(`${CARD_LIST_FILE} does not match data/catalog-snapshot.json`);
if (Object.keys(search.searchText).length !== snapshot.cards.length || snapshot.cards.some(card => typeof search.searchText[card.id] !== 'string' || !Object.hasOwn(search.searchText, card.id))) {
  throw new Error(`${CARD_SEARCH_FILE} does not match catalog-snapshot.json`);
}

async function createPage(collection, id, html = page) {
  const directory = new URL(`${collection}/${id}/`, dist);
  await mkdir(directory, {recursive: true});
  await writeFile(new URL('index.html', directory), html);
}

// ---------- 검색·공유용 머리말 (카드마다 제목·설명·OG·구조화 데이터) ----------
const SITE = 'https://uio412-source.github.io/my-website/paymorevent/';
const esc = value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const wonText = value => `${Number(value).toLocaleString('ko-KR')}원`;
const imageMap = JSON.parse(await readFile(new URL('../data/card-images.json', import.meta.url), 'utf8'));

function headFor({title, description, url, image, jsonLd}) {
  const tags = [
    `<link rel="canonical" href="${esc(url)}"/>`,
    `<meta property="og:title" content="${esc(title)}"/>`,
    `<meta property="og:description" content="${esc(description)}"/>`,
    `<meta property="og:url" content="${esc(url)}"/>`,
    `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`,
  ].filter(Boolean).join('\n    ');
  let html = page
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/>/, `<meta name="description" content="${esc(description)}" />`)
    // 기본 머리말의 사이트 OG 값은 페이지별 값으로 바꿉니다(같은 이름이 두 번 들어가지 않게).
    .replace(/<meta property="og:title"[^>]*>\s*/, '')
    .replace(/<meta property="og:description"[^>]*>\s*/, '')
    .replace(/<meta property="og:url"[^>]*>\s*/, '');
  if (image) html = html.replace(/<meta property="og:image" content="[^"]*"/, `<meta property="og:image" content="${esc(image)}"`);
  return html.replace('</head>', `    ${tags}\n  </head>`);
}

function cardHead(card) {
  const name = card.name;
  const typeText = card.type === 'debit' ? '체크카드' : card.type === 'prepaid' ? '선불카드' : '신용카드';
  const spend = card.minimumSpend;
  const fee = card.annualFeeMin;
  const spendText = spend == null ? '' : spend === 0 ? ', 전월실적 조건 없음' : `, 전월실적 ${wonText(spend)} 이상`;
  const feeText = fee == null ? '' : fee === 0 ? ' 연회비 없음' : ` 연회비 ${wonText(fee)}`;
  const title = `${name} 혜택·${spend === 0 ? '무실적' : '전월실적'}·최대 피킹률 | Mr.Cards & Pay`;
  const description = `${card.issuer} ${name} ${typeText}의 혜택과${feeText}${spendText}, 진행 중인 발급 지원금·카드사 이벤트와 최대 피킹률을 한눈에 확인하세요.`;
  const url = `${SITE}cards/${encodeURIComponent(card.id)}/`;
  const localImage = Object.hasOwn(imageMap, card.id) && typeof imageMap[card.id] === 'string' && imageMap[card.id].startsWith('cards/') ? SITE + imageMap[card.id] : null;
  return headFor({
    title, description, url, image: localImage,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'FinancialProduct',
          name, description,
          category: typeText,
          brand: {'@type': 'Brand', name: card.issuer},
          url,
          ...(localImage ? {image: localImage} : {}),
          additionalProperty: [
            fee == null ? null : {'@type': 'PropertyValue', name: '연회비', value: fee === 0 ? '없음' : wonText(fee)},
            spend == null ? null : {'@type': 'PropertyValue', name: '전월실적', value: spend === 0 ? '없음' : wonText(spend)},
          ].filter(Boolean),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {'@type': 'ListItem', position: 1, name: 'Mr.Cards & Pay', item: SITE},
            {'@type': 'ListItem', position: 2, name: '카드상품 검색', item: `${SITE}#cards`},
            {'@type': 'ListItem', position: 3, name, item: url},
          ],
        },
      ],
    },
  });
}

function eventHead(event) {
  const title = `${event.title} | Mr.Cards & Pay`;
  const description = `${event.issuer ?? ''} ${event.title} — ${String(event.benefitText ?? '').slice(0, 120)}`.trim();
  const url = `${SITE}events/${encodeURIComponent(event.id)}/`;
  return headFor({
    title, description, url, image: null,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {'@type': 'Event', name: event.title, description, url, ...(event.startsAt ? {startDate: event.startsAt} : {}), ...(event.endsAt ? {endDate: event.endsAt} : {}), eventStatus: 'https://schema.org/EventScheduled', organizer: {'@type': 'Organization', name: event.issuer ?? '카드사'}},
        {'@type': 'BreadcrumbList', itemListElement: [{'@type': 'ListItem', position: 1, name: 'Mr.Cards & Pay', item: SITE}, {'@type': 'ListItem', position: 2, name: '카드사 이벤트', item: `${SITE}#events`}, {'@type': 'ListItem', position: 3, name: event.title, item: url}]},
      ],
    },
  });
}

// 사이트맵: 홈 + 카드 상세 전체 + 이벤트 상세 전체 (검색 엔진이 개별 카드·이벤트 주소를 찾게)

const cardDirectory = new URL('card-data/', dist);
await mkdir(cardDirectory, {recursive: true});
for (const card of cards) {
  await writeFile(new URL(`${card.id}.json`, cardDirectory), JSON.stringify(card));
  await createPage('cards', card.id, cardHead(card));
}
for (const event of events) {
  await createPage('events', event.id, eventHead(event));
}

const xmlEsc = value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  `  <url><loc>${SITE}</loc><priority>1.0</priority></url>`,
  ...cards.map(card => `  <url><loc>${xmlEsc(SITE + 'cards/' + encodeURIComponent(card.id) + '/')}</loc>${card.verifiedAt ? `<lastmod>${xmlEsc(card.verifiedAt)}</lastmod>` : ''}<priority>0.8</priority></url>`),
  ...events.map(event => `  <url><loc>${xmlEsc(SITE + 'events/' + encodeURIComponent(event.id) + '/')}</loc>${event.verifiedAt ? `<lastmod>${xmlEsc(event.verifiedAt)}</lastmod>` : ''}<priority>0.6</priority></url>`),
  '</urlset>',
].join('\n');
await writeFile(new URL('sitemap.xml', dist), sitemap);
console.log(`사이트맵 ${cards.length + events.length + 1}개 주소`);
console.log(`Published ${cards.length} card and ${events.length} event detail routes.`);
const {stats} = termed;
console.log(`상품설명서 정리본 ${stats.terms}종 중 ${stats.attached}종을 카드 상세에 붙임 (혜택 표까지 ${stats.table}종, 나머지는 전월실적·제외 항목만)`);
if (stats.skipped.length) console.log(`이름·신용/체크가 카드 DB와 달라 안 붙인 정리본 ${stats.skipped.length}종:\n  ` + stats.skipped.join('\n  '));
