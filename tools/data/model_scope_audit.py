"""Read-only candidates: report only exact term/benefit matches; never infer a new rate."""
import re
from qualification_period import auto_review_reason, nonmonthly_period

def _shape(value):
    return re.sub(r"[^0-9a-z가-힣]", "", str(value or "").casefold())

def term_matches(label, term_rows):
    k = _shape(label)
    for b in term_rows:
        t = _shape(b.get("label"))
        if t and (k == t or re.fullmatch(re.escape(t) + r"\d+(?:캐시백|적립|할인)?", k)):
            yield b

def scope_findings(card, terms):
    rows = terms.get("benefits") or []
    period = nonmonthly_period(terms)
    reason = auto_review_reason(terms)
    if period and card.get("pickingSpendBasis") == period:
        reason = None
    if reason:
        yield "A12", {"reason": reason}
    for rate in card.get("rewardRates") or []:
        matches = list(term_matches(rate.get("label"), rows))
        if len(matches) == 1:
            needed = matches[0].get("minimumSpend")
            spend = rate.get("minimumSpend") or 0
            if isinstance(needed, (int, float)) and needed > spend:
                yield "A13", {"model": "요율", "benefit": rate.get("label"),
                              "modelSpend": spend, "termsSpend": needed}
    for p in card.get("spendingPlans") or []:
        groups = {}
        for rule in p.get("rules") or []:
            matches = list(term_matches(rule.get("label"), rows))
            if len(matches) != 1:
                continue
            b = matches[0]
            spend = p.get("minimumSpend") or 0
            required = b.get("minimumSpend")
            if isinstance(required, (int, float)) and required > spend:
                yield "A13", {"model": p.get("label"), "benefit": b.get("label"),
                              "modelSpend": spend, "termsSpend": required}
            shared = b.get("shared")
            if shared:
                groups.setdefault(shared, []).append((b.get("label"), set(rule.get("groupIds") or [])))
        for shared, matches in groups.items():
            if len({label for label, _ in matches}) > 1 and not set.intersection(*(ids for _, ids in matches)):
                yield "A14", {"model": p.get("label"), "shared": shared, "benefits": ", ".join(label for label, _ in matches)}
