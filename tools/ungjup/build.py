"""줍줍 지표 데이터 생성기.

Yahoo Finance 일봉을 받아 자산마다 다음을 계산해 data/ungjup/<id>.json 으로 저장합니다.
  - 20일/200일 이동평균, RSI(14, Wilder)
  - 줍줍라인 = min(200일선, 다음 종가가 RSI 33이 되는 가격)
  - 음영 단계: 0 없음 / 1 (200일선 아래 또는 RSI<33) / 2 (둘 다 = 줍줍 구간)
  - 줍줍LV(1~1000, v2): "지금의 하락 스트레스가 전체 자산 과거 모든 날 중 몇 번째인가"
      1) 세 지표를 자산의 평소 변동성(연율)으로 나눠 자산 간 비교가 되게 함
           깊이 = 52주 고점 대비 하락률 / 변동성
           이격 = 200일선 아래로 벌어진 정도 / 변동성 (위에 있으면 0)
           과매도 = max(0, 50 − RSI)
      2) 각 지표를 전 자산·전 기간 공통 백분위로 바꿔 0.5·깊이 + 0.3·이격 + 0.2·과매도 로 합침
      3) 3일 지수평활 후, 그 점수의 공통 백분위 × 999 + 1 = 줍줍LV
         → LV 900 = 과거 전체에서 상위 10% 하락 스트레스, LV 500 = 중간

사용법
  python tools/ungjup/build.py          # 저장된 기준표(lv_model.json)로 데이터만 갱신
  python tools/ungjup/build.py --fit    # 모든 자산 이력으로 기준표·변동성을 다시 만든 뒤 갱신
"""
import argparse, json, math, sys, time, urllib.parse, urllib.request
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "data" / "ungjup"

RSI_N, RSI_T = 14, 33

# min_dd: 하락장으로 볼 최소 하락폭, 바닥 대비 2배(min_dd*2) 반등하면 하락장 종료
# year: 52주에 해당하는 봉 수 (비트코인은 주말에도 거래)
ASSETS = [
    {"id": "qqq",   "symbol": "QQQ",       "name": "나스닥100",       "desc": "나스닥100 추종 ETF",          "min_dd": 0.10, "year": 252, "unit": "$"},
    {"id": "spy",   "symbol": "SPY",       "name": "S&P500",       "desc": "S&P500 추종 ETF",            "min_dd": 0.10, "year": 252, "unit": "$"},
    {"id": "gld",   "symbol": "GLD",       "name": "국제금",       "desc": "금 현물 ETF",                "min_dd": 0.10, "year": 252, "unit": "$"},
    {"id": "ks200", "symbol": "069500.KS", "name": "코스피200",  "desc": "KODEX 200 ETF 기준",         "min_dd": 0.10, "year": 252, "unit": "₩"},
    {"id": "btc",   "symbol": "BTC-USD",   "name": "BTC",   "desc": "BTC/USD",                    "min_dd": 0.25, "year": 365, "unit": "$"},
]


def fetch(symbol):
    url = ("https://query1.finance.yahoo.com/v8/finance/chart/"
           f"{urllib.parse.quote(symbol)}?period1=0&period2=9999999999&interval=1d")
    for attempt in range(4):
        try:
            endpoint = url if attempt % 2 == 0 else url.replace("query1.finance.yahoo.com", "query2.finance.yahoo.com")
            req = urllib.request.Request(endpoint, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=30) as r:
                res = json.load(r)["chart"]["result"][0]
            break
        except Exception as e:  # 네트워크 일시 오류 재시도
            if attempt == 3:
                raise
            time.sleep(2 ** attempt)
    from sessions import session_dates, completed_cutoff
    q = res["indicators"]["quote"][0]
    df = pd.DataFrame({k: q.get(k, [None] * len(q["close"])) for k in ("close", "open", "high", "low")},
                      index=session_dates(symbol, res["timestamp"], res["meta"]))
    df.index = df.index.normalize()
    df = df.dropna(subset=["close"])
    df = df[np.isfinite(df["close"]) & (df["close"] > 0)]
    df = df[~df.index.duplicated(keep="last")].sort_index()
    df = df[df.index <= pd.Timestamp(completed_cutoff(symbol))]
    # Yahoo가 마지막 거래일을 빼고 줄 때 지난 배포의 종가로 채움 (recent.py)
    import recent
    closes = recent.patch(symbol, {d.strftime("%Y-%m-%d"): float(c) for d, c in df["close"].items()})
    if len(closes) > len(df):
        df = df.reindex(pd.to_datetime(list(closes.keys()))).sort_index()
        # 보관 종가는 OHLC가 아님: 실제 Yahoo 시·고·저가가 없는 날은 null.
        df["close"] = pd.Series(closes, dtype=float).set_axis(pd.to_datetime(list(closes.keys())))
    return df


def indicators(df, year, sma_min=200):
    """sma_min < 200 이면 상장 직후처럼 이력이 짧을 때 있는 기간만으로 200일선을 근사."""
    c = df["close"]
    df["sma20"] = c.rolling(20).mean()
    df["sma200"] = c.rolling(200, min_periods=sma_min).mean()
    d = c.diff()
    ag = d.clip(lower=0).ewm(alpha=1 / RSI_N, adjust=False, min_periods=RSI_N).mean()
    al = (-d).clip(lower=0).ewm(alpha=1 / RSI_N, adjust=False, min_periods=RSI_N).mean()
    df["rsi"] = 100 - 100 / (1 + ag / al)
    # 다음 종가가 얼마면 RSI가 정확히 33이 되는지 (전일 평균 상승/하락폭으로 역산)
    k = RSI_T / (100 - RSI_T)
    pag, pal, pc = ag.shift(1), al.shift(1), c.shift(1)
    down = (RSI_N - 1) * (pag / k - pal)
    up = (RSI_N - 1) * (pal * k - pag)
    df["rsi33"] = np.where(down > 0, pc - down, pc + up)
    df["ujline"] = np.minimum(df["sma200"], df["rsi33"])
    df["zone"] = (c < df["sma200"]).astype(int) + (df["rsi"] < RSI_T).astype(int)
    df["dd52"] = 1 - c / c.rolling(year, min_periods=20).max()
    df["gap200"] = c / df["sma200"] - 1
    return df


def episodes(close, min_dd):
    """스윙 고점 대비 min_dd 이상 하락한 구간. 바닥 대비 2*min_dd 반등 또는 고점 회복 시 종료."""
    up = 2 * min_dd
    cv = close.values
    n = len(cv)
    eps, p, i = [], 0, 1
    while i < n:
        if cv[i] >= cv[p]:
            p = i; i += 1; continue
        t = j = i
        while j < n:
            if cv[j] < cv[t]:
                t = j
            if cv[j] >= cv[p] or cv[j] >= cv[t] * (1 + up):
                break
            j += 1
        mdd = 1 - cv[t] / cv[p]
        done = j < n
        if mdd >= min_dd:
            eps.append({"peak": p, "bottom": t, "mdd": mdd, "done": done})
        if not done:
            break
        p, i = j, j + 1
    return eps


# ---------- 줍줍LV v2 ----------
WEIGHTS = {"depth": 0.5, "below": 0.3, "rsilow": 0.2}
SMOOTH_SPAN = 3
GRID = np.linspace(0, 1, 1001)
MODEL = OUT / "lv_model.json"


def long_vol(df, year):
    """평소 변동성: 1년 이동 변동성(연율)의 전체 기간 중앙값. 폭락기 변동성 급등에 휘둘리지 않게."""
    lr = np.log(df["close"]).diff()
    return float((lr.rolling(year, min_periods=60).std() * np.sqrt(year)).median())


def valid_vol(vol):
    return isinstance(vol, (int, float)) and math.isfinite(vol) and vol > 0


def raw_features(df, vol):
    if not valid_vol(vol):
        return pd.DataFrame(np.nan, index=df.index, columns=list(WEIGHTS))
    return pd.DataFrame({
        "depth": df["dd52"] / vol,
        "below": (-df["gap200"]).clip(lower=0) / vol,
        "rsilow": (50 - df["rsi"]).clip(lower=0),
    }, index=df.index)


def pct(x, table):
    return np.interp(x, table, GRID)


def score(feat, model):
    s = sum(w * pct(feat[k].values, np.array(model["tables"][k])) for k, w in model["weights"].items())
    return pd.Series(s, index=feat.index).ewm(span=model["smooth_span"], adjust=False).mean()


def lv_series(df, vol, model):
    feat = raw_features(df, vol)
    ok = feat.notna().all(axis=1)
    out = pd.Series(np.nan, index=df.index)
    if ok.any():
        s = score(feat[ok], model)
        out[ok] = 1 + 999 * pct(s.values, np.array(model["tables"]["score"]))
    return out


def fit_model(series):
    """series: {symbol: (df, vol)} → 전 자산 공통 백분위 기준표."""
    feats = pd.concat([raw_features(df, v) for df, v in series.values()]).dropna()
    tables = {k: np.quantile(feats[k].values, GRID).tolist() for k in WEIGHTS}
    model = {"version": 2, "weights": WEIGHTS, "smooth_span": SMOOTH_SPAN, "tables": tables}
    scores = []
    for df, v in series.values():
        f = raw_features(df, v).dropna()
        if len(f):
            scores.append(score(f, model).values)
    model["tables"]["score"] = np.quantile(np.concatenate(scores), GRID).tolist()
    model["vol"] = {s: round(v, 4) for s, (_, v) in series.items() if valid_vol(v) and valid_vol(round(v, 4))}
    return model


def stats(df, eps, year):
    c = df["close"]
    fw = c.shift(-year) / c - 1
    lv = df["lv"]
    rows = []
    for lo, hi in LV_BANDS:
        m = (lv >= lo) & (lv < hi) & fw.notna()
        row = {"lo": lo, "hi": min(hi, 1000), "days": int(m.sum())}
        if m.sum() >= 20:
            row.update({"fwd1y_median": round(float(fw[m].median()), 4), "fwd1y_up": round(float((fw[m] > 0).mean()), 3)})
        rows.append(row)
    done = [e for e in eps if e["done"]]
    bl = [lv.iloc[e["bottom"]] for e in done if not math.isnan(lv.iloc[e["bottom"]])]
    return {"episodes": len(done), "bottom_lv_median": round(float(np.median(bl)), 1) if bl else None,
            "by_level": rows}


LV_BANDS = [(1, 400), (400, 700), (700, 900), (900, 1001)]


def r(v, nd):
    return None if v is None or (isinstance(v, float) and math.isnan(v)) else round(float(v), nd)


def daily_change(df):
    close = df["close"]
    return r(close.iloc[-1] / close.iloc[-2] - 1, 6) if len(close) >= 2 else None


def candle_rows(df):
    """실제 같은 원천 일봉의 OHLC만 보관. 없는 날짜는 절대로 종가로 대체하지 않음."""
    result = {"o": [], "h": [], "l": [], "oc": []}
    for row in df.itertuples():
        o, h, l, c = (getattr(row, k, None) for k in ("open", "high", "low", "close"))
        valid = all(v is not None and math.isfinite(v) and v > 0 for v in (o, h, l, c)) and l <= min(o, c) <= max(o, c) <= h
        # 종가선의 기존 반올림 방식과 별도로 실제 봉 가격을 원래 정밀도로 보존.
        for key, value in zip(result, (o, h, l, c)):
            result[key].append(float(value) if valid else None)
    return result


def index_json(asset, df, eps):
    from sessions import completed_cutoff
    last = df["close"].iloc[-1]
    nd = 0 if last >= 1000 else 2
    out = df.dropna(subset=["sma20"])
    rec = {
        "d": [x.strftime("%Y-%m-%d") for x in out.index],
        "c": [r(v, nd) for v in out["close"]],
        "s20": [r(v, nd) for v in out["sma20"]],
        "s200": [r(v, nd) for v in out["sma200"]],
        "uj": [r(v, nd) for v in out["ujline"]],
        "rsi": [r(v, 1) for v in out["rsi"]],
        "lv": [None if math.isnan(v) else int(round(v)) for v in out["lv"]],
        "z": [int(v) for v in out["zone"]],
    }
    rec.update(candle_rows(out))
    lt = df.iloc[-1]
    meta = {k: asset[k] for k in ("id", "symbol", "name", "desc", "unit")}
    meta.update({
        "last": {"date": df.index[-1].strftime("%Y-%m-%d"), "expectedDate": completed_cutoff(asset["symbol"]), "close": r(lt.close, 2), "change": daily_change(df), "sma20": r(lt.sma20, 2),
                 "sma200": r(lt.sma200, 2), "rsi": r(lt.rsi, 1), "ujline": r(lt.ujline, 2),
                 "lv": None if math.isnan(lt.lv) else int(round(lt.lv)), "zone": int(lt.zone),
                 "dd52": r(lt.dd52, 4), "gap200": r(lt.gap200, 4)},
        "stats": stats(df, eps, asset["year"]),
    })
    return meta, rec


WATCHLIST = ROOT / "data" / "watchlist.json"

# 관심종목 차트모드: 한 종목씩 열어 보는 파일이라 최근 3년치만 담는다(약 750거래일).
CHART_DIR = OUT / "holdings"
CHART_DAYS = 756


def chart_slug(symbol):
    return symbol.replace(".", "_").replace("-", "_")


def write_chart_series(series, plan, symbols):
    """종목별 줍줍차트용 이력 → data/ungjup/holdings/<symbol>.json + index.json.

    배포할 때마다 새로 만들어지며 저장소에는 커밋하지 않습니다(covered.json과 같음).
    """
    from sessions import completed_cutoff
    names = {item["symbol"]: item["name"] for group in json.loads(WATCHLIST.read_text())["groups"]
             for item in group["items"]}
    CHART_DIR.mkdir(parents=True, exist_ok=True)
    ipath = CHART_DIR / "index.json"
    old = {}
    if ipath.exists():  # 이번에 받지 못한 종목은 지난 차트 파일 그대로 두고 목록에 남깁니다
        try:
            old = {it["symbol"]: it for it in json.loads(ipath.read_text()).get("items", [])}
        except (ValueError, KeyError):
            old = {}
    index, made, seen = [], 0, set()
    for s in symbols:
        if s not in series:
            continue
        df, _ = series[s]
        out = df.dropna(subset=["sma20"]).tail(CHART_DAYS)
        if len(out) < 2:
            continue
        lt = df.iloc[-1]
        nd = 0 if lt.close >= 1000 else 2
        unit = plan[s]["asset"]["unit"] if plan[s].get("asset") else ("₩" if s.endswith((".KS", ".KQ")) else "$")
        meta = {"symbol": s, "name": names.get(s, s), "unit": unit,
                "date": lt.name.strftime("%Y-%m-%d"), "expectedDate": completed_cutoff(s), "close": r(lt.close, 2), "change": daily_change(df),
                "lv": None if math.isnan(lt.lv) else int(round(lt.lv)), "zone": int(lt.zone),
                "short": plan[s]["short"]}
        rows = {
            "d": [x.strftime("%Y-%m-%d") for x in out.index],
            "c": [r(v, nd) for v in out["close"]],
            "s200": [r(v, nd) for v in out["sma200"]],
            "uj": [r(v, nd) for v in out["ujline"]],
            "lv": [None if math.isnan(v) else int(round(v)) for v in out["lv"]],
            "z": [int(v) for v in out["zone"]],
        }
        rows.update(candle_rows(out))
        (CHART_DIR / f"{chart_slug(s)}.json").write_text(
            json.dumps({"meta": meta, "rows": rows}, ensure_ascii=False, separators=(",", ":")))
        index.append({**meta, "id": chart_slug(s)})
        seen.add(s)
        made += 1
    for s, it in old.items():
        if s not in seen and (CHART_DIR / f"{it.get('id', chart_slug(s))}.json").exists():
            if it.get("date", "") <= completed_cutoff(s):
                index.append({**it, "expectedDate": completed_cutoff(s)})
    order = {s: k for k, s in enumerate(symbols)}
    index.sort(key=lambda it: order.get(it["symbol"], 10_000))
    ipath.write_text(json.dumps(
        {"updated": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"), "items": index},
        ensure_ascii=False, indent=1))
    print(f"관심종목 차트 {made}종목")


def watch_symbols():
    groups = json.loads(WATCHLIST.read_text())["groups"]
    return list(dict.fromkeys(item["symbol"] for group in groups for item in group["items"]))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fit", action="store_true", help="기준표·변동성을 다시 만듦")
    ap.add_argument("--symbols", action="store_true", help="종목 검색 목록을 7일이 안 됐어도 새로 받음")
    ap.add_argument("--dividends", action="store_true", help="배당 데이터를 20시간이 안 됐어도 새로 받음")
    args = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)

    from sessions import completed_cutoff

    # 1) 모든 자산(지수 + 관심종목) 받아서 지표 계산
    plan = {a["symbol"]: {"year": a["year"], "asset": a} for a in ASSETS}
    symbols = watch_symbols()
    for s in symbols:
        plan.setdefault(s, {"year": 365 if s.endswith("-USD") else 252, "asset": None})
    model = json.loads(MODEL.read_text()) if MODEL.exists() else None
    series, failed = {}, []
    for s, p in plan.items():
        try:
            raw = fetch(s)
            if raw.empty:
                raise ValueError("거래일 데이터 없음")
        except Exception as e:
            print(f"[실패] {s}: {e}", file=sys.stderr)
            failed.append(s)
            continue
        p["short"] = len(raw) < 200
        df = indicators(raw, p["year"], sma_min=60 if p["short"] else 200)
        vol = (model or {}).get("vol", {}).get(s) if not args.fit else None
        if not valid_vol(vol):  # 상장 직후(60거래일 미만)엔 변동성이 비어 있어 매번 다시 잼
            vol = long_vol(df, p["year"])
            if valid_vol(vol):
                vol = round(vol, 4)
            if not valid_vol(vol):
                vol = float("nan")
        series[s] = (df, vol)
    if not series:
        sys.exit(1)

    # 2) 기준표 (처음이거나 --fit 일 때만 새로 만듦)
    if model is None or args.fit:
        model = fit_model(series)
    for s, (df, v) in series.items():
        if valid_vol(v):  # 이미 고정한 유효 변동성은 유지
            if not valid_vol(model["vol"].get(s)):
                model["vol"][s] = v
        elif not valid_vol(model["vol"].get(s)):
            model["vol"].pop(s, None)
    MODEL.write_text(json.dumps(model, separators=(",", ":")))

    for s, (df, v) in series.items():
        df["lv"] = lv_series(df, v, model)

    # 3) 지수 데이터
    index = []
    for a in ASSETS:
        if a["symbol"] not in series:
            continue
        df, _ = series[a["symbol"]]
        meta, rec = index_json(a, df, episodes(df["close"], a["min_dd"]))
        (OUT / f"{a['id']}.json").write_text(json.dumps({"meta": meta, "rows": rec}, ensure_ascii=False, separators=(",", ":")))
        index.append(meta)
        L = meta["last"]
        print(f"{a['name']:8s} {L['date']} 종가 {L['close']:>12,.2f}  RSI {L['rsi']:5.1f}  음영 {L['zone']}  줍줍LV {L['lv']:>4}  "
              f"바닥일LV중앙값 {meta['stats']['bottom_lv_median']}")
    ipath = OUT / "index.json"
    if ipath.exists():  # 실패한 지수는 기존 값 유지
        old = {m["id"]: m for m in json.loads(ipath.read_text())["assets"]}
        have = {m["id"] for m in index}
        index += [old[a["id"]] for a in ASSETS if a["id"] not in have and a["id"] in old]
        order = [a["id"] for a in ASSETS]
        index.sort(key=lambda m: order.index(m["id"]))
    for item in index:
        item["last"]["expectedDate"] = completed_cutoff(item["symbol"])
    ipath.write_text(json.dumps({"updated": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
                                 "assets": index}, ensure_ascii=False, indent=1))

    # 4) 관심종목 시세와 줍줍LV
    hpath = OUT / "holdings_lv.json"
    old = json.loads(hpath.read_text()) if hpath.exists() else {}
    previous = old.get("items", {})
    items = {s: {**previous[s],"expectedDate": completed_cutoff(s)} for s in symbols if s in previous and previous[s].get("date","") <= completed_cutoff(s)}
    print("관심종목")
    updated = old.get("updated")
    for s in symbols:
        if s not in series:
            continue
        df, _ = series[s]
        lt = df.iloc[-1]
        date = df.index[-1].strftime("%Y-%m-%d")
        if date < items.get(s, {}).get("date", ""):
            continue
        items[s] = {"date": date, "expectedDate": completed_cutoff(s), "close": r(lt.close, 2),
                    "change": daily_change(df), "rsi": r(lt.rsi, 1),
                    "lv": None if math.isnan(lt.lv) else int(round(lt.lv)), "zone": int(lt.zone),
                    "dd52": r(lt.dd52, 4), "gap200": r(lt.gap200, 4), "short": plan[s]["short"]}
        print(f"  {s:10s} LV {items[s]['lv'] if items[s]['lv'] is not None else '-':>4}  음영 {items[s]['zone']}"
              f"{'  짧은이력' if plan[s]['short'] else ''}")
        updated = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    hpath.write_text(json.dumps({"updated": updated, "items": items}, ensure_ascii=False, indent=1))

    # 4b) 관심종목 '개별종목 차트모드'용 종목별 이력 (최근 3년)
    write_chart_series(series, plan, symbols)

    # 5) 종목 검색 목록과 관심종목 뉴스
    sys.path.insert(0, str(Path(__file__).parent))
    import extras
    extras.main(WATCHLIST, OUT, force_symbols=args.symbols)

    # 6) 배당 페이지용 종목별 주당 배당금
    import dividends
    try:
        dividends.main(force=args.dividends)
    except Exception as e:
        print(f"[배당 실패] {e}", file=sys.stderr)

    # 7) 차트 하단 '커버드콜 vs 본주' 총수익 비교
    import covered
    try:
        covered.main()
    except (Exception, SystemExit) as e:  # 실패해도 나머지 데이터는 그대로 배포
        print(f"[커버드콜 실패] {e}", file=sys.stderr)


if __name__ == "__main__":
    main()
