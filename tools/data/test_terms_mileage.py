import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from terms_to_plans import MILE_WON, benefit_rate, mileage_to_won  # noqa: E402


def card(name, *benefits):
    return {"cardId": "x", "name": name, "benefits": list(benefits)}


class MileageWonTest(unittest.TestCase):
    """항공 마일리지 원 가치(2026-12-11 HJ 결정): 스카이패스 20원. 아시아나 제휴카드는 2026-12-17 결제분부터
    스카이패스로 1:0.82 적립되어 아시아나 1마일 = 0.82 × 20원 = 16.4원."""

    def test_values(self):
        self.assertEqual(MILE_WON, {"대한항공 스카이패스": 20, "아시아나클럽": 16.4, "싱가포르항공 크리스플라이어": 18})

    def test_skypass_rate_and_cap(self):
        c = card("대한항공SKYPASS카드", {"label": "기본", "value": "1,500원당 1마일", "valueType": "적립",
                                         "cap": 2000, "limits": "월 2천 마일"})
        b = mileage_to_won(c)["benefits"][0]
        pct, note, _ = benefit_rate(b)
        self.assertAlmostEqual(pct, 1.3333, places=3)
        self.assertIn("1마일 20원", note)
        self.assertEqual(b["cap"], 40000)
        self.assertEqual(b["limits"], "월 40,000원")

    def test_asiana_by_row_program(self):
        c = card("어떤 카드", {"label": "아시아나 마일리지", "value": "1천원당 1마일", "valueType": "적립",
                             "cap": 2000, "limits": "월 2천 마일"})
        b = mileage_to_won(c)["benefits"][0]
        pct, note, _ = benefit_rate(b)
        self.assertAlmostEqual(pct, 1.64)
        self.assertIn("스카이패스 0.82마일", note)
        self.assertEqual(b["cap"], 32800)

    def test_airline_in_place_is_not_program(self):
        # 적용처의 '대한항공/아시아나'는 가맹점이라 항공사를 정하지 않음 → 카드 이름으로 정함
        c = card("HERITAGE Classic[스카이패스형]",
                 {"label": "Flex", "place": "온라인항공(대한항공/아시아나)", "value": "1,500원당 2마일", "valueType": "적립"})
        pct, _, _ = benefit_rate(mileage_to_won(c)["benefits"][0])
        self.assertAlmostEqual(pct, 2.6667, places=3)

    def test_choice_row_uses_skypass(self):
        c = card("신협 카드", {"label": "항공 마일리지", "place": "대한항공 1,500원당 1마일 또는 아시아나 1,000원당 1마일",
                             "value": "1,500원당 1마일", "valueType": "적립"})
        pct, note, _ = benefit_rate(mileage_to_won(c)["benefits"][0])
        self.assertAlmostEqual(pct, 1.3333, places=3)
        self.assertIn("스카이패스 기준", note)

    def test_separate_rows_keep_own_value(self):
        cond = ["스카이패스·아시아나클럽 중 발급 시 선택"]
        c = card("ACE", {"label": "대한항공 마일", "value": "1,500원당 1마일", "valueType": "적립", "conditions": cond},
                 {"label": "아시아나 마일", "value": "1,000원당 1마일", "valueType": "적립", "conditions": cond})
        rows = mileage_to_won(c)["benefits"]
        self.assertAlmostEqual(benefit_rate(rows[0])[0], 1.3333, places=3)
        self.assertAlmostEqual(benefit_rate(rows[1])[0], 1.64)

    def test_krisflyer_card_18won(self):
        c = card("싱가포르항공 크리스플라이어 더 베스트 신한카드",
                 {"label": "기본적립", "place": "국내·해외 이용금액", "value": "1,500원당 2마일", "valueType": "적립"})
        pct, note, _ = benefit_rate(mileage_to_won(c)["benefits"][0])
        self.assertAlmostEqual(pct, 2.4)
        self.assertIn("크리스플라이어", note)

    def test_paid_addon_pattern(self):
        from terms_to_plans import PAID_ADDON
        self.assertTrue(PAID_ADDON.search("별도 신청, 대상 이용금액의 1% 서비스 이용료(2개월 뒤 청구)"))
        self.assertFalse(PAID_ADDON.search("전월 50만원 이상"))

    def test_mile_spend_excluded_pattern(self):
        from terms_to_plans import MILE_SPEND_EXCLUDED
        self.assertTrue(MILE_SPEND_EXCLUDED.search("MAX 적립 #1~2 대상 가맹점 이용금액"))
        self.assertFalse(MILE_SPEND_EXCLUDED.search("상품권 등 현금성 유가증권 구매 | 할인 받은 이용금액"))

    def test_unknown_program_stays(self):
        c = card("델타 스카이마일스 카드", {"label": "기본", "value": "1,500원당 1마일", "valueType": "적립"})
        b = mileage_to_won(c)["benefits"][0]
        self.assertEqual(b["value"], "1,500원당 1마일")
        self.assertIsNone(benefit_rate(b)[0])


if __name__ == "__main__":
    unittest.main()
