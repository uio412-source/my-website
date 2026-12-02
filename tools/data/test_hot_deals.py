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

    def test_console_titles_humble_and_board_tags(self):
        games = [
            "[쿠팡] 닌텐도 에이스컴뱃7 35500원",
            "에이스컴백7",
            "[험블] 험블 초이스 12월 (14.99달러)",
            "Humble Choice December",
            "Humble Bundle",
            "[그린맨게이밍]레드데드리뎀션2 일반판(락스타버전재입고)/14,700원",
            "레드 데드 리뎀션 2",
            "파이널판타지 리버스",
            "[스위치] 파이널판타지 리버스",
            "마리오3D월드",
            "슈퍼 마리오 3D 월드 + 퓨리 월드",
            "[다이렉트게임] 그랑블루 판타지 리링크 - 엔드리스 라그나로크 39,800원",
            "[다이렉트게임즈]그랑블루 판타지 리링크 엔드리스 라그나로크 12월 특가 프로모션",
            "Nintendo Switch Online 12개월",
            "PS Plus 3개월",
            "Xbox Game Pass Ultimate",
            "[스팀] 니어: 오토마타 할인 (17,920원)",
            "[픽셀드림즈] 스위치 하늘의 궤적 the 1st 69,800원",
        ]
        for title in games:
            with self.subTest(title=title):
                self.assertTrue(hot_deals.is_game_deal(title), title)
        self.assertTrue(hot_deals.is_game_deal(
            "그랑블루 판타지 리링크",
            url="https://www.greenmangaming.com/games/granblue",
        ))
        self.assertTrue(hot_deals.is_game_deal(
            "December Choice",
            url="https://www.humblebundle.com/membership/december",
        ))
        # 루리웹 분류 태그만으로도 소프트웨어는 제외, 하드웨어는 유지
        self.assertTrue(hot_deals.is_game_deal(
            "[쿠팡] 닌텐도 에이스컴뱃7 35500원", tags=["게임S/W"]))
        self.assertTrue(hot_deals.is_game_deal(
            "[그린맨게이밍]레드데드리뎀션2 일반판/14,700원", tags=["게임S/W"]))
        self.assertFalse(hot_deals.is_game_deal(
            "[컬리] 닌텐도 스위치 2 본체 (698,000원)", tags=["게임H/W"]))
        self.assertFalse(hot_deals.is_game_deal(
            "[네이버] PXN 모든휠/MOZA R5 심매직에보/용 PS5컨터버[49800원]",
            tags=["게임H/W"],
        ))
        self.assertFalse(hot_deals.is_game_deal("닌텐도 스위치 본체"))
        self.assertFalse(hot_deals.is_game_deal("[롯데마트] 닌텐도 스위치2 (708,000원)"))
        self.assertFalse(hot_deals.is_game_deal("스팀덱 OLED"))
        self.assertFalse(hot_deals.is_game_deal("듀얼센스 컨트롤러"))
        self.assertFalse(hot_deals.is_game_deal("스위치 조이콘"))
        self.assertFalse(hot_deals.is_game_deal(
            "Nintendo Joy-Con Controllers for Nintendo Switch Consoles (R) (Neon Red) $31.95"))
        self.assertFalse(hot_deals.is_game_deal(
            "PDP Afterglow Wave Wireless RGB Full Motion Gaming Controller for Switch (White) $25",
            "Amazon.com has PDP Afterglow Wave Wireless RGB Gaming Controller for Nintendo Switch 2",
        ))
        # 보드게임·식품은 게임이 아니다. 루리웹 게임S/W 오분류는 용량·입수 표기로 보정한다.
        self.assertFalse(hot_deals.is_game_deal("[ㅎㅅㅎ] 냥냥골목 보드게임 텀블벅 펀딩", tags=["취미용품"]))
        self.assertFalse(hot_deals.is_game_deal(
            "[네이버] 멤버십 농심 신라면 선물용 120g 20입 (11,950원/무료)",
            tags=["게임S/W"],
        ))
        self.assertFalse(hot_deals.is_game_deal("갤럭시 버즈 예제"))
        # 게임H/W로 잘못 올라온 구독·타이틀은 제목으로 다시 제외
        self.assertTrue(hot_deals.is_game_deal("[험블] 험블 초이스 12월 (14.99달러)", tags=["게임H/W"]))


if __name__ == "__main__":
    unittest.main()
