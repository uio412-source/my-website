import unittest
from terms_to_rules import conversion_rates
class TestTermsPointGuard(unittest.TestCase):
    def test_explicit_money_and_unknown_points_are_not_the_same(self):
        for label,kind,conditions,accepted in [
                ("청구할인", "할인", [], True),
                ("몰", "적립", ["M포인트 지급"], False),
                ("멤버십", "적립", ["포인트 자동 사용"], False)]:
            with self.subTest(label=label):
                card = dict(minimumSpend=500000, benefits=[dict(
                    label=label, value="5%", valueType=kind, cap=10000, capScope="월",
                    conditions=conditions)])
                rates,_ = conversion_rates(card)
                self.assertEqual(bool(rates),accepted)
                if accepted:
                    self.assertEqual(rates[0]["monthlyCapValue"],10000)
if __name__=='__main__':
    unittest.main()
