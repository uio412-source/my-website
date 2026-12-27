"""Completed daily sessions for LV inputs. Never publish today's partial bar as a close."""
from datetime import datetime, timezone, timedelta
from functools import lru_cache
from zoneinfo import ZoneInfo

def market(symbol):
    if symbol.endswith("-USD"): return "crypto"
    if symbol.endswith((".KS", ".KQ")): return "XKRX"
    return "XNYS"  # current remaining watchlist consists of US listings

@lru_cache(maxsize=12)
def calendar(name, year):
    import exchange_calendars as xc
    return xc.get_calendar(name, start=f"{year-1}-11-01", end=f"{year+1}-02-01")

def completed_cutoff(symbol, now=None):
    """Session date (ISO). Five-minute finalization buffer, not a trading signal."""
    now = now or datetime.now(timezone.utc)
    if now.tzinfo is None: raise ValueError("timezone-aware now required")
    now = now.astimezone(timezone.utc) - timedelta(minutes=5)
    m = market(symbol)
    if m == "crypto":
        return (now.date() - timedelta(days=1)).isoformat()
    cal = calendar(m, now.year)
    # Calendar schedule already handles weekends, holidays, early closes and DST.
    closes = cal.schedule["close"]
    complete = closes[closes <= now]
    if complete.empty: raise ValueError(f"No completed session for {symbol}")
    return complete.index[-1].date().isoformat()

def session_dates(symbol, timestamps, meta=None):
    """Yahoo bar open times -> exchange local dates, no fixed DST offset."""
    import pandas as pd
    fallback = {"crypto": "UTC", "XKRX": "Asia/Seoul", "XNYS": "America/New_York"}
    tz = (meta or {}).get("exchangeTimezoneName") or fallback[market(symbol)]
    try: ZoneInfo(tz)
    except Exception: tz = fallback[market(symbol)]
    return pd.to_datetime(timestamps, unit="s", utc=True).tz_convert(tz).normalize().tz_localize(None)

def filter_closes(symbol, closes, now=None):
    cutoff = completed_cutoff(symbol, now)
    return {d: c for d, c in closes.items() if d <= cutoff and c and c > 0}
