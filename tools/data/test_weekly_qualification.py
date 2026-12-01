import unittest

from qualification_period import has_weekly_qualification
from terms_to_rules import conversion_rates


class WeeklyQualificationTest(unittest.TestCase):
    def test_weekly_threshold_is_not_a_monthly_tier(self):
        for text in ('매주 평일(월~금) 이용실적', '주간 결제실적 20만원 이상',
                     '매주 월~금 인정 이용금액 20만원 이상', '같은 주 월~금 인정 결제 5만원 이상'):
            card = {'minimumSpend': 50000, 'benefits': [{'label': '캐시백',
                     'value': '2%', 'valueType': '캐시백', 'conditions': [text]}]}
            self.assertTrue(has_weekly_qualification(card), text)
            self.assertEqual(conversion_rates(card), (None, '전월 외 또는 혼합 실적 기간: 별도 검수'))

    def test_weekly_payout_or_weekend_eligibility_is_not_weekly_spend(self):
        self.assertFalse(has_weekly_qualification({'spendBasis': '전월 40만원 이상',
            'benefits': [{'conditions': ['주 1회 지급', '주말에 이용한 금액 대상', 'Weekly 자동결제']}]}))

    def test_lotte_weekly_review_replaces_the_monthly_model(self):
        from picking_audit import apply_verified_rules, best, load, picking_options

        ids = {'lotte-C10343-A10343', 'lotte-C10343-B10347', 'lotte-C10343-B10576'}
        patched = [c for c in apply_verified_rules(load('catalog-snapshot.json')['cards']) if c['id'] in ids]
        self.assertEqual({c['id'] for c in patched}, ids)
        for card in patched:
            self.assertEqual(card['pickingSpendBasis'], 'weekly')
            self.assertIsNone(card['minimumSpend'])
            self.assertEqual(card['spendingPlans'], [])
            options = picking_options(card)
            self.assertEqual(len(options), 1)
            option = best(options)
            self.assertEqual((option['spend'], card['pickingScenarios'][0]['monthlyBenefit']), (1200000, 20000))
            self.assertAlmostEqual(option['value'], 100 * 20000 / 1200000)
