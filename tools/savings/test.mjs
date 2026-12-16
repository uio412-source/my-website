import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { comparison, offersAt } from "../../savings/model.js";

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
      for (const url of [p.url, p.source ?? p.url]) assert.equal(new URL(url).protocol, "https:");
      const values = Object.values(p.rates);
      assert.ok(values.length && values.every(Number.isFinite));
      if (kind === "saving") assert.ok(p.max >= Math.max(...values));
      if (p.tier != null) assert.ok(Number.isFinite(p.tier) && p.rates["파킹"] != null);
    }
  }
});

test("선택 기간 없는 상품 제외 및 기본·최고금리 분리", () => {
  const a = { rates: { "12개월": 2 }, max: 4 };
  const b = { rates: { "6개월": 1, "12개월": 3 }, max: 3 };
  assert.deepEqual(comparison([a, b], "6개월", "기본금리순").map(p => p.rate), [1]);
  assert.equal(comparison([a, b], "12개월", "기본금리순")[0].rate, 3);
  assert.equal(comparison([a, b], "12개월", "최고금리순")[0].rate, 2);
});

test("필수 자산, 출처, APR 공지일과 UTC 기간", () => {
  assert.ok(isUTC(earn.checkedAt));
  const symbols = new Set(earn.assets.map(a => a.symbol.toUpperCase()));
  assert.equal(symbols.size, earn.assets.length);
  for (const s of ["U", "USDT", "USDC", "USD1", "USDE"]) assert.ok(symbols.has(s));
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
