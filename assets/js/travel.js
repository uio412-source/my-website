// Mr. Hotel & Travel — 6단계 여행 준비 플로우(index.html) · 여행준비 목록(prep.html)
// 데이터: travel/places.json(여행지 정보), travel/world.json(세계지도),
//         travel/prep.json(항공·호텔·이동·면세·라운지), travel/pay-events.json(해외결제 이벤트)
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
  const addDays = (iso, days) => {
    const d = new Date(Date.parse(iso + 'T00:00:00Z') + days * 864e5);
    return d.toISOString().slice(0, 10);
  };
  // '~99.12.31'·'2999-12-31' 같은 수집 오류(또는 2년 넘게 남은 날짜)는 끝나는 날이 없는 상시로 봄
  const TWO_YEARS = 730 * 864e5;
  const realEnd = (end) => {
    if (!end) return null;
    const t = Date.parse(end);
    return Number.isFinite(t) && t - Date.parse(TODAY) <= TWO_YEARS ? end : null;
  };
  const isLive = (e) => !realEnd(e.end) || e.end >= TODAY;
  const dday = (end) => {
    const e = realEnd(end);
    if (!e) return '상시';
    const d = Math.round((Date.parse(e) - Date.parse(TODAY)) / 864e5);
    return d <= 0 ? '오늘 마감' : 'D-' + d;
  };
  const soon = (end) => { const e = realEnd(end); return !!e && (Date.parse(e) - Date.parse(TODAY)) / 864e5 <= 3; };
  const evSide = (e) => `<div class="tv-ev-side"><b class="dd${soon(e.end) ? ' soon' : ''}">${dday(e.end)}</b>${e.start && e.start > TODAY ? `<small>${ymd(e.start)} 시작</small>` : ''}${e.register ? '<small class="reg">사전 등록</small>' : ''}</div>`;
  const evMeta = (who, text) => `<p class="tv-ev-meta"><span>${esc(who || '')}</span>${text ? ' · ' + esc(text) : ''}</p>`;
  const SEASON = ['비수기', '보통', '성수기'];

  // 카드사·항공사·면세점·페이사 타일 (짧은 이름, 색 톤)
  const ISSUER = {
    'KB국민카드': ['KB', 4], '신한카드': ['신한', 1], '삼성카드': ['삼성', 1], '현대카드': ['현대', 5],
    '롯데카드': ['롯데', 2], '하나카드': ['하나', 3], '우리카드': ['우리', 1], 'NH농협카드': ['NH', 3],
    'BC카드': ['BC', 2], 'IBK기업은행': ['IBK', 1], 'iM뱅크': ['iM', 3], '광주은행': ['광주', 1],
    '네이버페이': ['Npay', 3], '카카오페이': ['Kpay', 4], '토스페이': ['toss', 1],
    '대한항공': ['KE', 1], '아시아나항공': ['OZ', 2], '제주항공': ['7C', 2], '진에어': ['LJ', 3], '티웨이항공': ['TW', 2],
    '에어부산': ['BX', 1], '에어서울': ['RS', 3], '에어프레미아': ['YP', 4], '이스타항공': ['ZE', 2], '에어로케이': ['RF', 5],
    '롯데면세점': ['롯데', 2], '신라면세점': ['신라', 1], '신세계면세점': ['SSG', 2], '현대면세점': ['현대', 5],
  };
  const issuerTile = (name) => {
    const key = name || '?';
    const [a, tone] = ISSUER[key] || [key.slice(0, 1), 1];
    return `<span class="tile" data-tone="${tone}" data-len="${Math.min(a.length, 4)}" aria-hidden="true">${esc(a)}</span>`;
  };
  const CHAIN = [[/hyatt/i, 'H', 5], [/hilton/i, 'H', 1], [/marriott|bonvoy/i, 'M', 2], [/ihg/i, 'IHG', 3], [/accor/i, 'A', 4]];
  const chainTile = (brand) => {
    const [, a, tone] = CHAIN.find(([rx]) => rx.test(brand || '')) || (ISSUER[brand] ? [0, ...ISSUER[brand]] : [0, (brand || '?').slice(0, 1), 1]);
    return `<span class="tile" data-tone="${tone}" data-len="${Math.min(a.length, 4)}" aria-hidden="true">${esc(a)}</span>`;
  };

  // 영문·한글 카드명 검색 동의어
  const SYN = [
    ['플래티넘', 'platinum'], ['프리미엄', 'premium'], ['마일리지', 'mileage'], ['스카이패스', 'skypass'],
    ['아시아나', 'asiana'], ['더모아', 'themore'], ['트래블', 'travel'], ['시그니처', 'signature'],
    ['인피니트', 'infinite'], ['더베스트', 'thebest'], ['티타늄', 'titanium'], ['다이아몬드', 'diamond'],
    ['아멕스', 'amex'], ['americanexpress', 'amex'], ['라운지', 'lounge'],
  ];
  const syn = (t) => {
    let x = String(t || '').toLowerCase().replace(/[\s·\-_()]/g, '');
    for (const [k, e] of SYN) x = x.split(k).join(e);
    return x;
  };

  // 여행지별 대표 IATA 코드 (항공권 검색 링크 프리필용, 공개 표준 공항/도시 코드)
  const IATA = {
    JP: { code: 'TYO', label: '도쿄(TYO)' },
    CN: { code: 'SHA', label: '상하이(SHA)' },
    TW: { code: 'TPE', label: '타이베이(TPE)' },
    HK: { code: 'HKG', label: '홍콩(HKG)' },
    MO: { code: 'MFM', label: '마카오(MFM)' },
    MN: { code: 'UBN', label: '울란바토르(UBN)' },
    VN: { code: 'DAD', label: '다낭(DAD)' },
    TH: { code: 'BKK', label: '방콕(BKK)' },
    PH: { code: 'CEB', label: '세부(CEB)' },
    SG: { code: 'SIN', label: '싱가포르(SIN)' },
    MY: { code: 'KUL', label: '쿠알라룸푸르(KUL)' },
    ID: { code: 'DPS', label: '발리(DPS)' },
    LA: { code: 'VTE', label: '비엔티안(VTE)' },
    GU: { code: 'GUM', label: '괌(GUM)' },
    AU: { code: 'SYD', label: '시드니(SYD)' },
    NZ: { code: 'AKL', label: '오클랜드(AKL)' },
    US: { code: 'LAX', label: '로스앤젤레스(LAX)' },
    HI: { code: 'HNL', label: '호놀룰루(HNL)' },
    CA: { code: 'YVR', label: '밴쿠버(YVR)' },
    FR: { code: 'PAR', label: '파리(PAR)' },
    IT: { code: 'ROM', label: '로마(ROM)' },
    ES: { code: 'BCN', label: '바르셀로나(BCN)' },
    GB: { code: 'LON', label: '런던(LON)' },
    CH: { code: 'ZRH', label: '취리히(ZRH)' },
    TR: { code: 'IST', label: '이스탄불(IST)' },
    AE: { code: 'DXB', label: '두바이(DXB)' },
  };

  // 기존 hotels/directory.json에 등록된 여행지 -> ?at= 파라미터 매핑
  const HOTEL_AT = {
    JP: { at: '일본', cities: '도쿄 · 오사카' },
    HK: { at: '홍콩', cities: '홍콩' },
    TW: { at: '대만', cities: '타이베이' },
    TH: { at: '태국', cities: '방콕' },
    VN: { at: '베트남', cities: '다낭' },
    SG: { at: '싱가포르', cities: '싱가포르' },
    GU: { at: '괌', cities: '괌' },
    HI: { at: '미국/호놀룰루(하와이)', cities: '호놀룰루(하와이)' },
  };

  // 이벤트 텍스트에서 나라·지역 매칭용 키워드
  const PLACE_KW = {
    JP: /일본|도쿄|오사카|후쿠오카|삿포로|오키나와|교토|돈키호테|japan/i,
    CN: /중국|상하이|베이징|칭다오|광저우|선전|알리페이|china/i,
    TW: /대만|타이베이|타이페이|가오슝|taiwan/i,
    HK: /홍콩|hong\s?kong/i,
    MO: /마카오|macau|macao/i,
    MN: /몽골|울란바토르/i,
    VN: /베트남|다낭|나트랑|푸꾸옥|하노이|호치민|vietnam/i,
    TH: /태국|방콕|푸켓|치앙마이|thailand/i,
    PH: /필리핀|세부|보라카이|마닐라/i,
    SG: /싱가포르|창이|singapore/i,
    MY: /말레이시아|쿠알라룸푸르|코타키나발루/i,
    ID: /인도네시아|발리|자카르타/i,
    LA: /라오스|비엔티안/i,
    GU: /괌|사이판|guam/i,
    AU: /호주|시드니|멜버른|australia/i,
    NZ: /뉴질랜드|오클랜드/i,
    US: /미국|로스앤젤레스|뉴욕|라스베이거스|샌프란시스코|usa/i,
    HI: /하와이|호놀룰루|와이키키|hawaii/i,
    CA: /캐나다|밴쿠버|토론토|canada/i,
    FR: /프랑스|파리|france|paris/i,
    IT: /이탈리아|로마|밀라노|피렌체/i,
    ES: /스페인|바르셀로나|마드리드/i,
    GB: /영국|런던|britain|uk\b/i,
    CH: /스위스|취리히|인터라켄/i,
    TR: /튀르키예|터키|이스탄불/i,
    AE: /두바이|아랍에미리트|아부다비|dubai/i,
  };
  const REGION_KW = {
    ne: /동북아|아시아|아태|태평양/i,
    sea: /동남아|그랩|grab|아시아|아태|태평양/i,
    oc: /대양주|아태|태평양|남태평양/i,
    am: /미주|북미/i,
    eu: /유럽|비스터|europe/i,
  };
  const DUTYFREE_RX = /면세|DFS|듀티프리|롯데면세|신라면세|신세계면세|현대면세/i;
  const LOUNGE_POS_RX = /공항.{0,12}라운지|라운지.{0,12}(무료|이용|입장|혜택)|priority\s*pass|\bpp\b|lounge\s*key|더\s*라운지|마티나|스카이허브|드래곤\s*패스/i;
  const LOUNGE_NEG_RX = /호텔\s*라운지|클럽\s*라운지|이그제큐티브|백화점\s*라운지/i;

  // 항공사 멤버십 · 제휴 라운지 안내 (공식 링크만, 수치 창작 없음)
  const AIRLINE_LOUNGE_LINKS = [
    { name: '대한항공 · 스카이팀 라운지', desc: '스카이패스 모닝캄 프리미엄 · 밀리언 마일러 등 등급별 안내', url: 'https://www.koreanair.com/contents/plan-your-travel/at-the-airport/lounge' },
    { name: '아시아나항공 · 스타얼라이언스 라운지', desc: '아시아나클럽 다이아몬드 이상 및 제휴 라운지 안내', url: 'https://flyasiana.com/C/KR/KO/contents/airport-lounge' },
    { name: '스타얼라이언스 라운지 찾기', desc: '전 세계 Star Alliance 제휴 공항 라운지 검색', url: 'https://www.staralliance.com/en/lounge-finder' },
    { name: '스카이팀 라운지 찾기', desc: '전 세계 SkyTeam 제휴 공항 라운지 검색', url: 'https://www.skyteam.com/en/lounges/lounge-finder' },
    { name: '원월드 라운지 찾기', desc: '전 세계 oneworld 제휴 공항 라운지 검색', url: 'https://www.oneworld.com/airport-lounges' },
  ];

  // localStorage['mrstocks.cc'] 방어적 읽기 (키 없음 · 형식 불일치 · 깨진 JSON · covered.js 객체 모두 안전 처리)
  function extractCardEntries(raw) {
    if (!raw || typeof raw !== 'string') return null;
    let parsed;
    try { parsed = JSON.parse(raw); } catch (e) { return null; }
    let arr = null;
    if (Array.isArray(parsed)) {
      arr = parsed;
    } else if (parsed && typeof parsed === 'object') {
      for (const k of ['cards', 'mine', 'myCards', 'ids', 'items', 'list', 'selected']) {
        if (Array.isArray(parsed[k])) { arr = parsed[k]; break; }
      }
    }
    if (!arr || !arr.length) return [];
    const out = [];
    for (const item of arr) {
      if (typeof item === 'string') {
        const t = item.trim();
        if (t) out.push({ id: t, name: t, issuer: '', tags: [], benefits: '', lounge: null });
      } else if (item && typeof item === 'object') {
        const id = String(item.id || item.cardId || '').trim();
        const name = String(item.name || item.cardName || item.title || id).trim();
        if (!name && !id) continue;
        const tags = Array.isArray(item.tags) ? item.tags.map(String) : [];
        const benParts = [];
        if (typeof item.benefitText === 'string') benParts.push(item.benefitText);
        if (typeof item.benefits === 'string') benParts.push(item.benefits);
        if (Array.isArray(item.benefits)) {
          for (const b of item.benefits) {
            if (typeof b === 'string') benParts.push(b);
            else if (b && typeof b === 'object') benParts.push([b.category, b.title, b.detail, b.text].filter(Boolean).join(' '));
          }
        }
        out.push({
          id: id || name,
          name: name || id,
          issuer: String(item.issuer || item.company || '').trim(),
          tags,
          benefits: benParts.join(' '),
          lounge: typeof item.lounge === 'boolean' ? item.lounge : null,
        });
      }
    }
    return out;
  }

  function readSavedCards() {
    // 카드앱 '내 카드'(mrcards.mine, 최대 12장)를 먼저 본다 — 실제 카드 등록 목록은 이 키에 있다.
    const rawMine = store.get('mrcards.mine');
    if (rawMine) {
      const entries = extractCardEntries(rawMine);
      if (entries && entries.length) return { source: 'mrcards.mine', cards: entries };
    }
    // 예전 키(mrstocks.cc)에 카드 배열이 남아 있는 경우만 보조로 사용한다(covered.js 설정 객체는 무시).
    const rawCc = store.get('mrstocks.cc');
    if (rawCc) {
      const entries = extractCardEntries(rawCc);
      if (entries && entries.length) return { source: 'mrstocks.cc', cards: entries };
    }
    return { source: null, cards: [] };
  }

  // ======================= 6단계 여행 준비 플로우 (travel/index.html) =======================
  async function placesPage() {
    const [pdata, world, prepRes, payRes, fxRes] = await Promise.all([
      MS.getJSON('places.json'),
      MS.getJSON('world.json'),
      MS.getJSON('prep.json').catch(() => null),
      MS.getJSON('pay-events.json').catch(() => null),
      MS.getJSON('fx.json').catch(() => null),
    ]);

    const places = pdata.places;
    const byId = Object.fromEntries(places.map((p) => [p.id, p]));

    // 나라별 환율(최근 120일) — 없으면 표시하지 않는다.
    const FX = (fxRes && fxRes.series) || {};
    const fxCodeOf = (p) => {
      const m = String(p.cur || '').match(/\(([A-Z]{3})\)/);
      return m ? m[1] : '';
    };
    const fxOf = (p) => {
      const code = fxCodeOf(p);
      const s2 = code && FX[code];
      if (!s2 || !s2.points || !s2.points.length) return null;
      const pts = s2.points;
      const last = pts[pts.length - 1][1];
      const first = pts[0][1];
      const change = first ? ((last - first) / first) * 100 : 0;
      return { code, unit: s2.unit || 1, last, change, pts };
    };
    const fxText = (p) => {
      const f = fxOf(p);
      if (!f) return '';
      const v = f.unit === 100 ? f.last.toFixed(2) : f.last.toFixed(2);
      return f.unit === 100 ? `100${f.code} = ${Number(v).toLocaleString()}원` : `1${f.code} = ${Number(v).toLocaleString()}원`;
    };
    const spark = (f, w = 108, h = 30) => {
      const ys = f.pts.map((x) => x[1]);
      const min = Math.min(...ys), max = Math.max(...ys);
      const span = max - min || 1;
      const step = w / Math.max(1, ys.length - 1);
      const d = ys.map((y, i) => `${i ? 'L' : 'M'}${(i * step).toFixed(1)} ${(h - ((y - min) / span) * (h - 4) - 2).toFixed(1)}`).join('');
      const up = f.change >= 0;
      return `<svg class="tv-fx-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="최근 환율 추이"><path d="${d}" fill="none" stroke="${up ? '#d14343' : '#2456e8'}" stroke-width="1.8" stroke-linecap="round"/></svg>`;
    };
    const regions = [{ id: 'all', name: '전체' }, ...pdata.regions];
    const regionNameOf = (rid) => (pdata.regions.find((r) => r.id === rid) || {}).name || '';

    // prep.json 정리 (만료 이벤트 제외)
    const prep = prepRes ? {
      built: prepRes.built,
      air: {
        events: (prepRes.air?.events || []).filter(isLive),
        links: prepRes.air?.links || [],
      },
      hotel: {
        chains: (prepRes.hotel?.chains || []).filter(isLive),
        events: (prepRes.hotel?.events || []).filter(isLive),
      },
      move: {
        events: (prepRes.move?.events || []).filter(isLive),
        valet: prepRes.move?.valet || [],
      },
      dutyfree: {
        events: (prepRes.dutyfree?.events || []).filter(isLive),
        cards: prepRes.dutyfree?.cards || [],
        links: prepRes.dutyfree?.links || [],
      },
      lounge: {
        events: (prepRes.lounge?.events || []).filter(isLive),
        cards: [...(prepRes.lounge?.cards || [])].sort((a, b) => {
          const rank = (c) => (c.domestic && c.overseas ? 0 : c.overseas ? 1 : 2) * 2 + (c.arrival ? 0 : 1);
          return rank(a) - rank(b) || (a.fee ?? 1e9) - (b.fee ?? 1e9) || a.name.localeCompare(b.name, 'ko');
        }),
      },
    } : null;

    // 보조 카드 이름 조회표 (라운지 외 카드 ID가 저장됐을 때 이름 표시용)
    const knownCardById = new Map();
    if (prep) {
      for (const c of [...prep.lounge.cards, ...prep.dutyfree.cards, ...prep.move.valet]) {
        if (c.id && !knownCardById.has(c.id)) knownCardById.set(c.id, c);
      }
    }

    // pay-events.json 정리 (만료 이벤트 제외)
    const payEvents = payRes && Array.isArray(payRes.events)
      ? payRes.events.filter(isLive).map((e) => ({ ...e, places: Array.isArray(e.places) ? e.places : [] }))
      : [];

    // 투영 (world.mjs와 같은 Natural Earth 태평양 중심)
    const project = (lon, lat) => {
      let l = lon - world.l0;
      l = (((l + 180) % 360) + 360) % 360 - 180;
      const lam = (l * Math.PI) / 180, phi = (lat * Math.PI) / 180, p2 = phi * phi, p4 = p2 * p2;
      const x = lam * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)));
      const y = phi * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)));
      return [world.tx + world.k * x, world.ty - world.k * y];
    };
    for (const p of places) [p.x, p.y] = project(p.lon, p.lat);
    const LEFT = new Set(['MO', 'LA', 'MY', 'ES', 'HI', 'FR', 'GB']);

    // 스텝 메타데이터
    const FLOW_STEPS = [
      { n: 0, label: '여행지 선택', short: '선택' },
      { n: 1, label: '여행지 찾기', short: '여행지' },
      { n: 2, label: '항공권', short: '항공권' },
      { n: 3, label: '호텔 찾기', short: '호텔' },
      { n: 4, label: '공항 라운지', short: '라운지' },
      { n: 5, label: '면세점', short: '면세점' },
      { n: 6, label: '결제수단', short: '결제수단' },
    ];

    const STEP_KEY = 'mrtravel.step';
    const DONE_KEY = 'mrtravel.stepsDone';
    const PLACE_KEY = 'mrtravel.place';

    const parseHash = () => {
      const h = (location.hash || '').slice(1).trim();
      const sm = /^step-([1-6])$/i.exec(h);
      if (sm) return { step: Number(sm[1]), place: null };
      const up = h.toUpperCase();
      if (byId[up]) return { step: 1, place: up };
      return { step: null, place: null };
    };

    const readDone = () => {
      try {
        const arr = JSON.parse(store.get(DONE_KEY) || '[]');
        return new Set(Array.isArray(arr) ? arr.map(Number).filter((n) => n >= 1 && n <= 6) : []);
      } catch (e) { return new Set(); }
    };
    const saveDone = () => store.set(DONE_KEY, JSON.stringify([...doneSteps].sort((a, b) => a - b)));

    const initHash = parseHash();
    const savedPlace = store.get(PLACE_KEY);
    let sel = initHash.place || (byId[savedPlace] ? savedPlace : null);
    const doneSteps = readDone();
    if (sel) {
      store.set(PLACE_KEY, sel);
      doneSteps.add(1);
      saveDone();
    }
    const savedStep = Number(store.get(STEP_KEY));
    let curStep = Number.isFinite(initHash.step) && initHash.step >= 0 && initHash.step <= 6 ? initHash.step : (savedStep >= 0 && savedStep <= 6 && Number.isFinite(savedStep) ? savedStep : 0);
    store.set(STEP_KEY, String(curStep));

    // 지도 초기 지역: 선택 나라가 있으면 휴대폰에서는 그 지역, 아니면 전체
    let region = sel && (initHash.place || innerWidth <= 720) ? byId[sel].region : 'all';

    // 단계별 세부 UI 상태
    const ui = {
      depDate: addDays(TODAY, 30),
      retDate: addDays(TODAY, 34),
      hotelChain: '전체',
      hotelMore: false,
      loungeQuery: '',
      loungeScope: 'all',
      loungeMore: false,
      dfTab: 'all',
      payChannel: '전체',
      payIssuer: '전체',
      payMore: false,
    };

    // ----- 공통 렌더 도우미 -----
    const eventText = (e) => [e.title, e.benefit, e.text, e.brand].filter(Boolean).join(' ');
    const matchesPlace = (e, placeId) => {
      if (!placeId || !byId[placeId]) return false;
      if (Array.isArray(e.places) && e.places.includes(placeId)) return true;
      const rx = PLACE_KW[placeId];
      return rx ? rx.test(eventText(e)) : false;
    };
    const matchesRegion = (e, placeId) => {
      if (!placeId || !byId[placeId]) return false;
      const rid = byId[placeId].region;
      if (Array.isArray(e.places) && e.places.some((pid) => byId[pid]?.region === rid)) return true;
      const rx = REGION_KW[rid];
      return rx ? rx.test(eventText(e)) : false;
    };
    const hasAnyOtherPlace = (e, placeId) => {
      if (Array.isArray(e.places) && e.places.length > 0 && !e.places.includes(placeId)) return true;
      const txt = eventText(e);
      for (const [pid, rx] of Object.entries(PLACE_KW)) {
        if (pid !== placeId && rx.test(txt)) return true;
      }
      return false;
    };

    const payChannelOf = (e) => {
      if (e.channel) return e.channel;
      const t = eventText(e);
      if (/(?:네이버페이|\bNpay\b)/i.test(t)) return '네이버페이';
      if (/카카오페이/i.test(t)) return '카카오페이';
      if (/토스페이/i.test(t)) return '토스페이';
      return '카드사';
    };

    const endLabel = (end) => {
      const r = realEnd(end);
      return r ? `~${ymd(r)}` : '상시';
    };

    const renderEventCard = (e, opts = {}) => {
      const who = e.issuer || e.brand || '제휴사';
      const tile = e.issuer ? issuerTile(e.issuer) : chainTile(e.brand);
      const benefit = e.benefit || e.text || '';
      const badgeHtml = opts.badge
        ? `<span class="tv-badge ${opts.badgeTone || 'primary'}">${opts.badge}</span>`
        : '';
      const dBadge = `<span class="tv-badge${soon(e.end) ? ' soon' : ''}">${dday(e.end)}</span>`;
      const regBadge = e.register ? '<span class="tv-badge soon">사전 등록</span>' : '';
      const startBadge = e.start && e.start > TODAY ? `<span class="tv-badge">${ymd(e.start)} 시작</span>` : '';
      return `<article class="tv-gcard">
        <div class="tv-gcard-top">
          <div class="tv-gcard-who">${tile}<span class="tv-gcard-issuer">${esc(who)}</span></div>
          <div class="tv-badge-row">${badgeHtml}${dBadge}</div>
        </div>
        <h4 class="tv-gcard-title">${esc(e.title)}</h4>
        <p class="tv-gcard-benefit">${benefit ? esc(benefit) : '상세 조건 및 혜택은 공식 안내에서 확인하세요.'}</p>
        <div class="tv-gcard-foot">
          <span class="tv-gcard-date">${endLabel(e.end)} ${regBadge}${startBadge}</span>
          ${e.url ? `<a class="tv-gcard-link" href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">자세히 보기 ↗</a>` : ''}
        </div>
      </article>`;
    };

    const renderContextBar = (stepLabel) => {
      if (!sel || !byId[sel]) {
        return `<div class="tv-ctx-bar is-empty">
          <div class="tv-ctx-main">
            <span class="tv-ctx-flag" aria-hidden="true">🧭</span>
            <div class="tv-ctx-text">
              <strong>아직 여행지를 선택하지 않았어요</strong>
              <span>1단계에서 여행지를 고르면 ${esc(stepLabel)} 정보가 선택한 나라 기준으로 자동 정리돼요.</span>
            </div>
          </div>
          <button type="button" class="tv-btn" data-go-step="0">0단계에서 여행지 고르기</button>
        </div>`;
      }
      const p = byId[sel];
      const iata = IATA[p.id];
      return `<div class="tv-ctx-bar">
        <div class="tv-ctx-main">
          <span class="tv-ctx-flag" aria-hidden="true">${p.flag}</span>
          <div class="tv-ctx-text">
            <strong>${esc(p.name)} · ${esc(p.city)}${iata ? ` (${iata.code})` : ''}</strong>
            <span>${MONTH + 1}월 ${SEASON[p.season[MONTH]]} · 비행 ${esc(p.fly)} · ${esc(p.cur)}</span>
            ${fxOf(p) ? `<span class="tv-fx"><b>${esc(fxText(p))}</b><span class="tv-fx-chg ${fxOf(p).change >= 0 ? 'up' : 'down'}">${fxOf(p).change >= 0 ? '+' : ''}${fxOf(p).change.toFixed(1)}%</span>${spark(fxOf(p))}</span>` : ''}
          </div>
        </div>
        <button type="button" class="tv-btn" data-go-step="1">여행지 바꾸기</button>
      </div>`;
    };

    const renderStepFooter = (stepN) => {
      const prev = FLOW_STEPS.find((s) => s.n === stepN - 1);
      const next = FLOW_STEPS.find((s) => s.n === stepN + 1);
      const left = prev
        ? `<button type="button" class="tv-btn" data-go-step="${prev.n}">← ${prev.n}단계: ${esc(prev.label)}</button>`
        : `<span class="tv-step-foot-hint">${sel ? `${byId[sel].flag} ${esc(byId[sel].name)} 선택 완료` : '지도나 목록에서 여행지를 먼저 선택해 주세요.'}</span>`;
      let right = '';
      if (stepN === 1) {
        right = sel
          ? `<button type="button" class="tv-btn primary" data-next-step="2">${esc(byId[sel].name)} 항공권 준비하기 →</button>`
          : `<button type="button" class="tv-btn primary" disabled aria-disabled="true">여행지 선택 후 다음 단계 →</button>`;
      } else if (next) {
        right = `<button type="button" class="tv-btn primary" data-next-step="${next.n}">다음 단계: ${esc(next.label)} →</button>`;
      } else {
        right = `<button type="button" class="tv-btn primary" data-finish-flow="1">${doneSteps.has(6) ? '✓ 6단계 준비 완료 · 처음으로' : '6단계 준비 완료 표시'}</button>`;
      }
      return `<div class="tv-step-foot">${left}${right}</div>`;
    };

    // 상단 선택 여행지 배지
    const renderSelectedPill = () => {
      const el = $('sel-pill');
      if (!sel || !byId[sel]) {
        el.innerHTML = `<span class="flag" aria-hidden="true">🌍</span><span>여행지 미선택</span><span class="meta">0단계에서 고르세요</span>`;
        return;
      }
      const p = byId[sel];
      el.innerHTML = `<span class="flag" aria-hidden="true">${p.flag}</span><span>${esc(p.name)}</span><span class="meta">${esc(p.city)} · ${MONTH + 1}월 ${SEASON[p.season[MONTH]]}</span>${curStep !== 1 ? '<button type="button" class="chg-btn" data-go-step="1">변경</button>' : ''}`;
    };

    // 상단 6단계 스텝 내비게이션
    const renderStepNav = () => {
      const nav = $('stepnav');
      nav.innerHTML = FLOW_STEPS.map((s) => {
        const active = s.n === curStep;
        const done = doneSteps.has(s.n);
        return `<button type="button" class="tv-step-btn${done ? ' is-done' : ''}" data-step-btn="${s.n}"${active ? ' aria-current="step"' : ''}>
          <span class="tv-step-num" aria-hidden="true">${done && !active ? '✓' : s.n}</span>
          <span>${esc(s.label)}</span>
          ${done ? '<span class="sr-only">완료</span>' : ''}
        </button>`;
      }).join('');
      const activeBtn = nav.querySelector('[aria-current="step"]');
      if (activeBtn && nav.scrollWidth > nav.clientWidth) {
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const left = activeBtn.offsetLeft - (nav.clientWidth - activeBtn.offsetWidth) / 2;
        nav.scrollTo({ left: Math.max(0, left), behavior: reduced ? 'auto' : 'smooth' });
      }
    };

    // ======================= STEP 1: 여행지 찾기 (지도 재사용) =======================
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
      const s = v[2] / Math.max(1, svg.clientWidth || box.clientWidth || 600);
      for (const g of pins) {
        const p = byId[g.dataset.id];
        g.setAttribute('transform', `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) scale(${(s * 1.0).toFixed(4)})`);
      }
    };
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
    const chipDay = (p) => {
      if (!p.entryUntil) return '';
      const d = Math.round((Date.parse(p.entryUntil) - Date.parse(TODAY)) / 864e5);
      return d >= 0 && d <= 60 ? ` <small class="tv-chip-d">무비자 D-${d}</small>` : '';
    };
    const chipsRow = () => {
      const list = places.filter((p) => region === 'all' || p.region === region);
      $('chips').innerHTML = list.map((p) => `<button type="button" role="listitem" class="tv-chip" data-id="${p.id}" aria-pressed="${p.id === sel}">${p.flag} ${esc(p.name)}${chipDay(p)}</button>`).join('');
    };

    const SHARE = [0.15, 0.35, 0.6];
    const monthly = (p, key) => p[key + 'M'] || p.season.map((v) => Math.round(p[key][0] + (p[key][1] - p[key][0]) * SHARE[v]));
    const priceRow = (vals, p) => vals.map((v, i) => `<span class="pv s${p.season[i]}${i === MONTH ? ' now' : ''}">${v}</span>`).join('');
    const entryChecked = pdata.entryChecked;
    const untilTag = (p) => {
      if (!p.entryUntil) return '';
      const d = Math.round((Date.parse(p.entryUntil) - Date.parse(TODAY)) / 864e5);
      if (d < 0) return `<span class="tv-until over">한시 기한(${ymd(p.entryUntil)}) 지남 · 연장됐는지 확인</span>`;
      if (d > 60) return `<span class="tv-until">${ymd(p.entryUntil)} 입국분까지 한시</span>`;
      return `<span class="tv-until soon">${ymd(p.entryUntil)} 입국분까지 · ${d ? 'D-' + d : '오늘'} 종료 예정</span>`
        + `<small class="tv-until-note">연장 발표는 아직 없어요. 이후 입국이면 출발 전에 대사관 공지를 확인하세요.</small>`;
    };
    const seasonCells = (s, big) => s.map((v, i) => `<span class="m s${v}${i === MONTH ? ' now' : ''}" title="${i + 1}월 ${SEASON[v]}">${big ? `<b>${i + 1}</b>` : ''}</span>`).join('');
    const monthList = (seasonArr, targetVal) => {
      const ms = seasonArr.map((v, i) => (v === targetVal ? i + 1 : null)).filter(Boolean);
      return ms.length ? ms.map((m) => `${m}월`).join('·') : '없음';
    };

    function renderStep1Summary() {
      const p = sel ? byId[sel] : null;
      const shapeKey = p && p.id !== 'HI' ? p.id : null;
      $('shape').setAttribute('d', (shapeKey && world.shapes[shapeKey]) || '');
      for (const g of pins) g.classList.toggle('on', g.dataset.id === sel);
      if (p) {
        const onPin = pins.find((g) => g.dataset.id === sel);
        onPin && onPin.parentNode.appendChild(onPin);
      }

      if (!p) {
        $('detail').innerHTML = `<div class="tv-summary-empty">
          <strong>지도 핀이나 위 여행지 칩을 눌러 목적지를 선택하세요</strong>
          <p>선택하면 성수기·물가(참고 시세)·입국 조건이 표시되고 다음 단계가 활성화돼요.</p>
        </div>`;
      } else {
        $('detail').innerHTML = `
          <div class="tv-d-head">
            <span class="tv-flag" aria-hidden="true">${p.flag}</span>
            <div class="tv-d-title">
              <h2>${esc(p.name)} <small>${esc(p.city)}</small></h2>
              <p>✈ ${esc(p.fly)} · ${esc(p.tz)} · ${esc(p.cur)}</p>
            </div>
            <span class="tv-now s${p.season[MONTH]}">${MONTH + 1}월 ${SEASON[p.season[MONTH]]}</span>
          </div>
          <div class="tv-kpi-row">
            <div class="tv-kpi">
              <span class="tv-kpi-k">성수기</span>
              <span class="tv-kpi-v">${esc(monthList(p.season, 2))}</span>
              <span class="tv-kpi-sub">비수기: ${esc(monthList(p.season, 0))}</span>
            </div>
            <div class="tv-kpi">
              <span class="tv-kpi-k">왕복 항공권 참고</span>
              <span class="tv-kpi-v">${p.air[0]}~${p.air[1]}만원</span>
              <span class="tv-kpi-sub">인천 출발 이코노미 기준</span>
            </div>
            <div class="tv-kpi">
              <span class="tv-kpi-k">5성급 1박 참고</span>
              <span class="tv-kpi-v">${p.hotel[0]}~${p.hotel[1]}만원</span>
              <span class="tv-kpi-sub">${esc(p.city)} 일반 객실 기준</span>
            </div>
            <div class="tv-kpi">
              <span class="tv-kpi-k">통화 · 입국</span>
              <span class="tv-kpi-v">${esc(p.cur)}</span>
              <span class="tv-kpi-sub">${esc(p.entry)}</span>
            </div>
          </div>
          <div class="tv-sec-k">월별 성수기 · 비수기</div>
          <div class="tv-season">${seasonCells(p.season, true)}</div>
          <div class="tv-pk">✈ 왕복 항공권 참고 <small>만원</small></div>
          <div class="tv-season tv-prices">${priceRow(monthly(p, 'air'), p)}</div>
          <div class="tv-pk">🏨 5성급 1박 참고 <small>만원</small></div>
          <div class="tv-season tv-prices">${priceRow(monthly(p, 'hotel'), p)}</div>
          <div class="tv-legend"><span class="s2">성수기</span><span class="s1">보통</span><span class="s0">비수기</span><em>${p.airM ? '월별 참고가' : '가격은 시세 범위로 낸 추정'}</em></div>
          <p class="tv-note">${esc(p.note)}</p>
          <dl class="tv-facts">
            <div><dt>입국</dt><dd>${esc(p.entry)}${untilTag(p)}</dd></div>
            ${p.apply && p.apply.length ? `<div><dt>출발 전</dt><dd class="tv-apply">${p.apply.map((a) => `<a href="${esc(a.u)}" target="_blank" rel="noopener noreferrer"><b>${esc(a.t)} ↗</b><small>${esc(a.d)}</small></a>`).join('')}</dd></div>` : ''}
          </dl>
          ${p.entryChecked || entryChecked ? `<p class="tv-src">입국 조건 ${ymd(p.entryChecked || entryChecked)} 확인${p.apply && p.apply.length ? ' · 링크는 정부 공식 사이트' : ''}</p>` : ''}`;
      }
      [...$('chips').children].forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.id === sel)));
      [...$('months').querySelectorAll('.tv-mrow')].forEach((r) => r.setAttribute('aria-current', String(r.dataset.id === sel)));
      $('step1-foot').innerHTML = renderStepFooter(1).replace(/^<div class="tv-step-foot">|<\/div>$/g, '');
    }

    function renderMonthsTable() {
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

    // ======================= STEP 2: 항공권 =======================
    const buildFlightLinks = (p) => {
      const dep = ui.depDate || addDays(TODAY, 30);
      const ret = ui.retDate && ui.retDate >= dep ? ui.retDate : addDays(dep, 4);
      const depCompact = dep.replace(/-/g, '');
      const retCompact = ret.replace(/-/g, '');
      if (!p) {
        return {
          google: 'https://www.google.com/travel/flights?hl=ko&curr=KRW',
          naver: 'https://flight.naver.com/',
          route: '인천(ICN) → 목적지 미선택',
        };
      }
      const iata = IATA[p.id] || { code: p.city, label: p.city };
      const q = `Flights from ICN to ${iata.code} on ${dep} through ${ret}`;
      return {
        google: `https://www.google.com/travel/flights?hl=ko&curr=KRW&q=${encodeURIComponent(q)}`,
        naver: `https://flight.naver.com/flights/international/ICN-${encodeURIComponent(iata.code)}-${depCompact}/${encodeURIComponent(iata.code)}-ICN-${retCompact}?adult=1&fareType=Y`,
        route: `인천(ICN) → ${p.flag} ${p.name} ${iata.label}`,
      };
    };

    function renderStep0() {
      const el = $('step0-body');
      if (!el) return;
      const q = (ui.step0q || '').trim().toLowerCase();
      const list = places.filter((p) => !q || `${p.name} ${p.city} ${p.cur}`.toLowerCase().includes(q));
      el.innerHTML = `
        <div class="tv-search">
          <input type="search" id="step0-q" placeholder="나라·도시 검색 (예: 일본, 다낭, 파리)" value="${esc(ui.step0q || '')}" aria-label="여행지 검색">
        </div>
        <div class="tv-country-grid" role="list">
          ${list.map((p) => `
            <button type="button" role="listitem" class="tv-country${p.id === sel ? ' is-on' : ''}" data-country="${p.id}">
              <span class="tv-country-flag" aria-hidden="true">${p.flag}</span>
              <span class="tv-country-name">${esc(p.name)}<small>${esc(p.city)}</small></span>
              <span class="tv-country-meta">${esc(fxText(p) || p.cur)}</span>
            </button>`).join('') || '<p class="wl-empty">검색 결과가 없습니다.</p>'}
        </div>
        <p class="tv-step-note">${sel ? `현재 선택: ${byId[sel].flag} ${esc(byId[sel].name)} · 다음 단계에서 지도·성수기·비용을 볼 수 있어요.` : '나라를 고르면 1단계로 넘어갑니다.'}</p>`;
      const input = el.querySelector('#step0-q');
      input?.addEventListener('input', (ev) => {
        ui.step0q = ev.target.value;
        const pos = input.selectionStart;
        renderStep0();
        const again = $('step0-body').querySelector('#step0-q');
        again?.focus();
        try { again?.setSelectionRange(pos, pos); } catch {}
      });
      el.querySelectorAll('[data-country]').forEach((btn) => btn.addEventListener('click', () => {
        selectPlace(btn.dataset.country);
        showStep(1, { push: true, markPrevDone: true, scrollTop: true });
      }));
    }

    function renderStep2() {
      const p = sel ? byId[sel] : null;
      const fl = buildFlightLinks(p);
      const rawEvents = prep ? prep.air.events : [];
      const sortedEvents = [...rawEvents].sort((a, b) => {
        const ra = p && matchesPlace(a, p.id) ? 0 : p && matchesRegion(a, p.id) ? 1 : 2;
        const rb = p && matchesPlace(b, p.id) ? 0 : p && matchesRegion(b, p.id) ? 1 : 2;
        return ra - rb;
      });
      const airLinks = prep ? prep.air.links : [];

      $('step2-body').innerHTML = `
        <header class="tv-step-head">
          <div>
            <span class="tv-step-kicker">STEP 2 / 7</span>
            <h2 id="step-2-title">항공권 검색 · 카드 혜택</h2>
            <p class="tv-step-desc">선택한 여행지가 입력된 항공권 검색 링크로 실시간 운임을 확인하고, 카드사 항공권 혜택을 챙기세요.</p>
          </div>
        </header>
        ${renderContextBar('항공권 검색')}
        <div class="tv-flight-box">
          <div class="tv-flight-route">
            <span>${esc(fl.route)}</span>
            ${p ? `<span class="iata">${esc(p.fly)}</span>` : ''}
          </div>
          <div class="tv-date-row">
            <div class="tv-date-field">
              <label for="tv-dep-date">출발일 (검색 링크 반영)</label>
              <input id="tv-dep-date" class="tv-date-input" type="date" min="${TODAY}" value="${esc(ui.depDate)}">
            </div>
            <div class="tv-date-field">
              <label for="tv-ret-date">귀국일 (검색 링크 반영)</label>
              <input id="tv-ret-date" class="tv-date-input" type="date" min="${esc(ui.depDate)}" value="${esc(ui.retDate)}">
            </div>
          </div>
          <div class="tv-flight-actions">
            <a id="tv-fl-google" class="tv-btn primary" href="${esc(fl.google)}" target="_blank" rel="noopener noreferrer">구글 항공권 검색 ↗</a>
            <a id="tv-fl-naver" class="tv-btn" href="${esc(fl.naver)}" target="_blank" rel="noopener noreferrer">네이버 항공권 검색 ↗</a>
          </div>
          <p class="tv-flight-note">실제 운임과 좌석 여부는 선택한 날짜·항공사에 따라 실시간으로 달라지므로 공식 검색 화면에서 확인하세요.</p>
        </div>

        <div class="tv-subhead">
          <h3>카드사 항공권 혜택 <small>${sortedEvents.length}건</small></h3>
        </div>
        ${sortedEvents.length
          ? `<div class="tv-card-grid">${sortedEvents.map((e) => renderEventCard(e, {
            badge: p && matchesPlace(e, p.id) ? `${p.flag} ${p.name} 관련` : '',
          })).join('')}</div>`
          : `<div class="tv-empty-box"><strong>진행 중인 항공권 카드 혜택이 없어요</strong><p>새로운 카드사 항공권 이벤트가 등록되면 이곳에 표시돼요.</p></div>`}

        ${airLinks.length ? `
          <div class="tv-subhead"><h3>항공사 공식 사이트 <small>${airLinks.length}곳</small></h3></div>
          <div class="tv-links">${airLinks.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.name)} ↗</a>`).join('')}</div>
        ` : ''}
        ${renderStepFooter(2)}`;
    }

    // ======================= STEP 3: 호텔 찾기 (글로벌 체인) =======================
    function renderStep3() {
      const p = sel ? byId[sel] : null;
      const mapped = p ? HOTEL_AT[p.id] : null;
      const hotelHref = mapped
        ? '../hotels/?at=' + mapped.at.split('/').map(encodeURIComponent).join('/')
        : p ? '../hotels/?at=' + encodeURIComponent(p.name) : '../hotels/';

      const chainsAll = prep ? prep.hotel.chains : [];
      const brandNames = [...new Set(chainsAll.map((c) => c.brand).filter(Boolean))];
      if (ui.hotelChain !== '전체' && !brandNames.includes(ui.hotelChain)) ui.hotelChain = '전체';

      const chainScore = (c) => {
        const txt = eventText(c);
        if (p && matchesPlace(c, p.id)) return 0;
        if (p && matchesRegion(c, p.id)) return 1;
        if (/전 세계|글로벌|신규 오픈|보너스|회원/i.test(txt) && !/서울|국내/i.test(txt)) return 2;
        if (/서울|국내/i.test(txt)) return 4;
        return 3;
      };
      const chainsFiltered = chainsAll
        .filter((c) => ui.hotelChain === '전체' || c.brand === ui.hotelChain)
        .sort((a, b) => chainScore(a) - chainScore(b));

      const hotelEventsRaw = prep ? prep.hotel.events : [];
      const hotelEvScore = (e) => {
        if (p && matchesPlace(e, p.id)) return 0;
        if (p && matchesRegion(e, p.id)) return 1;
        if (p && hasAnyOtherPlace(e, p.id)) return 3;
        return 2;
      };
      const hotelEvents = [...hotelEventsRaw]
        .map((e, i) => [e, i])
        .sort((a, b) => hotelEvScore(a[0]) - hotelEvScore(b[0]) || a[1] - b[1])
        .map(([e]) => e);
      const shownHotelEv = ui.hotelMore ? hotelEvents : hotelEvents.slice(0, 6);

      $('step3-body').innerHTML = `
        <header class="tv-step-head">
          <div>
            <span class="tv-step-kicker">STEP 3 / 7</span>
            <h2 id="step-3-title">호텔 찾기 · 글로벌 체인</h2>
            <p class="tv-step-desc">선택한 여행지의 호텔 지도로 바로 이동하고, 글로벌 호텔 체인 프로모션과 카드사 숙박 혜택을 비교하세요.</p>
          </div>
        </header>
        ${renderContextBar('호텔 목록·체인 혜택')}
        <div class="tv-cta-card">
          <div class="tv-cta-text">
            <strong>${p ? `${p.flag} ${esc(p.name)} 호텔 목록 보기` : '글로벌 호텔 지도에서 찾기'}</strong>
            <p>${mapped
              ? `호텔 지도에 등록된 ${esc(mapped.cities)} 지역 글로벌 체인 호텔과 멤버십 등급별 조식·라운지 혜택을 바로 확인해요.`
              : p
                ? `${esc(p.name)} 파라미터로 호텔 검색 지도를 열어요. 등록된 주요 도시의 체인 호텔과 멤버십 혜택을 살펴볼 수 있어요.`
                : '전 세계 주요 도시의 글로벌 체인 호텔 위치와 등급별 혜택을 지도에서 비교하세요.'}</p>
          </div>
          <a class="tv-btn primary" href="${esc(hotelHref)}">${p ? `${esc(p.name)} 호텔 목록 →` : '호텔 목록 열기 →'}</a>
        </div>

        <div class="tv-subhead">
          <h3>글로벌 호텔 체인 프로모션 <small>${chainsFiltered.length}건</small></h3>
          <a class="tv-subhead-link" href="../hotels/events.html">호텔이벤트 전체 보기 →</a>
        </div>
        ${brandNames.length > 1 ? `
          <div class="tv-chiprow" role="group" aria-label="호텔 체인 필터" style="margin-bottom:12px;">
            ${['전체', ...brandNames].map((b) => `<button type="button" class="tv-chip" data-hchain="${esc(b)}" aria-pressed="${b === ui.hotelChain}">${esc(b)}<span>${b === '전체' ? chainsAll.length : chainsAll.filter((c) => c.brand === b).length}</span></button>`).join('')}
          </div>
        ` : ''}
        ${chainsFiltered.length
          ? `<div class="tv-card-grid">${chainsFiltered.map((c) => renderEventCard(c, {
            badge: p && matchesPlace(c, p.id) ? `${p.flag} ${p.name}` : p && matchesRegion(c, p.id) ? `${regionNameOf(p.region)} 관련` : '',
          })).join('')}</div>`
          : `<div class="tv-empty-box"><strong>진행 중인 호텔 체인 프로모션이 없어요</strong><p>다른 체인을 선택하거나 호텔이벤트 전체 페이지에서 확인해 보세요.</p></div>`}

        <div class="tv-subhead">
          <h3>카드사 숙박·OTA 이벤트 <small>${hotelEvents.length}건</small></h3>
        </div>
        ${hotelEvents.length
          ? `<div class="tv-card-grid">${shownHotelEv.map((e) => renderEventCard(e, {
            badge: p && matchesPlace(e, p.id) ? `${p.flag} ${p.name} 관련` : '',
          })).join('')}</div>
             ${hotelEvents.length > 6 ? `<button type="button" class="tv-more" data-toggle="hotelMore">${ui.hotelMore ? '접기' : `${hotelEvents.length - 6}건 더 보기`}</button>` : ''}`
          : `<div class="tv-empty-box"><strong>진행 중인 카드사 숙박 이벤트가 없어요</strong><p>호텔 체인 공식 프로모션을 먼저 확인해 보세요.</p></div>`}
        ${renderStepFooter(3)}`;
    }

    // ======================= STEP 4: 공항 라운지 준비 (3택 구조) =======================
    const judgeMyCard = (entry) => {
      const lCards = prep ? prep.lounge.cards : [];
      // 1) ID 정확 일치
      const byCardId = lCards.find((c) => c.id && c.id === entry.id);
      if (byCardId) {
        return {
          status: 'yes',
          displayName: byCardId.name,
          issuer: byCardId.issuer,
          cardId: byCardId.id,
          domestic: byCardId.domestic,
          overseas: byCardId.overseas,
          arrival: byCardId.arrival,
          summary: byCardId.items?.[0] ? `${byCardId.items[0].title}${byCardId.items[0].text ? ' · ' + byCardId.items[0].text : ''}` : '공항 라운지 무료 이용 혜택 포함',
        };
      }
      // 2) 정규화 이름 일치
      const q = syn(entry.name);
      if (q && q.length >= 2) {
        const exact = lCards.filter((c) => syn(c.name) === q || syn(c.issuer + c.name) === q);
        if (exact.length === 1) {
          const m = exact[0];
          return {
            status: 'yes',
            displayName: m.name,
            issuer: m.issuer,
            cardId: m.id,
            domestic: m.domestic,
            overseas: m.overseas,
            arrival: m.arrival,
            summary: m.items?.[0] ? `${m.items[0].title}${m.items[0].text ? ' · ' + m.items[0].text : ''}` : '공항 라운지 무료 이용 혜택 포함',
          };
        }
        const partial = lCards.filter((c) => syn(c.name).includes(q) || q.includes(syn(c.name)));
        if (partial.length === 1) {
          const m = partial[0];
          return {
            status: 'yes',
            displayName: m.name,
            issuer: m.issuer,
            cardId: m.id,
            domestic: m.domestic,
            overseas: m.overseas,
            arrival: m.arrival,
            summary: m.items?.[0] ? `${m.items[0].title}${m.items[0].text ? ' · ' + m.items[0].text : ''}` : '공항 라운지 무료 이용 혜택 포함',
          };
        }
        if (partial.length > 1) {
          return {
            status: 'check',
            displayName: entry.name,
            issuer: entry.issuer,
            cardId: '',
            summary: `비슷한 이름의 라운지 카드 ${partial.length}종이 있어요. 정확한 상품명으로 아래에서 확인하세요.`,
          };
        }
      }
      // 3) 저장 객체 자체의 태그/혜택 텍스트 검사
      const ownText = [...entry.tags, entry.benefits].join(' ');
      if (entry.lounge === true || (ownText && LOUNGE_POS_RX.test(ownText) && !LOUNGE_NEG_RX.test(ownText))) {
        return {
          status: 'yes',
          displayName: entry.name,
          issuer: entry.issuer,
          cardId: '',
          domestic: /국내|인천|김포|마티나|스카이허브|전\s*세계/i.test(ownText),
          overseas: /해외|전\s*세계|priority\s*pass|\bpp\b|lounge\s*key|드래곤/i.test(ownText),
          arrival: /입국|도착/i.test(ownText),
          summary: ownText.slice(0, 120) || '저장된 카드 태그에서 공항 라운지 혜택이 확인됐어요.',
        };
      }
      // 4) 카탈로그(라운지 외 카드)에 ID가 있거나 애매한 경우 -> 확인 필요
      const known = knownCardById.get(entry.id);
      return {
        status: 'check',
        displayName: known?.name || entry.name,
        issuer: known?.issuer || entry.issuer,
        cardId: known?.id || '',
        summary: '공항 라운지 제공 카드 목록에서 자동 확인되지 않았어요. 카드 상품설명서에서 확인하세요.',
      };
    };

    const renderLoungeSearchResults = () => {
      const lCards = prep ? prep.lounge.cards : [];
      const q = syn(ui.loungeQuery);
      const list = lCards.filter((c) => {
        const scopeOk = ui.loungeScope === 'all' || (ui.loungeScope === 'overseas' ? c.overseas : c.domestic);
        if (!scopeOk) return false;
        if (!q) return true;
        return syn(c.name + c.issuer + (c.items || []).map((i) => i.title + i.text).join('')).includes(q);
      });
      if (!list.length) {
        return `<div class="tv-empty-box"><strong>일치하는 라운지 카드가 없어요</strong><p>카드 이름을 짧게 줄이거나 영문·한글로 다시 검색해 보세요.</p></div>`;
      }
      const limit = ui.loungeQuery || ui.loungeMore ? Math.min(list.length, ui.loungeMore ? list.length : 8) : 3;
      const shown = list.slice(0, limit);
      return `<p class="tv-count">라운지 제공 카드 ${list.length}종${ui.loungeQuery ? ` · '${esc(ui.loungeQuery)}'` : ''}</p>
        <div class="tv-lounge-search-list">${shown.map((c) => `<div class="tv-lounge-mini">
          <div class="tv-lounge-mini-head">
            ${c.id ? `<a href="../paymorevent/cards/${encodeURIComponent(c.id)}/">${esc(c.name)}</a>` : `<b>${esc(c.name)}</b>`}
            <span class="tv-lounge-mini-iss">${esc(c.issuer)}${c.type ? ' · ' + esc(c.type) : ''}</span>
          </div>
          <div class="tv-badge-row">
            ${c.domestic ? '<span class="tv-badge ok">국내 공항</span>' : ''}
            ${c.overseas ? '<span class="tv-badge primary">해외 공항</span>' : ''}
            ${c.arrival ? '<span class="tv-badge">입국</span>' : ''}
          </div>
          ${c.items?.[0] ? `<p>${esc(c.items[0].title)}${c.items[0].text ? ' — ' + esc(c.items[0].text) : ''}</p>` : ''}
        </div>`).join('')}</div>
        ${list.length > 3 && !ui.loungeQuery ? `<button type="button" class="tv-more" data-toggle="loungeMore">${ui.loungeMore ? '접기' : `${list.length - 3}종 더 보기`}</button>` : ''}`;
    };

    function renderStep4() {
      const p = sel ? byId[sel] : null;
      const saved = readSavedCards();
      const judged = saved.cards.map(judgeMyCard);
      const okCount = judged.filter((j) => j.status === 'yes').length;
      const checkCount = judged.length - okCount;
      const loungeEvents = prep ? prep.lounge.events : [];

      const myCardSection = judged.length ? `
        <p class="tv-option-desc">내 카드 ${judged.length}장을 확인했어요. <strong>라운지 제공 ${okCount}장</strong>${checkCount ? ` · 확인 필요 ${checkCount}장` : ''}</p>
        <div class="tv-mycard-list">${judged.map((j) => `<div class="tv-mycard-item">
          <div class="tv-mycard-top">
            <span class="tv-mycard-name">${j.cardId ? `<a href="../paymorevent/cards/${encodeURIComponent(j.cardId)}/">${esc(j.displayName)}</a>` : esc(j.displayName)}</span>
            <span class="tv-badge ${j.status === 'yes' ? 'ok' : 'warn'}">${j.status === 'yes' ? '라운지 제공' : '확인 필요'}</span>
          </div>
          ${j.issuer ? `<span class="tv-lounge-mini-iss">${esc(j.issuer)}</span>` : ''}
          ${j.status === 'yes' ? `<div class="tv-badge-row">${j.domestic ? '<span class="tv-badge ok">국내 공항</span>' : ''}${j.overseas ? '<span class="tv-badge primary">해외 공항</span>' : ''}${j.arrival ? '<span class="tv-badge">입국</span>' : ''}</div>` : ''}
          <p class="tv-mycard-note">${esc(j.summary)}</p>
        </div>`).join('')}</div>
        <details class="tv-accordion" style="margin-top:4px;">
          <summary>다른 보유 카드 직접 검색</summary>
          <div class="tv-accordion-body">
            <label class="tv-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
              <input id="tv-step4-q" type="search" placeholder="카드 이름 검색 (예: 플래티넘, 스카이패스, PP)" autocomplete="off" aria-label="라운지 혜택 카드 직접 검색" value="${esc(ui.loungeQuery)}"></label>
            <div class="tv-chiprow" role="group" aria-label="라운지 이용 공항" style="margin-bottom:8px;">
              ${[['all', '전체'], ['overseas', '해외 공항(귀국편)'], ['domestic', '국내 공항']].map(([v, l]) => `<button type="button" class="tv-chip" data-lscope="${v}" aria-pressed="${v === ui.loungeScope}">${l}</button>`).join('')}
            </div>
            <div id="tv-step4-search">${renderLoungeSearchResults()}</div>
          </div>
        </details>
      ` : `
        <div class="tv-empty-box" style="padding:14px 12px;text-align:left;">
          <strong>저장된 보유 카드가 없어요</strong>
          <p>아래에서 보유한 카드 이름을 직접 검색해 공항 라운지 무료 이용 대상인지 확인하세요.</p>
        </div>
        <label class="tv-search" style="margin-bottom:4px;"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input id="tv-step4-q" type="search" placeholder="카드 직접 검색 (예: 플래티넘, 스카이패스, PP)" autocomplete="off" aria-label="라운지 혜택 카드 직접 검색" value="${esc(ui.loungeQuery)}"></label>
        <div class="tv-chiprow" role="group" aria-label="라운지 이용 공항">
          ${[['all', '전체'], ['overseas', '해외 공항(귀국편)'], ['domestic', '국내 공항']].map(([v, l]) => `<button type="button" class="tv-chip" data-lscope="${v}" aria-pressed="${v === ui.loungeScope}">${l}</button>`).join('')}
        </div>
        <div id="tv-step4-search">${renderLoungeSearchResults()}</div>
      `;

      $('step4-body').innerHTML = `
        <header class="tv-step-head">
          <div>
            <span class="tv-step-kicker">STEP 4 / 7</span>
            <h2 id="step-4-title">공항 라운지 준비</h2>
            <p class="tv-step-desc">${p
              ? `${p.flag} ${esc(p.name)}(${esc(p.city)}) 출국과 귀국편 라운지를 3가지 방법 중 내 상황에 맞게 준비하세요.`
              : '보유 카드 · 항공사 멤버십 · 직접 구매 3가지 방법 중 내 상황에 맞는 라운지 이용 방법을 고르세요.'}</p>
          </div>
        </header>
        ${renderContextBar('공항 라운지 준비')}

        <div class="tv-lounge-3way">
          <article class="tv-option-card" aria-labelledby="tv-opt-card">
            <div class="tv-option-head">
              <span class="tv-option-num" aria-hidden="true">1</span>
              <h3 id="tv-opt-card">보유 카드로 확인</h3>
            </div>
            ${myCardSection}
          </article>

          <article class="tv-option-card" aria-labelledby="tv-opt-airline">
            <div class="tv-option-head">
              <span class="tv-option-num" aria-hidden="true">2</span>
              <h3 id="tv-opt-airline">항공사 멤버십</h3>
            </div>
            <p class="tv-option-desc">이용하는 항공사 등급이나 항공 동맹(스카이팀·스타얼라이언스·원월드) 제휴 라운지 이용 조건을 공식 안내에서 확인하세요.</p>
            <div class="tv-link-stack">
              ${AIRLINE_LOUNGE_LINKS.map((l) => `<a class="tv-link-row" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">
                <span>${esc(l.name)}<small>${esc(l.desc)}</small></span>
                <span class="arr" aria-hidden="true">↗</span>
              </a>`).join('')}
            </div>
          </article>

          <article class="tv-option-card" aria-labelledby="tv-opt-buy">
            <div class="tv-option-head">
              <span class="tv-option-num" aria-hidden="true">3</span>
              <h3 id="tv-opt-buy">직접 구매</h3>
            </div>
            <p class="tv-option-desc">라운지 혜택 카드나 항공사 우수 등급이 없다면 더라운지멤버스에서 국내·해외 공항 라운지 이용권을 직접 구매할 수 있어요.</p>
            <div class="tv-link-stack">
              <a class="tv-btn primary" href="https://www.theloungemembers.com/" target="_blank" rel="noopener noreferrer">더라운지멤버스 이용권 구매 ↗</a>
            </div>
            <p class="tv-option-desc">이용 가능 라운지 목록과 이용권 가격은 출발 공항·시점에 따라 달라지므로 공식 사이트에서 확인해 주세요.</p>
          </article>
        </div>

        <div class="tv-subhead">
          <h3>카드사 공항 라운지 이벤트 <small>${loungeEvents.length}건</small></h3>
        </div>
        ${loungeEvents.length
          ? `<div class="tv-card-grid">${loungeEvents.map((e) => renderEventCard(e)).join('')}</div>`
          : `<div class="tv-empty-box"><strong>진행 중인 라운지 이벤트가 없어요</strong><p>위 3가지 이용 방법에서 보유 카드나 공식 라운지 안내를 확인해 보세요.</p></div>`}
        ${renderStepFooter(4)}`;
    }

    // ======================= STEP 5: 면세점 =======================
    function renderStep5() {
      const p = sel ? byId[sel] : null;
      const dfPrepEvents = prep ? prep.dutyfree.events.map((e) => ({ ...e, _src: 'prep' })) : [];
      const dfPayEvents = payEvents
        .filter((e) => DUTYFREE_RX.test(eventText(e)))
        .map((e) => ({ ...e, _src: 'pay' }));

      // 중복 제거 후 합치기
      const seen = new Set();
      const merged = [];
      for (const e of [...dfPrepEvents, ...dfPayEvents]) {
        const key = `${e.issuer || ''}|${e.title}`;
        if (seen.has(key)) continue;
        seen.add(key);
        merged.push(e);
      }
      const rankDf = (e) => {
        if (p && matchesPlace(e, p.id)) return 0;
        if (p && hasAnyOtherPlace(e, p.id)) return 2;
        return 1;
      };
      const sortDf = (arr) => [...arr].map((e, i) => [e, i]).sort((a, b) => rankDf(a[0]) - rankDf(b[0]) || a[1] - b[1]).map(([e]) => e);

      const filtered = ui.dfTab === 'prep' ? sortDf(dfPrepEvents) : ui.dfTab === 'pay' ? sortDf(dfPayEvents) : sortDf(merged);
      const dfLinks = prep ? prep.dutyfree.links : [];
      const dfCards = prep ? prep.dutyfree.cards : [];

      $('step5-body').innerHTML = `
        <header class="tv-step-head">
          <div>
            <span class="tv-step-kicker">STEP 5 / 7</span>
            <h2 id="step-5-title">면세점 혜택 · 공식 사이트</h2>
            <p class="tv-step-desc">출국 전 인터넷 면세점과 카드사 면세점 결제 혜택을 확인하세요.</p>
          </div>
        </header>
        ${renderContextBar('면세점 혜택')}

        <div class="tv-subhead">
          <h3>주요 면세점 바로가기 <small>${dfLinks.length}곳</small></h3>
        </div>
        <div class="tv-card-grid-4">
          ${dfLinks.map((l) => `<a class="tv-df-link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">
            ${issuerTile(l.name)}<span>${esc(l.name)}</span><span class="arr" aria-hidden="true">↗</span>
          </a>`).join('')}
        </div>

        <div class="tv-subhead">
          <h3>면세점 이벤트 <small>${filtered.length}건</small></h3>
        </div>
        <div class="tv-chiprow" role="group" aria-label="면세점 이벤트 분류" style="margin-bottom:12px;">
          ${[
            ['all', '전체', merged.length],
            ['prep', '면세점 결제 이벤트', dfPrepEvents.length],
            ['pay', '해외결제 면세 필터', dfPayEvents.length],
          ].map(([k, l, cnt]) => `<button type="button" class="tv-chip" data-dftab="${k}" aria-pressed="${k === ui.dfTab}">${l}<span>${cnt}</span></button>`).join('')}
        </div>
        ${filtered.length
          ? `<div class="tv-card-grid">${filtered.map((e) => renderEventCard(e, {
            badge: p && matchesPlace(e, p.id) ? `${p.flag} ${p.name} 관련` : '',
          })).join('')}</div>`
          : `<div class="tv-empty-box"><strong>${ui.dfTab === 'pay' ? '해외결제 이벤트 중 면세점 전용 행사가 없어요' : '진행 중인 면세점 이벤트가 없어요'}</strong><p>${ui.dfTab === 'pay' ? '전체 탭에서 카드사 면세점 결제 이벤트를 확인해 보세요.' : '면세점 공식 사이트에서 적립금·쿠폰 행사를 확인하세요.'}</p></div>`}

        ${dfCards.length ? `
          <details class="tv-accordion" style="margin-top:16px;">
            <summary>면세점 할인·멤버십 제공 카드 (${dfCards.length}종)</summary>
            <div class="tv-accordion-body">
              <div class="tv-tbox"><table class="tv-t">
                <thead><tr><th scope="col">카드</th><th scope="col">혜택</th><th scope="col">할인</th></tr></thead>
                <tbody>${dfCards.map((c) => `<tr><th scope="row">${issuerTile(c.issuer)}<span>${c.id ? `<a href="../paymorevent/cards/${encodeURIComponent(c.id)}/">${esc(c.name)}</a>` : `<b>${esc(c.name)}</b>`}<small>${esc(c.issuer)}${c.type ? ' · ' + esc(c.type) : ''}</small></span></th><td>${esc(c.title)}</td><td class="num">${esc(c.rate || '–')}</td></tr>`).join('')}</tbody>
              </table></div>
            </div>
          </details>
        ` : ''}
        ${renderStepFooter(5)}`;
    }

    // 해외 결제 혜택이 높은 카드(카드 DB에서 계산) — 결제수단 단계 상단에 붙인다.
    let bestCardsPromise = null;
    const rateNum = (txt) => {
      const m = String(txt || '').match(/(\d+(?:\.\d+)?)\s*%/);
      return m ? parseFloat(m[1]) : 0;
    };
    function loadBestCards() {
      if (!bestCardsPromise) {
        bestCardsPromise = fetch('../paymorevent/ai/cards.json')
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            const cards = (data && data.cards) || [];
            const rows = [];
            for (const c of cards) {
              if (c.discontinued) continue; // 단종 카드는 추천하지 않는다.
              const overseas = (c.benefits || []).filter((b) => /해외/.test(`${b.category || ''} ${b.title || ''}`));
              const best = overseas.map((b) => ({ b, rate: rateNum(b.rate || b.title) })).sort((x, y) => y.rate - x.rate)[0];
              if (best && best.rate > 0) rows.push({ id: c.id, name: c.name, issuer: c.issuer, rate: best.rate, cap: best.b.cap || '' });
            }
            rows.sort((a, b) => b.rate - a.rate);
            return rows.slice(0, 6);
          })
          .catch(() => []);
      }
      return bestCardsPromise;
    }

    // ======================= STEP 6: 결제수단 =======================
    const PAY_CHANNELS = ['전체', '카드사', '네이버페이', '카카오페이', '토스페이'];

    function renderStep6() {
      const p = sel ? byId[sel] : null;
      const issuersCount = new Map();
      for (const e of payEvents) {
        if (ui.payChannel !== '전체' && payChannelOf(e) !== ui.payChannel) continue;
        if (e.issuer) issuersCount.set(e.issuer, (issuersCount.get(e.issuer) || 0) + 1);
      }
      const issuers = [...issuersCount.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko'));
      if (ui.payIssuer !== '전체' && !issuersCount.has(ui.payIssuer)) ui.payIssuer = '전체';

      const payRank = (e) => {
        if (p && matchesPlace(e, p.id)) return 0;
        if (p && matchesRegion(e, p.id)) return 1;
        if (!e.places.length && !(p && hasAnyOtherPlace(e, p.id))) return 2;
        return 3;
      };
      const payBadge = (e) => {
        if (p && matchesPlace(e, p.id)) return { text: `${p.flag} ${p.name} 관련`, tone: 'ok' };
        if (p && matchesRegion(e, p.id)) return { text: `${regionNameOf(p.region)} 지역`, tone: 'primary' };
        if (!e.places.length) return { text: '해외 공통', tone: '' };
        const first = byId[e.places[0]];
        return first ? { text: `${first.flag} ${first.name}`, tone: '' } : { text: '해외', tone: '' };
      };

      const filtered = payEvents
        .filter((e) => (ui.payChannel === '전체' || payChannelOf(e) === ui.payChannel)
          && (ui.payIssuer === '전체' || e.issuer === ui.payIssuer))
        .map((e, i) => [e, i])
        .sort((a, b) => payRank(a[0]) - payRank(b[0]) || a[1] - b[1])
        .map(([e]) => e);

      const hereCount = p ? filtered.filter((e) => matchesPlace(e, p.id)).length : 0;
      const PAGE_N = 9;
      const shown = ui.payMore ? filtered : filtered.slice(0, PAGE_N);

      $('step6-body').innerHTML = `
        <header class="tv-step-head">
          <div>
            <span class="tv-step-kicker">STEP 6 / 7</span>
            <h2 id="step-6-title">해외 결제수단 이벤트</h2>
            <p class="tv-step-desc">${p
              ? `${p.flag} ${esc(p.name)} 및 ${esc(regionNameOf(p.region))} 관련 해외결제 카드·페이 혜택을 우선 정렬했어요.`
              : '현지에서 결제할 때 받는 카드사·간편결제 해외결제 이벤트를 비교하세요.'}</p>
          </div>
        </header>
        ${renderContextBar('해외결제 이벤트')}
        <section class="tv-best" id="tv-step6-best" aria-label="해외 결제 혜택이 높은 카드"></section>

        <div class="tv-filter-stack">
          <div class="tv-filter-line">
            <span class="tv-filter-lbl">결제수단</span>
            <div class="tv-chiprow" role="group" aria-label="결제 채널 필터">
              ${PAY_CHANNELS.map((ch) => {
                const cnt = ch === '전체' ? payEvents.length : payEvents.filter((e) => payChannelOf(e) === ch).length;
                return `<button type="button" class="tv-chip" data-pch="${esc(ch)}" aria-pressed="${ch === ui.payChannel}">${esc(ch)}<span>${cnt}</span></button>`;
              }).join('')}
            </div>
          </div>
          ${issuers.length > 1 ? `
            <div class="tv-filter-line">
              <span class="tv-filter-lbl">카드사</span>
              <div class="tv-chiprow" role="group" aria-label="카드사 필터">
                <button type="button" class="tv-chip" data-piss="전체" aria-pressed="${ui.payIssuer === '전체'}">전체<span>${issuers.reduce((a, b) => a + b[1], 0)}</span></button>
                ${issuers.map(([iss, cnt]) => `<button type="button" class="tv-chip" data-piss="${esc(iss)}" aria-pressed="${iss === ui.payIssuer}">${esc(iss)}<span>${cnt}</span></button>`).join('')}
              </div>
            </div>
          ` : ''}
        </div>

        <p class="tv-count">총 ${filtered.length}건${p && hereCount ? ` · ${p.flag} ${esc(p.name)} 관련 ${hereCount}건 우선 표시` : ''}</p>
        ${filtered.length
          ? `<div class="tv-card-grid">${shown.map((e) => {
            const b = payBadge(e);
            return renderEventCard(e, { badge: b.text, badgeTone: b.tone });
          }).join('')}</div>
             ${filtered.length > PAGE_N ? `<button type="button" class="tv-more" data-toggle="payMore">${ui.payMore ? '접기' : `${filtered.length - PAGE_N}건 더 보기`}</button>` : ''}`
          : `<div class="tv-empty-box">
              <strong>현재 진행 중인 ${ui.payChannel !== '전체' ? esc(ui.payChannel) : ''} 해외결제 이벤트가 없어요</strong>
              <p>다른 결제수단이나 전체 필터를 선택해 진행 중인 카드사 해외결제 혜택을 확인해 보세요.</p>
              <button type="button" class="tv-btn" data-reset-pay="1" style="margin-top:12px;">전체 이벤트 보기</button>
            </div>`}
        ${renderStepFooter(6)}`;

      loadBestCards().then((rows) => {
        const box = $('step6-best');
        if (!box) return;
        if (!rows.length) { box.innerHTML = ''; return; }
        box.innerHTML = `
          <div class="tv-best-head">
            <h3>해외 결제 혜택 높은 카드</h3>
            <a class="tv-best-more" href="../paymorevent/#cards">카드 DB 전체 보기</a>
          </div>
          <ul class="tv-best-list" role="list">
            ${rows.map((r) => `
              <li>
                <a href="../paymorevent/cards/${encodeURIComponent(r.id)}/">
                  <span class="tv-best-name">${esc(r.name)}<small>${esc(r.issuer)}</small></span>
                  <span class="tv-best-rate">${r.rate}%</span>
                  <span class="tv-best-cap">${esc(String(r.cap).slice(0, 18) || '한도 확인')}</span>
                </a>
              </li>`).join('')}
          </ul>`;
      });
    }

    const renderDynamicSteps = () => {
      renderStep0();
      renderSelectedPill();
      renderStep2();
      renderStep3();
      renderStep4();
      renderStep5();
      renderStep6();
    };

    const refreshMap = () => {
      if (curStep !== 1) return;
      const w = box.clientWidth;
      if (w > 0) {
        cancelAnimationFrame(anim);
        setVB(target(region));
      }
    };

    const showStep = (n, opts = {}) => {
      const targetStep = Math.max(0, Math.min(6, Number(n) || 0));
      if (opts.markPrevDone && curStep !== targetStep) {
        if (curStep === 0 ? !!sel : (curStep !== 1 || !!sel)) doneSteps.add(curStep);
        saveDone();
      }
      curStep = targetStep;
      store.set(STEP_KEY, String(curStep));

      const panels = document.querySelectorAll('#tv-step-panels > .tv-step-card');
      for (const sec of panels) {
        sec.hidden = Number(sec.dataset.step) !== curStep;
      }

      if (opts.syncHash !== false) {
        const nextHash = `#step-${curStep}`;
        if (location.hash !== nextHash) {
          if (opts.push) history.pushState(null, '', nextHash);
          else history.replaceState(null, '', nextHash);
        }
      }

      renderStepNav();
      renderSelectedPill();
      if (curStep === 1) {
        requestAnimationFrame(refreshMap);
      }
      if (opts.scrollTop) {
        window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
    };

    // 여행지 선택
    const selectPlace = (id, keepRegion) => {
      if (!byId[id]) return;
      sel = id;
      store.set(PLACE_KEY, id);
      doneSteps.add(1);
      saveDone();
      if (!keepRegion && region !== 'all' && byId[id].region !== region) {
        region = byId[id].region;
        regionTabs(); chipsRow(); renderMonthsTable(); zoomTo(region);
      }
      renderStep1Summary();
      renderStepNav();
      renderDynamicSteps();
    };
    const setRegion = (rid) => {
      region = rid;
      regionTabs(); chipsRow(); renderMonthsTable(); zoomTo(rid); renderStep1Summary();
    };

    // 이벤트 연결
    svg.addEventListener('click', (e) => { const g = e.target.closest('.tv-pin'); if (g) selectPlace(g.dataset.id, true); });
    svg.addEventListener('keydown', (e) => { const g = e.target.closest('.tv-pin'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); selectPlace(g.dataset.id, true); } });
    $('regions').addEventListener('click', (e) => { const b = e.target.closest('button[data-id]'); if (b) setRegion(b.dataset.id); });
    $('chips').addEventListener('click', (e) => { const b = e.target.closest('button[data-id]'); if (b) selectPlace(b.dataset.id, true); });
    $('months').addEventListener('click', (e) => {
      const b = e.target.closest('[data-id]');
      if (!b) return;
      selectPlace(b.dataset.id, true);
      if (innerWidth <= 720) $('detail').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    $('stepnav').addEventListener('click', (e) => {
      const b = e.target.closest('[data-step-btn]');
      if (b) showStep(Number(b.dataset.stepBtn), { push: true });
    });

    $('sel-pill').addEventListener('click', (e) => {
      const b = e.target.closest('[data-go-step]');
      if (b) showStep(Number(b.dataset.goStep), { push: true, scrollTop: true });
    });

    $('step-panels').addEventListener('click', (e) => {
      const go = e.target.closest('[data-go-step]');
      if (go) { showStep(Number(go.dataset.goStep), { push: true, scrollTop: true }); return; }

      const nxt = e.target.closest('[data-next-step]');
      if (nxt) { showStep(Number(nxt.dataset.nextStep), { push: true, markPrevDone: true, scrollTop: true }); return; }

      const fin = e.target.closest('[data-finish-flow]');
      if (fin) {
        if (doneSteps.has(6)) { showStep(1, { push: true, scrollTop: true }); return; }
        doneSteps.add(6); saveDone(); renderStepNav(); renderStep6(); return;
      }

      const hc = e.target.closest('[data-hchain]');
      if (hc) { ui.hotelChain = hc.dataset.hchain; renderStep3(); return; }

      const ls = e.target.closest('[data-lscope]');
      if (ls) {
        ui.loungeScope = ls.dataset.lscope;
        ui.loungeMore = false;
        [...$('step4-body').querySelectorAll('[data-lscope]')].forEach((b) => b.setAttribute('aria-pressed', String(b === ls)));
        const sb = $('step4-search');
        if (sb) sb.innerHTML = renderLoungeSearchResults();
        return;
      }

      const df = e.target.closest('[data-dftab]');
      if (df) { ui.dfTab = df.dataset.dftab; renderStep5(); return; }

      const pch = e.target.closest('[data-pch]');
      if (pch) { ui.payChannel = pch.dataset.pch; ui.payIssuer = '전체'; ui.payMore = false; renderStep6(); return; }

      const piss = e.target.closest('[data-piss]');
      if (piss) { ui.payIssuer = piss.dataset.piss; ui.payMore = false; renderStep6(); return; }

      if (e.target.closest('[data-reset-pay]')) { ui.payChannel = '전체'; ui.payIssuer = '전체'; ui.payMore = false; renderStep6(); return; }

      const tog = e.target.closest('[data-toggle]');
      if (tog) {
        const key = tog.dataset.toggle;
        ui[key] = !ui[key];
        if (key === 'hotelMore') renderStep3();
        else if (key === 'loungeMore') { const sb = $('step4-search'); if (sb) sb.innerHTML = renderLoungeSearchResults(); }
        else if (key === 'payMore') renderStep6();
      }
    });

    // 날짜 입력(2단계) & 라운지 카드 검색(4단계)
    let searchTimer;
    $('step-panels').addEventListener('input', (e) => {
      if (e.target.id === 'tv-step4-q') {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          ui.loungeQuery = e.target.value.trim();
          const sb = $('step4-search');
          if (sb) sb.innerHTML = renderLoungeSearchResults();
        }, 100);
      }
    });
    $('step-panels').addEventListener('change', (e) => {
      if (e.target.id === 'tv-dep-date' || e.target.id === 'tv-ret-date') {
        const depEl = document.getElementById('tv-dep-date');
        const retEl = document.getElementById('tv-ret-date');
        if (depEl && depEl.value) ui.depDate = depEl.value;
        if (retEl && retEl.value) ui.retDate = retEl.value;
        if (ui.retDate < ui.depDate) {
          ui.retDate = addDays(ui.depDate, 4);
          if (retEl) retEl.value = ui.retDate;
        }
        if (retEl) retEl.min = ui.depDate;
        const fl = buildFlightLinks(sel ? byId[sel] : null);
        const gEl = document.getElementById('tv-fl-google');
        const nEl = document.getElementById('tv-fl-naver');
        if (gEl) gEl.href = fl.google;
        if (nEl) nEl.href = fl.naver;
      }
    });

    // 다른 탭에서 보유 카드가 갱신되면 4단계 즉시 반영
    window.addEventListener('storage', (e) => {
      if (e.key === 'mrstocks.cc' || e.key === 'mrcards.mine') renderStep4();
    });

    // 딥링크(#step-1~#step-6 및 기존 #JP 호환)
    window.addEventListener('hashchange', () => {
      const h = parseHash();
      if (h.place) {
        selectPlace(h.place, false);
        showStep(1, { syncHash: false });
      } else if (h.step && h.step !== curStep) {
        showStep(h.step, { syncHash: false });
      }
    });

    let lastW = 0;
    new ResizeObserver(() => {
      const w = box.clientWidth;
      if (w > 0 && w !== lastW) { lastW = w; cancelAnimationFrame(anim); setVB(target(region)); }
    }).observe(box);

    const footBits = [`요금 ${ymd(pdata.checked)} 참고 시세`, `입국 조건 <a href="https://www.0404.go.kr/" target="_blank" rel="noopener noreferrer">외교부 해외안전여행 ↗</a>`, '지도 Natural Earth'];
    if (prep?.built) footBits.push(`여행준비 ${ymd(prep.built)} 기준`);
    if (payRes?.built) footBits.push(`결제 이벤트 ${ymd(payRes.built)} 기준`);
    $('foot').innerHTML = footBits.join(' · ');

    // 초기 렌더
    regionTabs(); chipsRow(); renderMonthsTable();
    zoomTo(region, true);
    renderStep1Summary();
    renderDynamicSteps();
    showStep(curStep, { syncHash: !initHash.place });
  }

  // ======================= 여행준비 (travel/prep.html 기존 유지) =======================
  // 1 항공권 → 2 호텔 → 3 이동수단 → 4 면세점 → 5 라운지 순서로, 각 칸은 카드사 이벤트 + 카드/공식 사이트
  async function prepPage() {
    const d = await MS.getJSON('prep.json');
    for (const v of Object.values(d)) if (v && typeof v === 'object') for (const k of ['events', 'chains']) if (Array.isArray(v[k])) v[k] = v[k].filter(isLive);
    const lrank = (c) => (c.domestic && c.overseas ? 0 : c.overseas ? 1 : 2) * 2 + (c.arrival ? 0 : 1);
    d.lounge.cards.sort((a, b) => lrank(a) - lrank(b) || (a.fee ?? 1e9) - (b.fee ?? 1e9) || a.name.localeCompare(b.name, 'ko'));
    const STEPS = [['air', '항공권'], ['hotel', '호텔 예약'], ['move', '공항 이동'], ['dutyfree', '면세점'], ['lounge', '공항 라운지']];
    $('steps').innerHTML = STEPS.map(([id, label], i) => `<a href="#prep-${id}"><b>${i + 1}</b>${label}</a>`).join('');
    const open = {};
    const evRows = (key, list, intl = true) => {
      if (!list.length) return '<div class="wl-rows"><p class="wl-empty">진행 중인 이벤트가 없어요.</p></div>';
      const shown = open[key] ? list : list.slice(0, 3);
      return `<div class="wl-rows">${shown.map((e) => { const internal = intl && !e.vendor; return `<article class="wl-row tv-ev">
          ${e.issuer ? issuerTile(e.issuer) : chainTile(e.brand)}
          <div class="tv-ev-body">
            <a class="tv-ev-title" href="${internal ? `../paymorevent/events/${encodeURIComponent(e.id)}/` : esc(e.url)}"${internal ? '' : ' target="_blank" rel="noopener"'}>${esc(e.title)}</a>
            ${evMeta(e.issuer || e.brand, !internal && e.text)}
          </div>
          ${evSide(e)}
        </article>`; }).join('')}</div>${list.length > 3 ? `<button type="button" class="tv-more" data-more="${key}">${open[key] ? '접기' : `${list.length - 3}건 더 보기`}</button>` : ''}`;
    };
    const links = (list) => `<div class="tv-links">${list.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.name)} ↗</a>`).join('')}</div>`;
    const cardLink = (c) => c.id ? `<a href="../paymorevent/cards/${encodeURIComponent(c.id)}/">${esc(c.name)}</a>` : `<b>${esc(c.name)}</b>`;
    const cardTable = (key, head, list, cells) => {
      if (!list.length) return '';
      const shown = open[key] ? list : list.slice(0, 5);
      return `<div class="tv-tbox"><table class="tv-t"><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead>
        <tbody>${shown.map((c) => `<tr><th scope="row">${issuerTile(c.issuer)}<span>${cardLink(c)}<small>${esc(c.issuer)}${c.type ? ' · ' + c.type : ''}</small></span></th>${cells(c)}</tr>`).join('')}</tbody></table></div>
        ${list.length > 5 ? `<button type="button" class="tv-more" data-more="${key}">${open[key] ? '접기' : `${list.length - 5}종 더 보기`}</button>` : ''}`;
    };
    let vq = '', vap = 'all';
    const AIRPORTS = ['인천', '김포', '김해', '청주', '제주', '대구'];
    const valets = d.move.valet.map((c) => (c.terms ? c : { ...c, prog: '', terms: [{ kind: 'valet', what: c.title || '', airports: [], spend: '', times: '' }] }));
    const vaps = AIRPORTS.filter((a) => valets.some((c) => c.terms.some((t) => t.airports.includes(a))));
    const valetList = () => {
      const terms = syn(vq);
      return valets.filter((c) => (!terms || syn(c.name + c.issuer + (c.prog || '')).includes(terms))
        && (vap === 'all' || c.terms.some((t) => t.airports.includes(vap))));
    };
    const valetCell = (c) => {
      const aps = AIRPORTS.filter((a) => c.terms.some((t) => t.airports.includes(a)));
      const many = new Set(c.terms.map((t) => t.airports.join('·'))).size > 1;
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
      const shown = vq || open.valet ? list : list.slice(0, 5);
      if (!list.length) return '<div class="wl-rows"><p class="wl-empty">조건에 맞는 카드를 찾지 못했어요. 카드 이름을 줄여서 검색해 보세요.</p></div>';
      return `<p class="tv-count">${list.length}종${vq ? ` · '${esc(vq)}'` : ''}${vap !== 'all' ? ` · ${vap}공항` : ''}</p>
        <div class="tv-tbox"><table class="tv-t tv-valet"><thead><tr><th scope="col">카드</th><th scope="col">공항 · 조건</th></tr></thead>
        <tbody>${shown.map((c) => `<tr><th scope="row">${issuerTile(c.issuer)}<span>${cardLink(c)}<small>${esc(c.issuer)}${c.prog ? ' · ' + esc(c.prog) : ''}</small></span></th>${valetCell(c)}</tr>`).join('')}</tbody></table></div>
        ${!vq && list.length > 5 ? `<button type="button" class="tv-more" data-more="valet">${open.valet ? '접기' : `${list.length - 5}종 더 보기`}</button>` : ''}`;
    };
    let lq = '', lscope = 'all';
    const loungeList = () => {
      const terms = syn(lq);
      return d.lounge.cards.filter((c) => (!terms || syn(c.name + c.issuer + c.items.map((i) => i.title).join('')).includes(terms))
        && (lscope === 'all' || (lscope === 'overseas' ? c.overseas : c.domestic)));
    };
    const loungeBody = () => {
      const list = loungeList();
      const shown = lq || open.lounge ? list : list.slice(0, 5);
      return `<p class="tv-count">${list.length}종${lq ? ` · '${esc(lq)}'` : ''}</p>` + (list.length ? `<div class="wl-rows">${shown.map((c) => `<article class="wl-row tv-lounge">
          ${issuerTile(c.issuer)}
          <div class="tv-ev-body">
            <span class="tv-ev-title">${cardLink(c)}</span>
            <div class="tv-tags"><span class="iss">${esc(c.issuer)}${c.type ? ' · ' + c.type : ''}</span>${c.domestic ? '<span class="k">국내 공항</span>' : ''}${c.overseas ? '<span class="k">해외 공항</span>' : ''}${c.arrival ? '<span class="k">입국</span>' : ''}</div>
            <ul class="tv-lines">${c.items.slice(0, 1).map((i) => `<li><b>${esc(i.title)}</b> ${esc(i.text)}</li>`).join('')}</ul>
          </div>
        </article>`).join('')}</div>${!lq && list.length > 5 ? `<button type="button" class="tv-more" data-more="lounge">${open.lounge ? '접기' : `${list.length - 5}종 더 보기`}</button>` : ''}`
        : '<div class="wl-rows"><p class="wl-empty">라운지 혜택이 있는 카드를 찾지 못했어요. 카드 이름을 줄여서 검색해 보세요.</p></div>');
    };
    const sec = (i, id, title, body) => `<section class="tv-prep" id="prep-${id}"><h2><b>${i}</b>${title}</h2>${body}</section>`;

    function render() {
      $('prep').innerHTML =
        sec(1, 'air', '항공권 예매',
          `<h3>카드사 항공권 이벤트 <small>${d.air.events.length}</small></h3>${evRows('air', d.air.events)}
           <h3>항공사 공식 사이트</h3>${links(d.air.links)}`) +
        sec(2, 'hotel', '호텔 예약',
          `<h3>호텔 체인 프로모션 <small>${d.hotel.chains.length}</small></h3>${evRows('chains', d.hotel.chains, false)}
           <p class="tv-more-link"><a href="../hotels/events.html">호텔이벤트 전체 →</a></p>
           <h3>카드사 숙박 이벤트 <small>${d.hotel.events.length}</small></h3>${evRows('hotel', d.hotel.events)}`) +
        sec(3, 'move', '공항 이동',
          `<h3>택시·렌터카·주차 이벤트 <small>${d.move.events.length}</small></h3>${evRows('move', d.move.events)}
           <h3>발레파킹·주차 할인 카드 <small>${valets.length}</small></h3>
           <label class="tv-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
             <input id="tv-vq" type="search" placeholder="내 카드 이름 (예: 더베스트, 플래티넘)" autocomplete="off" aria-label="카드 이름으로 공항 발레파킹 찾기" value="${esc(vq)}"></label>
           ${vaps.length > 1 ? `<div class="tv-filters"><div class="tv-frow"><span class="tv-flabel" aria-hidden="true">공항</span><div class="tv-chiprow" role="group" aria-label="공항">
             ${[['all', '전체'], ...vaps.map((a) => [a, a])].map(([v, l]) => `<button type="button" class="tv-chip" data-vap="${v}" aria-pressed="${v === vap}">${l}${v === 'all' ? '' : `<span>${valets.filter((c) => c.terms.some((t) => t.airports.includes(v))).length}</span>`}</button>`).join('')}</div></div></div>` : ''}
           <div id="tv-vbody">${valetBody()}</div>`) +
        sec(4, 'dutyfree', '면세점',
          `<h3>면세점 결제 이벤트 <small>${d.dutyfree.events.length}</small></h3>${evRows('dutyfree', d.dutyfree.events)}
           <h3>면세점 할인 카드 <small>${d.dutyfree.cards.length}</small></h3>
           ${cardTable('dfcards', ['카드', '혜택', '할인'], d.dutyfree.cards, (c) => `<td>${esc(c.title)}</td><td class="num">${esc(c.rate || '–')}</td>`)}
           <h3>면세점 공식 사이트</h3>${links(d.dutyfree.links)}`) +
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
    $('foot').textContent = `카드사·호텔 공식 안내 ${ymd(d.built)} 기준`;
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }

  const run = { places: placesPage, prep: prepPage }[page];
  if (run) run().catch((err) => {
    console.error(err);
    const box = $('map') || $('prep');
    if (box) box.innerHTML = '<div class="wl-rows"><p class="wl-empty">불러오지 못했습니다. 새로고침해 주세요.</p></div>';
  });
})();
