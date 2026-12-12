const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const vm = require("node:vm");

const root = resolve(__dirname, "../..");
const source = readFileSync(resolve(root, "assets/js/ungjup.js"), "utf8");
const stats = source.slice(source.indexOf("  const CRASHES ="), source.indexOf("  const depthBand ="));
const evaluate = (rows) => vm.runInNewContext(stats + "\ncrashStats(rows)", { rows });
const load = (path) => JSON.parse(readFileSync(path, "utf8")).rows;
const approx = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, `${a} != ${b}`);

for (const [i, key] of ["gld", "qqq"].entries()) {
  const path = process.argv[i + 2] || resolve(root, `data/ungjup/${key}.json`);
  if (key === "qqq" && !process.argv[i + 2]) continue; // QQQ is generated on deployment
  const rows = load(path);
  const { list } = evaluate(rows);
  for (const row of list) {
    const def = [...stats.matchAll(/^\s*\["([^"]+)", "([\d-]+)", "([\d-]+)", "([\d-]+)"\],$/gm)].find((m) => m[1] === row.name);
    const candidates = rows.d.map((d, i) => ({ d, c: rows.c[i] })).filter(({d,c}) => d >= def[3] && d <= def[4] && Number.isFinite(c) && c > 0);
    candidates.sort((a,b) => a.c - b.c || a.d.localeCompare(b.d));
    assert.equal(row.trough, candidates[0].d);
  }
  assert.ok(list.length >= 10);
  if (key === "gld") {
    const lehman = list.find((r) => r.d === "2008-09-15");
    assert.equal(lehman.trough, "2007-07-05");
    approx(lehman.trough_f[3], 91.23 / 64.42 - 1);
    const tariffs = list.find((r) => r.d === "2025-04-02");
    assert.equal(tariffs.trough, "2025-02-03");
    assert.equal(tariffs.dd, null);
    assert.equal(tariffs.peak, null);
    assert.equal((tariffs.trough_f[3] * 100).toFixed(1), "74.8");
  }
  console.log(key, list.length, list.filter(r => ["2008-09-15", "2025-04-02"].includes(r.d)));
}

// First occurrence on ties; calendar month-end clamp; absent follow-up.
const synthetic = evaluate({d:["2025-01-31","2025-02-03","2025-02-21","2025-03-31","2025-04-30","2025-06-02","2025-08-01"], c:[10,12,5,5,6,8,9]}).list.at(-1);
assert.equal(synthetic.trough, "2025-02-21");
assert.equal(synthetic.peak, "2025-02-03");
approx(synthetic.trough_f[0], 0);
assert.equal(synthetic.trough_f[3], null);
const eom = evaluate({d:["2025-01-31","2025-02-03","2025-03-31","2025-04-30","2025-05-01","2025-06-02"], c:[20,12,5,6,7,8]}).list.at(-1);
approx(eom.trough_f[0], 0.2);
assert.equal(evaluate({ d:["2025-01-31","2025-03-31","2025-04-30"], c:[20,5,8]}).list.length, 0);
