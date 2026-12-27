"""Freeze a missing symbol volatility without recalibrating any LV quantile or weight.

Usage: python tools/ungjup/freeze_vol.py --deployed-model /path/to/model.json --raw-dir /path/to/yahoo-raw QQQ 000660.KS VOO SCHD
The explicit --write flag changes only missing volatility entries; no automatic refit.
"""
import argparse, json, math, sys
from pathlib import Path
import pandas as pd
from build import MODEL, ASSETS, fetch, long_vol, valid_vol
from sessions import session_dates, completed_cutoff

def freeze(model,symbols,existing=None,raw_dir=None):
    prior=(existing or {}).get("vol",{})
    if existing and any(model.get(k)!=existing.get(k) for k in ("version","weights","smooth_span","tables")):
        raise ValueError("deployed model quantile/weights differ; no merge")
    for s in symbols:
        if valid_vol(model["vol"].get(s)):continue
        v=prior.get(s)
        if not valid_vol(v):
            if raw_dir:
                raw=json.loads((Path(raw_dir)/f"{s}.json").read_text())["chart"]["result"][0]
                q=raw["indicators"]["quote"][0]
                df=pd.DataFrame({"close":q["close"]},index=session_dates(s,raw["timestamp"],raw["meta"]))
                df=df.dropna()
                df=df[df.close.gt(0)&df.close.map(math.isfinite)]
                df=df[~df.index.duplicated(keep="last")].sort_index()
                df=df[df.index<=pd.Timestamp(completed_cutoff(s))]
            else:
                df=fetch(s)
            v=long_vol(df,365 if s.endswith("-USD") else 252)
        v=round(float(v),4)
        if not valid_vol(v):raise ValueError(f"{s}: insufficient valid volatility")
        model["vol"][s]=v
    return model

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("symbols",nargs="+")
    p.add_argument("--deployed-model",type=Path);p.add_argument("--raw-dir",type=Path);p.add_argument("--write",action="store_true")
    a=p.parse_args();model=json.loads(MODEL.read_text())
    prior=json.loads(a.deployed_model.read_text()) if a.deployed_model else None
    before=dict(model["vol"])
    model=freeze(model,a.symbols,prior,a.raw_dir)
    print({k:v for k,v in model["vol"].items() if k not in before})
    if a.write:MODEL.write_text(json.dumps(model,separators=(",",":")))
if __name__=="__main__":main()
