import unittest

from terms_to_plans import annual_limit, build_rates, family_only, limit_cap


class TestHolderLimits(unittest.TestCase):
    """CLUB1카드 200(2026-12-11): 연간 금액 한도·법인 한도·가족카드 전용 줄."""

    def test_annual_money_cap_is_not_monthly(self):
        row = dict(label="대한항공 기내면세점", value="10%", valueType="할인", minimumSpend=0,
                   annualCap=1000000, limits="할인금액 연 100만원 한도")
        self.assertEqual(annual_limit(row), "연간 금액 한도")
        self.assertEqual(annual_limit(dict(label="x", limits="연 2만원")), "연간 금액 한도")

    def test_monthly_cap_with_annual_cap_stays(self):
        self.assertIsNone(annual_limit(dict(label="x", limits="월 1만원, 연 10만원 한도")))
        self.assertIsNone(annual_limit(dict(label="x", capScope="월", limits="연 12만원")))

    def test_corporate_limit_is_ignored(self):
        self.assertIsNone(limit_cap("적립한도 없음(법인 연 1,200,000원)"))
        self.assertEqual(limit_cap("월 2만원 (법인 월 5만원)"), 20000)

    def test_family_only_row(self):
        self.assertTrue(family_only(dict(label="백화점(가족카드)")))
        self.assertTrue(family_only(dict(label="백화점", conditions=["가족카드 회원만"])))
        self.assertFalse(family_only(dict(label="수수료", conditions=["개인 본인·가족회원만, 법인 제외"])))

    def test_club1_rates(self):
        card = dict(name="CLUB1카드 200", minimumSpend=0, benefits=[
            dict(label="대한항공 마일리지", value="1.33%", valueType="적립", minimumSpend=0,
                 limits="적립한도 없음(법인 연 6만 마일)"),
            dict(label="대한항공 기내면세점", value="10%", valueType="할인", minimumSpend=0,
                 annualCap=1000000, limits="할인금액 연 100만원 한도"),
            dict(label="백화점(가족카드)", value="10%", valueType="할인", minimumSpend=0,
                 annualCap=1000000, limits="할인금액 연 100만원 한도", conditions=["가족카드 회원만"]),
        ])
        rates, skipped = build_rates(card, {})
        self.assertEqual([(r["label"], r["monthlyCapValue"]) for r in rates], [("대한항공 마일리지", None)])
        self.assertTrue(any("가족카드" in s for s in skipped))
        self.assertTrue(any("연간 금액 한도" in s for s in skipped))


if __name__ == "__main__":
    unittest.main()
