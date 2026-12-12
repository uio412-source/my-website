"""Offline tests for broker protocol and execution state."""

from contextlib import redirect_stdout
from decimal import Decimal
from io import BytesIO, StringIO
import itertools
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from urllib.error import HTTPError
from urllib.parse import parse_qs, urlsplit

from brokers import BrokerError
from brokers.binance import BinanceBroker
from brokers.meritz import MeritzBroker
import run


BTC = {"id": "btc", "broker": "binance", "symbol": "BTCUSDT", "market": "crypto",
       "currency": "USDT", "dailyAmount": 10, "lvAsset": "btc"}
DATE = "2026-12-12"


class BinanceTests(unittest.TestCase):
    def setUp(self):
        self.broker = BinanceBroker("test-key", "test-secret")
        self.info = {
            "baseAsset": "BTC", "quoteAsset": "USDT", "quoteAssetPrecision": 2,
            "filters": [{"filterType": "NOTIONAL", "minNotional": "5", "applyMinToMarket": True}],
        }

    def test_signed_query_and_clock_adjustment(self):
        with patch("brokers.binance.time.time_ns", return_value=1699999999000000000), \
                patch.object(self.broker, "_http", side_effect=[
                    {"serverTime": 1700000000000}, {}
                ]) as http:
            self.broker._request("GET", "/test", [("symbol", "BTCUSDT")], signed=True)
        self.assertEqual(http.call_args_list[0].args[1], "https://api.binance.com/api/v3/time")
        self.assertEqual(http.call_args.args, (
            "GET", "https://api.binance.com/test?symbol=BTCUSDT&timestamp=1700000000000"
            "&recvWindow=5000&signature=c201372a9a7f79a53a289fccae4136f400d519701924c18cb6c5ecc7e2c4e6c6",
            {"X-MBX-APIKEY": "test-key"}, None,
        ))

    def test_snapshot_prices_balances_and_minimum(self):
        with patch.object(self.broker, "_http", side_effect=[
            {"serverTime": 1700000000000},
            {"balances": [{"asset": "BTC", "free": "1.2", "locked": "0.8"},
                          {"asset": "USDT", "free": "50", "locked": "9"}]},
            {"symbols": [self.info]}, {"price": "100"},
        ]) as http:
            snap = self.broker.snapshot([BTC, dict(BTC, id="second")])
        self.assertEqual(snap, {"accounts": {"binance:USDT": {"stockValue": 200, "cash": 50}},
                                "minOrder": {"binance:BTCUSDT": 5},
                                "prices": {"binance:BTCUSDT": 100}})
        self.assertEqual(http.call_count, 4)

    def test_min_notional_fallback(self):
        old = {"filterType": "MIN_NOTIONAL", "minNotional": "7"}
        self.info["filters"].append(old)
        self.assertEqual(self.broker._minimum(self.info), 5)
        self.info["filters"][0]["applyMinToMarket"] = False
        self.assertEqual(self.broker._minimum(self.info), 7)
        self.info["filters"] = [old]
        self.assertEqual(self.broker._minimum(self.info), 7)

    def make_order(self):
        self.broker._symbols["BTCUSDT"] = self.info
        self.broker._clock_offset = 0
        return {"symbol": "BTCUSDT", "planId": "btc", "date": DATE, "quoteAmount": 12.349}

    def test_quote_quantity_rounds_down(self):
        order = self.make_order()
        with patch.object(self.broker, "_http", return_value={
            "orderId": 123, "executedQty": "0.001"
        }) as http:
            result = self.broker.place(order, 100)
        query = parse_qs(urlsplit(http.call_args.args[1]).query)
        self.assertEqual(query["quoteOrderQty"], ["12.34"])
        self.assertEqual(query["type"], ["MARKET"])
        self.assertEqual(query["side"], ["BUY"])
        self.assertEqual(query["newClientOrderId"], ["mrs-btc-20261212"])
        self.assertEqual((result["ok"], result["orderId"], result["qty"]), (True, "123", 0.001))

    def test_http_errors(self):
        order = self.make_order()
        for code, message in (
            (451, "Binance가 이 지역(IP)에서의 접속을 막았습니다(451)."),
            (400, "-1013: Invalid order"),
        ):
            with self.subTest(code=code):
                error = HTTPError("https://api.binance.com", code, "", {},
                                  BytesIO(b'{"code":-1013,"msg":"Invalid order"}'))
                with patch("brokers.urlopen", side_effect=error):
                    result = self.broker.place(order, 100)
                self.assertFalse(result["ok"])
                self.assertEqual(result["message"], message)


class MeritzTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.broker = MeritzBroker("meritz-key", "meritz-secret", directory.name)

    @staticmethod
    def accepted():
        return {"rsp_cd": "0001", "data": {"warn_cls_code": "0", "oder_no": "99"}}

    def place(self, market, response, amount=105):
        order = {"market": market, "symbol": "005930" if market == "kr" else "QQQ",
                 "quoteAmount": amount}
        self.broker._exchanges["QQQ"] = "NY"
        with patch.object(self.broker, "_access_token", return_value="dummy"), \
                patch.object(self.broker, "_http", return_value=response) as http:
            result = self.broker.place(order, 50)
        return result, http

    def test_mac_address(self):
        with patch("brokers.meritz.uuid.getnode", return_value=0x00AABBCCDDEE):
            self.assertEqual(self.broker._mac_address(), "00AABBCCDDEE")

    def test_domestic_body_and_floor(self):
        result, http = self.place("kr", self.accepted())
        method, url, headers, body = http.call_args.args
        self.assertEqual((method, url), ("POST", self.broker.base_url + "/trading/v1/orders/buy"))
        self.assertEqual(headers["authorization"], "Bearer dummy")
        self.assertEqual(headers["content-type"], "application/json; charset=utf-8")
        self.assertRegex(headers["mac_address"], r"^[0-9A-F]{12}$")
        self.assertEqual(json.loads(body), {
            "iscd": "A005930", "odqt": "2", "oder_unpr": "0",
            "oder_cls_code": "05", "oder_cond_cls_code": "0", "orgl_oder_no": "0",
            "whol_rctf_cncl_yn": "N", "warn_cnfr_yn": "N", "exch_kind_code": "01",
        })
        self.assertEqual((result["ok"], result["orderId"], result["qty"]), (True, "99", 2))

    def test_overseas_body(self):
        result, http = self.place("us", self.accepted())
        self.assertTrue(result["ok"])
        self.assertTrue(http.call_args.args[1].endswith("/trading/v1/overseas/orders/buy"))
        self.assertEqual(json.loads(http.call_args.args[3]), {
            "ovrs_stck_symb_iscd": "QQQ", "ovrs_exch_vndr_idno": "0321",
            "oder_cls_code": "05", "oder_cond_cls_code": "0", "odqt": "2",
            "ovrs_stck_oder_prc": "0",
        })

    def test_warning_does_not_resubmit(self):
        result, http = self.place("kr", {
            "rsp_cd": "0001", "data": {"warn_cls_code": "1", "warn_msg": "확인 필요"}
        })
        self.assertFalse(result["ok"])
        self.assertEqual(result["message"], "확인 필요")
        http.assert_called_once()

    def test_zero_shares_do_not_submit(self):
        result, http = self.place("kr", self.accepted(), amount=49.9)
        self.assertEqual((result["ok"], result["qty"]), (False, 0))
        http.assert_not_called()

    def test_token_cache(self):
        with patch.object(self.broker, "_http", return_value={
            "access_token": "cached", "expires_in": 43200,
        }) as http, patch("brokers.meritz.time.time", return_value=1000):
            self.assertEqual(self.broker._access_token(), "cached")
            other = MeritzBroker("meritz-key", "meritz-secret", self.broker.token_path.parent)
            self.assertEqual(other._access_token(), "cached")
        self.assertEqual(self.broker.token_path.stat().st_mode & 0o777, 0o600)
        method, url, headers, body = http.call_args.args
        self.assertEqual((method, url), ("POST", self.broker.base_url + "/oauth2/token"))
        self.assertEqual(headers["content-type"], "application/x-www-form-urlencoded")
        self.assertEqual(parse_qs(body.decode()), {
            "grant_type": ["client_credentials"], "client_id": ["meritz-key"],
            "client_secret": ["meritz-secret"], "scope": ["login"],
        })
        with patch.object(other, "_http", return_value={
            "access_token": "fresh", "expires_in": 43200,
        }) as http, patch("brokers.meritz.time.time", return_value=43600):
            self.assertEqual(other._access_token(), "fresh")
        http.assert_called_once()

    def test_snapshot_accounts_and_exchange_discovery(self):
        plans = [{"market": "kr", "symbol": "005930"}, {"market": "us", "symbol": "QQQ"}]
        with patch.object(self.broker, "_access_token", return_value="dummy"), \
                patch.object(self.broker, "_http", side_effect=[
                    {"data": {"oder_able_cash_amt": "500"}},
                    {"tr_cont_key": "next", "data": [
                        {"iscd": "A005930", "vltn_amt": "100"}, {"iscd": "other", "vltn_amt": "9"},
                    ]},
                    {"data": [{"crcd": "USD", "frcr_amt": "20"}]},
                    {"data": [{"crcd": "USD", "frcr_vltn_amt": "30"},
                              {"crcd": "JPY", "frcr_vltn_amt": "999"}]},
                    {"rsp_cd": "broken", "data": {"stck_prpr": "80"}},
                    {"data": {"prpr": "0"}},
                    {"data": {"prpr": "10"}},
                ]) as http:
            snapshot = self.broker.snapshot(plans)
        self.assertEqual(snapshot["accounts"], {"meritz:KRW": {"cash": 500, "stockValue": 100},
                                                "meritz:USD": {"cash": 20, "stockValue": 30}})
        self.assertEqual(snapshot["minOrder"], {"meritz:005930": 80, "meritz:QQQ": 10})
        self.assertEqual(self.broker._exchanges["QQQ"], "NY")
        self.assertIn("mrkt_cls_code=OQ", http.call_args_list[-2].args[1])
        self.assertIn("mrkt_cls_code=NY", http.call_args.args[1])
        self.assertTrue(self.broker.warnings)


class RunnerTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        self.state_dir = self.root / "state"
        self.state_dir.mkdir()
        self.state_path = self.state_dir / "state.json"
        self.log = self.state_dir / "orders.jsonl"
        self.config_path = self.root / "autotrade.json"
        self.config = {"version": 1, "plans": [BTC], "live": True,
                       "limits": {"maxDailyTotalKRW": 20000}}
        self.env = {"BINANCE_API_KEY": "test-key", "BINANCE_API_SECRET": "test-secret",
                    "AUTOTRADE_LIVE": "1"}
        self.process_live = "1"
        self.data = {"index.json": {"assets": [{"id": "btc", "last": {"zone": 2, "lv": 990}}]},
                     "holdings_lv.json": {"items": {}}, "dividends.json": {"fx": {"USDKRW": 1000}}}

    def invoke(self, *flags, order_results=()):
        self.config_path.write_text(json.dumps(self.config), encoding="utf-8")
        args = ["--config", str(self.config_path), "--date", DATE, "--state-dir", str(self.state_dir)]
        output = StringIO()
        with redirect_stdout(output), patch("run.read_env", return_value=self.env), \
                patch.dict(os.environ, {"AUTOTRADE_LIVE": self.process_live}), \
                patch("run.fetch_json", side_effect=lambda url: self.data[url.rsplit("/", 1)[1]]), \
                patch.object(run.BinanceBroker, "place", side_effect=order_results) as place, \
                patch.object(run.BinanceBroker, "snapshot", return_value={
                    "accounts": {"binance:USDT": {"cash": 100, "stockValue": 0}},
                    "minOrder": {"binance:BTCUSDT": 5}, "prices": {"binance:BTCUSDT": 100},
                }):
            code = run.main([*args, *flags])
        return code, output.getvalue(), place

    def test_dry_run_leaves_state_available_for_live(self):
        code, output, place = self.invoke()
        self.assertEqual(code, 0)
        self.assertIn("btc | 10 USDT", output)
        self.assertFalse(self.state_path.exists())
        self.assertFalse(self.log.exists())
        place.assert_not_called()

    def test_live_requires_all_three_conditions(self):
        for flag, config, env in itertools.product((False, True), repeat=3):
            with self.subTest(flag=flag, config=config, env=env):
                self.assertEqual(run.live_enabled(flag, {"live": config},
                                                  {"AUTOTRADE_LIVE": "1" if env else "0"}),
                                 flag and config and env)
        self.assertFalse(run.live_enabled(True, {"live": 1}, {"AUTOTRADE_LIVE": "1"}))

    def test_failed_order_restores_state_and_can_retry(self):
        self.config["plans"] = [BTC, dict(BTC, id="other")]
        self.state_path.write_text('{"lastRun":{"btc":"2026-12-11"}}', encoding="utf-8")
        accepted = run.order_result(True, "1", 0.1, "주문 접수")
        denied = run.order_result(message="거절 test-secret")
        code, output, place = self.invoke("--live", order_results=[denied, accepted])
        self.assertEqual(code, 1)
        self.assertEqual(place.call_count, 2)
        state = json.loads(self.state_path.read_text(encoding="utf-8"))
        self.assertEqual(state["lastRun"], {"btc": "2026-12-11", "other": DATE})
        self.assertEqual(state["daily"]["spentKRW"], "10000.0")
        records = [json.loads(line) for line in self.log.read_text(encoding="utf-8").splitlines()]
        self.assertEqual([row["ok"] for row in records], [False, True])
        self.assertTrue(all(row["live"] and row["date"] == DATE for row in records))
        self.assertNotIn("test-secret", output + self.log.read_text(encoding="utf-8"))

        code, _, place = self.invoke("--live", order_results=[accepted])
        self.assertEqual(code, 0)
        place.assert_called_once()
        self.assertEqual(place.call_args.args[0]["planId"], "btc")
        self.assertEqual(json.loads(self.state_path.read_text())["lastRun"], {"btc": DATE, "other": DATE})

    def test_failed_rebalance_releases_daily_extra(self):
        self.config["allocation"] = {"enabled": True}
        code, _, place = self.invoke("--live", order_results=[run.order_result(message="거절")])
        self.assertEqual(code, 1)
        first_amount = place.call_args.args[0]["quoteAmount"]
        self.assertGreater(first_amount, BTC["dailyAmount"])
        state = json.loads(self.state_path.read_text())
        self.assertEqual(Decimal(state["episodes"]["binance:USDT"]["extraBought"]), 0)
        code, _, place = self.invoke("--live", order_results=[
            run.order_result(True, "1", 0.1, "주문 접수")
        ])
        self.assertEqual(code, 0)
        self.assertEqual(place.call_args.args[0]["quoteAmount"], first_amount)

    def test_market_filter_and_stop_skip_orders(self):
        code, output, place = self.invoke("--live", "--only", "kr,us")
        self.assertEqual(code, 0)
        self.assertIn("주문 없음", output)
        place.assert_not_called()
        (self.state_dir / "STOP").touch()
        code, output, place = self.invoke("--live")
        self.assertEqual(code, 0)
        self.assertIn("STOP", output)
        place.assert_not_called()
        self.assertFalse(self.log.exists())

    def test_no_fx_skips_foreign_order_with_daily_cap(self):
        self.data["dividends.json"] = {}
        code, output, place = self.invoke("--live")
        self.assertEqual(code, 0)
        self.assertIn("환율이 없습니다", output)
        place.assert_not_called()

    def test_missing_credentials_skip_plan(self):
        self.env.pop("BINANCE_API_SECRET")
        code, output, place = self.invoke("--live")
        self.assertEqual(code, 0)
        self.assertIn("API 키가 없어 계획을 건너뜁니다", output)
        place.assert_not_called()

    def test_state_directory_dotenv_and_environment_precedence(self):
        (self.state_dir / ".env").write_text(
            '# 계정\nBINANCE_API_KEY="local=value"\nAUTOTRADE_LIVE=0\n', encoding="utf-8")
        with patch.dict(os.environ, {"AUTOTRADE_LIVE": "1"}, clear=True), \
                patch("run.Path.cwd", return_value=self.root):
            values = run.read_env(self.state_dir)
        self.assertEqual(values, {"BINANCE_API_KEY": "local=value", "AUTOTRADE_LIVE": "1"})

    def test_live_switch_in_dotenv_is_ignored(self):
        (self.state_dir / ".env").write_text("AUTOTRADE_LIVE=1\n", encoding="utf-8")
        with patch.dict(os.environ, {}, clear=True), \
                patch("run.Path.cwd", return_value=self.root):
            self.assertNotIn("AUTOTRADE_LIVE", run.read_env(self.state_dir))

    def test_live_needs_process_environment_not_loaded_env(self):
        self.process_live = ""
        code, output, place = self.invoke("--live")
        self.assertEqual(code, 0)
        self.assertIn("모의 실행", output)
        place.assert_not_called()
        self.assertFalse(self.state_path.exists())


if __name__ == "__main__":
    unittest.main()
