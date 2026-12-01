import unittest
from picking_audit import allocate_spending, apply_verified_rules, best, load, picking_options

class NestedBnkCaps(unittest.TestCase):
    def test_member_caps_can_make_common_cap_unreachable(self):
        card=next(c for c in apply_verified_rules(load('catalog-snapshot.json')['cards'])
                  if c['id']=='busan-0600000031')
        low, middle, high=card['spendingPlans']
        self.assertEqual([p['minimumSpend'] for p in (low,middle,high)], [200000,300000,700000])
        self.assertEqual(len(low['groups']),1)
        self.assertEqual(middle['groups'][-1]['cap'],10000)
        self.assertEqual(high['groups'][-1]['cap'],20000)
        shopping=[r for r in high['rules'] if r['groupIds']==['shopping']]
        self.assertEqual([r['monthlyCap'] for r in shopping],[10000,4000,4000])
        self.assertEqual([r['transactionCap'] for r in shopping[1:]],[2000,2000])
        only_one_home=[r for r in high['rules'] if r['id']=='home-0'][0]
        # Weekend fixture with two 30k qualifying purchases in each of online/social.
        weekend=[{**r,'ratePercent':10 if i==0 else 4000/60000*100,
                       'maxSpend':100000 if i==0 else 60000} for i,r in enumerate(shopping)]
        plan={**high,'rules':[dict(only_one_home,maxSpend=500000),*weekend]}
        actual=allocate_spending(plan)
        self.assertAlmostEqual(actual['benefit'],48000)
        self.assertAlmostEqual(actual['totalSpend'],1200000)
        self.assertAlmostEqual(actual['percentage'],4.0)
        self.assertAlmostEqual(best(picking_options(card))['value'],310000/5300000*100)
