import unittest

from terms_to_plans import build_rates


class TestUnstatedLimits(unittest.TestCase):
    def test_line_with_limits_only_in_product_sheet_is_not_uncapped_rate(self):
        card = dict(minimumSpend=0, benefits=[
            dict(label="일상", value="5%", valueType="적립", minimumSpend=0,
                 conditions=["상세 실적·한도는 상품설명서 기준"]),
            dict(label="예스24", value="3%", valueType="적립", minimumSpend=0,
                 limits="실적·한도 제한 없음"),
        ])
        rates, skipped = build_rates(card, {})
        self.assertEqual([r["label"] for r in rates], ["예스24"])
        self.assertTrue(any("상품설명서 기준" in s for s in skipped))


if __name__ == "__main__":
    unittest.main()
