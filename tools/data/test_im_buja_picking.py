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
