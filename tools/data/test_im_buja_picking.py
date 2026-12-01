import unittest

from picking_audit import allocate_spending, apply_verified_rules, best, load, picking_options


class ImBujaPickingTest(unittest.TestCase):
    def test_home_and_life_use_distinct_caps_and_qualification(self):
        product = next(c for c in load('catalog-snapshot.json')['cards'] if c['id'] == 'im-311621')
        # Select first, apply review across the full snapshot so references can be validated.
        card = next(c for c in apply_verified_rules(load('catalog-snapshot.json')['cards']) if c['id'] == product['id'])
        plans = card['spendingPlans']
        self.assertEqual([p['minimumSpend'] for p in plans], [200000, 300000, 700000, 1500000])
        self.assertEqual([[(g['id'], g['cap']) for g in p['groups']] for p in plans],
                         [[('home', 300000)], [('home', 300000), ('life', 10000)],
                          [('home', 300000), ('life', 20000)], [('home', 300000), ('life', 30000)]])
        lower = plans[1]
        only_one = {**lower, 'rules': [r for r in lower['rules'] if r['id'] == 'home-0']}
        self.assertAlmostEqual(allocate_spending(only_one)['benefit'], 50000)
        result = best(picking_options(card))
        self.assertAlmostEqual(result['value'], 100 * 310000 / 5300000)
        self.assertAlmostEqual(result['spend'], 5300000)

    def test_debit_movie_amount_is_not_a_shared_monthly_cap(self):
        import json
        from pathlib import Path
        from terms_to_plans import build_plan

        path = Path(__file__).resolve().parents[2] / 'data/inbox/card-terms/2026-12-01-im-zz-buja-debit-audit-dot.json'
        intake = json.loads(path.read_text())['cards'][0]
        for gate, expected in ((100000,None),(299999,None),(300000,5000),(700000,10000),(1500000,20000)):
            candidate = build_plan(intake, {}, gate)
            self.assertIsNotNone(candidate)
            caps = {g['cap'] for g in candidate['groups']}
            self.assertEqual(caps, {180000} if expected is None else {180000,expected})
        for b in intake['benefits']:
            b.pop('sharedCap', None)
            b.pop('sharedTiers', None)
        next(b for b in intake['benefits'] if b['label']=='영화')['capScope']='월'
        self.assertIsNone(build_plan(intake, {}, 300000))

    def test_debit_one_merchant_and_lifestyle_within_recurring_spend(self):
        cards = apply_verified_rules(load('catalog-snapshot.json')['cards'])
        card = next(c for c in cards if c['id']=='im-311651')
        p = next(p for p in card['spendingPlans'] if p['minimumSpend']==300000)
        example = {**p, 'rules': [r for r in p['rules'] if r['id'] in ('home-0','coffee','bakery')]}
        allocation = allocate_spending(example)
        self.assertAlmostEqual(allocation['benefit'], 35000)
        self.assertAlmostEqual(allocation['totalSpend'], 800000)
        self.assertAlmostEqual(allocation['percentage'], 4.375)
