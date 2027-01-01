#!/usr/bin/env python3
"""오늘(한국시간)이 '날짜가 바뀌면 화면이 달라지는 날'인지 알려 준다.

지금은 카드 단종 시행일(verified-issuance-status.json의 discontinuedAt)만 본다.
사이트(issuance-status.mjs)와 AI 상담 데이터(tools/ai/cards_compact.py)는 단종 표시를 **빌드할 때** 붙이므로,
시행일에 빌드가 없으면 그 카드는 계속 발급 중으로 남는다. deploy.yml의 cloudflare-sync가 매일 06:40 정기 실행 때
이 스크립트로 확인해, 시행일이면 공개본(cf-public)에 표시 커밋 하나를 얹어 Cloudflare도 다시 빌드하게 한다.
(GitHub Pages는 정기 실행마다 빌드하므로 따로 할 일이 없다.)

  python3 tools/rebuild_day.py            # 오늘이 시행일이면 이유를 한 줄 출력하고 0, 아니면 1로 끝남
  python3 tools/rebuild_day.py --date 2026-12-22
  python3 tools/rebuild_day.py --upcoming # 오늘 이후 시행일 목록
"""
import argparse
import json
import sys
from collections import Counter
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ISSUANCE = ROOT / "paymorevent/data/verified-issuance-status.json"


def kst_today() -> str:
    return datetime.now(timezone(timedelta(hours=9))).date().isoformat()


def discontinuation_days(path: Path = ISSUANCE) -> Counter:
    data = json.loads(path.read_text(encoding="utf-8"))
    return Counter(r["discontinuedAt"] for r in data.values()
                   if isinstance(r, dict) and r.get("status") == "discontinued" and isinstance(r.get("discontinuedAt"), str))


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", help="검사할 날짜 YYYY-MM-DD (기본: 한국시간 오늘)")
    ap.add_argument("--upcoming", action="store_true", help="오늘 이후 시행일 목록")
    args = ap.parse_args()
    today = args.date or kst_today()
    days = discontinuation_days()
    if args.upcoming:
        for day in sorted(d for d in days if d >= today):
            print(f"{day} 카드 단종 시행 {days[day]}장")
        return 0
    if days.get(today):
        print(f"{today} 카드 단종 시행일({days[today]}장)")
        return 0
    return 1


if __name__ == "__main__":
    sys.exit(main())
