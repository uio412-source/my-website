#!/usr/bin/env python3
"""상품설명서 원본 보관 목록 → paymorevent/data/guide-archive.json (2026-12-11, HJ 요청).

카드 상세의 '출처' 표시(상품설명서 원본 / 공식 페이지)는 이 목록과 정리본 `sources`(fileId)로 정합니다
(paymorevent/scripts/card-terms.mjs `dataSource`). 이 목록은 HJ가 드라이브에 모아 둔 상품설명서 원본이
있는 카드 id만 담습니다. 파일 id·파일 이름 같은 드라이브 정보는 공개 저장소에 넣지 않습니다.

    python3 tools/data/guide_archive.py <coverage.csv> [--date YYYY-MM-DD]

coverage.csv는 카드 상품 묶음표(묶음마다 groupId·cardIds·productGuide '있음'/'없음')입니다.
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import json
import re
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / "paymorevent" / "data" / "guide-archive.json"


def archived_ids(rows: list[dict]) -> list[str]:
    ids = set()
    for row in rows:
        if (row.get("productGuide") or "").strip() != "있음":
            continue
        ids.update(x.strip() for x in re.split(r"[;,\s]+", row.get("cardIds") or "") if x.strip())
    return sorted(ids)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("coverage", help="카드 상품 묶음표 CSV")
    ap.add_argument("--date", default=dt.date.today().isoformat(), help="목록을 확인한 날(기본 오늘)")
    args = ap.parse_args()
    with open(args.coverage, encoding="utf-8-sig", newline="") as f:
        ids = archived_ids(list(csv.DictReader(f)))
    data = {
        "updatedAt": args.date,
        "about": "상품설명서 원본(카드사 PDF)을 드라이브에 보관한 카드 id. 카드 상세 출처 표시용(tools/data/guide_archive.py가 만듦, 손으로 고치지 마세요).",
        "cards": ids,
    }
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{OUT.relative_to(OUT.parents[2])}: {len(ids)}장")


if __name__ == "__main__":
    main()
