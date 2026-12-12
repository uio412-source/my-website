"""Source-verified issuance exceptions survive collection and never copy to similar event IDs."""
import unittest
import json

from fetch_issuance_events import OUT, apply_reviewed_issuance


class IssuanceReviewedEventsTest(unittest.TestCase):
    def test_exact_events_and_no_leakage(self):
        ids = ("naver-20261124003002404251", "naver-20261124003003880019", "naver-20261124003002404254")
        ibk, hana, adjacent = apply_reviewed_issuance([{"id": i, "issuer": "BC카드"} for i in ids])
        self.assertEqual(ibk["issuer"], "IBK기업은행")
        self.assertEqual(ibk["noRewardMonths"], 24)
        self.assertEqual(hana["rewardHistoryFrom"], "2024-01-01")
        self.assertNotIn("noRewardMonths", adjacent)
        public = {row["id"]: row for row in json.loads(OUT.read_text(encoding="utf-8"))["events"]}
        for reviewed in (ibk, hana):
            for key, value in reviewed.items():
                if key != "issuer" or reviewed is ibk:
                    self.assertEqual(public[reviewed["id"]][key], value)
