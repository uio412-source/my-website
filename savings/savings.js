import { offersAt, filterProducts } from "./model.js";

const $ = id => document.getElementById(id);
const tabs = {
  deposit: { title: "예금", filters: ["전체", "1금융권", "저축은행", "특판"], sort: ["최고금리순", "기본금리순", "이름순"] },
  saving: { title: "적금", filters: ["전체", "1금융권", "저축은행", "특판"], sort: ["최고금리순", "기본금리순", "이름순"] },
  parking: { title: "파킹", filters: ["전체", "은행", "저축은행", "CMA"], sort: ["최고금리순", "기본금리순", "이름순"] },
  earn: { title: "Earn", filters: ["전체", "진행 중", "예정"], sort: [] }
};
const icons = {
  "케이뱅크": "kbank", "카카오뱅크": "kakao", "토스뱅크": "toss", "미래에셋증권": "mirae",
  USDC: "usdc", USDT: "usdt", USDe: "usde"
};
let tab, filter, data, rollover;
const percent = n => n.toFixed(2) + "%";
const day = date => new Date(date).toISOString().slice(5, 10).replace("-", "/");

function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null && text !== "") node.textContent = text;
  if (cls) node.className = cls;
  return node;
}

function makeMark(key) {
  const mark = el("span", key === "USD1" ? "$1" : key[0], "mark");
  mark.setAttribute("aria-hidden", "true");
  if (icons[key]) {
    const image = el("img");
    image.alt = "";
    image.src = "../assets/img/savings/" + icons[key] + ".svg";
    image.onerror = () => image.remove();
    mark.append(image);
  }
  return mark;
}

function row({ key, sub, name, badges = [], rate, extra, limit, period, asOf, onOpen }) {
  const btn = el("button", "", "product");
  btn.type = "button";
  btn.onclick = onOpen;
  const mark = makeMark(key);
  const nameWrap = el("span", "", "name-wrap");
  const title = el("span", "", "name");
  title.append(el("span", name));
  for (const b of badges) title.append(el("span", b.text, "badge" + (b.special ? " special" : "")));
  if (key !== name) title.setAttribute("aria-label", key + " " + name);
  nameWrap.append(title);
  if (sub) nameWrap.append(el("span", sub, "bank-sub"));

  const price = el("span", rate, "rate");
  if (extra) price.append(el("small", extra));
  if (asOf) price.title = asOf + " 기준";

  const meta = el("span", "", "meta");
  meta.append(el("span", limit || "—", "limit"), el("span", period || "—", "term"));
  if (!limit || limit === "—") meta.classList.add("no-limit");
  if (!period || period === "—") meta.classList.add("no-period");
  btn.append(mark, nameWrap, price, meta);
  return btn;
}

function openDialog({ bank, title, kpis, tableHead, tableRows, sections, url }) {
  const dlg = $("detail-dlg");
  $("detail-bank").textContent = bank;
  $("detail-title").textContent = title;
  const body = $("detail-body");
  body.replaceChildren();

  if (kpis?.length) {
    const grid = el("div", "", "detail-kpis");
    for (const k of kpis) {
      const box = el("div", "", "detail-kpi" + (k.primary ? " primary" : ""));
      box.append(el("span", k.label), el("strong", k.value));
      grid.append(box);
    }
    body.append(grid);
  }

  if (tableRows?.length) {
    const sec = el("div");
    sec.append(el("h3", tab === "earn" ? "실시간 APR 및 진행 중 우대 이벤트" : tab === "parking" ? "구간별 금리표 (세전 연이율)" : "기간별 금리표 (세전 연이율)", "detail-sec-title"));
    const table = el("table", "", "rate-table");
    const thead = el("thead");
    const hr = el("tr");
    for (const h of tableHead) hr.append(el("th", h));
    thead.append(hr);
    const tbody = el("tbody");
    for (const r of tableRows) {
      const tr = el("tr");
      for (const c of r) tr.append(el("td", c));
      tbody.append(tr);
    }
    table.append(thead, tbody);
    sec.append(table);
    body.append(sec);
  }

  for (const s of sections || []) {
    if (!s.text) continue;
    const sec = el("div");
    sec.append(el("h3", s.title, "detail-sec-title"), el("p", s.text, "detail-copy"));
    body.append(sec);
  }

  if (url) {
    const cta = el("a", "금융사 공식 페이지 바로가기", "detail-cta");
    cta.href = url;
    cta.target = "_blank";
    cta.rel = "noopener noreferrer";
    body.append(cta);
  }
  dlg.showModal();
}

function domesticRow(p) {
  const best = p.maxRate > p.baseRate && $("sort").value === "최고금리순";
  const rate = best ? "최고 " + percent(p.maxRate) : percent(p.baseRate);
  let extra = "";
  if (p.maxRate > p.baseRate) extra = best ? "기본 " + percent(p.baseRate) : "최고 " + percent(p.maxRate);
  if (p.tier) extra = "초과분 " + percent(p.tier);
  const badges = [];
  if (p.special) badges.push({ text: "특판", special: true });
  else if (p.sector) badges.push({ text: p.sector });

  return row({
    key: p.bank,
    sub: p.bank,
    name: p.name,
    badges,
    rate,
    extra,
    limit: p.limit,
    period: p.termSummary,
    asOf: data.checked,
    onOpen: () => openDialog({
      bank: p.bank + (p.sector ? " · " + p.sector : ""),
      title: p.name,
      kpis: [
        { label: "최고금리", value: percent(p.maxRate), primary: true },
        { label: "기본금리", value: percent(p.baseRate) },
        { label: "한도", value: p.limit || "—" }
      ],
      tableHead: tab === "parking" ? ["구간·유형", "기본금리", "최고금리"] : ["가입기간", "기본금리", "최고금리"],
      tableRows: p.periodRows.map(r => [r.term, percent(r.base), r.max != null ? percent(r.max) : "—"]),
      sections: [
        { title: "가입·우대 조건", text: p.terms || "" },
        { title: "상품 안내", text: p.detail || "" }
      ],
      url: p.url
    })
  });
}

function earnRows(asset, now) {
  const q = ($("search").value || "").trim().toLowerCase();
  const offers = offersAt(asset, now).filter(o => filter === "전체" || filter === o.status);
  if (!offers.length && filter !== "전체") return [];
  const apr = asset.apr == null ? "변동" : "약 " + percent(asset.apr);
  const stale = now - Date.parse(data.checkedAt) >= 86400000;
  return (offers.length ? offers : [null]).filter(o => {
    if (!q) return true;
    const hay = `${asset.symbol} ${o?.kind || ""} ${o?.rate || ""} ${o?.limit || ""}`.toLowerCase();
    return hay.includes(q);
  }).map(o => {
    const upcoming = o?.status === "예정";
    const period = o ? (o.duration ? o.duration + " · " : "") +
      (upcoming ? day(o.start) : "") + "~" + day(Date.parse(o.end) - 1) : "—";
    const badges = [];
    if (o) badges.push({ text: o.status, special: upcoming });
    return row({
      key: asset.symbol,
      sub: asset.symbol,
      name: asset.symbol + (o ? " · " + o.kind : ""),
      badges,
      rate: stale ? "확인 필요" : apr,
      extra: o?.rate,
      limit: o?.limit ?? "—",
      period,
      asOf: asset.asOf ?? data.checkedAt.slice(0, 10),
      onOpen: () => {
        const allOffers = offersAt(asset, now);
        const rows = [["실시간 기본 APR", apr, "상시"]];
        for (const ev of allOffers) {
          rows.push([ev.kind + " (" + ev.status + ")", ev.rate || "—", (ev.duration ? ev.duration + " · " : "") + day(ev.start) + "~" + day(Date.parse(ev.end) - 1)]);
        }
        openDialog({
          bank: "Binance Earn · " + asset.symbol,
          title: asset.symbol + (o ? " · " + o.kind : " 스테이블코인 Earn"),
          kpis: [
            { label: "실시간 APR", value: stale ? "확인 필요" : apr, primary: true },
            { label: "우대금리", value: o?.rate || "—" },
            { label: "한도", value: o?.limit || "—" }
          ],
          tableHead: ["구분", "수익률", "기간"],
          tableRows: rows,
          sections: [
            { title: "이벤트 안내", text: o ? `${o.status} · ${period}` : "현재 진행 중인 별도 우대 이벤트 없음" }
          ],
          url: asset.url
        });
      }
    });
  });
}

function render() {
  if (!data) return;
  const now = Date.now();
  let rows;
  if (tab === "earn") {
    clearTimeout(rollover);
    const changes = data.assets.flatMap(asset => asset.offers.flatMap(o => [Date.parse(o.start), Date.parse(o.end)]));
    changes.push(Date.parse(data.checkedAt) + 86400000);
    const next = Math.min(...changes.filter(t => t > now));
    if (Number.isFinite(next)) rollover = setTimeout(render, Math.min(next - now + 1, 2147483647));
    rows = data.assets.flatMap(asset => earnRows(asset, now));
    $("sub-meta").textContent = `총 ${rows.length}건 · ${data.checkedAt.slice(0, 10)} 기준`;
  } else {
    const filtered = filterProducts(data[tab] || [], filter, $("sort").value, tab, $("search").value);
    rows = filtered.map(domesticRow);
    $("sub-meta").textContent = `총 ${rows.length}개 · ${data.checked} 기준`;
  }
  $("results").replaceChildren(...(rows.length ? rows : [el("p", filter === "예정" ? "예정된 행사 없음" : "해당 상품 없음")]));
  for (const b of $("filters").children) b.setAttribute("aria-pressed", b.textContent === filter);
}

async function show() {
  clearTimeout(rollover);
  const hash = location.hash.slice(1);
  tab = Object.hasOwn(tabs, hash) ? hash : "deposit";
  const current = tab;
  const config = tabs[tab];
  const earn = tab === "earn";
  data = null;
  filter = config.filters[0];
  $("search").value = "";
  document.title = config.title + " · Mr. Savings";
  $("title").textContent = config.title;
  $("sub-meta").textContent = "";
  $("sort").hidden = earn;
  $("sort").replaceChildren(...config.sort.map(label => new Option(label, label)));
  $("filters").replaceChildren(...config.filters.map(value => {
    const b = el("button", value);
    b.type = "button";
    b.onclick = () => { filter = value; render(); };
    return b;
  }));
  for (const a of document.querySelectorAll('nav a[href^="#"]')) {
    if (a.hash === "#" + tab) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  $("basis").textContent = earn ? "APR" : tab === "parking" ? "연 금리·수익률" : "연 금리";
  $("results").replaceChildren();
  window.scrollTo({ top: 0, behavior: "instant" });
  try {
    const result = await window.MS.getJSON(earn ? "./earn.json" : "./products.json");
    if (current !== tab) return;
    data = result;
    render();
  } catch {
    if (current !== tab) return;
    const retry = el("button", "다시 시도");
    retry.type = "button";
    retry.onclick = show;
    $("results").replaceChildren(retry);
  }
}

$("sort").onchange = render;
$("search").oninput = render;
$("detail-close").onclick = () => $("detail-dlg").close();
$("detail-dlg").onclick = e => { if (e.target === $("detail-dlg")) $("detail-dlg").close(); };
window.addEventListener("hashchange", show);
document.querySelectorAll("footer nav a[href^='#']").forEach(a => {
  a.onclick = () => { if (a.hash === "#" + tab) window.scrollTo(0, 0); };
});
show();
