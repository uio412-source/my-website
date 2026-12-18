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

    def test_exclusions_are_explicit_and_not_discount_only(self):
        for c in self.cards:
            self.assertIsInstance(c.get('benefitSpendExcluded'), bool, c['id'])
        self.assertFalse(self.data['lotte-C15817-A15817']['benefitSpendExcluded'])
        self.assertFalse(self.data['mg-104064']['benefitSpendExcluded'])
        phone = next(b for b in self.data['mg-104064']['benefits'] if b.get('category') == '통신')
        self.assertTrue(phone['spendExcluded'])
        for cid in ('woori-104140', 'hana-15446'):
            self.assertTrue(self.data[cid]['benefitSpendExcluded'])
            self.assertFalse(self.data[cid].get('discountExcludedFromSpend'))
        self.assertFalse(bundle.compact({'id':'test', 'benefits':[{'detail':'전월실적 할인금액 안내'}]}).get('discountExcludedFromSpend'))

    def test_source_exclusions_are_not_truncated_or_confused_with_other_cards(self):
        source = dict(id='test', type='credit', name='테스트신용카드', benefits=[])
        terms = dict(cardId='test', cardType='credit', name='테스트신용카드',
                     spendExclusions=['상품권'] * 12 + ['할인받은 매출'], benefitExclusions=['국세'])
        merged = bundle.compact(source, terms)
        self.assertIn('할인받은 매출', merged['spendExclusions'])
        self.assertIn('국세', merged['benefitExclusions'])
        self.assertNotIn('spendExclusions', bundle.compact(source, dict(terms,cardType='debit')))
        self.assertNotIn('spendExclusions', bundle.compact(source, dict(terms,cardId='other')))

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


    def test_discontinued_cards_flagged_and_out_of_digest(self):
        # 사이트 판정(applyReviewedIssuance)과 같은 단종만 표시하고, 추천 요약에서는 뺀다.
        card = {'id': 'x', 'name': '아름다운', 'type': 'credit', 'issuer': '신한카드'}
        rec = {'name': '아름다운', 'cardType': 'credit', 'issuer': '신한카드', 'status': 'discontinued',
               'discontinuationSourceUrl': 'https://www.shinhancard.com/notice'}
        today = '2026-12-18'
        apply = lambda r, c=card: bundle.apply_issuance([c], {'x': r}, today)[0]
        self.assertEqual(apply(dict(rec, discontinuedAt='2026-12-01'))['discontinuedAt'], '2026-12-01')
        self.assertIsNone(apply(dict(rec, discontinuedAt=None))['discontinuedAt'])
        self.assertNotIn('discontinuedAt', apply(dict(rec, discontinuedAt='2026-12-22')))  # 시행 전
        self.assertNotIn('discontinuedAt', apply(dict(rec, discontinuedAt='2026-02-30')))
        self.assertNotIn('discontinuedAt', apply(dict(rec, discontinuationSourceUrl='https://shinhancard.com.example.org/n')))
        self.assertNotIn('discontinuedAt', apply(rec, dict(card, type='debit')))
        flagged = bundle.compact(dict(card, benefits=[], discontinuedAt=None))
        self.assertTrue(flagged['discontinued'])
        self.assertNotIn('discontinued', bundle.compact(dict(card, benefits=[])))
        disc = [c for c in self.cards if c.get('discontinued')]
        self.assertTrue(disc)
        self.assertTrue(self.data['hyundai-nolhc'].get('discontinued'))
        self.assertTrue(all(c.get('discontinued') for c in self.cards[len(self.cards) - len(disc):]))


if __name__ == '__main__':
    unittest.main()
