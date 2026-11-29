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
