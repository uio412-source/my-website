#!/usr/bin/env python3
"""Binance Simple Earn 스테이블코인 목록을 받아 savings/earn.json을 갱신한다.

데이터 출처: 바이낸스 웹 Earn(Simple Earn) 홈페이지가 쓰는 공개 API
(`/bapi/earn/v1/friendly/finance-earn/simple-earn/homepage/details`).
로그인 없이 호출되며, 응답의 `highestApy`(최대 APR)와
`productDetailList[].maxPurchaseAmountPerUser`(1인 한도)를 그대로 쓴다.

사용:
    python3 tools/savings/binance_earn.py            # 저장소 파일 갱신
    python3 tools/savings/binance_earn.py --check    # 값만 출력(파일 안 씀)
    python3 tools/savings/binance_earn.py --offline  # API 실패 시 기존 파일 유지
"""
from __future__ import annotations

import json
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "savings" / "earn.json"

API = ("https://www.binance.com/bapi/earn/v1/friendly/finance-earn/simple-earn/homepage/details"
       "?includeBFUSD=true&requestSource=WEB&pageIndex=1&pageSize=100"
       "&includeEthStaking=true&includeSolStaking=true&includeP2pLoan=true&includeP2pLoanSupply=true"
       "&includeRWUSD=true&includeUSDe=true")
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/120 Safari/537.36")

# 화면에 노출할 스테이블코인(바이낸스 Earn > Stablecoin 순서). 이름은 표기용.
STABLES = [
    ("USDT", "Tether", "usdt"),
    ("RWUSD", "RWUSD", "rwa"),
    ("XUSD", "XUSD", "xusd"),
    ("TUSD", "TrueUSD", "tusd"),
    ("BFUSD", "BFUSD", "bfusd"),
    ("U", "United Stables", "u"),
    ("USD1", "World Liberty Financial", "USD1"),
    ("FDUSD", "First Digital USD", "fdusd"),
    ("USDC", "USD Coin", "USDC"),
    ("USDE", "Ethena USDe", "usde-page"),
]

START = "2026-01-01T00:00:00Z"
END = "2027-12-31T00:00:00Z"

# 공개 API 목록에 노출되지 않고 앱(Earn > Stablecoin)에서만 보이는 상품의 표시 APR.
# 값이 바뀌면 앱 화면을 보고 갱신한다(스크립트는 API에 나타나는 즉시 그 값을 우선 사용).
FALLBACK = {
    "RWUSD": 3.7,
    "TUSD": 2.28,
    "BFUSD": 1.46,
    "USDE": 4.75,
}


def fetch() -> dict:
    """Simple Earn 목록을 페이지 끝까지 받아 하나로 합친다(총 400여 개)."""
    merged = {"data": {"list": []}}
    seen = set()
    for page in range(1, 7):
        url = API.replace("pageIndex=1", f"pageIndex={page}")
        req = urllib.request.Request(url, headers={
            "User-Agent": UA,
            "Accept": "application/json",
            "Accept-Language": "en-US,en;q=0.9",
        })
        with urllib.request.urlopen(req, timeout=30) as r:
            part = json.load(r)
        lst = (part.get("data") or {}).get("list") or []
        if not lst:
            break
        for p in lst:
            key = p.get("productId") or p.get("asset")
            if key in seen:
                continue
            seen.add(key)
            merged["data"]["list"].append(p)
        if len(merged["data"]["list"]) >= int((part.get("data") or {}).get("total") or 0):
            break
    return merged


def num(v) -> float | None:
    try:
        f = float(v)
    except (TypeError, ValueError):
        return None
    return f if f > 0 else None


def limit_text(p: dict) -> str:
    """1인 최대 구독 수량(한도). 없으면 '보유분 전체'."""
    caps = [num(d.get("maxPurchaseAmountPerUser")) for d in (p.get("productDetailList") or [])]
    caps = [c for c in caps if c]
    if not caps:
        return "1인 한도 없음 (보유분 전체)"
    cap = max(caps)
    asset = p.get("asset") or ""
    s = f"{cap:,.2f}".rstrip("0").rstrip(".")
    return f"1인 최대 {s} {asset}"


def kind_text(p: dict) -> str:
    types = {str(d.get("productType") or "") for d in (p.get("productDetailList") or [])}
    if any("LOCKED" in t for t in types) and not any("FLEXIBLE" in t for t in types):
        return "고정(락)"
    return "유연형"


def build(payload: dict, previous: dict | None = None) -> dict:
    by_asset = {}
    for p in payload.get("data", {}).get("list") or []:
        sym = str(p.get("asset") or "").upper()
        if sym and sym not in by_asset:
            by_asset[sym] = p

    prev_by_asset = {a.get("symbol"): a for a in ((previous or {}).get("assets") or [])}
    now = datetime.now(timezone.utc)
    assets = []
    for sym, name, slug in STABLES:
        p = by_asset.get(sym)
        if not p:
            # 공개 API에 없는 상품은 앱 표시값(고정)으로 채운다. 값이 없으면 건너뛴다.
            old = prev_by_asset.get(sym)
            fb = FALLBACK.get(sym)
            if old:
                assets.append(old)
            elif fb:
                assets.append({
                    "symbol": sym, "name": name,
                    "url": f"https://www.binance.com/en/earn/{slug}",
                    "apr": fb, "asOf": now.strftime("%Y-%m-%d"),
                    "rateLabel": f"최대 {fb}%",
                    "source": "https://www.binance.com/en/earn",
                    "offers": [{
                        "kind": "유연형", "rate": f"최대 {fb}%",
                        "limit": "가입 화면에서 확인", "duration": "상시",
                        "terms": "바이낸스 앱 Earn > Stablecoin 화면 표시값입니다(공개 목록 미노출 상품).",
                        "start": START, "end": END,
                        "source": "https://www.binance.com/en/earn",
                    }],
                })
            continue
        apy = num(p.get("highestApy")) or max((num(x) or 0) for x in p.get("apyRange") or [0])
        if not apy:
            continue
        apr = int(apy * 10000) / 100  # 바이낸스 표기처럼 내림 2자리 (0.04398244 → 4.39)
        low = num((p.get("apyRange") or [None])[0])
        base = int(low * 10000) / 100 if low else None
        bonus = round(apr - base, 2) if base and apr > base else None
        terms = "Binance Simple Earn 화면의 최대 APR입니다."
        if bonus:
            terms += f" 기본 {base}% + 우대 {bonus}%p 구조로, 우대 한도를 넘는 금액은 기본 APR이 적용됩니다."
        assets.append({
            "symbol": sym,
            "name": name,
            "url": f"https://www.binance.com/en/earn/{slug}",
            "apr": apr,
            "baseApr": base,
            "asOf": now.strftime("%Y-%m-%d"),
            "rateLabel": f"최대 {apr}%",
            "source": "https://www.binance.com/en/earn",
            "offers": [{
                "kind": kind_text(p),
                "rate": f"최대 {apr}%",
                "limit": limit_text(p),
                "duration": "상시",
                "terms": terms,
                "start": START,
                "end": END,
                "source": "https://www.binance.com/en/earn",
            }],
        })

    return {
        "checkedAt": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "note": "바이낸스 Earn 공개 API에서 자동 수집했습니다(최대 APR·1인 한도). 배포 때마다 갱신됩니다.",
        "assets": assets,
    }


def main(argv: list[str]) -> int:
    check = "--check" in argv
    offline = "--offline" in argv
    try:
        prev = json.loads(OUT.read_text(encoding="utf-8"))
    except Exception:
        prev = None
    try:
        data = build(fetch(), prev)
    except Exception as exc:  # 네트워크/형식 실패
        print(f"binance_earn: API 실패({exc})", file=sys.stderr)
        return 0 if offline else 1
    if not data["assets"]:
        print("binance_earn: 스테이블코인 항목을 못 찾음", file=sys.stderr)
        return 0 if offline else 1
    for a in data["assets"]:
        print(f"  {a['symbol']:6s} 최대 {a['apr']:>5.2f}%  {a['offers'][0]['limit']}")
    if check:
        return 0
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"binance_earn: {OUT.relative_to(ROOT)} 갱신 ({len(data['assets'])}종)")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
