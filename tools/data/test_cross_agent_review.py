"""Fixtures for the independent review of #718's published calculation paths."""
import unittest

from picking_audit import apply_verified_rules, load, picking_options
from qualification_period import auto_review_reason


class CrossAgentReviewTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cards = load("catalog-snapshot.json")["cards"]
        cls.cards = {c["id"]: c for c in apply_verified_rules(
            [c for c in cards if c["id"] in {"nh-90010504", "hana-2572"}])}

    def test_living_tiers_and_actual_spend(self):
        c = self.cards["nh-90010504"]
        self.assertTrue(c["pickingExampleOnly"])
        self.assertEqual(c["spendingPlans"], [])
        scenarios = c["pickingScenarios"]
        self.assertEqual([(s["minimumEligibleSpend"], s["totalSpend"], s["monthlyBenefit"]) for s in scenarios],
                         [(500_000, 650_000, 25_000), (1_000_000, 1_150_000, 50_000), (1_500_000, 1_650_000, 75_000)])
        for s in scenarios:
            self.assertEqual(len(s["components"]), 5)
            self.assertEqual(sum(row["amount"] for row in s["components"]), s["monthlyBenefit"])
        self.assertEqual(len(picking_options(c)), 3)

    def test_partial_qualification_is_not_an_auto_plan(self):
        for clause in ("교육 업종 이용금액 50%만 전월실적 반영", "해당 결제는 전월실적에 50% 반영"):
            self.assertIn("일부 비율", auto_review_reason({"benefits": [{"conditions": [clause]}]}))
        self.assertIsNone(auto_review_reason({"benefits": [{"conditions": ["전월실적 50만원 이상, 5% 적립"]}]}))

    def test_duty_free_removed_in_all_club_sk_plans_and_no_unverified_max(self):
        c = self.cards["hana-2572"]
        plan_rules = [r for p in c["spendingPlans"] for r in p["rules"] if r["id"].startswith("면세점-")]
        self.assertEqual(len(plan_rules), 3)
        self.assertTrue(all(r.get("pickingExclude") for r in plan_rules))
        self.assertEqual(picking_options(c), [])
