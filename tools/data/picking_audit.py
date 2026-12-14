#!/usr/bin/env python3
"""피킹률·혜택 데이터 전수 검수 (Mr. Cards).

`paymorevent/lib/catalog-model.ts`의 `pickingOptions()`와 같은 계산을 파이썬으로 옮겨,
카드 DB 전체를 훑으면서 화면에 나올 피킹률과 데이터 누락·오계산 위험을 한 번에 뽑습니다.
Node 없이 돌릴 수 있게 두었으니, 배포 전 검수나 에이전트 상호 검수에서 그대로 쓰세요.

    python3 tools/data/picking_audit.py                 # 요약 + 문제 목록
    python3 tools/data/picking_audit.py --md docs/picking-audit.md
    python3 tools/data/picking_audit.py --card nh-90010544 --detail

검사 항목
  A. 헷갈리는 피킹률 계산
     A1 해외 결제 수수료 면제(feeWaiver)가 적립률에 더해져 부풀려 보이는 카드
     A2 전월실적 조건 영역과 혜택 영역이 다른데(예: 국내 실적 → 해외 우대) 같은 영역에
        그 금액을 쓴 것으로 계산되는 카드
     A3 계산된 피킹률이 5%를 넘는 카드
     A4 rewardRates 일부만 있고 rewardModelComplete가 없어 피킹률이 비는 카드
     A5 혜택·실적 표기와 요율 모델이 어긋난 카드(요율 없음·요율 1건)
     A6 동일 혜택의 한도 누락, M포인트 1:1 원화 환산, 포인트 사용의 적립 오인 후보
     A7 정액·입장형 혜택(패밀리레스토랑·영화관·입장형, 무료·동반·연 n회, 쿠폰형 건당 정액)을
        피킹률에서 자동으로 뺀 카드 (Ahn 결정 2026-12-01, 표에는 남고 '피킹률 제외' 표시)
     A8 정리본 적용처(place)가 모두 정액·입장형인데(예: 라벨 '외식', 적용처 '아웃백·빕스') 계산에 남은
        혜택, 또는 정리본이 쿠폰형 할인(e쿠폰 등)·현장할인형인데 계산에 남은 혜택(Ahn 결정 2026-12-01 17:01)
        — 규칙에 pickingExclude를 달거나 coupon_onsite.py·terms_to_plans.py를 다시 돌릴 대상
     A15 건(capScope '건') 한도 칸에 결제금액 한도('1회 이용금액 2만원 한도')·이용금액의 % 한도를 적은 카드(0건 유지)
     A16 비율(%) 줄의 구간 한도로 만든 '월 N원' 시나리오가 남은 카드(0건 유지, 2026-12-11)
  B. 누락된 혜택·피킹률
     B1 상품설명서 정리본(card-terms.json)은 있는데 카드 DB 요율 모델이 없는 카드
     B2 카드 DB 혜택 표와 정리본 혜택 표의 줄 수가 크게 다른 카드(정리본이 더 자세함)
  C. 화면 표시·결제 판정 (2026-11-28 추가)
     C1 혜택 줄이 추상 문구만 있는 카드('선택 옵션 대상 업종', '… 자세히보기' 등 — 대상 업종·가맹점이 없음)
     C2 혜택은 인정인데 전월실적이 '?'(unknown)로 남은 칸 — 무실적 카드면 판정 규칙이 안 먹은 것

혜택 표 라벨이 "당 스카이패스"처럼 깨지는지는 실제 화면 코드로만 알 수 있어
`node paymorevent/scripts/label-audit.mjs`가 따로 검사합니다(라벨 깨짐·적용처 문장·추상 문구·`?` 남은 카드).

주의: 이 스크립트는 화면 계산의 사본입니다. `catalog-model.ts`를 고치면 여기도 같이 고치세요
(같은 날 배포되는 `docs/picking-audit.md`가 서로 다른 답을 내면 안 됩니다).
"""
from __future__ import annotations

import argparse
import gzip
import json
import math
import re
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

KST = timezone(timedelta(hours=9))

ROOT = Path(__file__).resolve().parents[2]
CARD_DATA = ROOT / "paymorevent" / "data"

# --- catalog-model.ts 와 같은 상수 -------------------------------------------------
NICHE_PICKING = re.compile(
    r"놀이공원|테마파크|에버랜드|롯데월드|서울랜드|워터파크|캐리비안|아쿠아리움|동물원|입장권|경기\s*관람|"
    r"야구|축구|농구|배구|구단|(?<![A-Z])FC(?![A-Z])|메가스토어|골프|스키장|리프트|공연|뮤지컬|박물관|미술관|"
    r"아카데미|문화센터|호텔스닷컴|익스피디아|아고다|호텔\s*객실|심야|동시\s*충족", re.I
)
# 정액·입장형 혜택 (Ahn 결정 2026-12-01, docs/data-update.md 14장 '정액·입장형 혜택 제외') — catalog-model.ts 와 같은 식
FLAT_PLACE = re.compile(
    r"패밀리\s*레스토랑|아웃백|빕스|VIPS|애슐리|CJ\s*(?:외식|푸드빌)|더\s*플레이스|매드포갈릭|온더보더|계절밥상|생어거스틴|TGI|베니건스|토니로마스|"
    r"(?:특급\s*호텔|공항)\s*(?:레스토랑|뷔페|다이닝)|호텔\s*(?:식음료?|식음\s*업장|F\s*&\s*B)|영화|극장|CGV|메가\s*박스|롯데\s*시네마|씨네|시네마|전시|"
    r"키즈\s*(?:파크|카페)|아쿠아|수족관|키자니아|찜질|사우나", re.I
)
GENERIC_AREA = re.compile(r"외식|문화|여가|놀이|엔터")
# 연 1~2회만 제공하는 부가 혜택 (Ahn 결정 2026-12-01, docs/data-update.md 14장) — catalog-model.ts ANNUAL_ONLY 와 같은 식
ANNUAL_ONLY = re.compile(
    r"(?:연|년|매년|연간|1년)\s*(?:최대\s*)?(?:하\s*)?(?:1|2)\s*(?:[~∼-]\s*[12]\s*)?회|반기\s*(?:1|2)\s*회"
)
FLAT_FORM_LABEL = re.compile(r"무료|동반|1\s*\+\s*1|바우처|웰컴|(?:연|년|매년|연간|1년)\s*(?:최대\s*)?\d+\s*(?:[~∼-]\s*\d+\s*)?회")
FLAT_FORM_NOTE = re.compile(
    r"(?:연|년|매년|연간|1년)\s*(?:최대\s*)?\d+\s*(?:[~∼-]\s*\d+\s*)?회|동반\s*(?:\d\s*인|자)?\s*(?:까지\s*)?(?:할인|무료|포함)|무료\s*(?:입장|관람|음료|커피|증정)|1\s*\+\s*1"
)
# 쿠폰으로 주는 % 할인·현장할인형 (Ahn 결정 2026-12-01 17:01, docs/data-update.md 14장) — catalog-model.ts 와 같은 식
# e쿠폰·할인쿠폰·모바일쿠폰처럼 쿠폰을 받아 써야 하는 할인과, 매장 현장에서 바로 깎아 주는 '현장할인'은 피킹률에서 뺍니다.
# 카드사가 결제 뒤 자동으로 깎는 청구할인과 헷갈리지 않게 원문에 '현장할인'이라고 적힌 것만 봅니다.
ONSITE_DISCOUNT = re.compile(r"현장\s*(?:(?:에서|\(\s*즉시\s*\))\s*)?(?:즉시\s*)?(?:(?:최대\s*)?[\d,.]+\s*(?:%|(?:만\s*|천\s*)?원)\s*)?할인|현장\s*(?:결제|제시)\s*시\s*즉시\s*(?:[\d,.]+\s*%\s*)?할인")
COUPON_FORM = re.compile(r"(?:[eE]\s*-?\s*|전자\s*(?:할인\s*)?|모바일\s*|할인\s*|전용\s*|에누리\s*)쿠폰|쿠폰\s*\d*\s*(?:매|장)|(?:매|장)\s*(?:[eE]\s*-?\s*)?쿠폰|쿠폰\s*(?:발행|발급|지급|제공|다운|등록)")
# 면세점 할인 (Ahn 결정 2026-12-01 17:12 '면세점 할인도 빼') — 면세점 현장·쿠폰형 할인이 대부분이고 이용 빈도가 낮아
# 모든 카드사에서 피킹률에서 뺍니다. 혜택 이름(또는 적용처)의 업종 조각이 모두 면세점일 때만 빼고,
# '해외·면세점 2%'처럼 일상 업종과 묶인 줄은 남깁니다(docs/data-update.md 14장).
DUTY_FREE = re.compile(r"면세")
DUTY_FREE_REASON = "면세점 할인"
# '롯데·신라·신세계 면세점'처럼 면세점 운영사 이름만 나열한 조각
DUTY_FREE_BRAND = re.compile(r"롯데|신라(?:\s*아이파크)?|신세계|현대(?:백화점)?|동화|HDC|SM|그랜드|JDC|제주|부산|인천\s*공항|공항|시내|출국장|인터넷")


def duty_free_place(text: str) -> bool:
    """업종 조각이 모두 면세점인지 ('롯데면세점 5~10%' 예, '해외·면세점' 아니오)"""
    if not text or not DUTY_FREE.search(text):
        return False
    parts = [p.strip() for p in re.split(r"[·,/&]|\s및\s", RATE_WORDS.sub(" ", text)) if p.strip()]
    parts = [p for p in parts if not re.fullmatch(r"(?:오프라인|온라인|인터넷|매장|일부\s*품목\s*제외|\d+)", p)]
    return bool(parts) and all(DUTY_FREE.search(p) or DUTY_FREE_BRAND.fullmatch(p) for p in parts)


# 같은 구절에 '제외'·'청구할인'·'중복 적용'이 있으면 그 혜택의 형태가 아니라 설명이라 판정하지 않습니다.
CLAUSE_SKIP = re.compile(r"제외|(?:청구|결제일)\s*할인|중복\s*적용")
LOCAL_RESTRICTION = re.compile(r"\([^()]*?(?:매장|품목|지점|상품|브랜드)\s*제외\s*\)")


def is_onsite(clause: str):
    return ONSITE_DISCOUNT.search(clause) and not CLAUSE_SKIP.search(LOCAL_RESTRICTION.sub("", clause))


def coupon_onsite(label=None, note=None, summary=False):
    """쿠폰형 할인·현장할인형이면 이유 (catalog-model.ts couponOnsite)"""
    main = label or ""
    if "쿠폰" in main and not CLAUSE_SKIP.search(LOCAL_RESTRICTION.sub("", main)):
        return "쿠폰형 할인(e쿠폰 등)"
    if is_onsite(main):
        return "현장할인형"
    if summary:
        return None
    for clause in re.split(r"[/;]", note or ""):
        if is_onsite(clause):
            return "현장할인형"
        if not CLAUSE_SKIP.search(clause) and COUPON_FORM.search(clause):
            return "쿠폰형 할인(e쿠폰 등)"
    return None


AMBIGUOUS_FORM = re.compile(r"(?<!현장\s)(?<!현장)즉시\s*할인|현장\s*(?:적립|리터)")


def terms_coupon_onsite(benefit: dict):
    """정리본 혜택 한 줄이 쿠폰형 할인·현장할인형인지 (이유, 애매한 단서).

    라벨·값에 '쿠폰'이 있거나, 한도·적용처·조건 구절에 'e-쿠폰'·'월 2매 쿠폰'·'현장할인'이 있으면 뺍니다.
    '즉시할인'(현장 표기 없음)·'현장 적립'·'현장 리터당'은 애매한 단서로만 돌려줍니다. '현장결제'는 결제 채널 조건이라 보지 않습니다.
    """
    label = " ".join(str(benefit.get(k) or "") for k in ("label", "value"))
    if duty_free_place(str(benefit.get("label") or "")) or duty_free_place(str(benefit.get("place") or "")):
        return DUTY_FREE_REASON, None
    clauses = [str(benefit.get(k) or "") for k in ("limits", "place", "group")]
    clauses += [str(c) for c in benefit.get("conditions") or []]
    reason = coupon_onsite(label, " / ".join(clauses))
    if reason:
        return reason, None
    hint = next((m.group(0) for t in [label] + clauses for m in [AMBIGUOUS_FORM.search(t)] if m), None)
    if not hint:
        hint = next((t for t in [label] + clauses if ONSITE_DISCOUNT.search(t) and CLAUSE_SKIP.search(t)), None)
    return None, hint


FLAT_COUPON_PERCENT = 0  # 쿠폰형 건당 정액은 비율과 관계없이 모두 뺌 (Ahn 결정 2026-12-01 08:17)


def flat_coupon_percent(label=None, note=None):
    """'6,000원 ÷ 최소 결제 200,000원' 또는 이름 'N원' + '건당 N원 결제 가정' → 건당 정액 ÷ 최소 결제(%)"""
    num = lambda t: float(t.replace(",", "") or 0)
    m = re.search(r"([\d,]+)\s*원\s*÷\s*최소\s*결제\s*([\d,]+)\s*원", note or "")
    if m and num(m.group(2)) > 0:
        return num(m.group(1)) / num(m.group(2)) * 100
    a = re.search(r"([\d,]+)\s*원(?!\s*당)", label or "")
    b = re.search(r"건당\s*([\d,]+)\s*원\s*결제\s*가정", note or "")
    return num(a.group(1)) / num(b.group(1)) * 100 if a and b and num(b.group(1)) > 0 else None


# 한도로 적힌 금액이 **결제금액(이용금액) 한도**인지 읽는 식 (2026-12-01 Ahn 지적 — 신한 Deep Oil).
# '주유서비스 월 이용금액 한도 30만원', '월 20만원 이용 금액까지', '월 이용액 100만원까지'처럼
# 적힌 금액은 할인액 한도가 아닙니다. 할인액으로 쓰면 10%×30만원=3만원이 30만원이 되어 네 배로 부풀려집니다.
USAGE_LIMIT_PATTERNS = (
    # '이용금액 한도 30만원' · '이용금액 20만원까지' ('이용금액 1,500원 미만 절사'·'1만원 이상'은 한도가 아님)
    re.compile(r"(?:이용|사용|결제|승인|충전)\s*금액\s*(?:한도|까지)?[^0-9]{0,6}([\d,]+(?:\.\d+)?)\s*(만|천)?\s*원(?!\s*(?:미만|이상|초과|당|단위))"),
    # '20만원 이용 금액까지' · '100만원 이용금액 한도'
    re.compile(r"([\d,]+(?:\.\d+)?)\s*(만|천)?\s*원\s*(?:이용|사용|결제|승인|충전)\s*(?:금액|액)\s*(?:까지|한도)"),
    # '월 이용액 100만원까지'
    re.compile(r"(?:월|1개월)\s*(?:이용|사용|결제|승인)\s*(?:금액|액)\s*([\d,]+(?:\.\d+)?)\s*(만|천)?\s*원\s*까지"),
    # '월 이용금액 한도 30만원(전월 30만~70만원은 15만원)' — 괄호 안 구간 금액도 같은 한도
    re.compile(r"\([^)]*?전월[^)]*?([\d,]+(?:\.\d+)?)\s*(만|천)?\s*원\)"),
)


def usage_limit_amount(text: str) -> int | None:
    """결제금액(이용금액) 한도로 적힌 금액 중 가장 작은 값. 없으면 None.

    구간별로 금액이 다르게 적힌 줄(예: '월 이용금액 한도 30만원(전월 30만~70만원은 15만원)')은
    가장 작은 값을 씁니다(보수적). 이 금액은 할인액이 아니라 혜택을 받을 수 있는 결제금액이라
    월 한도는 `금액 × 요율`로 바꾸고, 결제 배분 상한(`maxSpend`)도 이 금액으로 둡니다.
    """
    if not text:
        return None
    found: list[int] = []
    for pattern in USAGE_LIMIT_PATTERNS:
        for match in pattern.finditer(text):
            number = (match.group(1) or "").replace(",", "")
            if not number:
                continue
            unit = match.group(2) if match.lastindex and match.lastindex >= 2 else None
            value = float(number) * {"만": 10000, "천": 1000}.get(unit or "", 1)
            if value > 0:
                found.append(int(round(value)))
    return min(found) if found else None


RECURRING = re.compile(
    r"통신|휴대폰|핸드폰|알뜰폰|공과금|관리비|보험|렌탈|구독|자동\s*납부|자동\s*이체|정기\s*결제|교통|(?<![A-Z])OTT(?![A-Z])|넷플릭스|유튜브|"
    r"멤버십|전기|가스|수도|학습지|학원|아파트"
)
RATE_WORDS = re.compile(
    r"\[[^\]]*\]|\([^)]*\)|\d[\d,.]*\s*(?:%|만\s*원|천\s*원|원)|할인|캐시백|적립|최대|청구|현장|결제|서비스|우대|특별|이용"
)
SUBSCRIPTION = re.compile(
    r"멤버십|MEMBERSHIP|(?<![A-Z])OTT(?![A-Z])|스트리밍|디지털\s*(?:구독|콘텐츠)|넷플릭스|유튜브|유료앱|티빙|웨이브", re.I
)
SUBSCRIPTION_SPEND = 30000
REFERENCE_SPEND = 300000

# 전월실적을 다른 영역에서 채우는 카드인지 찾는 단서 (A2)
OTHER_AREA_SPEND = re.compile(
    r"국내\s*(?:전월\s*)?실적|전월실적\s*조건|실적\s*조건|국내\s*이용\s*실적|국내\s*가맹점"
)
FOREIGN_AREA = re.compile(r"해외|외화|해외겸용|해외\s*이용")

# A16 변환기(terms_to_plans.build_scenarios)가 구간 한도 시나리오에 붙이는 가정 문구
RATE_TIER_SCENARIO = "상품설명서 표의 전월실적 구간별 할인한도입니다."

# A15 건(capScope '건') 한도 칸에 넣으면 안 되는 값 — 결제금액 한도·이용금액의 % 한도·리터당 요율의 큰 금액
# (2026-12-01 올마이쇼핑 카드 (해외): '건당 2만원 한도'를 할인 한도로 적어 화면이 '건당 2만원'을 할인한도로
#  보여 주던 문제. 공식 약관은 건당 할인 한도 없이 지난달 이용금액의 5%가 월 할인한도입니다.)
VISIT_PAY_LIMIT = re.compile(
    r"(?:1회|건당|건별|매출\s*건당)\s*(이용금액|결제금액|승인금액|주유매출|매출|이용|결제|승인)\s*"
    r"([\d,]+(?:\.\d+)?)\s*(만|천)?\s*원\s*(?:한도|까지|이내)")
SPEND_PERCENT_LIMIT = re.compile(r"(?:이용|사용|결제|승인)금액의\s*\d+(?:\.\d+)?\s*%|금액의\s*\d+(?:\.\d+)?\s*%")
PER_VISIT_LIMIT = re.compile(r"(?:1회|건당|건별)\s*([\d,]+(?:\.\d+)?)\s*(만|천)?\s*원\s*한도")


def cap_scope_mismatch(b: dict) -> str | None:
    """capScope '건' 줄의 cap이 건당 혜택 한도가 아니면 그 이유. 맞으면 None."""
    if b.get("capScope") != "건":
        return None
    cap = b.get("cap")
    if not isinstance(cap, (int, float)):
        return None
    text = " ".join(str(b.get(k) or "") for k in ("limits", "conditions", "place"))
    for match in VISIT_PAY_LIMIT.finditer(text):
        number = match.group(2).replace(",", "")
        unit = match.group(3)
        value = float(number) * {"만": 10000, "천": 1000}.get(unit or "", 1)
        if int(round(value)) == int(cap):
            return f"'1회 {match.group(1)} {match.group(0).split(match.group(1))[-1].strip()}'는 결제금액 한도"
    if SPEND_PERCENT_LIMIT.search(text):
        return "월 한도가 이용금액의 %로 정해져 건당 한도로 적을 수 없음"
    for match in PER_VISIT_LIMIT.finditer(text):
        number = match.group(1).replace(",", "")
        value = float(number) * {"만": 10000, "천": 1000}.get(match.group(2) or "", 1)
        if int(round(value)) == int(cap):
            return f"'{match.group(0)}'는 결제금액 한도(할인 한도로 쓰면 금액이 부풀려짐)"
    if "리터당" in str(b.get("value") or "") and cap >= 50000:
        return "리터당 요율의 건당 할인 한도로 보기 어려운 금액(5만원 이상)"
    return None


# C1 혜택 줄이 추상 문구만 있는 경우 (대상 업종·가맹점이 없어 화면에서 뜻이 없음)
ABSTRACT_ONLY = re.compile(r"^(?:선택\s*)?(?:옵션\s*)?(?:대상\s*)?(?:업종|가맹점)(?:\s*(?:및|·|/)\s*(?:업종|가맹점))?\s*(?:안내|제공)?$")
SEE_MORE = re.compile(r"(?:자세히|상세)\s*보기$")


def abstract_only(text: str) -> bool:
    """'선택 옵션 대상 업종'처럼 업종·가맹점 없이 '자세히보기'만 붙은 줄인지"""
    raw = (text or "").strip()
    if not raw:
        return False  # 빈 칸은 상세 화면이 '원문 참고'로 비워 둠
    t = SEE_MORE.sub("", raw).strip()
    if not t:
        return True
    if ABSTRACT_ONLY.match(t):
        return True
    return bool(SEE_MORE.search(raw)) and len(t) <= 25 and not re.search(r"[,·/]", t)
# C2 결제 판정에서 '전월실적' 칸이 ?로 남는 결제 항목(화면 PAYMENT_CHECKS의 저장 판정 4개)
ELIGIBILITY_KEYS = ("상품권 가능", "관리비", "국세", "지방세")

def spends_positive(card: dict) -> bool:
    """카드·혜택·요율·배분 어디에도 양수 전월실적이 있는지 (없으면 무실적 카드)"""
    values = [card.get("minimumSpend")]
    values += [b.get("minimumSpend") for b in card.get("benefits") or []]
    values += [r.get("minimumSpend") for r in card.get("rewardRates") or []]
    values += [p.get("minimumSpend") for p in card.get("spendingPlans") or []]
    return any(isinstance(v, (int, float)) and v > 0 for v in values)


def load(name: str):
    path = CARD_DATA / name
    if path.suffix == ".gz":
        return json.loads(gzip.decompress(path.read_bytes()).decode("utf-8"))
    return json.loads(path.read_text(encoding="utf-8"))


# --- 빌드 때 덮어쓰는 손 검수 규칙 (scripts/verified-card-rules.mjs · picking-review.mjs) ---
# 화면은 catalog-snapshot.json 원본이 아니라 verified-card-rules.json.gz → terms-rules → picking-review 를
# 차례로 덮은 값을 보여 줍니다. 전수 검사도 같은 순서로 만든 카드로 해야 화면과 같은 답이 나옵니다.
def apply_verified_rules(cards: list[dict], *, include_plans: bool = True) -> list[dict]:
    patches = load("verified-card-rules.json.gz").get("patches", {})
    out = [{**card, **patches[card["id"]]} if card["id"] in patches else card for card in cards]
    try:
        terms = load("terms-rules.json.gz").get("patches", {})
    except FileNotFoundError:
        terms = {}
    out = [{**card, **terms[card["id"]]} if card["id"] in terms and not card.get("rewardRates")
           and not any(p.get("verified") for p in card.get("spendingPlans") or []) else card
           for card in out]
    if include_plans:
        try:
            plans = load("terms-plans.json.gz").get("patches", {})
        except FileNotFoundError:
            plans = {}
        out = [{**card, **plans[card["id"]]} if card["id"] in plans
               and not any(p.get("verified") for p in card.get("spendingPlans") or []) else card
               for card in out]
    review = load("picking-review.json")
    by_id = {card["id"]: i for i, card in enumerate(out)}
    for cid, patch in review.get("cardOverrides", {}).items():
        if cid in by_id:
            out[by_id[cid]] = {**out[by_id[cid]], **patch}
    for cid in review.get("benefitSpendExcluded", {}).get("cards", []):
        if cid in by_id:
            out[by_id[cid]] = {**out[by_id[cid]], "benefitSpendExcluded": True}
    for cid in review.get("benefitSpendIncluded", {}).get("cards", []):
        if cid in by_id:
            out[by_id[cid]] = {**out[by_id[cid]], "benefitSpendExcluded": False}
    # 해외 결제 수수료 면제 (HJ 2026-12-12): 카드 단위 값 — 계산은 picking_options 끝에서 (화면 catalog-model.ts와 같음)
    for cid, waiver in review.get("overseasFeeWaivers", {}).get("cards", {}).items():
        if cid in by_id:
            out[by_id[cid]] = {**out[by_id[cid]], "overseasFeeWaiver": waiver}
    for fix in review.get("rules", []):
        pattern = re.compile(fix["label"])
        for cid in fix["cards"]:
            if cid not in by_id:
                continue
            card = out[by_id[cid]]
            rates = [{**r, **fix["set"]} if pattern.search(r.get("label", "")) else r
                     for r in (card.get("rewardRates") or [])]
            out[by_id[cid]] = {**card, "rewardRates": rates}
    for fix in review.get("plans", []):
        cid = fix["card"]
        if cid not in by_id:
            continue
        card = out[by_id[cid]]
        plans = []
        for plan in card.get("spendingPlans") or []:
            if plan.get("label") != fix["plan"]:
                plans.append(plan)
                continue
            rules = [{**r, **(fix.get("rules", {}).get(r["id"]) or {})} for r in plan["rules"]]
            groups = [g for g in plan.get("groups") or [] if g["id"] not in {n["id"] for n in fix.get("groups", [])}]
            entry = {**plan, "groups": groups + (fix.get("groups") or []), "rules": rules + (fix.get("add") or [])}
            if fix.get("notes"):
                # 계산 가정·5% 초과 근거를 계획 notes에 덧붙입니다(계산값은 그대로).
                entry["notes"] = list(plan.get("notes") or []) + list(fix["notes"])
            plans.append(entry)
        out[by_id[cid]] = {**card, "spendingPlans": plans}
    # 정리본에서 쿠폰형·현장할인형으로 판정한 혜택 줄 (tools/data/coupon_onsite.py가 만듦, Ahn 결정 2026-12-01 17:01).
    # 같은 이름의 요율·배분 규칙·시나리오에 pickingExclude를 붙입니다. 손 검수로 false(남김)를 적은 줄은 그대로 둡니다.
    for fix in review.get("termsExclusions", []):
        cid = fix["card"]
        if cid not in by_id:
            continue
        out[by_id[cid]] = mark_terms_exclusion(out[by_id[cid]], fix["label"], fix["reason"])
    return out


def same_benefit(label: str, name: str) -> bool:
    """계산 항목 이름이 정리본 혜택 이름에서 나온 것인지 (변환기는 '<이름> 5%'·'<이름> · 전월 30만원'·'<이름> 월 N원'으로 적음)"""
    return bool(label) and (label == name or label.startswith(name + " "))


def mark_terms_exclusion(card: dict, name: str, reason: str) -> dict:
    """scripts/picking-review.mjs markTermsExclusion 과 같은 동작"""
    mark = lambda item: {**item, "pickingExclude": reason} if item.get("pickingExclude") is not False else item
    rates = [mark(r) if same_benefit(r.get("label") or "", name) else r for r in card.get("rewardRates") or []]
    plans = [{**p, "rules": [mark(r) if same_benefit(r.get("label") or "", name) else r for r in p.get("rules") or []]}
             for p in card.get("spendingPlans") or []]
    scenarios = []
    for sc in card.get("pickingScenarios") or []:
        components = sc.get("components") or []
        if any(same_benefit(p.get("label") or "", name) for p in components):
            scenarios.append({**sc, "components": [mark(p) if same_benefit(p.get("label") or "", name) else p for p in components]})
        else:
            scenarios.append(mark(sc) if sc.get("benefitScope") == name or same_benefit(sc.get("label") or "", name) else sc)
    out = dict(card)
    if card.get("rewardRates") is not None:
        out["rewardRates"] = rates
    if card.get("spendingPlans") is not None:
        out["spendingPlans"] = plans
    if card.get("pickingScenarios") is not None:
        out["pickingScenarios"] = scenarios
    return out


# --- reward-valuation.ts ----------------------------------------------------------
VALUATIONS = json.loads((CARD_DATA / "reward-valuations.json").read_text(encoding="utf-8"))


def reward_program(unit: str, context: str = "") -> str | None:
    u = (unit or "").strip()
    t = (u + " " + context) if re.fullmatch(r"포인트|points?|점|마일(?:리지)?|miles?", u, re.I) else u
    if re.fullmatch(r"원|KRW|현금|캐시백", u):
        return "cash"
    if re.search(
        r"현금성\s*포인트|NH\s*(?:포인트|머니)|마이신한포인트|우리WON꿀머니|페이북\s*머니|IBK\s*포인트|"
        r"트래블포인트|TOP\s*포인트|하나머니|KB\s*포인트리|포인트리|L\.POINT|엘포인트|OK캐쉬백|GS.*포인트",
        u,
        re.I,
    ):
        return "cash"
    if re.search(r"유니마일|UNI[ -]?MILE", t, re.I):
        return "unimile"
    if re.search(r"대한항공|스카이패스|SKYPASS", t, re.I) and re.search(r"마일|mile|포인트", u, re.I):
        return "skypass"
    if re.search(r"힐튼|Hilton|Honors", t, re.I) and re.search(r"포인트|point|점", u, re.I):
        return "hilton"
    if re.search(r"매리어트|메리어트|Marriott|Bonvoy|본보이", t, re.I) and re.search(r"포인트|point|점", u, re.I):
        return "marriott"
    if re.search(r"아코르|Accor|ALL\s*(?:리워드|Reward|우리)", t, re.I) and re.search(r"포인트|point|점", u, re.I):
        return "accor"
    if re.search(r"마일|mile|크리스플라이어|KrisFlyer", u, re.I):
        return "other-airline"
    return None


def apply_rate_valuation(rate: dict, context: str) -> dict:
    pid = reward_program(rate.get("rewardUnit", ""), context + " " + rate.get("label", ""))
    program = next((p for p in VALUATIONS["programs"] if p["id"] == pid), None)
    if not program:
        return rate
    out = dict(rate)
    out["unitValue"] = program["value"]
    if rate.get("monthlyCapUnits") is not None:
        out["monthlyCapValue"] = rate["monthlyCapUnits"] * program["value"]
    if rate.get("additionalMonthlyCapUnits") is not None:
        out["additionalMonthlyCapValue"] = rate["additionalMonthlyCapUnits"] * program["value"]
    return out


def apply_valuations(card: dict) -> dict:
    out = dict(card)
    out["rewardRates"] = [apply_rate_valuation(r, card.get("name", "")) for r in (card.get("rewardRates") or [])]
    return out


# --- reward-calculation.ts --------------------------------------------------------
def reward_at_spend(r: dict, spend: float):
    if not r.get("verified") or spend <= 0 or r.get("spendUnit", 0) <= 0 or r.get("unitValue", 0) <= 0:
        return None
    rate = r["rewardUnits"] * r["unitValue"] / r["spendUnit"]
    fallback = (r.get("fallbackRewardUnits") or 0) * r["unitValue"] / r["spendUnit"]
    additional = spend * max(0.0, rate - fallback)
    additional_cap = (
        r["additionalMonthlyCapUnits"] * r["unitValue"]
        if r.get("additionalMonthlyCapUnits") is not None
        else (r["additionalMonthlyCapValue"] if r.get("additionalMonthlyCapValue") is not None else float("inf"))
    )
    earning = spend * fallback + min(additional, additional_cap)
    if r.get("specialRewardCapUnits") is not None and r["rewardUnits"] > 0:
        eligible = min(spend, r["specialRewardCapUnits"] / r["rewardUnits"] * r["spendUnit"])
        earning = eligible * rate + (spend - eligible) * fallback
    total_cap = (
        r["monthlyCapUnits"] * r["unitValue"] if r.get("monthlyCapUnits") is not None else r.get("monthlyCapValue")
    )
    if total_cap is not None:
        earning = min(earning, total_cap)
    f = r.get("feeWaiver") or {}
    fee_rate = (
        f["rate"] / 100
        if f.get("verified") and f.get("rate") is not None and f.get("minimumSpend") is not None
        and f["minimumSpend"] <= r["minimumSpend"]
        else 0
    )
    fee = spend * fee_rate
    benefit = earning + fee
    return {"spend": spend, "earning": earning, "fee": fee, "benefit": benefit, "percentage": benefit / spend * 100}


# --- spending-allocation.ts -------------------------------------------------------
def allocate_spending(plan: dict):
    """실적 밖에서 따로 쓰는 영역은 그 요율이 전체 피킹률보다 높을 때만 씀 (spending-allocation.ts allocateSpending)"""
    skip: set = set()
    while True:
        result = _allocate_once(plan, skip)
        if not result:
            return result
        worse = sorted((a for a in result["allocations"] if a["outside"] and a["rate"] < result["percentage"]),
                       key=lambda a: (a["rate"], a["id"]))
        if not worse:
            return result
        skip.add(worse[0]["id"])


def _allocate_once(plan: dict, skip: set):
    if (
        not plan.get("verified") or not plan.get("exclusiveStreamsVerified")
        or not plan.get("budget") or plan["budget"] <= 0 or plan.get("minimumSpend", 0) <= 0
        or not plan.get("rules")
    ):
        return None
    groups = plan.get("groups") or []
    rules = plan.get("rules") or []
    if any((not isinstance(g.get("cap"), (int, float)) or g["cap"] < 0) for g in groups):
        return None
    for r in rules:
        if not isinstance(r.get("ratePercent"), (int, float)) or not (0 <= r["ratePercent"] <= 100):
            return None
        if r.get("monthlyCap") is not None and (not isinstance(r["monthlyCap"], (int, float)) or r["monthlyCap"] < 0):
            return None
        if any(not any(g["id"] == gid for g in groups) for gid in (r.get("groupIds") or [])):
            return None
    caps = {g["id"]: g["cap"] for g in groups}
    remaining = plan["budget"]
    extra = 0.0
    allocations = []
    for r in sorted(rules, key=lambda r: (-r["ratePercent"], r["id"])):
        if not r["ratePercent"] or r["id"] in skip:
            continue
        rate = r["ratePercent"] / 100
        cap = min([r["monthlyCap"] if r["monthlyCap"] is not None else float("inf")]
                  + [caps[gid] for gid in (r.get("groupIds") or [])])
        max_spend = r.get("maxSpend") if r.get("maxSpend") is not None else float("inf")
        ceiling = min(cap / rate if rate else float("inf"), max_spend)
        outside = bool(r.get("spendExcluded"))
        if outside and ceiling == float("inf"):
            # 무한도도 실적 결제에 겹치지 않는다. 요율과 같은 비교 단위를 사용.
            ceiling = plan["minimumSpend"]
        if not outside and remaining <= 0:
            continue
        spend = min(float("inf") if outside else remaining, ceiling)
        benefit = spend * rate
        if spend <= 0:
            continue
        if outside:
            extra += spend
        else:
            remaining -= spend
        for gid in r.get("groupIds") or []:
            caps[gid] -= benefit
        allocations.append({"id": r["id"], "label": r["label"], "spend": spend, "benefit": benefit, "rate": r["ratePercent"],
                            "cap": r.get("monthlyCap"), "outside": outside})
    benefit = sum(a["benefit"] for a in allocations)
    total = plan["budget"] + extra
    return {"budget": plan["budget"], "benefit": benefit, "percentage": benefit / total * 100,
            "remaining": remaining, "extraSpend": extra, "totalSpend": total, "allocations": allocations}


# --- catalog-model.ts pickingOptions ---------------------------------------------
def is_niche(*texts) -> bool:
    return bool(NICHE_PICKING.search(" ".join(t for t in texts if t)))


def flat_place(text: str) -> bool:
    """혜택 이름의 업종 조각이 모두 정액·입장형 업종인지 ('CJ 외식 20%' 예, '영화·외식·편의점' 아니오)"""
    parts = [p.strip() for p in re.split(r"[·,/&]|\s및\s", RATE_WORDS.sub(" ", text or "")) if p.strip()]
    return bool(parts) and all(FLAT_PLACE.search(p) or NICHE_PICKING.search(p) for p in parts)


def picking_exclusion(label=None, scope=None, note=None, override=None, summary=False):
    """피킹률에서 빼는 이유 (catalog-model.ts pickingExclusion). override: 문자열이면 뺌, False면 남김"""
    if override is False:
        return None
    if isinstance(override, str) and override:
        return override
    main = " ".join(t for t in (label, scope) if t)
    if NICHE_PICKING.search(main):
        return "이용률 낮은 업종"
    if duty_free_place(label or "") or (scope and duty_free_place(scope)):
        return DUTY_FREE_REASON
    if flat_place(label or "") or (scope and flat_place(scope)):
        return "정액·입장형 업종"
    head = re.split(r"[/;]", note or "")[0]
    if GENERIC_AREA.search(main) and flat_place(head):
        return "정액·입장형 업종"
    # 연 1~2회 부가 혜택은 월간 피킹률이 아닙니다 — 자동납부 영역이어도 뺍니다.
    if ANNUAL_ONLY.search(main) or ANNUAL_ONLY.search(note or ""):
        return "연 1~2회 부가 혜택"
    form = coupon_onsite(main, note, summary)
    if form:
        return form
    if RECURRING.search(main):  # 매달 같은 금액이 청구되는 자동납부 정액은 남김
        return None
    if (not summary and FLAT_FORM_LABEL.search(label or "")) or FLAT_FORM_NOTE.search(note or ""):
        return "무료·동반·연 n회"
    coupon = None if summary else flat_coupon_percent(label, note)
    return "건당 정액(쿠폰형)" if coupon is not None and coupon >= FLAT_COUPON_PERCENT else None


def rate_out(r: dict):
    return picking_exclusion(r.get("label"), r.get("serviceTitle"), r.get("note"), r.get("pickingExclude"))


def rule_out(r: dict):
    return picking_exclusion(r.get("label"), None, r.get("note"), r.get("pickingExclude"))


def scenario_out(s: dict):
    return picking_exclusion(s.get("label"), s.get("benefitScope"),
                             " / ".join(p.get("label", "") for p in s.get("components") or []),
                             s.get("pickingExclude"), summary=True)


def component_out(p: dict):
    return picking_exclusion(p.get("label"), override=p.get("pickingExclude"))


def without_flat_parts(s: dict) -> dict:
    """손 검수 시나리오의 구성 항목 중 정액·입장형(예: '영화' 1만원)은 합계에서 뺌 (catalog-model.ts withoutFlatParts)"""
    out = [p for p in s.get("components") or [] if component_out(p)]
    if not out:
        return s
    if s.get("calculation") == "unit-rate" or s.get("monthlyBenefit") is None:
        return {**s, "verified": False}
    rest = s["monthlyBenefit"] - sum(p.get("amount") or 0 for p in out)
    return dict(s, monthlyBenefit=rest if rest > 0 else None,
                components=[p for p in s["components"] if p not in out],
                excluded=(s.get("excluded") or []) + [p.get("label") for p in out])


def excluded_items(card: dict):
    """피킹률에서 뺀 혜택 [(종류, 이름, 이유)] — 화면 pickingExcluded 와 같은 대상"""
    out = []
    for s in card.get("pickingScenarios") or []:
        why = scenario_out(s)
        if why:
            out.append(("scenario", s.get("benefitScope") or s.get("label"), why))
            continue
        for part in s.get("components") or []:
            why = component_out(part)
            if why:
                out.append(("component", part.get("label"), why))
    for p in card.get("spendingPlans") or []:
        for r in p.get("rules") or []:
            why = rule_out(r)
            if why:
                out.append(("plan", r.get("label"), why))
    for r in card.get("rewardRates") or []:
        why = rate_out(r) if r.get("verified") else None
        if why:
            out.append(("rate", r.get("label"), why))
    return out


def rate_cap(r: dict):
    if r.get("monthlyCapUnits") is not None:
        return r["monthlyCapUnits"] * r["unitValue"]
    return r.get("monthlyCapValue")


def picking(scenario: dict):
    if not scenario.get("verified") or not scenario.get("maximumVerified"):
        return None
    if scenario.get("calculation") == "unit-rate":
        v = scenario.get("grossBenefitRate")
        return v if isinstance(v, (int, float)) and v >= 0 else None
    if (
        scenario.get("calculation") != "tier-cap" or scenario.get("basis") != "minimum-tier"
        or not scenario.get("minimumEligibleSpend") or scenario.get("monthlyBenefit") is None
        or scenario["monthlyBenefit"] < 0
    ):
        return None
    minimum = scenario["minimumEligibleSpend"]
    total = scenario.get("totalSpend")
    if total is None:
        total = minimum
    if not (isinstance(total, (int, float)) and math.isfinite(total) and total >= minimum):
        return None
    value = scenario["monthlyBenefit"] / total * 100
    # 실적 구간 한도를 잘못 붙인 값(예: 40만원 구간에 100만원 구간의 5만원) 같은 계산 사고를 막는 상한.
    return value if value <= 20 else None


def spend_excluded(item: dict, card: dict) -> bool:
    """혜택받은 결제가 전월실적에서 빠지는지. 값이 없으면 빠짐 (둘째 달 기준, Ahn 결정 2026-12-01 08:17)"""
    for v in (item.get("spendExcluded"), card.get("benefitSpendExcluded")):
        if v is not None:
            return bool(v)
    return True


# --- 해외 결제 수수료 면제 (HJ 2026-12-12 13:37, catalog-model.ts와 같음) ---
WAIVER_LABEL = "해외 결제 수수료 면제"


def overseas_label(label: str) -> bool:
    """해외 규칙으로 볼 이름: 해외·외화·국내외 ('국내'만 적힌 줄은 아님)"""
    return bool(re.search(r"해외|외화|국내외", label or "")) and not re.search(r"국내(?!외)", label or "")


def overseas_waiver(card: dict):
    """카드 단위 해외 결제 수수료 면제. 요율 줄에 확인된 feeWaiver가 있으면 그쪽만 씀(이중 가산 방지)."""
    w = card.get("overseasFeeWaiver")
    if not w or not (w.get("rate") or 0) > 0:
        return None
    if any((r.get("feeWaiver") or {}).get("verified") and r["feeWaiver"].get("label") != WAIVER_LABEL
           for r in card.get("rewardRates") or []):
        return None
    return w


def with_overseas_waiver(r: dict, w: dict) -> dict:
    if r.get("feeWaiver") or not overseas_label(r.get("label", "")) or w["minimumSpend"] > (r.get("minimumSpend") or 0):
        return r
    return {**r, "feeWaiver": {"label": WAIVER_LABEL, "rate": w["rate"], "minimumSpend": w["minimumSpend"],
                               "channel": "해외", "sourceUrl": w.get("sourceUrl"), "note": "", "verified": True}}


def plan_waiver_option(card: dict, plan: dict, result: dict):
    """배분 계획 + 해외 결제 수수료 면제: 해외 규칙 배분 결제 + (해외가 실적에 들어가면) 남은 실적 결제를 해외에 씀"""
    w = overseas_waiver(card)
    if not w or (w["minimumSpend"] > 0 and plan.get("minimumSpend", 0) < w["minimumSpend"]):
        return None
    if any("수수료" in (r.get("label") or "") for r in plan.get("rules") or []):
        return None
    abroad = sum(a["spend"] for a in result["allocations"] if overseas_label(a.get("label", "")))
    left = result["remaining"] if w.get("countsTowardMinimumSpend") and not w.get("minimumSpendArea") else 0
    fee = (abroad + left) * w["rate"] / 100
    if fee <= 0:
        return None
    benefit = result["benefit"] + fee
    return {"value": benefit / result["totalSpend"] * 100, "label": f"{plan.get('label')} · 해외 결제 수수료 면제 포함",
            "calculation": "tier-cap", "spend": result["totalSpend"], "benefit": benefit, "kind": "plan", "waiver": fee}


def picking_options(card: dict):
    card = apply_valuations(card)
    if card.get("sourceReviewPending") or card.get("rewardCoveragePending"):
        return []
    fee_waivers = card.get("feeWaivers")
    # 확인 안 된 수수료 면제는 보통 계산을 보류하지만, 검수 계획이 rewardComponentsPending:false로
    # 모델 완성을 적었으면 면제분만 빼고 계산합니다(화면 catalog-model.ts와 같음, 2026-12-11).
    # 해외 결제 수수료 면제를 확인한 카드(overseasFeeWaiver)는 미확인 수수료 면제 줄을 그 값으로 대신합니다.
    unverified_fee = not card.get("overseasFeeWaiver") and (
        (fee_waivers is not None and any(not f.get("verified") for f in fee_waivers))
        or any((r.get("feeWaiver") and not r["feeWaiver"].get("verified")) for r in (card.get("rewardRates") or []))
    )
    if (
        (unverified_fee and card.get("rewardComponentsPending") is not False)
        or (fee_waivers is None and card.get("rewardComponentsPending"))
    ):
        return []
    w = overseas_waiver(card)
    if w and card.get("rewardRates"):
        card = {**card, "rewardRates": [with_overseas_waiver(r, w) for r in card["rewardRates"]]}
    options = _picking_options_core(card)
    if w and w["minimumSpend"] == 0 and not any((r.get("feeWaiver") or {}).get("label") == WAIVER_LABEL
                                                for r in card.get("rewardRates") or []):
        options.append({"value": w["rate"], "label": WAIVER_LABEL, "calculation": "unit-rate", "spend": None,
                        "kind": "waiver", "waiver": w["rate"]})
    return options


def _picking_options_core(card: dict):
    options: list[dict] = []
    for s in card.get("pickingScenarios") or []:
        if scenario_out(s):
            continue
        s = without_flat_parts(s)
        value = picking(s)
        if value is not None:
            total = s.get("totalSpend")
            minimum = s.get("minimumEligibleSpend")
            benefit = s.get("monthlyBenefit")
            if total is None:
                total = minimum
            # 둘째 달 기준(Ahn 결정 2026-12-01 08:17): 혜택받은 결제는 전월실적 밖에서 따로 씀
            if (s.get("calculation") == "tier-cap" and spend_excluded(s, card) and benefit and minimum
                    and (total <= minimum or total < minimum + (s.get("benefitSpend") or 0))):
                # 할인 대상 금액: 원문 최소 청구액(benefitSpend) 또는 실적과 같은 금액.
                # 렌탈·통신 같은 자동납부 정액도 같음 (청구액 = 할인액 가정 폐지, Ahn 결정 2026-12-01 08:38)
                extra = s.get("benefitSpend")
                if extra is None:
                    extra = minimum
                total = minimum + extra
                value = benefit / total * 100
            options.append({"value": value, "label": s.get("label"), "calculation": s.get("calculation"),
                            "spend": total, "benefit": benefit, "kind": "scenario"})

    for plan in card.get("spendingPlans") or []:
        rules = [dict(r, spendExcluded=spend_excluded(r, card),
                      maxSpend=r.get("maxSpend", SUBSCRIPTION_SPEND if SUBSCRIPTION.search(r.get("label", "")) else None))
                 for r in plan.get("rules") or [] if not rule_out(r)]
        if not rules:
            continue
        result = allocate_spending(dict(plan, rules=rules))
        if not result or result["benefit"] <= 0:
            continue
        options.append({"value": result["percentage"], "label": plan.get("label"), "calculation": "tier-cap",
                        "spend": result["totalSpend"], "benefit": result["benefit"], "kind": "plan"})
        variant = plan_waiver_option(card, plan, result)
        if variant:
            options.append(variant)

    rates = [r for r in (card.get("rewardRates") or [])
             if r.get("verified") and r.get("spendUnit", 0) > 0 and r.get("unitValue", 0) > 0
             and r.get("rewardUnits", 0) >= 0 and not rate_out(r)]
    if not card.get("rewardModelComplete") and any(
        (r.get("minimumSpend") or 0) > 0 and r.get("monthlyCapValue") is not None
        and r["monthlyCapValue"] < (r.get("minimumSpend") or 0) * r["rewardUnits"] * r["unitValue"] / r["spendUnit"]
        for r in rates
    ):
        return options

    if card.get("rewardModelComplete") or any((r.get("minimumSpend") or 0) == 0 for r in rates):
        for r in rates:
            rate = r["rewardUnits"] * r["unitValue"] / r["spendUnit"]
            cap = rate_cap(r)
            fixed = rate >= 1
            sub = bool(SUBSCRIPTION.search(r.get("label", "")))
            excluded = spend_excluded(r, card)
            # 전월실적을 다른 영역(예: 국내)에서 채우는 요율 — 같은 금액을 이 영역에도 쓴 경우
            if (r.get("minimumSpend") or 0) > 0 and r.get("minimumSpendArea"):
                result = reward_at_spend(r, r["minimumSpend"])
                if not result:
                    continue
                base_rate = (r.get("minimumSpendAreaRewardUnits") or 0) * r["unitValue"] / r["spendUnit"]
                base = 0 if excluded else r["minimumSpend"] * base_rate
                points = min(base + result["earning"], cap if cap is not None else float("inf"))
                total = r["minimumSpend"] * 2
                benefit = points + result["fee"]
                options.append({"value": benefit / total * 100, "label": r.get("label"), "calculation": "tier-cap",
                                "spend": total, "benefit": benefit, "kind": "rate", "otherArea": r.get("minimumSpendArea")})
                continue
            # 한도 유무와 무관하게 실적 요율은 둘째 달 기준 '실적 + 혜택 결제'로 나눔 (40만·5%·2만 → 80만에 2만 = 2.5%)
            if (r.get("minimumSpend") or 0) > 0 and (
                card.get("rewardModelComplete") or r.get("additionalMonthlyCapValue") is not None or fixed
                or excluded
            ):
                if fixed and cap is None:
                    continue
                fill = float("inf") if cap is None else cap / rate
                spend = cap if fixed else r["minimumSpend"]
                if sub:
                    spend = min(spend, SUBSCRIPTION_SPEND)
                outside = excluded
                if outside and fill != float("inf"):
                    spend = min(fill, SUBSCRIPTION_SPEND if sub else float("inf"))
                    if fixed and not sub:
                        # 자동납부 정액(월 N원을 요율 1로 적은 줄): 청구액을 실적과 같은 금액으로 봄
                        # (14장 '렌탈은 보수적으로', 시나리오와 같은 값 — 2026-12-11 전수검사)
                        spend = r["minimumSpend"]
                result = reward_at_spend(r, spend)
                if not result:
                    continue
                total = r["minimumSpend"] + spend if outside else r["minimumSpend"]
                options.append({"value": result["benefit"] / total * 100, "label": r.get("label"),
                                "calculation": "tier-cap", "spend": total, "benefit": result["benefit"],
                                "kind": "rate", "outside": outside})
                continue
            earning = rate * 100
            waiver = (r.get("feeWaiver")
                      if r.get("feeWaiver", {}).get("verified") and r["feeWaiver"].get("rate") is not None
                      and r["feeWaiver"].get("minimumSpend") is not None
                      and r["feeWaiver"]["minimumSpend"] <= r["minimumSpend"] else None)
            if (r.get("minimumSpend") or 0) > 0 and cap is not None and cap < r["minimumSpend"] * earning / 100:
                continue
            if (r.get("minimumSpend") or 0) == 0 and cap is not None and cap / rate < REFERENCE_SPEND:
                result = reward_at_spend(r, REFERENCE_SPEND)
                if not result:
                    continue
                options.append({"value": result["percentage"], "label": r.get("label"), "calculation": "tier-cap",
                                "spend": REFERENCE_SPEND, "benefit": result["benefit"], "kind": "rate",
                                "referenceSpend": True})
                continue
            value = earning + (waiver.get("rate") or 0 if waiver else 0)
            options.append({"value": value, "label": r.get("label"), "calculation": "unit-rate",
                            "spend": None, "kind": "rate", "waiver": (waiver or {}).get("rate")})
    return options


def best(options):
    return max(options, key=lambda o: o["value"]) if options else None


from model_scope_audit import scope_findings

# --- 검수 -------------------------------------------------------------------------
# A17·A18 (2026-12-12 HJ): 정리본 문구로 찾는 누락 후보
_PAREN = re.compile(r"\([^()]*\)")
_BENEFIT_SPEND_IN = re.compile(r"(할인|혜택|캐시백|적립)[^,;]{0,6}(받은|된|적용)[^,;]{0,25}(포함|인정)")
_FEE = re.compile(r"(해외|외화).{0,12}수수료|수수료.{0,12}(해외|외화)")
_FEE_GIVE = re.compile(r"면제|무료|우대|할인|캐시백|돌려|0원|없음")
_FEE_NOT_PAYMENT = re.compile(r"ATM|인출|현금|송금|환전")


def benefit_spend_included_text(t: dict) -> str | None:
    """정리본 spendBasis·spendExclusions에 '혜택받은 결제도 실적에 포함' 문구가 있으면 그 문구(괄호 안 예외는 뺌)."""
    for raw in [t.get("spendBasis")] + list(t.get("spendExclusions") or []):
        text = _PAREN.sub("", str(raw or ""))
        m = _BENEFIT_SPEND_IN.search(text)
        if m and "제외" not in text:
            return text.strip()[:80]
    return None


def overseas_fee_line(t: dict) -> str | None:
    """정리본 혜택 표에서 해외 결제 수수료를 깎아 주는 줄(ATM·송금·환전 제외)."""
    for b in t.get("benefits") or []:
        head = " ".join(str(b.get(k) or "") for k in ("label", "place"))
        body = head + " " + str(b.get("value") or "") + " " + " ".join(b.get("conditions") or [])
        if _FEE.search(head) and _FEE_GIVE.search(body) and not _FEE_NOT_PAYMENT.search(head):
            return f"{head[:50]} | {b.get('value')}"
    return None


def audit(cards: list[dict], terms: dict, detail: bool):
    term_by_id = {c.get("cardId"): c for c in terms.get("cards", [])}
    findings = {k: [] for k in ("A1", "A2", "A3", "A4", "A5", "A6", "A7", "A8", "A9", "A10", "A11", "A12", "A13", "A14",
                                "A15", "A16", "A17", "A18", "B1", "B2", "C1", "C2")}
    review = load("picking-review.json")
    waiver_known = set(review.get("overseasFeeWaivers", {}).get("cards", {})) | set(
        review.get("overseasFeeWaivers", {}).get("skip", {}))
    stats = {"cards": len(cards), "withPicking": 0, "withRates": 0, "withTerms": 0, "pending": 0}

    for card in cards:
        cid = card["id"]
        rates = card.get("rewardRates") or []
        if rates:
            stats["withRates"] += 1
        options = picking_options(card)
        if options:
            stats["withPicking"] += 1
        if card.get("rewardCoveragePending"):
            stats["pending"] += 1
        if cid in term_by_id:
            stats["withTerms"] += 1

        for key, evidence in scope_findings(card, term_by_id.get(cid, {})):
            findings[key].append({"id": cid, "name": card["name"], "picking": bool(options), **evidence})

        # A1 수수료 면제가 적립률에 더해짐
        for r in rates:
            f = r.get("feeWaiver")
            if not f:
                continue
            option = next((o for o in options if o.get("label") == r.get("label")), None)
            findings["A1"].append({
                "id": cid, "name": card["name"], "rate": r.get("label"),
                "value": round(option["value"], 2) if option else None,
                "waiver": f.get("rate"), "waiverMinimumSpend": f.get("minimumSpend"),
                "rateMinimumSpend": r.get("minimumSpend"),
                "note": "면제 %가 같은 적립률에 더해져 표시" if f.get("rate") and (f.get("minimumSpend") or 0) <= (r.get("minimumSpend") or 0) else "면제 조건 미충족으로 미포함",
            })

        # A2 실적 조건 영역 ≠ 혜택 영역 (minimumSpendArea 로 고치지 않은 것만)
        for r in rates:
            if (r.get("minimumSpend") or 0) <= 0 or r.get("minimumSpendArea"):
                continue
            text = " ".join(filter(None, [(r.get("label") or ""), (r.get("note") or "")[:160]]))
            benefit_area = bool(FOREIGN_AREA.search(text))
            other_area = bool(OTHER_AREA_SPEND.search(text))
            if benefit_area and other_area:
                option = next((o for o in options if o.get("label") == r.get("label")), None)
                findings["A2"].append({
                    "id": cid, "name": card["name"], "rate": r.get("label"),
                    "minimumSpend": r.get("minimumSpend"), "value": round(option["value"], 2) if option else None,
                    "spend": option.get("spend") if option else None,
                    "note": (r.get("note") or "")[:120],
                })

        # A3 5% 초과 (한도 없는 요율은 고쳐야 함)
        for o in options:
            if o["value"] > 5:
                rate = next((r for r in rates if r.get("label") == o.get("label")), None)
                rated_cap = rate_cap(rate) if rate else None
                findings["A3"].append({"id": cid, "name": card["name"], "label": o.get("label"),
                                       "value": round(o["value"], 2), "spend": o.get("spend"),
                                       "kind": o.get("kind"), "cap": rated_cap})

        # A15 건(capScope) 한도 오매핑 — 결제금액 한도·이용금액의 %를 건당 혜택 한도로 적은 줄
        for b in (term_by_id.get(cid) or {}).get("benefits") or []:
            why = cap_scope_mismatch(b)
            if why:
                findings["A15"].append({"id": cid, "name": card["name"], "label": b.get("label"),
                                        "value": b.get("value"), "cap": b.get("cap"),
                                        "limits": b.get("limits"), "why": why})

        # A4 요율 일부만 있고 모델 미완성
        if rates and not card.get("rewardModelComplete") and not card.get("rewardCoveragePending"):
            findings["A4"].append({"id": cid, "name": card["name"], "rates": len(rates),
                                   "picking": round(best(options)["value"], 2) if options else None,
                                   "benefits": len(card.get("benefits") or [])})

        # A5 혜택·실적 표기와 요율 모델 불일치
        benefits = card.get("benefits") or []
        if benefits and rates:
            positive = [b.get("minimumSpend") for b in benefits if (b.get("minimumSpend") or 0) > 0]
            rate_min = [r.get("minimumSpend") or 0 for r in rates]
            if positive and rate_min and min(rate_min) > min(positive):
                findings["A5"].append({"id": cid, "name": card["name"],
                                       "benefitMinSpend": min(positive), "rateMinSpend": min(rate_min),
                                       "rates": len(rates)})
            elif len(rates) == 1 and len([b for b in benefits if b.get("rate")]) > 2:
                findings["A5"].append({"id": cid, "name": card["name"], "benefitMinSpend": min(positive) if positive else 0,
                                       "rateMinSpend": min(rate_min), "rates": 1,
                                       "benefitLines": len([b for b in benefits if b.get("rate")])})

        # A6 exact matching benefit labels only. Candidates are evidence for review, not automatic rate changes.
        terms_row = term_by_id.get(cid, {})
        source_benefits = [*benefits, *(terms_row.get("benefits") or [])]
        def norm_label(v):
            return re.sub(r"[^a-z0-9가-힣]", "", str(v or "").lower())
        for r in rates:
            if not any(o.get("label") == r.get("label") for o in options):
                continue
            rate_label = norm_label(r.get("label"))
            matched = [b for b in source_benefits if rate_label and
                       (rate_label == norm_label(b.get("label") or b.get("title")) or
                        (len(rate_label) >= 5 and norm_label(b.get("title")).startswith(rate_label)))]
            content = " ".join(str(b.get(k) or "") for b in matched
                               for k in ("label", "title", "detail", "place", "value", "limits", "cap", "shared", "conditions"))
            content += " " + str(r.get("note") or "")
            reasons = []
            if r.get("unitValue") == 1 and (re.search(r"(?<![A-Za-z])M\s*포인트", content, re.I) or
                  re.search(r"^M\s*포인트$", str(r.get("rewardUnit") or ""), re.I)):
                reasons.append("M포인트 1:1 원화 환산 여부 확인")
            if rate_cap(r) is None and (any(isinstance(b.get("cap"), (int, float)) or b.get("tiers") or b.get("shared") for b in matched)
                  or re.search(r"(?:월|통합)\s*(?:최대\s*)?[0-9][0-9,.만천백 ]*\s*(?:M포인트|포인트|원).*한도", content, re.I)):
                reasons.append("공식 혜택 쪽 한도와 요율 월 한도 대조")
            if re.search(r"(?:M\s*)?포인트\s*(?:자동\s*)?(?:사용|차감)", content) and not re.search(r"포인트\s*적립", content):
                reasons.append("포인트 사용이 적립으로 들어갔는지 확인")
            if reasons:
                findings["A6"].append({"id": cid, "name": card["name"], "label": r.get("label"),
                                       "note": " / ".join(reasons)})

        # A7 정액·입장형 혜택(Ahn 결정 2026-12-01) — 계산에서 자동으로 뺀 항목. 표에는 남고 '피킹률 제외'로 보임
        dropped = excluded_items(apply_valuations(card))
        if dropped:
            names = []
            for kind, label, why in dropped:
                text = f"{label}({why})"
                if text not in names:
                    names.append(text)
            b = best(options)
            findings["A7"].append({"id": cid, "name": card["name"], "excluded": names,
                                   "picking": round(b["value"], 2) if b else None})

        # A9 '최대 N원' 시나리오가 실적 구간 한도와 어긋남(최고 한도를 최저 구간에 붙임)
        #    tiers가 있는 혜택인데 그 구간 한도보다 큰 금액이 그 구간 실적에 붙으면,
        #    한도÷실적이 없는 피킹률이 됩니다(예: 40만원 2만원 / 100만원 5만원인데 40만원에 5만원).
        if cid in term_by_id:
            tier_caps = {}
            pct_labels = set()
            for tb in term_by_id[cid].get("benefits") or []:
                tl = (tb.get("label") or tb.get("group") or "").strip()
                tiers = [t for t in tb.get("tiers") or []
                         if isinstance(t.get("spend"), (int, float)) and isinstance(t.get("cap"), (int, float))]
                if tl and tiers:
                    tier_caps[tl] = sorted(tiers, key=lambda t: t["spend"])
                    if "%" in str(tb.get("value") or "") and "원" not in str(tb.get("value") or ""):
                        pct_labels.add(tl)
            for s in card.get("pickingScenarios") or []:
                if s.get("pickingExclude"):
                    continue
                scope = (s.get("benefitScope") or "").strip()
                # A16 비율(%) 줄의 구간 한도를 '월 최대 혜택' 시나리오로 만든 것 — 요율로 못 채우는 한도를 실적에 붙임
                if scope in pct_labels and RATE_TIER_SCENARIO in " ".join(s.get("assumptions") or []):
                    findings["A16"].append({"id": cid, "name": card["name"], "label": s.get("label")})
                tiers = tier_caps.get(scope)
                spend = s.get("minimumEligibleSpend") or s.get("monthlySpend") or 0
                amount = s.get("monthlyBenefit")
                if tiers and isinstance(amount, (int, float)) and spend:
                    reached = [t for t in tiers if t["spend"] <= spend]
                    cap_at = int(max(reached, key=lambda t: t["spend"])["cap"]) if reached else 0
                    if cap_at and int(amount) > cap_at:
                        findings["A9"].append({"id": cid, "name": card["name"], "label": s.get("label"),
                                               "spend": spend, "amount": amount, "tierCap": cap_at})

        # A8 라벨은 일반 업종인데 정리본 적용처가 정액·입장형 — 계산에 남아 있으면 누락
        if cid in term_by_id and options:
            flat_labels = {}
            for tb in term_by_id[cid].get("benefits") or []:
                tl = (tb.get("label") or tb.get("group") or "").strip()
                place = str(tb.get("place") or "").strip()
                if tl and place and not picking_exclusion(tl):
                    flat_labels.setdefault(tl, []).append((place, flat_place(place)))
            counted = [r.get("label") or "" for r in card.get("rewardRates") or [] if not rate_out(r)]
            counted += [r.get("label") or "" for p in card.get("spendingPlans") or []
                        for r in p.get("rules") or [] if not rule_out(r)]
            hits = []
            for tl, places in flat_labels.items():
                if not all(flat for _, flat in places):  # 같은 라벨에 일반 업종 적용처가 섞이면 판정 불가
                    continue
                for label in counted:
                    if (label == tl or label.startswith(tl + " ")) and label not in hits:
                        hits.append(label)
                        findings["A8"].append({"id": cid, "name": card["name"], "label": label,
                                               "place": places[0][0][:60]})
            # 정리본이 쿠폰형 할인(e쿠폰 등)·현장할인형이라고 적은 줄이 계산에 남음 (Ahn 결정 2026-12-01 17:01)
            #   → tools/data/coupon_onsite.py 로 picking-review.json termsExclusions 를 다시 만듭니다.
            forms = {}
            for tb in term_by_id[cid].get("benefits") or []:
                tl = (tb.get("label") or tb.get("group") or "").strip()
                if tl:
                    forms.setdefault(tl, set()).add(terms_coupon_onsite(tb)[0])
            live = counted + [s.get("benefitScope") or s.get("label") or "" for s in card.get("pickingScenarios") or []
                              if not scenario_out(s) and picking(without_flat_parts(s)) is not None]
            live += [p.get("label") or "" for s in card.get("pickingScenarios") or [] if not scenario_out(s) and picking(without_flat_parts(s)) is not None
                     for p in s.get("components") or [] if not component_out(p)]
            for tl, kinds in forms.items():
                if None in kinds:  # 같은 이름에 일반 줄이 섞이면 판정 불가(리포트의 애매한 사례)
                    continue
                for label in live:
                    if same_benefit(label, tl) and label not in hits:
                        hits.append(label)
                        findings["A8"].append({"id": cid, "name": card["name"], "label": label,
                                               "place": f"정리본 {next(iter(kinds))}"})
        # A10 가맹점·브랜드 공통 제휴 적립(예: BC TOP가맹점 최대 10% TOP포인트)이 혜택·피킹률에 남음
        #     카드 상품이 아니라 가맹점이 회원 전체에게 주는 안내라 넣으면 카드가 10%짜리로 보입니다.
        partner_rx = re.compile(r"TOP\s*가맹점|가맹점\s*공통\s*적립")
        for b in benefits:
            text = " ".join(str(b.get(k) or "") for k in ("title", "category", "detail", "cap"))
            if partner_rx.search(text):
                findings["A10"].append({"id": cid, "name": card["name"], "kind": "benefit",
                                        "label": (b.get("title") or b.get("category") or "")[:40]})
                break
        for r in rates:
            text = " ".join(str(r.get(k) or "") for k in ("label", "note"))
            unit = r.get("spendUnit") or 0
            rate_pct = (r.get("rewardUnits") or 0) * (r.get("unitValue") or 1) / unit * 100 if unit else 0
            # 카드 고유 '전 가맹점 0.1~0.4% TOP포인트'는 남기고, 가맹점 공통 5% 이상만 적발
            label_partner = bool(re.match(r"^TOP\s*포인트", (r.get("label") or ""))) and rate_pct >= 5
            if partner_rx.search(text) or label_partner:
                findings["A10"].append({"id": cid, "name": card["name"], "kind": "rate",
                                        "label": (r.get("label") or "")[:40], "rate": round(rate_pct, 2)})

        # A11 연 1~2회만 제공하는 부가 혜택이 월간 피킹률 계산에 남음 (Ahn 결정 2026-12-01)
        #     계산에 실제로 쓰이는 요율·배분 규칙·시나리오를 보고, 같은 이름의 정리본 혜택 줄에
        #     '연 1회'·'년 2회'·'연 1~2회' 같은 횟수가 적혀 있으면(적용처에만 적힌 경우 포함) 같이 잡습니다.
        counted = []
        for r in rates:
            if r.get("verified") and not rate_out(r):
                counted.append(("rate", r.get("label") or "", r.get("note") or ""))
        for p in card.get("spendingPlans") or []:
            for r in p.get("rules") or []:
                if not rule_out(r):
                    counted.append(("plan", r.get("label") or "", r.get("note") or ""))
        for s in card.get("pickingScenarios") or []:
            if scenario_out(s):
                continue
            parts = " ".join(str(p.get("label") or "") for p in s.get("components") or [])
            counted.append(("scenario", s.get("label") or "", parts + " " + str(s.get("benefitScope") or "")))
        annual_rows = []
        for tb in (term_by_id.get(cid, {}).get("benefits") or []):
            tl = (tb.get("label") or tb.get("group") or "").strip()
            text = " ".join(str(tb.get(k) or "") for k in ("label", "place", "value", "limits", "conditions", "cap"))
            found = ANNUAL_ONLY.search(text)
            if tl and found:
                annual_rows.append((tl, found.group(0)))
        for kind, label, note in counted:
            found = ANNUAL_ONLY.search(label + " " + note)
            why = found.group(0) if found else None
            if not why:
                for tl, expr in annual_rows:
                    if label and (label == tl or label.startswith(tl + " ")):
                        why = f"정리본 {tl} — {expr}"
                        break
            if why:
                findings["A11"].append({"id": cid, "name": card["name"], "kind": kind,
                                        "label": label[:40], "evidence": why})

        # A17 정리본은 '혜택받은 결제도 실적 포함'인데 둘째 달 기준(혜택분 실적 제외)으로 계산 중
        t = term_by_id.get(cid)
        if t and card.get("benefitSpendExcluded", True) and benefit_spend_included_text(t):
            findings["A17"].append({"id": cid, "name": card["name"], "evidence": benefit_spend_included_text(t)})

        # A18 정리본에 해외 결제 수수료 면제 줄이 있는데 overseasFeeWaivers(넣음·skip)에 없음
        if t and cid not in waiver_known:
            line = overseas_fee_line(t)
            if line:
                findings["A18"].append({"id": cid, "name": card["name"], "line": line})

        # B1 정리본은 있는데 요율 모델 없음
        if cid in term_by_id and not options:
            t = term_by_id[cid]
            findings["B1"].append({"id": cid, "name": card["name"], "issuer": card.get("issuer"),
                                   "termBenefits": len(t.get("benefits") or []),
                                   "minimumSpend": t.get("minimumSpend"), "rates": len(rates),
                                   "pending": bool(card.get("rewardCoveragePending")),
                                   "benefits": len(benefits)})

        # B2 정리본 혜택 표가 더 자세함
        if cid in term_by_id:
            t = term_by_id[cid]
            tb = len(t.get("benefits") or [])
            if tb and len(benefits) and tb > len(benefits) * 1.5:
                findings["B2"].append({"id": cid, "name": card["name"], "cardBenefits": len(benefits),
                                       "termBenefits": tb})

        # C1 혜택 줄이 추상 문구만 있음 (제목 또는 첫 줄이 '선택 옵션 대상 업종'·'… 자세히보기')
        for b in benefits:
            title = (b.get("title") or "").strip()
            first = re.split(r"\s*/\s*|\n", (b.get("detail") or "").strip())[0].strip()
            if abstract_only(title) or abstract_only(first):
                findings["C1"].append({"id": cid, "name": card["name"], "title": title or first,
                                       "detail": (b.get("detail") or "")[:60]})
                break

        # C2 혜택 인정인데 전월실적이 ? — 카드 값이 0인 무실적 카드는 화면 규칙(spendFreeCard)이 ✓로 채우므로 뺌
        pe = card.get("paymentEligibility") or {}
        unknown = [k for k in ELIGIBILITY_KEYS
                   if (pe.get(k) or {}).get("benefit") == "allowed" and (pe.get(k) or {}).get("spend") == "unknown"]
        if unknown and not (card.get("minimumSpend") == 0 and not spends_positive(card)):
            findings["C2"].append({"id": cid, "name": card["name"], "items": unknown,
                                   "minimumSpend": card.get("minimumSpend"),
                                   "무실적": not spends_positive(card)})
    return findings, stats


def summarize(findings, stats, detail: bool) -> str:
    lines = []
    lines.append("# Mr. Cards 피킹률·혜택 전수 검사")
    lines.append("")
    lines.append("> `python3 tools/data/picking_audit.py --md docs/picking-audit.md`가 만든 검사 결과입니다. 손으로 고치지 말고 다시 생성하세요.")
    lines.append("> 화면과 같은 순서(`catalog-snapshot.json` → `verified-card-rules.json.gz` → `terms-rules.json.gz` → `picking-review.json`)로 계산하고, `pickingOptions()`(lib/catalog-model.ts)를 그대로 옮겨 쓴 사본입니다.")
    lines.append("")
    lines.append(f"- 검사일 {datetime.now(KST).strftime('%Y-%m-%d %H:%M')} · "
                 f"카드 {stats['cards']:,}장 · 요율 모델 있음 {stats['withRates']:,}장 · "
                 f"피킹률 계산됨 {stats['withPicking']:,}장 · 상품설명서 정리본 {stats['withTerms']:,}장 · "
                 f"요율 확인 대기(rewardCoveragePending) {stats['pending']:,}장")
    titles = {
        "A1": "A1 수수료 면제를 요율에 더한 카드(가정과 원문 확인)",
        "A2": "A2 전월실적 조건 영역과 혜택 영역이 다른 카드",
        "A3": "A3 피킹률 5% 초과(한도·근거 확인)",
        "A4": "A4 요율 일부만 있고 모델 완성 표시가 없는 카드",
        "A5": "A5 (참고) 혜택별 실적이 달라 요율 모델이 일부 영역만 덮는 카드",
        "A6": "A6 (검토 후보) 적립 한도 누락·M포인트 환산·포인트 사용 오인",
        "A7": "A7 (자동 제외) 정액·입장형 혜택을 피킹률에서 뺀 카드 — 외식 지정 브랜드·영화관·입장형·쿠폰형 정액·연 n회",
        "A8": "A8 정리본 적용처가 정액·입장형이거나 쿠폰형·현장할인형인데 계산에 남은 혜택(pickingExclude 누락)",
        "A9": "A9 '최대 N원' 시나리오가 실적 구간 한도와 어긋남(최고 한도를 최저 구간에 붙임)",
        "A10": "A10 가맹점·브랜드 공통 제휴 적립(BC TOP가맹점 등)이 혜택·피킹률에 남음",
        "A11": "A11 연 1~2회만 제공하는 부가 혜택이 월간 피킹률 계산에 남음(0건 유지)",
        "A12": "A12 실적기간·조건부 연동·독립 한도 원문 재검수 후보",
        "A13": "A13 모델 실적보다 높은 혜택별 실적 조건 후보",
        "A14": "A14 동일 한도 혜택 간 모델 그룹 누락 후보",
        "A15": "A15 건(capScope '건') 한도 오매핑 — 결제금액 한도·이용금액의 % 한도를 건당 혜택 한도로 적음(0건 유지)",
        "A16": "A16 비율(%) 줄의 구간 한도로 만든 '월 N원' 시나리오(요율로 못 채우는 한도를 실적에 붙임 — 0건 유지)",
        "A17": "A17 정리본은 '혜택받은 결제도 실적 포함'인데 혜택분을 실적에서 빼고 계산 중(benefitSpendIncluded 누락 — 0건 유지)",
        "A18": "A18 정리본에 해외 결제 수수료 면제가 있는데 overseasFeeWaivers(넣음·skip)에 없음(0건 유지)",
        "B1": "B1 상품설명서 정리본은 있는데 피킹률이 비는 카드",
        "B2": "B2 정리본 혜택 표가 카드 DB보다 자세한 카드",
        "C1": "C1 혜택 줄이 추상 문구만 있는 카드(대상 업종·가맹점 없음)",
        "C2": "C2 혜택은 인정인데 전월실적이 ?로 남은 칸",
    }
    for key in titles:
        items = findings[key]
        lines.append("")
        lines.append(f"## {titles[key]} — {len(items)}건")
        if not items:
            lines.append("")
            lines.append("없음.")
            continue
        lines.append("")
        if detail:
            lines.append("| 카드 | id | 내용 |")
            lines.append("|---|---|---|")
            for it in items:
                rest = {k: v for k, v in it.items() if k not in ("id", "name")}
                lines.append(f"| {it['name']} | `{it['id']}` | {json.dumps(rest, ensure_ascii=False)} |")
        else:
            for it in items[:60]:
                rest = {k: v for k, v in it.items() if k not in ("id", "name")}
                lines.append(f"- {it['name']} (`{it['id']}`) {json.dumps(rest, ensure_ascii=False)}")
            if len(items) > 60:
                lines.append(f"- … 외 {len(items) - 60}건 (--detail 로 전체 표)")
    return "\n".join(lines) + "\n"


def main() -> int:
    ap = argparse.ArgumentParser(description="Mr. Cards 피킹률·혜택 전수 검수")
    ap.add_argument("--md", help="결과를 마크다운 파일로 저장")
    ap.add_argument("--card", help="이 카드 하나만 계산 결과를 보여 줌")
    ap.add_argument("--detail", action="store_true", help="문제 목록을 표로 전부 출력")
    args = ap.parse_args()

    cards = apply_verified_rules(load("catalog-snapshot.json")["cards"])
    try:
        terms = load("card-terms.json")
    except FileNotFoundError:
        terms = {"cards": []}  # 배포 때 inbox.py merge가 만드는 파일(저장소에 없음)

    if args.card:
        card = next((c for c in cards if c["id"] == args.card), None)
        if not card:
            print(f"카드 없음: {args.card}", file=sys.stderr)
            return 2
        print(json.dumps({"id": card["id"], "name": card["name"],
                          "rewardModelComplete": card.get("rewardModelComplete"),
                          "rewardCoveragePending": card.get("rewardCoveragePending"),
                          "rates": card.get("rewardRates"), "options": picking_options(card)},
                         ensure_ascii=False, indent=1))
        return 0

    findings, stats = audit(cards, terms, args.detail)
    report = summarize(findings, stats, args.detail)
    if args.md:
        Path(args.md).write_text(report, encoding="utf-8")
        print(f"{args.md} 저장 · 카드 {stats['cards']:,}장 · 피킹률 {stats['withPicking']:,}장")
    else:
        print(report)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())