"""Constituent charts; independent from the default-watchlist build and LV fit.
Source: Yahoo Finance daily chart (same as core build). No paid API or live trades.
Raw full-history cache is private to the build; published files contain 756 sessions.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone, timedelta
import json
import math
import os
from pathlib import Path
import re
import threading
import time
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import Request, urlopen

import numpy as np
import pandas as pd
import build
from sessions import completed_cutoff, session_dates

CACHE = build.ROOT / ".ungjup-cache"
OUT = build.OUT
SYMBOL = re.compile(r"^(?:[A-Z][A-Z0-9.-]{0,14}|[0-9A-Z]{6}\.KS)$")
GROUPS = {"voo", "qqq", "schd", "kospi200"}

def atomic_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":"), allow_nan=False))
    tmp.replace(path)

def read(path, default):
    try:
        return json.loads(path.read_text())
    except (OSError, ValueError):
        return default

def members(manifest):
    result = {}
    groups = manifest.get("groups", [])
    if isinstance(groups,dict):
        groups=[{"id":name.lower(),"items":g.get("members",[])} for name,g in groups.items()]
    for g in groups:
        if g.get("id") not in GROUPS:
            continue
        for row in g.get("items", []):
            sym = row.get("symbol", "")
            if not SYMBOL.fullmatch(sym):
                raise ValueError(f"Invalid constituent symbol: {sym!r}")
            item = result.setdefault(sym, {"symbol": sym, "name": row.get("name") or sym, "groups": []})
            if g["id"] not in item["groups"]:
                item["groups"].append(g["id"])
    return result

class Provider:
    """Single bounded request stream, stop for this run on rate-limit.
    No retries on rate limits; one alternate endpoint only for transient failures.
    """
    def __init__(self, deadline):
        self.deadline = deadline
        self.stopped = threading.Event()
        self.lock = threading.Lock()
        self.next_request = 0.0
    def pace(self):
        with self.lock:
            wait = max(0., self.next_request - time.monotonic())
            if self.stopped.is_set() or time.monotonic() + wait >= self.deadline:
                raise TimeoutError("collection paused")
            if wait: time.sleep(wait)
            self.next_request = time.monotonic() + .35
    def get(self, symbol, start=0):
        for host in ("query2", "query1"):
            self.pace()
            url = (f"https://{host}.finance.yahoo.com/v8/finance/chart/{quote(symbol, safe='')}"
                   f"?period1={int(start)}&period2=9999999999&interval=1d")
            try:
                with urlopen(Request(url, headers={"User-Agent":"Mozilla/5.0"}), timeout=10) as f:
                    return json.load(f)["chart"]["result"][0]
            except HTTPError as e:
                if e.code in (429, 403):
                    self.stopped.set()
                    raise RuntimeError(f"provider paused (HTTP {e.code})")
                if e.code in (400, 404):
                    raise
                err = e
            except (OSError, ValueError, KeyError, TypeError, IndexError) as e:
                err = e
            if self.stopped.is_set() or time.monotonic() + 2 >= self.deadline:
                raise err
            time.sleep(2)
        raise err

def parse(symbol, res, expected):
    response_symbol = (res.get("meta") or {}).get("symbol")
    if response_symbol != symbol:
        raise ValueError(f"provider symbol mismatch ({response_symbol!r} != {symbol!r})")
    q = res["indicators"]["quote"][0]
    df = pd.DataFrame({k:q.get(k,[None]*len(q["close"])) for k in ("close","open","high","low")},
                      index=session_dates(symbol,res["timestamp"],res.get("meta")))
    df = df.apply(pd.to_numeric, errors="coerce")
    df = df.replace([np.inf, -np.inf], np.nan)
    df = df[df.close.notna() & (df.close > 0)]
    df = df[~df.index.duplicated(keep="last")].sort_index()
    return df[df.index <= pd.Timestamp(expected)]

def load_raw(path, expected):
    try:
        df = pd.read_csv(path,index_col=0,parse_dates=True)
        return df[df.index <= pd.Timestamp(expected)]
    except (OSError, ValueError):
        return pd.DataFrame(columns=["close","open","high","low"],index=pd.DatetimeIndex([]))

def collect(symbol, expected, provider):
    path = CACHE / f"{build.chart_slug(symbol)}.csv.gz"
    old = load_raw(path, expected)
    if not old.empty and old.index[-1].strftime("%Y-%m-%d") == expected:
        return old, None
    try:
        start = 0 if old.empty else (old.index[-1] - timedelta(days=30)).tz_localize("UTC").timestamp()
        df = parse(symbol, provider.get(symbol,start), expected)
        if df.empty:
            raise ValueError("no completed sessions")
        if not old.empty:
            overlap = old.index.intersection(df.index)
            # Price revisions (split etc.) invalidate the cached historical price basis.
            if len(overlap) == 0 or not np.allclose(old.loc[overlap,"close"],df.loc[overlap,"close"],rtol=1e-6,atol=1e-6):
                df = parse(symbol,provider.get(symbol),expected)
                if df.empty or df.index[0] > old.index[0]:
                    raise ValueError("historical refresh incomplete")
            else:
                df = pd.concat([old,df]).sort_index()
                df = df[~df.index.duplicated(keep="last")]
            if df.index[-1] < old.index[-1]:
                raise ValueError("provider history regressed")
        path.parent.mkdir(parents=True,exist_ok=True)
        tmp = path.with_name(path.name+".tmp")
        df.to_csv(tmp,compression="gzip")
        tmp.replace(path)
        return df,None
    except Exception as e:
        return old,str(e)

def chart_meta(symbol, item, raw, expected, model, vol):
    short = len(raw)<200
    if not build.valid_vol(vol):
        vol = build.long_vol(raw,252)
        if build.valid_vol(vol): vol=round(vol,4)
    df = build.indicators(raw.copy(),252,sma_min=60 if short else 200)
    df["lv"] = build.lv_series(df,vol,model)
    lt = df.iloc[-1]
    meta = {"symbol":symbol,"name":item["name"],"unit":"₩" if symbol.endswith(".KS") else "$",
            "date":lt.name.strftime("%Y-%m-%d"),"expectedDate":expected,"close":build.r(lt.close,2),
            "change":build.daily_change(df),"rsi":build.r(lt.rsi,1),"dd52":build.r(lt.dd52,4),
            "gap200":build.r(lt.gap200,4),"lv":None if math.isnan(lt.lv) else int(round(lt.lv)),
            "zone":int(lt.zone),"short":short,"groups":item["groups"],"vol":vol if build.valid_vol(vol) else None}
    out=df.tail(build.CHART_DAYS)
    nd=0 if lt.close>=1000 else 2
    rows={"d":[x.strftime("%Y-%m-%d") for x in out.index],"c":[build.r(v,nd) for v in out.close],
          "s200":[build.r(v,nd) for v in out.sma200],"uj":[build.r(v,nd) for v in out.ujline],
          "lv":[None if math.isnan(v) else int(round(v)) for v in out.lv],"z":[int(v) for v in out.zone]}
    rows.update(build.candle_rows(out))
    return meta,rows,vol

def run(budget=900, workers=4, provider=None):
    manifest=read(OUT/"constituents.json",{})
    universe=members(manifest)
    if not universe:
        print("구성종목 원본 없음: 수집 건너뜀")
        return
    model=json.loads((OUT/"lv_model.json").read_text())
    chartdir=OUT/"holdings"
    index=chartdir/"universe.json"
    old=read(index,{})
    old_items={i["symbol"]:i for i in old.get("items",[])}
    existing=read(chartdir/"index.json",{})
    core={i["symbol"]:i for i in existing.get("items",[])}
    quotes=read(OUT/"holdings_lv.json",{}).get("items",{})
    vols=read(CACHE/"vol.json",{})
    result={}
    pending={}
    now=datetime.now(timezone.utc)
    cutoffs={market:completed_cutoff(sym,now) for market,sym in (("US","SPY"),("KR","005930.KS"))}
    expected=lambda s:cutoffs["KR" if s.endswith(".KS") else "US"]
    provider=provider or Provider(time.monotonic()+budget)
    # Missing symbols first, then stale. This avoids monopolising every run with previously cached names.
    todo=[]
    for s,item in universe.items():
        if s in core and (chartdir/f"{core[s]['id']}.json").exists() and core[s].get("date") == expected(s):
            result[s]={**core[s],**quotes.get(s,{}), "groups":item["groups"]}
        elif s in old_items and old_items[s].get("date") == expected(s) and (chartdir/f"{old_items[s]['id']}.json").exists():
            result[s]={**old_items[s], "groups":item["groups"]}
        else:
            todo.append(s)
    todo.sort(key=lambda s: (old_items.get(s,{}).get("date",""),s))
    with ThreadPoolExecutor(max_workers=min(4,max(1,workers))) as pool:
        futures={pool.submit(collect,s,expected(s),provider):s for s in todo}
        for f in as_completed(futures):
            s=futures[f]
            try:
                raw,error=f.result()
                if len(raw)>=2:
                    meta,rows,vol=chart_meta(s,universe[s],raw,expected(s),model,model.get("vol",{}).get(s,vols.get(s,old_items.get(s,{}).get("vol"))))
                    slug=build.chart_slug(s)
                    atomic_json(chartdir/f"{slug}.json",{"meta":meta,"rows":rows})
                    result[s]={**meta,"id":slug}
                    if build.valid_vol(vol): vols[s]=vol
                elif s in old_items:
                    item=old_items[s]
                    if item.get("date","")<=expected(s) and (chartdir/f"{item['id']}.json").exists():
                        result[s]={**item,"expectedDate":expected(s),"groups":universe[s]["groups"]}
                if s not in result or result[s]["date"]<expected(s):
                    pending[s]="stale" if s in result else "unavailable"
                if error and not provider.stopped.is_set():
                    print(f"[구성종목] {s}: {error}")
            except Exception as e:
                print(f"[구성종목 오류] {s}: {e}")
                pending[s]="unavailable"
    atomic_json(CACHE/"vol.json",vols)
    atomic_json(index,{"updated":now.strftime("%Y-%m-%d %H:%M UTC"),
                        "items":list(result.values()),"coverage":{"total":len(universe),"available":len(result),
                          "current":sum(s not in pending for s in result),"pending":pending}})
    from universe_snapshot import publish
    publish(chartdir)
    print(f"구성종목 차트 {len(result)}/{len(universe)}, 최신 {sum(s not in pending for s in result)}, 대기 {len(pending)}")

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--budget",type=int,default=900)
    p.add_argument("--workers",type=int,default=4)
    a=p.parse_args()
    run(budget=a.budget,workers=a.workers)
