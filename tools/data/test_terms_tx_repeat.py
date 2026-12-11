"""건당 한도를 여러 번 받는다고 보고 한 달 한도를 정하는지 (2026-12-11 HJ 결정)."""
import unittest

from terms_to_plans import build_rates, repeat_tx_cap


def card(*benefits):
    return {"cardId": "t", "name": "t", "minimumSpend": 0, "benefits": list(benefits)}


def row(label, value, cap, limits=None, conditions=None):
    return {"label": label, "value": value, "valueType": "할인", "minimumSpend": 0, "cap": cap,
            "capScope": "건", "limits": limits, "conditions": conditions}


class RepeatTransactionCapTest(unittest.TestCase):
    def rates(self, *benefits):
        rates, _ = build_rates(card(*benefits), {})
        return {r["label"]: r["monthlyCapValue"] for r in rates}

    def test_month_count(self):
        self.assertEqual(repeat_tx_cap({"limits": "할인 건당 2천원·월 2회"}, 2000)[0], 4000)

    def test_daily_count_is_thirty_days(self):
        self.assertEqual(repeat_tx_cap({"limits": "1일 1회"}, 1000)[0], 30000)

    def test_monthly_amount_bounds(self):
        self.assertEqual(repeat_tx_cap({"limits": "1일 1회·월 3회 · 월 최대 3천원"}, 1000)[0], 3000)

    def test_no_bound_repeats_within_budget(self):
        self.assertEqual(self.rates(row("쇼핑", "5%", 1000, "건당 최대 1,000원")), {"쇼핑": None})

    def test_over_five_percent_without_month_limit_counts_once(self):
        self.assertEqual(self.rates(row("커피", "20%", 2000, "건당 최대 2,000원")), {"커피": 2000})


if __name__ == "__main__":
    unittest.main()
