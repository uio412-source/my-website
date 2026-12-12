import { offersAt, comparison } from "./model.js";

const $ = id => document.getElementById(id);
const tabs = {
  deposit: { title: "예금", filters: ["12개월", "6개월", "3개월"], sort: ["기본금리순", "이름순"],
    note: "선택한 기간의 금리를 확인한 상품만 보여줍니다. 가입 직전 금융사에서 적용 금리를 확인하세요." },
  saving: { title: "적금", filters: ["전체", "12개월", "6개월", "31일"], sort: ["기본금리순", "최고금리순", "이름순"],
    note: "최고금리는 우대 조건을 모두 충족하고 만기 해지할 때의 연 금리입니다. 실제 이자는 각 납입금의 예치 기간에 따라 달라집니다." },
  parking: { title: "파킹(CMA)", filters: ["전체", "파킹", "CMA"], sort: ["유형순", "이름순"],
    note: "파킹통장은 잔액 구간별 금리를 확인하세요. 여기 소개한 CMA는 예금자보호 대상이 아니며 원금 손실이 발생할 수 있습니다." },
  earn: { title: "스테이블코인 Earn", filters: ["전체", "진행 중", "예정"], sort: [],
    note: "기본 APR은 바이낸스 공지 시점의 연환산 참고치로 실시간 변동됩니다. 보유 보상은 Simple Earn과 별개입니다. 지역·계정에 따라 가입이 제한되며 시세, 환율, 거래소 위험으로 원금을 잃을 수 있습니다." }
};

let tab, filter, data, rollover;
const percent = n => n.toFixed(2) + "%";
const utc = value => value.slice(0, 16).replace("T", " ");
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function link(url, text, cls) {
  const a = el("a", text + " ↗", cls);
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}

const icons = {
  "케이뱅크": "kbank", "카카오뱅크": "kakao", "토스뱅크": "toss", "미래에셋증권": "mirae",
  USDC: "usdc", USDT: "usdt", USDe: "usde"
};

function identity(key, caption, name) {
  const info = el("div", "", "info");
  const title = el("div");
  title.append(el("small", caption), el("h2", name));
  const mark = el("span", key === "USD1" ? "$1" : key.slice(0, 1), "mark");
  mark.setAttribute("aria-hidden", "true");
  if (icons[key]) {
    const image = el("img");
    image.alt = "";
    image.src = "../assets/img/savings/" + icons[key] + ".svg";
    image.onerror = () => image.remove();
    mark.append(image);
  }
  info.append(mark, title);
  return info;
}

function productRow(p) {
  const row = el("article");
  const info = identity(p.bank, p.bank + " · " + p.term, p.name);
  const price = el("div", "", "price");
  const label = p.term === "CMA" ? "수익률" : p.tier ? "해당 구간" : "기본";
  const base = el("strong", percent(p.rate));
  if (p.max && $("sort").value === "최고금리순") {
    price.append(el("small", "최고"), el("strong", percent(p.max)), el("b", "기본 " + percent(p.rate)));
  } else {
    price.append(el("small", label), base);
    if (p.max) price.append(el("b", "최고 " + percent(p.max)));
    if (p.tier) price.append(el("b", "초과분 " + percent(p.tier)));
  }
  const more = el("details");
  more.append(el("summary", p.terms), el("p", p.detail));
  if (p.source) more.append(link(p.source, "공식 고시"));
  row.append(info, more, price, link(p.url, "가입 안내", "go"));
  return row;
}

function coinRow(asset, offers) {
  const row = el("article", "", "coin");
  const info = identity(asset.symbol, asset.name, asset.symbol);
  const price = el("div", "", "price");
  price.append(el("small", "기본 APR"));
  if (asset.apr != null) {
    price.append(el("strong", "약 " + percent(asset.apr)), link(asset.source, asset.asOf + " 공지"));
  } else price.append(link(asset.url, "공식 조회"));
  const promos = el("div", "", "promos");
  if (!offers.length) promos.append(el("p", "확인된 프로모션 없음"));
  for (const offer of offers) {
    const detail = el("details");
    const summary = el("summary");
    summary.append(el("span", offer.status, offer.status === "예정" ? "future" : "active"),
      el("span", offer.kind + " · " + offer.rate));
    detail.append(summary, el("p", utc(offer.start) + " ~ " + utc(offer.end) + " 직전 (UTC)", "period"),
      el("p", offer.terms), link(offer.source, "행사 원문"));
    promos.append(detail);
  }
  row.append(info, promos, price, link(asset.url, "Earn 보기", "go"));
  return row;
}

function render() {
  if (!data) return;
  const query = $("search").value.toLowerCase().replace(/\s/g, "");
  const matches = text => text.toLowerCase().replace(/\s/g, "").includes(query);
  const now = Date.now();
  let rows;
  if (tab === "earn") {
    // Re-evaluate the visible page when the next offer starts or expires.
    clearTimeout(rollover);
    const changes = data.assets.flatMap(asset => asset.offers.flatMap(o => [Date.parse(o.start), Date.parse(o.end)]));
    changes.push(Date.parse(data.checkedAt) + 86400000);
    const next = Math.min(...changes.filter(t => t > now));
    if (Number.isFinite(next)) rollover = setTimeout(render, Math.min(next - now + 1, 2147483647));
    const stale = now - Date.parse(data.checkedAt) >= 86400000;
    $("stamp").textContent = utc(data.checkedAt) + " UTC 확인 · 매일 09:00 UTC" + (stale ? " · 갱신 지연" : "");
    rows = data.assets.filter(a => matches(a.symbol + a.name)).flatMap(asset => {
      const offers = offersAt(asset, now).filter(o => filter === "전체" || filter === o.status);
      return offers.length || filter === "전체" ? [coinRow(asset, offers)] : [];
    });
  } else {
    $("stamp").textContent = data.checked + " 확인";
    rows = comparison(data[tab], filter, $("sort").value)
      .filter(p => matches(p.bank + p.name)).map(productRow);
  }
  $("count").textContent = (tab === "earn" ? "자산 " : "상품 ") + rows.length + "개";
  const empty = filter === "예정" && !query ? "공식 발표에서 확인한 예정 행사가 없습니다." : "조건에 맞는 결과가 없습니다.";
  $("results").replaceChildren(...(rows.length ? rows : [el("p", empty, "empty")]));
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
  $("note").textContent = config.note;
  $("sources").hidden = earn;
  $("binance").hidden = !earn;
  $("search").value = "";
  $("search").placeholder = earn ? "코인 검색" : "금융사 · 상품 검색";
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
  $("count").textContent = "불러오는 중…";
  $("stamp").textContent = "";
  $("basis").textContent = earn ? "Binance · 연환산" : "세전 · 연 기준";
  $("results").replaceChildren();
  window.scrollTo({top: 0, behavior: "instant"});
  try {
    const result = await window.MS.getJSON(earn ? "./earn.json" : "./products.json");
    if (current !== tab) return;
    data = result;
    render();
  } catch {
    if (current !== tab) return;
    $("count").textContent = "목록을 불러오지 못했습니다.";
    const retry = el("button", "다시 시도");
    retry.onclick = show;
    $("results").replaceChildren(retry);
  }
}

$("search").oninput = $("sort").onchange = render;
window.addEventListener("hashchange", show);
document.querySelectorAll("footer nav a[href^='#']").forEach(a => {
  a.onclick = () => { if (a.hash === "#" + tab) window.scrollTo(0, 0); };
});
show();
