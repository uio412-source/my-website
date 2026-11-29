"""Run from repo root: python -m unittest tools.data.test_hot_deals_collect"""
from datetime import date
from pathlib import Path
import json
import tempfile
import unittest

if __package__:
    from . import hot_deals, hot_deals_collect as collect, inbox
    from .hot_deals_collect import FetchResult, Fetcher
else:
    import hot_deals, hot_deals_collect as collect, inbox
    from hot_deals_collect import FetchResult, Fetcher


PPOMPPU_RSS = """<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0"><channel>
<title>뽐뿌게시판</title>
<item>
  <title>[스팀] 월렛 기프트카드 10,000원 (9,600원)</title>
  <link>http://www.ppomppu.co.kr/zboard/view.php?id=ppomppu&amp;no=752001</link>
  <description>스팀 한국 스토어 https://store.steampowered.com/app/1145360/Hades/?cc=kr&amp;l=koreana 안내</description>
  <pubDate>Sun, 29 Nov 2026 01:00:00 GMT</pubDate>
  <author>tester</author>
</item>
<item>
  <title>[네이버] 햇반 12개 (9,900원/무료)</title>
  <link>http://www.ppomppu.co.kr/zboard/view.php?id=ppomppu&amp;no=752002</link>
  <description>식품 딜입니다</description>
  <pubDate>Sun, 29 Nov 2026 02:00:00 GMT</pubDate>
</item>
<item>
  <title>깨진 링크</title>
  <link>https://example.test/not-a-post</link>
  <description>무시</description>
</item>
</channel></rss>
""".encode()

RULI_RSS = """<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>루리웹</title>
<item>
  <title>[스토브] 아웃브레이크 브레이커 무료</title>
  <link>https://bbs.ruliweb.com/market/board/1020/read/109462</link>
  <description>게임</description>
  <pubDate>Sun, 29 Nov 2026 18:25:42 +0900</pubDate>
</item>
<item>
  <title>같은 글 중복</title>
  <link>https://bbs.ruliweb.com/market/board/1020/read/109462</link>
</item>
</channel></rss>
""".encode()

DAMOANG_RSS = """<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>알뜰구매</title>
<item>
  <title>갤럭시 버즈 특가</title>
  <link>https://damoang.net/economy/83654</link>
  <pubDate>Sun, 29 Nov 2026 09:00:00 GMT</pubDate>
</item>
</channel></rss>
""".encode()


class FakeOpen:
    def __init__(self, mapping, attempts=None):
        self.mapping = mapping
        self.attempts = attempts if attempts is not None else {}

    def __call__(self, url):
        self.attempts[url] = self.attempts.get(url, 0) + 1
        value = self.mapping[url]
        if callable(value):
            return value(self.attempts[url])
        return value


class CollectorTests(unittest.TestCase):
    def test_parse_and_normalize(self):
        rows, fields = collect.parse_rss(PPOMPPU_RSS, "ppomppu", "ppomppu")
        self.assertIn("title", fields)
        self.assertEqual(len(rows), 2)
        first = rows[0]
        self.assertEqual(first["communityUrl"], "https://www.ppomppu.co.kr/zboard/view.php?id=ppomppu&no=752001")
        self.assertEqual(first["categoryGuess"], "gift-card")
        self.assertTrue(first["priority"])
        self.assertEqual(first["merchantUrls"], ["https://store.steampowered.com/app/1145360/Hades/?cc=kr&l=koreana"])
        self.assertTrue(first["publishedAt"].startswith("2026-11-29T10:00:00+09:00"))
        self.assertIsNone(rows[1]["categoryGuess"])
        self.assertFalse(rows[1]["priority"])

    def test_ruliweb_damoang_and_dedupe(self):
        ruli, _ = collect.parse_rss(RULI_RSS, "ruliweb", "ruliweb")
        self.assertEqual(len(ruli), 2)
        self.assertEqual(ruli[0]["communityUrl"], "https://bbs.ruliweb.com/market/board/1020/read/109462")
        damo, _ = collect.parse_rss(DAMOANG_RSS, "damoang", "damoang")
        self.assertEqual(damo[0]["categoryGuess"], "electronics")
        fake = FakeOpen({
            collect.SOURCES[0]["url"]: FetchResult(200, PPOMPPU_RSS, "application/rss+xml", collect.SOURCES[0]["url"]),
            collect.SOURCES[2]["url"]: FetchResult(200, RULI_RSS, "application/rss+xml", collect.SOURCES[2]["url"]),
            collect.SOURCES[3]["url"]: FetchResult(200, DAMOANG_RSS, "application/rss+xml", collect.SOURCES[3]["url"]),
        })
        doc = collect.collect(["ppomppu", "ruliweb", "damoang"], fetcher=Fetcher(opener=fake))
        urls = [c["communityUrl"] for c in doc["candidates"]]
        self.assertEqual(urls.count("https://bbs.ruliweb.com/market/board/1020/read/109462"), 1)
        self.assertEqual(doc["type"], "hot-deal-candidates")
        self.assertTrue(all(src["ok"] for src in doc["sources"]))
        self.assertEqual(sum(src["items"] for src in doc["sources"]), 5)  # before unique: 2+2+1, unique 4
        self.assertEqual(len(doc["candidates"]), 4)

    def test_source_failure_is_isolated(self):
        def blocked(_n):
            return FetchResult(status=430, error="HTTP 430")

        def ok(_n):
            return FetchResult(200, DAMOANG_RSS, "application/rss+xml")

        mapping = {
            collect.SOURCES[0]["url"]: blocked,
            collect.SOURCES[3]["url"]: ok,
        }
        # wrap callables as FakeOpen supports
        fake = FakeOpen({
            collect.SOURCES[0]["url"]: FetchResult(status=430, error="HTTP 430"),
            collect.SOURCES[3]["url"]: FetchResult(200, DAMOANG_RSS, "application/rss+xml"),
        })
        doc = collect.collect(["ppomppu", "damoang"], fetcher=Fetcher(opener=fake))
        by_id = {s["id"]: s for s in doc["sources"]}
        self.assertFalse(by_id["ppomppu"]["ok"])
        self.assertEqual(by_id["ppomppu"]["status"], 430)
        self.assertTrue(by_id["damoang"]["ok"])
        self.assertEqual(len(doc["candidates"]), 1)

    def test_no_retry_on_403_retry_on_timeout(self):
        def once_timeout_then_ok(n):
            if n == 1:
                return FetchResult(status=0, error="TimeoutError: timed out")
            return FetchResult(200, DAMOANG_RSS, "application/rss+xml")

        attempts = {}
        fake = FakeOpen({collect.SOURCES[3]["url"]: once_timeout_then_ok}, attempts)
        doc = collect.collect(["damoang"], fetcher=Fetcher(opener=fake))
        self.assertTrue(doc["sources"][0]["ok"])
        self.assertEqual(attempts[collect.SOURCES[3]["url"]], 2)

        attempts403 = {}
        fake403 = FakeOpen({collect.SOURCES[4]["url"]: FetchResult(status=403, error="HTTP 403")}, attempts403)
        doc = collect.collect(["slickdeals"], fetcher=Fetcher(opener=fake403))
        self.assertFalse(doc["sources"][0]["ok"])
        self.assertEqual(attempts403[collect.SOURCES[4]["url"]], 1)

    def test_probe_and_unknown_source(self):
        fake = FakeOpen({collect.SOURCES[3]["url"]: FetchResult(200, DAMOANG_RSS, "application/rss+xml")})
        doc = collect.collect(["damoang", "no-such"], fetcher=Fetcher(opener=fake))
        text = collect.format_probe(doc)
        self.assertIn("damoang\t200\tyes", text)
        self.assertIn("no-such", text)
        self.assertIn("unknown source", text)

    def test_guess_category(self):
        self.assertEqual(collect.guess_category("유튜브 프리미엄 할인"), "subscription")
        self.assertEqual(collect.guess_category("에어팟 프로"), "electronics")
        self.assertIsNone(collect.guess_category("햇반 12개"))

    def test_price_condition_and_multi_item_regressions(self):
        for title, body in [
            ("Uber Eats $6.90 Off $15+ (Valid thru 11/30)", "Courtesy of Netflix"),
            ("Uber Eats app offer", "$15 minimum order"),
            ("[버거킹] 와퍼주니어 2900원 & 롱치킨버거 3500원 (11/30~12/13)", ""),
            ("주문 할인 안내", "2,000원 할인"),
            ("이어폰 9,900원 + 배송비 3,000원", ""),
            ("키보드 9,900원부터", ""),
            ("네이버페이 상품권 5만원권", ""),
            ("$100 Apple Gift Card Deal", ""),
            ("상품 설명", "본 가격 외 사은품은 19,900원 상당"),
        ]:
            with self.subTest(title=title, body=body):
                self.assertIsNone(collect.parse_posted_price(title, body))
        self.assertEqual(collect.parse_posted_price("버즈 공지", "판매가: 99,900원"), (99900, "KRW"))
        self.assertEqual(collect.parse_posted_price("AirPods $99.99 + Free Shipping"), (99.99, "USD"))
        self.assertEqual(collect.parse_posted_price("갤럭시 버즈 99,000원 (쿠폰 적용)"), (99000, "KRW"))
        self.assertEqual(collect.parse_posted_price("네이버페이 상품권 5만원권 (47,500원)"), (47500, "KRW"))

    def test_category_uses_product_title_only(self):
        self.assertIsNone(collect.guess_category("Uber Eats offer"))
        self.assertIsNone(collect.guess_category("프리미엄 햇반"))
        self.assertEqual(collect.guess_category("갤럭시 버즈"), "electronics")
        self.assertEqual(collect.guess_category("Google AI Pro 1년"), "subscription")

    def test_priority_category_beats_recency_and_then_prefers_newer_posts(self):
        base = {"summary": "", "source": "damoang", "community": "damoang", "merchantUrls": []}
        older = "2026-11-29T01:00:00+09:00"
        newer = "2026-11-29T05:00:00+09:00"
        rows = [
            dict(base, title="햇반 12개 9,900원", communityUrl="https://damoang.net/economy/1",
                 publishedAt=newer, priority=True, categoryGuess="subscription"),
            dict(base, title="갤럭시 버즈 99,000원", summary="사은품으로 상품권 증정", communityUrl="https://damoang.net/economy/2",
                 publishedAt=older, priority=False, categoryGuess="other"),
            dict(base, title="Google One 연간 19,900원", communityUrl="https://damoang.net/economy/3",
                 publishedAt=newer),
        ]
        with tempfile.TemporaryDirectory() as tmp:
            payload, _ = collect.emit_inbox({"candidates": rows}, inbox_dir=Path(tmp), today="2026-11-29", limit=2)
        self.assertEqual([(d["id"], d["category"]) for d in payload["deals"]],
                         [("damoang-3", "subscription"), ("damoang-2", "electronics")])

    def test_parse_posted_price_and_emit_inbox(self):
        self.assertEqual(collect.parse_posted_price("햇반 12개 (9,900원/무료)"), (9900, "KRW"))
        self.assertEqual(collect.parse_posted_price(
            "교동식 차돌짬뽕 400g 3팩 (11,900원/네멤무배)",
            "쿠폰 적용 시 3팩 11,900원, 4팩 구매 기준 팩당 3,725원입니다",
        ), (11900, "KRW"))
        self.assertEqual(collect.parse_posted_price("월렛 10,000원 (9,600원)"), (9600, "KRW"))
        self.assertEqual(collect.parse_posted_price("1.2만원 특가"), (12000, "KRW"))
        self.assertEqual(collect.parse_posted_price("AirPods $14.99"), (14.99, "USD"))
        self.assertIsNone(collect.parse_posted_price("가격 없음"))
        doc = collect.collect(["ppomppu"], fetcher=Fetcher(opener=FakeOpen({
            collect.SOURCES[0]["url"]: FetchResult(200, PPOMPPU_RSS, "application/rss+xml"),
        })))
        payload, stats = collect.emit_inbox(doc, inbox_dir=Path("/tmp/empty-hot-deals-inbox"), today="2026-11-29")
        self.assertEqual([d["id"] for d in payload["deals"]], ["ppomppu-752002"])
        deal = payload["deals"][0]
        self.assertEqual(deal["price"], 9900)
        self.assertEqual(deal["currency"], "KRW")
        self.assertIs(deal["priceVerified"], False)
        self.assertEqual(deal["url"], deal["communityUrl"])
        self.assertIn("한국 커뮤니티 게시가", deal["summary"])
        self.assertEqual(stats["skippedGame"], 1)
        problems = inbox.Problems()
        hot_deals.check(payload, "data/inbox/hot-deals/2026-11-29-ppomppu-grok.json", problems, today=date(2026, 11, 29))
        self.assertEqual(problems, [])
        # existing inbox id is skipped
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            (folder / "2026-11-29-ppomppu-grok.json").write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
            again, stats2 = collect.emit_inbox(doc, inbox_dir=folder, today="2026-11-29")
            self.assertEqual(again["deals"], [])
            self.assertEqual(stats2["skippedDuplicate"], 1)


if __name__ == "__main__":
    unittest.main()
