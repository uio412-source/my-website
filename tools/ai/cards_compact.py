"""카드 원본에서 AI 상담용 공개 JSON을 만든다."""
import json
import hashlib
import re
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

SITE = Path(__file__).resolve().parents[2] / "paymorevent"
OUT = SITE / "public/ai"


EXTRA_ALIASES = {
    "shinhan-201905230001": ["에어원", "air one", "스카이패스", "skypass"],
    "woori-103187": ["올 우리카드", "all 우리카드", "인피니트", "infinite"],
}


def norm(text: str) -> str:
    return re.sub(r"[^0-9a-z가-힣]", "", (text or "").lower())


def compact(card):
    result = {key: card.get(key) for key in (
        "id", "issuer", "name", "annualFeeMin", "annualFeeText",
        "minimumSpend", "type", "brands", "benefitKinds",
    )}
    aliases = list(card.get("searchAliases") or [])
    for extra in EXTRA_ALIASES.get(card.get("id"), []):
        if extra not in aliases:
            aliases.append(extra)
    result["aliases"] = aliases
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

    # 발급사별 분할 파일: 982KB 한 덩어리를 못 받는 AI도 100KB 안팎으로 나눠 읽을 수 있게 한다.
    groups = defaultdict(list)
    for card in cards:
        groups[card.get("issuer") or "기타"].append(card)
    split = OUT / "by-issuer"
    split.mkdir(exist_ok=True)
    issuers = []
    for issuer in sorted(groups):
        slug = re.sub(r"[^a-z0-9]+", "-", issuer.lower()).strip("-")
        if not slug:  # 한글 발급사명은 파일명이 겹치므로 짧은 해시를 쓴다.
            slug = "issuer-" + hashlib.md5(issuer.encode("utf-8")).hexdigest()[:8]
        rows = groups[issuer]
        path = split / f"{slug}.json"
        path.write_text(json.dumps({"built": built, "issuer": issuer, "count": len(rows), "cards": rows},
                                   ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        issuers.append({"issuer": issuer, "slug": slug, "count": len(rows),
                        "url": f"ai/by-issuer/{slug}.json", "kb": round(path.stat().st_size / 1000, 1)})

    # 상품명은 항상 우선한다(별칭 충돌과 무관).
    name_sets = {}
    for card in cards:
        k = norm(card.get("name"))
        if k:
            name_sets.setdefault(k, set()).add(card["id"])
    alias_map = {k: next(iter(v)) for k, v in name_sets.items() if len(v) == 1}
    # 별칭은 상품명과 겹치지 않고, 한 카드에만 걸릴 때만 넣는다.
    # 프롬프트에 그대로 넣을 요약(상위 300장): 파일을 못 읽는 AI도 계산할 수 있게.
    ranked = sorted(cards, key=lambda c: (-len(c.get("benefits") or []), c["id"]))[:300]
    lines = []
    for c in ranked:
        perks = []
        for b in (c.get("benefits") or [])[:4]:
            cap = re.sub(r"\s+", " ", str(b.get("cap") or ""))[:36]
            perks.append(":".join(x for x in [b.get("category", ""), str(b.get("rate") or ""), cap] if x))
        lines.append("|".join([
            c["id"], c.get("name", ""), c.get("issuer", ""),
            str(c.get("annualFeeMin") if c.get("annualFeeMin") is not None else ""),
            str(c.get("minimumSpend") if c.get("minimumSpend") is not None else ""),
            ";".join(perks),
        ]))
    digest_text = "\n".join(lines)

    alias_sets = {}
    for card in cards:
        for alias in card.get("aliases") or []:
            k = norm(alias)
            if k and k not in alias_map:
                alias_sets.setdefault(k, set()).add(card["id"])
    alias_map.update({k: next(iter(v)) for k, v in alias_sets.items() if len(v) == 1})
    (OUT / "aliases.json").write_text(
        json.dumps({"built": built, "count": len(alias_map), "map": alias_map}, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8")

    for name, data in (
        ("cards", {"cards": cards}),
        ("details", {"details": details}),
        ("index", {"urls": {"cards": "ai/cards.json", "details": "ai/details.json"},
                   "total": len(cards), "issuers": issuers,
                   "guide": "발급사 파일을 차례로 읽어 전체 카드를 훑은 뒤 후보를 좁힌다."}),
    ):
        path = OUT / f"{name}.json"
        path.write_text(json.dumps({**meta, **data}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"{path.name}: {len(cards)} cards, {path.stat().st_size / 1000:.2f} KB")
    print(f"by-issuer: {len(issuers)}개 파일")

    # 앱 프롬프트에 넣을 요약본(사람이 읽는 텍스트) + 공개 파일
    (OUT / "digest.txt").write_text(digest_text, encoding="utf-8")
    app_data = SITE / "data/digest.txt"
    app_data.parent.mkdir(exist_ok=True)
    app_data.write_text(digest_text, encoding="utf-8")
    print(f"digest: {len(ranked)}장, {len(digest_text)/1000:.1f}KB")


if __name__ == "__main__":
    main()
