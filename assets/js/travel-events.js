// Mr. Hotel & Travel — 해외이벤트 (travel/events.html)
// 데이터: travel/pay-events.json + travel/prep.json (air·lounge·dutyfree·move), id 기준 중복 제거
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
  const safeUrl = (u) => {
    const s = String(u || '').trim();
    return /^https?:\/\//i.test(s) ? s : '';
  };
  const squash = (s) => String(s || '').replace(/[\s!·,.~?\[\]()]/g, '').toLowerCase();

  // 한국 표준시(KST) 기준 오늘 날짜 (YYYY-MM-DD)
  const kstNow = () => new Date(Date.now() + 9 * 3600e3);
  const TODAY = kstNow().toISOString().slice(0, 10);
  const TODAY_MS = Date.parse(TODAY);
  const TWO_YEARS_MS = 730 * 864e5;

  const ymd = (s) => (s ? s.slice(2).replace(/-/g, '.') : '');
  const md = (s) => (s ? s.slice(5).replace(/-/g, '.') : '');
  const realEnd = (end) => {
    if (!end || typeof end !== 'string') return null;
    const t = Date.parse(end);
    if (!Number.isFinite(t)) return null;
    return t - TODAY_MS <= TWO_YEARS_MS ? end : null;
  };

  // 카드사·페이사 브랜드 점 색상 톤 (style.css --cat-1..5)
  const ISSUER_TONE = {
    'KB국민카드': 4, '신한카드': 1, '삼성카드': 1, '현대카드': 5,
    '롯데카드': 2, '하나카드': 3, '우리카드': 1, 'NH농협카드': 3,
    'BC카드': 2, 'IBK기업은행': 1, 'iM뱅크': 3, '광주은행': 1,
    '네이버페이': 3, '카카오페이': 4, '토스페이': 1, '페이코': 2,
  };
  const issuerTone = (name, isPay) => {
    if (ISSUER_TONE[name]) return ISSUER_TONE[name];
    if (isPay) return 3;
    return 1;
  };

  // travel/places.json 기본 폴백 매핑 (places.json 로드 성공 시 병합)
  const PLACE_MAP = new Map([
    ['JP', { name: '일본', flag: '🇯🇵' }],
    ['CN', { name: '중국', flag: '🇨🇳' }],
    ['TW', { name: '대만', flag: '🇹🇼' }],
    ['HK', { name: '홍콩', flag: '🇭🇰' }],
    ['MO', { name: '마카오', flag: '🇲🇴' }],
    ['MN', { name: '몽골', flag: '🇲🇳' }],
    ['VN', { name: '베트남', flag: '🇻🇳' }],
    ['TH', { name: '태국', flag: '🇹🇭' }],
    ['PH', { name: '필리핀', flag: '🇵🇭' }],
    ['SG', { name: '싱가포르', flag: '🇸🇬' }],
    ['MY', { name: '말레이시아', flag: '🇲🇾' }],
    ['ID', { name: '인도네시아', flag: '🇮🇩' }],
    ['LA', { name: '라오스', flag: '🇱🇦' }],
    ['GU', { name: '괌·사이판', flag: '🇬🇺' }],
    ['AU', { name: '호주', flag: '🇦🇺' }],
    ['NZ', { name: '뉴질랜드', flag: '🇳🇿' }],
    ['US', { name: '미국 본토', flag: '🇺🇸' }],
    ['HI', { name: '하와이', flag: '🌺' }],
    ['CA', { name: '캐나다', flag: '🇨🇦' }],
    ['FR', { name: '프랑스', flag: '🇫🇷' }],
    ['IT', { name: '이탈리아', flag: '🇮🇹' }],
    ['ES', { name: '스페인', flag: '🇪🇸' }],
    ['GB', { name: '영국', flag: '🇬🇧' }],
    ['CH', { name: '스위스', flag: '🇨🇭' }],
    ['TR', { name: '튀르키예', flag: '🇹🇷' }],
    ['AE', { name: '아랍에미리트', flag: '🇦🇪' }],
  ]);
  const FLAG_BY_NAME = new Map();
  const rebuildNameMap = () => {
    FLAG_BY_NAME.clear();
    for (const info of PLACE_MAP.values()) {
      FLAG_BY_NAME.set(info.name, info.flag);
    }
  };
  rebuildNameMap();

  const GLOBAL_KEY = '__GLOBAL__';
  const GLOBAL_LABEL = '전 세계';
  const PREP_SECTIONS = ['air', 'lounge', 'dutyfree', 'move'];

  // 발급사/채널 기반 페이사 분류: issuer에 '페이' 포함 또는 channel이 페이사면 'pay', 나머지는 'card'
  const BRAND_ISSUER_RX = /visa|비자|mastercard|마스터|amex|아멕스|american\s*express|jcb|unionpay|은련|유니온\s*페이/i;
  const PAY_ISSUER_RX = /페이|페이코|payco|naver\s*pay|kakao\s*pay|toss\s*pay/i;
  const PAY_CHANNEL_RX = /페이|페이코|토스|카카오|네이버|pay/i;
  function classifyType(raw) {
    const issuer = String(raw.issuer || '').trim();
    const channel = String(raw.channel || '').trim();
    if (BRAND_ISSUER_RX.test(issuer)) return 'brand';
    if (PAY_ISSUER_RX.test(issuer)) return 'pay';
    if (channel && channel !== '카드사' && PAY_CHANNEL_RX.test(channel)) return 'pay';
    return 'card';
  }

  function resolvePlaces(rawPlaces) {
    if (!Array.isArray(rawPlaces) || !rawPlaces.length) return [];
    const seen = new Set();
    const out = [];
    for (const item of rawPlaces) {
      const key = String(item || '').trim();
      if (!key) continue;
      const mapped = PLACE_MAP.get(key.toUpperCase());
      const name = mapped ? mapped.name : key;
      const flag = mapped ? mapped.flag : (FLAG_BY_NAME.get(name) || '');
      if (!seen.has(name)) {
        seen.add(name);
        out.push({ code: key, name, flag });
      }
    }
    return out;
  }

  function normalizeEvent(raw, sourceRank) {
    const id = String(raw.id || '').trim() || `${raw.issuer || ''}|${raw.title || ''}|${raw.end || ''}`;
    const title = String(raw.title || '').trim();
    const issuer = String(raw.issuer || '').trim();
    const channel = String(raw.channel || '').trim();
    const type = classifyType(raw);

    let benefit = String(raw.benefit ?? raw.text ?? '').trim();
    if (benefit && squash(benefit) === squash(title)) benefit = '';

    const end = realEnd(raw.end);
    const start = raw.start && typeof raw.start === 'string' ? raw.start : null;
    const endMs = end ? Date.parse(end) : null;
    const expired = endMs !== null && end < TODAY;
    const diffDays = endMs !== null ? Math.round((endMs - TODAY_MS) / 864e5) : null;
    const places = resolvePlaces(raw.places);
    const isGlobal = places.length === 0;

    let displayIssuer = issuer || channel || '카드사';
    if (type === 'pay' && channel && channel !== '카드사' && channel !== issuer) {
      displayIssuer = issuer ? `${channel} · ${issuer}` : channel;
    }

    const placeSearch = isGlobal
      ? `${GLOBAL_LABEL} 전세계`
      : places.map((p) => `${p.name} ${p.code}`).join(' ');
    const searchText = [
      title,
      benefit,
      issuer,
      channel,
      displayIssuer,
      placeSearch,
      type === 'pay' ? '페이사' : '카드사',
    ].join(' ').toLowerCase();

    return {
      id,
      title,
      benefit,
      issuer: issuer || channel || '카드사',
      displayIssuer,
      channel,
      type,
      start,
      end,
      endMs,
      diffDays,
      expired,
      upcoming: Boolean(start && start > TODAY),
      register: Boolean(raw.register),
      places,
      isGlobal,
      url: safeUrl(raw.url),
      sourceRank,
      searchText,
    };
  }

  function mergeSources(payData, prepData, brandData) {
    const byId = new Map();

    if (payData && Array.isArray(payData.events)) {
      for (const raw of payData.events) {
        if (!raw || !raw.title) continue;
        const ev = normalizeEvent(raw, 0);
        if (!byId.has(ev.id)) byId.set(ev.id, ev);
      }
    }

    if (brandData && Array.isArray(brandData.providers)) {
      for (const raw of brandData.providers) {
        if (!raw || !raw.title) continue;
        const ev = normalizeEvent({
          id: raw.id,
          issuer: raw.issuer,
          channel: raw.kind === 'pay' ? '페이사' : '브랜드사',
          title: raw.title,
          benefit: raw.benefit,
          text: raw.benefit,
          url: raw.url,
          official: true,
        }, 2);
        if (!byId.has(ev.id)) byId.set(ev.id, ev);
      }
    }

    if (prepData && typeof prepData === 'object') {
      for (const sec of PREP_SECTIONS) {
        const list = prepData[sec] && Array.isArray(prepData[sec].events) ? prepData[sec].events : [];
        for (const raw of list) {
          if (!raw || !raw.title) continue;
          const ev = normalizeEvent(raw, 1);
          ev.layer = 'prep';
          ev.section = sec;
          if (!byId.has(ev.id)) byId.set(ev.id, ev);
        }
      }
    }

    return [...byId.values()];
  }

  // 상태
  const state = {
    all: [],
    q: '',
    type: 'all',
    view: (localStorage.getItem('te.view') === 'list' ? 'list' : 'grid'),     // 'all' | 'card' | 'pay'
    place: 'all',    // 'all' | '__GLOBAL__' | 국가명
    sort: 'ending',  // 'ending' | 'latest'
    showExpired: false,
    builtPay: null,
    builtPrep: null,
    loaded: false,
  };

  function getExpiryPool() {
    return state.showExpired ? state.all : state.all.filter((e) => !e.expired);
  }

  function matchesQuery(ev, tokens) {
    if (!tokens.length) return true;
    for (const tk of tokens) {
      if (!ev.searchText.includes(tk)) return false;
    }
    return true;
  }

  function matchesPlace(ev, place) {
    if (place === 'all') return true;
    if (place === GLOBAL_KEY) return ev.isGlobal;
    return ev.places.some((p) => p.name === place);
  }

  function sortEvents(list) {
    const arr = list.slice();
    if (state.sort === 'latest') {
      arr.sort((a, b) => {
        if (a.expired !== b.expired) return a.expired ? 1 : -1;
        const as = a.start || '';
        const bs = b.start || '';
        if (as !== bs) return bs.localeCompare(as);
        const ae = a.end || '';
        const be = b.end || '';
        if (ae !== be) return be.localeCompare(ae);
        if (a.sourceRank !== b.sourceRank) return a.sourceRank - b.sourceRank;
        return a.title.localeCompare(b.title, 'ko');
      });
    } else {
      // 마감 임박순 (기본): 진행 중 우선 → 마감일 오름차순(상시는 뒤) → 마감된 이벤트는 최근 마감순
      arr.sort((a, b) => {
        if (a.expired !== b.expired) return a.expired ? 1 : -1;
        if (!a.expired) {
          const ae = a.end || '9999-12-31';
          const be = b.end || '9999-12-31';
          if (ae !== be) return ae.localeCompare(be);
          if (a.upcoming !== b.upcoming) return a.upcoming ? 1 : -1;
        } else {
          const ae = a.end || '';
          const be = b.end || '';
          if (ae !== be) return be.localeCompare(ae);
        }
        return a.issuer.localeCompare(b.issuer, 'ko') || a.title.localeCompare(b.title, 'ko');
      });
    }
    return arr;
  }

  function ddayBadge(ev) {
    if (!ev.end) return { text: '상시', cls: '' };
    if (ev.expired) return { text: '마감', cls: 'is-expired' };
    if (ev.diffDays <= 0) return { text: '오늘 마감', cls: 'is-soon' };
    if (ev.diffDays <= 7) return { text: `D-${ev.diffDays}`, cls: 'is-soon' };
    return { text: `D-${ev.diffDays}`, cls: '' };
  }

  function inLayer(ev, layer) {
    if (layer === 'all') return true;
    if (layer === 'place') return Array.isArray(ev.places) && ev.places.length > 0;
    if (layer === 'prep') return ev.layer === 'prep';
    return ev.type === layer;
  }

  function renderTypeChips(pool, tokens) {
    const qPool = pool.filter((e) => matchesQuery(e, tokens) && matchesPlace(e, state.place));
    const counts = {
      all: qPool.length,
      place: qPool.filter((e) => inLayer(e, 'place')).length,
      card: qPool.filter((e) => e.type === 'card').length,
      pay: qPool.filter((e) => e.type === 'pay').length,
      brand: qPool.filter((e) => e.type === 'brand').length,
      prep: qPool.filter((e) => e.layer === 'prep').length,
    };
    const items = [
      ['all', '전체'],
      ['place', '여행지'],
      ['prep', '여행준비'],
      ['card', '카드사'],
      ['pay', '페이사'],
      ['brand', '브랜드사'],
    ];
    $('te-types').innerHTML = items.map(([val, label]) => (
      `<button type="button" class="te-chip" data-type="${val}" aria-pressed="${state.type === val}">${label}<span>${counts[val]}</span></button>`
    )).join('');
  }

  function renderPlaceChips(pool, tokens) {
    // 데이터(현재 만료 표시 범위)에 등장하는 국가만 수집
    const presentCountries = new Map(); // name -> { flag, total }
    let hasGlobal = false;
    for (const ev of pool) {
      if (ev.isGlobal) {
        hasGlobal = true;
      } else {
        for (const p of ev.places) {
          const prev = presentCountries.get(p.name) || { flag: p.flag, total: 0 };
          prev.total += 1;
          presentCountries.set(p.name, prev);
        }
      }
    }

    // 선택된 국가가 현재 풀에 없으면 '전체'로 복귀
    if (state.place !== 'all') {
      const valid = state.place === GLOBAL_KEY ? hasGlobal : presentCountries.has(state.place);
      if (!valid) state.place = 'all';
    }

    // 현재 검색어 + 구분 필터 기준 건수 집계
    const base = pool.filter((e) => matchesQuery(e, tokens) && (state.type === 'all' || e.type === state.type));
    let globalCount = 0;
    const countryCounts = new Map();
    for (const ev of base) {
      if (ev.isGlobal) {
        globalCount += 1;
      } else {
        for (const p of ev.places) {
          countryCounts.set(p.name, (countryCounts.get(p.name) || 0) + 1);
        }
      }
    }

    const sortedCountries = [...presentCountries.entries()]
      .sort((a, b) => b[1].total - a[1].total || a[0].localeCompare(b[0], 'ko'));

    const chips = [
      `<button type="button" class="te-chip" data-place="all" aria-pressed="${state.place === 'all'}">전체<span>${base.length}</span></button>`,
    ];
    if (hasGlobal) {
      chips.push(
        `<button type="button" class="te-chip" data-place="${GLOBAL_KEY}" aria-pressed="${state.place === GLOBAL_KEY}">${GLOBAL_LABEL}<span>${globalCount}</span></button>`
      );
    }
    for (const [name, info] of sortedCountries) {
      const cnt = countryCounts.get(name) || 0;
      const prefix = info.flag ? `${info.flag} ` : '';
      chips.push(
        `<button type="button" class="te-chip" data-place="${esc(name)}" aria-pressed="${state.place === name}">${prefix}${esc(name)}<span>${cnt}</span></button>`
      );
    }
    $('te-places').innerHTML = chips.join('');
  }

  function renderRow(ev) {
    const dd = ddayBadge(ev);
    const tone = issuerTone(ev.type === 'pay' && ev.channel ? ev.channel : ev.issuer, ev.type === 'pay');
    const places = ev.places.length ? ev.places.map((p) => p.name).join('·') : GLOBAL_LABEL;
    const inner = `
      <span class="te-row-day ${dd.cls || ''}">${dd.text}</span>
      <span class="te-row-issuer"><i class="te-dot" data-tone="${tone}" aria-hidden="true"></i>${esc(ev.displayIssuer)}</span>
      <span class="te-row-title">${esc(ev.title)}</span>
      <span class="te-row-place">${esc(places)}</span>
      <span class="te-row-end">${ev.end ? `~${ymd(ev.end)}` : '상시'}</span>
    `;
    const cls = `te-row${ev.expired ? ' is-expired' : ''}`;
    return ev.url
      ? `<li><a class="${cls}" href="${esc(ev.url)}" target="_blank" rel="noopener noreferrer">${inner}</a></li>`
      : `<li><div class="${cls}">${inner}</div></li>`;
  }

  function renderCard(ev) {
    const dd = ddayBadge(ev);
    const tone = issuerTone(ev.type === 'pay' && ev.channel ? ev.channel : ev.issuer, ev.type === 'pay');
    const placeTags = ev.isGlobal
      ? `<span class="te-place is-global">${GLOBAL_LABEL}</span>`
      : ev.places.map((p) => `<span class="te-place">${p.flag ? `${p.flag} ` : ''}${esc(p.name)}</span>`).join('');

    const metaBits = [];
    metaBits.push(ev.end ? `~${ymd(ev.end)}` : '상시');
    if (ev.upcoming && ev.start) metaBits.push(`<span class="te-pill">${md(ev.start)} 시작</span>`);
    if (ev.register) metaBits.push('<span class="te-pill">사전 등록</span>');

    const inner = `
      <div class="te-card-top">
        <div class="te-badges">
          <span class="te-issuer${ev.type === 'pay' ? ' is-pay' : ''}"><i class="te-dot" data-tone="${tone}" aria-hidden="true"></i>${esc(ev.displayIssuer)}</span>
          ${placeTags}
        </div>
        <span class="te-dday${dd.cls ? ' ' + dd.cls : ''}">${dd.text}</span>
      </div>
      <h2 class="te-title">${esc(ev.title)}</h2>
      ${ev.benefit ? `<p class="te-benefit">${esc(ev.benefit)}</p>` : ''}
      <div class="te-card-foot">
        <span class="te-meta">${metaBits.join(' ')}</span>
        ${ev.url ? '<span class="te-cta">자세히 <span class="te-cta-arrow" aria-hidden="true">↗</span></span>' : ''}
      </div>
    `;

    const cls = `te-card${ev.expired ? ' is-expired' : ''}`;
    if (ev.url) {
      return `<li class="te-item"><a class="${cls}" href="${esc(ev.url)}" target="_blank" rel="noopener noreferrer">${inner}</a></li>`;
    }
    return `<li class="te-item"><article class="${cls}">${inner}</article></li>`;
  }

  function render() {
    if (!state.loaded) return;
    const pool = getExpiryPool();
    const tokens = state.q.trim().toLowerCase().split(/\s+/).filter(Boolean);

    renderPlaceChips(pool, tokens);
    renderTypeChips(pool, tokens);

    const filtered = sortEvents(
      pool.filter((ev) => (
        inLayer(ev, state.type)
        && matchesPlace(ev, state.place)
        && matchesQuery(ev, tokens)
      ))
    );

    const expiredTotal = state.all.filter((e) => e.expired).length;
    $('te-expired-n').textContent = expiredTotal ? `(${expiredTotal})` : '';
    $('te-count').innerHTML = `해외 이벤트 <strong>${filtered.length}</strong>건`;

    const listEl = $('te-list');
    if (!filtered.length) {
      listEl.innerHTML = `
        <div class="te-state" role="status">
          <p class="te-state-title">조건에 맞는 이벤트가 없습니다</p>
          <p class="te-state-desc">검색어나 필터를 초기화해 전체 이벤트를 확인해 보세요.</p>
          <button type="button" class="te-btn" id="te-reset">필터 초기화</button>
        </div>`;
      return;
    }

    listEl.innerHTML = state.view === 'list'
      ? `<ul class="te-rows" role="list">${filtered.map(renderRow).join('')}</ul>`
      : `<ul class="te-grid" role="list">${filtered.map(renderCard).join('')}</ul>`;
  }

  function renderFooter() {
    const bits = [];
    if (state.builtPay) bits.push(`해외결제 ${ymd(state.builtPay)}`);
    if (state.builtPrep) bits.push(`여행준비 ${ymd(state.builtPrep)}`);
    const prefix = bits.length ? `${bits.join(' · ')} 기준 · ` : '';
    $('te-foot').textContent = `${prefix}혜택과 참여 조건은 각 카드사·페이사 공식 페이지에서 확인하세요.`;
  }

  function showPartialError(failedNames) {
    const box = $('te-error');
    box.hidden = false;
    box.innerHTML = `
      <span>일부 이벤트 데이터를 불러오지 못했습니다. (${esc(failedNames.join(', '))})</span>
      <button type="button" class="te-btn" data-retry>다시 시도</button>`;
  }

  function showFatalError() {
    $('te-error').hidden = true;
    $('te-filters').hidden = true;
    $('te-count').textContent = '데이터 불러오기 실패';
    $('te-list').innerHTML = `
      <div class="te-state" role="alert">
        <p class="te-state-title">이벤트 데이터를 불러오지 못했습니다</p>
        <p class="te-state-desc">네트워크 연결을 확인한 뒤 다시 시도해 주세요.</p>
        <button type="button" class="te-btn" data-retry>다시 시도</button>
      </div>`;
  }

  function resetFilters() {
    state.q = '';
    state.type = 'all';
    state.place = 'all';
    state.showExpired = false;
    $('te-q').value = '';
    $('te-clear').hidden = true;
    $('te-expired').checked = false;
    render();
  }

  async function loadData() {
    const getJSON = (url) => (window.MS && typeof MS.getJSON === 'function'
      ? MS.getJSON(url)
      : fetch(url).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }));

    $('te-error').hidden = true;
    if (!state.loaded) {
      $('te-list').innerHTML = '<div class="te-state" role="status">이벤트를 불러오는 중…</div>';
    }

    const [payRes, prepRes, placesRes, brandRes, payPayRes] = await Promise.allSettled([
      getJSON('pay-events.json'),
      getJSON('prep.json'),
      getJSON('places.json'),
      getJSON('pay-brand.json'),
      getJSON('pay-events-pay.json'),
    ]);

    if (placesRes.status === 'fulfilled' && placesRes.value && Array.isArray(placesRes.value.places)) {
      for (const p of placesRes.value.places) {
        if (p && p.id && p.name) {
          PLACE_MAP.set(String(p.id).toUpperCase(), { name: p.name, flag: p.flag || '' });
        }
      }
      rebuildNameMap();
    }

    const payOk = payRes.status === 'fulfilled' && payRes.value && Array.isArray(payRes.value.events);
    const prepOk = prepRes.status === 'fulfilled' && prepRes.value && typeof prepRes.value === 'object'
      && PREP_SECTIONS.some((sec) => prepRes.value[sec] && Array.isArray(prepRes.value[sec].events));

    if (!payOk && !prepOk) {
      state.loaded = false;
      showFatalError();
      throw new Error('Failed to load travel events data');
    }

    const failed = [];
    if (!payOk) failed.push('해외결제 이벤트');
    if (!prepOk) failed.push('여행준비 이벤트');
    if (failed.length) showPartialError(failed);

    const payData = payOk ? payRes.value : null;
    // 간편결제사 공식 페이지에서 모은 행사(네이버페이·페이코·토스페이)를 합친다.
    if (payPayRes.status === 'fulfilled' && payPayRes.value && Array.isArray(payPayRes.value.events) && payPayRes.value.events.length) {
      if (payData) payData.events = payData.events.concat(payPayRes.value.events);
      else state.payOnly = payPayRes.value;
    }
    const prepData = prepOk ? prepRes.value : null;
    state.builtPay = payData ? payData.built : null;
    state.builtPrep = prepData ? prepData.built : null;
    const brandData = brandRes.status === 'fulfilled' && brandRes.value && Array.isArray(brandRes.value.providers)
      ? brandRes.value : null;
    state.all = mergeSources(payData || state.payOnly, prepData, brandData);
    state.loaded = true;
    $('te-filters').hidden = false;

    render();
    renderFooter();
  }

  function bindEvents() {
    const qInput = $('te-q');
    const clearBtn = $('te-clear');
    let debounceTimer = null;

    qInput.addEventListener('input', () => {
      clearBtn.hidden = !qInput.value;
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        state.q = qInput.value;
        render();
      }, 80);
    });

    clearBtn.addEventListener('click', () => {
      qInput.value = '';
      clearBtn.hidden = true;
      state.q = '';
      render();
      qInput.focus();
    });

    $('te-types').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-type]');
      if (!btn) return;
      state.type = btn.dataset.type;
      render();
    });

    const viewBtns = [...document.querySelectorAll('.te-view button')];
    const syncView = () => viewBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === state.view)));
    viewBtns.forEach((btn) => btn.addEventListener('click', () => {
      state.view = btn.dataset.view;
      localStorage.setItem('te.view', state.view);
      syncView();
      render();
    }));
    syncView();

    $('te-places').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-place]');
      if (!btn) return;
      state.place = btn.dataset.place;
      render();
    });

    $('te-expired').addEventListener('change', (e) => {
      state.showExpired = e.target.checked;
      render();
    });

    $('te-sort').addEventListener('change', (e) => {
      state.sort = e.target.value;
      render();
    });

    document.addEventListener('click', (e) => {
      if (e.target.closest('#te-reset')) {
        resetFilters();
        $('te-q').focus();
        return;
      }
      if (e.target.closest('[data-retry]')) {
        loadData().catch(() => {});
      }
    });

    window.addEventListener('datarefresh', (e) => {
      if (e.detail && Array.isArray(e.detail.tasks)) {
        e.detail.tasks.push(loadData());
      }
    });
  }

  bindEvents();
  loadData().catch(() => {});
})();
