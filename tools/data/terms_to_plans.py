#!/usr/bin/env python3
"""상품설명서 정리본 → 피킹률 배분 계획(spendingPlans) 자동 생성 (Mr. Cards).

`terms_to_rules.py`는 혜택 줄이 `12%` 하나뿐인 단순한 카드만 요율 모델로 옮깁니다.
이 스크립트는 나머지 — 한도(월·구간·통합)·건당 조건·정액 혜택이 섞인 카드 — 를
**상품설명서 혜택 표를 그대로 배분 계획으로** 옮깁니다. 화면의 계산기는 이미
`spendingPlans`(예산을 혜택 영역에 배분해 한도를 채우는 계획)를 지원하므로,
손으로 만든 계획과 같은 모양으로 넣으면 `pickingOptions()`가 그대로 계산합니다.

    python3 tools/data/inbox.py merge                 # card-terms.json 만들기(배포와 같은 동작)
    python3 tools/data/terms_to_plans.py --dry-run    # 몇 장·어떤 값인지 미리보기
    python3 tools/data/terms_to_plans.py              # paymorevent/data/terms-plans.json.gz 갱신

만드는 방법
  · 카드 전체 전월실적(카드 DB minimumSpend)과 혜택 표의 실적 구간(tiers)마다 계획 하나.
    `minimumSpend`·`budget` = 그 구간 금액, 라벨 `전월 N만원 · 혜택 영역 한도 배분`.
  · 혜택 줄마다 규칙 하나: 적용 비율(ratePercent), 월 한도(monthlyCap), 통합 한도 그룹(groupIds),
    건당 최소 결제×횟수(maxSpend). 정액 혜택(N원)은 안내된 최소 결제금액으로 나눠 비율로 바꿉니다
    (`15.3` 규칙: 실제 결제금액이 크면 할인율은 낮아진다는 note를 남김).
  · 통합 한도(`shared`)는 같은 이름끼리 한 그룹으로 묶고, 그 그룹의 한도는 줄마다 적힌
    한도 중 가장 작은 값(없으면 구간 한도)을 씁니다 — 영역별로 더하지 않습니다.
  · 한도가 어디에도 없는 5% 초과 줄, 마일리지·리터당·`최대 N원`·범위 표기는 옮기지 않고
    `rewardCoverageNote`에 무엇을 왜 뺐는지 적습니다.

안전장치
  · 혜택 줄이 전부 비금전(무료·제공·면제)인 카드는 만들지 않습니다.
  · 계산 결과가 20%를 넘거나, 규칙이 하나도 안 남으면 그 카드는 만들지 않습니다(검수 목록에 남김).
  · 이미 손으로 검수한 계획(`spendingPlans[].verified`)이 있는 카드는 건드리지 않습니다.
"""
from __future__ import annotations

import argparse
import gzip
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "paymorevent" / "data"

sys.path.insert(0, str(Path(__file__).resolve().parent))
from picking_audit import (RECURRING, apply_verified_rules, best, flat_place, picking_exclusion,  # noqa: E402
                           picking_options, terms_coupon_onsite, usage_limit_amount)
from terms_to_rules import load_terms, same_card  # noqa: E402
from qualification_period import auto_review_reason, explicit_shared_cap  # noqa: E402

MONEY_TYPES = {"할인", "적립", "캐시백"}
SUBSCRIPTION_RX = re.compile(r"넷플릭스|유튜브|티빙|왜치|디즈니|왓챠|멜론|FLO|스트리밍|(?<![A-Z])OTT(?![A-Z])|구독|정기결제", re.I)
PCT = re.compile(r"(?:최대\s*)?(\d+(?:\.\d+)?)\s*%")
RANGE_PCT = re.compile(r"(\d+(?:\.\d+)?)\s*%\s*[~∼-]\s*(\d+(?:\.\d+)?)\s*%|(\d+(?:\.\d+)?)\s*[~∼-]\s*(\d+(?:\.\d+)?)\s*%")
PER_UNIT = re.compile(r"(?:원|리터|L|ℓ)\s*당")
MILE = re.compile(r"마일|M\s*IL|air\s*mile", re.I)
# 주유 '리터당 N원'은 휘발유 리터당 2,000원으로 가정해 비율로 바꿉니다(2026-12-11 HJ 결정, data-update.md 14장).
# 숫자가 하나인 원·하나머니 표기만 옮깁니다. '최대 N원'·'N~M원'·유종별 다른 금액·포인트(가치 미확인)는 예전처럼 뺍니다.
FUEL_PRICE_PER_LITER = 2000
PER_LITER = re.compile(r"^(?:휘발유\s*)?(?:리터|L|ℓ)\s*당\s*(?:휘발유\s*)?([\d,]+)\s*(?:원|하나머니)\s*(?:할인|적립|캐시백|청구할인)?$")
LITER_LIMIT = re.compile(r"(?:월|1개월)\s*(?:최대\s*)?([\d,]+)\s*(?:리터|L|ℓ)(?![가-힣]*당)")
# 항공 마일리지는 1마일의 원 가치를 정해 비율로 바꿉니다(2026-12-11 HJ 결정, data-update.md 14장).
# 대한항공 스카이패스 1마일 = 20원, 아시아나클럽 1마일 = 15원(HJ). 그 밖의 항공사 마일은 HJ 지시로 널리 인용되는
# 평가값의 가운데 값을 씁니다: 싱가포르항공 크리스플라이어 1마일 = 18원(One Mile at a Time 2026-09: 크리스플라이어·
# 스카이패스 모두 1.3센트 → 20원, AwardWallet 2026-04: 2.58센트 vs 스카이패스 2.86센트 → 18원, 낮은 쪽 18원).
# 항공사를 알 수 없는 줄은 예전처럼 뺍니다.
# 아시아나 제휴카드는 2026-12-17 결제(이용)분부터 아시아나 마일 대신 대한항공 스카이패스로 1:0.82 적립됩니다
# (아시아나항공 2026-11-20 안내, KB국민카드 2026-12-15 약관 개정 안내). 그래서 카드에 적힌 '아시아나 1마일'은
# 스카이패스 0.82마일 = 0.82 × 20원 = 16.4원으로 계산합니다(옛 아시아나 1마일 15원은 12-16 결제분까지).
ASIANA_TO_SKYPASS = 0.82
SKYPASS_WON = 20
MILE_WON = {"대한항공 스카이패스": SKYPASS_WON, "아시아나클럽": round(SKYPASS_WON * ASIANA_TO_SKYPASS, 2),
            "싱가포르항공 크리스플라이어": 18}
ASIANA_NOTE = f"2026-12-17 결제분부터 스카이패스 {ASIANA_TO_SKYPASS}마일 × {SKYPASS_WON}원"
KRISFLYER = re.compile(r"크리스\s*플라이어|KRIS\s*FLYER", re.I)
SKYPASS = re.compile(r"스카이패스|SKY\s*PASS|대한항공", re.I)
ASIANA = re.compile(r"아시아나|ASIANA", re.I)
SKY_PROGRAM = re.compile(r"스카이패스|SKY\s*PASS|대한항공\s*마일|대한항공\s*[\d,.]+\s*천?\s*원\s*당", re.I)
MILE_CHOICE = re.compile(r"또는|중\s*(?:발급\s*시\s*)?선택|택\s*1|선택", re.I)
ASIANA_PROGRAM = re.compile(r"아시아나\s*(?:클럽|마일)|ASIANA\s*CLUB|아시아나\s*[\d,.]+\s*천?\s*원\s*당", re.I)
MILE_PER = re.compile(r"^([\d,.]+)\s*(천|만|백만)?\s*원\s*당\s*(?:대한항공|스카이패스|SKYPASS|아시아나)?\s*([\d.]+)\s*마일(?:리지)?(?:\s*적립)?$", re.I)
# 별도 신청하고 이용료를 내는 부가 적립 서비스(예: 크리스플라이어 '부스터마일즈' 이용금액의 1% 이용료)는
# 기본 혜택이 아니라서 계획에 옮기지 않습니다(2026-12-11).
PAID_ADDON = re.compile(r"서비스\s*이용료|이용료\s*(?:청구|부과|납부)|유료\s*(?:부가\s*)?서비스")
# 항공 마일리지 적립 결제는 원문 실적 제외 목록에 적립·마일리지가 적혀 있을 때만 전월실적에서 뺍니다(2026-12-11 HJ).
# '할인 받은 금액' 제외는 할인 혜택에만 해당합니다.
MILE_SPEND_EXCLUDED = re.compile(r"적립|마일")
MILE_AMOUNT = re.compile(r"([\d,.]+)\s*(천|만)?\s*마일(?:리지)?")
# 값 칸에 마일 수만 있고(`1마일`·`1.5마일`) 기준 금액은 같은 줄의 적용처·조건에 적힌 경우
# (`1,000원당 스카이패스 1마일리지`, `대한항공 1,500원당·아시아나 1천원당`, `국내외 가맹점 (1,000원당)`) — 2026-12-11
MILE_BARE = re.compile(r"^([\d.]+)\s*마일(?:리지)?$")
PER_WON = re.compile(r"([\d,.]+)\s*(천|만)?\s*원\s*당")
# 원 가치가 같은 줄에 적힌 자체 마일·포인트(`1,500원당 1.6 Mile` + `1 HANA Mile = 11원`) — 2026-12-11
STATED_PER = re.compile(r"^([\d,.]+)\s*(천|만)?\s*원\s*당\s*([\d.]+)\s*(?:HANA\s*)?(Mile|마일)$", re.I)
STATED_WON = re.compile(r"1\s*(?:HANA\s*)?(?:Mile|마일)\s*=\s*([\d.]+)\s*원", re.I)
# 한도의 '7만 5천 마일'·'7천 5백 마일'을 한 숫자로 읽습니다(MILE_AMOUNT가 '5천 마일'만 읽지 않게)
MILE_COMPOUND = re.compile(r"(\d+)\s*만\s*(\d+)\s*천(?=\s*(?:HANA\s*)?(?:마일|Mile))|(\d+)\s*천\s*(\d+)\s*백(?=\s*(?:HANA\s*)?(?:마일|Mile))", re.I)
UNIT = {None: 1, "": 1, "천": 1000, "만": 10000, "백만": 1000000}
MAX_ONLY = re.compile(r"^최대\s*[\d,.]+\s*(?:만)?\s*원$")
WON = re.compile(r"^([\d,]+(?:\.\d+)?)\s*(만)?\s*원$")
WON_UPTO = re.compile(r"최대\s*([\d,]+(?:\.\d+)?)\s*(만)?\s*원")
LIMIT_WON = re.compile(r"(?:한도|까지)[^0-9]{0,10}([\d,]+(?:\.\d+)?)\s*(만|천)?\s*원|(?:월|연)\s*(?:최대\s*)?([\d,]+(?:\.\d+)?)\s*(만|천)?\s*원(?!\s*이상)")
# 연 1~2회·연 n회만 제공하는 혜택 (Ahn 결정 2026-12-01). '연 1회'·'년 2회'·'매년 1회'·'연간 2회'·
# '연 1~2회'처럼 같은 뜻의 표기를 모두 봅니다. 정리본마다 limits·conditions·place 중 아무 데나 적힙니다.
ANNUAL_TIMES = re.compile(r"(?:연|년|매년|연간|1년)\s*(?:최대\s*)?\d+\s*(?:[~∼-]\s*\d+\s*)?회")
# '택1'은 조건 칸에 있을 때만 고르는 혜택입니다(적용처의 '(온라인 또는 오프라인 택1)'은 채널 선택).
ANNUAL_OR_CHOICE = re.compile(r"택\s*1|택일|중\s*택")
# '할인금액 연 100만원 한도'처럼 월 한도 없이 연간 금액 한도만 적힌 줄은 월 한도로 읽지 않습니다(2026-12-11,
# CLUB1카드 200 기내면세점 10%가 '월 100만원 한도'로 읽혀 10%로 올라감). capScope 연과 같이 월 혜택에서 뺍니다.
ANNUAL_WON = re.compile(r"(?:연|연간|년|매년)\s*(?:최대\s*)?[\d,.]+\s*(?:만|천)?\s*원(?!\s*(?:이상|초과|미만|당))|(?:연|연간)\s*한도\s*[\d,.]+\s*(?:만|천)?\s*원")
MONTH_WON = re.compile(r"월\s*(?:최대\s*|한도\s*)?[\d,.]+\s*(?:만|천)?\s*원")
# 법인카드에만 걸리는 한도('적립한도 없음(법인 연 6만 마일)')는 개인 카드 계산에 쓰지 않습니다(2026-12-11).
CORPORATE = re.compile(r"\(\s*법인[^)]*\)|법인\s*(?:카드\s*)?(?:연|월)?\s*[\d,.]+\s*(?:만|천)?\s*(?:마일(?:리지)?|원|회)")
# 가족카드 회원만 받는 혜택은 본인 카드 계산에서 뺍니다(2026-12-11, CLUB1카드 200 '백화점(가족카드)' 10%).
FAMILY_ONLY = re.compile(r"가족\s*카드\s*(?:회원\s*)?(?:만|전용)|\(\s*가족\s*카드\s*\)")
# '1회 이용금액 2만원 한도'는 할인액 한도가 아니라 한 번에 쓸 수 있는 결제금액 한도입니다.
# 10% × 2만원 = 건당 2,000원, 월 2회면 4,000원 — 2만원을 할인 한도로 쓰면 네 배로 부풀려집니다
# (2026-12-01 Ahn 지적, AK IBK 체크카드).
# 정리본에 실적·한도를 옮기지 않고 '상품설명서 기준'으로만 적은 줄 — 무실적·무한도로 읽으면 안 됩니다.
UNSTATED_TERMS = re.compile(r"상품설명서\s*(?:기준|참조|확인)|세부\s*(?:조건|한도)\s*(?:은|는)?\s*상품설명서")
VISIT_SPEND = re.compile(r"1회\s*(?:이용금액|결제금액|승인금액|이용|결제|승인)?\s*([\d,]+(?:\.\d+)?)\s*(만|천)?\s*원\s*(?:한도|까지)")
# '월 20만원 이용금액까지 할인' — 이 금액은 할인액이 아니라 혜택을 받을 수 있는 결제금액 한도입니다.
PER_POINT = re.compile(r"([\d,]+)\s*(만|천)?\s*원\s*당\s*([\d,.]+)\s*(?:하나머니|포인트리|마이신한포인트|포인트|P|점)")
# 'N원당 M원·하나머니·포인트'(적립 단위 표기)는 1원짜리 포인트로 확인된 것만 비율로 바꿉니다(2026-12-11, data-update.md 14장).
# 포인트 1점의 원 가치는 ① 같은 줄이나 같은 카드 원문의 '10P=10원'·'1포인트=1원' ② 카드사가 1점 1원으로 정한
# 하나머니·포인트리·마이신한포인트·L.POINT 이름(다른 적립 프로그램 이름이 같은 카드에 없을 때)으로만 정합니다.
# 1원이 아닌 비율이거나 근거가 없는 포인트(본보이·힐튼·블루멤버스·M포인트 등)는 예전처럼 옮기지 않습니다.
UNIT_VALUE = re.compile(r"^([\d,]+)\s*(만|천)?\s*원\s*당\s*([\d,.]+)\s*(만|천)?\s*"
                        r"(원|하나머니|머니|포인트리|마이신한포인트|포인트|P|점)?\s*(?:적립|할인|청구할인|캐시백)?$")
LITER_POINT = re.compile(r"^(?:휘발유\s*)?(?:리터|L|ℓ)\s*당\s*([\d,]+)\s*(포인트리|마이신한포인트|포인트|P|점)\s*(?:적립)?$")
POINT_STATED = re.compile(r"([\d,]+)\s*(?:P|포인트|점)\s*=\s*([\d,]+)\s*원")
ONE_WON_POINT = re.compile(r"하나머니|포인트리|마이신한포인트|L\.?\s*POINT|엘포인트", re.I)
OTHER_POINT = re.compile(r"본보이|Bonvoy|메리어트|힐튼|Hilton|아코르|블루멤버스|M\s*포인트|J\s*포인트|CJ\s*ONE|GS&POINT|해피포인트|"
                         r"Membership\s*Rewards|MR\b|별\s*\d|스타벅스\s*별|UniMile|마일", re.I)
SPEND_LIMIT = re.compile(r"([\d,]+(?:\.\d+)?)\s*(만|천)?\s*원\s*(?:이용|사용|결제|승인)\s*(?:금액|분)?\s*까지")
MIN_PAY = re.compile(r"(?:건당|건별|1회|건)\s*([\d,]+(?:\.\d+)?)\s*(만)?\s*원\s*이상")
MIN_PAY2 = re.compile(r"([\d,]+(?:\.\d+)?)\s*(만)?\s*원\s*이상")
# 전월실적 조건('전월 이용금액 50만원 이상') — 건당 최소 결제로 읽지 않음 (2026-12-01 15:47 점검)
PRIOR_SPEND = re.compile(r"(?:전월|직전\s*월)\s*(?:이용\s*(?:금액|실적)|실적|이용액|이용)?\s*([\d,]+(?:\.\d+)?)\s*(만)?\s*원\s*이상")
PRIOR_SPEND_BEFORE = re.compile(r"(?:전월|직전\s*월|분기|실적)\s*(?:이용\s*(?:금액|실적)|실적|이용액|이용)?\s*$")
RECURRING_BILL = re.compile(r"요금|이용료|보안\s*서비스|결제\s*계좌|할부\s*유지")
# 원문의 최소 청구액(예: '렌탈료 3만원 이상 자동이체 시') — 할인 대상 결제 금액(benefitSpend)으로 씀 (2026-12-01 08:38)
MIN_BILL = re.compile(r"(?:청구|납부|요금|렌탈료|자동\s*이체)\s*(?:금액|액)?\s*([\d,]+(?:\.\d+)?)\s*(만|천)?\s*원\s*이상")
MONTH_TIMES = re.compile(r"(?:월|1개월)\s*(\d+)\s*회")
TIMES = re.compile(r"(?:월|1개월)\s*(\d+)\s*회|(\d+)\s*회")
# 월 제공 횟수 제한('월 2회'). '월 1회 변경'처럼 선택을 바꾸는 횟수는 제공 횟수가 아닙니다.
MONTH_LIMIT = re.compile(r"(?<!전)(?:월|1개월)\s*(?:최대\s*)?(\d+)\s*회(?!\s*(?:변경|선택|이상))")
# '월 3회·이용금액 조건 없음'처럼 금액 제한이 없다고 적힌 줄은 횟수만으로 한도를 만들지 않습니다.
# 한도 칸의 금액. '1회 10만원 한도'·'건당 2만원'처럼 한 번 결제 상한은 월 한도가 아니라서 뺍니다.
AMOUNT_IN_LIMIT = re.compile(r"(?<![회당]\s)(?<![회당\d,.])[\d,]+(?:\.\d+)?\s*(?:만|천)?\s*원(?!\s*(?:이상|초과|당|미만))")
# '월 할인대상 300만원까지'·'월 이용금액 1억원까지' — 혜택을 받는 결제금액 한도(할인액 아님)
TARGET_SPEND = re.compile(r"(?:이용금액|할인\s*대상|적립\s*대상|캐시백\s*대상)\s*(?:월\s*)?([\d,]+(?:\.\d+)?)\s*(억|만|천)?\s*원\s*까지")
NO_AMOUNT_LIMIT = re.compile(r"이용금액[^,]{0,12}(?:조건|제한)\s*없|한도[^,]{0,6}없|금액\s*제한\s*없|제한\s*없음|무제한")
# 한 번에 혜택을 받는 결제금액 상한('건당 10만원', '1회 1만원 한도'). '건당 2만원 이상'은 최소 결제라 아님.
PER_TX_SPEND = re.compile(r"(?:건당|건별|1회)\s*(?:이용금액|결제금액|승인금액|이용|결제|승인)?\s*([\d,]+(?:\.\d+)?)\s*(만|천)?\s*원(?!\s*(?:이상|초과))")


def to_won(number: str, man: str | None) -> int:
    value = float(number.replace(",", ""))
    if man:
        value *= 10000
    return int(round(value))


def proof_text(benefit: dict) -> str:
    """횟수·한도 조건이 적힌 칸. 정리본마다 limits·conditions·place 중 아무 데나 적힙니다."""
    return " ".join(str(benefit.get(k) or "") for k in ("limits", "conditions", "place", "label"))


# 건당 한도는 한 번만 받는 한도가 아닙니다(2026-12-11 HJ 결정): 전월실적 안에서 결제를 나눠 여러 번 받는다고 보고,
# 월 n회가 있으면 '건당 한도 × n', 1일 n회만 있으면 '× n × 30일', 월 금액 한도가 있으면 그 금액까지, 둘 다 없으면 한도 없이 계산합니다.
DAY_LIMIT = re.compile(r"(?:1일|일)\s*(?:최대\s*)?(\d+)\s*회")
MONTH_AMOUNT = re.compile(r"월\s*(?:최대|한도|통합|합산)?\s*(?:할인|적립|캐시백)?\s*(?:한도)?\s*([\d,]+(?:\.\d+)?)\s*(만|천)?\s*원(?!\s*(?:이상|미만|초과|이용|사용|결제|승인|까지\s*(?:이용|결제|사용)))")


def repeat_tx_cap(benefit: dict, per_tx: int) -> tuple[int | None, str, int | None]:
    """건당 혜택 한도(per_tx)를 한 달 한도로: (월 한도 또는 None, note, 한 달 받는 횟수 또는 None)."""
    text = " ".join(str(benefit.get(k) or "") for k in ("limits", "conditions"))
    month = MONTH_LIMIT.search(text)
    times = int(month.group(1)) if month else None
    note = ""
    if times is None:
        day = DAY_LIMIT.search(text)
        if day and ANNUAL_TIMES.search(text) is None:
            times = int(day.group(1)) * 30
            note = f" · 1일 {day.group(1)}회 × 30일"
    amount = None
    for m in MONTH_AMOUNT.finditer(text):
        value = to_won(m.group(1), m.group(2))
        if value > 0 and value != per_tx:
            amount = value if amount is None else min(amount, value)
    cap = per_tx * times if times else None
    if amount is not None:
        cap = amount if cap is None else min(cap, amount)
    note = (f" · 건당 한도 {per_tx:,}원을 여러 번 받는다고 봄" + (f"(월 {times}회)" if times and not note else note)
            + (f" · 월 {amount:,}원까지" if amount is not None else ""))
    return cap, note, times


FUEL_VISIT = re.compile(r"(?:1회|회당|건당|매출\s*건당)\s*(?:이용금액|결제금액|승인금액|주유금액|주유매출|이용액|주유)?\s*(?:최대\s*)?([\d,]+(?:\.\d+)?)\s*(만|천)?\s*원")


def fuel_limits(benefit: dict, cap: int | None, pct: float) -> tuple[int | None, int | None, str, bool]:
    """리터당 줄의 한도 정리: (월 혜택 한도, 혜택 결제 상한, note, 한도 근거가 있는지).

    · 리터당 요율에 붙은 5만원 이상 '한도'는 할인액이 아니라 결제금액 한도입니다(data-update.md A15).
    · '월 100리터'는 `리터 × 리터당 금액`이 월 혜택 한도, `리터 × 2,000원`이 결제 상한입니다.
    · '1회 주유금액 10만원 · 월 2회'는 `10만원 × 2회`가 결제 상한입니다.
    · 이 중 아무것도 없고 '한도 없음'도 없으면 근거 없음 — 호출한 쪽이 그 줄을 뺍니다(주유를 예산 전체로 채우지 않도록).
    """
    if not PER_LITER.match(str(benefit.get("value") or "").strip()):
        return cap, None, "", True
    text = " ".join(str(benefit.get(k) or "") for k in ("limits", "conditions"))
    spend_limit, note = None, ""
    if cap is not None and cap >= 50000:
        spend_limit, cap = cap, int(round(cap * pct / 100))
        note = f" · 한도 칸 {spend_limit:,}원은 주유 결제금액 한도로 봄"
    liters = LITER_LIMIT.search(text)
    if liters:
        amount = int(liters.group(1).replace(",", ""))
        if amount > 0:
            liter_spend = amount * FUEL_PRICE_PER_LITER
            liter_cap = int(round(liter_spend * pct / 100))
            cap = liter_cap if cap is None else min(cap, liter_cap)
            spend_limit = liter_spend if spend_limit is None else min(spend_limit, liter_spend)
            note += f" · 월 {amount:,}리터까지"
    visit, count = FUEL_VISIT.search(text), MONTH_LIMIT.search(text)
    if visit and count:
        per_visit = to_won(visit.group(1), visit.group(2))
        times = int(count.group(1))
        if per_visit >= 30000 and times > 0:
            visit_spend = per_visit * times
            visit_cap = int(round(visit_spend * pct / 100))
            cap = visit_cap if cap is None else min(cap, visit_cap)
            spend_limit = visit_spend if spend_limit is None else min(spend_limit, visit_spend)
            note += f" · 1회 {per_visit:,}원 × 월 {times}회"
    bounded = (cap is not None or spend_limit is not None or bool(NO_AMOUNT_LIMIT.search(text))
               or bool(usage_limit_amount(text)) or bool(SPEND_LIMIT.search(text)))
    return cap, spend_limit, note, bounded


def annual_limit(benefit: dict) -> str | None:
    """연 1~2회·연 n회·택1 처럼 월 혜택이 아닌 줄이면 그 표기.

    '연 1회'만이 아니라 '년 1회'·'매년 1회'·'연간 2회'·'연 1~2회'처럼 같은 뜻의 표기도 모두 봅니다
    (Ahn 결정 2026-12-01 — 연 1~2회만 제공하는 부가 혜택은 월간 피킹률에서 제외).
    """
    if benefit.get("capScope") == "연":
        return "한도 주기 연"
    limits = CORPORATE.sub(" ", str(benefit.get("limits") or ""))
    if ((isinstance(benefit.get("annualCap"), (int, float)) or ANNUAL_WON.search(limits))
            and benefit.get("capScope") not in ("월", "건") and not MONTH_WON.search(limits)
            and not any(isinstance(t.get("cap"), (int, float)) for t in benefit.get("tiers") or [])):
        return "연간 금액 한도"
    found = ANNUAL_TIMES.search(proof_text(benefit))
    if found:
        return found.group(0)
    choice = ANNUAL_OR_CHOICE.search(" ".join(str(benefit.get(k) or "") for k in ("limits", "conditions")))
    return choice.group(0) if choice else None



def mile_program(benefit: dict, card: dict) -> tuple[str | None, bool]:
    """마일리지 줄이 어느 항공사 마일인지와, 대한항공·아시아나 중 고르는 줄인지.
    순서: ① 줄 이름(label·group) ② 그 줄 전체에 적힌 마일리지 프로그램 — 둘 다 적힌 택1 줄은
    스카이패스 기준(1마일 원 가치가 더 높은 쪽, 2026-12-11) ③ 카드 이름(크리스플라이어 포함) ④ 같은 카드의 다른 마일리지 줄.
    적용처에 '대한항공/아시아나 항공권'처럼 가맹점으로 적힌 항공사 이름은 보지 않습니다."""
    def one(text: str, sky_rx, asi_rx) -> str | None:
        sky, asi = bool(sky_rx.search(text)), bool(asi_rx.search(text))
        return None if sky == asi else ("대한항공 스카이패스" if sky else "아시아나클럽")

    def row_text(b: dict) -> str:
        return " ".join(str(b.get(k) or "") for k in ("group", "label", "place", "value", "limits", "conditions"))
    head = " ".join(str(benefit.get(k) or "") for k in ("group", "label"))
    if found := one(head, SKYPASS, ASIANA):
        return found, False
    row = row_text(benefit)
    if found := one(row, SKY_PROGRAM, ASIANA_PROGRAM):
        return found, False
    if SKY_PROGRAM.search(row) and ASIANA_PROGRAM.search(row) and MILE_CHOICE.search(row):
        return "대한항공 스카이패스", True
    if found := one(str(card.get("name") or ""), SKYPASS, ASIANA):
        return found, False
    if KRISFLYER.search(head) or KRISFLYER.search(row) or KRISFLYER.search(str(card.get("name") or "")):
        return "싱가포르항공 크리스플라이어", False
    others = {one(row_text(b), SKY_PROGRAM, ASIANA_PROGRAM) for b in card.get("benefits") or []
              if b is not benefit and "마일" in row_text(b)} - {None}
    return (others.pop(), False) if len(others) == 1 else (None, False)


def bare_mile_unit(benefit: dict, program: str, miles: float) -> tuple[float, str] | None:
    """값이 `1마일`뿐인 줄의 기준 금액을 같은 줄의 적용처·조건에서 찾습니다.
    금액이 하나면 그 금액, 둘 이상이면 고른 항공사 이름 바로 뒤의 금액. 금액 뒤에 마일 수가 적혀 있으면
    값 칸의 마일 수와 같아야 합니다. 못 정하면 None(옮기지 않음)."""
    text = " ".join(str(x) for x in [benefit.get("place"), benefit.get("label"), benefit.get("limits")]
                    + list(benefit.get("conditions") or []) if x)
    found = []
    for mm in PER_WON.finditer(text):
        after = re.match(r"\s*(?:대한항공|스카이패스|SKY\s*PASS|아시아나(?:클럽)?)?\s*([\d.]+)\s*마일", text[mm.end():], re.I)
        if after and float(after.group(1)) != miles:
            continue
        before = text[max(0, mm.start() - 12):mm.start()]
        found.append((float(mm.group(1).replace(",", "")) * UNIT[mm.group(2)], mm.group(0), before))
    units = {f[0] for f in found}
    if len(units) == 1:
        return found[0][0], found[0][1]
    want = SKYPASS if program == "대한항공 스카이패스" else ASIANA if program == "아시아나클럽" else None
    if want is None:
        return None
    picked = {f[0]: f[1] for f in found if want.search(f[2].split("·")[-1].split("또는")[-1])}
    return (next(iter(picked)), picked[next(iter(picked))]) if len(picked) == 1 else None


def mileage_to_won(card: dict) -> dict:
    """'1,500원당 1마일' 줄을 정해 둔 1마일 원 가치로 비율 줄로 바꾼 사본. 한도(마일)도 원으로 바꿉니다.
    값이 `1마일`뿐이면 같은 줄에 적힌 기준 금액을 쓰고, `1 HANA Mile = 11원`처럼 원 가치가 같은 줄에
    적힌 자체 마일은 그 값을 씁니다(2026-12-11)."""
    out = None
    for i, benefit in enumerate(card.get("benefits") or []):
        value = str(benefit.get("value") or "").strip()
        m = MILE_PER.match(value)
        bare = None if m else MILE_BARE.match(value)
        stated = None if (m or bare) else STATED_PER.match(value)
        if not (m or bare or stated):
            continue
        if stated:
            row = " ".join(str(x) for x in [benefit.get("limits")] + list(benefit.get("conditions") or []) if x)
            if not STATED_WON.search(row) and benefit.get("group"):
                # 같은 묶음(group)의 다른 줄에 한 번만 적힌 원 가치(`1 HANA Mile = 11원`)
                row = " ".join(" ".join(str(x) for x in [o.get("limits")] + list(o.get("conditions") or []) if x)
                               for o in card.get("benefits") or [] if o.get("group") == benefit["group"])
            w = STATED_WON.search(row)
            if not w:
                continue
            program, choice, won_per_mile = "원문 원 가치", False, float(w.group(1))
            unit = float(stated.group(1).replace(",", "")) * UNIT[stated.group(2)]
            miles = float(stated.group(3))
            shown = f"{stated.group(0)} × 원문 '{w.group(0)}'"
        else:
            program, choice = mile_program(benefit, card)
            if not program:
                continue
            won_per_mile = MILE_WON[program]
            if m:
                unit = float(m.group(1).replace(",", "")) * UNIT[m.group(2)]
                miles = float(m.group(3))
                shown = f"{program} {m.group(0)} × 1마일 {won_per_mile:g}원 가정"
            else:
                miles = float(bare.group(1))
                per = bare_mile_unit(benefit, program, miles)
                if not per:
                    continue
                unit = per[0]
                shown = f"{program} {per[1]} {bare.group(1)}마일(같은 줄 기준 금액) × 1마일 {won_per_mile:g}원 가정"
        if unit <= 0 or miles <= 0:
            continue
        pct = miles * won_per_mile / unit * 100
        b = dict(benefit)
        b["value"] = f"{pct:g}%"
        b["_mile"] = (f"{shown} = {pct:.2f}%"
                      + (" (대한항공·아시아나 중 고르는 줄이라 스카이패스 기준)" if choice else "")
                      + (f" ({ASIANA_NOTE})" if program == "아시아나클럽" else ""))

        def won(x):
            return int(round(x * won_per_mile)) if isinstance(x, (int, float)) else x
        b["cap"] = won(benefit.get("cap"))
        for key in ("tiers", "sharedTiers"):
            if isinstance(benefit.get(key), list):
                b[key] = [dict(t, cap=won(t.get("cap"))) for t in benefit[key]]
        if isinstance(benefit.get("sharedCap"), (int, float)):
            b["sharedCap"] = won(benefit["sharedCap"])
        for key in ("limits", "conditions"):
            def sub(mm, _w=won_per_mile):
                n = float(mm.group(1).replace(",", "")) * UNIT[mm.group(2)]
                return f"{int(round(n * _w)):,}원"

            def conv(x, _w=won_per_mile):
                x = MILE_COMPOUND.sub(lambda c: str(int(c.group(1)) * 10000 + int(c.group(2)) * 1000) if c.group(1)
                                      else str(int(c.group(3)) * 1000 + int(c.group(4)) * 100), str(x))
                if stated:
                    x = STATED_WON.sub("", x)  # '1 HANA Mile = 11원'은 한도가 아니라 원 가치라 지웁니다
                    x = re.sub(r"([\d,.]+)\s*(천|만)?\s*HANA\s*Mile", lambda mm: sub(mm, _w), x, flags=re.I)
                return MILE_AMOUNT.sub(sub, x)
            if isinstance(benefit.get(key), str):
                b[key] = conv(benefit[key])
            elif isinstance(benefit.get(key), list):
                b[key] = [conv(x) for x in benefit[key]]
        if out is None:
            out = dict(card, benefits=list(card.get("benefits") or []))
        out["benefits"][i] = b
    return out or card


def point_won(benefit: dict, card: dict) -> tuple[bool, str]:
    """(포인트 1점 = 1원이 원문으로 확인되는지, 근거). 같은 줄 → 같은 카드 순서로 봅니다."""
    row = " ".join(str(x) for x in [benefit.get(k) for k in ("label", "place", "value", "limits")]
                   + list(benefit.get("conditions") or []) if x)
    whole = json.dumps(card.get("benefits") or [], ensure_ascii=False) + " " + " ".join(
        str(card.get(k) or "") for k in ("notes", "spendBasis", "name"))
    for text in (row, whole):
        stated = [m for m in POINT_STATED.finditer(text)]
        if stated:
            m = stated[0]
            if all(int(x.group(1).replace(",", "")) == int(x.group(2).replace(",", "")) for x in stated):
                return True, f"원문 '{m.group(0)}'"
            return False, ""
    for text in (row, whole):
        if OTHER_POINT.search(text):
            return False, ""
        names = {re.sub(r"\s|엘포인트", "", n.group(0)).upper().replace("엘포인트", "L.POINT") for n in ONE_WON_POINT.finditer(text)}
        if names:
            return True, f"{'·'.join(sorted(n.replace('LPOINT', 'L.POINT') for n in names))} 1점 1원"
    return False, ""


def unit_to_won(card: dict) -> dict:
    """'2만원당 200하나머니'·'1,000원당 50원'·'리터당 40P' 같은 적립 단위 표기를 비율 줄로 바꾼 사본(2026-12-11).

    포인트는 1점 1원이 원문으로 확인될 때만 바꿉니다(point_won). 단위 없는 '10만원당 5천'은 같은 줄 한도에
    '하나머니'·'원'이 적혀 있을 때만 그 단위로 봅니다. 'N원당 M'은 N원을 다 채워야 M을 주는 단위 적립이라
    줄에 '월 n회'만 있고 한도 금액이 없으면 N원을 한 번의 결제로 보고(건당 N원 × 월 n회) 계산합니다.
    """
    out = None
    for i, benefit in enumerate(card.get("benefits") or []):
        if benefit.get("valueType") not in MONEY_TYPES or benefit.get("_mile"):
            continue
        value = str(benefit.get("value") or "").strip()
        m = UNIT_VALUE.match(value)
        liter = None if m else LITER_POINT.match(value)
        if not (m or liter):
            continue
        b = dict(benefit)
        if liter:
            ok, why = point_won(benefit, card)
            if not ok:
                continue
            b["value"] = f"리터당 {liter.group(1)}원"
            b["_unit_note"] = f"리터당 {liter.group(1)}{liter.group(2)}({why})"
        else:
            unit = to_won(m.group(1), m.group(2))
            gain = float(m.group(3).replace(",", "")) * UNIT[m.group(4)]
            kind = m.group(5)
            row = " ".join(str(x) for x in [benefit.get("limits")] + list(benefit.get("conditions") or []) if x)
            why = ""
            if kind is None:
                # '10만원당 5천' — 같은 줄 한도에 '5천 하나머니'·'5천원'처럼 단위가 적혀 있어야 합니다.
                kind = "하나머니" if "하나머니" in row else "원" if re.search(r"[\d천만]\s*원(?!\s*당)", row) else None
                if kind is None:
                    continue
            if kind in ("원",):
                why = ""
            elif kind in ("하나머니", "머니"):
                why = "하나머니 1점 1원"
            else:
                ok, why = point_won(benefit, card)
                if not ok:
                    continue
            if unit <= 0 or gain <= 0:
                continue
            pct = gain / unit * 100
            b["value"] = f"{pct:g}%"
            b["_unit_note"] = (f"{value} = {pct:.2f}%" + (f"({why})" if why else ""))
            b["_unit_won"] = unit
        if out is None:
            out = dict(card, benefits=list(card.get("benefits") or []))
        out["benefits"][i] = b
    return out or card


def parse_percent(value: str) -> float | None:
    """'12%'·'최대 12%'·'5~10%' → 비율. 범위는 낮은 쪽(보수적)."""
    m = RANGE_PCT.search(value)
    if m:
        first = m.group(1) or m.group(3)
        return float(first) if first else None
    m = PCT.search(value)
    if m:
        return float(m.group(1))
    return None


def family_only(benefit: dict) -> bool:
    """가족카드 회원만 받는 줄인지(본인 카드 계산에서 뺌)."""
    return bool(FAMILY_ONLY.search(" ".join(str(x) for x in [benefit.get("label") or ""] + list(benefit.get("conditions") or []))))


def limit_cap(text: str) -> int | None:
    text = CORPORATE.sub(" ", text or "")
    if not text.strip():
        return None
    m = LIMIT_WON.search(text)
    if not m:
        return None
    number = m.group(1) or m.group(3)
    man = m.group(2) or m.group(4)
    if not number:
        return None
    # '월 2만원까지' 같은 금액은 한도, '1만원 이상'은 최소 결제라 한도가 아님
    tail = text[m.end():m.end() + 4]
    if tail.strip().startswith("이상"):
        return None
    return to_won(number, man)


def parse_won(value: str) -> int | None:
    m = WON.match(value.strip())
    if not m:
        return None
    return to_won(m.group(1), m.group(2))


def min_payment(benefit: dict) -> int | None:
    text = " ".join([str(benefit.get(k) or "") for k in ("limits", "conditions", "place", "label")])
    m = MIN_PAY.search(text)
    if not m:
        # '전월 이용금액 50만원 이상'은 전월실적 조건이지 건당 최소 결제가 아닙니다(아래 monthly_flat).
        m = next((x for x in MIN_PAY2.finditer(text) if not PRIOR_SPEND_BEFORE.search(text[:x.start()])), None)
    if not m:
        return None
    return to_won(m.group(1), m.group(2))


def monthly_flat(benefit: dict) -> int | None:
    """전월실적 조건만 있는 **월 정액**(건당 최소 결제가 없음)이면 그 전월실적 금액.

    '보안서비스 요금 월 10,000원 할인(전월 이용금액 50만원 이상)'·'결제계좌 캐시백 월 11,000원'은
    건당 쿠폰이 아닙니다. 예전에는 전월실적 50만원을 '최소 결제'로 읽어 note에 'N원 ÷ 최소 결제'를
    적었고, 쿠폰형 전부 제외(FLAT_COUPON_PERCENT=0, 2026-12-01 08:17) 뒤로 피킹률에서 통째로
    빠졌습니다(2026-12-01 15:47 Ahn '피킹률 오류' 점검). 분기·연·건당·n회 혜택은 여기서 다루지 않습니다.
    """
    text = " ".join([str(benefit.get(k) or "") for k in ("limits", "conditions", "place", "label")])
    if MIN_PAY.search(text) or re.search(r"건당|건별|1회|\d\s*회|분기|반기|연\s*\d|연간|매년", text):
        return None
    monthly = benefit.get("capScope") == "월" or RECURRING.search(text) or RECURRING_BILL.search(text)
    won = parse_won(str(benefit.get("value") or "").strip())
    if not monthly or won is None or (benefit.get("cap") is not None and benefit["cap"] != won):
        return None
    m = PRIOR_SPEND.search(text)
    return to_won(m.group(1), m.group(2)) if m else None


def times_per_month(benefit: dict) -> int | None:
    r"""한 달 제공 횟수. '통합 1일 1회·월 3회'는 **월 3회**입니다.

    `(?:월|1개월)\s*(\d+)\s*회`를 먼저 보고, 없을 때만 '1회' 같은 맨 숫자를 씁니다.
    ('1일 1회·월 3회'에서 앞의 '1회'를 월 횟수로 읽으면 한도가 3분의 1로 줄어듭니다.)
    """
    text = " ".join([str(benefit.get(k) or "") for k in ("limits", "conditions")])
    m = MONTH_TIMES.search(text) or TIMES.search(text)
    if not m:
        return None
    if ANNUAL_TIMES.search(text) and "월" not in text:
        return None
    try:
        return int(m.group(1) or m.group(2))
    except (TypeError, ValueError):
        return None


def tier_cap(benefit: dict, spend: int) -> tuple[int | None, bool]:
    """(그 실적 구간의 한도, 구간이 혜택 표에 있는지).

    실적 구간(tiers)이 있으면 그 구간의 한도를 씁니다. `cap`은 보통 가장 높은
    구간의 한도라 낮은 구간에 그대로 쓰면 피킹률이 부풀려집니다.
    """
    tiers = [t for t in benefit.get("tiers") or [] if isinstance(t.get("spend"), (int, float))]
    if tiers:
        reached = [t for t in tiers if (t.get("spend") or 0) <= spend]
        if reached:
            cap = max(reached, key=lambda t: t["spend"]).get("cap")
            if isinstance(cap, (int, float)):
                return int(cap), True
        return None, False
    if isinstance(benefit.get("cap"), (int, float)):
        return int(benefit["cap"]), True
    return None, True


def benefit_rate(benefit: dict, monthly: bool = False) -> tuple[float | None, str, int | None]:
    """(비율, 환산 근거 note, 정액 금액) — 정액은 비율로 바꾸지 못하면 비율 None."""
    value = str(benefit.get("value") or "").strip()
    if benefit.get("_unit_note") and not PER_LITER.match(value):
        pct = parse_percent(value)
        if pct is not None:
            return pct, benefit["_unit_note"], None
    if benefit.get("_mile"):
        pct = parse_percent(value)
        if pct is not None:
            return pct, benefit["_mile"], None
    liter = PER_LITER.match(value)
    if liter:
        won = int(liter.group(1).replace(",", ""))
        if won > 0:
            pct = won / FUEL_PRICE_PER_LITER * 100
            shown = benefit.get("_unit_note") or f"리터당 {won:,}원"
            return pct, f"{shown} ÷ 휘발유 리터당 {FUEL_PRICE_PER_LITER:,}원 가정 = {pct:.2f}%", None
    if PER_UNIT.search(value) or MILE.search(value):
        return None, "", None
    # '2만원당 200하나머니'·'1,000원당 10포인트' — 1:1 원화 포인트는 비율로 바꿉니다.
    per = PER_POINT.search(value)
    if per:
        unit = to_won(per.group(1), per.group(2))
        points = float(per.group(3).replace(",", ""))
        if unit > 0 and points >= 0:
            return points / unit * 100, f"{unit:,}원당 {points:g}포인트 = {points / unit * 100:.2f}%", None
    won = parse_won(value)
    if won is not None:
        pay = min_payment(benefit)
        if not pay:
            prior = monthly_flat(benefit) if monthly else None  # 배분 계획(전월실적 있는 카드)에서만
            if prior:
                return won / prior * 100, f"월 정액 {won:,}원 ÷ 전월실적 {prior:,}원 = {won / prior * 100:.2f}%", won
            return None, "", won
        return won / pay * 100, f"{won:,}원 ÷ 최소 결제 {pay:,}원 = {won / pay * 100:.2f}%", won
    pct = parse_percent(value)
    if pct is not None:
        return pct, "", None
    return None, "", None


def spend_tiers(benefits: list[dict], base_spend: int) -> list[int]:
    """세 구간에서 자르지 않고 근거가 있는 개별·통합 한도 구간을 모두 쓴다."""
    spends = {base_spend}
    for b in benefits:
        for t in (b.get("tiers") or []) + (b.get("sharedTiers") or []):
            amount = t.get("spend")
            if isinstance(amount, (int, float)) and base_spend <= amount <= 2_000_000:
                spends.add(int(amount))
    return sorted(spends)


def build_plan(card: dict, db_card: dict, spend: int) -> dict | None:
    benefits = card.get("benefits") or []
    rules, skipped, shared_caps = [], [], {}
    daily_limited, full_pool = {}, set()
    # Member-level cap/tiers, including per-booking amounts, cannot prove a shared pool.
    evidence = {}
    for b in benefits:
        group = b.get("shared")
        cap = explicit_shared_cap(b, spend)
        if group and cap is not None and (b.get("minimumSpend") or 0) <= spend:
            evidence.setdefault(group, set()).add(cap)
    shared_caps = {group: next(iter(caps)) for group, caps in evidence.items() if len(caps) == 1}
    if any(b.get("shared") and b["shared"] not in shared_caps and b.get("valueType") in MONEY_TYPES
           and ((b.get("minimumSpend") or 0) <= spend) for b in benefits):
        return None  # don't publish a partial plan as a maximum when a live group has no bound
    for benefit in benefits:
        label = (benefit.get("label") or benefit.get("group") or "").strip()
        if not label or benefit.get("valueType") not in MONEY_TYPES:
            continue
        benefit_min = benefit.get("minimumSpend")
        if isinstance(benefit_min, (int, float)) and benefit_min > spend:
            continue
        proof = proof_text(benefit)
        if family_only(benefit):
            skipped.append(f"{label}(가족카드 회원 전용 — 본인 카드 계산에서 뺌)")
            continue
        annual = annual_limit(benefit)
        if annual:
            skipped.append(f"{label}({annual} — 월 혜택 아님)")
            continue
        if PAID_ADDON.search(" ".join(str(x) for x in [benefit.get("limits") or ""] + list(benefit.get("conditions") or []))):
            skipped.append(f"{label}(별도 신청·이용료가 드는 유료 부가 서비스)")
            continue
        pct, note, fixed = benefit_rate(benefit, monthly=True)
        if pct is None:
            if fixed is not None:
                skipped.append(f"{label}(정액 {fixed:,}원·최소 결제 미확인)")
            else:
                skipped.append(f"{label}({str(benefit.get('value') or '')[:14]} 표기)")
            continue
        if pct <= 0 or pct > 100:
            skipped.append(f"{label}(비율 범위 {pct:.2f}%)")
            continue
        cap, has_tier = tier_cap(benefit, spend)
        if not has_tier:
            skipped.append(f"{label}(해당 실적 구간 한도 미확인)")
            continue
        if cap is None:
            cap = limit_cap(benefit.get("limits") or "")
        cap, fuel_spend, fuel_note, fuel_bounded = fuel_limits(benefit, cap, pct)
        if not fuel_bounded:
            skipped.append(f"{label}(리터당·월 한도 미확인)")
            continue
        if fuel_spend:
            benefit = {**benefit, "_spend_limit": fuel_spend}
        note += fuel_note
        if cap is None and note.startswith("월 정액"):
            cap = fixed  # 월 정액은 그 금액이 곧 월 한도 — 둘째 달 기준(실적 + 같은 금액)으로 나뉩니다
        if cap is None and benefit.get("shared"):
            cap = shared_caps.get(benefit["shared"])
        # '1회 이용금액 2만원 한도'는 결제금액 한도입니다. 비율을 곱해 건당 할인액으로 바꿉니다
        # (10% × 2만원 = 건당 2,000원, 월 2회면 4,000원 — 2만원을 할인 한도로 쓰면 네 배로 부풀려집니다).
        # 정리본이 '건(capScope 건)' 한도로 적어 둔 줄만 바꿉니다: '월' 한도 줄의 '1회 N원까지'는
        # 할인액 한도일 수 있어 그대로 두고, 한도가 아예 없는 줄도 예전처럼 건너뜁니다.
        visit = VISIT_SPEND.search(proof) if benefit.get("capScope") == "건" and cap is not None else None
        tx_note = ""
        if benefit.get("capScope") == "건" and cap is not None and not fuel_note:
            per_tx = cap
            per_visit = to_won(visit.group(1), visit.group(2)) if visit else 0
            if per_visit > 0:
                per_tx = min(cap, int(round(per_visit * pct / 100)))
            cap, tx_note, tx_times = repeat_tx_cap(benefit, per_tx)
            if cap is None and pct > 5:
                # 5% 초과는 월 한도 근거가 있어야 한도 없이 옮깁니다. 근거가 없으면 예전처럼 1회만 셉니다.
                cap, tx_note = per_tx, f" · 건당 한도 {per_tx:,}원(월 한도 미확인이라 1회만 계산)"
            if per_visit > 0 and tx_times:
                benefit = {**benefit, "_spend_limit": per_visit * tx_times}
            note += tx_note
        if cap is None and pct > 5:
            skipped.append(f"{label}(한도 미확인 {pct:.2f}%)")
            continue
        limit_match = SPEND_LIMIT.search(" ".join([str(benefit.get(k) or "") for k in ("limits", "conditions")]))
        if limit_match:
            spend_limit = to_won(limit_match.group(1), limit_match.group(2))
            if spend_limit > 0:
                month_cap = int(round(spend_limit * pct / 100))
                cap = month_cap if cap is None else min(cap, month_cap)
                benefit = {**benefit, "_spend_limit": spend_limit}
        # '주유서비스 월 이용금액 한도 30만원'처럼 순서가 반대인 줄도 결제금액 한도입니다
        # (2026-12-01 Ahn 지적, 신한 Deep Oil — 30만원을 할인 한도로 읽어 6.67%가 났음).
        usage_limit = usage_limit_amount(" ".join([str(benefit.get(k) or "") for k in ("limits", "conditions")]))
        if " × 월 " in fuel_note:
            usage_limit = None  # '1회 이용금액 10만원'은 1회 상한이라 fuel_limits가 '× 월 n회'로 이미 셌습니다
        if usage_limit:
            month_cap = int(round(usage_limit * pct / 100))
            cap = month_cap if cap is None else min(cap, month_cap)
            benefit = {**benefit, "_spend_limit": min(usage_limit, benefit.get("_spend_limit") or usage_limit)}
        shared = benefit.get("shared")
        if shared and shared not in shared_caps:
            skipped.append(f"{label}(월 통합한도 근거 없음)")
            continue
        max_spend = benefit.get("_spend_limit")
        count = times_per_month(benefit)
        if count == 1 and not MONTH_LIMIT.search(" ".join(str(benefit.get(k) or "") for k in ("limits", "conditions"))):
            # '1일 1회'만 있는 줄은 한 달 1회가 아닙니다(2026-12-11 HJ 결정 — 여러 번 받는다고 봄).
            day = DAY_LIMIT.search(" ".join(str(benefit.get(k) or "") for k in ("limits", "conditions")))
            count = int(day.group(1)) * 30 if day else count
        pay = min_payment(benefit)
        if count and not pay and benefit.get("_unit_won"):
            pay = benefit["_unit_won"]  # 'N원당 M'·월 n회 — N원을 한 번 채울 때마다 1회(unit_to_won)
            if cap is None:
                cap = int(round(pay * count * pct / 100))
        if count and pay:
            max_spend = count * pay
        elif max_spend is not None:
            pass
        elif not SUBSCRIPTION_RX.search(label):
            # 화면 계산기는 '멤버십·구독' 라벨의 지출을 월 3만원까지만 봅니다.
            # 실제 구독이 아닌 '멤버십 포인트' 같은 라벨이 그 한도에 걸리지 않도록 예산을 적어 둡니다.
            max_spend = spend
        rule = {
            # 주유 리터당·항공 마일리지 줄(2026-12-11 추가)은 번호를 따로 매겨, 예전 규칙 id(picking-review.json이 가리키는 값)가 밀리지 않게 합니다.
            "id": re.sub(r"[^0-9a-zA-Z가-힣]+", "-", label)[:40]
                  + (f"-L{len(rules)}" if fuel_note or "휘발유 리터당" in note
                     else f"-M{len(rules)}" if benefit.get("_mile")
                     else f"-U{len(rules)}" if benefit.get("_unit_note")
                     else f"-{sum(1 for r, _ in rules if '휘발유 리터당' not in r['note'] and '1마일' not in r['note'] and not r.get('_unit'))}"),
            "label": f"{label} {pct:.2f}".rstrip("0").rstrip(".") + "%",
            "ratePercent": round(pct, 3),
            "monthlyCap": cap,
            "groupIds": [],
            "note": "상품설명서 혜택 표에서 변환" + (f" · {note}" if note else "")
                    + (f" · 월 한도 {cap:,}원" if cap is not None else " · 한도 없음"),
            # spendExcluded는 적지 않음: 값이 없으면 둘째 달 기준(혜택 결제는 실적 제외)으로 계산합니다.
            # 예외: 마일리지 적립 줄은 아래에서 원문 실적 제외 목록을 보고 정합니다.
        }
        if benefit.get("_unit_note"):
            rule["_unit"] = True  # 번호 매기기용 표시 — 아래에서 지웁니다
        if benefit.get("_mile") and not MILE_SPEND_EXCLUDED.search(" ".join(str(x) for x in card.get("spendExclusions") or [])):
            # 마일리지 적립 결제는 상품설명서 실적 제외 목록에 적립·마일리지가 적힌 카드만 실적에서 뺍니다(2026-12-11 HJ).
            rule["spendExcluded"] = False
        if place_exclusion(benefit):
            rule["pickingExclude"] = place_exclusion(benefit)
        visit_info = benefit.get("_visit")
        if visit_info:
            per_visit, visit_count = visit_info
            rule["note"] += f" · 1회 {per_visit:,}원 이용×월 {visit_count}회(건당 {per_visit * pct / 100:,.0f}원)"
        elif max_spend is not None:
            rule["maxSpend"] = int(max_spend)
            if pay and count:
                rule["note"] += f" · 건당 {pay:,}원×월 {count}회로 계산"
            elif count:
                rule["note"] += f" · 월 {count}회"
        # 한 가맹점의 같은 요율·월 한도 안에 소액 일 한도와 일반 구간이 함께 있으면,
        # 단독으로 배분 가능한 일반 구간으로만 계산한다. 소액 결제의 일 한도를 월 한도로 오인하지 않는다.
        if shared and not rule.get("pickingExclude"):
            key = (shared, label.split("(")[0].strip(), pct, benefit.get("valueType"), benefit_min)
            if benefit.get("countScope") == "일" and benefit.get("perPaymentCap"):
                daily_limited[rule["id"]] = key
            elif (not benefit.get("countLimit") and not benefit.get("perPaymentCap")
                  and 0 < (benefit.get("minPayment") or 0) <= spend and cap == shared_caps[shared]
                  and (max_spend is None or max_spend >= spend)):
                full_pool.add(key)
        rules.append((rule, shared))
    if full_pool and daily_limited:
        for rule, _ in rules:
            if daily_limited.get(rule["id"]) in full_pool:
                skipped.append(f"{rule['label']}(월 한도 공유, 일 한도 없는 동일 요율 구간으로 배분)")
        rules = [(rule, group) for rule, group in rules if daily_limited.get(rule["id"]) not in full_pool]
    if not rules:
        return None
    # 통합 한도 그룹: 같은 이름을 쓰는 규칙을 한 그룹으로 묶고 한도는 그 중 가장 작은 값
    groups = []
    group_ids = {}
    for shared, cap in shared_caps.items():
        if not shared:
            continue
        gid = "g" + str(len(groups))
        groups.append({"id": gid, "cap": cap})
        group_ids[shared] = gid
    final_rules = []
    for rule, shared in rules:
        rule.pop("_unit", None)
        if shared and shared in group_ids:
            rule["groupIds"] = [group_ids[shared]]
        final_rules.append(rule)
    if not final_rules:
        return None
    label = f"전월 {spend // 10000}만원 · 혜택 영역 한도 배분" if spend % 10000 == 0 else f"전월 {spend:,}원 · 혜택 영역 한도 배분"
    plan = {
        "label": label,
        "minimumSpend": spend,
        "budget": spend,
        "verified": True,
        "exclusiveStreamsVerified": True,
        "groups": groups,
        "rules": final_rules,
        "sourceUrl": card.get("termsUrl") or card.get("url") or db_card.get("termsUrl") or db_card.get("sourceUrl"),
        "notes": ["상품설명서 혜택 표를 기계 변환한 배분 계획입니다. 전월실적 금액을 혜택 영역에 나눠 한도를 채웠을 때의 최대치입니다."],
    }
    if any("휘발유 리터당" in rule["note"] for rule in final_rules):
        plan["notes"].append(f"주유 리터당 할인은 휘발유 리터당 {FUEL_PRICE_PER_LITER:,}원으로 가정해 비율로 바꿨어요(리터당 60원 = 3%).")
    for program, won_per_mile in MILE_WON.items():
        if any(program in rule["note"] and "1마일" in rule["note"] for rule in final_rules):
            plan["notes"].append(
                f"아시아나 마일리지는 2026-12-17 결제분부터 대한항공 스카이패스로 1:{ASIANA_TO_SKYPASS} 적립되어 "
                f"1마일 {won_per_mile:g}원({ASIANA_TO_SKYPASS} × 스카이패스 {SKYPASS_WON}원)으로 계산했어요."
                if program == "아시아나클럽" else
                f"{program} 마일리지는 1마일 {won_per_mile:g}원으로 가정해 비율로 바꿨어요.")
    if skipped:
        plan["notes"].append("옮기지 않은 줄: " + ", ".join(skipped[:8]))
    return plan


def place_exclusion(benefit: dict) -> str | None:
    """적용처가 모두 정액·입장형 업종(아웃백·빕스·영화관·키즈파크 …)이면 피킹률 제외 이유.
    라벨('외식' 등)만으로는 계산이 알 수 없어 규칙에 `pickingExclude`로 남깁니다(2026-12-01 Ahn 결정, data-update.md 14장)."""
    if picking_exclusion(benefit.get("label")):
        return None  # 라벨로 이미 빠짐
    # e쿠폰·할인쿠폰으로 주는 할인, 원문 '현장할인' 혜택 (Ahn 결정 2026-12-01 17:01)
    form, _ = terms_coupon_onsite(benefit)
    if form:
        return f"정리본 {form}"
    place = str(benefit.get("place") or "").strip()
    if not place or not flat_place(place):
        return None
    return f"적용처 {place[:40]} — 정액·입장형 업종"


def build_scenarios(card: dict, spends: list[int]) -> list[dict]:
    """'최대 N원'처럼 정액 한도만 적힌 줄을 월 최대 혜택 시나리오로 만듭니다.

    한도가 실적 구간(tiers)별로 다르면 **구간마다 그 구간의 한도**로 하나씩 만듭니다.
    (예: 40만원 2만원 / 100만원 5만원 → 5%·5%). 가장 높은 구간의 한도를 최저 구간에
    붙이면 5만원÷40만원=12.5%처럼 없는 피킹률이 생기므로 절대 그렇게 하지 않습니다.
    구간 없이 '최대 N원' 정액만 적힌 줄은 비율 근거가 없어, 최소 실적 대비 5%를 넘으면
    시나리오를 만들지 않습니다(5% 초과는 한도·근거가 있을 때만).
    """
    out = []
    floor = min([s for s in spends if s > 0], default=0)
    for benefit in card.get("benefits") or []:
        if benefit.get("valueType") not in MONEY_TYPES or benefit.get("shared"):
            continue  # 통합 한도는 전용 배분 계획에서만, 개별 최대 시나리오 금지.
        label = (benefit.get("label") or benefit.get("group") or "").strip()
        if not label:
            continue
        proof = proof_text(benefit)
        if family_only(benefit):
            continue
        annual = annual_limit(benefit)
        if annual:
            continue
        value = str(benefit.get("value") or "")
        # 자동납부(렌탈·통신·관리비 등) 줄의 월 최소 청구액만 씀. '청구금액 2만원 이상' 같은 건당 조건은 쓰지 않음
        recurring = RECURRING.search(f"{label} {benefit.get('place') or ''}") and not re.search(r"건당|1회", proof)
        bill = MIN_BILL.search(proof) if recurring else None
        bill = (int(round(float(bill.group(1).replace(",", "")) * {"만": 10000, "천": 1000}.get(bill.group(2), 1)))
                if bill else None)
        tiers = [t for t in benefit.get("tiers") or []
                 if isinstance(t.get("spend"), (int, float)) and isinstance(t.get("cap"), (int, float))]
        if tiers:
            # 비율(%) 줄은 배분 계획이 계산합니다. 구간 `cap`은 적립·할인 한도라서 그것을
            # '월 최대 혜택'으로 쓰면 실제 혜택의 몇 배가 됩니다 (예: KB Biz Prime
            # 일상생활 0.2%의 20만점 적립한도를 100만원 실적의 월 혜택으로 읽어 10%가 났음).
            if parse_percent(value) is not None:
                continue
            for tier in sorted(tiers, key=lambda t: t["spend"]):
                spend = int(tier["spend"])
                amount = int(tier["cap"])
                if spend <= 0 or amount <= 0 or amount > 300000:
                    continue
                if floor and spend < floor:
                    continue
                if amount / spend * 100 > 20:
                    continue
                out.append({
                    "label": f"{label} 월 {amount:,}원 (전월 {spend // 10000}만원)",
                    "monthlySpend": spend,
                    "minimumEligibleSpend": spend,
                    "monthlyBenefit": amount,
                    "totalSpend": spend,
                    "sourceUrl": card.get("termsUrl") or card.get("url"),
                    "assumptions": ["상품설명서 표의 전월실적 구간별 할인한도입니다. 그 구간에 적힌 한도까지만 받을 수 있습니다."],
                    "verified": True,
                    "maximumVerified": True,
                    "basis": "minimum-tier",
                    "calculation": "tier-cap",
                    "benefitScope": label,
                    "components": [{"label": label, "amount": amount, "cap": f"전월 {spend // 10000}만원 구간 {amount:,}원"}],
                    **({"benefitSpend": max(bill, amount)} if bill else {}),
                    **({"pickingExclude": place_exclusion(benefit)} if place_exclusion(benefit) else {}),
                })
            continue
        match = WON_UPTO.search(value)
        if not match:
            continue
        amount = to_won(match.group(1), match.group(2))
        if amount <= 0 or amount > 300000:
            continue
        spend = int(benefit.get("minimumSpend") or 0) or floor
        if spend <= 0:
            continue
        if amount / spend * 100 > 5:
            continue
        out.append({
            "label": f"{label} 최대 {amount:,}원 (전월 {spend // 10000}만원)",
            "monthlySpend": spend,
            "minimumEligibleSpend": spend,
            "monthlyBenefit": amount,
            "totalSpend": spend,
            "sourceUrl": card.get("termsUrl") or card.get("url"),
            "assumptions": ["상품설명서 표에 적힌 최대 금액을 한 달 혜택으로 봤습니다. 실제 혜택은 이용금액에 따라 이보다 작을 수 있습니다."],
            "verified": True,
            "maximumVerified": True,
            "basis": "minimum-tier",
            "calculation": "tier-cap",
            "benefitScope": label,
            "components": [{"label": label, "amount": amount, "cap": value}],
            **({"benefitSpend": max(bill, amount)} if bill else {}),
            **({"pickingExclude": place_exclusion(benefit)} if place_exclusion(benefit) else {}),
        })
    return out


def build_rates(card: dict, db_card: dict) -> tuple[list[dict], list[str]]:
    """무실적 카드: 실적 금액이 없어 배분 계획을 만들 수 없으므로 혜택 줄을 요율로 옮깁니다.

    실적 구간(tiers)이 있는 줄은 **구간마다 요율 하나**로 옮깁니다. 예전에는 최저 구간(0원)만
    보고 한도를 못 찾아 한도가 통째로 빠졌고(예: 원더 2.0 FREE+ 딜리버리 4%가 무한대),
    줄에 적힌 전월실적도 0으로 저장되어 실적 없는 카드처럼 계산됐습니다.
    """
    rates, skipped = [], []
    for benefit in card.get("benefits") or []:
        label = (benefit.get("label") or benefit.get("group") or "").strip()
        if not label or benefit.get("valueType") not in MONEY_TYPES:
            continue
        if benefit.get("shared") or benefit.get("tiers") or (benefit.get("minimumSpend") or 0) > 0:
            skipped.append(f"{label}(실적 구간 또는 통합 한도는 배분 계산 필요)")
            continue
        proof = proof_text(benefit)
        if UNSTATED_TERMS.search(proof):
            skipped.append(f"{label}(실적·한도가 '상품설명서 기준'으로만 적힘 — 무실적·무한도로 옮기지 않음)")
            continue
        if family_only(benefit):
            skipped.append(f"{label}(가족카드 회원 전용 — 본인 카드 계산에서 뺌)")
            continue
        annual = annual_limit(benefit)
        if annual:
            skipped.append(f"{label}({annual} — 월 혜택 아님)")
            continue
        if PAID_ADDON.search(" ".join(str(x) for x in [benefit.get("limits") or ""] + list(benefit.get("conditions") or []))):
            skipped.append(f"{label}(별도 신청·이용료가 드는 유료 부가 서비스)")
            continue
        pct, note, fixed = benefit_rate(benefit)
        if pct is None:
            skipped.append(f"{label}({str(benefit.get('value') or '')[:14] or '값 없음'})")
            continue
        if pct <= 0 or pct > 100:
            skipped.append(f"{label}(비율 범위 {pct:.2f}%)")
            continue
        # 결제금액(이용금액) 한도 — 할인액 한도가 아니므로 `금액 × 요율`을 월 한도로 바꿉니다.
        usage_limit = usage_limit_amount(" ".join([str(benefit.get(k) or "") for k in ("limits", "conditions")]))
        base_min = benefit.get("minimumSpend")
        base_min = int(base_min) if isinstance(base_min, (int, float)) and base_min > 0 else 0
        tiers = [t for t in benefit.get("tiers") or []
                 if isinstance(t.get("spend"), (int, float)) and isinstance(t.get("cap"), (int, float))]
        entries: list[tuple[int, int | None, str]] = []  # (최소 실적, 월 한도, 라벨)
        if tiers:
            for tier in sorted(tiers, key=lambda t: t["spend"]):
                tier_spend = int(tier["spend"])
                if tier_spend < base_min:
                    continue
                entries.append((tier_spend, int(tier["cap"]),
                                f"{label} · 전월 {tier_spend // 10000}만원" if tier_spend % 10000 == 0
                                else f"{label} · 전월 {tier_spend:,}원"))
        else:
            cap, _ = tier_cap(benefit, base_min)
            if cap is None:
                cap = limit_cap(benefit.get("limits") or "")
            entries.append((base_min, cap, label))
        for index, (minimum_spend, cap, rate_label) in enumerate(entries):
            cap, _fuel_spend, fuel_note, fuel_bounded = fuel_limits(benefit, cap, pct)
            if not fuel_bounded:
                if index == 0:
                    skipped.append(f"{label}(리터당·월 한도 미확인)")
                continue
            if cap is None and benefit.get("shared"):
                for other in card.get("benefits") or []:
                    if other.get("shared") == benefit["shared"]:
                        other_cap = other.get("cap") if isinstance(other.get("cap"), (int, float)) else limit_cap(other.get("limits") or "")
                        if other_cap:
                            cap = other_cap if cap is None else min(cap, other_cap)
            if usage_limit:
                usage_cap = int(round(usage_limit * pct / 100))
                cap = usage_cap if cap is None else min(cap, usage_cap)
            # '1회 이용금액 2만원 한도'(capScope 건)는 결제금액 한도라 비율을 곱해 건당 할인액으로 바꿉니다.
            visit = VISIT_SPEND.search(proof) if benefit.get("capScope") == "건" and cap is not None else None
            visit_note = ""
            tx_repeat = False
            if benefit.get("capScope") == "건" and cap is not None and not fuel_note:
                tx_repeat = True
                per_tx = cap
                per_visit = to_won(visit.group(1), visit.group(2)) if visit else 0
                if per_visit > 0:
                    per_tx = min(cap, int(round(per_visit * pct / 100)))
                    visit_note = f" · 1회 {per_visit:,}원 이용"
                cap, tx_note, _ = repeat_tx_cap(benefit, per_tx)
                if cap is None and pct > 5:
                    cap, tx_note = per_tx, f" · 건당 한도 {per_tx:,}원(월 한도 미확인이라 1회만 계산)"
                visit_note += tx_note
            # 월 한도 없이 '월 2회'처럼 횟수만 제한된 줄은 무제한 요율이 아닙니다(2026-12-11 전수검사,
            # IBK K-패스 체크 편의점 5% '월 2회 · 1회 1만원 한도'가 한도 없는 5%로 올라갔음).
            # 1회 결제금액 상한이 있으면 '상한 × 요율 × 횟수', 건당 최소 결제만 있으면 배분 계획과 같이
            # '최소 결제 × 횟수'를 혜택 결제로 보고, 둘 다 없으면 옮기지 않습니다.
            if cap is None:
                limit_text = " ".join(str(benefit.get(k) or "") for k in ("limits", "conditions"))
                month_limit = MONTH_LIMIT.search(limit_text)
                if month_limit and (fixed is not None or NO_AMOUNT_LIMIT.search(limit_text)):
                    # 정액(쿠폰형)은 횟수로 한도를 만들지 않고 예전처럼 비율 한도 검사에 맡깁니다.
                    month_limit = None
                if month_limit:
                    month_count = int(month_limit.group(1))
                    per_tx = PER_TX_SPEND.search(limit_text)
                    pay = min_payment(benefit)
                    if per_tx and to_won(per_tx.group(1), per_tx.group(2)) > 0:
                        per_visit = to_won(per_tx.group(1), per_tx.group(2))
                        cap = int(round(per_visit * pct / 100)) * month_count
                        visit_note = f" · 1회 {per_visit:,}원 이용×월 {month_count}회"
                    elif pay:
                        cap = int(round(pay * pct / 100)) * month_count
                        visit_note = f" · 건당 {pay:,}원×월 {month_count}회로 계산"
                    else:
                        if index == 0:
                            skipped.append(f"{label}(월 {month_count}회 제한·금액 한도 미확인)")
                        continue
            # 월 한도가 있다고 적혔는데(capScope 월, 한도 칸의 금액) 값을 못 읽은 줄도 '한도 없음'이 아닙니다
            # (2026-12-11 전수검사: 우리 위비트래블 체크 '상세 실적·한도는 상품설명서 기준' 줄이 무제한 5%로 올라감.
            # 공식은 전월 20만원 이상·통합 월 1만~3만원). '한도 없음'·'제한 없음'이 적힌 줄만 한도 없이 옮깁니다.
            if cap is None:
                target = TARGET_SPEND.search(str(benefit.get("limits") or ""))
                if target:
                    unit = {"억": 100000000, "만": 10000, "천": 1000}.get(target.group(2) or "", 1)
                    target_spend = int(round(float(target.group(1).replace(",", "")) * unit))
                    if target_spend > 0:
                        cap = int(round(target_spend * pct / 100))
                        visit_note = f" · 월 혜택 대상 {target_spend:,}원까지"
            if cap is None and not tx_repeat and not NO_AMOUNT_LIMIT.search(" ".join(str(benefit.get(k) or "") for k in ("limits", "conditions"))):
                limits_text = str(benefit.get("limits") or "")
                if (benefit.get("capScope") == "월" and pct >= 1) or AMOUNT_IN_LIMIT.search(limits_text):
                    if index == 0:
                        skipped.append(f"{label}(월 한도 값 미확인)")
                    continue
            if cap is None and pct > 5:
                if index == 0:
                    skipped.append(f"{label}(한도 미확인 {pct:.2f}%)")
                continue
            item_note = ("상품설명서 혜택 표에서 변환 · 무실적" + (f" · {note}" if note else "") + fuel_note
                         + (f" · 월 한도 {cap:,}원" if cap is not None else " · 한도 없음"))
            if usage_limit:
                item_note += f" · 월 이용금액 {usage_limit:,}원까지"
            item_note += visit_note
            if minimum_spend:
                item_note += f" · 전월 {minimum_spend // 10000}만원 이상" if minimum_spend % 10000 == 0 else f" · 전월 {minimum_spend:,}원 이상"
            rate = {
                "label": rate_label,
                "spendUnit": 100,
                "rewardUnits": round(pct, 3),
                "rewardUnit": "원",
                "unitValue": 1,
                "minimumSpend": minimum_spend,
                "monthlyCapValue": cap,
                "sourceUrl": card.get("termsUrl") or card.get("url") or db_card.get("termsUrl") or db_card.get("sourceUrl"),
                "note": item_note[:400],
                "verified": True,
            }
            if place_exclusion(benefit):
                rate["pickingExclude"] = place_exclusion(benefit)
            rates.append(rate)
    return rates, skipped


class SkipLog(dict):
    """건너뛴 사유를 카드 id별로도 남깁니다(`tools/data/terms_plans_diff.py` 차이 리포트가 읽음)."""

    def __init__(self) -> None:
        super().__init__()
        self.by_card: dict[str, str] = {}

    def __setitem__(self, key, value):
        super().__setitem__(key, value)
        card_id = _CURRENT_CARD[0]
        if card_id:
            self.by_card[card_id] = key


_CURRENT_CARD: list[str | None] = [None]


def build(dry_run: bool = False, report: dict | None = None) -> int:
    """report를 주면 정한 패치와 카드별 건너뜀 사유를 그 dict에 담습니다(저장은 dry_run과 같이 안 함)."""
    terms = load_terms()
    snapshot = json.loads((DATA / "catalog-snapshot.json").read_text(encoding="utf-8"))
    built = {c["id"]: c for c in apply_verified_rules(snapshot["cards"], include_plans=False)}
    hand_verified = {cid for cid, patch in json.loads(gzip.decompress(
        (DATA / "verified-card-rules.json.gz").read_bytes()).decode()).get("patches", {}).items()
        if patch.get("rewardRates") or patch.get("spendingPlans")}
    patches: dict[str, dict] = {}
    skipped = SkipLog()
    made, examples = 0, []

    for card in terms.get("cards") or []:
        cid = card.get("cardId")
        _CURRENT_CARD[0] = cid
        if not cid or cid not in built:
            continue
        db_card = built[cid]
        card = unit_to_won(mileage_to_won(card))
        if not same_card(card, db_card):
            skipped["카드 이름·신용/체크 불일치"] = skipped.get("카드 이름·신용/체크 불일치", 0) + 1
            continue
        if reason := auto_review_reason(card):
            skipped[reason] = skipped.get(reason, 0) + 1
            continue
        if db_card.get("sourceReviewPending"):
            skipped["원문 재검토 필요 카드"] = skipped.get("원문 재검토 필요 카드", 0) + 1
            continue
        if any(p.get("verified") for p in db_card.get("spendingPlans") or []):
            skipped["손 검수한 배분 계획이 있음"] = skipped.get("손 검수한 배분 계획이 있음", 0) + 1
            continue
        if picking_options(db_card):
            skipped["이미 피킹률이 계산됨"] = skipped.get("이미 피킹률이 계산됨", 0) + 1
            continue
        if not any(b.get("valueType") in MONEY_TYPES for b in card.get("benefits") or []):
            skipped["금전 혜택 없음"] = skipped.get("금전 혜택 없음", 0) + 1
            continue
        base_spend = card.get("minimumSpend")
        if base_spend is None:
            base_spend = db_card.get("minimumSpend")
        if base_spend is None:
            skipped["전월실적 미확인"] = skipped.get("전월실적 미확인", 0) + 1
            continue
        base_spend = int(base_spend)
        if base_spend <= 0:
            if any(b.get("shared") or b.get("tiers") or (b.get("minimumSpend") or 0) > 0
                   for b in card.get("benefits") or [] if b.get("valueType") in MONEY_TYPES):
                skipped["무실적 기본과 조건부 혜택 구분 검수"] = skipped.get("무실적 기본과 조건부 혜택 구분 검수", 0) + 1
                continue
            # 무실적 카드: 배분 계획(예산)을 만들 수 없어 요율 + 월 한도로 계산합니다.
            rates, dropped = build_rates(card, db_card)
            if not rates:
                skipped["옮길 수 있는 혜택 줄 없음"] = skipped.get("옮길 수 있는 혜택 줄 없음", 0) + 1
                continue
            patch = {
                "rewardRates": rates,
                "rewardModelComplete": True,
                "rewardCoveragePending": False,
                "rewardComponentsPending": False,
                "rewardCoverageNote": ("상품설명서 정리본 혜택 표에서 기계 변환한 요율입니다(무실적 카드). "
                                       "표에 한도·최소 결제가 적힌 줄만 옮겼습니다."),
            }
            options = picking_options({**db_card, **patch})
            if not options:
                skipped["계산해도 피킹률이 안 나옴"] = skipped.get("계산해도 피킹률이 안 나옴", 0) + 1
                continue
            top = best(options)
            if top["value"] > 20:
                skipped["계산값 20% 초과(검수 필요)"] = skipped.get("계산값 20% 초과(검수 필요)", 0) + 1
                continue
            patches[cid] = patch
            made += 1
            examples.append((cid, db_card.get("name") or card.get("name"), round(top["value"], 2), 0, len(rates)))
            continue
        tiers = spend_tiers(card.get("benefits") or [], base_spend)
        plans = []
        for spend in tiers:
            plan = build_plan(card, db_card, spend)
            if plan:
                plans.append(plan)
        # When a group is present, standalone scenarios cannot substitute for
        # full allocation or bypass unmodeled applicable tiers.
        has_shared = any(b.get("shared") for b in card.get("benefits") or [] if b.get("valueType") in MONEY_TYPES)
        if has_shared and len(plans) != len(tiers):
            skipped["실적 구간별 통합 한도 근거 부족"] = skipped.get("실적 구간별 통합 한도 근거 부족", 0) + 1
            continue
        scenarios = [] if has_shared else build_scenarios(card, tiers)
        if not plans and not scenarios:
            skipped["옮길 수 있는 혜택 줄 없음"] = skipped.get("옮길 수 있는 혜택 줄 없음", 0) + 1
            continue
        patch = {
            **({"spendingPlans": plans} if plans else {}),
            **({"pickingScenarios": (db_card.get("pickingScenarios") or []) + scenarios} if scenarios else {}),
            "rewardModelComplete": True,
            "rewardCoveragePending": False,
            "rewardComponentsPending": False,
            "rewardCoverageNote": ("상품설명서 정리본 혜택 표에서 기계 변환한 배분 계획입니다. "
                                   "표에 한도·최소 결제가 적힌 줄만 옮겼고, 뺀 줄은 계획 notes에 적었습니다."),
        }
        if any(re.search(r"할인\s*(?:혜택\s*)?(?:적용\s*)?받은|서비스\(할인\)\s*받은",
                         str(x)) for x in card.get("spendExclusions") or []):
            patch["benefitSpendExcluded"] = True
        # 손으로 검수하지 않은 예전 요율 모델(요율 확인 대기 상태)은 이 계획으로 대신합니다.
        # 남겨 두면 같은 혜택을 두 번 세거나, 실제 전월실적보다 낮은 실적으로 계산된
        # 예전 값이 최고 피킹률로 올라옵니다.
        if db_card.get("rewardRates") and cid not in hand_verified:
            patch["rewardRates"] = []
        candidate = {**db_card, **patch}
        options = picking_options(candidate)
        if not options:
            skipped["계산해도 피킹률이 안 나옴"] = skipped.get("계산해도 피킹률이 안 나옴", 0) + 1
            continue
        top = best(options)
        if top["value"] > 20:
            skipped["계산값 20% 초과(검수 필요)"] = skipped.get("계산값 20% 초과(검수 필요)", 0) + 1
            continue
        patches[cid] = patch
        made += 1
        examples.append((cid, db_card.get("name") or card.get("name"), round(top["value"], 2),
                         len(plans), len(plans[0]["rules"]) if plans else len(scenarios)))

    print(f"배분 계획 생성 {made}장")
    for reason, n in sorted(skipped.items(), key=lambda x: -x[1]):
        print(f"  건너뜀 {reason}: {n}장")
    print("  높은 순:", ", ".join(f"{n}({v}%)" for _, n, v, _, _ in sorted(examples, key=lambda x: -x[2])[:10]))
    print("  낮은 순:", ", ".join(f"{n}({v}%)" for _, n, v, _, _ in sorted(examples, key=lambda x: x[2])[:10]))
    _CURRENT_CARD[0] = None
    if report is not None:
        report["patches"] = patches
        report["skippedByCard"] = dict(skipped.by_card)
        report["skippedCounts"] = dict(skipped)
    if dry_run:
        return 0
    out = {
        "built": "2026-11-30",
        "about": ("상품설명서 정리본(data/card-terms.json)의 혜택 표를 기계 변환한 배분 계획. 빌드 때 "
                  "손 검수 계획이 없고 피킹률이 아직 안 나오는 카드에만 덮어씁니다."),
        "source": "data/inbox/card-terms (tools/data/inbox.py merge)",
        "converter": "tools/data/terms_to_plans.py",
        "patches": dict(sorted(patches.items())),
    }
    (DATA / "terms-plans.json.gz").write_bytes(gzip.compress(
        json.dumps(out, ensure_ascii=False, separators=(",", ":")).encode("utf-8"), 9))
    print(f"paymorevent/data/terms-plans.json.gz 저장 ({len(patches)}장)")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description="상품설명서 정리본 → 피킹률 배분 계획")
    ap.add_argument("--dry-run", action="store_true")
    return build(ap.parse_args().dry_run)


if __name__ == "__main__":
    raise SystemExit(main())
