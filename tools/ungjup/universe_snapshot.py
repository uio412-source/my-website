"""Transfer published chart outputs only between GitHub Pages and Cloudflare.
Archives are small (64 charts each), checksum-verified and path validated.
"""
from pathlib import Path
from urllib.request import urlopen, Request
import hashlib
import io
import json
import re
import zipfile

ROOT=Path(__file__).resolve().parents[2]
CHARTS=ROOT/"data/ungjup/holdings"
BASE="https://uio412-source.github.io/my-website/data/ungjup/holdings/snapshot/"
MAX_BYTES=15*1024*1024
SAFE=re.compile(r"^[A-Z0-9_-]+\.json$")

def publish(chartdir=CHARTS):
    chartdir=Path(chartdir)
    src=chartdir/"universe.json"
    index=json.loads(src.read_text())
    folder=chartdir/"snapshot"
    folder.mkdir(parents=True,exist_ok=True)
    items=sorted(index["items"],key=lambda i:i["id"])
    files=[]
    for offset in range(0,len(items),64):
        name=f"charts-{offset//64:03}.zip"
        path=folder/name
        with zipfile.ZipFile(path,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
            for item in items[offset:offset+64]:
                fname=item["id"]+".json"
                if SAFE.fullmatch(fname): z.write(chartdir/fname, fname)
        raw=path.read_bytes()
        if len(raw)>MAX_BYTES:
            raise ValueError("snapshot shard too large")
        files.append({"name":name,"sha256":hashlib.sha256(raw).hexdigest(),"size":len(raw)})
    for p in folder.glob("charts-*.zip"):
        if p.name not in {f["name"] for f in files}: p.unlink()
    (folder/"index.json").write_text(json.dumps({"index":index,"files":files},ensure_ascii=False,separators=(",",":")))

def download(url,max_bytes):
    with urlopen(Request(url,headers={"User-Agent":"Mr.Stocks build"}),timeout=12) as r:
        data=r.read(max_bytes+1)
    if len(data)>max_bytes: raise ValueError("snapshot too large")
    return data

def restore(chartdir=CHARTS):
    chartdir=Path(chartdir)
    manifest=json.loads(download(BASE+"index.json",4*1024*1024))
    index=manifest["index"]
    from sessions import completed_cutoff
    seen=set()
    existing={}
    try: existing={i["symbol"]:i for i in json.loads((chartdir/"universe.json").read_text())["items"]}
    except (OSError,ValueError): pass
    items={i["id"]:i for i in index["items"]}
    chartdir.mkdir(parents=True,exist_ok=True)
    for f in manifest["files"]:
        if not re.fullmatch(r"charts-\d{3}\.zip",f["name"]): raise ValueError("invalid snapshot name")
        raw=download(BASE+f["name"],MAX_BYTES)
        if len(raw)!=f["size"] or hashlib.sha256(raw).hexdigest()!=f["sha256"]: raise ValueError("snapshot checksum")
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            for info in z.infolist():
                if not SAFE.fullmatch(info.filename) or info.file_size>1024*1024: raise ValueError("invalid archive item")
                item=items[info.filename[:-5]]
                data=z.read(info)
                pack=json.loads(data)
                if pack["meta"]["symbol"]!=item["symbol"] or pack["meta"]["date"]!=item["date"]: raise ValueError("snapshot identity mismatch")
                if item["date"] > completed_cutoff(item["symbol"]):
                    raise ValueError("snapshot incomplete/future session")
                prior = existing.get(item["symbol"],{}).get("date","")
                try:
                    local_date=json.loads((chartdir/info.filename).read_text())["meta"]["date"]
                    prior=max(prior,local_date)
                except (OSError,ValueError,KeyError): pass
                if prior<=item["date"]:
                    (chartdir/info.filename).write_bytes(data)
                    existing[item["symbol"]]=item
                seen.add(item["symbol"])
    if len(seen)!=len(index["items"]): raise ValueError("incomplete chart snapshot")
    index["items"]=list(existing.values())
    (chartdir/"universe.json").write_text(json.dumps(index,ensure_ascii=False,separators=(",",":")))
    print(f"공개 일봉 스냅샷 복원 {len(seen)}종목")



def restore_core(out=ROOT/"data/ungjup"):
    """Cold Cloudflare fallback: rely on the same already-deployed GitHub Pages site.
    Verify symbol/date and bounded response before installing, then caller runs original guard.
    """
    from check_deploy import validate_session
    from build import ASSETS, watch_symbols
    from datetime import datetime,timezone
    out=Path(out)
    base=BASE.removesuffix("holdings/snapshot/")
    files={}
    def load(name,max_bytes=4*1024*1024):
        raw=download(base+name,max_bytes)
        files[name]=raw
        return json.loads(raw)
    def valid(symbol,date):
        error,_=validate_session(symbol,date,datetime.now(timezone.utc))
        if error: raise ValueError(error)
    idx=load("index.json")
    have={a["id"]:a for a in idx["assets"]}
    if set(have)!={a["id"] for a in ASSETS}: raise ValueError("core assets mismatch")
    for asset in ASSETS:
        item=have[asset["id"]]
        if item.get("symbol")!=asset["symbol"]: raise ValueError("core index symbol mismatch")
        valid(asset["symbol"],item["last"]["date"])
        pack=load(asset["id"]+".json")
        if pack["meta"]["symbol"]!=asset["symbol"] or pack["meta"]["last"]["date"]!=item["last"]["date"] or pack["rows"]["d"][-1]!=item["last"]["date"]:
            raise ValueError("core chart mismatch")
    levels=load("holdings_lv.json")["items"]
    index=load("holdings/index.json")
    chartitems={it["symbol"]:it for it in index["items"]}
    for symbol in watch_symbols():
        item=chartitems.get(symbol)
        if item is None or symbol not in levels:
            raise ValueError(f"core chart missing {symbol}")
        valid(symbol,item["date"])
        fname=item["id"]+".json"
        if not SAFE.fullmatch(fname): raise ValueError("core file identity")
        pack=load("holdings/"+fname)
        if pack["meta"]["symbol"]!=symbol or pack["meta"]["date"]!=item["date"] or pack["rows"]["d"][-1]!=item["date"]:
            raise ValueError("core holding chart mismatch")
        valid(symbol,levels[symbol]["date"])
    # Keep the whole index/quote set and all verified default chart files. No changes before validation above.
    for name,raw in files.items():
        path=out/name
        path.parent.mkdir(parents=True,exist_ok=True)
        tmp=path.with_suffix(path.suffix+".tmp")
        tmp.write_bytes(raw); tmp.replace(path)
    print("GitHub Pages 검증된 마켓뷰/기본 관심종목 스냅샷 복원")

if __name__=="__main__":
    import sys
    restore_core() if "--core" in sys.argv else restore()
