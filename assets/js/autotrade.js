// 자동매매 — 설정·미리보기·과거 분석. 주문은 내 PC의 실행기(tools/autotrade/run.py)가 이 설정 파일로 냅니다.
// API 키는 이 페이지에 넣지 않습니다. 설정은 브라우저 mrstocks.autotrade.v1 에만 저장.
(() => {
  const KEY = "mrstocks.autotrade.v1";
  const ZN = ["평상시", "관심", "줍줍"];
  const MODE = ["평상시 모으기", "리밸런싱 준비", "리밸런싱 진행"];
  const BROKER = { "binance:crypto": "Binance", "meritz:kr": "메리츠 국내", "meritz:us": "메리츠 해외" };
  const DEF = () => ({
    version: 1, live: false, plans: [],
    lvMode: { enabled: true, multipliers: { 0: 1, 1: 1.5, 2: 2 } },
    allocation: { enabled: true, stockPct: 70, cashPct: 30, bandPct: 5, minDays: 30, maxDays: 90, sellWhenOver: false },
    limits: { maxOrderPerPlan: null, maxDailyTotalKRW: 500000 },
  });
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (s) => { const v = parseFloat(String(s ?? "").replace(/[,\s원$₩]/g, "")); return Number.isFinite(v) ? v : NaN; };
  const pct = (v, d = 0) => (v >= 0 ? "+" : "") + (v * 100).toFixed(d) + "%";

  let cfg = load();
  let idx = null, hold = null, names = {};
  const series = {};

  function load() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      if (v && v.version === 1) return merge(v);
    } catch (e) {}
    return DEF();
  }
  function merge(v) {
    const d = DEF();
    return {
      ...d, ...v,
      plans: Array.isArray(v.plans) ? v.plans : [],
      lvMode: { ...d.lvMode, ...(v.lvMode || {}), multipliers: { ...d.lvMode.multipliers, ...((v.lvMode || {}).multipliers || {}) } },
      allocation: { ...d.allocation, ...(v.allocation || {}) },
      limits: { ...d.limits, ...(v.limits || {}) },
    };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} }

  // ---------- 화폐 ----------
  const quoteOf = (sym) => (String(sym).toUpperCase().match(/(USDT|USDC|FDUSD|BTC|ETH|BNB|KRW)$/) || [, "USDT"])[1];
  const curOf = (p) => (p.market === "kr" ? "KRW" : p.market === "us" ? "USD" : quoteOf(p.symbol));
  function money(v, cur) {
    if (!Number.isFinite(v)) return "-";
    if (cur === "KRW") return Math.round(v).toLocaleString("ko-KR") + "원";
    if (cur === "USD") return "$" + v.toLocaleString("en-US", { maximumFractionDigits: 2 });
    return v.toLocaleString("en-US", { maximumFractionDigits: 4 }) + " " + cur;
  }

  // ---------- 줍줍LV ----------
  function lvOptions() {
    const o = [];
    for (const a of (idx && idx.assets) || []) o.push({ v: a.id, t: a.name + " (지수)" });
    for (const [t, it] of Object.entries((hold && hold.items) || {})) if (it && it.lv) o.push({ v: "holdings:" + t, t: (names[t] || t) + " (" + t + ")" });
    return o;
  }
  function zoneOf(key) {
    if (!key) return null;
    if (key.startsWith("holdings:")) {
      const it = hold && hold.items && hold.items[key.slice(9)];
      return it ? { lv: it.lv, zone: it.zone || 0, date: it.date, name: names[key.slice(9)] || key.slice(9) } : null;
    }
    const a = idx && idx.assets && idx.assets.find((x) => x.id === key);
    return a ? { lv: a.last.lv, zone: a.last.zone || 0, date: a.last.date, name: a.name } : null;
  }
  function guessLv(p) {
    const s = String(p.symbol || "").toUpperCase();
    const items = (hold && hold.items) || {};
    if (p.market === "crypto") return "btc";
    if (p.market === "kr") {
      for (const suf of [".KS", ".KQ"]) if (items[s + suf]) return "holdings:" + s + suf;
      return "ks200";
    }
    if (items[s]) return "holdings:" + s;
    return "ndx";
  }
  const mult = (z) => (cfg.lvMode.enabled ? Number(cfg.lvMode.multipliers[z] ?? 1) : 1);
  const todayAmt = (p) => { const z = zoneOf(p.lvAsset); return p.dailyAmount * mult(z ? z.zone : 0); };
  // 리밸런싱 기간: 진입 LV가 깊을수록 짧게 (700 → 90일, 1000 → 30일)
  function rebDays(lv) {
    const a = cfg.allocation, lo = a.minDays || 30, hi = a.maxDays || 90;
    const d = Math.round(hi - ((lv - 700) / 300) * (hi - lo));
    return Math.max(lo, Math.min(hi, d));
  }

  // ---------- 그리기 ----------
  function renderHero() {
    const on = cfg.plans.filter((p) => p.enabled !== false);
    const zs = on.map((p) => zoneOf(p.lvAsset)).filter(Boolean);
    const top = zs.reduce((m, z) => Math.max(m, z.zone), 0);
    const sums = {};
    for (const p of on) { const c = curOf(p); sums[c] = (sums[c] || 0) + todayAmt(p); }
    const sumTxt = Object.entries(sums).map(([c, v]) => money(v, c)).join(" + ") || "-";
    const inZone = zs.filter((z) => z.zone > 0).length;
    const date = (idx && idx.updated) ? idx.updated.slice(0, 10) : "";
    $("at-sub").textContent = on.length ? `종목 ${on.length}개 · 줍줍LV ${date} 기준` : "종목을 추가해 매일 모으기를 시작하세요";
    $("at-hero").innerHTML = `
      <div class="at-mode"><b>${MODE[cfg.allocation.enabled ? top : 0]}</b>
        <span class="at-badge z${top}">${ZN[top]} 음영</span>
        <small>${cfg.lvMode.enabled ? "줍줍LV 연계 켜짐" : "줍줍LV 연계 꺼짐"}${cfg.live ? " · 실주문 허용" : " · 모의 실행"}</small></div>
      <div class="at-kpis">
        <div class="at-kpi"><span>오늘 모으기</span><b>${esc(sumTxt)}</b><small>${top && cfg.lvMode.enabled ? "음영 배수 적용" : "기본 금액"}</small></div>
        <div class="at-kpi"><span>음영 진입</span><b>${inZone}/${zs.length || 0}</b><small>기준 지수·종목</small></div>
        <div class="at-kpi"><span>목표 비중</span><b>${cfg.allocation.stockPct}:${100 - cfg.allocation.stockPct}</b><small>${cfg.allocation.enabled ? "주식:현금" : "꺼짐"}</small></div>
      </div>`;
  }

  function renderPlans() {
    const ul = $("at-plans");
    if (!cfg.plans.length) {
      ul.innerHTML = `<li class="at-empty">아직 종목이 없어요. 오른쪽 위 <b>종목 추가</b>로 Binance·메리츠 종목을 넣으세요.</li>`;
      $("plan-sum").textContent = "";
      return;
    }
    $("plan-sum").textContent = "누르면 고치기";
    ul.innerHTML = cfg.plans.map((p, i) => {
      const z = zoneOf(p.lvAsset), cur = curOf(p), t = todayAmt(p);
      const boosted = t > p.dailyAmount;
      return `<li><button type="button" class="at-plan${p.enabled === false ? " off" : ""}" data-i="${i}">
        <span class="at-br">${esc(BROKER[p.broker + ":" + p.market] || p.broker)}</span>
        <span class="at-pn"><b>${esc(p.name || p.symbol)}</b><small>${esc(p.symbol)} · ${z ? `${esc(z.name)} LV ${z.lv} ${ZN[z.zone]}` : "줍줍LV 없음"}${p.enabled === false ? " · 멈춤" : ""}</small></span>
        <span class="at-pa"><b class="${boosted ? "up" : ""}">${money(t, cur)}</b><small>하루 ${money(p.dailyAmount, cur)}${boosted ? " ×" + mult(z.zone) : ""}</small></span>
      </button></li>`;
    }).join("");
  }

  function renderLv() {
    const sw = $("lv-on");
    sw.setAttribute("aria-checked", String(!!cfg.lvMode.enabled));
    $("lv-mults").classList.toggle("at-off", !cfg.lvMode.enabled);
    for (const inp of $("lv-mults").querySelectorAll("input")) inp.value = cfg.lvMode.multipliers[inp.dataset.z];
  }

  function renderRb() {
    const a = cfg.allocation;
    $("rb-on").setAttribute("aria-checked", String(!!a.enabled));
    $("rb-stock").value = a.stockPct;
    $("rb-stock-v").textContent = a.stockPct;
    $("rb-cash-v").textContent = 100 - a.stockPct;
    for (const el of [$("rb-stock").parentElement, $("sim-stock").closest(".at-sim"), $("sim-out")]) el.classList.toggle("at-off", !a.enabled);
    const sel = $("sim-asset");
    if (!sel.options.length) {
      sel.innerHTML = lvOptions().map((o) => `<option value="${esc(o.v)}">${esc(o.t)}</option>`).join("");
      sel.value = "ndx";
    }
    renderSim();
  }

  function renderSim() {
    const a = cfg.allocation, S = num($("sim-stock").value), C = num($("sim-cash").value);
    const out = $("sim-out");
    const z = zoneOf($("sim-asset").value);
    if (!(S >= 0 && C >= 0 && S + C > 0) || !z) {
      out.innerHTML = `<p class="at-small">평가금액과 현금을 넣으면 지금 음영에서 실행기가 무엇을 할지 미리 보여 줍니다.</p>`;
      return;
    }
    const T = S + C, w = S / T, tgt = a.stockPct / 100, gap = tgt * T - S;
    const D = rebDays(Math.max(700, z.lv || 700));
    const rows = [
      ["지금 비중", `주식 ${(w * 100).toFixed(1)}% · 현금 ${((1 - w) * 100).toFixed(1)}%`],
      ["기준", `${z.name} LV ${z.lv} · ${ZN[z.zone]} 음영 (${z.date})`],
    ];
    let head;
    if (gap <= 0) {
      head = w > tgt + a.bandPct / 100
        ? `주식 비중이 목표보다 ${((w - tgt) * 100).toFixed(1)}%p 높아요. 팔지는 않고(기본 설정) 경고만 남깁니다.`
        : "주식 비중이 목표 이상이라 리밸런싱으로 더 사지 않습니다. 매일 모으기만 계속합니다.";
    } else if (z.zone === 0) {
      head = "평상시: 리밸런싱 매수는 하지 않고 매일 모으기만 합니다.";
      rows.push(["목표까지 부족분", Math.round(gap).toLocaleString("ko-KR") + "원"]);
    } else if (z.zone === 1) {
      head = `리밸런싱 준비: 줍줍 음영에 들어서면 부족분을 ${D}일에 나눠 채웁니다. 지금은 주문하지 않아요.`;
      rows.push(["채울 금액", Math.round(gap).toLocaleString("ko-KR") + "원"], ["예상 하루 매수", "약 " + Math.round(gap / D).toLocaleString("ko-KR") + "원"]);
    } else {
      head = `리밸런싱 진행: 부족분을 ${D}일에 나눠 매일 사고, 더 빠지면 남은 부족분이 커져 자동으로 더 삽니다.`;
      rows.push(["채울 금액", Math.round(gap).toLocaleString("ko-KR") + "원"], ["하루 매수", "약 " + Math.round(gap / D).toLocaleString("ko-KR") + "원 (상한 " + Math.round((gap * 2) / D).toLocaleString("ko-KR") + "원)"], ["기간", `${D}일 (LV ${z.lv} 기준, 30~90일)`]);
    }
    out.innerHTML = `<div class="at-bar" aria-hidden="true"><i style="width:${Math.min(100, w * 100).toFixed(1)}%"></i><em style="left:${a.stockPct}%"></em></div>
      <p style="margin:0 0 6px">${esc(head)}</p>
      <ul class="at-rows">${rows.map(([k, v]) => `<li><span>${esc(k)}</span><b>${esc(v)}</b></li>`).join("")}</ul>`;
  }

  // ---------- 과거 분석: 깊은 조정(줍줍 음영)에서 샀다면 ----------
  const DAY = 86400000;
  function prep(j) {
    const r = j.rows, t = r.d.map((s) => Date.parse(s + "T00:00:00Z"));
    return { meta: j.meta, d: r.d, t, c: r.c, z: r.z, lv: r.lv };
  }
  function idxAfter(s, i, days) {
    const target = s.t[i] + days * DAY;
    let lo = i, hi = s.t.length - 1;
    if (s.t[hi] < target) return -1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (s.t[m] >= target) hi = m; else lo = m + 1; }
    return lo;
  }
  const median = (a) => { if (!a.length) return NaN; const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  function analyze(s) {
    const n = s.c.length;
    // 음영별 1년·3년 뒤 수익
    const by = [0, 1, 2].map(() => ({ y1: [], y3: [] }));
    for (let i = 0; i < n; i++) {
      const z = s.z[i]; if (z == null || s.lv[i] == null) continue;
      const a = idxAfter(s, i, 365), b = idxAfter(s, i, 365 * 3);
      if (a > 0) by[z].y1.push(s.c[a] / s.c[i] - 1);
      if (b > 0) by[z].y3.push(s.c[b] / s.c[i] - 1);
    }
    // 줍줍 음영 에피소드: 20거래일 넘게 끊기면 새 에피소드
    const eps = [];
    let last = -999;
    for (let i = 0; i < n; i++) {
      if (s.z[i] !== 2) continue;
      if (i - last > 20) {
        const peak = Math.max(...s.c.slice(Math.max(0, i - 252), i + 1));
        let rec = null;
        for (let k = i + 1; k < n; k++) if (s.c[k] >= peak) { rec = Math.round((s.t[k] - s.t[i]) / DAY); break; }
        const b = idxAfter(s, i, 365 * 3), a = idxAfter(s, i, 365);
        eps.push({ date: s.d[i], lv: s.lv[i], y1: a > 0 ? s.c[a] / s.c[i] - 1 : null, y3: b > 0 ? s.c[b] / s.c[i] - 1 : null, rec });
      }
      last = i;
    }
    // 매일 같은 금액 vs 줍줍LV 배수로 모으기 (최근 10년)
    const from = Math.max(0, idxAfter(s, 0, Math.max(0, (s.t[n - 1] - s.t[0]) / DAY - 3652)));
    let u1 = 0, w1 = 0, u2 = 0, w2 = 0;
    for (let i = from; i < n; i++) {
      if (s.z[i] == null) continue;
      const m = Number(cfg.lvMode.multipliers[s.z[i]] ?? 1);
      u1 += 1 / s.c[i]; w1 += 1;
      u2 += m / s.c[i]; w2 += m;
    }
    return { by, eps, dca: { since: s.d[from], avg1: w1 / u1, avg2: w2 / u2, last: s.c[n - 1] } };
  }
  function renderAnalysis(id) {
    const out = $("an-out");
    for (const b of $("an-tabs").querySelectorAll("button")) b.setAttribute("aria-selected", String(b.dataset.a === id));
    out.innerHTML = `<p class="at-small">불러오는 중…</p>`;
    const go = series[id] ? Promise.resolve(series[id]) : MS.getJSON(`data/ungjup/${id}.json`).then((j) => (series[id] = prep(j)));
    return go.then((s) => {
      const r = analyze(s), now = s.meta.last;
      const done = r.eps.filter((e) => e.y3 != null), win3 = done.filter((e) => e.y3 > 0).length;
      const recd = r.eps.filter((e) => e.rec != null);
      const p3 = done.length ? win3 / done.length : NaN;
      const cls = p3 >= 0.8 ? "" : p3 >= 0.6 ? "mid" : "low";
      const head = !done.length ? "과거 줍줍 음영이 적어 판단하기 어려워요"
        : p3 >= 0.8 ? "과거엔 깊은 조정에서 산 쪽이 3년 뒤 대부분 이익이었어요"
        : p3 >= 0.6 ? "대체로 이익이었지만 오래 기다린 때도 있었어요"
        : "깊은 조정 뒤에도 3년 안에 회복 못 한 때가 많았어요";
      const z2 = r.by[2], zMed3 = median(z2.y3);
      const nowTxt = now.zone === 2
        ? `지금 ${s.meta.name}은 줍줍 음영(LV ${now.lv})입니다. 과거 같은 음영에서 산 날의 3년 뒤 수익 중앙값은 ${Number.isFinite(zMed3) ? pct(zMed3) : "-"}였어요.`
        : now.zone === 1 ? `지금은 관심 음영(LV ${now.lv})입니다. 줍줍 음영에 들어서면 나눠 채우기를 시작합니다.`
        : `지금은 평상시(LV ${now.lv})입니다. 매일 모으기만 하고 현금 ${100 - cfg.allocation.stockPct}%를 기회용으로 둡니다.`;
      const row = (z) => {
        const b = r.by[z], m1 = median(b.y1), m3 = median(b.y3);
        const up1 = b.y1.length ? b.y1.filter((v) => v > 0).length / b.y1.length : NaN;
        const up3 = b.y3.length ? b.y3.filter((v) => v > 0).length / b.y3.length : NaN;
        const f = (v) => Number.isFinite(v) ? `<span class="${v >= 0 ? "up" : "down"}">${pct(v)}</span>` : "-";
        const p = (v) => Number.isFinite(v) ? Math.round(v * 100) + "%" : "-";
        return `<tr><td>${ZN[z]}</td><td>${f(m1)}</td><td class="hide-m">${p(up1)}</td><td>${f(m3)}</td><td>${p(up3)}</td></tr>`;
      };
      const d = r.dca, gain = d.avg1 / d.avg2 - 1;
      out.innerHTML = `
        <div class="at-verdict ${cls}"><b>${esc(head)}</b>
          ${done.length ? `줍줍 음영 ${r.eps.length}번 중 3년이 지난 ${done.length}번에서 ${win3}번 플러스. ` : ""}
          ${r.eps.length ? `전 52주 고점을 다시 넘은 건 ${recd.length}번${recd.length ? `, 걸린 시간 중앙값 ${Math.round(median(recd.map((e) => e.rec)) / 30)}개월` : ""}.` : ""}
          <br>${esc(nowTxt)}</div>
        <table class="at-tbl"><thead><tr><th>그날 음영</th><th>1년 뒤 중앙값</th><th class="hide-m">1년 플러스</th><th>3년 뒤 중앙값</th><th>3년 플러스</th></tr></thead>
          <tbody>${row(0)}${row(1)}${row(2)}</tbody></table>
        <p style="margin:0">최근 ${d.since.slice(0, 4)}년부터 매일 같은 금액으로 모았다면 평단 ${s.meta.unit || ""}${Math.round(d.avg1).toLocaleString()}, 줍줍LV 배수(${[0, 1, 2].map((z) => cfg.lvMode.multipliers[z]).join("·")}배)로 모았다면 ${s.meta.unit || ""}${Math.round(d.avg2).toLocaleString()} — <b>${Math.abs(gain) < 0.0005 ? "평단 차이 거의 없음" : `평단 ${Math.abs(gain * 100).toFixed(1)}% ${gain >= 0 ? "낮음" : "높음"}`}</b>.${gain < 0.0005 ? " 꾸준히 오른 기간엔 배수 모으기가 평단을 크게 낮추지 못합니다. 대신 하락장에 더 많은 수량을 확보합니다." : ""}</p>
        ${r.eps.length ? `<ul class="at-eps" aria-label="줍줍 음영 진입일과 3년 뒤 수익">${r.eps.slice(-12).reverse().map((e) => `<li class="${e.y3 != null && e.y3 <= 0 ? "neg" : ""}">${e.date.slice(0, 7)} · ${e.y3 == null ? "3년 안 됨" : pct(e.y3)}</li>`).join("")}</ul>` : ""}
        <p class="at-small">종가 기준·배당 제외·세전. 나스닥처럼 결국 살아남아 오른 지수의 과거라 좋게 보일 수 있고(생존 편향), 개별 종목·코스피는 회복이 훨씬 늦을 수 있습니다. 미래 수익을 보장하지 않습니다.</p>`;
    }).catch(() => { out.innerHTML = `<p class="at-small">데이터를 불러오지 못했어요.</p>`; });
  }
  function renderAnTabs() {
    const as = (idx && idx.assets) || [];
    $("an-tabs").innerHTML = as.map((a) => `<button type="button" role="tab" data-a="${esc(a.id)}" aria-selected="false">${esc(a.name)}</button>`).join("");
  }

  function renderAll() { renderHero(); renderPlans(); renderLv(); renderRb(); $("cfg-live").checked = !!cfg.live; $("cfg-max").value = cfg.limits.maxDailyTotalKRW ? Number(cfg.limits.maxDailyTotalKRW).toLocaleString("ko-KR") : ""; }

  // ---------- 종목 추가·고치기 ----------
  let editing = -1, bm = "binance:crypto";
  function setBroker(v) {
    bm = v;
    for (const b of $("f-broker").querySelectorAll("button")) b.setAttribute("aria-checked", String(b.dataset.b === v));
    const m = v.split(":")[1];
    $("f-sym-l").textContent = m === "crypto" ? "거래쌍" : "종목 코드";
    $("f-sym").placeholder = m === "crypto" ? "BTCUSDT" : m === "kr" ? "005930" : "QQQ";
    $("f-amt-l").textContent = "하루 금액 (" + (m === "kr" ? "원" : m === "us" ? "달러" : quoteOf($("f-sym").value || "USDT")) + ")";
    $("f-hint").textContent = m === "crypto" ? "시장가로 금액만큼 삽니다. 보통 한 번에 5 USDT 이상이어야 주문이 나갑니다."
      : m === "kr" ? "금액으로 살 수 있는 만큼 1주 단위로 삽니다. 1주 가격보다 적은 날은 건너뜁니다."
      : "금액으로 살 수 있는 만큼 1주 단위로 삽니다(소수점 매수 지원은 실행기에서 확인).";
  }
  function openDlg(i) {
    editing = i;
    const p = i >= 0 ? cfg.plans[i] : null;
    $("at-dlg-title").textContent = p ? "모으기 고치기" : "모으기 종목 추가";
    setBroker(p ? p.broker + ":" + p.market : "binance:crypto");
    $("f-sym").value = p ? p.symbol : "";
    $("f-name").value = p ? p.name || "" : "";
    $("f-amt").value = p ? p.dailyAmount : "";
    $("f-on").checked = p ? p.enabled !== false : true;
    $("f-lv").innerHTML = `<option value="">자동</option>` + lvOptions().map((o) => `<option value="${esc(o.v)}">${esc(o.t)}</option>`).join("");
    $("f-lv").value = p && p.lvAuto === false ? p.lvAsset : "";
    $("f-del").hidden = !p;
    $("f-err").textContent = "";
    setBroker(bm);
    $("at-dlg").showModal();
  }
  function submit(e) {
    e.preventDefault();
    const [broker, market] = bm.split(":");
    const symbol = $("f-sym").value.trim().toUpperCase().replace(/\s+/g, "");
    const amt = num($("f-amt").value);
    if (!symbol) return ($("f-err").textContent = "종목 코드를 넣어 주세요.");
    if (market === "crypto" && !/^[A-Z0-9]{5,20}$/.test(symbol)) return ($("f-err").textContent = "거래쌍은 BTCUSDT처럼 붙여 씁니다.");
    if (market === "kr" && !/^[0-9A-Z]{6}$/.test(symbol)) return ($("f-err").textContent = "국내 종목 코드는 6자리입니다(예: 005930).");
    if (!(amt > 0)) return ($("f-err").textContent = "하루 금액을 넣어 주세요.");
    const p = { id: "", broker, market, symbol, name: $("f-name").value.trim(), dailyAmount: amt, currency: "", lvAsset: "", lvAuto: !$("f-lv").value, enabled: $("f-on").checked };
    p.currency = curOf(p);
    p.lvAsset = $("f-lv").value || guessLv(p);
    p.id = (market + "-" + symbol).toLowerCase();
    if (cfg.plans.some((q, j) => j !== editing && q.id === p.id)) return ($("f-err").textContent = "이미 있는 종목입니다.");
    if (editing >= 0) cfg.plans[editing] = p; else cfg.plans.push(p);
    save(); renderAll(); $("at-dlg").close();
  }

  // ---------- 설정 파일 ----------
  function exportCfg() {
    const a = cfg.allocation;
    return JSON.stringify({
      version: 1, generatedAt: new Date().toISOString(), live: !!cfg.live,
      plans: cfg.plans.map(({ lvAuto, ...p }) => p),
      lvMode: cfg.lvMode,
      allocation: { ...a, cashPct: 100 - a.stockPct },
      limits: cfg.limits,
      lvSource: "https://uio412-source.github.io/my-website/data/ungjup/",
    }, null, 2);
  }
  function msg(t) { $("cfg-msg").textContent = t; }

  // ---------- 연결 ----------
  document.addEventListener("DOMContentLoaded", () => {
    $("at-add").addEventListener("click", () => openDlg(-1));
    $("at-plans").addEventListener("click", (e) => { const b = e.target.closest(".at-plan"); if (b) openDlg(+b.dataset.i); });
    $("f-broker").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) setBroker(b.dataset.b); });
    $("f-sym").addEventListener("input", () => setBroker(bm));
    $("at-form").addEventListener("submit", submit);
    $("f-del").addEventListener("click", () => { if (editing >= 0) { cfg.plans.splice(editing, 1); save(); renderAll(); } $("at-dlg").close(); });
    $("at-dlg").addEventListener("click", (e) => { if (e.target.closest("[data-close]") || e.target === $("at-dlg")) $("at-dlg").close(); });

    $("lv-on").addEventListener("click", () => { cfg.lvMode.enabled = !cfg.lvMode.enabled; save(); renderAll(); });
    $("lv-mults").addEventListener("change", (e) => {
      const v = num(e.target.value);
      if (e.target.dataset.z != null && v >= 0 && v <= 5) cfg.lvMode.multipliers[e.target.dataset.z] = v;
      save(); renderAll();
      const sel = $("an-tabs").querySelector('[aria-selected="true"]'); if (sel) renderAnalysis(sel.dataset.a);
    });
    $("rb-on").addEventListener("click", () => { cfg.allocation.enabled = !cfg.allocation.enabled; save(); renderAll(); });
    $("rb-stock").addEventListener("input", (e) => { cfg.allocation.stockPct = +e.target.value; cfg.allocation.cashPct = 100 - cfg.allocation.stockPct; save(); renderHero(); renderRb(); });
    for (const id of ["sim-stock", "sim-cash"]) $(id).addEventListener("input", (e) => {
      const v = num(e.target.value); if (Number.isFinite(v)) e.target.value = v.toLocaleString("ko-KR"); renderSim();
    });
    $("sim-asset").addEventListener("change", renderSim);
    $("an-tabs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) renderAnalysis(b.dataset.a); });

    $("cfg-live").addEventListener("change", (e) => {
      if (e.target.checked && !confirm("설정 파일에 실주문 허용을 표시합니다. 실행기에서도 --live와 AUTOTRADE_LIVE=1이 있어야 실제 주문이 나갑니다. 계속할까요?")) { e.target.checked = false; return; }
      cfg.live = e.target.checked; save(); renderHero();
    });
    $("cfg-max").addEventListener("change", (e) => {
      const v = num(e.target.value); cfg.limits.maxDailyTotalKRW = v > 0 ? v : null;
      e.target.value = v > 0 ? v.toLocaleString("ko-KR") : ""; save();
    });
    $("cfg-dl").addEventListener("click", () => {
      const url = URL.createObjectURL(new Blob([exportCfg()], { type: "application/json" }));
      const a = Object.assign(document.createElement("a"), { href: url, download: "autotrade.json" });
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      msg("autotrade.json을 내려받았어요. 실행기 폴더에 두세요.");
    });
    $("cfg-copy").addEventListener("click", () => {
      (navigator.clipboard ? navigator.clipboard.writeText(exportCfg()) : Promise.reject()).then(() => msg("설정을 복사했어요."), () => msg("복사하지 못했어요. 내려받기를 써 주세요."));
    });
    $("cfg-file").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      f.text().then((t) => {
        const v = JSON.parse(t);
        if (!v || v.version !== 1 || !Array.isArray(v.plans)) throw new Error();
        cfg = merge(v); save(); renderAll(); msg(`불러왔어요: 종목 ${cfg.plans.length}개`);
      }).catch(() => msg("autotrade.json 형식이 아니에요.")).finally(() => { e.target.value = ""; });
    });

    const loadAll = () => Promise.all([
      MS.getJSON("data/ungjup/index.json").catch(() => null),
      MS.getJSON("data/ungjup/holdings_lv.json").catch(() => null),
      MS.getJSON("data/watchlist.json").catch(() => null),
    ]).then(([a, b, w]) => {
      idx = a; hold = b;
      for (const g of (w && w.groups) || []) for (const it of g.items || []) names[it.symbol] = it.name;
      for (const p of cfg.plans) if (p.lvAuto !== false) p.lvAsset = guessLv(p);
      $("sim-asset").innerHTML = "";
      renderAll(); renderAnTabs();
      const cur = Object.keys(series)[0] || "ndx";
      for (const k of Object.keys(series)) delete series[k];
      return renderAnalysis(cur);
    });
    renderAll();
    loadAll();
    window.addEventListener("datarefresh", (e) => e.detail.tasks.push(loadAll()));
  });
})();
