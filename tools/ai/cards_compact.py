"""카드 원본에서 AI 상담용 공개 JSON을 만든다."""
import json
import hashlib
import re
import sys
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

SITE = Path(__file__).resolve().parents[2] / "paymorevent"
OUT = SITE / "public/ai"
sys.path.insert(0, str(SITE.parent / "tools/data"))
import picking_audit as picking
from terms_to_rules import same_card


# 할인액 차감과 할인받은 매출 전액 제외는 다른 조건이다. 할인율 표 안의
# '할인금액 ... 전월실적' 같은 단어만으로 할인액 차감 예외를 만들지 않는다.
EXCLUDE_KEYWORDS = {
    "상품권": ["상품권"],
    "국세": ["국세"],
    "지방세": ["지방세"],
    "관리비": ["관리비", "아파트"],
    "현금서비스": ["현금서비스", "현금 서비스", "단기카드대출"],
    "세금": ["세금"],
}


EXTRA_ALIASES = {
    "shinhan-201905230001": ["에어원", "air one", "스카이패스", "skypass"],
    "woori-103187": ["올 우리카드", "all 우리카드", "인피니트", "infinite"],
}


ISSUANCE_JS = SITE / "scripts/issuance-status.mjs"


def kst_today() -> str:
    return datetime.now(timezone(timedelta(hours=9))).date().isoformat()


def official_hosts() -> set[str]:
    """사이트 판정(issuance-status.mjs)의 공식 발급사 도메인 목록을 그대로 읽는다."""
    m = re.search(r"officialHosts\s*=\s*new Set\(\[(.*?)\]\)", ISSUANCE_JS.read_text(encoding="utf-8"), re.S)
    if not m:
        raise SystemExit("issuance-status.mjs의 officialHosts를 찾지 못함")
    return set(re.findall(r"'([^']+)'", m.group(1)))


def stopped_issuance(record, today, hosts):
    """사이트 stoppedIssuance()와 같은 기준. 시행일이 지났거나 날짜 없는 확정 단종만."""
    if (record or {}).get("status") != "discontinued":
        return None
    url = record.get("discontinuationSourceUrl")
    if not isinstance(url, str):
        return None
    from urllib.parse import urlsplit
    parts = urlsplit(url)
    host = parts.hostname or ""
    if parts.scheme != "https" or parts.username or parts.password or not any(
            host == h or host.endswith("." + h) for h in hosts):
        return None
    ended = record.get("discontinuedAt")
    if ended is not None:
        try:
            ok = datetime.strptime(ended, "%Y-%m-%d").date().isoformat() == ended
        except (TypeError, ValueError):
            ok = False
        if not ok or ended > today:
            return None
    return {"discontinuedAt": ended}


def apply_issuance(cards, reviewed=None, today=None):
    """정확히 같은 상품(이름·종류·발급사)에만 단종 근거를 붙인다(applyReviewedIssuance와 동일)."""
    if reviewed is None:
        reviewed = json.loads((SITE / "data/verified-issuance-status.json").read_text(encoding="utf-8"))
    today = today or kst_today()
    hosts = official_hosts()
    out = []
    for card in cards:
        record = reviewed.get(card.get("id"))
        if record and record.get("name") == card.get("name") and record.get("cardType") == card.get("type") \
                and record.get("issuer") == card.get("issuer"):
            fields = stopped_issuance(record, today, hosts)
            if fields:
                card = {**card, **fields}
        out.append(card)
    return out


def norm(text: str) -> str:
    return re.sub(r"[^0-9a-z가-힣]", "", (text or "").lower())


def compact(card, terms=None):
    result = {key: card.get(key) for key in (
        "id", "issuer", "name", "annualFeeMin", "annualFeeText",
        "minimumSpend", "type", "brands", "benefitKinds", "discountExcludedFromSpend",
    )}
    # 둘째 달 비교의 기본값을 공개본에도 명시한다. 실제 거래내역과 별도 사용.
    result["benefitSpendExcluded"] = card.get("benefitSpendExcluded") is not False
    # 단종(신규 발급 종료): 이름 검색·보유 카드 계산용으로만 남기고 추천 후보에서는 뺀다.
    # 판정은 사이트와 같이 키 존재 여부(날짜 미상 null도 단종).
    if "discontinuedAt" in card:
        result["discontinued"] = True
        result["discontinuedAt"] = card["discontinuedAt"]
    aliases = list(card.get("searchAliases") or [])
    for extra in EXTRA_ALIASES.get(card.get("id"), []):
        if extra not in aliases:
            aliases.append(extra)
    result["aliases"] = aliases
    benefits = card.get("benefits") or []
    result["categories"] = list(dict.fromkeys(b["category"] for b in benefits if b.get("category")))
    result["benefits"] = []
    for row in benefits:
        benefit = {k: row[k] for k in ("category", "title", "rate", "cap", "minimumSpend", "spendExcluded", "shared")
                   if row.get(k) is not None}
        if card["id"] == "mg-104064" and ("자동납부" in row.get("title", "") or row.get("category") == "통신"):
            benefit["spendExcluded"] = True  # 라이프핏: 자동납부 매출만 제외
        if row.get("detail"):
            benefit["detail"] = row["detail"][:120]
        result["benefits"].append(benefit)
    # 실적·혜택 제외 규칙(엔진이 그대로 쓴다)
    spend = list(card.get("spendExclusions") or [])
    benefit_ex = list(card.get("benefitExclusions") or [])
    # 상품 ID·이름·종류가 맞는 정리본만 보강한다. 긴 제외 목록의 끝에 있는 원매출 조건도 보존한다.
    if terms and terms.get("cardId") == card.get("id") and same_card(terms, card):
        spend = list(dict.fromkeys(spend + (terms.get("spendExclusions") or [])))
        benefit_ex = list(dict.fromkeys(benefit_ex + (terms.get("benefitExclusions") or [])))
    # 문구만 있고 목록이 비어 있는 카드: 문맥을 보고 자동으로 채운다(전수검사 77장 대응).
    body = " ".join(
        f"{b.get('title', '')} {b.get('cap', '')} {b.get('detail', '')}".strip()
        for b in benefits
    )
    KEYWORDS = ["상품권", "국세", "지방세", "관리비", "현금서비스", "단기카드대출"]
    if not spend and re.search(r"실적[^.]{0,24}제외|제외[^.]{0,16}실적", body):
        found = [k for k in KEYWORDS if k in body]
        if found:
            spend = [f"{k} 제외" for k in found]
    if not benefit_ex and re.search(r"혜택[^.]{0,24}제외|적립[^.]{0,16}제외|할인[^.]{0,16}제외", body):
        found = [k for k in KEYWORDS if k in body]
        if found:
            benefit_ex = [f"{k} 제외" for k in found]
    if spend:
        result["spendExclusions"] = spend
    if benefit_ex:
        result["benefitExclusions"] = benefit_ex

    # 목록의 최고 피킹률은 비교용이다. 결제내역 전체에 곱하는 요율이 아니다.
    top = picking.best(picking.picking_options(card))
    if top:
        result["pickingRate"] = top["value"]
        result["pickingBasis"] = top["label"]
        if top["calculation"] == "tier-cap" and top.get("spend"):
            result["pickingScenarios"] = [{
                "label": top["label"], "monthlySpend": top["spend"],
                "monthlyBenefit": top["benefit"], "annualFee": card.get("annualFeeMin"),
            }]
    # 미확인·빈 값만 생략한다. 실적·연회비 0은 유효한 값이다.
    return {k: v for k, v in result.items() if k in ("aliases", "benefits") or v not in (None, "", [])}


def reviewed_cards():
    cards = apply_issuance(picking.apply_verified_rules(picking.load("catalog-snapshot.json")["cards"]))
    source = SITE / "data/card-terms.json"
    terms = {row["cardId"]: row for row in picking.load(source.name)["cards"]} if source.is_file() else {}
    rows = [compact(card, terms.get(card["id"])) for card in cards]
    # 단종 카드는 목록 끝에 둔다(사이트 정렬과 같음).
    return sorted(rows, key=lambda c: bool(c.get("discontinued")))


def main():
    cards = reviewed_cards()
    built = datetime.now(timezone(timedelta(hours=9))).date().isoformat()
    active = [c for c in cards if not c.get("discontinued")]
    meta = {"built": built, "count": len(cards), "active": len(active),
            "discontinued": len(cards) - len(active)}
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
    # 단종 카드는 요약(추천 후보)에 넣지 않는다.
    ranked = sorted(active, key=lambda c: (-len(c.get("benefits") or []), c["id"]))[:300]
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
    digest_text = "\n".join(line.rstrip() for line in lines)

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
                   "guide": "발급사 파일을 차례로 읽어 전체 카드를 훑은 뒤 후보를 좁힌다. "
                            "discontinued:true 카드는 신규 발급이 끝난 단종 카드다. 새 카드로 추천하지 말고 "
                            "사용자가 보유한 카드로 지목할 때만 계산한다."}),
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