import unittest
from qualification_period import auto_review_reason
from model_scope_audit import scope_findings
from terms_to_plans import build_plan, build_scenarios, tier_cap

class ScopeTest(unittest.TestCase):
    def test_rolling_and_lag_not_monthly(self):
        for text in ('전전월 이용실적', '이용일 2일 전부터 92일', '최근 3개월간 월평균 이용금액'):
            self.assertIsNotNone(auto_review_reason({'spendBasis': text}))
        self.assertIsNone(auto_review_reason({'spendBasis': '전월 실적, 등록월 포함 3개월 유예'}))
        # 교통카드 이용분만 전전월로 잡히는 공통 안내는 전월 실적 카드입니다.
        self.assertIsNone(auto_review_reason({'spendBasis': '전월 1일~말일 이용금액. 교통카드는 전전월, 해외는 매입일 기준'}))
        self.assertIsNone(auto_review_reason({'spendBasis': '전월 이용금액(후불교통은 전전월 이용분)'}))
        self.assertIsNotNone(auto_review_reason({'spendBasis': '전전월 1일~말일 이용금액, 교통 포함'}))

    def test_shared_cap_missing_cannot_leak(self):
        rows = [{'label': label, 'valueType': '할인', 'value': '5%', 'shared': '쇼핑 공유',
                 'minimumSpend': 300000} for label in ('마트', '쇼핑')]
        self.assertIsNone(build_plan({'benefits': rows}, {}, 300000))
        rows[1].update(sharedCap=10000, capScope='월')
        p = build_plan({'benefits': rows}, {}, 300000)
        self.assertEqual(p['groups'][0]['cap'], 10000)
        self.assertEqual(len(p['rules']), 2)
        self.assertEqual(p['rules'][0]['groupIds'], p['rules'][1]['groupIds'])
        rows[0]['tiers'] = [{'spend': 300000, 'cap': 5000}]
        self.assertEqual(build_scenarios({'benefits': rows}, [300000]), [])

    def test_missing_real_tier_never_borrows(self):
        b = {'cap': 30000, 'tiers': [{'spend': 300000, 'cap': 5000}, {'spend': 600000, 'cap': None}]}
        self.assertEqual(tier_cap(b, 299999), (None, False))
        self.assertEqual(tier_cap(b, 600000), (None, False))

    def test_audit_detects_misgrouping_and_early_threshold(self):
        rows = [{'label': v, 'shared': '쇼핑 공유', 'minimumSpend': 300000} for v in ('마트', '쇼핑')]
        plans = [{'minimumSpend': 200000, 'rules': [{'label': v+' 5%', 'groupIds': []} for v in ('마트', '쇼핑')]}]
        self.assertEqual([k for k,_ in scope_findings({'spendingPlans': plans}, {'benefits': rows})],
                         ['A13', 'A13', 'A14'])

    def test_kt_double_conditional_limits_do_not_become_unrestricted_rates(self):
        from picking_audit import apply_verified_rules, load, picking_options
        card = next(c for c in apply_verified_rules(load('catalog-snapshot.json')['cards']) if c['id'] == 'internet-10')
        self.assertEqual(card['rewardRates'], [])
        self.assertEqual([c['minimumSpend'] for c in card['spendingPlans']], [200000, 500000, 1000000])
        self.assertEqual([round(option['value'], 2) for option in picking_options(card)], [2.5, 2, 2])
        self.assertTrue(all(not p['rules'][0]['spendExcluded'] for p in card['spendingPlans']))
