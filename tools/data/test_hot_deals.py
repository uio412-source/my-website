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
        "id": "coupang-buds-5", "title": "갤럭시 버즈 예제", "category": "electronics",
        "price": 15900, "currency": "KRW", "summary": "쿠팡에서 확인한 예제 가격.",
        "url": "https://www.coupang.com/vp/products/5?itemId=2",
        "community": "ppomppu",
        "communityUrl": "https://www.ppomppu.co.kr/zboard/view.php?id=ppomppu&no=123",
        "verifiedAt": "2026-11-29", "endsAt": "2026-12-01", "status": "active",
    }],
}
STEAM = {
    "id": "steam-hades-1145360", "title": "Hades", "category": "other",
    "price": 6750, "currency": "KRW", "summary": "한국 Steam에서 할인.",
    "url": "https://store.steampowered.com/app/1145360/Hades/?cc=kr&l=koreana",
    "community": "slickdeals",
    "communityUrl": "https://slickdeals.net/f/20397075-hades-steam",
    "verifiedAt": "2026-11-29", "endsAt": "2026-12-01", "status": "active",
}


def validate(doc, day=None, collector="coupang"):
    problems = inbox.Problems()
    hot_deals.check(doc, f"data/inbox/hot-deals/{day or doc['collectedAt']}-{collector}-grok.json",
                    problems, today=TODAY)
    return problems


def as_doc(row=None):
    if row is None:
        return copy.deepcopy(SAMPLE)
    if "deals" in row:
        return copy.deepcopy(row)
    doc = copy.deepcopy(SAMPLE)
    doc["deals"] = [copy.deepcopy(row)]
    return doc


def prepare(row=None, **overrides):
    result = as_doc(row)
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
        self.assertTrue(validate(prepare(community="slickdeals")))
        self.assertEqual(validate(prepare(community="ppomppu", communityUrl="https://www.ppomppu.co.kr/zboard/view.php?id=ppomppu&no=123")), [])
        self.assertEqual(validate(prepare(community="fmkorea", communityUrl="https://www.fmkorea.com/123")), [])
        self.assertEqual(validate(prepare(community="ruliweb", communityUrl="https://bbs.ruliweb.com/market/board/1020/read/109462")), [])
        self.assertTrue(validate(prepare(community="ruliweb", communityUrl="https://bbs.ruliweb.com/market/board/1020?page=1")))
        self.assertEqual(validate(prepare(community="damoang", communityUrl="https://damoang.net/economy/83654")), [])
        self.assertTrue(validate(prepare(community="damoang", communityUrl="https://damoang.net/free/83654")))

    def test_publisher_prioritizes_categories_before_verification_and_freshness(self):
        def new_deal(n, category, checked, verified=True):
            row = copy.deepcopy(SAMPLE["deals"][0])
            row.update(id=f"deal-{n}", url=f"https://www.coupang.com/vp/products/{n}",
                       communityUrl=f"https://www.ppomppu.co.kr/zboard/view.php?id=ppomppu&no={n}",
                       category=category, verifiedAt=checked, priceVerified=verified)
            return row
        doc = {**SAMPLE, "deals": [
            new_deal(10, "other", "2026-11-29"),
            new_deal(11, "subscription", "2026-11-29", False),
            new_deal(12, "gift-card", "2026-11-28"),
            new_deal(13, "electronics", "2026-11-29"),
        ]}
        self.assertEqual([row["id"] for row in publish(doc)], ["deal-13", "deal-12", "deal-11", "deal-10"])

    def test_duplicate_and_expiry(self):
        self.assertEqual(len(publish(SAMPLE, when=date(2026, 11, 30))), 1)
        self.assertEqual(publish(SAMPLE, when=date(2026, 12, 1)), [])
        self.assertEqual(publish(prepare(endsAt="2026-11-29"), when=date(2026, 11, 30)), [])
        dupe = prepare(id="buds-alias", url="https://www.coupang.com/vp/products/5?itemId=2")
        self.assertEqual(len(publish(SAMPLE, dupe)), 1)
        self.assertEqual(publish(SAMPLE, prepare(dupe, status="expired")), [])
        appended = copy.deepcopy(SAMPLE)
        appended["deals"] += dupe["deals"]
        self.assertTrue(validate(appended))
        newer = prepare(dupe, price=10000)
        self.assertEqual(publish(SAMPLE, newer)[0]["price"], 10000)
        moved = prepare(dupe, status="expired", url="https://www.coupang.com/vp/products/6?itemId=2")
        self.assertEqual(publish(SAMPLE, dupe, moved), [])
        self.assertEqual(publish(), [])

    def test_unverified_and_games(self):
        self.assertTrue(hot_deals.is_game_deal("Hades", "한국 Steam에서 할인.", STEAM["url"]))
        self.assertTrue(hot_deals.is_game_deal("스팀 월렛 기프트카드 9,600원"))
        self.assertTrue(hot_deals.is_game_deal("Xbox Game Pass 3개월"))
        self.assertFalse(hot_deals.is_game_deal("닌텐도 스위치 본체"))
        self.assertFalse(hot_deals.is_game_deal("[롯데마트] 닌텐도 스위치2 (708,000원)"))
        self.assertFalse(hot_deals.is_game_deal("스팀덱 OLED"))
        self.assertFalse(hot_deals.is_game_deal("갤럭시 버즈 예제"))
        self.assertTrue(hot_deals.is_game_deal("[픽셀드림즈] 스위치 하늘의 궤적 the 1st 69,800원"))
        self.assertTrue(hot_deals.is_game_deal("[다이렉트게임즈] PC 사이버펑크 2077: 얼티밋 에디션 (37,100원/무료)"))
        self.assertEqual(validate(prepare(STEAM), collector="steam"), [])
        self.assertEqual(publish(prepare(STEAM)), [])
        expired = prepare(STEAM, status="expired", price=None, currency=None, priceNote="게임 제외로 철회")
        self.assertEqual(validate(expired, collector="steam"), [])
        self.assertEqual(publish(prepare(STEAM), expired), [])
        community = "https://www.ppomppu.co.kr/zboard/view.php?id=ppomppu&no=752002"
        unverified = prepare(
            id="ppomppu-752002", title="햇반 12개", price=9900, currency="KRW",
            summary="뽐뿌 게시가. 판매처 최종가는 확인하지 않았습니다.",
            url=community, community="ppomppu", communityUrl=community,
            priceVerified=False, priceNote="커뮤니티 게시가, 판매처 최종가 미확인",
            endsAt=None, category="other",
        )
        self.assertEqual(validate(unverified), [])
        live = publish(unverified)
        self.assertEqual(len(live), 1)
        self.assertEqual(live[0]["priceVerified"], False)
        self.assertEqual(live[0]["url"], community)
        self.assertTrue(validate(prepare(unverified, priceVerified=False, priceNote="")))
        self.assertTrue(validate(prepare(
            unverified, url="https://link.coupang.com/a/TRACK", priceVerified=False,
            priceNote="커뮤니티 게시가, 판매처 최종가 미확인",
        )))
        game = prepare(
            STEAM, priceVerified=False, url=STEAM["communityUrl"],
            communityUrl=STEAM["communityUrl"],
            priceNote="커뮤니티 게시가, 판매처 최종가 미확인",
        )
        self.assertTrue(validate(game, collector="steam"))
        self.assertEqual(publish(unverified, game), live)


if __name__ == "__main__":
    unittest.main()
