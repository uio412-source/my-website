"""주유 '리터당 N원'을 휘발유 리터당 2,000원 가정으로 옮기는지 (2026-12-11 HJ 결정)."""
import unittest

from terms_to_plans import FUEL_PRICE_PER_LITER, benefit_rate, build_rates


def card(*benefits):
    return {"cardId": "t", "name": "t", "minimumSpend": 0, "benefits": list(benefits)}


def row(label, value, limits=None, conditions=None, cap=None):
    return {"label": label, "value": value, "valueType": "할인", "minimumSpend": 0, "cap": cap,
            "capScope": "월" if cap else None, "limits": limits, "conditions": conditions}


class FuelPerLiterTest(unittest.TestCase):
    def rates(self, *benefits):
        rates, skipped = build_rates(card(*benefits), {})
        return {r["label"]: (r["rewardUnits"], r["monthlyCapValue"]) for r in rates}, skipped

    def test_rate_uses_2000_won_per_liter(self):
        self.assertEqual(FUEL_PRICE_PER_LITER, 2000)
        pct, note, _ = benefit_rate({"value": "리터당 60원"})
        self.assertAlmostEqual(pct, 3.0)
        self.assertIn("2,000원 가정", note)

    def test_ranges_max_and_points_are_not_converted(self):
        for value in ("리터당 최대 55원", "리터당 60~100원", "휘발유 리터당 60원·LPG 40원", "리터당 60포인트"):
            self.assertIsNone(benefit_rate({"value": value})[0], value)

    def test_per_visit_times_count(self):
        rates, _ = self.rates(row("주유", "리터당 80원", "일 1회, 월 2회", ["1회 주유금액 10만원 이내"]))
        self.assertEqual(rates, {"주유": (4.0, 8000)})

    def test_large_cap_is_spend_limit(self):
        rates, _ = self.rates(row("주유", "리터당 60원", cap=200000))
        self.assertEqual(rates, {"주유": (3.0, 6000)})

    def test_monthly_liters(self):
        rates, _ = self.rates(row("주유", "리터당 100원", "월 100리터까지"))
        self.assertEqual(rates, {"주유": (5.0, 10000)})

    def test_no_bound_is_skipped(self):
        rates, skipped = self.rates(row("주유", "리터당 40원"))
        self.assertEqual(rates, {})
        self.assertTrue(any("리터당·월 한도 미확인" in s for s in skipped))


if __name__ == "__main__":
    unittest.main()
