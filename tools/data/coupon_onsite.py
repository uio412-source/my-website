#!/usr/bin/env python3
"""정리본(card-terms) 혜택 표에서 쿠폰형 할인·현장할인형 줄을 찾아 picking-review.json termsExclusions 를 만듭니다.

Ahn 결정 2026-12-01 17:01 — '롯데 포인트플러스 체크 / 롯데백화점 5% 할인 e쿠폰 이런 것도 빼자', '현장할인형도'.
저장된 변환 결과(terms-rules·terms-plans)는 다시 만들지 않고, 같은 이름의 계산 항목에 빌드 때 pickingExclude 를
붙이는 손 검수 층(picking-review.json)에 적습니다. 변환기도 같은 판정을 쓰므로 다음 재생성부터는 이 목록이 없어도 됩니다.

    python3 tools/data/coupon_onsite.py            # picking-review.json 갱신 + 요약
    python3 tools/data/coupon_onsite.py --dry-run  # 쓰지 않고 요약만
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from picking_audit import (CARD_DATA, apply_verified_rules, component_out, load, rate_out, rule_out, same_benefit,  # noqa: E402
                           scenario_out, terms_coupon_onsite)


def classify(terms: dict):
    """카드별 {혜택 이름: 이유}, 애매한 줄 목록"""
    out, ambiguous = {}, []
    for card in terms.get("cards") or []:
        cid = card.get("cardId")
        if not cid:
            continue
        by_name: dict[str, list] = {}
        for b in card.get("benefits") or []:
            name = (b.get("label") or b.get("group") or "").strip()
            if not name:
                continue
            reason, hint = terms_coupon_onsite(b)
            by_name.setdefault(name, []).append((reason, hint, b))
        for name, rows in by_name.items():
            reasons = {r for r, _, _ in rows}
            if len(reasons) == 1 and None not in reasons:
                out.setdefault(cid, {})[name] = rows[0][0]
            elif any(reasons - {None}):
                ambiguous.append({"card": cid, "label": name, "why": "같은 이름에 쿠폰·현장할인 줄과 일반 줄이 섞임"})
            for reason, hint, b in rows:
                if not reason and hint and b.get("valueType") in {"할인", "적립", "캐시백"}:
                    ambiguous.append({"card": cid, "label": name, "why": f"'{hint[:40]}' 표기"})
    return out, ambiguous


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    terms = load("card-terms.json")
    found, ambiguous = classify(terms)
    review_path = CARD_DATA / "picking-review.json"
    review = json.loads(review_path.read_text(encoding="utf-8"))
    # 이미 있는 목록을 빼고 계산해야 '아직 계산에 남은 줄'만 고릅니다.
    # 손 검수로 적은 줄(이유가 '정리본 '으로 시작하지 않음)은 그대로 두고 계산에도 반영합니다.
    manual = [e for e in review.get("termsExclusions") or [] if not str(e.get("reason", "")).startswith("정리본 ")]
    base_review = {**review, "termsExclusions": manual}
    import picking_audit as pa
    original = pa.load
    pa.load = lambda name: base_review if name == "picking-review.json" else original(name)
    try:
        cards = {c["id"]: c for c in apply_verified_rules(original("catalog-snapshot.json")["cards"])}
    finally:
        pa.load = original
    entries = []
    for cid, names in sorted(found.items()):
        card = cards.get(cid)
        if not card:
            continue
        for name, reason in sorted(names.items()):
            live = [r for r in card.get("rewardRates") or [] if same_benefit(r.get("label") or "", name) and not rate_out(r)]
            live += [r for p in card.get("spendingPlans") or [] for r in p.get("rules") or []
                     if same_benefit(r.get("label") or "", name) and not rule_out(r)]
            live += [s for s in card.get("pickingScenarios") or []
                     if (s.get("benefitScope") == name or same_benefit(s.get("label") or "", name)) and not scenario_out(s)]
            live += [p for s in card.get("pickingScenarios") or [] if not scenario_out(s)
                     for p in s.get("components") or [] if same_benefit(p.get("label") or "", name) and not component_out(p)]
            kept = [x for x in live if x.get("pickingExclude") is False]
            if kept:
                ambiguous.append({"card": cid, "label": name, "why": "손 검수에서 pickingExclude:false(남김)"})
            if len(live) > len(kept):
                entries.append({"card": cid, "label": name, "reason": f"정리본 {reason}"})
    print(f"정리본 쿠폰형·현장할인형 줄: {sum(len(v) for v in found.values())}개 / 계산에 남아 있던 줄: {len(entries)}개 / 애매: {len(ambiguous)}개")
    if args.dry_run:
        print(json.dumps({"entries": entries, "ambiguous": ambiguous}, ensure_ascii=False, indent=1))
        return 0
    review["termsExclusions"] = manual + entries
    review_path.write_text(json.dumps(review, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    Path("/tmp/coupon_onsite_ambiguous.json").write_text(json.dumps(ambiguous, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{review_path.relative_to(CARD_DATA.parents[1])} termsExclusions {len(entries)}개 저장")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
