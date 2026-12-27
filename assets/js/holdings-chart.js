// 관심종목 '개별종목 차트모드' — 내가 고른 종목의 줍줍차트(음영 + 라인)와 LV 1~10 단계
// 데이터: data/ungjup/holdings/<symbol>.json (배포 때 tools/ungjup/build.py가 만듦)
(() => {
  const $ = (id) => document.getElementById(id);
  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const SRC = "data/ungjup/holdings/";
  const getJSON = (url) => window.MS.getJSON(url);
  const SET_KEY = "mrstocks.chartmode.v1";
  const LIST_KEY = "mrstocks.watchlist.v1"; // 관심종목 화면과 같은 저장값
  const norm = (s) => String(s || "").toLowerCase().replace(/[\s.\-·]/g, "");
  const slug = (symbol) => symbol.replace(/\./g, "_").replace(/-/g, "_");
  const LEVEL = (lv) => (lv == null ? null : lv >= 900 ? 10 : Math.min(9, Math.ceil(lv / 100)));
  const BAND = (level) => (level >= 8 ? "h" : level >= 4 ? "m" : "l");
  const MKT = (symbol) => (/\.K[QS]$/.test(symbol) ? "kr" : "us");
  // 다크 모드인지: 배경색 밝기로 판단(테마 토큰이 바뀌어도 따라감)
  const isDark = () => {
    const m = /rgb\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)/.exec(css("--color-bg")) || [];
    return m.length ? (+m[1] * 0.299 + +m[2] * 0.587 + +m[3] * 0.114) < 120 : false;
  };

  const state = {
    on: false, items: [], avail: new Map(), cur: null, range: 1, interval: "d", mode: "line",
    pack: null, cache: new Map(), view: null, loading: 0,
  };

  const store = () => { try { return JSON.parse(localStorage.getItem(SET_KEY)) || {}; } catch (e) { return {}; } };
  const saveStore = () => {
    try { localStorage.setItem(SET_KEY, JSON.stringify({ on: state.on, symbol: state.cur, range: state.range, interval: state.interval, mode: state.mode })); } catch (e) {}
  };

  // ---------- 종목 목록 (관심종목 화면과 같은 저장값을 읽어 같은 순서로) ----------
  const readList = () => { try { return JSON.parse(localStorage.getItem(LIST_KEY)) || {}; } catch (e) { return {}; } };

  async function loadItems() {
    const base = await getJSON("data/watchlist.json");
    const saved = readList();
    const added = Array.isArray(saved.added) ? saved.added : [];
    const hidden = Array.isArray(saved.hidden) ? saved.hidden : [];
    const defaults = new Set(base.groups.flatMap((g) => g.items.map((i) => i.symbol)));
    const seen = new Set();
    const out = [];
    for (const g of base.groups) {
      const extra = added.filter((i) => i && i.symbol && !defaults.has(i.symbol) && MKT(i.symbol) === g.id);
      for (const item of [...g.items, ...extra]) {
        if (hidden.includes(item.symbol) || seen.has(item.symbol)) continue;
        seen.add(item.symbol);
        out.push({ symbol: item.symbol, name: item.name || item.symbol, group: g.id });
      }
    }
    state.items = out;
  }

  // 배포 중간 몇 분 동안은 차트 파일(index.json)이 아직 없을 수 있어, 그때는 30초마다(최대 10번) 다시 받아 그립니다.
  let indexTries = 0;
  async function loadIndex() {
    try {
      const idx = await getJSON(SRC + "index.json");
      const extra = await getJSON(SRC + "universe.json").catch(() => ({items: []}));
      state.avail = new Map((extra.items || []).map((it) => [it.symbol, it]));
      for (const it of idx.items || []) {
        if (!state.avail.has(it.symbol) || it.date >= state.avail.get(it.symbol).date) state.avail.set(it.symbol, it);
      }
    } catch (e) {
      state.avail = new Map();
      if (indexTries++ < 10) setTimeout(retryIndex, 30000);
    }
  }
  async function retryIndex() {
    try {
      const idx = await fetch(SRC + "index.json?t=" + Date.now(), { cache: "no-store" }).then((r) => {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      });
      const extra = await getJSON(SRC + "universe.json").catch(() => ({items: []}));
      state.avail = new Map((extra.items || []).map((it) => [it.symbol, it]));
      for (const it of idx.items || []) {
        if (!state.avail.has(it.symbol) || it.date >= state.avail.get(it.symbol).date) state.avail.set(it.symbol, it);
      }
      state.cache.clear();
      if (state.on && state.cur) { state.pack = null; await select(state.cur); } else renderHead();
    } catch (e) {
      if (indexTries++ < 10) setTimeout(retryIndex, 30000);
    }
  }

  async function loadPack(symbol) {
    if (state.cache.has(symbol)) return state.cache.get(symbol);
    const info = state.avail.get(symbol);
    const pack = await getJSON(SRC + (info ? info.id : slug(symbol)) + ".json");
    state.cache.set(symbol, pack);
    return pack;
  }

  // ---------- 화면 ----------
  const fmtPrice = (v, unit) => {
    if (!Number.isFinite(v)) return "—";
    return unit === "₩"
      ? v.toLocaleString("ko-KR", { maximumFractionDigits: v >= 1000 ? 0 : 2 }) + "원"
      : "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };
  const dirOf = (v) => (v > 0 ? "up" : v < 0 ? "down" : "flat");

  function renderHead() {
    const item = state.items.find((i) => i.symbol === state.cur);
    const pack = state.pack;
    const meta = pack ? pack.meta : state.avail.get(state.cur) || {};
    const level = LEVEL(meta.lv);
    $("cm-name").textContent = item ? item.name : meta.name || "—";
    $("cm-sym").textContent = state.cur ? state.cur.replace(/\.K[QS]$/, "") : "";
    $("cm-name").title = item ? item.name : "";
    $("cm-lvn").textContent = level == null ? "–" : level;
    $("cm-lvbox").dataset.band = level == null ? "l" : BAND(level);
    $("cm-lv-detail").textContent = (meta.lv == null ? "LV —" : "LV " + meta.lv) + (meta.zone == null ? "" : " · 음영 " + ["없음","관심","줍줍"][meta.zone]);
    $("cm-lvbox").setAttribute("aria-label", level == null ? "줍줍LV 정보 없음" : `줍줍LV ${level}단계 / 10`);
    $("cm-price").textContent = fmtPrice(meta.close, meta.unit);
    const chg = $("cm-chg");
    // 색과 함께 ▲▼ 기호, 화면 읽기에는 '상승/하락/보합'
    const c = meta.change;
    chg.innerHTML = Number.isFinite(c)
      ? `<span class="sr-only">${c > 0 ? "상승" : c < 0 ? "하락" : "보합"} </span><span aria-hidden="true">${c > 0 ? "▲" : c < 0 ? "▼" : ""}</span>${(Math.abs(c) * 100).toFixed(2)}%`
      : "";
    chg.className = "cm-chg " + dirOf(meta.change);
    const expectedDate = state.avail.get(state.cur)?.expectedDate || meta.expectedDate;
    $("cm-date").textContent = meta.date ? meta.date.slice(5).replace("-", ".") + " 종가" + (expectedDate && meta.date < expectedDate ? " · 최신 종가 대기" : "") : "";
    $("cm-zone").hidden = !(meta.lv != null && meta.lv >= 900);
    renderMeter(level);
    $("cm-plot").setAttribute("aria-label",
      `${item ? item.name : ""} 줍줍차트. 현재 줍줍LV ${level == null ? "정보 없음" : level + "단계"}` +
      (meta.lv >= 900 ? ", 줍줍권" : ""));
  }

  // LV 1~10: 10칸 눈금이 있는 얇은 막대를 현재 단계까지 채운다
  function renderMeter(level) {
    const box = $("cm-meter");
    if (!box.dataset.built) {
      box.innerHTML = '<b></b>' + Array.from({ length: 9 }, (_, i) => `<i style="left:${(i + 1) * 10}%"></i>`).join("");
      box.dataset.built = "1";
    }
    box.querySelector("b").style.width = level == null ? "0" : level * 10 + "%";
    box.setAttribute("aria-label", level == null ? "줍줍LV 정보 없음" : `줍줍LV ${level} / 10`);
  }

  // ---------- 차트 ----------
  const plot = $("cm-plot"), canvas = $("cm-canvas"), overlay = $("cm-overlay");

  function niceTicks(lo, hi, count) {
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [];
    if (!(hi > lo)) { const pad = Math.abs(lo) * 0.01 || 1; lo -= pad; hi += pad; }
    const span = hi - lo;
    const mag = Math.pow(10, Math.floor(Math.log10(span)));
    let step = 10 * mag;
    for (const m of [0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5, 10]) { // 눈금이 count개 이하가 되는 가장 촘촘한 간격
      const s2 = m * mag;
      const n = Math.floor((hi - Math.ceil(lo / s2) * s2) / s2) + 1;
      if (n >= 2 && n <= count) { step = s2; break; }
    }
    const out = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(v);
    return out;
  }

  function visibleStart(R, range) {
    const n = R.d.length;
    if (!range) return 0;
    const last = new Date(R.d[n - 1] + "T00:00:00Z");
    last.setUTCDate(last.getUTCDate() - Math.round(range * 365));
    const cut = last.toISOString().slice(0, 10);
    let i = 0;
    while (i < n - 2 && R.d[i] < cut) i++;
    return i;
  }

  function draw() {
    const pack = state.pack;
    const empty = $("cm-empty");
    empty.hidden = !!pack;
    canvas.style.visibility = pack ? "visible" : "hidden";
    if (!pack) {
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      overlay.getContext("2d").clearRect(0, 0, overlay.width, overlay.height);
      empty.textContent = "이 종목은 차트 데이터를 준비 중이에요.";
      $("cm-candle-note").hidden = true;
      return;
    }
    const R = MSOHLC.aggregate(pack.rows, state.interval), n = R.d.length;
    const W = plot.clientWidth, H = plot.clientHeight;
    if (!W || !H) return;
    const dpr = window.devicePixelRatio || 1;
    [canvas, overlay].forEach((c) => { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const narrow = W < 520;
    const dark = isDark();
    const start = visibleStart(R, state.range);
    const cnt = n - start;
    const observed = state.mode === "candle" ? MSOHLC.count(R,start) : 0;
    const candle = state.mode === "candle" && observed > 0;
    const note = $("cm-candle-note");
    note.hidden = state.mode !== "candle" || observed === cnt;
    note.textContent = observed ? "봉 데이터 미확인 구간은 비워 표시" : "봉 데이터 미확인 · 종가선 표시";
    const priceLegend=$("cm-leg").firstElementChild;
    priceLegend.innerHTML = candle ? '<i style="--c:var(--color-up)"></i>양봉 <i style="--c:var(--color-down)"></i>음봉' : '<i style="--c:var(--chart-price)"></i>종가';
    // 그래프가 칸을 꽉 채우게: 좌우 여백 없이, 눈금 글자는 그래프 안쪽 오른쪽 끝에 (HJ 2026-12-13 "꽉 채워줘라 그래프들")
    const padT = 8, padB = 18, gap = 20;
    const x0 = 0, x1 = W - 4;
    const tags = [];
    const tag = (txt, y, color) => tags.push([String(txt), y, color]);
    const lvH = Math.max(58, Math.round((H - padT - padB - gap) * 0.24));
    const pH = H - padT - padB - gap - lvH;
    const ly0 = padT + pH + gap;
    const xAt = (i) => x0 + ((i - start) / Math.max(1, cnt - 1)) * (x1 - x0);

    let lo = Infinity, hi = -Infinity;
    for (let i = start; i < n; i++) {
      for (const k of ["c", "s200", "uj", ...(candle ? ["h","l"] : [])]) {
        const v = R[k]?.[i];
        if (v != null && v > 0) { if (v < lo) lo = v; if (v > hi) hi = v; }
      }
    }
    if (!Number.isFinite(lo)) return;
    const padv = (hi - lo) * 0.08 || hi * 0.01;
    const yP = (v) => padT + (1 - (v - (lo - padv)) / ((hi + padv) - (lo - padv))) * pH;
    const yL = (v) => ly0 + (1 - v / 1000) * lvH;

    // 1) 줍줍 음영 (관심 = 옅게, 줍줍 구간 = 진하게 + 아래쪽 띠)
    const stepX = (x1 - x0) / Math.max(1, cnt - 1);
    const gapDays = Math.max(2, Math.round(stepX * 4)); // 화면에서 4px 안쪽 빈틈은 이어 붙인다
    const pink = css("--chart-zone-strip");
    // 위는 옅고 아래로 갈수록 진해지는 음영 — 패널을 통째로 칠한 사각형처럼 보이지 않게
    const zoneGrad = ctx.createLinearGradient(0, padT, 0, padT + pH);
    zoneGrad.addColorStop(0, "rgba(0,0,0,0)");
    zoneGrad.addColorStop(0.35, "rgba(0,0,0,0)");
    zoneGrad.addColorStop(1, pink);
    let run = start;
    for (let i = start + 1; i <= n; i++) {
      if (i < n && R.z[i] !== R.z[run]) {
        let j = i;
        while (j < n && !R.z[j] && j - i < gapDays) j++;
        if (j < n && R.z[j] === R.z[run]) { i = j - 1; continue; }
      }
      if (i === n || R.z[i] !== R.z[run]) {
        const z = R.z[run];
        if (z) {
          const a = Math.max(x0, xAt(run) - stepX / 2), b = Math.min(x1, xAt(i - 1) + stepX / 2);
          const w = Math.max(3, b - a);
          // 관심·줍줍 구간은 같은 톤으로 옅게, 줍줍 구간은 아래 6px 띠로만 진하게
          ctx.fillStyle = zoneGrad;
          ctx.globalAlpha = dark ? 0.16 : 0.12;
          ctx.fillRect(a, padT, w, pH);
          ctx.fillStyle = pink;
          if (z === 2) {
            ctx.globalAlpha = 1;
            ctx.fillRect(a, padT + pH - 6, w, 6);
          }
          ctx.globalAlpha = 1;
        }
        run = i;
      }
    }

    // 2) 가격 눈금·격자

    ctx.font = `${narrow ? 10 : 11}px system-ui, sans-serif`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    const numLabel = (v) => {
      if (Math.abs(v) >= 10000) {
        const m = v / 10000;
        return (Number.isInteger(m) ? m : m.toFixed(1)) + "만";
      }
      return Math.abs(v) >= 1000 ? Math.round(v).toLocaleString("ko-KR") : String(+v.toFixed(v < 10 ? 2 : 0));
    };
    const ticks = niceTicks(lo - padv, hi + padv, narrow ? 3 : 4);
    ticks.forEach((v) => {
      const y = yP(v);
      ctx.strokeStyle = css("--chart-grid");
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x0, y + 0.5); ctx.lineTo(x1, y + 0.5); ctx.stroke();
      ctx.fillStyle = css("--chart-axis");
      if (y > padT + 12) tag(numLabel(v), y, css("--chart-axis"));
    });

    // LV 눈금: 100 단위 10칸(옅은 선) + 1·5·10은 칸 가운데
    for (let lv = 100; lv <= 900; lv += 100) {
      ctx.globalAlpha = 0.45;
      ctx.strokeStyle = css("--chart-grid");
      ctx.beginPath(); ctx.moveTo(x0, yL(lv) + 0.5); ctx.lineTo(x1, yL(lv) + 0.5); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    [[50, "1"], [450, "5"], [950, "10"]].forEach(([v, label]) => {
      tag(label, yL(v) + 6, v === 950 ? css("--lv-high") : css("--chart-axis"));
    });

    // 3) 가로축 날짜
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    const spanDays = (new Date(R.d[n - 1]) - new Date(R.d[start])) / 864e5;
    const maxLabels = narrow ? 4 : 6;
    const every = Math.max(1, Math.ceil(cnt / maxLabels));
    let lastX = -Infinity;
    for (let i = start; i < n; i++) {
      const m = +R.d[i].slice(5, 7);
      if (spanDays > 800 ? m !== 1 : (i - start) % every !== 0) continue;
      const x = xAt(i);
      if (x < x0 + 16 || x > x1 - 16) continue;
      if (x - lastX < (narrow ? 52 : 64)) continue;
      lastX = x;
      ctx.strokeStyle = css("--chart-grid");
      ctx.beginPath(); ctx.moveTo(x + 0.5, padT); ctx.lineTo(x + 0.5, ly0 + lvH); ctx.stroke();
      ctx.fillStyle = css("--chart-axis");
      ctx.fillText(spanDays > 800 ? `'${R.d[i].slice(2, 4)}` : `${m}월`, x, ly0 + lvH + 5);
    }

    // 4) 선
    // 화면 폭보다 점이 많으면 건너뛰어 그린다(3년·모바일에서 선이 뭉개지지 않게)
    const stride = Math.max(1, Math.ceil(cnt / (W * 0.9)));
    const line = (arr, yf, color, w, dash, maxJump) => {
      ctx.strokeStyle = color; ctx.lineWidth = w; ctx.setLineDash(dash || []);
      ctx.lineJoin = "round"; ctx.lineCap = "round";
      ctx.beginPath();
      let pen = false, prev = null;
      for (let i = start; i < n; i += i === start || i + stride >= n ? 1 : stride) {
        const v = arr[i];
        if (v == null) { pen = false; prev = null; continue; }
        if (maxJump && prev != null && Math.abs(v - prev) > maxJump) pen = false; // 값이 뚝 끊기면 선을 끊는다
        const x = xAt(i), y = yf(v);
        pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        pen = true; prev = v;
      }
      ctx.stroke(); ctx.setLineDash([]);
    };
    const thin = cnt > 400;
    // 줍줍라인에서 200일선과 사실상 같은 구간은 비워 두 선이 겹쳐 보이지 않게
    const ujOnly = R.uj.map((v, i) => (v == null || (R.s200[i] != null && Math.abs(v - R.s200[i]) <= Math.abs(R.s200[i]) * 0.006)) ? null : v);
    line(ujOnly, yP, css("--chart-uj"), 1.2, [4, 3], Math.abs(hi - lo) * 0.12);
    line(R.s200, yP, css("--chart-s200"), 1.5);
    if(candle) MSOHLC.draw(ctx,R,start,xAt,yP,css("--color-up"),css("--color-down"),css("--chart-price"));
    else line(R.c, yP, css("--chart-price"), narrow ? 1.25 : thin ? 1.4 : 1.7);

    // 현재 종가 점
    const lastV = R.c[n - 1];
    if (!candle && lastV != null) {
      ctx.fillStyle = css("--chart-price");
      ctx.beginPath(); ctx.arc(xAt(n - 1), yP(lastV), 2.6, 0, Math.PI * 2); ctx.fill();
    }

    // 5) LV 패널: 그라데이션 면 + 라인
    const grad = ctx.createLinearGradient(0, yL(1), 0, yL(1000));
    grad.addColorStop(0, css("--lv-low"));
    grad.addColorStop(0.5, css("--lv-mid"));
    grad.addColorStop(0.9, css("--lv-high"));
    grad.addColorStop(1, css("--lv-high"));
    ctx.beginPath();
    let open = false, firstX = 0, lastXp = 0;
    for (let i = start; i < n; i += i === start || i + stride >= n ? 1 : stride) {
      const v = R.lv[i];
      if (v == null) continue;
      const x = xAt(i), y = yL(v);
      if (!open) { ctx.moveTo(x, yL(1)); firstX = x; open = true; }
      ctx.lineTo(x, y); lastXp = x;
    }
    if (open) {
      ctx.lineTo(lastXp, yL(1)); ctx.lineTo(firstX, yL(1)); ctx.closePath();
      ctx.globalAlpha = 0.26; ctx.fillStyle = grad; ctx.fill(); ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = grad; ctx.lineWidth = 1.5; ctx.lineJoin = "round";
    ctx.beginPath();
    open = false;
    for (let i = start; i < n; i += i === start || i + stride >= n ? 1 : stride) {
      const v = R.lv[i];
      if (v == null) { open = false; continue; }
      const x = xAt(i), y = yL(v);
      open ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      open = true;
    }
    ctx.stroke();

    const lastLv = R.lv[n - 1];
    if (lastLv != null) {
      ctx.fillStyle = css("--lv-high");
      ctx.beginPath(); ctx.arc(xAt(n - 1), yL(lastLv), 2.8, 0, Math.PI * 2); ctx.fill();
    }

    // 눈금 글자: 선 위에 겹쳐도 읽히게 바탕색 테두리를 두르고 맨 위에 그림
    ctx.save();
    ctx.font = `${narrow ? 10 : 11}px system-ui, sans-serif`;
    ctx.textAlign = "right"; ctx.textBaseline = "bottom";
    ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.strokeStyle = css("--color-bg");
    tags.forEach(([t, y, color]) => { ctx.strokeText(t, x1 - 2, y - 2); ctx.fillStyle = color; ctx.fillText(t, x1 - 2, y - 2); });
    ctx.restore();

    state.view = { candle, R, start, n, xAt, x0, x1, yP, yL, padT, pH, ly0, lvH, W, H, dpr };
    overlay.getContext("2d").clearRect(0, 0, overlay.width, overlay.height);
    renderScaleButtons();
  }

  // 기간 버튼: 데이터가 그 기간보다 짧으면 끈다
  function renderScaleButtons() {
    const R = state.pack && state.pack.rows;
    const days = R ? (new Date(R.d[R.d.length - 1]) - new Date(R.d[0])) / 864e5 : 0;
    $("cm-range").querySelectorAll("button").forEach((b) => {
      const r = Number(b.dataset.range);
      b.classList.toggle("on", r === state.range);
      b.disabled = r > 0 && days > 0 && days < r * 365 * 0.8;
    });
  }$("cm-interval")?.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.interval === state.interval));

  // 십자선: 손가락·마우스 위치의 값을 머리 두째 줄에 보여 준다
  function scrub(clientX) {
    const v = state.view, pack = state.pack;
    if (!v || !pack) return;
    const rect = plot.getBoundingClientRect();
    const x = clientX - rect.left;
    if (x < v.x0 - 6 || x > v.x1 + 6) return clearScrub();
    const i = Math.max(v.start, Math.min(v.n - 1, Math.round(v.start + ((x - v.x0) / (v.x1 - v.x0)) * (v.n - 1 - v.start))));
    const cx = v.xAt(i), R = v.R || pack.rows;
    const o = overlay.getContext("2d");
    o.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
    o.clearRect(0, 0, v.W, v.H);
    o.strokeStyle = css("--chart-axis"); o.lineWidth = 1; o.setLineDash([3, 3]);
    o.beginPath(); o.moveTo(cx + 0.5, v.padT); o.lineTo(cx + 0.5, v.ly0 + v.lvH); o.stroke();
    o.setLineDash([]);
    const dot = (y, color) => {
      o.fillStyle = color; o.beginPath(); o.arc(cx, y, 3.4, 0, Math.PI * 2); o.fill();
      o.strokeStyle = css("--color-bg"); o.lineWidth = 1.4; o.stroke();
    };
    if (R.c[i] != null) dot(v.yP(R.c[i]), css("--chart-price"));
    if (R.lv[i] != null) dot(v.yL(R.lv[i]), css("--lv-high"));

    const meta = pack.meta;
    $("cm-price").textContent = fmtPrice(R.c[i], meta.unit);
    const lv = R.lv[i], level = LEVEL(lv);
    $("cm-lvn").textContent = level == null ? "–" : level;
    $("cm-lvbox").dataset.band = level == null ? "l" : BAND(level);
    $("cm-date").textContent = R.d[i].slice(5).replace("-", ".") + (R.lv[i] == null ? "" : ` · LV ${level}`);
    const b = v.candle && MSOHLC.bar(R,i);
    $("cm-chg").textContent = b ? ("시 " + fmtPrice(b.o,meta.unit) + " · 고 " + fmtPrice(b.h,meta.unit) + " · 저 " + fmtPrice(b.l,meta.unit)) : v.candle ? "봉 미확인" : "";
    $("cm-lv-detail").textContent = (lv == null ? "LV —" : "LV " + lv) + (R.z[i] == null ? "" : " · 음영 " + ["없음","관심","줍줍"][R.z[i]]);
    $("cm-zone").hidden = true;
    $("cm-row2").classList.add("live");
  }
  function clearScrub() {
    if (!state.view) return;
    overlay.getContext("2d").clearRect(0, 0, overlay.width, overlay.height);
    $("cm-row2").classList.remove("live");
    renderHead();
  }

  // ---------- 상태·이벤트 ----------
  function setOn(on) {
    state.on = on;
    $("cm-toggle").setAttribute("aria-checked", String(on));
    document.body.classList.toggle("cm-on", on);
    $("cm").hidden = !on;
    saveStore();
    if (on) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      window.dispatchEvent(new CustomEvent("cmopen"));
    }
  }

  async function select(symbol, opts = {}) {
    if (!symbol) return;
    const item = state.items.find((i) => i.symbol === symbol);
    if (!item) return;
    if (state.cur !== symbol) state.pack = null;
    state.cur = symbol;
    saveStore();
    renderHead();
    const token = ++state.loading;
    try {
      const pack = await loadPack(symbol);
      if (token !== state.loading) return;
      state.pack = pack;
      renderHead();
      draw();
    } catch (e) {
      if (token !== state.loading) return;
      state.pack = null;
      renderHead();
      draw();
    }
    if (opts.focus) $("cm-pick").focus();
  }

  // 다른 화면(목록의 LV 칩)에서도 이 모드로 바로 들어올 수 있게
  window.MSChartMode = { open: (symbol) => { setOn(true); if (symbol) select(symbol); } };
  const stepBy = (dir) => {
    const map = state.items;
    const usable = map.filter((i) => state.avail.has(i.symbol) || state.cache.has(i.symbol));
    const list = usable.length ? usable : map;
    if (!list.length) return;
    const at = list.findIndex((i) => i.symbol === state.cur);
    const next = list[(at + dir + list.length) % list.length];
    select(next.symbol);
  }
  // 종목 고르기 시트
  function openSheet() {
    $("cm-q").value = "";
    renderOptions("");
    const dlg = $("cm-sheet");
    if (!dlg.open) dlg.showModal();
    if (window.matchMedia("(hover: hover)").matches) $("cm-q").focus(); // 모바일에선 키보드가 목록을 가리지 않게
  }

  function renderOptions(query) {
    const n = norm(query);
    const rows = state.items
      .map((i) => ({ ...i, info: state.avail.get(i.symbol) }))
      .filter((i) => !n || norm(i.name).includes(n) || norm(i.symbol).includes(n))
      .sort((a, b) => (b.info?.lv ?? -1) - (a.info?.lv ?? -1));
    const box = $("cm-opts");
    if (!rows.length) { box.innerHTML = '<li class="cm-op-none">찾는 종목이 없어요.</li>'; return; }
    box.innerHTML = rows.map((i) => {
      const level = LEVEL(i.info?.lv);
      return `<li><button type="button" data-symbol="${i.symbol}"${i.symbol === state.cur ? ' aria-current="true"' : ""}>
        <span class="cm-op-id"><b>${i.name.replace(/[<>&"]/g, "")}</b>${i.name === i.symbol ? "" : `<small>${i.symbol.replace(/\.K[QS]$/, "")}${i.info ? "" : " · 차트 준비 중"}</small>`}</span>
        <span class="cm-op-lv" data-band="${level == null ? "l" : BAND(level)}">${level == null ? "–" : "LV " + level}</span>
      </button></li>`;
    }).join("");
  }

  function init() {
    if (!$("cm")) return;
    const saved = store();
    state.range = [0.25, 0.5, 1, 5, 0].includes(saved.range) ? saved.range : 1;
    state.interval = ["d", "w", "m"].includes(saved.interval) ? saved.interval : "d";
    state.mode = saved.mode === "candle" ? "candle" : "line";
    const modeButtons = $("cm-price-mode");
    const showMode = () => modeButtons.querySelectorAll("button").forEach(b => {
      b.classList.toggle("on",b.dataset.mode === state.mode);
      b.setAttribute("aria-pressed",String(b.dataset.mode === state.mode));
    });
    showMode();
    modeButtons.addEventListener("click",e => {
      const b=e.target.closest("button"); if(!b) return;
      state.mode=b.dataset.mode;showMode();saveStore();draw();
    });

    $("cm-toggle").addEventListener("click", () => {
      setOn(!state.on);
      if (state.on && !state.pack) select(state.cur || state.items[0]?.symbol);
    });
    $("cm-prev").addEventListener("click", () => stepBy(-1));
    $("cm-next").addEventListener("click", () => stepBy(1));
    $("cm-pick").addEventListener("click", openSheet);
    $("cm-sheet").addEventListener("click", (e) => {
      if (e.target === $("cm-sheet") || e.target.closest("[data-close]")) { $("cm-sheet").close(); return; }
      const b = e.target.closest("[data-symbol]");
      if (!b) return;
      $("cm-sheet").close();
      select(b.dataset.symbol, { focus: true });
    });
    $("cm-q").addEventListener("input", (e) => renderOptions(e.target.value));
    $("cm-range").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || b.disabled) return;
      state.range = Number(b.dataset.range);
      saveStore();
      draw();
    });
    $("cm-interval")?.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || b.disabled) return;
      state.interval = b.dataset.interval;
      saveStore();
      draw();
    });

    let drag = null;
    plot.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse") { scrub(e.clientX); return; }
      drag = { x: e.clientX, y: e.clientY, on: false };
    });
    plot.addEventListener("pointermove", (e) => {
      if (e.pointerType === "mouse") { if (e.buttons & 1) scrub(e.clientX); return; }
      if (!drag) return;
      const dx = Math.abs(e.clientX - drag.x), dy = Math.abs(e.clientY - drag.y);
      if (!drag.on) {
        if (dy > 10 && dy > dx) { drag = null; clearScrub(); return; } // 세로로 넘기면 페이지 스크롤
        if (dx < 8) return;
        drag.on = true;
      }
      scrub(e.clientX);
    });
    plot.addEventListener("pointerleave", clearScrub);
    plot.addEventListener("pointerup", () => { drag = null; clearScrub(); });
    plot.addEventListener("pointercancel", () => { drag = null; clearScrub(); });

    let rt;
    new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { if (state.on) draw(); }, 70); }).observe(plot);
    window.addEventListener("themechange", () => { if (state.on) draw(); });
    window.addEventListener("datarefresh", (e) => {
      state.cache.clear();
      const task = (async () => {
        await loadItems().catch(() => {});
        await loadIndex().catch(() => {});
        if (state.on && state.cur) { state.pack = null; await select(state.cur); }
      })();
      e.detail.tasks.push(task);
    });
    // 관심종목을 추가·삭제하면 차트모드의 종목 줄도 따라 바뀐다
    window.addEventListener("watchlistchange", () => {
      const before = state.cur;
      loadItems().then(() => {
        if (before && !state.items.some((i) => i.symbol === before)) select(state.items[0]?.symbol);
        if (state.on && $("cm-sheet").open) renderOptions($("cm-q").value);
      }).catch(() => {});
    });

    // 첫 데이터: 종목 목록 + 차트 파일 목록
    Promise.all([loadItems(), loadIndex()]).then(() => {
      const want = saved.symbol && state.items.some((i) => i.symbol === saved.symbol) ? saved.symbol : state.items[0]?.symbol;
      state.cur = want || null;
      renderHead();
      if (saved.on) { setOn(true); select(state.cur); } else setOn(false);
      renderScaleButtons();
    }).catch(() => { renderHead(); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
