import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { comparison, offersAt, savingsScore, earnComparable } from "../../savings/model.js";

const read = name => JSON.parse(readFileSync(new URL("../../savings/" + name + ".json", import.meta.url), "utf8"));
const products = read("products");
const earn = read("earn");
const isUTC = date => /Z$/.test(date) && Number.isFinite(Date.parse(date));
const binance = url => assert.equal(new URL(url).origin, "https://www.binance.com");

test("상품별 공개 금리, 공식 링크와 구간", () => {
  for (const kind of ["deposit", "saving", "parking"]) {
    assert.ok(products[kind].length);
    for (const p of products[kind]) {
      assert.ok(p.name && p.limit && p.terms && p.bank && p.detail);
      for (const url of [p.url, p.source ?? p.url, p.limitSource ?? p.url]) assert.equal(new URL(url).protocol, "https:");
      const values = Object.values(p.rates);
      assert.ok(values.length && values.every(Number.isFinite));
      if (kind === "saving") assert.ok(p.max >= Math.max(...values));
      if (p.tier != null) assert.ok(Number.isFinite(p.tier) && p.rates["파킹"] != null);
    }
  }
});

test("기간으로 상품을 숨기지 않고 한 상품에 공시 기간을 모아 표시", () => {
  const items = [{ name: "가", rates: { "12개월": 2, "6개월": 4.5 } },
    { name: "나", rates: { "6개월": 1, "12개월": 3 } }];
  const result = comparison(items, "deposit", "rate");
  assert.equal(result.length, 2);
  assert.equal(result[0].rate, 4.5);
  assert.equal(result[0].term, "6개월");
  assert.deepEqual(new Set(result[0].periods), new Set(["6개월", "12개월"]));
});

test("금리·한도순은 같은 예치액의 예상 이자, 가입 최소액과 기간을 반영", () => {
  const a = { name: "높은 금리, 낮은 한도", rates: { "12개월": 5 }, compare: { cap: 1000000, minimum: 100000 } };
  const b = { name: "낮은 금리, 넓은 한도", rates: { "12개월": 3, "3개월": 4 }, compare: { cap: 10000000 } };
  const c = { name: "한도 미확인", rates: { "12개월": 9 } };
  const items = [a, b, c];
  assert.deepEqual(comparison(items, "deposit", "rate").map(x => x.name), [c.name, a.name, b.name]);
  const sorted = comparison(items, "deposit", "best", 10000000);
  assert.deepEqual(sorted.map(x => x.name), [b.name, a.name, c.name]);
  assert.deepEqual(sorted.map(x => x.score), [300000, 50000, null]);
  assert.equal(sorted[0].term, "12개월");
  assert.equal(comparison([a], "deposit", "best", 50000)[0].score, null);
});

test("파킹 금리는 초과 구간에만 적용, 적금 일시납으로 오인하지 않음", () => {
  assert.equal(savingsScore({ rate: 2, tier: 3, term: "파킹", compare: {
    tierThreshold: 1000, unlimited: true
  } }, "parking", 2000), 50);
  assert.equal(savingsScore({ rate: 4, term: "12개월", compare: {
    frequency: "monthly", cap: 100000
  } }, "saving", 300000), 26000);
  const a = products.saving.find(p => p.name === "26주적금");
  const result = comparison([a], "saving", "best", 100000)[0];
  assert.equal(result.score, null);
  assert.ok(comparison([a], "saving", "best", 1000000)[0].score > 0);
});

test("Earn은 일반 구간 한도와 남은 기간만 적용하고 미확인·VIP·신규 우대를 부풀리지 않음", () => {
  const now = Date.parse("2026-12-12T00:00:00Z");
  const asset = { apr: 2 };
  const base = 10000 * 0.02 * 30 / 365;
  const offer = { kind: "구간 우대", rate: "+3%p · VIP +4%p", limit: "5천 · VIP 5만 USDC",
    status: "진행 중", end: "2026-12-22T00:00:00Z" };
  assert.ok(Math.abs(earnComparable(asset, offer, 10000, false, now) - (base + 5000 * .03 * 10 / 365)) < 1e-10);
  assert.equal(earnComparable(asset, { ...offer, kind: "신규" }, 10000, false, now), base);
  assert.equal(earnComparable(asset, { ...offer, status: "예정" }, 10000, false, now), base);
  assert.equal(earnComparable({ apr: null }, offer, 10000, false, now), null);
  assert.equal(earnComparable(asset, offer, 10000, true, now), null);
});

test("필수 자산, 출처, APR 공지일과 UTC 기간", () => {
  assert.ok(isUTC(earn.checkedAt));
  const symbols = new Set(earn.assets.map(a => a.symbol));
  assert.equal(symbols.size, earn.assets.length);
  for (const s of ["U", "USDT", "USDC", "USD1", "USDe"]) assert.ok(symbols.has(s));
  for (const a of earn.assets) {
    binance(a.url);
    if (a.apr !== null) {
      assert.ok(Number.isFinite(a.apr) && Date.parse(a.asOf) <= Date.parse(earn.checkedAt));
      binance(a.source);
    }
    for (const offer of a.offers) {
      binance(offer.source);
      assert.ok(offer.limit && offer.rate && offer.kind && offer.terms);
      assert.ok(isUTC(offer.start) && isUTC(offer.end) && Date.parse(offer.start) < Date.parse(offer.end));
    }
  }
});

test("시작 직전 예정, 정각 진행, 종료 정각 제외", () => {
  const start = "2027-01-01T00:00:00Z", end = "2027-01-02T00:00:00Z";
  const coin = { offers: [{ start, end }] };
  assert.equal(offersAt(coin, Date.parse(start) - 1)[0].status, "예정");
  assert.equal(offersAt(coin, Date.parse(start))[0].status, "진행 중");
  assert.deepEqual(offersAt(coin, Date.parse(end)), []);
});

test("상단 네 탭과 정렬 모드가 있고 기간 필터는 없으며 원래 상품은 유지", () => {
  const html = readFileSync(new URL("../../savings/index.html", import.meta.url), "utf8");
  const tabs = html.match(/<nav class="savings-tabs"[^>]*>([\s\S]*?)<\/nav>/)[1];
  assert.deepEqual([...tabs.matchAll(/href="#([^"]+)"/g)].map(m => m[1]), ["deposit", "saving", "parking", "earn"]);
  assert.match(html, /value="rate">금리순<\/option>/);
  assert.match(html, /value="best">금리·한도순<\/option>/);
  assert.doesNotMatch(html, /id="filters"/);
  for (const kind of ["deposit", "saving", "parking"]) {
    assert.equal(comparison(products[kind], kind, "rate").length, products[kind].length);
    assert.equal(comparison(products[kind], kind, "best", 1000000).length, products[kind].length);
  }
});
