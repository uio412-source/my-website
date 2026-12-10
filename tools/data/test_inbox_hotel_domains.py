"""hotel-events 인정 도메인 — 호텔 공식(체인·독립)과 카드사 공식 이벤트만 통과하는지."""
import unittest

import inbox


def _doc(url: str) -> dict:
    return {
        "type": "hotel-events",
        "collectedAt": "2026-12-11",
        "collector": "Pickle",
        "events": [{
            "id": "test-hotel-event",
            "program": "other",
            "brand": "포시즌스 호텔 서울",
            "title": "2027 신년 객실 프로모션",
            "benefit": "디럭스 킹 주중 49만원~",
            "kind": "서울 패키지",
            "register": False,
            "stayFrom": "2027-01-04",
            "stayTo": "2027-02-28",
            "endsAt": "2027-02-28",
            "region": "서울 종로",
            "points": ["예약 2026-12-08~선착순 80실 마감"],
            "url": url,
        }],
    }


class HotelEventDomainsTest(unittest.TestCase):
    def check(self, url: str) -> list:
        p = inbox.Problems()
        inbox.check_hotel_events(_doc(url), "test.json", p)
        return p

    def test_independent_hotel_site_ok(self):
        self.assertEqual(self.check("https://www.glad-hotels.com/hub/package/get.do?packageSn=1182862"), [])

    def test_card_issuer_event_page_ok(self):
        self.assertEqual(self.check("https://www.shinhancard.com/pconts/html/benefit/event/2015044_2239.html"), [])

    def test_chain_site_ok(self):
        self.assertEqual(self.check("https://www.marriott.com/ko/offers.mi"), [])

    def test_card_aggregator_still_rejected(self):
        problems = self.check("https://www.card-gorilla.com/event/1")
        self.assertTrue(any("url은" in x for x in problems), problems)

    def test_unknown_site_rejected(self):
        problems = self.check("https://example.com/hotel-package")
        self.assertTrue(any("url은" in x for x in problems), problems)


if __name__ == "__main__":
    unittest.main()
