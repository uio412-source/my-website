"""AI 공개본과 상위 검산이 표시용 피킹률을 쓰는지 검사한다."""
import math
import unittest

import cards_compact as bundle
import verify_top


class PickingTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.cards = bundle.reviewed_cards()
        cls.data = {c['id']: c for c in cls.cards}

    def test_annual_and_headline_not_substituted(self):
        for c in self.cards:
            for s in c.get('pickingScenarios', []):
                self.assertGreater(s['monthlySpend'], 0)
                self.assertAlmostEqual(100 * s['monthlyBenefit'] / s['monthlySpend'], c['pickingRate'], places=5)
        self.assertEqual(self.data['hana-17811']['pickingRate'], 1.2)
        self.assertFalse(self.data['hana-17811'].get('pickingScenarios'))
        self.assertAlmostEqual(self.data['kb-09563']['pickingRate'], 13750 / 300000 * 100, places=5)

    def test_audit_does_not_confuse_source_and_calculation(self):
        self.assertTrue(verify_top.math_checked(self.data['post-660109442101']))
        self.assertFalse(verify_top.math_checked(self.data['hana-17811']))
        self.assertFalse(verify_top.math_checked(dict(self.data['post-660109442101'], pickingRate=30)))

    def test_shared_limit_and_excluded_gross_sale(self):
        for cid in ('post-660109442101', 'post-660109442401'):
            c = self.data[cid]
            self.assertFalse(c.get('discountExcludedFromSpend'))
            self.assertTrue(any('원매출' in s for s in c['spendExclusions']))
            self.assertEqual(len(c['benefits']), 4)
            self.assertAlmostEqual(c['pickingRate'], 10000 / (100000 + math.ceil(10000 / .3)) * 100, places=5)

    def test_rank_uses_whole_card_not_individual_discount(self):
        self.assertEqual(verify_top.best_rate({'benefits': [{'rate': '30%'}]}), 0)
        self.assertEqual(verify_top.best_rate({'benefits': [{'rate': '30%'}], 'pickingRate': 2.5}), 2.5)
        for c in self.cards:
            self.assertEqual(verify_top.best_rate(c), c.get('pickingRate', 0))


if __name__ == '__main__':
    unittest.main()
