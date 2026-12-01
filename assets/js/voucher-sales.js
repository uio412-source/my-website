const labels = {onnuri: '온누리상품권', 'seoul-love': '서울사랑상품권', 'seoul-love-online': '온라인 서울사랑상품권(광역)'};
const fallbackSchedule = '다음 일정 미확인';

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function officialUrl(value) {
  try {
    const parsed = new URL(value);
    const official = /(?:^|\.)(?:go\.kr|korea\.kr|semas\.or\.kr)$/.test(parsed.hostname);
    return official && parsed.protocol === 'https:' && !parsed.port && !parsed.username && !parsed.password ? parsed.href : '';
  } catch { return ''; }
}

function date(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
  const day = new Date(value + 'T00:00:00Z');
  return Number.isFinite(+day) && day.toISOString().slice(0, 10) === value ? value : '';
}

export function voucherSales(payload) {
  const input = Array.isArray(payload?.items) ? payload.items : [];
  return {
    checkedAt: date(payload?.checkedAt),
    items: Object.entries(labels).filter(([id]) => id !== 'seoul-love-online' || input.some(item => item?.id === id && officialUrl(item?.url))).map(([id, name]) => {
      const item = input.find(item => item?.id === id);
      return {id, name, discount: text(item?.discountText), schedule: text(item?.scheduleText) || fallbackSchedule, detail: text(item?.detail), url: officialUrl(item?.url)};
    }),
  };
}

function make(tag, value, className) {
  const element = document.createElement(tag);
  if (value) element.textContent = value;
  if (className) element.className = className;
  return element;
}

export function renderVoucherSales(list, checked, data) {
  checked.replaceChildren();
  if (data.checkedAt) {
    const time = make('time', data.checkedAt.replaceAll('-', '.'));
    time.dateTime = data.checkedAt;
    checked.append(time, ' 확인');
  }
  list.replaceChildren(...data.items.map(item => {
    const card = make('li', '', 'py-voucher-card');
    card.dataset.voucher = item.id;
    const title = make('div', '', 'py-voucher-title');
    title.append(make('h3', item.name));
    if (item.discount) title.append(make('span', item.discount, 'py-voucher-discount'));
    card.append(title, make('p', item.schedule, 'py-voucher-schedule'));
    if (item.detail) card.append(make('p', item.detail, 'py-voucher-detail'));
    if (item.url) {
      const link = make('a', '공식 안내 ↗', 'py-voucher-source');
      link.setAttribute('aria-label', item.name + ' 공식 안내');
      link.href = item.url;
      card.append(link);
    }
    return card;
  }));
}

const list = typeof document !== 'undefined' ? document.getElementById('py-voucher-list') : null;
const checked = typeof document !== 'undefined' ? document.getElementById('py-voucher-checked') : null;
if (list && checked) {
  fetch('./voucher-sales.json', {cache: 'no-cache'})
    .then(response => {
      if (!response.ok) throw new Error('Unable to load voucher sales');
      return response.json();
    })
    .then(payload => renderVoucherSales(list, checked, voucherSales(payload)))
    .catch(() => {}); // HTML의 미확인 상태를 그대로 유지
}
