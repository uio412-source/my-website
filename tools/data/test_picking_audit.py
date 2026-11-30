import unittest

from picking_audit import picking_options


class PickingAuditTest(unittest.TestCase):
    def setUp(self):
        self.base = {
            "verified": True, "maximumVerified": True, "calculation": "tier-cap",
            "basis": "minimum-tier", "minimumEligibleSpend": 300_000,
            "monthlySpend": 300_000, "monthlyBenefit": 12_000, "label": "자동납부 정액할인",
        }

    def options(self, **changes):
        return picking_options({"benefitSpendExcluded": True, "pickingScenarios": [{**self.base, **changes}]})

    def test_matching_bill_in_legacy_scenario(self):
        result, = self.options()
        self.assertEqual(result["spend"], 312_000)
        self.assertAlmostEqual(result["value"], 12_000 / 312_000 * 100)

    def test_verified_actual_total_has_precedence(self):
        result, = self.options(totalSpend=340_000)
        self.assertEqual(result["spend"], 340_000)
        self.assertAlmostEqual(result["value"], 12_000 / 340_000 * 100)

    def test_unverified_and_impossible_total_never_published(self):
        self.assertEqual(self.options(verified=False), [])
        self.assertEqual(self.options(maximumVerified=False), [])
        self.assertEqual(self.options(totalSpend=299_999), [])

    def test_reviewed_cards_separate_eligible_spend_from_benefit_spend(self):
        from picking_audit import apply_verified_rules, audit, load

        wanted = {"kb-04409", "samsung-aap1824"}
        cards = {c["id"]: c for c in apply_verified_rules(
            [c for c in load("catalog-snapshot.json")["cards"] if c["id"] in wanted]
        )}
        findings, stats = audit(list(cards.values()), {}, False)
        self.assertEqual(stats["withPicking"], 2)
        self.assertEqual({row["id"] for row in findings["A4"]}, wanted)
        for row in findings["A4"]:
            self.assertGreater(row["verifiedPlans"], 0)
            self.assertTrue(row["coverageNote"])
        kb = picking_options(cards["kb-04409"])
        self.assertAlmostEqual(max(o["value"] for o in kb), 50_400 / (400_000 + 50_000 / .11) * 100)
        self.assertFalse(any(o["value"] == 11 for o in kb))
        samsung = picking_options(cards["samsung-aap1824"])
        merged = {o["label"]: o for o in samsung}
        for tier, total, saving in [(50, 700_000, 27_200), (100, 1_400_000, 54_400)]:
            option = merged[f"국내 전월 {tier}만원 · 해외 삼성페이 포함"]
            self.assertEqual(option["spend"], total)
            self.assertAlmostEqual(option["value"], saving / total * 100)

    def test_duplicate_allocation_rules_do_not_validate(self):
        from picking_audit import allocate_spending

        rule = {"id": "business", "label": "사업장", "ratePercent": 3, "monthlyCap": 10_000}
        plan = {"verified": True, "exclusiveStreamsVerified": True, "budget": 1_000_000,
                "minimumSpend": 1_000_000, "rules": [rule, dict(rule)]}
        self.assertIsNone(allocate_spending(plan))
        self.assertIsNotNone(allocate_spending({**plan, "rules": [rule]}))
