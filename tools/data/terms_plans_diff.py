#!/usr/bin/env python3
"""`terms-plans.json.gz` 재생성 차이 리포트 — 커밋된 계획과 지금 변환기 코드의 결과를 카드별로 비교합니다.

    python3 tools/data/inbox.py merge                    # 정리본(card-terms.json) 만들기 — 배포와 같은 동작
    python3 tools/data/terms_plans_diff.py                # 요약만
    python3 tools/data/terms_plans_diff.py --md docs/terms-plans-drift.md
    python3 tools/data/terms_plans_diff.py --detail       # 카드 목록 전부

`terms_to_plans.py`를 그냥 돌리면(전체 재생성) 커밋된 데이터가 통째로 바뀝니다. 무엇이 왜 바뀌는지
모른 채 덮어쓰지 않도록, 이 스크립트는 저장소를 건드리지 않고(임시 폴더에서만 계산) 다음을 보여 줍니다.

  · 커밋된 계획 수 vs 지금 코드로 만든 계획 수
  · 값이 달라진 카드(오른 카드·내린 카드), 재생성에서 빠진 카드(건너뛴 사유별), 새로 생긴 카드
  · 화면 기준 영향: 전체 재생성하면 피킹률이 사라지는 카드 수와 값이 바뀌는 카드

2026-12-01 기준: 커밋 930장 → 재생성 600장. 빠진 330장 중 211장은 #725가 넣은 '통합 한도 근거'
규칙(정리본은 한도를 줄마다 `tiers`에 적고 `sharedTiers`·`sharedCap`은 거의 안 씀) 때문이고,
나머지는 무실적·실적 기간 가드와 데이터 변경 때문입니다. 그래서 지금은 전체 재생성 대신 영향받은
카드만 패치로 바꾸고, 이 리포트로 차이 사유를 남깁니다(`docs/terms-plans-drift.md`).
"""
from __future__ import annotations

import argparse
import contextlib
import gzip
import io
import json
import shutil
import sys
import tempfile
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "paymorevent" / "data"

sys.path.insert(0, str(Path(__file__).resolve().parent))
import picking_audit as pa  # noqa: E402
import terms_to_plans as tp  # noqa: E402

KST = timezone(timedelta(hours=9))
MAX_LIST = 12


def committed_patches() -> dict:
    path = DATA / "terms-plans.json.gz"
    if not path.exists():
        return {}
    return json.loads(gzip.decompress(path.read_bytes()).decode()).get("patches", {})


def regenerated() -> tuple[dict, dict, dict]:
    """(만든 패치, 카드별 건너뜀 사유, 사유별 장수) — 저장은 하지 않습니다."""
    report: dict = {}
    with contextlib.redirect_stdout(io.StringIO()):
        tp.build(dry_run=True, report=report)
    return report.get("patches", {}), report.get("skippedByCard", {}), report.get("skippedCounts", {})


def site_cards(patches: dict) -> list[dict]:
    """화면과 같은 순서(verified → terms-rules → terms-plans → picking-review)로 덮은 카드 목록."""
    tmp = Path(tempfile.mkdtemp(prefix="terms-plans-diff-"))
    try:
        for path in DATA.iterdir():
            if path.is_file():
                shutil.copy2(path, tmp / path.name)
        payload = {"patches": patches}
        (tmp / "terms-plans.json.gz").write_bytes(gzip.compress(
            json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8"), 9))
        original = pa.CARD_DATA
        pa.CARD_DATA = tmp
        try:
            return pa.apply_verified_rules(pa.load("catalog-snapshot.json")["cards"])
        finally:
            pa.CARD_DATA = original
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def top_picking(card: dict) -> float | None:
    options = pa.picking_options(card)
    return round(pa.best(options)["value"], 2) if options else None


def compare(patches_a: dict, patches_b: dict) -> dict:
    only_a = sorted(set(patches_a) - set(patches_b))
    only_b = sorted(set(patches_b) - set(patches_a))
    changed = [cid for cid in sorted(set(patches_a) & set(patches_b))
               if json.dumps(patches_a[cid], sort_keys=True) != json.dumps(patches_b[cid], sort_keys=True)]
    return {"onlyA": only_a, "onlyB": only_b, "changed": changed}


def report_markdown(committed: dict, regen: dict, skipped_by_card: dict, skipped_counts: dict,
                    site_a: list[dict], site_b: list[dict], detail: bool = False) -> str:
    diff = compare(committed, regen)
    names = {card["id"]: card.get("name") for card in site_a}

    def name(cid: str) -> str:
        return f"`{cid}` {names.get(cid) or ''}".strip()

    by_reason: dict[str, list[str]] = {}
    for cid in diff["onlyA"]:
        by_reason.setdefault(skipped_by_card.get(cid, "이유 기록 없음"), []).append(cid)

    picking_a = {card["id"]: top_picking(card) for card in site_a}
    picking_b = {card["id"]: top_picking(card) for card in site_b}
    lost = [cid for cid, value in picking_a.items() if value is not None and picking_b.get(cid) is None]
    gained = [cid for cid, value in picking_b.items() if value is not None and picking_a.get(cid) is None]
    value_moved = [(cid, picking_a[cid], picking_b[cid]) for cid in sorted(picking_a)
                   if picking_a[cid] is not None and picking_b.get(cid) is not None
                   and picking_a[cid] != picking_b[cid]]
    up = [row for row in value_moved if row[2] > row[1]]
    down = [row for row in value_moved if row[2] < row[1]]
    with_picking_a = sum(1 for v in picking_a.values() if v is not None)
    with_picking_b = sum(1 for v in picking_b.values() if v is not None)

    lines = [
        "# terms-plans 재생성 차이 리포트",
        "",
        f"> `python3 tools/data/terms_plans_diff.py --md docs/terms-plans-drift.md`가 만든 결과입니다. 손으로 고치지 말고 다시 생성하세요.",
        f"> 검사일 {datetime.now(KST):%Y-%m-%d %H:%M} · 카드 {len(site_a):,}장 · 비교 기준 `paymorevent/data/terms-plans.json.gz`(커밋) vs 현재 변환기 `tools/data/terms_to_plans.py`",
        "",
        "## 요약",
        "",
        "| 항목 | 커밋된 계획 | 지금 코드로 재생성 |",
        "|---|---|---|",
        f"| 배분 계획(패치) | {len(committed):,}장 | {len(regen):,}장 |",
        f"| 화면 피킹률 | {with_picking_a:,}장 | {with_picking_b:,}장 |",
        "",
        f"- 같은 카드인데 **값이 달라짐** {len(diff['changed']):,}장",
        f"- 재생성에서 **빠짐**(지금 코드가 건너뜀) {len(diff['onlyA']):,}장",
        f"- **새로 생김** {len(diff['onlyB']):,}장",
        f"- 화면 영향: 피킹률이 **사라지는 카드** {len(lost):,}장 · 새로 생기는 카드 {len(gained):,}장 · 값이 바뀌는 카드 {len(value_moved):,}장(올라감 {len(up)} · 내려감 {len(down)})",
        "",
        "## 재생성에서 빠진 카드 — 건너뛴 사유",
        "",
        "| 사유 | 장수 | 예 |",
        "|---|---|---|",
    ]
    for reason, cards in sorted(by_reason.items(), key=lambda item: -len(item[1])):
        shown = ", ".join(name(cid) for cid in cards[:3])
        lines.append(f"| {reason} | {len(cards):,} | {shown} |")

    if detail:
        lines += ["", "### 빠진 카드 전체", ""]
        for reason, cards in sorted(by_reason.items(), key=lambda item: -len(item[1])):
            lines.append(f"**{reason}** — {len(cards)}장")
            lines.append("")
            lines += [f"- {name(cid)}" for cid in cards]
            lines.append("")

    lines += ["", "## 값이 달라진 카드 — 화면 피킹률이 바뀌는 것", ""]
    if not value_moved:
        lines.append("없음.")
    else:
        lines.append(f"올라감 {len(up)}장 · 내려감 {len(down)}장. 차이가 큰 순.")
        lines.append("")
        lines.append("| 카드 | 커밋 | 재생성 |")
        lines.append("|---|---|---|")
        for cid, before, after in sorted(value_moved, key=lambda row: -abs(row[2] - row[1]))[:MAX_LIST if not detail else None]:
            lines.append(f"| {name(cid)} | {before}% | {after}% |")

    lines += ["", "## 계획 값이 달라진 카드 (패치 기준)", ""]
    if not diff["changed"]:
        lines.append("없음.")
    else:
        lines.append(f"{len(diff['changed']):,}장. 화면 피킹률까지 바뀌는 카드는 바로 위 표에 있습니다.")
        lines.append("")
        for cid in diff["changed"][:MAX_LIST if not detail else None]:
            lines.append(f"- {name(cid)}")
        if not detail and len(diff["changed"]) > MAX_LIST:
            lines.append(f"- … 외 {len(diff['changed']) - MAX_LIST:,}장 (`--detail`로 전부)")

    lines += ["", "## 피킹률이 사라지는 카드", ""]
    if not lost:
        lines.append("없음.")
    else:
        lines.append(", ".join(f"{name(cid)}({picking_a[cid]}%)" for cid in lost[:MAX_LIST if not detail else None]))
        if not detail and len(lost) > MAX_LIST:
            lines.append("")
            lines.append(f"… 외 {len(lost) - MAX_LIST:,}장 (`--detail`로 전부)")

    lines += [
        "",
        "## 이 차이를 어떻게 다루나",
        "",
        "- 커밋된 `terms-plans.json.gz`는 **마지막 전체 재생성 때의 코드·정리본 결과**입니다. 그 뒤 변환기 코드가 바뀌고(#725 통합 한도 근거 규칙, #731·#732·#733 계산 수정) 정리본도 늘어서, 지금 코드로 다시 만들면 위 숫자만큼 달라집니다.",
        "- 그래서 전체 재생성은 **지금 안전하지 않습니다**: 근거가 부족하다고 변환기가 건너뛰는 카드의 기존 계획까지 지워져 화면 피킹률이 사라집니다(위 '피킹률이 사라지는 카드').",
        "- 대신 영향받은 카드만 `terms-plans.json.gz`에서 패치로 바꾸고, 이 리포트로 차이와 사유를 남깁니다. 재생성 차이가 커졌다면 PR 본문에 이 리포트를 붙입니다.",
        "- 재생성을 다시 안전하게 하려면 정리본이 통합 한도를 `sharedTiers`·`sharedCap`으로 적어 주어야 합니다(현재 1,409개 통합 한도 줄 중 7줄만 있음). 그 뒤에는 이 리포트의 '빠짐'이 줄어듭니다.",
        "",
    ]
    return "\n".join(lines)


def main() -> int:
    ap = argparse.ArgumentParser(description="terms-plans 재생성 차이 리포트(저장소를 바꾸지 않음)")
    ap.add_argument("--md", help="리포트를 이 경로에 마크다운으로 저장")
    ap.add_argument("--detail", action="store_true", help="카드 목록을 전부 보여 줌")
    args = ap.parse_args()

    if not (DATA / "card-terms.json").exists():
        print("정리본이 없습니다: python3 tools/data/inbox.py merge 를 먼저 실행하세요.", file=sys.stderr)
        return 2
    committed = committed_patches()
    regen, skipped_by_card, skipped_counts = regenerated()
    site_a = site_cards(committed)
    site_b = site_cards(regen)
    diff = compare(committed, regen)
    text = report_markdown(committed, regen, skipped_by_card, skipped_counts, site_a, site_b, args.detail)
    if args.md:
        Path(args.md).write_text(text, encoding="utf-8")
        print(f"{args.md} 저장 · 커밋 {len(committed):,}장 → 재생성 {len(regen):,}장 · "
              f"값 달라짐 {len(diff['changed']):,}장 · 빠짐 {len(diff['onlyA']):,}장 · 새로 생김 {len(diff['onlyB']):,}장")
    else:
        print(text)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
