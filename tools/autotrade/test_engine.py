import unittest
from copy import deepcopy
from datetime import date, timedelta
from decimal import Decimal

from engine import lv_multiplier, plan_day, rebalance_days, update_episode


TODAY = "2026-12-10"
TOMORROW = "2026-12-11"


class EngineTests(unittest.TestCase):
    def setUp(self):
        self.cfg = {
            "plans": [{"id": "btc", "broker": "binance", "symbol": "BTCUSDT",
                       "dailyAmount": 0, "currency": "USDT", "lvAsset": "btc",
                       "enabled": True}],
            "lvMode": {"enabled": True, "multipliers": {"0": 1, "1": 1.5, "2": 2}},
            "allocation": {"enabled": True, "stockPct": 70, "bandPct": 5,
                           "minDays": 30, "maxDays": 90, "sellWhenOver": False},
            "limits": {"maxOrderPerPlan": None, "maxDailyTotalKRW": None},
        }
        self.snapshot = {
            "zones": {"btc": {"zone": 0, "lv": 650}},
            "accounts": {"binance:USDT": {"stockValue": 400, "cash": 600}},
            "minOrder": {},
            "fx": {"USDT": 1400, "USD": 1400, "KRW": 1},
        }

    def plan(self, state=None, day=TODAY):
        return plan_day(self.cfg, self.snapshot, {} if state is None else state, day)

    def zone(self, zone, lv):
        self.snapshot["zones"]["btc"] = {"zone": zone, "lv": lv}

    def balance(self, stock, cash):
        self.snapshot["accounts"]["binance:USDT"] = {"stockValue": stock, "cash": cash}

    def add_plan(self, plan_id, currency):
        self.cfg["plans"].append({
            "id": plan_id, "broker": "meritz", "symbol": plan_id.upper(),
            "dailyAmount": 10, "currency": currency, "lvAsset": plan_id, "enabled": True,
        })

    def test_multipliers_and_daily_order_fields(self):
        self.assertEqual([lv_multiplier(self.cfg, zone) for zone in range(3)], [1, 1.5, 2])
        self.assertEqual(lv_multiplier(self.cfg, None), 1)
        self.zone(1, 850)
        self.cfg["plans"][0]["dailyAmount"] = 10
        order, = self.plan()["orders"]
        self.assertEqual(order, {"planId": "btc", "broker": "binance", "symbol": "BTCUSDT",
                                 "side": "BUY", "quoteAmount": 15, "currency": "USDT",
                                 "reason": "일일 적립 매수입니다."})

    def test_rebalance_days(self):
        for lv, expected in [(500, 90), (700, 90), (850, 60), (1000, 30), (1200, 30)]:
            with self.subTest(lv=lv):
                self.assertEqual(rebalance_days(lv), expected)
        self.assertEqual(rebalance_days(700, 40, 80), 80)

    def test_zone_one_prepares_without_rebalance_purchase(self):
        self.zone(1, 850)
        result = self.plan()
        self.assertEqual(result["orders"], [])
        episode = result["state"]["episodes"]["binance:USDT"]
        self.assertEqual(episode["duration"], 60)
        self.assertEqual(float(episode["initialShortfall"]), 300)
        self.assertEqual(episode["daysUsed"], 0)

    def test_zone_two_purchases_in_installments_with_initial_shortfall_cap(self):
        self.zone(1, 850)
        state = self.plan()["state"]
        self.zone(2, 1000)
        self.balance(0, 1000)
        result = self.plan(state, TOMORROW)
        self.assertEqual(result["orders"][0]["quoteAmount"], 10)
        self.assertEqual(result["state"]["episodes"]["binance:USDT"]["duration"], 60)

    def test_price_drop_recalculates_over_remaining_days(self):
        self.zone(2, 850)
        first = self.plan()
        self.assertEqual(first["orders"][0]["quoteAmount"], 5)
        self.balance(300, 595)
        second = self.plan(first["state"], TOMORROW)
        self.assertAlmostEqual(second["orders"][0]["quoteAmount"], 326.5 / 59)

    def test_two_deep_zone_plans_share_one_account_rebalance_budget(self):
        self.zone(2, 850)
        self.cfg["plans"].append(dict(self.cfg["plans"][0], id="eth", symbol="ETHUSDT"))
        result = self.plan()
        self.assertEqual([order["quoteAmount"] for order in result["orders"]], [2.5, 2.5])
        self.assertEqual(len(result["state"]["episodes"]), 1)

    def test_rebalance_respects_target_with_base_purchases(self):
        self.zone(1, 850)
        state = self.plan()["state"]
        self.zone(2, 1000)
        self.balance(695, 305)
        self.cfg["plans"][0]["dailyAmount"] = 2.49
        result = self.plan(state, TOMORROW)
        self.assertEqual(result["orders"][0]["quoteAmount"], 5)

    def test_base_purchase_can_cross_target_and_excess_warns_in_zone_zero(self):
        self.balance(760, 240)
        self.cfg["plans"][0]["dailyAmount"] = 10
        result = self.plan()
        self.assertEqual(result["orders"][0]["quoteAmount"], 10)
        self.assertTrue(result["warnings"])

    def test_cash_shortfall_and_shared_account_balance(self):
        self.balance(0, 4)
        self.cfg["plans"][0]["dailyAmount"] = 10
        second = dict(self.cfg["plans"][0], id="eth", symbol="ETHUSDT")
        self.cfg["plans"].append(second)
        result = self.plan()
        self.assertEqual([order["quoteAmount"] for order in result["orders"]], [4])

    def test_below_minimum_skips_without_carryover(self):
        self.cfg["plans"][0]["dailyAmount"] = 4
        self.snapshot["minOrder"]["binance:BTCUSDT"] = 5
        first = self.plan()
        self.assertEqual(first["orders"], [])
        self.cfg["plans"][0]["dailyAmount"] = 5
        second = self.plan(first["state"], TOMORROW)
        self.assertEqual(second["orders"][0]["quoteAmount"], 5)

    def test_same_date_is_idempotent_and_inputs_are_unchanged(self):
        self.zone(2, 850)
        first = self.plan()
        state = first["state"]
        original = deepcopy((self.cfg, self.snapshot, state))
        second = self.plan(state)
        self.assertEqual(second["orders"], [])
        self.assertEqual(second["state"], state)
        self.assertIsNot(second["state"], state)
        self.assertEqual((self.cfg, self.snapshot, state), original)
        self.assertEqual(state["lastRun"]["btc"], TODAY)

    def test_episode_ends_after_twenty_distinct_consecutive_trading_days(self):
        episode = update_episode({}, 2, 1000, TODAY)
        self.assertEqual(episode["duration"], 30)
        day = date.fromisoformat(TODAY)
        for count in range(1, 21):
            day += timedelta(days=1)
            while day.weekday() >= 5:
                day += timedelta(days=1)
            episode = update_episode(episode, 0, 650, day.isoformat())
            if count < 20:
                self.assertEqual(episode["zeroDays"], count)
                self.assertEqual(update_episode(episode, 0, 650, day.isoformat()), episode)
        self.assertEqual(episode, {})

    def test_return_to_pink_resets_zero_streak_without_changing_duration(self):
        episode = update_episode({}, 1, 850, TODAY)
        episode = update_episode(episode, 0, 650, TOMORROW)
        episode = update_episode(episode, 2, 1000, "2026-12-14")
        self.assertEqual((episode["zeroDays"], episode["duration"], episode["daysUsed"]),
                         (0, 60, 1))

    def test_daily_total_converts_currencies_and_keeps_same_day_spend(self):
        self.cfg["plans"][0]["dailyAmount"] = 10
        self.cfg["limits"]["maxDailyTotalKRW"] = 21000
        first = self.plan()
        self.add_plan("qqq", "USD")
        self.add_plan("sec", "KRW")
        self.snapshot["accounts"].update({
            "meritz:USD": {"stockValue": 0, "cash": 100},
            "meritz:KRW": {"stockValue": 0, "cash": 100},
        })
        second = self.plan(first["state"])
        self.assertEqual([(order["planId"], order["quoteAmount"])
                          for order in second["orders"]], [("qqq", 5)])

    def test_fractional_exchange_conversion_preserves_daily_cap(self):
        self.cfg["plans"][0]["dailyAmount"] = 10
        self.cfg["limits"]["maxDailyTotalKRW"] = 400
        order, = self.plan()["orders"]
        self.assertLessEqual(Decimal(str(order["quoteAmount"])) * 1400, 400)
        self.assertAlmostEqual(order["quoteAmount"], 400 / 1400)

    def test_lv_mode_off_keeps_unscaled_base(self):
        self.cfg["lvMode"]["enabled"] = False
        self.cfg["plans"][0]["dailyAmount"] = 10
        self.zone(1, 850)
        self.assertEqual(self.plan()["orders"][0]["quoteAmount"], 10)

    def test_episodes_are_independent_by_account(self):
        self.add_plan("qqq", "USD")
        self.zone(1, 850)
        self.snapshot["accounts"]["meritz:USD"] = {"stockValue": 0, "cash": 900}
        self.snapshot["zones"]["qqq"] = {"zone": 2, "lv": 1000}
        result = self.plan()
        episodes = result["state"]["episodes"]
        self.assertEqual(episodes["binance:USDT"]["duration"], 60)
        self.assertEqual(episodes["meritz:USD"]["duration"], 30)
        self.assertEqual([order["planId"] for order in result["orders"]], ["qqq"])

    def test_plan_cap_applies_to_combined_purchase(self):
        self.cfg["plans"][0]["dailyAmount"] = 3
        self.cfg["limits"]["maxOrderPerPlan"] = 8
        self.zone(2, 1000)
        self.assertEqual(self.plan()["orders"][0]["quoteAmount"], 8)

    def test_minimum_applies_to_combined_purchase(self):
        self.cfg["plans"][0]["dailyAmount"] = 2
        self.snapshot["minOrder"]["binance:BTCUSDT"] = 12
        self.zone(2, 1000)
        self.assertEqual(self.plan()["orders"][0]["quoteAmount"], 14)

    def test_missing_exchange_rate_skips_order_under_daily_cap(self):
        self.cfg["plans"][0]["dailyAmount"] = 10
        self.cfg["limits"]["maxDailyTotalKRW"] = 21000
        self.snapshot["fx"].pop("USDT")
        result = self.plan()
        self.assertEqual(result["orders"], [])
        self.assertTrue(result["warnings"])

    def test_stop_produces_no_orders_or_state_changes(self):
        self.cfg["plans"][0]["dailyAmount"] = 10
        self.snapshot["stop"] = True
        state = {"lastRun": {"btc": "2026-12-09"}}
        result = self.plan(state)
        self.assertEqual(result["orders"], [])
        self.assertEqual(result["state"], state)


if __name__ == "__main__":
    unittest.main()
