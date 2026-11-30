import unittest

from terms_to_plans import build_plan, limit_cap, min_payment, parse_won, tier_cap, to_won


class GeneratedPickingTest(unittest.TestCase):
    def test_won_units_do_not_multiply_thousands_by_ten(self):
        self.assertEqual(limit_cap("월 3천원"), 3_000)
        self.assertEqual(limit_cap("월 3만원"), 30_000)
        self.assertEqual(parse_won("3천원"), 3_000)
        self.assertEqual(min_payment({"conditions": ["건당 3천원 이상"]}), 3_000)
        self.assertEqual(to_won("3,000", None), 3_000)

    def test_when_a_tier_has_no_confirmed_cap_do_not_borrow_one(self):
        benefit = {"cap": 20_000, "tiers": [{"spend": 300_000, "cap": 11_000},
                                                   {"spend": 700_000, "cap": None},
                                                   {"spend": 1_000_000, "cap": 20_000}]}
        self.assertEqual(tier_cap(benefit, 299_999), (None, False))
        self.assertEqual(tier_cap(benefit, 300_000), (11_000, True))
        self.assertEqual(tier_cap(benefit, 700_000), (None, False))
        self.assertEqual(tier_cap(benefit, 1_000_000), (20_000, True))

    def test_wells_ceiling_is_not_a_monthly_reward_and_partial_is_visible_to_audit(self):
        unresolved = []
        rent = {"label": "렌탈료", "value": "최대 20,000원", "valueType": "할인",
                "tiers": [{"spend": 300_000, "cap": 11_000},
                          {"spend": 700_000, "cap": 15_000},
                          {"spend": 1_000_000, "cap": 20_000}]}
        dining = {"label": "패밀리레스토랑", "valueType": "할인", "value": "20%",
                  "cap": 40_000, "conditions": ["월 2회", "월 20만원 이용금액까지 할인"]}
        plan = build_plan({"benefits": [rent, dining]}, {}, 300_000, unresolved=unresolved)
        self.assertEqual(unresolved, ["렌탈료"])
        self.assertEqual([r["monthlyCap"] for r in plan["rules"]], [40_000])
        self.assertEqual([r["maxSpend"] for r in plan["rules"]], [200_000])
        self.assertIsNone(build_plan({"benefits": [rent]}, {}, 300_000))
