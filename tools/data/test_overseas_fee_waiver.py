"""해외 결제 수수료 면제 가산 (HJ 2026-12-12 13:37) — 화면 catalog-model.ts와 같은 답인지.
규칙서: docs/data-update.md '해외 결제 수수료 면제는 해외 결제에 더함'."""
import unittest

import picking_audit as pa


def plan(rules, minimum=300000):
    return {"label": f"전월 {minimum // 10000}만원", "minimumSpend": minimum, "budget": minimum, "verified": True,
            "exclusiveStreamsVerified": True, "groups": [], "sourceUrl": "x", "notes": [],
            "rules": [{"id": f"r{i}", "groupIds": [], "sourceUrl": "x", "note": "", **r} for i, r in enumerate(rules)]}


def waiver(**extra):
    return {"rate": 1.2, "minimumSpend": 0, "countsTowardMinimumSpend": True, "sourceUrl": "x", **extra}


def card(**extra):
    return {"id": "t", "name": "t", "rewardRates": [], "spendingPlans": [], **extra}


class OverseasFeeWaiverTest(unittest.TestCase):
    def test_reviewed_waiver_survives_summary_projection(self):
        cards = pa.apply_verified_rules(pa.load('catalog-snapshot.json')['cards'])
        for cid in ('hana-17811', 'hana-17807'):
            c = next(x for x in cards if x['id'] == cid)
            self.assertEqual([o['value'] for o in pa.picking_options(c)], [1.2])
        self.assertFalse(pa.picking_options(card(rewardComponentsPending=True)))

    def test_leftover_spend_abroad(self):
        c = card(spendingPlans=[plan([{"label": "커피 20%", "ratePercent": 20, "monthlyCap": 6000, "spendExcluded": False}])],
                 overseasFeeWaiver=waiver())
        best = pa.best(pa.picking_options(c))
        self.assertIn("해외 결제 수수료 면제 포함", best["label"])
        self.assertAlmostEqual(best["benefit"], 6000 + 270000 * 0.012)

    def test_not_counted_toward_minimum(self):
        rules = [{"label": f"{x} 20%", "ratePercent": 20, "monthlyCap": 6000} for x in ("간편결제", "온라인쇼핑", "커피전문점")]
        c = card(benefitSpendExcluded=False, spendingPlans=[plan(rules)],
                 overseasFeeWaiver=waiver(rate=0.25, countsTowardMinimumSpend=False))
        best = pa.best(pa.picking_options(c))
        self.assertEqual(best["label"], "전월 30만원")
        self.assertAlmostEqual(best["value"], 6.0)

    def test_rate_and_standalone(self):
        rate = {"label": "해외 가맹점", "spendUnit": 100, "rewardUnits": 2, "unitValue": 1, "minimumSpend": 0,
                "monthlyCapValue": None, "verified": True}
        self.assertAlmostEqual(pa.best(pa.picking_options(card(rewardRates=[rate], rewardModelComplete=True,
                                                                 overseasFeeWaiver=waiver())))["value"], 3.2)
        plain = card(rewardRates=[{**rate, "label": "국내 가맹점", "rewardUnits": 0.3}], rewardModelComplete=True,
                     overseasFeeWaiver=waiver())
        best = pa.best(pa.picking_options(plain))
        self.assertEqual(best["label"], pa.WAIVER_LABEL)
        self.assertAlmostEqual(best["value"], 1.2)

    def test_no_double_count(self):
        rate = {"label": "해외 기본 적립", "spendUnit": 100, "rewardUnits": 3, "unitValue": 1, "minimumSpend": 0,
                "monthlyCapValue": None, "verified": True,
                "feeWaiver": {"rate": 1.25, "minimumSpend": 0, "verified": True}}
        c = card(rewardRates=[rate], rewardModelComplete=True, overseasFeeWaiver=waiver(rate=1.25))
        self.assertAlmostEqual(max(o["value"] for o in pa.picking_options(c)), 4.25)


if __name__ == "__main__":
    unittest.main()
