import unittest

from picking_audit import usage_limit_amount
from terms_to_plans import mileage_to_won


def row(**kw):
    return dict(valueType="적립", minimumSpend=0, **kw)


class TestBareMile(unittest.TestCase):
    """값 칸에 마일 수만 있는 줄·원 가치가 적힌 자체 마일(2026-12-11)."""

    def convert(self, *rows, name="카드"):
        return mileage_to_won(dict(name=name, benefits=list(rows)))["benefits"]

    def test_unit_in_conditions(self):
        b, = self.convert(row(label="기본", value="1마일", limits="적립한도 없음",
                              conditions=["결제건당 접수금액 1,000원당 스카이패스 1마일리지"]))
        self.assertEqual(b["value"], "2%")

    def test_choice_row_takes_skypass_unit(self):
        b, = self.convert(row(label="항공 마일리지", value="1마일",
                              place="대한항공 1,500원당 1마일 또는 아시아나항공 1,000원당 1마일(택 1)"))
        self.assertEqual(b["value"], "1.33333%")
        b, = self.convert(row(label="기본적립", value="1마일", place="스카이패스 또는 아시아나클럽 택1",
                              conditions=["대한항공 1,500원당·아시아나 1천원당"]))
        self.assertEqual(b["value"], "1.33333%")

    def test_unit_in_place_and_compound_limit(self):
        b, = self.convert(row(label="기본 적립(아시아나)", value="1.5마일",
                              place="국내외 적립 대상 가맹점 (1,000원당)", limits="월 7만 5천 마일"))
        self.assertEqual(b["value"], "2.46%")  # 아시아나 1마일 16.4원(2026-12-17부터 스카이패스 0.82마일)
        self.assertIn("1,230,000원", b["limits"])

    def test_no_unit_is_left(self):
        b, = self.convert(row(label="해외", value="2마일", limits="월 2,000마일리지"), name="스카이패스 카드")
        self.assertEqual(b["value"], "2마일")

    def test_mismatched_mile_count_is_left(self):
        b, = self.convert(row(label="해외", value="2마일", conditions=["1,000원당 스카이패스 1마일"]))
        self.assertEqual(b["value"], "2마일")

    def test_stated_won_per_mile(self):
        a, b = self.convert(
            row(group="HANA Mile 적립", label="국내", value="1,500원당 1.6 Mile",
                conditions=["1 HANA Mile = 11원 결제대금 차감 가능"]),
            row(group="HANA Mile 적립", label="해외", value="1,500원당 1.8 Mile", cap=1000,
                capScope="월", limits="월 1천 HANA Mile까지"))
        self.assertEqual(a["value"], "1.17333%")
        self.assertEqual(b["value"], "1.32%")
        self.assertEqual(b["cap"], 11000)
        self.assertIn("11,000원", b["limits"])

    def test_usage_limit_ignores_min_and_rounding(self):
        self.assertIsNone(usage_limit_amount("건별 일시불/할부 이용금액 1,500원 미만 절사"))
        self.assertIsNone(usage_limit_amount("최소 결제 금액은 10만원 이상 단일 결제 건 기준"))
        self.assertEqual(usage_limit_amount("월 이용금액 20만원까지"), 200000)


if __name__ == "__main__":
    unittest.main()
