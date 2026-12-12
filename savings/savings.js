import { offersAt, comparison } from "./model.js";

const $ = id => document.getElementById(id);
const tabs = {
  deposit: { title: "예금", filters: ["12개월", "6개월", "3개월"], sort: ["기본금리순", "이름순"] },
  saving: { title: "적금", filters: ["전체", "12개월", "6개월", "31일"], sort: ["기본금리순", "최고금리순", "이름순"] },
  parking: { title: "파킹(CMA)", filters: ["전체", "파킹", "CMA"], sort: ["유형순", "이름순"] },
  earn: { title: "스테이블코인 Earn", filters: ["전체", "진행 중", "예정"], sort: [] }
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
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}

function row({key, name, rate, extra, limit, period, url, upcoming, asOf}) {
  const a = el("a", "", "product");
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  const mark = el("span", key === "USD1" ? "$1" : key[0], "mark");
  mark.setAttribute("aria-hidden", "true");
  if (icons[key]) {
    const image = el("img");
    image.alt = "";
    image.src = "../assets/img/savings/" + icons[key] + ".svg";
    image.onerror = () => image.remove();
    mark.append(image);
  }
  const title = el("span", name, "name");
  if (key !== name) title.setAttribute("aria-label", key + " " + name);
  if (upcoming) title.prepend(el("small", "예정", "future"));
  const price = el("span", rate, "rate");
  if (extra) price.append(el("small", extra));
  if (asOf) price.title = asOf + " 기준";
  const meta = el("span", "", "meta");
  meta.append(el("span", limit, "limit"), el("span", period, "term"));
  if (limit === "—") meta.classList.add("no-limit");
  if (period === "—") meta.classList.add("no-period");
  a.append(mark, title, price, meta);
  return a;
}

function domestic(p) {
  const best = p.max && $("sort").value === "최고금리순";
  const rate = best ? "최고 " + percent(p.max) : percent(p.rate);
  let extra = "";
  if (p.max) extra = best ? "기본 " + percent(p.rate) : "최고 " + percent(p.max);
  if (p.tier) extra = "초과분 " + percent(p.tier);
  return row({ key: p.bank, name: p.name, url: p.url, rate, extra, limit: p.limit,
    period: tab === "parking" ? "수시" : p.term, asOf: data.checked });
}

function coins(asset, now) {
  const offers = offersAt(asset, now).filter(o => filter === "전체" || filter === o.status);
  if (!offers.length && filter !== "전체") return [];
  const apr = asset.apr == null ? "변동" : "약 " + percent(asset.apr);
  const stale = now - Date.parse(data.checkedAt) >= 86400000;
  return (offers.length ? offers : [null]).map(o => {
    const upcoming = o?.status === "예정";
    const period = o ? (o.duration ? o.duration + " · " : "") +
      (upcoming ? day(o.start) : "") + "~" + day(Date.parse(o.end) - 1) : "—";
    return row({
      key: asset.symbol, name: asset.symbol + (o ? " · " + o.kind : ""), url: asset.url,
      rate: stale ? "확인 필요" : apr, extra: o?.rate, upcoming,
      limit: o?.limit ?? "—", period, asOf: asset.asOf ?? data.checkedAt.slice(0, 10)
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
    rows = data.assets.flatMap(asset => coins(asset, now));
  } else {
    rows = comparison(data[tab], filter, $("sort").value).map(domestic);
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
  document.title = config.title + " · Mr. Savings";
  $("title").textContent = config.title;
  $("sort").hidden = earn;
  $("sort").replaceChildren(...config.sort.map(label => new Option(label, label)));
  $("filters").replaceChildren(...config.filters.map(value => {
    const b = el("button", value);
    b.onclick = () => { filter = value; render(); };
    return b;
  }));
  for (const a of document.querySelectorAll('nav a[href^="#"]')) {
    if (a.hash === "#" + tab) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  $("basis").textContent = earn ? "APR" : tab === "parking" ? "연 금리·수익률" : "연 금리";
  $("results").replaceChildren();
  window.scrollTo({top: 0, behavior: "instant"});
  try {
    const result = await window.MS.getJSON(earn ? "./earn.json" : "./products.json");
    if (current !== tab) return;
    data = result;
    render();
  } catch {
    if (current !== tab) return;
    const retry = el("button", "다시 시도");
    retry.onclick = show;
    $("results").replaceChildren(retry);
  }
}

$("sort").onchange = render;
window.addEventListener("hashchange", show);
document.querySelectorAll("footer nav a[href^='#']").forEach(a => {
  a.onclick = () => { if (a.hash === "#" + tab) window.scrollTo(0, 0); };
});
show();
