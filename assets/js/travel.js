// Mr. Hotel & Travel — 여행지(index.html) · 여행준비(prep.html)
// 데이터: travel/places.json(여행지 정보, 직접 수정), travel/world.json(지도, tools/travel/world.mjs),
//         travel/prep.json(여행준비, 배포 때 tools/travel/prep.py가 생성),
//         travel/pay-events.json(여행지 탭 해외결제 카드·페이 이벤트, 배포 때 tools/travel/pay_events.py가 생성)
(() => {
  const page = document.body.dataset.page;
  const $ = (id) => document.getElementById('tv-' + id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  const kst = new Date(Date.now() + 9 * 3600e3);
  const TODAY = kst.toISOString().slice(0, 10);
  const MONTH = kst.getUTCMonth(); // 0~11
  const ymd = (s) => (s ? s.slice(2).replace(/-/g, '.') : '');
  // '~99.12.31'·'2999-12-31' 같은 수집 오류(또는 2년 넘게 남은 날짜)는 끝나는 날이 없는 상시로 봄
  const TWO_YEARS = 730 * 864e5;
  const realEnd = (end) => {
    if (!end) return null;
    const t = Date.parse(end);
    return Number.isFinite(t) && t - Date.parse(TODAY) <= TWO_YEARS ? end : null;
  };
  const dday = (end) => {
    const e = realEnd(end);
    if (!e) return '상시';
    const d = Math.round((Date.parse(e) - Date.parse(TODAY)) / 864e5);
    return d <= 0 ? '오늘 마감' : 'D-' + d;
  };
  const won = (n) => (n >= 10000 ? (n / 10000).toFixed(n % 10000 ? 1 : 0) + '억' : n + '만');
  const SEASON = ['비수기', '보통', '성수기'];

  // 카드사 타일 (짧은 이름, 색)
  const ISSUER = {
    'KB국민카드': ['KB', 4], '신한카드': ['신한', 1], '삼성카드': ['삼성', 1], '현대카드': ['현대', 5],
    '롯데카드': ['롯데', 2], '하나카드': ['하나', 3], '우리카드': ['우리', 1], 'NH농협카드': ['NH', 3],
    'BC카드': ['BC', 2], 'IBK기업은행': ['IBK', 1], 'iM뱅크': ['iM', 3], '광주은행': ['광주', 1],
  };
  const issuerTile = (name) => {
    const [a, tone] = ISSUER[name] || [name.slice(0, 2), 1];
    return `<span class="tile" data-tone="${tone}" data-len="${Math.min(a.length, 4)}" aria-hidden="true">${esc(a)}</span>`;
  };
  // ======================= 여행지 =======================
  async function placesPage() {
    const [pdata, world] = await Promise.all([MS.getJSON('places.json'), MS.getJSON('world.json')]);
    const places = pdata.places;
    const byId = Object.fromEntries(places.map((p) => [p.id, p]));
    const regions = [{ id: 'all', name: '전체' }, ...pdata.regions];

    // world.mjs와 같은 투영(Natural Earth, 태평양 중심)
    const project = (lon, lat) => {
      let l = lon - world.l0;
      l = (((l + 180) % 360) + 360) % 360 - 180;
      const lam = (l * Math.PI) / 180, phi = (lat * Math.PI) / 180, p2 = phi * phi, p4 = p2 * p2;
      const x = lam * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)));
      const y = phi * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)));
      return [world.tx + world.k * x, world.ty - world.k * y];
    };
    for (const p of places) [p.x, p.y] = project(p.lon, p.lat);
    const LEFT = new Set(['MO', 'LA', 'MY', 'ES', 'HI', 'FR', 'GB']); // 이름표를 왼쪽에

    const fromHash = () => byId[location.hash.slice(1).toUpperCase()] ? location.hash.slice(1).toUpperCase() : null;
    let sel = fromHash() || (byId[store.get('mrtravel.place')] ? store.get('mrtravel.place') : 'JP');
    // 휴대폰에선 세계 전체가 너무 작아서, 고른 나라의 지역부터 보여 줌
    let region = fromHash() || innerWidth <= 720 ? byId[sel].region : 'all';

    // ----- 지도 -----
    const box = $('map');
    box.innerHTML = `<svg class="tv-svg" viewBox="0 0 ${world.w} ${world.h}" role="img" aria-label="여행지 세계지도">
      <path class="tv-shape" id="tv-shape" d=""/>
      <path class="tv-borders" d="${world.borders}"/>
      <path class="tv-land" d="${world.land}"/>
      <g class="tv-pins">${places.map((p) => `<g class="tv-pin" data-id="${p.id}" tabindex="0" role="button" aria-label="${esc(p.name)}">
        <circle class="hit" r="13"/><circle class="dot" r="5"/>
        <text class="lab" x="${LEFT.has(p.id) ? -9 : 9}" y="4" text-anchor="${LEFT.has(p.id) ? 'end' : 'start'}">${esc(p.name)}</text></g>`).join('')}</g>
    </svg>`;
    const svg = box.querySelector('svg');
    const pins = [...svg.querySelectorAll('.tv-pin')];
    let vb = [0, 0, world.w, world.h];
    const setVB = (v) => {
      vb = v;
      svg.setAttribute('viewBox', v.map((n) => n.toFixed(2)).join(' '));
      const s = v[2] / Math.max(1, svg.clientWidth || box.clientWidth || 600); // 화면 1px = 지도 몇 단위
      for (const g of pins) {
        const p = byId[g.dataset.id];
        g.setAttribute('transform', `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) scale(${(s * 1.0).toFixed(4)})`);
      }
    };
    // 화면 비율(데스크톱 1000:470, 모바일 4:3)에 맞춰 지역이 꽉 차게
    const target = (rid) => {
      const ar = svg.clientWidth && svg.clientHeight ? svg.clientWidth / svg.clientHeight : world.w / world.h;
      let x0 = 0, x1 = world.w, y0 = 0, y1 = world.h, pad = 0, minW = 0;
      if (rid !== 'all') {
        const ps = places.filter((p) => p.region === rid);
        x0 = Math.min(...ps.map((p) => p.x)); x1 = Math.max(...ps.map((p) => p.x));
        y0 = Math.min(...ps.map((p) => p.y)); y1 = Math.max(...ps.map((p) => p.y));
        pad = 34; minW = 170;
      }
      let w = Math.max(x1 - x0 + pad * 2.6, minW), h = Math.max(y1 - y0 + pad * 2, 80);
      if (w / h < ar) w = h * ar; else h = w / ar;
      const cx = (x0 + x1) / 2 + (rid === 'all' ? 0 : 8), cy = (y0 + y1) / 2;
      return [cx - w / 2, cy - h / 2, w, h];
    };
    let anim;
    const zoomTo = (rid, instant) => {
      const from = vb.slice(), to = target(rid);
      cancelAnimationFrame(anim);
      svg.classList.toggle('zoomed', rid !== 'all');
      if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches) { setVB(to); return; }
      const t0 = performance.now(), D = 480;
      const step = (now) => {
        const k = Math.min(1, (now - t0) / D), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        setVB(from.map((a, i) => a + (to[i] - a) * e));
        if (k < 1) anim = requestAnimationFrame(step);
      };
      anim = requestAnimationFrame(step);
    };

    const regionTabs = () => {
      $('regions').innerHTML = regions.map((r) => `<button type="button" role="tab" data-id="${r.id}" aria-selected="${r.id === region}">${esc(r.name)}<span>${r.id === 'all' ? places.length : places.filter((p) => p.region === r.id).length}</span></button>`).join('');
    };
    // 칩에도 끝나기 60일 안이면 남은 날을 작게 (지도에서 고를 때부터 보이게)
    const chipDay = (p) => {
      if (!p.entryUntil) return '';
      const d = Math.round((Date.parse(p.entryUntil) - Date.parse(TODAY)) / 864e5);
      return d >= 0 && d <= 60 ? ` <small class="tv-chip-d">무비자 D-${d}</small>` : '';
    };
    const chipsRow = () => {
      const list = places.filter((p) => region === 'all' || p.region === region);
      $('chips').innerHTML = list.map((p) => `<button type="button" role="listitem" class="tv-chip" data-id="${p.id}" aria-pressed="${p.id === sel}">${p.flag} ${esc(p.name)}${chipDay(p)}</button>`).join('');
    };

    // ----- 상세 -----
    const bar = (lo, hi, max) => `<div class="bar"><i style="left:${Math.min(100, (lo / max) * 100)}%;width:${Math.max(2, Math.min(100, (hi / max) * 100) - Math.min(100, (lo / max) * 100))}%"></i></div>`;
    // 월별 참고가(만원): places.json에 airM·hotelM(12칸)이 있으면 그 값, 없으면 시세 범위를 시즌(비수기·보통·성수기)에 맞춰 나눈 추정값
    const SHARE = [0.15, 0.35, 0.6];
    const monthly = (p, key) => p[key + 'M'] || p.season.map((v) => Math.round(p[key][0] + (p[key][1] - p[key][0]) * SHARE[v]));
    const priceRow = (vals, p) => vals.map((v, i) => `<span class="pv s${p.season[i]}${i === MONTH ? ' now' : ''}">${v}</span>`).join('');
    // 한시 무비자 등 끝나는 날(entryUntil): 60일 안이면 D-day로 강조, 지나면 '기한 지남'으로 바꿔 지난 조건을 그대로 믿지 않게
    // 확인일은 나라에 entryChecked가 있으면 그 날짜(그 나라만 다시 확인한 경우), 없으면 전체 확인일
    const entryChecked = pdata.entryChecked;
    const untilTag = (p) => {
      if (!p.entryUntil) return '';
      const d = Math.round((Date.parse(p.entryUntil) - Date.parse(TODAY)) / 864e5);
      if (d < 0) return `<span class="tv-until over">한시 기한(${ymd(p.entryUntil)}) 지남 · 연장됐는지 확인</span>`;
      if (d > 60) return `<span class="tv-until">${ymd(p.entryUntil)} 입국분까지 한시</span>`;
      // 60일 안: 끝난다고 분명히 말하고(연장 소식이 오면 entryUntil을 고치므로 여기 오면 아직 발표 전), 그 뒤 일정은 확인하라고 안내
      return `<span class="tv-until soon">${ymd(p.entryUntil)} 입국분까지 · ${d ? 'D-' + d : '오늘'} 종료 예정</span>`
        + `<small class="tv-until-note">연장 발표는 아직 없어요. 이후 입국이면 출발 전에 대사관 공지를 확인하세요.</small>`;
    };
    const seasonCells = (s, big) => s.map((v, i) => `<span class="m s${v}${i === MONTH ? ' now' : ''}" title="${i + 1}월 ${SEASON[v]}">${big ? `<b>${i + 1}</b>` : ''}</span>`).join('');
    function detail() {
      const p = byId[sel];
      const shapeKey = p.id === 'HI' ? null : p.id;
      $('shape').setAttribute('d', (shapeKey && world.shapes[shapeKey]) || '');
      for (const g of pins) g.classList.toggle('on', g.dataset.id === sel);
      const onPin = pins.find((g) => g.dataset.id === sel);
      onPin && onPin.parentNode.appendChild(onPin); // 맨 위로
      $('detail').innerHTML = `
        <div class="tv-d-head">
          <span class="tv-flag" aria-hidden="true">${p.flag}</span>
          <div class="tv-d-title"><h2>${esc(p.name)} <small>${esc(p.city)}</small></h2>
            <p>✈ ${esc(p.fly)} · ${esc(p.tz)} · ${esc(p.cur)}</p></div>
          <span class="tv-now s${p.season[MONTH]}">${MONTH + 1}월 ${SEASON[p.season[MONTH]]}</span>
        </div>
        <div class="tv-sec-k">월별 성수기 · 비수기</div>
        <div class="tv-season">${seasonCells(p.season, true)}</div>
        <div class="tv-pk">✈ 왕복 항공권 <small>만원</small></div>
        <div class="tv-season tv-prices">${priceRow(monthly(p, 'air'), p)}</div>
        <div class="tv-pk">🏨 5성급 1박 <small>만원</small></div>
        <div class="tv-season tv-prices">${priceRow(monthly(p, 'hotel'), p)}</div>
        <div class="tv-legend"><span class="s2">성수기</span><span class="s1">보통</span><span class="s0">비수기</span><em>${p.airM ? '월별 참고가' : '가격은 시세 범위로 낸 추정'}</em></div>
        <p class="tv-note">${esc(p.note)}</p>
        <div class="tv-meters">
          <div class="tv-meter air"><div class="k">왕복 항공권 <small>비수기 특가 ~ 성수기</small></div>
            <div class="v">${won(p.air[0])} ~ ${won(p.air[1])}원</div>${bar(p.air[0], p.air[1], 300)}
            <div class="scale"><span>0</span><span>150만</span><span>300만원</span></div></div>
          <div class="tv-meter hotel"><div class="k">5성급 호텔 1박 <small>${esc(p.city)} · 저가 ~ 최고급</small></div>
            <div class="v">${won(p.hotel[0])} ~ ${won(p.hotel[1])}원</div>${bar(p.hotel[0], p.hotel[1], 300)}
            <div class="scale"><span>0</span><span>150만</span><span>300만원+</span></div></div>
        </div>
        <dl class="tv-facts"><div><dt>입국</dt><dd>${esc(p.entry)}${untilTag(p)}</dd></div>
          ${p.apply && p.apply.length ? `<div><dt>출발 전</dt><dd class="tv-apply">${p.apply.map((a) => `<a href="${esc(a.u)}" target="_blank" rel="noopener"><b>${esc(a.t)} ↗</b><small>${esc(a.d)}</small></a>`).join('')}</dd></div>` : ''}
        </dl>
        ${p.entryChecked || entryChecked ? `<p class="tv-src">입국 조건 ${ymd(p.entryChecked || entryChecked)} 확인${p.apply && p.apply.length ? ' · 링크는 정부 공식 사이트' : ''}</p>` : ''}
`;
      [...$('chips').children].forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.id === sel)));
      [...$('months').querySelectorAll('.tv-mrow')].forEach((r) => r.setAttribute('aria-current', String(r.dataset.id === sel)));
    }

    // ----- 월별 한눈에 -----
    function months() {
      const list = places.filter((p) => region === 'all' || p.region === region);
      const off = list.filter((p) => p.season[MONTH] === 0);
      $('months').innerHTML = `
        <div class="tv-sec-k">월별 성수기 한눈에 <small>${region === 'all' ? '전체' : esc(regions.find((r) => r.id === region).name)}</small></div>
        ${off.length ? `<p class="tv-off"><b>${MONTH + 1}월 비수기</b> ${off.map((p) => `<button type="button" data-id="${p.id}">${p.flag} ${esc(p.name)}</button>`).join('')}</p>` : ''}
        <div class="tv-mgrid">
          <div class="tv-mrow head"><span class="nm"></span>${Array.from({ length: 12 }, (_, i) => `<span class="m${i === MONTH ? ' now' : ''}">${i + 1}</span>`).join('')}</div>
          ${list.map((p) => `<button type="button" class="tv-mrow" data-id="${p.id}" aria-current="${p.id === sel}"><span class="nm">${p.flag} ${esc(p.name)}</span>${seasonCells(p.season, false)}</button>`).join('')}
        </div>
        <div class="tv-legend"><span class="s2">성수기</span><span class="s1">보통</span><span class="s0">비수기</span></div>`;
    }

    // ----- 해외결제 카드·페이 이벤트 (pay-events.json, 못 불러오면 칸을 숨김) -----
    // 고른 나라 행사를 맨 앞에(국기 표시), 그다음 나라 구분 없는 해외 공통 행사, 다른 나라 행사 순
    const PAY_CH = ['카드사', '네이버페이', '카카오페이', '토스페이'];
    let pay = null, payCh = '전체', payOpen = false;
    const payRender = () => {
      if (!pay) return;
      const live = pay.filter((e) => !realEnd(e.end) || e.end >= TODAY);
      const chOf = (e) => e.channel || '카드사';
      const chans = PAY_CH.filter((c) => live.some((e) => chOf(e) === c));
      if (!chans.includes(payCh)) payCh = '전체';
      const rank = (e) => (e.places.includes(sel) ? 0 : e.places.length ? 2 : 1);
      const list = live.filter((e) => payCh === '전체' || chOf(e) === payCh)
        .map((e, i) => [e, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([e]) => e);
      const here = live.filter((e) => e.places.includes(sel)).length;
      $('pay-sub').textContent = `현지에서 카드·간편결제로 결제할 때 받는 할인·캐시백 · ${byId[sel].name} ${here}건 · 전체 ${live.length}건`;
      $('paychips').innerHTML = chans.length > 1 ? ['전체', ...chans].map((c) => `<button type="button" class="tv-chip" data-ch="${c}" aria-pressed="${c === payCh}">${c}<span>${c === '전체' ? live.length : live.filter((e) => chOf(e) === c).length}</span></button>`).join('') : '';
      const N = 8, shown = payOpen ? list : list.slice(0, N);
      $('paylist').innerHTML = !list.length ? '<div class="wl-rows"><p class="wl-empty">진행 중인 이벤트가 없어요.</p></div>' :
        `<div class="wl-rows">${shown.map((e) => `<article class="wl-row tv-ev">
          ${issuerTile(e.issuer)}
          <div class="tv-ev-body">
            <a class="tv-ev-title" href="../paymorevent/events/${encodeURIComponent(e.id)}/">${e.places.includes(sel) ? byId[sel].flag + ' ' : ''}${esc(e.title)}</a>
            ${e.benefit ? `<p class="tv-ev-text one">${esc(e.benefit)}</p>` : ''}
            <div class="tv-tags"><span class="iss">${esc(e.issuer)}</span>${e.channel ? `<span class="k">${esc(e.channel)}</span>` : ''}${e.start && e.start > TODAY ? `<span class="k">${ymd(e.start)} 시작</span>` : ''}${e.register ? '<span class="warn">사전 등록</span>' : ''}</div>
          </div>
          <div class="tv-ev-side"><b class="dd">${dday(e.end)}</b><small>${realEnd(e.end) ? '~' + ymd(e.end) : ''}</small>
            ${e.url ? `<a href="${esc(e.url)}" target="_blank" rel="noopener">공식 ↗</a>` : ''}</div>
        </article>`).join('')}</div>${list.length > N ? `<button type="button" class="tv-more" data-paymore>${payOpen ? '접기' : `${list.length - N}건 더 보기`}</button>` : ''}`;
    };
    MS.getJSON('pay-events.json').then((d) => {
      if (!d || !Array.isArray(d.events) || !d.events.length) return;
      pay = d.events.map((e) => ({ ...e, places: e.places || [] }));
      $('pay').hidden = false;
      payRender();
    }).catch(() => {});
    $('pay').addEventListener('click', (e) => {
      const c = e.target.closest('[data-ch]');
      if (c) { payCh = c.dataset.ch; payOpen = false; payRender(); return; }
      if (e.target.closest('[data-paymore]')) { payOpen = !payOpen; payRender(); }
    });

    const select = (id, keepRegion) => {
      if (!byId[id]) return;
      sel = id;
      store.set('mrtravel.place', id);
      history.replaceState(null, '', '#' + id);
      if (!keepRegion && region !== 'all' && byId[id].region !== region) { region = byId[id].region; regionTabs(); chipsRow(); months(); zoomTo(region); }
      detail();
      payRender();
    };
    const setRegion = (rid) => { region = rid; regionTabs(); chipsRow(); months(); zoomTo(rid); detail(); };

    svg.addEventListener('click', (e) => { const g = e.target.closest('.tv-pin'); if (g) select(g.dataset.id, true); });
    svg.addEventListener('keydown', (e) => { const g = e.target.closest('.tv-pin'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(g.dataset.id, true); } });
    $('regions').addEventListener('click', (e) => { const b = e.target.closest('button[data-id]'); if (b) setRegion(b.dataset.id); });
    $('chips').addEventListener('click', (e) => { const b = e.target.closest('button[data-id]'); if (b) select(b.dataset.id, true); });
    $('months').addEventListener('click', (e) => {
      const b = e.target.closest('[data-id]');
      if (!b) return;
      select(b.dataset.id, true);
      if (innerWidth <= 720) $('detail').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    window.addEventListener('hashchange', () => { const h = fromHash(); if (h && h !== sel) select(h); });
    let lastW = 0;
    new ResizeObserver(() => { const w = box.clientWidth; if (w !== lastW) { lastW = w; cancelAnimationFrame(anim); setVB(target(region)); } }).observe(box);

    $('foot').innerHTML = `항공권·호텔 요금은 ${ymd(pdata.checked)} 기준 참고 범위로, 시기·예약 시점·항공사(직항/경유·LCC)에 따라 크게 달라집니다. ` +
      `입국 조건은 출국 전 <a href="https://www.0404.go.kr/" target="_blank" rel="noopener">외교부 해외안전여행 ↗</a>에서 다시 확인하세요. 지도: Natural Earth.`;
    regionTabs(); chipsRow(); months();
    zoomTo(region, true);
    detail();
  }

  // ======================= 여행준비 =======================
  // 1 항공권 → 2 호텔 → 3 이동수단 → 4 면세점 → 5 라운지 순서로, 각 칸은 카드사 이벤트 + 카드/공식 사이트
  async function prepPage() {
    const d = await MS.getJSON('prep.json');
    // prep.json은 배포 때 만들어져 그 뒤 끝난 행사가 남을 수 있음 → 오늘 기준으로 지난 것은 숫자·목록에서 모두 뺌('오늘 마감'으로 잘못 보이지 않게)
    const live = (e) => !realEnd(e.end) || e.end >= TODAY;
    for (const v of Object.values(d)) if (v && typeof v === 'object') for (const k of ['events', 'chains']) if (Array.isArray(v[k])) v[k] = v[k].filter(live);
    // 라운지 카드: 카드사 순이 아니라 쓸모 순(국내·해외 둘 다 → 해외 → 입국 라운지 포함 → 연회비 낮은 순)
    const lrank = (c) => (c.domestic && c.overseas ? 0 : c.overseas ? 1 : 2) * 2 + (c.arrival ? 0 : 1);
    d.lounge.cards.sort((a, b) => lrank(a) - lrank(b) || (a.fee ?? 1e9) - (b.fee ?? 1e9) || a.name.localeCompare(b.name, 'ko'));
    const STEPS = [['air', '항공권'], ['hotel', '호텔 예약'], ['move', '공항 이동'], ['dutyfree', '면세점'], ['lounge', '공항 라운지']];
    $('steps').innerHTML = STEPS.map(([id, label], i) => `<a href="#prep-${id}"><b>${i + 1}</b>${label}</a>`).join('');
    const open = {};
    // 항공사·면세점 자체 이벤트(vendor)는 Mr. Cards에 상세가 없으니 공식 페이지로 바로
    const evRows = (key, list, intl = true) => {
      if (!list.length) return '<div class="wl-rows"><p class="wl-empty">진행 중인 이벤트가 없어요.</p></div>';
      const shown = open[key] ? list : list.slice(0, 4);
      return `<div class="wl-rows">${shown.map((e) => { const internal = intl && !e.vendor; return `<article class="wl-row tv-ev">
          ${e.issuer ? issuerTile(e.issuer) : chainTile(e.brand)}
          <div class="tv-ev-body">
            <a class="tv-ev-title" href="${internal ? `../paymorevent/events/${encodeURIComponent(e.id)}/` : esc(e.url)}"${internal ? '' : ' target="_blank" rel="noopener"'}>${esc(e.title)}</a>
            ${e.text && !internal ? `<p class="tv-ev-text one">${esc(e.text)}</p>` : ''}
            <div class="tv-tags"><span class="iss">${esc(e.issuer || e.brand)}</span>${e.register ? '<span class="warn">사전 등록</span>' : ''}</div>
          </div>
          <div class="tv-ev-side"><b class="dd">${dday(e.end)}</b><small>${realEnd(e.end) ? '~' + ymd(e.end) : ''}</small>
            ${e.url && internal ? `<a href="${esc(e.url)}" target="_blank" rel="noopener">공식 ↗</a>` : ''}</div>
        </article>`; }).join('')}</div>${list.length > 4 ? `<button type="button" class="tv-more" data-more="${key}">${open[key] ? '접기' : `${list.length - 4}건 더 보기`}</button>` : ''}`;
    };
    const CHAIN = [[/hyatt/i, 'H', 5], [/hilton/i, 'H', 1], [/marriott|bonvoy/i, 'M', 2], [/ihg/i, 'IHG', 3], [/accor/i, 'A', 4]];
    const chainTile = (brand) => { const [, a, tone] = CHAIN.find(([rx]) => rx.test(brand || '')) || [0, (brand || '?').slice(0, 2), 1];
      return `<span class="tile" data-tone="${tone}" data-len="${a.length}" aria-hidden="true">${esc(a)}</span>`; };
    // 영문 카드명도 한글로 찾게
    const SYN = [['플래티넘', 'platinum'], ['프리미엄', 'premium'], ['마일리지', 'mileage'], ['스카이패스', 'skypass'], ['아시아나', 'asiana'], ['더모아', 'themore'], ['트래블', 'travel'], ['시그니처', 'signature'], ['인피니트', 'infinite'], ['더베스트', 'thebest'], ['티타늄', 'titanium'], ['다이아몬드', 'diamond'], ['아멕스', 'amex'], ['americanexpress', 'amex']];
    const syn = (t) => { let x = t.toLowerCase().replace(/\s+/g, ''); for (const [k, e] of SYN) x = x.replace(k, e); return x; };
    const links = (list) => `<div class="tv-links">${list.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.name)} ↗</a>`).join('')}</div>`;
    const cardLink = (c) => c.id ? `<a href="../paymorevent/cards/${encodeURIComponent(c.id)}/">${esc(c.name)}</a>` : `<b>${esc(c.name)}</b>`;
    const cardTable = (key, head, list, cells) => {
      if (!list.length) return '';
      const shown = open[key] ? list : list.slice(0, 6);
      return `<table class="tv-t"><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead>
        <tbody>${shown.map((c) => `<tr><th scope="row">${issuerTile(c.issuer)}<span>${cardLink(c)}<small>${esc(c.issuer)}${c.type ? ' · ' + c.type : ''}</small></span></th>${cells(c)}</tr>`).join('')}</tbody></table>
        ${list.length > 6 ? `<button type="button" class="tv-more" data-more="${key}">${open[key] ? '접기' : `${list.length - 6}종 더 보기`}</button>` : ''}`;
    };
    // 공항 발레파킹·주차 할인: 내 카드 이름으로 찾고 공항으로 거르기. 조건(전월실적·횟수)은 prep.py가 선택 서비스·카드 DB에서 읽은 값
    let vq = '', vap = 'all';
    const AIRPORTS = ['인천', '김포', '김해', '청주', '제주', '대구'];
    // 예전 형식(title만 있는 prep.json)이 남아 있어도 깨지지 않게
    const valets = d.move.valet.map((c) => (c.terms ? c : { ...c, prog: '', terms: [{ kind: 'valet', what: c.title || '', airports: [], spend: '', times: '' }] }));
    const vaps = AIRPORTS.filter((a) => valets.some((c) => c.terms.some((t) => t.airports.includes(a))));
    const valetList = () => {
      const terms = syn(vq);
      return valets.filter((c) => (!terms || syn(c.name + c.issuer + (c.prog || '')).includes(terms))
        && (vap === 'all' || c.terms.some((t) => t.airports.includes(vap))));
    };
    const valetCell = (c) => {
      const aps = AIRPORTS.filter((a) => c.terms.some((t) => t.airports.includes(a)));
      const many = new Set(c.terms.map((t) => t.airports.join('·'))).size > 1; // 줄마다 공항이 다를 때만 줄 앞에 공항
      const mixed = c.terms.some((t) => t.kind === 'parking') && c.terms.some((t) => t.kind !== 'parking');
      const line = (t) => {
        const bits = [t.what || (mixed && t.kind !== 'parking' ? '발레 무료' : ''), t.spend, t.times].filter(Boolean);
        return `<li>${many && t.airports.length ? `<b>${esc(t.airports.join('·'))}</b> ` : ''}${bits.length ? esc(bits.join(' · ')) : '<span class="mute">조건은 카드사 안내 확인</span>'}</li>`;
      };
      return `<td><div class="tv-aps">${aps.length ? aps.map((a) => `<span>${a}</span>`).join('') : '<span class="none">공항 안내 확인</span>'}</div>
        <ul class="tv-vt">${c.terms.map(line).join('')}</ul></td>`;
    };
    const valetBody = () => {
      const list = valetList();
      const shown = vq || open.valet ? list : list.slice(0, 6);
      if (!list.length) return '<div class="wl-rows"><p class="wl-empty">조건에 맞는 카드를 찾지 못했어요. 카드 이름을 줄여서 검색해 보세요.</p></div>';
      return `<p class="tv-count">${list.length}종${vq ? ` · '${esc(vq)}'` : ''}${vap !== 'all' ? ` · ${vap}공항` : ''}</p>
        <table class="tv-t tv-valet"><thead><tr><th scope="col">카드</th><th scope="col">공항 · 조건</th></tr></thead>
        <tbody>${shown.map((c) => `<tr><th scope="row">${issuerTile(c.issuer)}<span>${cardLink(c)}<small>${esc(c.issuer)}${c.prog ? ' · ' + esc(c.prog) : ''}</small></span></th>${valetCell(c)}</tr>`).join('')}</tbody></table>
        ${!vq && list.length > 6 ? `<button type="button" class="tv-more" data-more="valet">${open.valet ? '접기' : `${list.length - 6}종 더 보기`}</button>` : ''}`;
    };
    let lq = '', lscope = 'all';
    const loungeList = () => {
      const terms = syn(lq);
      return d.lounge.cards.filter((c) => (!terms || syn(c.name + c.issuer + c.items.map((i) => i.title).join('')).includes(terms))
        && (lscope === 'all' || (lscope === 'overseas' ? c.overseas : c.domestic)));
    };
    const loungeBody = () => {
      const list = loungeList();
      const shown = lq || open.lounge ? list : list.slice(0, 6);
      return `<p class="tv-count">${list.length}종${lq ? ` · '${esc(lq)}'` : ''} · 국내·해외 모두 되는 카드 먼저, 그다음 연회비 낮은 순</p>` + (list.length ? `<div class="wl-rows">${shown.map((c) => `<article class="wl-row tv-lounge">
          ${issuerTile(c.issuer)}
          <div class="tv-ev-body">
            <span class="tv-ev-title">${cardLink(c)}</span>
            <div class="tv-tags"><span class="iss">${esc(c.issuer)}${c.type ? ' · ' + c.type : ''}</span>${c.domestic ? '<span class="k">국내 공항</span>' : ''}${c.overseas ? '<span class="k">해외 공항</span>' : ''}${c.arrival ? '<span class="k">입국</span>' : ''}</div>
            <ul class="tv-lines">${c.items.slice(0, 2).map((i) => `<li><b>${esc(i.title)}</b> ${esc(i.text)}</li>`).join('')}</ul>
          </div>
        </article>`).join('')}</div>${!lq && list.length > 6 ? `<button type="button" class="tv-more" data-more="lounge">${open.lounge ? '접기' : `${list.length - 6}종 더 보기`}</button>` : ''}`
        : '<div class="wl-rows"><p class="wl-empty">라운지 혜택이 있는 카드를 찾지 못했어요. 카드 이름을 줄여서 검색해 보세요.</p></div>');
    };
    const sec = (i, id, title, body) => `<section class="tv-prep" id="prep-${id}"><h2><b>${i}</b>${title}</h2>${body}</section>`;

    function render() {
      $('prep').innerHTML =
        sec(1, 'air', '항공권 예매',
          `<h3>카드사 항공권 이벤트 <small>${d.air.events.length}</small></h3>${evRows('air', d.air.events)}
           <h3>항공사 공식 사이트 <small>특가·프로모션</small></h3>${links(d.air.links)}`) +
        sec(2, 'hotel', '호텔 예약',
          `<h3>호텔 체인 프로모션 <small>${d.hotel.chains.length}</small></h3>${evRows('chains', d.hotel.chains, false)}
           <p class="tv-more-link"><a href="../hotels/events.html">호텔이벤트 전체 →</a></p>
           <h3>카드사 숙박 이벤트 <small>${d.hotel.events.length}</small></h3>${evRows('hotel', d.hotel.events)}`) +
        sec(3, 'move', '공항 이동',
          `<h3>택시·렌터카·공항 주차 이벤트 <small>${d.move.events.length}</small></h3>${evRows('move', d.move.events)}
           <h3>공항 발레파킹·주차 할인 카드 <small>${valets.length}</small></h3>
           <p class="tv-hint">주차요금은 대부분 별도 · 사전 예약 권장</p>
           <label class="tv-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
             <input id="tv-vq" type="search" placeholder="내 카드 이름 (예: 더베스트, 플래티넘)" autocomplete="off" aria-label="카드 이름으로 공항 발레파킹 찾기" value="${esc(vq)}"></label>
           ${vaps.length > 1 ? `<div class="tv-filters"><div class="tv-frow"><span class="tv-flabel" aria-hidden="true">공항</span><div class="tv-chiprow" role="group" aria-label="공항">
             ${[['all', '전체'], ...vaps.map((a) => [a, a])].map(([v, l]) => `<button type="button" class="tv-chip" data-vap="${v}" aria-pressed="${v === vap}">${l}${v === 'all' ? '' : `<span>${valets.filter((c) => c.terms.some((t) => t.airports.includes(v))).length}</span>`}</button>`).join('')}</div></div></div>` : ''}
           <div id="tv-vbody">${valetBody()}</div>`) +
        sec(4, 'dutyfree', '면세점',
          `<h3>면세점 결제 이벤트 <small>${d.dutyfree.events.length}</small></h3>${evRows('dutyfree', d.dutyfree.events)}
           <h3>면세점 할인 카드 <small>할인율 높은 순</small></h3>
           ${cardTable('dfcards', ['카드', '혜택', '할인'], d.dutyfree.cards, (c) => `<td>${esc(c.title)}</td><td class="num">${esc(c.rate || '–')}</td>`)}
           <h3>면세점 공식 사이트 <small>자체 이벤트</small></h3>${links(d.dutyfree.links)}`) +
        sec(5, 'lounge', '공항 라운지',
          `<label class="tv-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
             <input id="tv-lq" type="search" placeholder="내 카드 이름 (예: 더모아, PP, 플래티넘)" autocomplete="off" aria-label="카드 이름으로 라운지 찾기" value="${esc(lq)}"></label>
           <div class="tv-filters"><div class="tv-frow"><span class="tv-flabel" aria-hidden="true">공항</span><div class="tv-chiprow" role="group" aria-label="공항">
             ${[['all', '전체'], ['overseas', '해외 공항(귀국편)'], ['domestic', '국내 공항']].map(([v, l]) => `<button type="button" class="tv-chip" data-scope="${v}" aria-pressed="${v === lscope}">${l}</button>`).join('')}</div></div></div>
           <div id="tv-lbody">${loungeBody()}</div>
           <h3>카드사 라운지 이벤트 <small>${d.lounge.events.length}</small></h3>${evRows('lev', d.lounge.events)}`);
    }
    render();
    $('prep').addEventListener('click', (e) => {
      const m = e.target.closest('[data-more]');
      if (m) {
        open[m.dataset.more] = !open[m.dataset.more];
        if (m.dataset.more === 'lounge') $('lbody').innerHTML = loungeBody(); else if (m.dataset.more === 'valet') $('vbody').innerHTML = valetBody(); else render();
        return;
      }
      const va = e.target.closest('[data-vap]');
      if (va) { vap = va.dataset.vap; [...$('prep').querySelectorAll('[data-vap]')].forEach((b) => b.setAttribute('aria-pressed', String(b === va))); $('vbody').innerHTML = valetBody(); return; }
      const sc = e.target.closest('[data-scope]');
      if (sc) { lscope = sc.dataset.scope; [...$('prep').querySelectorAll('[data-scope]')].forEach((b) => b.setAttribute('aria-pressed', String(b === sc))); $('lbody').innerHTML = loungeBody(); }
    });
    let t;
    $('prep').addEventListener('input', (e) => {
      if (e.target.id === 'tv-vq') { clearTimeout(t); t = setTimeout(() => { vq = e.target.value.trim(); $('vbody').innerHTML = valetBody(); }, 120); return; }
      if (e.target.id !== 'tv-lq') return;
      clearTimeout(t); t = setTimeout(() => { lq = e.target.value.trim(); $('lbody').innerHTML = loungeBody(); }, 120);
    });
    $('foot').innerHTML = `카드사·호텔 공식 안내 ${ymd(d.built)} 기준 · 라운지 횟수·동반·실적은 카드사 원문 확인`;
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }

  const run = { places: placesPage, prep: prepPage }[page];
  if (run) run().catch((err) => {
    console.error(err);
    const box = $('map') || $('prep');
    if (box) box.innerHTML = '<div class="wl-rows"><p class="wl-empty">불러오지 못했습니다. 새로고침해 주세요.</p></div>';
  });
})();
