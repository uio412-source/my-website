"""배포 직전 줍줍 데이터 점검: 빠지면 안 되는 종목이 없거나 데이터가 오래됐으면 실패(종료 코드 1).

  python tools/ungjup/check_deploy.py

실패하면 배포를 멈춰 이전 배포본(QQQ가 있는 화면)이 그대로 남습니다. 2026-12-13 HJ: "qqq 또 사라졌네".
- data/ungjup/index.json: 마켓뷰 카드 id(build.py의 ASSETS)가 모두 있어야 함. 옛 저장소 데이터(ndx·qld)만 있으면 실패.
- 가장 최근 종가 날짜가 7일 넘게 지났으면 실패(연휴 고려).
- data/ungjup/holdings/index.json: 기본 관심종목 중 지수 5종(QQQ·SPY·GLD·KODEX 200·BTC) 차트가 있어야 함.
"""
import ast, json, sys
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "data" / "ungjup"
CORE_CHARTS = {"QQQ", "SPY", "GLD", "069500.KS", "BTC-USD"}
MAX_AGE_DAYS = 7


def asset_ids():
    """build.py를 불러오지 않고(pandas 없이) ASSETS의 id만 읽음"""
    tree = ast.parse((Path(__file__).parent / "build.py").read_text())
    for node in tree.body:
        if isinstance(node, ast.Assign) and any(getattr(t, "id", "") == "ASSETS" for t in node.targets):
            return [ast.literal_eval(elt)["id"] for elt in node.value.elts]
    raise SystemExit("build.py에서 ASSETS를 찾지 못함")


def main():
    errors = []
    want = asset_ids()
    try:
        idx = json.loads((OUT / "index.json").read_text())
        have = {a["id"]: a for a in idx.get("assets", [])}
    except (OSError, ValueError) as e:
        idx, have = {}, {}
        errors.append(f"index.json을 읽지 못함: {e}")
    missing = [i for i in want if i not in have]
    if missing:
        errors.append(f"마켓뷰 종목 빠짐: {', '.join(missing)} (있는 것: {', '.join(have) or '없음'})")
    dates = [a.get("last", {}).get("date", "") for a in have.values()]
    newest = max(dates) if dates else ""
    if not newest or date.fromisoformat(newest) < date.today() - timedelta(days=MAX_AGE_DAYS):
        errors.append(f"마켓뷰 데이터가 오래됨: 최근 종가 {newest or '없음'}")
    try:
        charts = {it["symbol"] for it in json.loads((OUT / "holdings" / "index.json").read_text()).get("items", [])}
    except (OSError, ValueError) as e:
        charts = set()
        errors.append(f"관심종목 차트 목록을 읽지 못함: {e}")
    if charts and CORE_CHARTS - charts:
        errors.append(f"관심종목 차트 빠짐: {', '.join(sorted(CORE_CHARTS - charts))}")
    if errors:
        print("[배포 중단] " + " / ".join(errors), file=sys.stderr)
        sys.exit(1)
    print(f"줍줍 데이터 점검 통과: {', '.join(want)} · 최근 종가 {newest} · 차트 {len(charts)}종목")


if __name__ == "__main__":
    main()
