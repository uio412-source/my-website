"""Reference checks for KJ cap hold and the issuer's Daiso example."""
import json
import unittest

from pathlib import Path
from picking_audit import apply_verified_rules, load, picking_options


class CrossReviewFollowup(unittest.TestCase):
    def test_conflicting_cap_never_survives_as_an_estimate(self):
        raw = load("catalog-snapshot.json")["cards"]
        card = next(c for c in apply_verified_rules(raw) if c["id"] == "kj-CDR20171202013")
        self.assertEqual(picking_options(card), [])
        self.assertIn("재확인", card["pickingAuditNote"])

    def test_daiso_reference_batch_and_eligibility_boundaries(self):
        data = json.loads((Path(__file__).resolve().parents[2] / "data/inbox/card-terms/2026-12-01-lotte-zz-daiso-audit-dot.json").read_text())
        card = data["cards"][0]
        rule = next(b for b in card["benefits"] if b["label"] == "다이소")
        self.assertIn("건당 5,000원 이상, 월 5회", rule["conditions"])
        self.assertIn("할인 적용 거래 전액", card["spendExclusions"])
        self.assertTrue(card["grace"])
        self.assertIn("공식 홈페이지·앱에서 직접", card["benefits"][-1]["conditions"][0])
        def discount(items):
            hits = [amount for amount in items if amount >= 5000][:5]
            return min(rule["tiers"][0]["cap"], sum(int(x * .3) for x in hits))
        self.assertEqual(discount([4999, 5000]), 1500)
        self.assertEqual(discount([5000] * 6), 7500)
        self.assertEqual((discount([10000] * 5) + 4 * 3000) / 450000, .06)
