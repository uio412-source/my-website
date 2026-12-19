"""card-events PLCC 제휴사 카드 페이지 — nol.yanolja.com은 통과, 다른 야놀자 주소·여행사는 막는지 (규칙서 3장)."""
import unittest

import inbox


def _doc(url: str) -> dict:
    return {
        "type": "card-events",
        "issuer": "현대카드",
        "collectedAt": "2026-12-19",
        "collector": "Claude",
        "listUrls": [url],
        "events": [{
            "id": "hyundai-202612-test-plcc",
            "kind": "card",
            "title": "NOL 현대카드 전용 웰컴 쿠폰팩",
            "summary": "50% 할인 쿠폰 5장",
            "category": "해외/여행",
            "startsAt": "2026-12-14",
            "endsAt": "2027-02-15",
            "entryRequired": False,
            "cards": ["NOL 현대카드"],
            "conditions": [],
            "url": url,
            "cashbackAmount": None,
            "channel": "NOL",
        }],
    }


class PlccPartnerDomainTest(unittest.TestCase):
    def check(self, url: str) -> list:
        p = inbox.Problems()
        inbox.check_card_events(_doc(url), "test.json", p)
        return p

    def test_nol_card_page_ok(self):
        self.assertEqual(self.check("https://nol.yanolja.com/promotions/nol-card"), [])

    def test_other_yanolja_host_rejected(self):
        self.assertTrue(self.check("https://www.yanolja.com/promotion/nol-card"))

    def test_travel_agency_rejected(self):
        self.assertTrue(self.check("https://www.hanatour.com/promotion"))


if __name__ == "__main__":
    unittest.main()
