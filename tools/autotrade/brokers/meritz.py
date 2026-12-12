"""Meritz real-account data and whole-share market buys."""

import hashlib
import json
import time
import uuid
from decimal import Decimal, InvalidOperation
from pathlib import Path
from urllib.parse import urlencode

from . import Broker, BrokerError, order_result, write_json_atomic


EXCHANGE_CODES = {"OQ": "0537", "NY": "0321", "AX": "0066"}


class MeritzBroker(Broker):
    base_url = "https://openapi.imeritz.com:9443"

    def __init__(self, app_key, app_secret, state_dir=None):
        self.app_key = app_key
        self.app_secret = app_secret
        directory = Path(state_dir) if state_dir is not None else Path.home() / ".mrstocks-autotrade"
        self.token_path = directory / "meritz_token.json"
        self._credential_id = hashlib.sha256(f"{app_key}\0{app_secret}".encode()).hexdigest()
        self._token = None
        self._exchanges = {}
        self.warnings = []

    @staticmethod
    def _mac_address():
        return f"{uuid.getnode():012X}"

    @staticmethod
    def _response_message(raw):
        return " ".join(str(raw[field]) for field in ("rsp_msg", "rsp_sub_msg") if raw.get(field))

    def _error_message(self, status, raw):
        if isinstance(raw, dict):
            return self._response_message(raw) or super()._error_message(status, raw)
        return super()._error_message(status, raw)

    def _access_token(self):
        if self._token is None:
            try:
                self.token_path.chmod(0o600)
                self._token = json.loads(self.token_path.read_text(encoding="utf-8"))
            except (FileNotFoundError, ValueError):
                self._token = {}
        if (isinstance(self._token, dict) and self._token.get("access_token")
                and self._token.get("credential_id") == self._credential_id
                and isinstance(self._token.get("expires_at"), (int, float))
                and self._token["expires_at"] > time.time() + 600):
            return self._token["access_token"]

        body = urlencode({
            "grant_type": "client_credentials", "client_id": self.app_key,
            "client_secret": self.app_secret, "scope": "login",
        }).encode()
        started = time.time()
        response = self._http("POST", self.base_url + "/oauth2/token",
                              {"content-type": "application/x-www-form-urlencoded"}, body)
        if not response.get("access_token"):
            raise BrokerError("메리츠 인증 토큰을 받지 못했습니다.")
        self._token = {
            "credential_id": self._credential_id,
            "access_token": response["access_token"],
            "expires_at": started + int(response["expires_in"]),
        }
        self.token_path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        write_json_atomic(self.token_path, self._token)
        return self._token["access_token"]

    def _request(self, method, path, *, params=None, payload=None):
        headers = {
            "authorization": "Bearer " + self._access_token(),
            "mac_address": self._mac_address(),
            "content-type": "application/json; charset=utf-8",
        }
        self._response_headers = {}
        url = self.base_url + path + ("?" + urlencode(params) if params else "")
        body = None if payload is None else json.dumps(payload).encode()
        return self._http(method, url, headers, body)

    def _data(self, response):
        if response.get("data") is None:
            raise BrokerError(self._response_message(response) or "메리츠 응답에 데이터가 없습니다.",
                              response)
        return response["data"]

    @staticmethod
    def _decimal(value):
        return Decimal(str(value).replace(",", "").strip())

    def _price(self, plan):
        symbol = plan["symbol"]
        if plan["market"] == "kr":
            response = self._request("GET", "/market/v1/prices",
                                     params={"mrkt_div_code": "J", "iscd": symbol})
            price = self._data(response).get("stck_prpr")
            if price:
                price = self._decimal(price)
                if price.is_finite() and price > 0:
                    return price
            raise BrokerError(f"{symbol}의 현재가를 조회할 수 없습니다.")

        exchange = plan.get("exchange")
        if exchange is not None and exchange not in EXCHANGE_CODES:
            raise BrokerError(f"{symbol}의 거래소 코드가 올바르지 않습니다.")
        exchanges = (exchange,) if exchange else EXCHANGE_CODES
        error = None
        for candidate in exchanges:
            try:
                response = self._request("GET", "/market/v1/overseas/prices", params={
                    "mrkt_div_code": "OV", "mrkt_cls_code": candidate,
                    "iscd": symbol, "dely_rltm_cls_code": "1",
                })
                price = self._data(response).get("prpr")
                if price:
                    price = self._decimal(price)
                    if price.is_finite() and price > 0:
                        self._exchanges[symbol] = candidate
                        return price
            except (BrokerError, InvalidOperation) as exc:
                error = exc
        if error is not None:
            raise error
        raise BrokerError(f"{symbol}의 현재가를 조회할 수 없습니다.")

    def _holdings(self, path, currency):
        response = self._request("GET", path)
        if response.get("tr_cont_key") or self._response_headers.get("tr_cont_key"):
            self.warnings.append(f"메리츠 {currency} 보유 종목 평가에 첫 페이지만 포함했습니다.")
        return self._data(response)

    def snapshot(self, plans):
        self.warnings.clear()
        accounts, prices = {}, {}
        markets = {plan["market"] for plan in plans}
        if "kr" in markets:
            deposit = self._data(self._request("GET", "/accounts/v1/me/deposit"))
            holdings = self._holdings("/accounts/v1/me/holdings", "KRW")
            accounts["meritz:KRW"] = {
                "cash": self._decimal(deposit["oder_able_cash_amt"]),
                "stockValue": sum(self._decimal(row["vltn_amt"]) for row in holdings
                                  if row["iscd"].startswith("A")),
            }
        if "us" in markets:
            deposit = self._data(self._request("GET", "/accounts/v1/me/overseas/currencies"))
            holdings = self._holdings("/accounts/v1/me/overseas/holdings", "USD")
            accounts["meritz:USD"] = {
                "cash": sum(self._decimal(row["frcr_amt"]) for row in deposit if row["crcd"] == "USD"),
                "stockValue": sum(self._decimal(row["frcr_vltn_amt"]) for row in holdings
                                  if row["crcd"] == "USD"),
            }
        for plan in plans:
            key = f"meritz:{plan['symbol']}"
            if key not in prices:
                prices[key] = self._price(plan)
        return {"accounts": accounts, "minOrder": prices.copy(), "prices": prices}

    def place(self, order, price):
        try:
            unit_price = self._decimal(price)
            qty = int(self._decimal(order["quoteAmount"]) // unit_price) if unit_price > 0 else 0
        except (KeyError, ValueError, InvalidOperation, OverflowError):
            qty = 0
        if qty <= 0:
            return order_result(message="1주 주문 금액 미만입니다.")

        symbol = order["symbol"]
        if order.get("market", "kr" if order.get("currency") == "KRW" else "us") == "kr":
            path = "/trading/v1/orders/buy"
            payload = {
                "iscd": "A" + symbol, "odqt": str(qty), "oder_unpr": "0",
                "oder_cls_code": "05", "oder_cond_cls_code": "0", "orgl_oder_no": "0",
                "whol_rctf_cncl_yn": "N", "warn_cnfr_yn": "N", "exch_kind_code": "01",
            }
        else:
            path = "/trading/v1/overseas/orders/buy"
            exchange = order.get("exchange") or self._exchanges.get(symbol)
            if exchange not in EXCHANGE_CODES:
                return order_result(qty=qty, message=f"{symbol}의 주문 거래소를 확인할 수 없습니다.")
            payload = {
                "ovrs_stck_symb_iscd": symbol, "ovrs_exch_vndr_idno": EXCHANGE_CODES[exchange],
                "oder_cls_code": "05", "oder_cond_cls_code": "0", "odqt": str(qty),
                "ovrs_stck_oder_prc": "0",
            }
        try:
            response = self._request("POST", path, payload=payload)
        except BrokerError as error:
            return order_result(qty=qty, message=str(error), raw=error.raw)
        data = response.get("data") or {}
        ok = response.get("rsp_cd") == "0001" and data.get("warn_cls_code") == "0"
        message = ("주문 접수" if ok else data.get("warn_msg") or response.get("warn_msg")
                   or self._response_message(response)
                   or "메리츠 주문을 확인할 수 없습니다.")
        order_id = data.get("oder_no")
        return order_result(ok, str(order_id) if order_id is not None else None, qty, message, response)
