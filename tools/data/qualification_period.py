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


TWO_MONTH_LAG = re.compile(r"전\s*전\s*월|두\s*달\s*전")
# 카드사 공통 안내 '교통카드(후불교통)는 전전월 이용분 반영'은 교통 요금의 청구 시차일 뿐,
# 전월실적 기간 자체가 두 달 전이라는 뜻이 아닙니다. 교통을 말하는 구절의 전전월은 보지 않습니다.
CLAUSE = re.compile(r"[^,.;·()（）、]+")


def two_month_lag(text: str) -> bool:
    return any(TWO_MONTH_LAG.search(c) and "교통" not in c for c in CLAUSE.findall(text))
ROLLING = re.compile(r"최근\s*(?:[23456]\s*개월|\d{2,3}\s*일)[^.;。]{0,28}(?:월\s*평균|평균|이용\s*(?:실적|금액)|결제\s*(?:실적|금액))|92\s*일")
CONDITIONAL_REWARD = re.compile(r"(?:실제\s*)?멤버십\s*(?:할인|혜택)\s*(?:금액|액)|(?:현장\s*)?적립분\s*만큼")
PARTIAL_QUALIFICATION = re.compile(r"(?:전월\s*)?실적[^.;。]{0,20}\b(?:[1-9]\d?)\s*%\s*만?\s*(?:반영|인정)|\b(?:[1-9]\d?)\s*%\s*만\s*(?:전월\s*)?실적\s*(?:반영|인정)")
GENERIC_CAP = re.compile(r"^(?:(?:월(?:간)?|카드)\s*)?통합\s*(?:할인|적립|캐시백)?\s*한도$")


def term_text(card):
    yield str(card.get("spendBasis") or "")
    for benefit in card.get("benefits") or []:
        yield " ".join([*(str(benefit.get(k) or "") for k in ("group", "label", "place", "limits", "value")),
                        *(str(s) for s in benefit.get("conditions") or [])])


def nonmonthly_period(card):
    texts = tuple(term_text(card))
    if has_weekly_qualification(card):
        return "weekly"
    if any(two_month_lag(t) for t in texts):
        return "two-month-lag"
    if any(ROLLING.search(t) for t in texts):
        return "rolling"
    return None


def generic_shared_cap_conflicts(card):
    """Generic labels are not proof that tables with different gates use the same cap."""
    groups = {}
    for b in card.get("benefits") or []:
        name = str(b.get("shared") or "").strip()
        if not GENERIC_CAP.fullmatch(name):
            continue
        groups.setdefault(name, []).append(b)
    for name, rows in groups.items():
        sections = {b.get("group") for b in rows if b.get("group")}
        shapes = {(b.get("minimumSpend"), tuple((t.get("spend"), t.get("cap")) for t in b.get("tiers") or []))
                  for b in rows}
        if len(sections) > 1 and len(shapes) > 1:
            yield name


def auto_review_reason(card):
    if nonmonthly_period(card):
        return "전월 외 또는 혼합 실적 기간: 별도 검수"
    if any(PARTIAL_QUALIFICATION.search(t) for t in term_text(card)):
        return "일부 비율만 실적 인정: 영역별 지출 배분 별도 검수"
    if next(generic_shared_cap_conflicts(card), None):
        return "이름이 같은 서로 다른 혜택표의 통합한도: 별도 검수"
    if any(CONDITIONAL_REWARD.search(t) for t in term_text(card)):
        return "제휴 할인액·포인트 연동: 검증된 지출 모델 필요"
    return None


def explicit_shared_cap(row, spend):
    """Only fields naming the shared pool can supply its monthly limit."""
    tiers = row.get("sharedTiers") or []
    if tiers:
        eligible = [t for t in tiers if t["spend"] <= spend]
        if not eligible:
            return None
        return max(eligible, key=lambda t: t["spend"]).get("cap")
    return row.get("sharedCap")
