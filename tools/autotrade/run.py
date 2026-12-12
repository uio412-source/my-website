"""Plan daily orders and optionally submit them from the local runner."""

import argparse
from contextlib import contextmanager, nullcontext
from copy import deepcopy
from datetime import date, datetime
from decimal import Decimal, InvalidOperation
import json
import os
from pathlib import Path
import sys

from brokers import Broker, BrokerError, order_result, write_json_atomic
from brokers.binance import BinanceBroker
from brokers.meritz import MeritzBroker
from engine import _order_amount, lv_multiplier, plan_day


DEFAULT_SOURCE = "https://uio412-source.github.io/my-website/data/ungjup/"
CREDENTIALS = {
    "binance": ("BINANCE_API_KEY", "BINANCE_API_SECRET"),
    "meritz": ("MERITZ_APP_KEY", "MERITZ_APP_SECRET"),
}
LIVE_ENV = "AUTOTRADE_LIVE"
RESPONSE_ERRORS = (BrokerError, KeyError, TypeError, ValueError, InvalidOperation, OSError)


def read_env(state_dir):
    values = {}
    for path in (state_dir / ".env", Path.cwd() / ".env"):
        if not path.is_file():
            continue
        for line in path.read_text(encoding="utf-8-sig").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = (part.strip() for part in line.split("=", 1))
            if key == LIVE_ENV:
                continue  # 실주문 스위치는 파일에 두지 않고 실행할 때 셸에서만 켭니다.
            if len(value) >= 2 and value[0] == value[-1] and value[0] in ("'", '"'):
                value = value[1:-1]
            values[key] = value
    values.update(os.environ)
    return values


def live_enabled(flag, config, environ):
    """--live, config "live": true, and AUTOTRADE_LIVE=1 in the process environment."""
    return flag and config.get("live") is True and environ.get(LIVE_ENV) == "1"


def fetch_json(url):
    return Broker()._http("GET", url, {}, None)


def market_data(source, warnings):
    source = source.rstrip("/") + "/"
    zones, fx = {}, {"KRW": 1}
    for filename in ("index.json", "holdings_lv.json", "dividends.json"):
        try:
            data = fetch_json(source + filename)
            if filename == "dividends.json":
                rate = Decimal(str(data["fx"]["USDKRW"]))
                if not rate.is_finite() or rate <= 0:
                    raise ValueError
                fx.update(dict.fromkeys(("USD", "USDT", "USDC"), str(rate)))
                continue
            entries = ((asset["id"], asset.get("last")) for asset in data["assets"]) \
                if filename == "index.json" else (
                    (f"holdings:{ticker}", entry) for ticker, entry in data["items"].items()
                )
            for key, entry in entries:
                if entry:
                    zones[key] = {"zone": entry.get("zone"), "lv": entry.get("lv")}
        except RESPONSE_ERRORS + (AttributeError,):
            warnings.append(f"{filename} 데이터를 읽을 수 없습니다.")
    return zones, fx


def broker_snapshot(plans, env, state_dir, snapshot, warnings):
    brokers = {}
    for name, keys in CREDENTIALS.items():
        selected = [plan for plan in plans if plan["broker"] == name]
        if not selected:
            continue
        if not all(env.get(key) for key in keys):
            warnings.append(f"{name} API 키가 없어 계획을 건너뜁니다.")
            continue
        key, secret = (env[key] for key in keys)
        broker = (BinanceBroker(key, secret, testnet=env.get("BINANCE_TESTNET") == "1")
                  if name == "binance" else MeritzBroker(key, secret, state_dir))
        try:
            values = broker.snapshot(selected)
        except RESPONSE_ERRORS as error:
            detail = str(error) if isinstance(error, BrokerError) else "응답을 읽을 수 없습니다."
            warnings.append(f"{name} 조회 실패. {detail}")
        else:
            for field in ("accounts", "minOrder", "prices"):
                snapshot[field].update(values[field])
            brokers[name] = broker
        warnings.extend(getattr(broker, "warnings", []))
    return brokers


@contextmanager
def live_lock(state_dir):
    """Serialize live runs that share a state directory."""
    state_dir.mkdir(mode=0o700, parents=True, exist_ok=True)
    with (state_dir / "run.lock").open("a+b") as lock:
        try:
            if os.name == "nt":
                import msvcrt
                lock.seek(0)
                msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError:
            raise BrokerError("같은 상태 폴더에서 실주문 실행이 진행 중입니다.") from None
        yield


def committed_state(planned, previous, unconfirmed, plans, snapshot, config):
    """Remove pending or failed order reservations from the engine's state."""
    state = deepcopy(planned)
    previous_runs = previous.get("lastRun", {})
    for order in unconfirmed:
        plan_id = order["planId"]
        if plan_id in previous_runs:
            state["lastRun"][plan_id] = previous_runs[plan_id]
        else:
            state["lastRun"].pop(plan_id, None)

        account_key = f"{order['broker']}:{order['currency']}"
        ledger = state["daily"]
        account = ledger["accounts"][account_key]
        amount = Decimal(str(order["quoteAmount"]))
        rate = Decimal(str(snapshot["fx"].get(order["currency"], 0)))
        account["spent"] = str(Decimal(account["spent"]) - amount)
        ledger["spentKRW"] = str(Decimal(ledger["spentKRW"]) - amount * rate)

        episode = state["episodes"].get(account_key)
        if episode and order["reason"] == "목표 비중까지 분할 매수합니다.":
            plan = plans[plan_key(order)]
            zone = snapshot["zones"].get(plan.get("lvAsset"), {}).get("zone")
            multiplier = Decimal(str(lv_multiplier(config, zone)))
            base = max(Decimal(0), Decimal(str(plan["dailyAmount"])) * multiplier)
            rounded = _order_amount(base)
            minimum = Decimal(str(snapshot["minOrder"][f"{order['broker']}:{order['symbol']}"]))
            extra = amount - (rounded if rounded >= minimum else base)
            episode["extraBought"] = str(max(Decimal(0), Decimal(episode["extraBought"]) - extra))
    return state


def append_order(path, order, result, env):
    fields = ("date", "planId", "broker", "symbol", "quoteAmount")
    record = {key: order[key] for key in fields}
    record.update({key: result[key] for key in ("qty", "ok", "orderId", "message")})
    record.update(timestamp=datetime.now().astimezone().isoformat(), live=True)
    record = {key: redact(value, env) if isinstance(value, str) else value
              for key, value in record.items()}
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_APPEND, 0o600)
    with os.fdopen(fd, "a", encoding="utf-8") as log:
        log.write(json.dumps(record, ensure_ascii=False) + "\n")
        log.flush()
        os.fsync(log.fileno())


def redact(text, env):
    secrets = {env[key] for keys in CREDENTIALS.values() for key in keys if env.get(key)}
    for secret in sorted(secrets, key=len, reverse=True):
        text = text.replace(secret, "***")
    return text


def plan_key(order):
    return order["planId"], order["broker"], order["symbol"], order["currency"]


def run(args, config, env, live):
    state_dir = args.state_dir
    state_path = state_dir / "state.json"
    stop_path = state_dir / "STOP"
    try:
        previous = json.loads(state_path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        previous = {}

    plans = [plan for plan in config["plans"] if plan.get("enabled", True)
             and (args.only is None or plan["market"] in args.only)]
    warnings = []
    snapshot = {"stop": stop_path.exists(), "zones": {}, "fx": {"KRW": 1},
                "accounts": {}, "minOrder": {}, "prices": {}}
    brokers = {}
    if plans and not snapshot["stop"]:
        brokers = broker_snapshot(plans, env, state_dir, snapshot, warnings)
        for name in sorted({plan["broker"] for plan in plans} - CREDENTIALS.keys()):
            warnings.append(f"{name} 브로커를 지원하지 않습니다.")
        if brokers:
            snapshot["zones"], snapshot["fx"] = market_data(
                config.get("lvSource", DEFAULT_SOURCE), warnings
            )
        snapshot["stop"] = stop_path.exists()
    plans = [plan for plan in plans if plan["broker"] in brokers
             and f"{plan['broker']}:{plan['symbol']}" in snapshot["prices"]]
    plans_by_key = {}
    for plan in plans:
        key = (plan["id"], plan["broker"], plan["symbol"], plan["currency"])
        plans_by_key.setdefault(key, plan)
    planning_config = dict(config, plans=plans)
    planned = plan_day(planning_config, snapshot, previous, args.date)
    warnings.extend(planned["warnings"])
    orders = planned["orders"]
    confirmed = set()
    failed = False

    print("실주문" if live else "모의 실행")
    print("계획 | 금액 | 수량 | 이유 | 결과")
    for order in orders:
        plan_id = order["planId"]
        name = order["broker"]
        plan = plans_by_key[plan_key(order)]
        order.update(date=args.date, market=plan["market"])
        if plan.get("exchange"):
            order["exchange"] = plan["exchange"]
        price = snapshot["prices"][f"{name}:{order['symbol']}"]
        if not live:
            units = Decimal(str(order["quoteAmount"])) / Decimal(str(price))
            qty = f"{int(units)}" if name == "meritz" else f"{units:.8f}"
            message = "모의 실행"
        else:
            if stop_path.exists():
                warnings.append("STOP이 설정되어 남은 주문을 중단했습니다.")
                break
            try:
                result = brokers[name].place(order, price)
            except RESPONSE_ERRORS as error:
                detail = str(error) if isinstance(error, BrokerError) else "주문 응답을 확인할 수 없습니다."
                result = order_result(message=detail)
            qty = result["qty"]
            message = f"{'성공' if result['ok'] else '실패'} ({result['message']})"
            if result["ok"]:
                confirmed.add(plan_id)
            else:
                failed = True
            unconfirmed = [item for item in orders if item["planId"] not in confirmed]
            state = committed_state(planned["state"], previous, unconfirmed, plans_by_key,
                                    snapshot, planning_config)
            write_json_atomic(state_path, state)
            append_order(state_dir / "orders.jsonl", order, result, env)

        amount = f"{order['quoteAmount']:g} {order['currency']}"
        print(redact(f"{plan_id} | {amount} | {qty} | {order['reason']} | {message}", env))

    if live and plans and not orders and planned["state"] != previous:
        write_json_atomic(state_path, planned["state"])
    if not orders:
        print("주문 없음")
    for warning in warnings:
        print("경고 " + redact(warning, env))
    return int(failed)


def parse_date(value):
    try:
        parsed = date.fromisoformat(value)
        if parsed.isoformat() == value:
            return value
    except ValueError:
        pass
    raise argparse.ArgumentTypeError("날짜는 YYYY-MM-DD 형식이어야 합니다.")


def parse_markets(value):
    markets = {market.strip() for market in value.split(",")}
    if not markets <= {"crypto", "kr", "us"}:
        raise argparse.ArgumentTypeError("--only에는 crypto, kr, us를 쉼표로 구분해 입력하세요.")
    return markets


def main(argv=None):
    parser = argparse.ArgumentParser(description="Mr. Stocks 자동매매 실행기")
    parser.add_argument("--config", required=True, type=Path)
    parser.add_argument("--live", action="store_true")
    parser.add_argument("--date", type=parse_date, default=date.today().isoformat())
    parser.add_argument("--only", type=parse_markets)
    parser.add_argument("--state-dir", type=Path, default=Path.home() / ".mrstocks-autotrade")
    args = parser.parse_args(argv)
    args.state_dir = args.state_dir.expanduser()

    try:
        config = json.loads(args.config.expanduser().read_text(encoding="utf-8"))
        if (not isinstance(config, dict) or type(config.get("version")) is not int
                or config["version"] != 1 or not isinstance(config.get("plans"), list)):
            raise BrokerError("version 1 설정과 plans 목록이 필요합니다.")
        env = read_env(args.state_dir)
        live = live_enabled(args.live, config, os.environ)
        with live_lock(args.state_dir) if live else nullcontext():
            return run(args, config, env, live)
    except BrokerError as error:
        print(f"오류 {error}", file=sys.stderr)
    except RESPONSE_ERRORS:
        print("오류 설정, 상태 또는 주문 기록을 처리할 수 없습니다.", file=sys.stderr)
    return 1


if __name__ == "__main__":
    sys.exit(main())
