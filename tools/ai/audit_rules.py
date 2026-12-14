"""카드 실적·혜택 제외 규칙 전수 검사.

  python tools/ai/audit_rules.py

- cards.json의 카드 전체를 훑어 (1) 실적 제외 목록, (2) 혜택 제외 목록, (3) "할인 금액 실적 제외" 문구,
  (4) 문구는 있는데 규칙이 비어 있는 카드를 찾아 data/audit-rules.json에 남긴다.
- 배포를 막지 않는다(보고용). 새 카드가 들어오면 여기 숫자가 늘어난다.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CARDS = ROOT / "paymorevent/public/ai/cards.json"
OUT = ROOT / "paymorevent/data/audit-rules.json"

DISCOUNT = re.compile(r"할인\s*(받은\s*)?금액.{0,16}실적|실적.{0,16}할인\s*(받은\s*)?금액")
EXCLUDE_WORDS = re.compile(r"상품권|국세|지방세|관리비|아파트|현금\s*서비스|단기카드대출")
BENEFIT_EX = re.compile(r"혜택\s*제외|적립\s*제외|할인\s*제외")
STRONG_SPEND = re.compile(r"실적[^.]{0,24}제외|제외[^.]{0,16}실적")


def text_of(card):
    return " ".join(
        f"{b.get('title', '')} {b.get('cap', '')} {b.get('detail', '')}"
        for b in card.get("benefits") or []
    )


def main():
    cards = json.loads(CARDS.read_text(encoding="utf-8"))["cards"]
    report = {
        "cards": len(cards),
        "withSpendExclusions": 0,
        "withBenefitExclusions": 0,
        "discountExcluded": [],
        "grossSaleExcluded": 0, "includedException": 0,
        "missingRules": [],   # 문구는 있는데 규칙이 없는 카드
        "excludeMentions": 0,
    }
    for c in cards:
        t = text_of(c)
        has_spend = bool(c.get("spendExclusions"))
        has_benefit = bool(c.get("benefitExclusions"))
        if has_spend:
            report["withSpendExclusions"] += 1
        if has_benefit:
            report["withBenefitExclusions"] += 1
        if c.get("discountExcludedFromSpend"):
            report["discountExcluded"].append(c["id"])
        elif c.get("benefitSpendExcluded") is True:
            report["grossSaleExcluded"] += 1
        elif c.get("benefitSpendExcluded") is False:
            report["includedException"] += 1
        else:
            report["missingRules"].append({"id": c["id"], "name": c["name"], "why": "혜택 적용 매출의 실적 처리 누락"})
        if DISCOUNT.search(t) and not c.get("discountExcludedFromSpend"):
            report.setdefault("needsReview", []).append({"id": c["id"], "name": c["name"], "why": "할인액/원매출 구분 문맥 확인"})
        if EXCLUDE_WORDS.search(t):
            report["excludeMentions"] += 1
            if not has_spend:
                # "실적 ... 제외" 문맥이면 반드시 규칙이 있어야 하고, 단순 언급은 검토 목록으로 보낸다.
                row = {"id": c["id"], "name": c["name"], "why": "실적 제외 문구" if STRONG_SPEND.search(t) else "제외 항목 언급(검토)"}
                (report["missingRules"] if STRONG_SPEND.search(t) else report.setdefault("needsReview", [])).append(row)
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"카드 {report['cards']}장 · 실적제외 {report['withSpendExclusions']} · 혜택제외 {report['withBenefitExclusions']}"
          f" · 할인금액실적제외 {len(report['discountExcluded'])} · 규칙 누락 {len(report['missingRules'])} · 검토 {len(report.get('needsReview', []))}")
    for row in report["missingRules"][:8]:
        print(f"  - {row['name']} ({row['id']}) : {row['why']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())