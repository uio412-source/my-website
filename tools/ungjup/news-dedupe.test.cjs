// 관심종목 뉴스: 같은 기사를 언론사만 바꿔 실은 것을 하나로 묶는지 확인
// 실행: node tools/ungjup/news-dedupe.test.cjs
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const vm = require("node:vm");

const root = resolve(__dirname, "../..");
const source = readFileSync(resolve(root, "assets/js/watchlist.js"), "utf8");
const part = source.slice(source.indexOf("  const newsKey ="), source.indexOf("  const moreText ="));
assert.ok(part.includes("dedupeNews"), "watchlist.js에서 뉴스 묶음 코드를 찾지 못함");
const api = vm.runInNewContext(part + "\n({ newsKey, bigrams, sameStory, dedupeNews })");
const art = (title, source, time = "2026-12-01T00:00:00Z") => {
  const key = api.newsKey(title);
  return { title, source, time, key, grams: api.bigrams(key) };
};

// 같은 기사 (제목 표현만 다름)
assert.ok(api.sameStory(art("유나이티드헬스그룹 주가, 오늘 왜 하락하나?"), art("유나이티드헬스그룹 주가, 오늘 하락하는 이유는?")));
assert.ok(api.sameStory(art("[게시판] 우리금융, 계열사 AI 성과 공유…'AI Day' 개최"), art("[금융지주 풍향계] 우리금융, 계열사 AI 성과 공유 ‘AI Day’ 개최 外")));
// 다른 기사 (같은 회사·주제지만 내용이 다름)
assert.ok(!api.sameStory(art("엔비디아 반사이익 기대했는데…브로드컴에 무슨 일이 [월가 업&다운]"), art("AMD·브로드컴, 엔비디아 스캔들로 반사이익 기대")));
assert.ok(!api.sameStory(art("카카오뱅크, 애플페이 도입…국내 은행권 최초"), art("[단독]카카오뱅크, 애플페이 서비스 시작")));

// 묶으면 먼저 온(최신) 기사가 남고, 다른 언론사 수를 셈
const merged = api.dedupeNews([
  art("한국애브비, 아큅타® 성인 편두통 급성치료 적응증 확대 기자간담회 개최", "A"),
  art("한국애브비, 아큅타 급성치료 적응증 확대 간담회 개최", "B"),
  art("한국애브비, 아큅타 급성치료 적응증 확대 간담회 개최", "B"),
  art("애브비 3분기 실적 발표", "C"),
]);
assert.equal(merged.length, 2);
assert.equal(merged[0].source, "A");
assert.equal(merged[0].others.join(","), "B");

// 배포 데이터 전체에서: 묶인 뒤에는 같은 종목 안에 같은 기사가 남지 않음
const items = JSON.parse(readFileSync(resolve(root, "data/ungjup/news.json"), "utf8")).items;
const by = new Map();
for (const n of items) (by.get(n.symbol) || by.set(n.symbol, []).get(n.symbol)).push(art(n.title, n.source, n.time));
let before = 0, after = 0;
for (const list of by.values()) {
  const out = api.dedupeNews(list);
  before += list.length; after += out.length;
  for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) assert.ok(!api.sameStory(out[i], out[j]));
}
console.log(`뉴스 ${before}건 → 같은 기사 묶은 뒤 ${after}건`);
