"""Run from repo root: python -m unittest tools.data.test_hot_deals"""
import copy
from datetime import date
from pathlib import Path
import unittest

if __package__:
    from . import hot_deals, inbox
else:
    import hot_deals, inbox


TODAY = date(2026, 11, 29)
SAMPLE = {
    "type": "hot-deals", "collectedAt": "2026-11-29", "collector": "Grok",
    "deals": [{
        "id": "steam-hades-1145360", "title": "Hades", "category": "other",
        "price": 6750, "currency": "KRW", "summary": "한국 Steam에서 할인.",
        "url": "https://store.steampowered.com/app/1145360/Hades/?cc=kr&l=koreana",
        "community": "slickdeals",
        "communityUrl": "https://slickdeals.net/f/20397075-hades-steam",
        "verifiedAt": "2026-11-29", "endsAt": "2026-12-01", "status": "active",
    }],
}


def validate(doc, day=None):
    problems = inbox.Problems()
    hot_deals.check(doc, f"data/inbox/hot-deals/{day or doc['collectedAt']}-steam-grok.json",
                    problems, today=TODAY)
    return problems


def prepare(row=None, **overrides):
    result = copy.deepcopy(row or SAMPLE)
    result["deals"][0].update(overrides)
    return result


def publish(*docs, when=TODAY):
    return hot_deals.publish([("hot-deals", Path(str(i)), doc) for i, doc in enumerate(docs)], today=when)["deals"]


class HotDealValidationTests(unittest.TestCase):
    def test_types_and_prices(self):
        self.assertIn("hot-deals", inbox.CHECKS)
        self.assertEqual(validate(SAMPLE), [])
        self.assertTrue(validate(prepare(price=None, currency=None, priceNote="세금 미확인")))
        self.assertEqual(validate(prepare(status="expired", price=None, currency=None, priceNote="판매 종료")), [])
        self.assertEqual(publish(prepare(price=None, currency=None, priceNote="세금 미확인")), [])
        for price, currency in [(0, "KRW"), (False, "KRW"), (float("nan"), "KRW"), (1.5, "KRW"),
                                (1.001, "USD"), (1, "ABC"), (1, []), (None, "KRW"), (1000, None)]:
            with self.subTest(price=price, currency=currency):
                self.assertTrue(validate(prepare(price=price, currency=currency)))
        for change in [{"price": None, "currency": None}, {"category": []}, {"title": "<img>"},
                       {"summary": "https://example.test"}, {"priceNote": "<script>"},
                       {"verifiedAt": "2026-11-30"}, {"verifiedAt": "2026-11-27"},
                       {"endsAt": "2026-11-28"}, {"endsAt": "2026-11-31"}, {"endsAt": "2099-01-01"}]:
            self.assertTrue(validate(prepare(**change)), change)
        self.assertTrue(validate(SAMPLE, "2026-11-28"))
        for malformed in [{"deals": [None]}, {"deals": []}, {"deals": "bad"}, {"collector": {}}, {"collectedAt": None}]:
            doc = {**SAMPLE, **malformed}
            self.assertTrue(validate(doc))

    def test_urls(self):
        for value in [
            "javascript:alert(1)", "https://www.coupang.com.evil.test/vp/products/5",
            "https://www.coupang.com@evil.test/vp/products/5", "https://www.coupang.com:443/vp/products/5",
            "https://link.coupang.com/a/A", "https://amzn.to/1", "https://www.amazon.com/gp/slredirect/foo",
            "https://www.coupang.com/vp/products/5?afid=foo", "https://www.coupang.com/vp/products/5?redirect=x",
            "https://www.coupang.com/vp/products/5?itemId=https%3a%2f%2fevil.test",
            "https://www.coupang.com/vp/products/5?itemId=x&ItemId=y", "https://www.coupang.com/vp/products/5#fragment",
            "https://www.coupang.com/vp/products/5/../6", "https://www.coupang.com/vp/products/%252f5",
            "https://www.coupang.com/vp/products/%2f5", "https://www.coupang.com/vp/products/5?itemId=x%0D",
            "https://store.steampowered.com/app/1145360/Hades/?cc=us",
        ]:
            with self.subTest(value=value):
                self.assertTrue(validate(prepare(url=value)))
        self.assertEqual(validate(prepare(url="https://www.coupang.com/vp/products/5?itemId=2")), [])
        self.assertEqual(validate(prepare(url="https://one.google.com/about/google-ai-plans/")), [])
        self.assertEqual(validate(prepare(url="https://one.google.com/intl/ko_kr/about/google-ai-plans/")), [])
        self.assertTrue(validate(prepare(url="https://one.google.com/intl/ko_kr/about/google-ai-plans/?itemId=x")))
        self.assertTrue(validate(prepare(url="https://one.google.com/intl/ko_kr/about/google-ai-plans/checkout")))
        self.assertTrue(validate(prepare(url="https://one.google.com/intl/en_us/about/google-ai-plans/")))
        self.assertEqual(validate(prepare(url="https://www.youtube.com/premium")), [])
        self.assertTrue(validate(prepare(url="https://one.google.com/about/google-ai-plans/?itemId=x")))
        self.assertTrue(validate(prepare(communityUrl="https://slickdeals.net/go/123")))
        self.assertTrue(validate(prepare(communityUrl="https://evil.slickdeals.net/f/123")))
        self.assertTrue(validate(prepare(community="ppomppu")))
        self.assertEqual(validate(prepare(community="ppomppu", communityUrl="https://www.ppomppu.co.kr/zboard/view.php?id=ppomppu&no=123")), [])
        self.assertEqual(validate(prepare(community="fmkorea", communityUrl="https://www.fmkorea.com/123")), [])
        self.assertEqual(validate(prepare(community="ruliweb", communityUrl="https://bbs.ruliweb.com/market/board/1020/read/109462")), [])
        self.assertTrue(validate(prepare(community="ruliweb", communityUrl="https://bbs.ruliweb.com/market/board/1020?page=1")))
        self.assertEqual(validate(prepare(community="damoang", communityUrl="https://damoang.net/economy/83654")), [])
        self.assertTrue(validate(prepare(community="damoang", communityUrl="https://damoang.net/free/83654")))

    def test_duplicate_and_expiry(self):
        self.assertEqual(len(publish(SAMPLE, when=date(2026, 11, 30))), 1)
        self.assertEqual(publish(SAMPLE, when=date(2026, 12, 1)), [])
        self.assertEqual(publish(prepare(endsAt="2026-11-29"), when=date(2026, 11, 30)), [])
        dupe = prepare(id="hades-alias", url="https://store.steampowered.com/app/1145360/new-slug?l=koreana&cc=kr")
        self.assertEqual(len(publish(SAMPLE, dupe)), 1)
        self.assertEqual(publish(SAMPLE, prepare(dupe, status="expired")), [])
        appended = copy.deepcopy(SAMPLE)
        appended["deals"] += dupe["deals"]
        self.assertTrue(validate(appended))
        newer = prepare(dupe, price=10000)
        self.assertEqual(publish(SAMPLE, newer)[0]["price"], 10000)
        # Replacing the alias at a different URL must not resurrect its earlier
        # canonical identity through other copies still in the inbox.
        moved = prepare(dupe, status="expired", url="https://store.steampowered.com/app/1145361/new-slug")
        self.assertEqual(publish(SAMPLE, dupe, moved), [])
        self.assertEqual(publish(), [])


if __name__ == "__main__":
    unittest.main()
