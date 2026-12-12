"""Common broker interface and standard-library transport."""

import json
import os
import tempfile
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


class BrokerError(Exception):
    def __init__(self, message, raw=None):
        super().__init__(message)
        self.raw = raw


def order_result(ok=False, order_id=None, qty=0, message="", raw=None):
    return {"ok": ok, "orderId": order_id, "qty": qty, "message": message, "raw": raw}


def write_json_atomic(path, value):
    """Replace a JSON file using a private temporary file on the same filesystem."""
    with tempfile.NamedTemporaryFile(
        mode="w", encoding="utf-8", dir=path.parent, delete=False
    ) as output:
        temp = output.name
        try:
            json.dump(value, output, ensure_ascii=False)
            output.flush()
            os.fsync(output.fileno())
            output.close()
            os.replace(temp, path)
        finally:
            if os.path.exists(temp):
                os.unlink(temp)


class Broker:
    def snapshot(self, plans):
        raise NotImplementedError

    def place(self, order, price):
        raise NotImplementedError

    def _error_message(self, status, raw):
        return f"HTTP {status}"

    def _http(self, method, url, headers, body):
        self._response_headers = {}
        request = Request(url, data=body, headers=headers, method=method)
        try:
            with urlopen(request, timeout=15) as response:
                self._response_headers = response.headers
                return json.load(response)
        except HTTPError as error:
            with error:
                try:
                    raw = json.load(error)
                except (ValueError, OSError):
                    raw = None
            raise BrokerError(self._error_message(error.code, raw), raw) from None
        except (URLError, OSError, ValueError):
            raise BrokerError("서버 응답을 확인할 수 없습니다.") from None
