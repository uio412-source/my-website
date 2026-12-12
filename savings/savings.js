import { offersAt, comparison, earnComparable } from "./model.js";

const $ = id => document.getElementById(id);
const tabs = {
  deposit: { title: "예금", amount: 1000, unit: "만원", label: "예치액", basis: "연 금리",
    assumption: "예치액 기준 예상 세전 만기 이자. 기본금리와 공시 한도를 적용합니다." },
  saving: { title: "적금", amount: 100, unit: "만원", label: "월 납입액", basis: "연 금리",
    assumption: "월 납입액과 납입 주기 기준 예상 세전 만기 이자. 우대금리는 제외합니다." },
  parking: { title: "파킹(CMA)", amount: 1000, unit: "만원", label: "잔액", basis: "연 금리·수익률",
    assumption: "잔액을 1년간 유지할 때의 세전 추정치. 공시 잔액 구간을 반영합니다." },
  earn: { title: "Earn", amount: 1000, unit: "개씩", label: "코인", basis: "APR",
    assumption: "코인별 같은 수량을 30일 보유할 때의 추정치. 일반 구간 우대만 기간·한도 안에서 반영하고 VIP·신규·보유 보상은 제외합니다." }
};
const balances = {};
const icons = {
  "케이뱅크": "kbank", "카카오뱅크": "kakao", "토스뱅크": "toss", "미래에셋증권": "mirae",
  USDC: "usdc", USDT: "usdt", USDe: "usde"
};
let tab, data, rollover, request = 0;
const percent = n => n.toFixed(2) + "%";
const day = date => new Date(date).toISOString().slice(5, 10).replace("-", "/");
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}

function row({key, name, rate, extra, limit, period, periodNote, url, upcoming, asOf}) {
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
  const term = el("span", period, "term");
  if (periodNote) term.title = periodNote;
  meta.append(el("span", limit, "limit"), term);
  if (limit === "—") meta.classList.add("no-limit");
  if (period === "—") meta.classList.add("no-period");
  a.append(mark, title, price, meta);
  return a;
}

function domestic(p) {
  const rate = percent(p.rate);
  const variants = p.periods.length > 1 ? p.periods.map(period => period + " " + percent(p.rates[period])).join(" · ") : "";
  const months = p.periods.every(term => term.endsWith("개월"));
  let extra = p.max ? "최고 " + percent(p.max) : "";
  if (variants) extra = p.term + " 기준";
  if (p.tier) extra = "초과분 " + percent(p.tier);
  return row({ key: p.bank, name: p.name, url: p.url, rate, extra, limit: p.limit,
    period: tab === "parking" ? "수시" : variants && months ? p.periods.map(t => t.slice(0, -2)).join("·") + "개월" : p.term,
    periodNote: variants, asOf: data.checked });
}

function coins(asset, now, amount) {
  const offers = offersAt(asset, now);
  const apr = asset.apr == null ? "변동" : "약 " + percent(asset.apr);
  const stale = now - Date.parse(data.checkedAt) >= 86400000;
  return (offers.length ? offers : [null]).map(o => {
    const upcoming = o?.status === "예정";
    const period = o ? (o.duration ? o.duration + " · " : "") +
      (upcoming ? day(o.start) : "") + "~" + day(Date.parse(o.end) - 1) : "—";
    return {
      key: asset.symbol, name: asset.symbol + (o ? " · " + o.kind : ""), url: asset.url,
      rate: stale ? "확인 필요" : apr, extra: o?.rate, upcoming, limit: o?.limit ?? "—", period,
      apr: stale ? null : asset.apr, score: earnComparable(asset, o, amount, stale, now),
      asOf: asset.asOf ?? data.checkedAt.slice(0, 10)
    };
  });
}

function render() {
  if (!data) return;
  const now = Date.now();
  const best = $("sort").value === "best";
  $("balance-field").hidden = !best;
  const amount = Number($("balance").value) * (tab === "earn" ? 1 : 10000);
  let rows;
  if (tab === "earn") {
    clearTimeout(rollover);
    const changes = data.assets.flatMap(asset => asset.offers.flatMap(o => [Date.parse(o.start), Date.parse(o.end)]));
    changes.push(Date.parse(data.checkedAt) + 86400000);
    const next = Math.min(...changes.filter(t => t > now));
    if (Number.isFinite(next)) rollover = setTimeout(render, Math.min(next - now + 1, 2147483647));
    const value = best ? "score" : "apr";
    rows = data.assets.flatMap(asset => coins(asset, now, amount)).sort((a, b) =>
      (b[value] ?? -Infinity) - (a[value] ?? -Infinity) || 0
    ).map(row);
  } else {
    rows = comparison(data[tab], tab, $("sort").value, amount).map(domestic);
  }
  $("results").replaceChildren(...(rows.length ? rows : [el("p", "해당 상품 없음")]));
}

async function show() {
  clearTimeout(rollover);
  const hash = location.hash.slice(1);
  tab = Object.hasOwn(tabs, hash) ? hash : "deposit";
  const current = ++request;
  const config = tabs[tab];
  const earn = tab === "earn";
  data = null;
  document.title = config.title + " · Mr. Savings";
  $("title").textContent = config.title;
  $("balance").value = balances[tab] ?? config.amount;
  $("balance-label").textContent = config.label;
  $("balance-unit").textContent = config.unit;
  $("balance").setAttribute("aria-label", config.label + " (" + config.unit + ")");
  $("balance-field").title = config.assumption;
  $("balance-field").hidden = $("sort").value !== "best";
  $("sort").title = config.assumption;
  for (const a of document.querySelectorAll('nav a[href^="#"]')) {
    if (a.hash === "#" + tab) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  $("basis").textContent = config.basis;
  $("results").replaceChildren();
  window.scrollTo({top: 0, behavior: "instant"});
  try {
    const result = await window.MS.getJSON(earn ? "./earn.json" : "./products.json");
    if (current !== request) return;
    data = result;
    render();
  } catch {
    if (current !== request) return;
    const retry = el("button", "다시 시도");
    retry.onclick = show;
    $("results").replaceChildren(retry);
  }
}

$("sort").onchange = () => {
  $("balance-field").hidden = $("sort").value !== "best";
  render();
};
$("balance").oninput = () => { balances[tab] = $("balance").value; render(); };
window.addEventListener("hashchange", show);
document.querySelectorAll("footer nav a[href^='#']").forEach(a => {
  a.onclick = () => { if (a.hash === "#" + tab) window.scrollTo(0, 0); };
});
show();
