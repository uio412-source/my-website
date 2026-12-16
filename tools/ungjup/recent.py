"""최근 종가 보관 (data/ungjup/recent_closes.json, 배포 때 생성·Actions 캐시로 이어 씀, 커밋 안 함).

Yahoo의 전체 기간 일봉 응답은 가끔 마지막 거래일을 빼고 옵니다. 2026-12-16에는 06:30 배포 땐 미국 종목
12-15 종가가 있었는데, 12:00·16:00 배포에선 다시 12-14까지만 와서 마켓뷰·차트모드·커버드콜이 하루 뒤로 돌아갔습니다.
그래서 종목마다 최근 종가 몇 개를 남겨 두고, 새로 받은 이력보다 늦은 날짜가 남아 있으면 그 종가를 이어 붙입니다.
같은 날짜는 새로 받은 값이 이깁니다(장중에 받은 값은 다음 배포 때 확정 종가로 바뀜).
"""
import json
from pathlib import Path

PATH = Path(__file__).resolve().parents[2] / "data" / "ungjup" / "recent_closes.json"
KEEP = 10  # 종목마다 남기는 최근 거래일 수
GAP = 7    # 새로 받은 마지막 날짜보다 이만큼(달력일) 넘게 늦은 보관값은 쓰지 않음(상장폐지·티커 변경 대비)


def _load():
    try:
        return json.loads(PATH.read_text())
    except (OSError, ValueError):
        return {}


def patch(symbol, closes):
    """closes: {'YYYY-MM-DD': 종가}. 보관해 둔 더 늦은 날짜의 종가를 채운 새 dict를 돌려주고 보관본을 갱신합니다."""
    from datetime import date
    if not closes:
        return closes
    store = _load()
    kept = store.get(symbol, {})
    last = max(closes)
    lim = date.fromordinal(date.fromisoformat(last).toordinal() + GAP).isoformat()
    added = {d: c for d, c in kept.items() if last < d <= lim and c and c > 0}
    merged = {**closes, **added}
    if added:
        print(f"[최근 종가 보관] {symbol}: Yahoo가 {last}까지만 줘서 {', '.join(sorted(added))} 종가를 이어 붙임")
    tail = sorted(merged)[-KEEP:]
    store[symbol] = {d: merged[d] for d in tail}
    PATH.write_text(json.dumps(store, separators=(",", ":"), sort_keys=True))
    return merged
