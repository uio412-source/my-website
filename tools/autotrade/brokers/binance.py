"""Binance spot account data and quote-sized market buys."""

import hashlib
import hmac
import time
from collections import defaultdict
from datetime import date
from decimal import Decimal, InvalidOperation, ROUND_DOWN
from urllib.parse import urlencode

from . import Broker, BrokerError, order_result


class BinanceBroker(Broker):
    def __init__(self, api_key, api_secret, testnet=False):
        self.api_key = api_key
        self.api_secret = api_secret
        self.base_url = ("https://testnet.binance.vision" if testnet
                         else "https://api.binance.com")
        self._clock_offset = None
        self._symbols = {}

    def _error_message(self, status, raw):
        if status == 451:
            return "Binance가 이 지역(IP)에서의 접속을 막았습니다(451)."
        if isinstance(raw, dict) and "code" in raw:
            return f"{raw['code']}: {raw.get('msg', '')}"
        return super()._error_message(status, raw)

    def _sign(self, query):
        return hmac.new(self.api_secret.encode(), query.encode(), hashlib.sha256).hexdigest()

    def _request(self, method, path, params=(), *, signed=False):
        headers = {}
        if signed:
            if self._clock_offset is None:
                server = self._request("GET", "/api/v3/time")
                self._clock_offset = int(server["serverTime"]) - time.time_ns() // 1_000_000
            timestamp = time.time_ns() // 1_000_000 + self._clock_offset
            params = [*params, ("timestamp", timestamp), ("recvWindow", 5000)]
            headers["X-MBX-APIKEY"] = self.api_key
        query = urlencode(params)
        if signed:
            query += "&signature=" + self._sign(query)
        url = self.base_url + path + ("?" + query if query else "")
        return self._http(method, url, headers, None)

    def _symbol_info(self, symbol):
        if symbol not in self._symbols:
            response = self._request("GET", "/api/v3/exchangeInfo", {"symbol": symbol})
            symbols = response.get("symbols") or []
            if not symbols:
                raise BrokerError(f"{symbol} 거래 정보를 찾을 수 없습니다.")
            self._symbols[symbol] = symbols[0]
        return self._symbols[symbol]

    @staticmethod
    def _minimum(info):
        filters = {rule["filterType"]: rule for rule in info.get("filters", [])}
        notional = filters.get("NOTIONAL", {})
        if notional.get("applyMinToMarket") is True:
            return Decimal(notional["minNotional"])
        return Decimal(filters.get("MIN_NOTIONAL", {}).get("minNotional", "0"))

    def snapshot(self, plans):
        accounts, minimums, prices = {}, {}, {}
        if not plans:
            return {"accounts": accounts, "minOrder": minimums, "prices": prices}
        response = self._request("GET", "/api/v3/account",
                                 [("omitZeroBalances", "true")], signed=True)
        balances = {row["asset"]: (Decimal(row["free"]), Decimal(row["locked"]))
                    for row in response["balances"]}
        valued_assets = defaultdict(set)
        for plan in plans:
            symbol = plan["symbol"]
            key = f"binance:{symbol}"
            if key in prices:
                continue
            info = self._symbol_info(symbol)
            base, quote = info["baseAsset"], info["quoteAsset"]
            if quote != plan["currency"]:
                raise BrokerError(f"{symbol}의 견적 통화가 계획과 다릅니다.")
            response = self._request("GET", "/api/v3/ticker/price", {"symbol": symbol})
            price = Decimal(response["price"])
            if not price.is_finite() or price <= 0:
                raise BrokerError(f"{symbol}의 현재가를 조회할 수 없습니다.")
            prices[key] = price
            minimums[key] = self._minimum(info)
            account = accounts.setdefault(f"binance:{quote}", {
                "stockValue": Decimal(0), "cash": balances.get(quote, (0, 0))[0]
            })
            if base not in valued_assets[quote]:
                account["stockValue"] += sum(balances.get(base, (0, 0))) * price
                valued_assets[quote].add(base)
        return {"accounts": accounts, "minOrder": minimums, "prices": prices}

    def place(self, order, price):
        try:
            symbol = order["symbol"]
            info = self._symbol_info(symbol)
            unit = Decimal(1).scaleb(-int(info["quoteAssetPrecision"]))
            amount = Decimal(str(order["quoteAmount"])).quantize(unit, rounding=ROUND_DOWN)
            if amount <= 0 or amount < self._minimum(info):
                return order_result(message="최소 주문 금액 미만입니다.")
            order_date = order.get("date") or date.today().isoformat()
            client_id = f"mrs-{order['planId']}-{order_date.replace('-', '')}"
            response = self._request("POST", "/api/v3/order", [
                ("symbol", symbol), ("side", "BUY"), ("type", "MARKET"),
                ("quoteOrderQty", format(amount, "f")), ("newClientOrderId", client_id),
            ], signed=True)
            if response.get("orderId") is None:
                return order_result(message="Binance 주문번호가 없습니다.", raw=response)
            return order_result(True, str(response["orderId"]), float(response["executedQty"]),
                                "주문 접수", response)
        except BrokerError as error:
            return order_result(message=str(error), raw=error.raw)
        except (AttributeError, KeyError, TypeError, ValueError, InvalidOperation):
            return order_result(message="Binance 주문 정보 또는 응답 형식이 올바르지 않습니다.")
