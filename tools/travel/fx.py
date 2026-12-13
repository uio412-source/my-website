"""나라별 환율 그래프용 데이터 → travel/fx.json

  python tools/travel/fx.py

- 소스: Frankfurter(ECB 기준, 무료·키 없음) 최근 120일 + open.er-api(최신값, ECB에 없는 통화 보충)
- 출력: {"built": "...", "base": "KRW", "series": {"JPY": {"unit": 100, "points": [[date, krw], ...]}, ...}}
- 네트워크가 막히면 조용히 실패하고 기존 파일을 남긴다(빌드 계속).
"""
import json
import sys
import urllib.request
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "travel/fx.json"
PLACES = ROOT / "travel/places.json"

DAYS = 120
# 화면에 100단위로 보여 주는 통화(일본 엔 등)
UNIT100 = {"JPY", "IDR", "VND"}


def get(url: str, timeout: int = 25):
    req = urllib.request.Request(url, headers={"User-Agent": "mr-travel-fx/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8"))


def currencies():
    codes = set()
    try:
        data = json.loads(PLACES.read_text(encoding="utf-8"))
    except Exception:
        return {"USD"}
    for p in data.get("places", []):
        cur = str(p.get("cur") or "")
        if "(" in cur and ")" in cur:
            code = cur.split("(")[-1].split(")")[0].strip().upper()
            if len(code) == 3:
                codes.add(code)
    codes.update({"USD", "JPY", "EUR", "CNY"})
    return codes


def frankfurter(code: str, start: str, end: str):
    url = f"https://api.frankfurter.app/{start}..{end}?from={code}&to=KRW"
    data = get(url)
    points = []
    for day, rates in sorted((data.get("rates") or {}).items()):
        krw = rates.get("KRW")
        if krw:
            points.append([day, round(float(krw) * (100 if code in UNIT100 else 1), 4)])
    return points


def latest_only(codes):
    data = get("https://open.er-api.com/v6/latest/KRW")
    rates = data.get("rates") or {}
    when = (data.get("time_last_update_utc") or "")[:16]
    out = {}
    for code in codes:
        per = rates.get(code)
        if per:
            out[code] = [[when or date.today().isoformat(), round((1 / float(per)) * (100 if code in UNIT100 else 1), 4)]]
    return out


def main() -> int:
    end = date.today()
    start = end - timedelta(days=DAYS)
    series = {}
    missing = []
    for code in sorted(currencies()):
        try:
            pts = frankfurter(code, start.isoformat(), end.isoformat())
            if len(pts) >= 2:
                series[code] = {"unit": 100 if code in UNIT100 else 1, "points": pts}
            else:
                missing.append(code)
        except Exception:
            missing.append(code)
    if missing:
        try:
            for code, pts in latest_only(missing).items():
                series[code] = {"unit": 100 if code in UNIT100 else 1, "points": pts, "latestOnly": True}
        except Exception as exc:
            print(f"fx: 최신값 보충 실패({exc})", file=sys.stderr)
    if not series:
        print("fx: 받은 데이터 없음 — 기존 파일 유지", file=sys.stderr)
        return 1
    payload = {"built": end.isoformat(), "base": "KRW", "series": series}
    OUT.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"fx: {len(series)}개 통화 → {OUT.relative_to(ROOT)} ({OUT.stat().st_size/1000:.1f}KB, 빠진 통화 {missing})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
