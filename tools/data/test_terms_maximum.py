import unittest

from terms_to_plans import (benefit_minimum, build_plan, build_rates, limit_cap,
                            min_payment, parse_won, tier_cap, to_won)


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

    def test_jade_classic_keeps_only_its_unconditional_base_in_zero_tier(self):
        rows = [
            {"label": "일반 적립", "value": "1%", "valueType": "적립", "minimumSpend": 0},
            *[{"label": name, "value": pct, "valueType": "적립", "minimumSpend": 500_000, "cap": cap}
              for name, pct, cap in [("특별 적립", "1.2~1.5%", 100_000), ("디지털", "50%", 10_000),
                                     ("커피", "50%", 5_000), ("택시", "50%", 5_000)]],
        ]
        rates, dropped = build_rates({"minimumSpend": 0, "benefits": rows}, {})
        self.assertEqual([(r["label"], r["rewardUnits"], r["minimumSpend"]) for r in rates],
                         [("일반 적립", 1.0, 0)])
        self.assertEqual(len(dropped), 4)
        self.assertEqual([r["label"] for r in rows if benefit_minimum(r) <= 499_999], ["일반 적립"])
        self.assertEqual(len([r for r in rows if benefit_minimum(r) <= 500_000]), 5)

    def test_zero_is_not_inherited_from_product_or_inferred_from_missing_conditions(self):
        self.assertIsNone(benefit_minimum({"label": "우대"}))
        self.assertIsNone(benefit_minimum({"minimumSpend": 0, "conditions": ["전월 이용금액 50만원 이상"]}))
        self.assertEqual(benefit_minimum({"conditions": ["전월 실적 조건 없음"]}), 0)
        self.assertEqual(benefit_minimum({"minimumSpend": 0, "tiers": [{"spend": 100_000, "cap": 2_000}]}), 100_000)

    def test_excluded_postpaid_transit_uses_separate_spend(self):
        from picking_audit import allocate_spending

        rows = [{"label": "대중교통", "value": "10%", "valueType": "캐시백",
                 "minimumSpend": 100_000,
                 "tiers": [{"spend": 100_000, "cap": 10_000}, {"spend": 300_000, "cap": 20_000}],
                 "conditions": ["후불교통 결제는 전월실적 제외"]},
                {"label": "생활", "value": "5%", "valueType": "캐시백", "minimumSpend": 300_000,
                 "tiers": [{"spend": 300_000, "cap": 10_000}, {"spend": 500_000, "cap": 15_000}]}]
        for tier, total, rate in [(100_000, 200_000, 5), (300_000, 500_000, 6), (500_000, 700_000, 5)]:
            with self.subTest(tier=tier):
                option = allocate_spending(build_plan({"benefits": rows}, {}, tier))
                self.assertEqual(option["totalSpend"], total)
                self.assertAlmostEqual(option["percentage"], rate)
