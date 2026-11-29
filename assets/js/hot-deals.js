const categories = {'gift-card': '상품권', electronics: '전자기기', subscription: '구독', other: '기타'};
const communities = {ppomppu: '뽐뿌', fmkorea: '에펨코리아', slickdeals: 'Slickdeals', ruliweb: '루리웹', damoang: '다모앙'};

const kstDate = () => new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
function https(value) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
function isoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value;
}
export function activeDeals(payload, today = kstDate()) {
  if (!payload || !Array.isArray(payload.deals)) throw new Error('Invalid hot deals data');
  const yesterday = new Date(Date.parse(today + 'T00:00:00Z') - 86_400_000).toISOString().slice(0, 10);
  const seen = new Set();
  return payload.deals.filter(d => {
    if (!d || d.status !== 'active' || typeof d.id !== 'string' || !d.id || seen.has(d.id)
      || typeof d.title !== 'string' || !d.title.trim() || !https(d.url)
      || !validPrice(d.price, d.currency)
      || !isoDate(d.verifiedAt) || d.verifiedAt < yesterday || d.verifiedAt > today
      || (d.endsAt != null && (!isoDate(d.endsAt) || d.endsAt < today))) return false;
    seen.add(d.id);
    return true;
  });
}
function validPrice(price, currency) {
  return typeof price === 'number' && Number.isFinite(price) && price >= 0 && typeof currency === 'string' && /^[A-Z]{3}$/.test(currency);
}
export function finalPrice(price, currency) {
  if (currency === 'KRW') return price.toLocaleString('ko-KR') + '원';
  return new Intl.NumberFormat('ko-KR', {style: 'currency', currency, currencyDisplay: 'code'}).format(price);
}

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (typeof text === 'string') element.textContent = text;
  if (className) element.className = className;
  return element;
}
function link(url, text) {
  const element = node('a', text);
  element.href = url;
  return element;
}
function dateText(value, label) {
  const wrap = node('span');
  const time = node('time', value.slice(5).replace('-', '.'));
  time.dateTime = value;
  wrap.append(time, ' ' + label);
  return wrap;
}

export function draw(root, deals) {
  const state = message => {
    const element = node('p', message, 'py-hot-state');
    element.setAttribute('role', 'status');
    return element;
  };
  if (!deals.length) {
    root.replaceChildren(state('현재 확인된 핫딜이 없어요.'));
    return;
  }
  const list = node('ul', null, 'py-hot-list');
  list.setAttribute('aria-label', '진행 중인 핫딜');
  for (const deal of deals) {
    const item = node('li', null, 'py-hot-card');
    const copy = node('div', null, 'py-hot-copy');
    copy.append(node('span', Object.hasOwn(categories, deal.category) ? categories[deal.category] : categories.other, 'py-hot-category'), node('h2', deal.title));
    if (typeof deal.summary === 'string' && deal.summary) copy.append(node('p', deal.summary));
    const meta = node('div', null, 'py-hot-meta');
    const source = https(deal.communityUrl);
    if (source) meta.append(link(source, '출처 · ' + (Object.hasOwn(communities, deal.community) ? communities[deal.community] : '원글')));
    meta.append(dateText(deal.verifiedAt, '확인'));
    if (deal.endsAt) meta.append(dateText(deal.endsAt, '마감'));
    copy.append(meta);
    const buy = node('div', null, 'py-hot-buy');
    const price = node('div');
    price.append(node('small', '최종가'), node('strong', finalPrice(deal.price, deal.currency)));
    buy.append(price);
    const purchase = link(https(deal.url), '구매처 보기 ↗');
    purchase.setAttribute('aria-label', deal.title + ' 구매처 보기');
    buy.append(purchase);
    if (typeof deal.priceNote === 'string' && deal.priceNote) buy.append(node('p', deal.priceNote));
    item.append(copy, buy);
    list.append(item);
  }
  root.replaceChildren(list);
}

async function refresh(root) {
  try {
    const response = await fetch('./hot-deals.json', {cache: 'no-cache'});
    if (!response.ok) throw new Error('Unable to load hot deals');
    draw(root, activeDeals(await response.json()));
  } catch {
    const state = node('p', '핫딜을 불러오지 못했어요. ', 'py-hot-state');
    state.setAttribute('role', 'status');
    const retry = node('button', '다시 불러오기');
    retry.type = 'button';
    retry.addEventListener('click', () => {retry.disabled = true; refresh(root);});
    state.append(retry);
    root.replaceChildren(state);
  }
}

const root = typeof document !== 'undefined' ? document.getElementById('py-hot-deals') : null;
if (root) refresh(root);
