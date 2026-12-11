"""월 n회만 제한된 혜택 줄을 한도 없는 요율로 옮기지 않는지 (2026-12-11 전수검사)."""
import unittest

from terms_to_plans import build_rates


def card(*benefits):
    return {"cardId": "t", "name": "t", "minimumSpend": 0, "benefits": list(benefits)}


def row(label, value, limits=None, conditions=None):
    return {"label": label, "value": value, "valueType": "할인", "minimumSpend": 0, "cap": None,
            "limits": limits, "conditions": conditions}


class CountLimitedRateTest(unittest.TestCase):
    def rates(self, *benefits):
        rates, skipped = build_rates(card(*benefits), {})
        return {r["label"]: r["monthlyCapValue"] for r in rates}, skipped

    def test_per_visit_amount_times_count_becomes_cap(self):
        # IBK K-패스 체크: 편의점 5% · 통합 1일 1회·월 2회 · 1회 1만원 한도 → 월 1,000원
        rates, _ = self.rates(row("편의점", "5%", "통합 1일 1회·월 2회 · 1회 1만원 한도"),
                              row("커피", "10%", "통합 1일 1회·월 2회 · 1회 1만원 한도"))
        self.assertEqual(rates, {"편의점": 1000, "커피": 2000})

    def test_minimum_payment_times_count(self):
        rates, _ = self.rates(row("쇼핑 할인", "5%", "통합 월 2회", ["건당 3만원 이상"]))
        self.assertEqual(rates, {"쇼핑 할인": 3000})

    def test_count_without_amount_is_skipped(self):
        rates, skipped = self.rates(row("해외직구몰 할인", "5%", "월 2회"))
        self.assertEqual(rates, {})
        self.assertTrue(any("월 2회 제한" in s for s in skipped))

    def test_explicit_no_amount_limit_and_non_count_phrases_stay_uncapped(self):
        rates, _ = self.rates(row("현대백화점", "5%", "월 3회·이용금액·전월실적 조건 없음"),
                              row("국내외 가맹점", "0.1%", "전월실적·통합한도 제한 없음", ["전월 1회 이상 납부 실적 필요"]),
                              row("선택적립", "1.5%", None, ["3개 중 1개 선택(월 1회 변경)"]))
        self.assertEqual(rates, {"현대백화점": None, "국내외 가맹점": None, "선택적립": None})


if __name__ == "__main__":
    unittest.main()
