"""Avoid treating a weekly spend threshold as a monthly spend tier."""
import re

WEEKLY_QUALIFICATION = re.compile(
    r"(?:매\s*주|같은\s*주|주\s*간|주\s*별|평일\s*\(?\s*월\s*[~～–·-]\s*금)[^.;。]{0,35}"
    r"(?:이용\s*실적|결제\s*실적|사용\s*실적|(?:이용|결제|사용)\s*(?:금액\s*)?\s*[\d,.]+\s*(?:만|천)?\s*원)"
)


def has_weekly_qualification(card: dict) -> bool:
    texts = [card.get("spendBasis")]
    for benefit in card.get("benefits") or []:
        texts.extend(benefit.get(k) for k in ("label", "limits", "place"))
        texts.extend(benefit.get("conditions") or [])
    return any(WEEKLY_QUALIFICATION.search(s) for s in texts if isinstance(s, str))
