"""카드 원본에서 AI 상담용 공개 JSON을 만든다."""
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

SITE = Path(__file__).resolve().parents[2] / "paymorevent"
OUT = SITE / "public/ai"


def compact(card):
    result = {key: card.get(key) for key in (
        "id", "issuer", "name", "annualFeeMin", "annualFeeText",
        "minimumSpend", "type", "brands", "benefitKinds",
    )}
    result["aliases"] = card.get("searchAliases") or []
    benefits = card.get("benefits") or []
    result["categories"] = list(dict.fromkeys(b["category"] for b in benefits if b.get("category")))
    result["benefits"] = []
    for row in benefits:
        benefit = {k: row[k] for k in ("category", "title", "rate", "cap", "minimumSpend")
                   if row.get(k) is not None}
        if row.get("detail"):
            benefit["detail"] = row["detail"][:120]
        result["benefits"].append(benefit)
    result["pickingScenarios"] = [
        {k: row.get(k) for k in ("label", "monthlySpend", "monthlyBenefit", "annualFee")}
        for row in card.get("pickingScenarios") or []
    ]
    # 미확인·빈 값만 생략한다. 실적·연회비 0은 유효한 값이다.
    return {k: v for k, v in result.items() if k in ("aliases", "benefits") or v not in (None, "", [])}


def main():
    source = json.loads((SITE / "data/catalog-snapshot.json").read_text(encoding="utf-8"))
    cards = [compact(card) for card in source["cards"]]
    built = datetime.now(timezone(timedelta(hours=9))).date().isoformat()
    meta = {"built": built, "count": len(cards)}
    # 요율이 없는 행은 설명이 유일한 근거일 수 있어 목록에도 남긴다.
    details = {}
    for card in cards:
        extra = {}
        for i, benefit in enumerate(card["benefits"]):
            if benefit.get("title") == benefit.get("category"):
                benefit.pop("title", None)
            if benefit.get("rate") and benefit.get("detail"):
                extra[i] = benefit.pop("detail")
        if extra:
            details[card["id"]] = extra
    OUT.mkdir(parents=True, exist_ok=True)
    for name, data in (
        ("cards", {"cards": cards}),
        ("details", {"details": details}),
        ("index", {"urls": {"cards": "ai/cards.json"}}),
    ):
        path = OUT / f"{name}.json"
        path.write_text(json.dumps({**meta, **data}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"{path.name}: {len(cards)} cards, {path.stat().st_size / 1000:.2f} KB")


if __name__ == "__main__":
    main()
