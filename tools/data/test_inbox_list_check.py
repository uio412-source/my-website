"""card-events listCheck — 공식 목록 대조로 계속 게시 중인 이벤트는 확인일만 갱신하고, 목록에서 내려간 이벤트는 종료 처리하는지."""
import unittest

import inbox


def _doc(lc, events=None) -> dict:
    return {"type": "card-events", "issuer": "하나카드", "collectedAt": "2026-12-12", "collector": "Claude",
            "listUrls": ["https://m.hanacard.co.kr/MPAEVT100M.web"], "events": events or [], "listCheck": lc}


def _offer(i, ends="2026-12-31", status="active", verified="2026-10-17") -> dict:
    return {"id": i, "issuer": "하나카드", "title": i, "startsAt": "2026-11-01", "endsAt": ends, "status": status, "verifiedAt": verified}


class ListCheckFormTest(unittest.TestCase):
    def check(self, lc) -> list:
        p = inbox.Problems()
        inbox.check_card_events(_doc(lc), "t.json", p)
        return p

    def test_ok(self):
        self.assertEqual(self.check({"complete": True, "stillListed": ["event-1b1ac4fc"], "delisted": ["hana-202611-11951"]}), [])

    def test_delisted_needs_complete(self):
        self.assertTrue(self.check({"complete": False, "stillListed": [], "delisted": ["event-1"]}))

    def test_same_id_both(self):
        self.assertTrue(self.check({"complete": True, "stillListed": ["event-1"], "delisted": ["event-1"]}))

    def test_unknown_key(self):
        self.assertTrue(self.check({"complete": True, "stillListed": [], "delisted": [], "gone": []}))

    def test_events_may_be_empty_with_list_check(self):
        self.assertEqual(self.check({"complete": True, "stillListed": [], "delisted": []}), [])


class ListCheckApplyTest(unittest.TestCase):
    def test_still_listed_refreshes_verified(self):
        events = [_offer("a")]
        seen, gone = inbox.apply_list_check(events, {"a": 0}, _doc({"complete": False, "stillListed": ["a"], "delisted": []}))
        self.assertEqual((seen, gone), (1, 0))
        self.assertEqual(events[0]["verifiedAt"], "2026-12-12")
        self.assertEqual(events[0]["status"], "active")

    def test_delisted_marks_expired(self):
        events = [_offer("a"), _offer("b")]
        seen, gone = inbox.apply_list_check(events, {"a": 0, "b": 1}, _doc({"complete": True, "stillListed": ["a"], "delisted": ["b"]}))
        self.assertEqual((seen, gone), (1, 1))
        self.assertEqual(events[1]["status"], "expired")
        self.assertEqual(events[1]["delistedAt"], "2026-12-12")

    def test_relisted_clears_delisted(self):
        o = _offer("a", status="expired")
        o["delistedAt"] = "2026-12-01"
        events = [o]
        inbox.apply_list_check(events, {"a": 0}, _doc({"complete": True, "stillListed": ["a"], "delisted": []}))
        self.assertNotIn("delistedAt", events[0])
        self.assertEqual(events[0]["status"], "active")

    def test_older_check_does_not_lower_verified(self):
        events = [_offer("a", verified="2026-12-20")]
        inbox.apply_list_check(events, {"a": 0}, _doc({"complete": False, "stillListed": ["a"], "delisted": []}))
        self.assertEqual(events[0]["verifiedAt"], "2026-12-20")


if __name__ == "__main__":
    unittest.main()
