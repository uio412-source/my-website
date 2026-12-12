"""'N원당 M원·하나머니·포인트' 적립 단위 표기를 비율로 바꾸는 규칙(2026-12-11, data-update.md 14장)."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from terms_to_plans import benefit_rate, unit_to_won  # noqa: E402


def row(value, **kw):
    return dict(label=kw.pop("label", "영역"), valueType=kw.pop("valueType", "적립"), value=value, **kw)


def convert(*rows):
    return unit_to_won(dict(name="테스트", benefits=list(rows)))["benefits"]


class UnitValueTest(unittest.TestCase):
    def test_hana_money(self):
        b = convert(row("2만원당 200하나머니", limits="통합 월 최대 10만 하나머니"))[0]
        self.assertAlmostEqual(benefit_rate(b)[0], 1.0)

    def test_bare_amount_needs_unit_in_row(self):
        b = convert(row("10만원당 5천", limits="이번달 합산 10만원마다 5천 하나머니"))[0]
        self.assertAlmostEqual(benefit_rate(b)[0], 5.0)
        b = convert(row("10만원당 5천", limits="월 1회"))[0]
        self.assertIsNone(benefit_rate(b)[0])

    def test_won(self):
        b = convert(row("1만원당 1,500원", valueType="할인"))[0]
        self.assertAlmostEqual(benefit_rate(b)[0], 15.0)

    def test_point_needs_stated_value(self):
        stated = row("1,200원당 10P", conditions=["제주항공 J 포인트(10P=10원)"])
        self.assertAlmostEqual(benefit_rate(convert(stated)[0])[0], 0.8333, places=3)
        # 같은 카드 다른 줄에 적힌 '1P=1원'도 씁니다
        rows = convert(row("1,000원당 12P", conditions=["신라삼성포인트 1P=1원"]), row("1,000원당 38P"))
        self.assertAlmostEqual(benefit_rate(rows[1])[0], 3.8)
        # 근거 없는 포인트(본보이 등)는 그대로
        self.assertIsNone(benefit_rate(convert(row("1,000원당 5P", place="메리어트 본보이"))[0])[0])
        self.assertIsNone(benefit_rate(convert(row("1,000원당 5P"))[0])[0])

    def test_not_one_to_one_is_left(self):
        b = convert(row("1,000원당 10P", conditions=["10P=5원"]))[0]
        self.assertIsNone(benefit_rate(b)[0])

    def test_fuel_point(self):
        b = convert(row("리터당 60포인트", label="주유", conditions=["마이신한포인트 적립"]))[0]
        pct, note, _ = benefit_rate(b)
        self.assertAlmostEqual(pct, 3.0)
        self.assertIn("마이신한포인트", note)
        self.assertIsNone(benefit_rate(convert(row("리터당 40P"))[0])[0])


if __name__ == "__main__":
    unittest.main()
