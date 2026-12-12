"""Pure daily BUY planning for SPEC.md version 1."""

from copy import deepcopy
from decimal import Decimal
from math import nextafter


def lv_multiplier(cfg, zone):
    """Return the configured multiplier for a zone."""
    mode = cfg.get("lvMode", {})
    if not mode.get("enabled"):
        return 1
    multipliers = mode.get("multipliers", {})
    return multipliers.get(str(zone), multipliers.get(zone, 1))


def rebalance_days(lv, min_days=30, max_days=90):
    """Clamp the LV-based episode duration to the configured bounds."""
    days = round(90 - (lv - 700) / 300 * 60)
    return max(min_days, min(max_days, days))


def update_episode(state, zone, lv, date):
    """Return one account episode. Call once per observed trading date.

    D is set at entry into either pink zone. Only zone 2 uses a buying
    day, and twenty consecutive zone 0 trading dates clear the episode.
    """
    episode = dict(state)
    if episode.get("lastDate") == date:
        return episode
    if zone == 0:
        if not episode:
            return episode
        episode["zeroDays"] += 1
        if episode["zeroDays"] >= 20:
            return {}
    else:
        if not episode:
            episode.update(duration=rebalance_days(lv), daysUsed=0)
        episode["zeroDays"] = 0
        if zone == 2:
            episode["daysUsed"] += 1
    episode.update(lastDate=date, zone=zone, extraBought="0")
    return episode


def _amount(value):
    return Decimal(str(value))


def _order_amount(amount):
    """Preserve an upper bound when converting a calculation to a quote amount."""
    quote = float(amount)
    if _amount(quote) > amount:
        quote = nextafter(quote, 0.0)
    return _amount(quote)


def _limits_for_order(account, daily, rate, plan_limit):
    room = min(account["cash"] - account["reserved"],
               account["initialCash"] - account["prior"] - account["reserved"])
    if plan_limit is not None:
        room = min(room, plan_limit)
    if daily["limit"] is not None:
        room = min(room, (daily["limit"] - daily["spent"]) / rate)
    return max(Decimal(0), room)


def plan_day(cfg, market_snapshot, state, date):
    """Plan buys and return new state without mutating any input.

    The caller can supply snapshot["stop"] when its STOP file is present.
    Reuse the returned state on subsequent calls, including same-day retries.
    """
    new_state = deepcopy(state)
    orders, warnings = [], []
    result = {"orders": orders, "warnings": warnings, "state": new_state}
    if market_snapshot.get("stop"):
        warnings.append("STOP이 설정되어 매수를 중단했습니다.")
        return result

    last_run = new_state.setdefault("lastRun", {})
    episodes = new_state.setdefault("episodes", {})
    ledger = new_state.get("daily", {})
    if ledger.get("date") != date:
        ledger = {"date": date, "spentKRW": "0", "accounts": {}}
        new_state["daily"] = ledger
    limits = cfg.get("limits", {})
    order_limit = limits.get("maxOrderPerPlan")
    order_limit = None if order_limit is None else _amount(order_limit)
    daily_limit = limits.get("maxDailyTotalKRW")
    daily = {"limit": None if daily_limit is None else _amount(daily_limit),
             "spent": _amount(ledger["spentKRW"])}
    allocation = cfg.get("allocation", {})
    target = _amount(allocation.get("stockPct", 70)) / 100
    band = _amount(allocation.get("bandPct", 5)) / 100
    zones = market_snapshot.get("zones", {})
    snapshots = market_snapshot.get("accounts", {})
    fx = market_snapshot.get("fx", {})
    minimums = market_snapshot.get("minOrder", {})
    zero = Decimal(0)

    accounts, candidates, seen = {}, [], set()
    for plan in cfg.get("plans", []):
        if not plan.get("enabled", True):
            continue
        broker, currency = plan["broker"], plan["currency"]
        key = f"{broker}:{currency}"
        if key not in snapshots:
            if key not in accounts:
                warnings.append(f"{key} 계좌 잔액 정보가 없습니다.")
                accounts[key] = None
            continue
        if key not in accounts:
            balance = snapshots[key]
            stock, cash = _amount(balance["stockValue"]), _amount(balance["cash"])
            headroom = (stock + cash) * target - stock
            history = ledger["accounts"].setdefault(
                key, {"cash": str(cash), "headroom": str(headroom), "spent": "0"})
            accounts[key] = {
                "stock": stock, "cash": cash, "headroom": headroom, "history": history,
                "initialCash": _amount(history["cash"]),
                "initialHeadroom": _amount(history["headroom"]),
                "prior": _amount(history["spent"]), "reserved": zero,
                "signal": None, "extras": [],
            }
        account = accounts[key]
        signal = zones.get(plan.get("lvAsset")) or {}
        zone, lv = signal.get("zone"), signal.get("lv")
        if zone in (0, 1, 2) and (zone == 0 or lv is not None):
            priority = (zone, lv if lv is not None else 0)
            if account["signal"] is None or priority > account["signal"]:
                account["signal"] = priority
        plan_id = plan["id"]
        if plan_id in seen or last_run.get(plan_id) == date:
            continue
        seen.add(plan_id)
        rate = _amount(fx.get(currency, 1 if currency == "KRW" else 0) or 0)
        if daily["limit"] is not None and rate <= 0:
            warnings.append(f"{plan['id']} 계획의 {currency} 환율이 없습니다.")
            continue
        minimum = _amount(minimums.get(f"{broker}:{plan['symbol']}", 0))
        base = _amount(plan["dailyAmount"]) * _amount(lv_multiplier(cfg, zone))
        candidate = {"plan": plan, "account": account, "rate": rate,
                     "minimum": minimum, "base": max(zero, base),
                     "amount": zero, "extra": zero}
        candidates.append(candidate)
        if zone == 2 and lv is not None:
            account["extras"].append(candidate)

    extra_budgets = []
    if allocation.get("enabled"):
        for key, account in accounts.items():
            if account is None or account["signal"] is None:
                continue
            zone, lv = account["signal"]
            previous = episodes.get(key, {})
            episode = update_episode(previous, zone, lv, date)
            if episode:
                if not previous:
                    episode["duration"] = rebalance_days(
                        lv, allocation.get("minDays", 30), allocation.get("maxDays", 90)
                    )
                    episode["initialShortfall"] = str(max(zero, account["headroom"]))
                episode["shortfall"] = str(max(zero, account["headroom"]))
                episodes[key] = episode
            else:
                episodes.pop(key, None)
            if zone == 0:
                total = account["stock"] + account["cash"]
                if total > 0 and account["stock"] > total * (target + band):
                    warnings.append(f"{key} 주식 비중이 허용 범위를 넘었습니다.")
            elif zone == 2 and episode["zone"] == 2:
                days_left = episode["duration"] - episode["daysUsed"] + 1
                if days_left > 0 and account["extras"]:
                    cap = _amount(episode["initialShortfall"]) * 2 / episode["duration"]
                    budget = min(max(zero, account["headroom"]) / days_left, cap)
                    extra_budgets.append((account, budget, episode))

    for candidate in candidates:
        account, rate = candidate["account"], candidate["rate"]
        room = _limits_for_order(account, daily, rate, order_limit)
        amount = _order_amount(min(candidate["base"], room))
        if amount >= candidate["minimum"]:
            candidate["amount"] = amount
            account["reserved"] += amount
            daily["spent"] += amount * rate

    for account, budget, episode in extra_budgets:
        extra_bought = _amount(episode["extraBought"])
        remaining = max(zero, budget - extra_bought)
        eligible = account["extras"]
        for index, candidate in enumerate(eligible):
            rate = candidate["rate"]
            amount = candidate["amount"]
            headroom = min(account["headroom"],
                           account["initialHeadroom"] - account["prior"]) - account["reserved"]
            plan_room = None if order_limit is None else order_limit - amount
            room = _limits_for_order(account, daily, rate, plan_room)
            available = max(zero, min(headroom, room))
            base = min(candidate["base"], available) if not amount else zero
            extra = min(remaining / (len(eligible) - index), available - base)
            combined = _order_amount(amount + base + extra)
            added = combined - amount
            extra = added - base
            if extra <= 0 or combined < candidate["minimum"]:
                continue
            candidate["amount"] = combined
            candidate["extra"] = extra
            account["reserved"] += added
            daily["spent"] += added * rate
            remaining -= extra
            extra_bought += extra
        episode["extraBought"] = str(extra_bought)

    for candidate in candidates:
        amount = candidate["amount"]
        if amount <= 0:
            continue
        plan = candidate["plan"]
        reason = "일일 적립 매수입니다."
        if candidate["extra"]:
            reason = "목표 비중까지 분할 매수합니다."
        orders.append({"planId": plan["id"], "broker": plan["broker"],
                       "symbol": plan["symbol"], "side": "BUY",
                       "quoteAmount": float(amount), "currency": plan["currency"],
                       "reason": reason})
        last_run[plan["id"]] = date
    for account in accounts.values():
        if account is not None:
            account["history"]["spent"] = str(account["prior"] + account["reserved"])
    ledger["spentKRW"] = str(daily["spent"])
    return result
