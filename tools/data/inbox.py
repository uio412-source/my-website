#!/usr/bin/env python3
"""수집 데이터 받은편지함(data/inbox) 검사·합치기.

수집 담당(Pickle)는 큰 DB 파일을 직접 고치지 않고
data/inbox/<종류>/YYYY-MM-DD-<출처>.json 파일만 새로 추가합니다(표준 양식: docs/data-update.md).

  python tools/data/inbox.py validate   # PR 검사: 양식이 틀리면 실패(종료 코드 1)
  python tools/data/inbox.py merge      # 배포 때: 받은편지함을 화면용 DB에 덮어씀(커밋하지 않음)

합치는 규칙
- card-events    → paymorevent/data/events.json  (같은 id 또는 같은 카드사+제목이면 새 것으로 교체, 없으면 추가)
- hotel-events   → hotels/events.json            (같은 id면 교체)
- travel-events  → travel/vendor-events.json     (항공사·면세점·여행사 자체 이벤트, 여행준비 화면이 읽음)
- brand-services → paymorevent/data/brand-services.json (국제브랜드·카드사 선택 서비스 전체)
                   + hotel_valet 서비스는 hotels/valet.json 프로그램으로 (서울 호텔 이름을 id로 연결, 못 찾은 호텔은 보고)
- card-terms     → paymorevent/data/card-terms.json (상품설명서 표준 정리본, 빌드 때 카드 상세에 붙임: paymorevent/scripts/card-terms.mjs)
- card-products  → 검토 대기열(신상품·단종 알림). 사이트에는 자동 반영하지 않음
- 파일 이름 순(= 날짜 순)으로 적용하므로 나중에 수집한 값이 이깁니다.
"""
from __future__ import annotations

import html
import json
import re
import sys
import unicodedata
from datetime import date, timedelta
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[2]
INBOX = ROOT / "data" / "inbox"
EVENTS = ROOT / "paymorevent" / "data" / "events.json"
HOTEL_EVENTS = ROOT / "hotels" / "events.json"
VALET = ROOT / "hotels" / "valet.json"
VENDOR_EVENTS = ROOT / "travel" / "vendor-events.json"
BRAND_OUT = ROOT / "paymorevent" / "data" / "brand-services.json"
TERMS_OUT = ROOT / "paymorevent" / "data" / "card-terms.json"
QUEUE = ROOT / "data" / "collect-queue.json"
CATALOG = ROOT / "paymorevent" / "data" / "catalog-snapshot.json"

# 가맹점·브랜드가 카드사 회원 전체에게 주는 공통 제휴 적립 안내는 카드 고유 혜택이 아닙니다.
# 예: BC TOP가맹점에서 최대 10% TOP포인트 적립 — 카드 상품과 관계없이 TOP가맹점이 주는 안내라
# 혜택 표·피킹률에 넣으면 모든 BC 계열 카드가 10%짜리 카드로 보입니다(Ahn 지적 2026-12-01, The Gallery Card).
PARTNER_COMMON_BENEFIT = re.compile(r"TOP\s*가맹점|TOP\s*포인트\s*가맹점|가맹점\s*공통\s*적립|(?:비씨|BC)카드\s*홈페이지\s*할인쿠폰")


def drop_partner_common(benefits: list) -> tuple[list, list]:
    """가맹점 공통 제휴 적립 안내 줄을 혜택 표에서 뺍니다(카드 고유 적립은 남김).

    `label`·`place`·`limits`에 'TOP가맹점' 같은 **가맹점 측 공통 적립처**가 적힌 줄만 뺍니다.
    '전 가맹점 0.2~0.4% TOP포인트 적립'처럼 카드가 주는 적립은 그대로 둡니다.
    """
    kept, dropped = [], []
    for b in benefits or []:
        text = " ".join(str(b.get(k) or "") for k in ("label", "place", "limits"))
        if PARTNER_COMMON_BENEFIT.search(text):
            dropped.append(b.get("label") or b.get("place") or "")
        else:
            kept.append(b)
    return kept, dropped


# 카드사 이름 → id 앞부분
ISSUERS = {
    "신한카드": "shinhan", "KB국민카드": "kb", "삼성카드": "samsung", "현대카드": "hyundai", "우리카드": "woori",
    "하나카드": "hana", "롯데카드": "lotte", "NH농협카드": "nh", "BC카드": "bc", "BC 바로카드": "bc", "IBK기업은행": "ibk",
    # 은행·기타 발급사 (카드 DB의 issuer 표기 그대로)
    "SC제일은행": "sc", "iM뱅크": "im", "경남은행": "kn", "광주은행": "kj", "부산은행": "busan", "수협은행": "suhyup",
    "신협": "cu", "우체국예금": "post", "전북은행": "jb", "카카오뱅크": "kakaobank", "케이뱅크": "kbank", "토스뱅크": "tossbank",
    "MG새마을금고": "mg", "새마을금고": "mg",
}
# 선불카드(충전식)를 내는 핀테크 회사 — card-terms에서만 받습니다(카드 DB type prepaid, 2026-12-11).
# 여신금융협회 상품설명서가 없어 회사 공식 상품 페이지·상품설명서(없으면 회사 공식 보도자료)가 근거입니다.
PREPAID_ISSUERS = {"KG파이낸셜": "kg", "NHN페이코": "payco", "네이버페이": "npay", "코나카드": "kona", "트래블월렛": "travelwallet", "한패스": "hanpass"}
PREPAID_DOMAINS = ("mobilcard.co.kr", "payco.com", "navercorp.com", "konacard.co.kr", "travel-wallet.com", "hanpass.com")
# 출처로 인정하는 도메인 (카드사 공식 + 발급 이벤트를 여는 플랫폼)
CARD_DOMAINS = (
    "shinhancard.com", "kbcard.com", "samsungcard.com", "hyundaicard.com", "wooricard.com", "hanacard.co.kr",
    "lottecard.co.kr", "nonghyup.com", "bccard.com", "paybooc.co.kr", "ibk.co.kr",
    "pay.naver.com", "kakaopay.com", "card-gorilla.com", "toss.im", "tossbank.com", "banksalad.com",
    "standardchartered.co.kr", "imbank.co.kr", "knbank.co.kr", "kjbank.com", "busanbank.co.kr", "suhyup-bank.com", "cu.co.kr",
    "epostbank.go.kr", "jbbank.co.kr", "kakaobank.com", "kbanknow.com", "kfcc.co.kr",
)
# PLCC 제휴사 공식 카드 페이지: 카드사 사이트에 없는 PLCC 전용 이벤트(제휴사 앱 쿠폰팩 등)만 card-events 근거로 인정
# (2026-12-19, NOL 현대카드 웰컴 쿠폰팩. 규칙서 3장 'PLCC 제휴사 카드 페이지')
PLCC_PARTNER_DOMAINS = ("nol.yanolja.com",)
# 호텔 체인·국내 호텔 공식 도메인
HOTEL_DOMAINS = (
    "marriott.com", "hilton.com", "ihg.com", "accor.com", "hyatt.com", "hotelux.com",
    "josunhotel.com", "shillahotels.com", "lottehotel.com", "parnas.co.kr", "ambatel.com",
    # 체인 밖 독립·부티크 호텔이 자체 패키지를 파는 공식 사이트
    "glad-hotels.com", "fourseasons.com", "banyantree.com", "mayfield.co.kr", "skyparkhotel.com",
    "ananti.kr", "p-city.com", "kensington.co.kr", "benikea.com", "hotelriviera.co.kr", "sonohospitality.com",
)
# 상품설명서·브랜드 서비스 안내는 카드사(발급사) 공식 도메인만 (발급 이벤트 모음 사이트 제외)
AGGREGATORS = ("pay.naver.com", "kakaopay.com", "card-gorilla.com", "toss.im", "banksalad.com")
OFFICIAL_CARD = tuple(d for d in CARD_DOMAINS if d not in AGGREGATORS)
# hotel-events 출처: 호텔 공식 + 카드사 제휴 공식 이벤트(발급 이벤트 모음 사이트는 제외)
HOTEL_EVENT_DOMAINS = HOTEL_DOMAINS + OFFICIAL_CARD
# 국제브랜드(Visa·Mastercard·AMEX·UnionPay·JCB) 공식 안내
BRAND_DOMAINS = ("mastercard.com", "mastercard.co.kr", "visa.co.kr", "visa.com", "americanexpress.com", "unionpayintl.com", "jcb.co.kr", "jcbcard.co.kr")
# 항공사·면세점·여행사·공항 공식
TRAVEL_DOMAINS = (
    "koreanair.com", "flyasiana.com", "jejuair.net", "jinair.com", "twayair.com", "trinityairways.com", "airbusan.com", "flyairseoul.com", "airpremia.com",
    "eastarjet.com", "lottedfs.com", "shilladfs.com", "ssgdfs.com", "hddfs.com", "airport.kr", "airport.co.kr",
    "trip.com", "agoda.com", "hotels.com", "expedia.co.kr", "booking.com", "skyscanner.co.kr", "interpark.com", "hanatour.com", "modetour.com", "yanolja.com", "goodchoice.kr",
)
SERVICE_CATS = {
    "hotel_valet": "호텔 발레파킹", "airport_valet": "공항 발레파킹", "airport_lounge": "공항 라운지", "airport_coffee": "공항 커피",
    "airport_limousine": "공항 리무진·철도", "airport_fasttrack": "공항 패스트트랙·입국", "airport_parking": "공항·KTX 주차",
    "hotel_benefit": "호텔 객실·F&B 할인", "dining": "레스토랑", "golf": "골프", "concierge": "컨시어지", "insurance": "여행자 보험",
    "travel_booking": "항공·여행 예약", "other": "기타",
}
QUOTA_SCOPES = ("per_hotel", "hotel_shared", "hotel_airport", "per_service", "shared_group")
VALUE_TYPES = ("할인", "적립", "캐시백", "무료", "면제", "제공")
CATEGORIES = ("응모형", "해외/여행", "포인트/캐시백", "국세 / 지방세", "통신사 등 제휴", "기타")
HOTEL_PROGRAMS = ("marriott", "hilton", "ihg", "accor", "hotelux", "other")
HOTEL_KINDS = ("포인트", "할인", "서울 패키지", "무료 숙박", "기타")
DAY = re.compile(r"^\d{4}-\d{2}-\d{2}$")
ID = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
# 카드 DB id. 롯데카드는 상품 코드에 대문자가 들어갑니다(lotte-P15667-A15667).
CARD_ID = re.compile(r"^[a-z0-9]+(?:-[A-Za-z0-9]+)*$")
HANGUL = re.compile(r"[가-힣]")


class Problems(list):
    def add(self, where: str, msg: str):
        self.append(f"{where}: {msg}")


def _day(v) -> bool:
    if not isinstance(v, str) or not DAY.match(v):
        return False
    try:
        date.fromisoformat(v)
        return True
    except ValueError:
        return False


def _url(v, domains) -> bool:
    if not isinstance(v, str):
        return False
    u = urlparse(v)
    host = (u.hostname or "").lower()
    return u.scheme == "https" and any(host == d or host.endswith("." + d) for d in domains)


def _text(v, lo: int, hi: int) -> bool:
    return isinstance(v, str) and lo <= len(v.strip()) <= hi and v == v.strip()


# 화면에 그대로 보이면 깨지는 HTML 엔티티(&lt;BR&gt;·&lsquo; 등)와 태그
ENTITY = re.compile(r"&(?:[a-zA-Z][a-zA-Z0-9]{1,31}|#\d{1,7}|#[xX][0-9a-fA-F]{1,6});")
TAG = re.compile(r"<\s*/?\s*(?:br|p|div|span|b|i|strong|em|u)\s*/?\s*>", re.I)


def clean_text(value):
    """문자열 필드의 HTML 엔티티를 풀고 <BR> 같은 태그는 공백으로 바꿈. 엔티티가 없으면 그대로."""
    if not isinstance(value, str) or not ENTITY.search(value):
        return value
    text = html.unescape(html.unescape(value))
    text = TAG.sub(" ", text)
    return re.sub(r"\s+", " ", text).strip()


def normalize_end(value, today=None):
    """오늘+2년을 넘는 가짜 종료일(9999-12-31 등)은 끝이 없는 상시(null)로 바꿈."""
    if not isinstance(value, str) or not DAY.match(value):
        return value
    try:
        end = date.fromisoformat(value)
    except ValueError:
        return value
    return None if end > (today or date.today()) + timedelta(days=730) else value


def _keys(p: Problems, where: str, obj: dict, required: set, optional: set):
    if not isinstance(obj, dict):
        p.add(where, "객체({})여야 합니다")
        return False
    for k in required - obj.keys():
        p.add(where, f"필수 항목 '{k}'이 없습니다")
    for k in obj.keys() - required - optional:
        p.add(where, f"모르는 항목 '{k}' (오타인지 확인, 양식: docs/data-update.md)")
    return True


# ---------------- 양식 검사 ----------------
def check_card_events(doc: dict, where: str, p: Problems):
    if not _keys(p, where, doc, {"type", "issuer", "collectedAt", "collector", "listUrls", "events"}, {"listCheck"}):
        return
    if "listCheck" in doc:
        check_list_check(doc["listCheck"], f"{where} listCheck", p)
    issuer = doc.get("issuer")
    if issuer not in ISSUERS:
        p.add(where, f"issuer는 {', '.join(ISSUERS)} 중 하나여야 합니다")
    got = doc.get("collectedAt")
    if not _day(got):
        p.add(where, "collectedAt은 YYYY-MM-DD")
    if not isinstance(doc.get("listUrls"), list) or not doc["listUrls"] or not all(_url(u, CARD_DOMAINS + PLCC_PARTNER_DOMAINS) for u in doc["listUrls"]):
        p.add(where, "listUrls는 실제로 확인한 공식 목록 주소(https) 배열")
    events = doc.get("events")
    if not isinstance(events, list):
        p.add(where, "events는 배열")
        return
    seen = set()
    prefix = ISSUERS.get(issuer, "")
    for i, e in enumerate(events):
        w = f"{where} events[{i}]"
        if not _keys(p, w, e, {"id", "kind", "title", "summary", "category", "startsAt", "endsAt", "entryRequired", "cards", "conditions", "url"},
                     {"cashbackAmount", "cashbackIsMaximum", "channel"}):
            continue
        eid = e.get("id")
        if not isinstance(eid, str) or not ID.match(eid) or len(eid) > 64 or (prefix and not eid.startswith(prefix + "-")):
            p.add(w, f"id는 '{prefix}-' 로 시작하는 영문 소문자·숫자·하이픈 64자 이내")
        elif eid in seen:
            p.add(w, f"id '{eid}'가 파일 안에서 겹칩니다")
        seen.add(eid)
        if e.get("kind") not in ("card", "cashback"):
            p.add(w, "kind는 card(카드사 이벤트) 또는 cashback(신규 발급 이벤트)")
        if not _text(e.get("title"), 2, 60) or not HANGUL.search(e.get("title") or ""):
            p.add(w, "title은 2~60자 한국어 제목")
        if not _text(e.get("summary"), 2, 60) or e.get("summary") == e.get("title"):
            p.add(w, "summary는 2~60자 혜택 한 줄(제목과 달라야 함). 예: '최대 15만원 캐시백'")
        if e.get("category") not in CATEGORIES:
            p.add(w, f"category는 {', '.join(CATEGORIES)} 중 하나")
        s, t = e.get("startsAt"), e.get("endsAt")
        if s is not None and not _day(s):
            p.add(w, "startsAt은 YYYY-MM-DD 또는 null")
        if not _day(t):
            p.add(w, "endsAt은 YYYY-MM-DD (상시 이벤트는 넣지 않음)")
        elif _day(got) and t < got:
            p.add(w, "이미 끝난 이벤트(endsAt < collectedAt)는 넣지 않습니다")
        if _day(s) and _day(t) and s > t:
            p.add(w, "startsAt이 endsAt보다 늦습니다")
        if not isinstance(e.get("entryRequired"), bool):
            p.add(w, "entryRequired는 true/false (응모·참여 신청이 필요하면 true)")
        if not isinstance(e.get("cards"), list) or not all(_text(c, 1, 60) for c in e.get("cards") or []):
            p.add(w, "cards는 대상 카드 이름 배열(카드사 전체 대상이면 [])")
        cond = e.get("conditions")
        if not isinstance(cond, list) or len(cond) > 6 or not all(_text(c, 2, 100) for c in cond or []):
            p.add(w, "conditions는 0~6개, 각 100자 이내 문장 배열")
        if not _url(e.get("url"), CARD_DOMAINS + PLCC_PARTNER_DOMAINS):
            p.add(w, "url은 이벤트 상세(또는 목록) 공식 주소 https")
        amt = e.get("cashbackAmount")
        if amt is not None and (not isinstance(amt, int) or isinstance(amt, bool) or amt < 0 or amt > 5_000_000):
            p.add(w, "cashbackAmount는 원 단위 정수 또는 null")
        if "cashbackIsMaximum" in e and not isinstance(e["cashbackIsMaximum"], bool):
            p.add(w, "cashbackIsMaximum은 true/false")
        if "channel" in e and not _text(e["channel"], 2, 20):
            p.add(w, "channel은 2~20자 (예: 카드사 공식, 네이버페이, 카카오페이, 페이북)")


def check_list_check(lc, where: str, p: Problems):
    """공식 목록 대조 결과. stillListed = 오늘도 목록에 있는 기존 이벤트(확인일만 갱신),
    delisted = 목록 전체를 끝까지 봤는데 없는 기존 이벤트(종료 처리). delisted는 complete=true일 때만."""
    if not _keys(p, where, lc, {"complete", "stillListed", "delisted"}, set()):
        return
    if not isinstance(lc.get("complete"), bool):
        p.add(where, "complete는 true/false (목록을 끝까지 다 봤으면 true)")
    lists = {}
    for k in ("stillListed", "delisted"):
        v = lc.get(k)
        if not isinstance(v, list) or not all(isinstance(i, str) and ID.match(i) and len(i) <= 64 for i in v):
            p.add(where, f"{k}는 기존 이벤트 id 배열")
            v = []
        if len(set(v)) != len(v):
            p.add(where, f"{k} 안에 같은 id가 두 번 있습니다")
        lists[k] = set(v)
    if lists["stillListed"] & lists["delisted"]:
        p.add(where, "같은 id가 stillListed와 delisted에 함께 있습니다")
    if lists["delisted"] and lc.get("complete") is not True:
        p.add(where, "delisted는 목록을 끝까지 확인한 경우(complete=true)에만 넣습니다")


def check_list_check_ids(docs, p: Problems):
    """listCheck의 id가 이미 저장된 이벤트(events.json)나 받은편지함 이벤트에 실제로 있고 같은 카드사인지."""
    known = {}
    if EVENTS.exists():
        known = {o["id"]: o.get("issuer") for o in json.loads(EVENTS.read_text(encoding="utf-8"))}
    for folder, _, doc in docs:
        if folder == "card-events":
            known.update({e["id"]: doc["issuer"] for e in doc["events"] if isinstance(e, dict) and isinstance(e.get("id"), str)})
    for folder, path, doc in docs:
        lc = doc.get("listCheck") if folder == "card-events" else None
        if not isinstance(lc, dict):
            continue
        rel = path.relative_to(ROOT).as_posix()
        for k in ("stillListed", "delisted"):
            for i in lc.get(k) or []:
                if i not in known:
                    p.add(f"{rel} listCheck", f"{k}의 '{i}'는 저장된 이벤트에 없는 id입니다")
                elif known[i] != doc.get("issuer"):
                    p.add(f"{rel} listCheck", f"{k}의 '{i}'는 다른 카드사({known[i]}) 이벤트입니다")


def apply_list_check(events: list, by_id: dict, doc: dict) -> tuple[int, int]:
    """stillListed는 확인일(verifiedAt)만 수집일로, delisted는 종료(expired)+delistedAt으로. 반환: (확인, 내림)"""
    lc, got = doc.get("listCheck") or {}, doc["collectedAt"]
    seen = gone = 0
    for i in lc.get("stillListed") or []:
        o = events[by_id[i]] if i in by_id else None
        if o is None:
            continue
        o.pop("delistedAt", None)
        if (o.get("verifiedAt") or "") < got:
            o["verifiedAt"] = got
            o["verificationNote"] = f"{doc['collector']} {got} 공식 목록 대조 · 계속 게시 중"
        if o.get("status") == "expired" and not (o.get("endsAt") and o["endsAt"] < got):
            o["status"] = "upcoming" if o.get("startsAt") and o["startsAt"] > got else "active"
        seen += 1
    if lc.get("complete") is True:
        for i in lc.get("delisted") or []:
            o = events[by_id[i]] if i in by_id else None
            if o is None:
                continue
            o["status"] = "expired"
            o["delistedAt"] = got
            o["verifiedAt"] = got
            o["verificationNote"] = f"{doc['collector']} {got} 공식 목록 대조 · 목록에서 내려가 종료 처리"
            gone += 1
    return seen, gone


def check_hotel_events(doc: dict, where: str, p: Problems):
    if not _keys(p, where, doc, {"type", "collectedAt", "collector", "events"}, set()):
        return
    got = doc.get("collectedAt")
    if not _day(got):
        p.add(where, "collectedAt은 YYYY-MM-DD")
    events = doc.get("events")
    if not isinstance(events, list):
        p.add(where, "events는 배열")
        return
    for i, e in enumerate(events):
        w = f"{where} events[{i}]"
        if not _keys(p, w, e, {"id", "program", "brand", "title", "benefit", "kind", "register", "stayFrom", "stayTo", "endsAt", "region", "points", "url"}, {"bookBy"}):
            continue
        if not isinstance(e.get("id"), str) or not ID.match(e["id"]) or len(e["id"]) > 64:
            p.add(w, "id는 영문 소문자·숫자·하이픈 64자 이내")
        if e.get("program") not in HOTEL_PROGRAMS:
            p.add(w, f"program은 {', '.join(HOTEL_PROGRAMS)} 중 하나 (하얏트·독립 호텔은 other)")
        if not _text(e.get("brand"), 2, 30):
            p.add(w, "brand는 2~30자 (예: Marriott Bonvoy)")
        if not _text(e.get("title"), 2, 40) or not HANGUL.search(e.get("title") or ""):
            p.add(w, "title은 2~40자 한국어")
        if not _text(e.get("benefit"), 2, 60):
            p.add(w, "benefit은 2~60자 혜택 한 줄")
        if e.get("kind") not in HOTEL_KINDS:
            p.add(w, f"kind는 {', '.join(HOTEL_KINDS)} 중 하나")
        if not isinstance(e.get("register"), bool):
            p.add(w, "register는 true/false (사전 등록 필요 여부)")
        for k in ("stayFrom", "stayTo"):
            if e.get(k) is not None and not _day(e.get(k)):
                p.add(w, f"{k}는 YYYY-MM-DD 또는 null")
        if not _day(e.get("endsAt")):
            p.add(w, "endsAt은 YYYY-MM-DD (마지막 투숙일 또는 예약 마감 중 늦은 날)")
        elif _day(got) and e["endsAt"] < got:
            p.add(w, "이미 끝난 프로모션은 넣지 않습니다")
        if e.get("bookBy") is not None and (not _day(e.get("bookBy")) or (_day(e.get("endsAt")) and e["bookBy"] > e["endsAt"])):
            p.add(w, "bookBy는 등록·예약 마감일 YYYY-MM-DD (endsAt보다 늦을 수 없음)")
        if not _text(e.get("region"), 2, 30):
            p.add(w, "region은 2~30자 (예: 전 세계, 아시아태평양, 서울)")
        pts = e.get("points")
        if not isinstance(pts, list) or not 1 <= len(pts) <= 5 or not all(_text(x, 2, 80) for x in pts):
            p.add(w, "points는 1~5개, 각 80자 이내")
        if not _url(e.get("url"), HOTEL_EVENT_DOMAINS):
            p.add(w, "url은 호텔(체인·독립 호텔) 공식 프로모션 또는 카드사 공식 이벤트 주소 https")


def check_card_products(doc: dict, where: str, p: Problems):
    if not _keys(p, where, doc, {"type", "issuer", "collectedAt", "collector", "changes"}, set()):
        return
    if doc.get("issuer") not in ISSUERS:
        p.add(where, f"issuer는 {', '.join(ISSUERS)} 중 하나")
    if not _day(doc.get("collectedAt")):
        p.add(where, "collectedAt은 YYYY-MM-DD")
    changes = doc.get("changes")
    if not isinstance(changes, list):
        p.add(where, "changes는 배열")
        return
    for i, c in enumerate(changes):
        w = f"{where} changes[{i}]"
        if not _keys(p, w, c, {"change", "name", "cardType", "url"}, {"cardId", "annualFee", "minimumSpend", "benefits", "note", "discontinuedAt"}):
            continue
        if c.get("change") not in ("new", "changed", "discontinued"):
            p.add(w, "change는 new(신상품)·changed(혜택·연회비 변경)·discontinued(발급 중단)")
        if c.get("change") in ("changed", "discontinued") and not isinstance(c.get("cardId"), str):
            p.add(w, "changed·discontinued는 기존 cardId 필요 (paymorevent/data/catalog-snapshot.json의 id)")
        if not _text(c.get("name"), 2, 60):
            p.add(w, "name은 카드사 표기 그대로 2~60자")
        if c.get("cardType") not in ("credit", "debit"):
            p.add(w, "cardType은 credit 또는 debit")
        if not _url(c.get("url"), OFFICIAL_CARD if c.get("change") == "discontinued" else CARD_DOMAINS):
            p.add(w, "url은 카드사 공식 상품 페이지 또는 신규 발급 중단 공지 https")
        if "discontinuedAt" in c:
            if c.get("change") != "discontinued":
                p.add(w, "discontinuedAt는 change가 discontinued인 경우만")
            if c["discontinuedAt"] is not None and not _day(c["discontinuedAt"]):
                p.add(w, "discontinuedAt는 신규 발급 중단 시행일 YYYY-MM-DD 또는 null")
        if "minimumSpend" in c and c["minimumSpend"] is not None and (not isinstance(c["minimumSpend"], int) or c["minimumSpend"] < 0):
            p.add(w, "minimumSpend는 원 단위 정수 또는 null")
        for j, b in enumerate(c.get("benefits") or []):
            bw = f"{w} benefits[{j}]"
            if _keys(p, bw, b, {"title", "detail"}, {"rate", "cap", "minimumSpend"}):
                if not _text(b.get("title"), 2, 40) or not _text(b.get("detail"), 2, 200):
                    p.add(bw, "title 2~40자, detail 2~200자")


def _int_or_none(v, lo=0, hi=100_000_000):
    return v is None or (isinstance(v, int) and not isinstance(v, bool) and lo <= v <= hi)


def check_travel_events(doc: dict, where: str, p: Problems):
    if not _keys(p, where, doc, {"type", "vendorType", "vendor", "collectedAt", "collector", "listUrls", "events"}, set()):
        return
    if doc.get("vendorType") not in ("airline", "dutyfree", "ota", "airport"):
        p.add(where, "vendorType은 airline(항공사)·dutyfree(면세점)·ota(여행 예약 사이트)·airport(공항) 중 하나")
    if not _text(doc.get("vendor"), 2, 20):
        p.add(where, "vendor는 회사 이름 (예: 대한항공, 신라면세점)")
    got = doc.get("collectedAt")
    if not _day(got):
        p.add(where, "collectedAt은 YYYY-MM-DD")
    if not isinstance(doc.get("listUrls"), list) or not doc["listUrls"] or not all(_url(u, TRAVEL_DOMAINS) for u in doc["listUrls"]):
        p.add(where, "listUrls는 실제로 확인한 공식 이벤트 목록 주소(https) 배열")
    events = doc.get("events")
    if not isinstance(events, list):
        p.add(where, "events는 배열")
        return
    seen = set()
    for i, e in enumerate(events):
        w = f"{where} events[{i}]"
        if not _keys(p, w, e, {"id", "title", "summary", "startsAt", "endsAt", "conditions", "url"}, {"cardIssuers", "promoCode"}):
            continue
        if not isinstance(e.get("id"), str) or not ID.match(e["id"]) or len(e["id"]) > 64 or e["id"] in seen:
            p.add(w, "id는 영문 소문자·숫자·하이픈 64자 이내, 파일 안에서 겹치면 안 됨")
        seen.add(e.get("id"))
        if not _text(e.get("title"), 2, 60):
            p.add(w, "title은 2~60자")
        if not _text(e.get("summary"), 2, 60) or e.get("summary") == e.get("title"):
            p.add(w, "summary는 2~60자 혜택 한 줄(제목과 달라야 함)")
        if e.get("startsAt") is not None and not _day(e.get("startsAt")):
            p.add(w, "startsAt은 YYYY-MM-DD 또는 null")
        if not _day(e.get("endsAt")):
            p.add(w, "endsAt은 YYYY-MM-DD (상시는 넣지 않음)")
        elif _day(got) and e["endsAt"] < got:
            p.add(w, "이미 끝난 이벤트는 넣지 않습니다")
        cond = e.get("conditions")
        if not isinstance(cond, list) or len(cond) > 6 or not all(_text(c, 2, 100) for c in cond or []):
            p.add(w, "conditions는 0~6개, 각 100자 이내")
        if not _url(e.get("url"), TRAVEL_DOMAINS + CARD_DOMAINS):
            p.add(w, "url은 공식 주소 https")
        if "cardIssuers" in e and (not isinstance(e["cardIssuers"], list) or any(x not in ISSUERS for x in e["cardIssuers"])):
            p.add(w, f"cardIssuers는 카드사 제휴일 때만: {', '.join(ISSUERS)}")
        if "promoCode" in e and not _text(e["promoCode"], 2, 30):
            p.add(w, "promoCode는 2~30자")


def check_service(s: dict, w: str, p: Problems):
    if not _keys(p, w, s, {"category", "title"}, {"minimumSpend", "grace", "dailyLimit", "monthlyLimit", "annualLimit", "quotaScope", "sharedWith",
                                                  "guestCount", "holderOnly", "freeHours", "coverage", "hotels", "hotelRules", "conditions", "useRequired"}):
        return
    cat = s.get("category")
    if cat not in SERVICE_CATS:
        p.add(w, "category는 " + ", ".join(SERVICE_CATS) + " 중 하나")
    if not _text(s.get("title"), 2, 40):
        p.add(w, "title은 2~40자 (안내문 표기 그대로)")
    for k in ("minimumSpend",):
        if not _int_or_none(s.get(k)):
            p.add(w, f"{k}는 원 단위 정수 또는 null (실적 무관이면 0)")
    for k in ("dailyLimit", "monthlyLimit", "annualLimit", "guestCount"):
        if not _int_or_none(s.get(k), 0, 999):
            p.add(w, f"{k}는 정수 또는 null (제한 없음은 null, 안내에 '제한 없이'면 conditions에 적기)")
    if "freeHours" in s and not (s["freeHours"] is None or isinstance(s["freeHours"], (int, float))):
        p.add(w, "freeHours는 무료 주차 시간(숫자) 또는 null")
    if "quotaScope" in s and s["quotaScope"] not in QUOTA_SCOPES:
        p.add(w, "quotaScope는 " + ", ".join(QUOTA_SCOPES) + " 중 하나")
    for k in ("grace", "sharedWith", "coverage"):
        if k in s and s[k] is not None and not _text(s[k], 2, 80):
            p.add(w, f"{k}는 2~80자 문장 또는 null")
    if "holderOnly" in s and not isinstance(s["holderOnly"], bool):
        p.add(w, "holderOnly는 true(본인만)/false")
    if "useRequired" in s and not isinstance(s["useRequired"], bool):
        p.add(w, "useRequired는 true(당일 투숙·식음료 이용해야 무료)/false(안내문에 호텔 이용 없이 무료라고 적힌 경우만)")
    hotels = s.get("hotels")
    if cat == "hotel_valet":
        if not isinstance(hotels, list) or not hotels:
            p.add(w, "hotel_valet은 hotels(대상 호텔 전체 목록)가 필수")
    if hotels is not None:
        if not isinstance(hotels, list) or not all(isinstance(h, dict) and _text(h.get("name"), 2, 60) and _text(h.get("city"), 2, 10) and set(h) <= {"name", "city"} for h in hotels):
            p.add(w, "hotels는 [{name: 안내문 표기 그대로, city: '서울'·'부산'…}] 배열")
    rules = s.get("hotelRules")
    if rules is not None and (not isinstance(rules, list) or not all(isinstance(r, dict) and _text(r.get("name"), 2, 60) and set(r) <= {"name", "receiptMin", "monthlyLimit", "note"}
                                                                       and _int_or_none(r.get("receiptMin")) and _int_or_none(r.get("monthlyLimit"), 0, 99) for r in rules)):
        p.add(w, "hotelRules는 [{name, receiptMin(원), monthlyLimit, note}] 배열 (호텔별 예외만)")
    cond = s.get("conditions")
    if cond is not None and (not isinstance(cond, list) or len(cond) > 8 or not all(_text(c, 2, 100) for c in cond)):
        p.add(w, "conditions는 0~8개, 각 100자 이내")


def check_brand_services(doc: dict, where: str, p: Problems):
    if not _keys(p, where, doc, {"type", "issuer", "collectedAt", "collector", "programs"}, set()):
        return
    issuer = doc.get("issuer")
    if issuer not in ISSUERS:
        p.add(where, f"issuer는 {', '.join(ISSUERS)} 중 하나")
    if not _day(doc.get("collectedAt")):
        p.add(where, "collectedAt은 YYYY-MM-DD")
    progs = doc.get("programs")
    if not isinstance(progs, list) or not progs:
        p.add(where, "programs는 1개 이상 배열")
        return
    prefix = ISSUERS.get(issuer, "")
    seen = set()
    for i, g in enumerate(progs):
        w = f"{where} programs[{i}]"
        if not _keys(p, w, g, {"id", "brand", "tier", "provider", "docTitle", "url", "docDate", "cards", "services"}, {"queueKey", "validThrough"}):
            continue
        if not isinstance(g.get("id"), str) or not ID.match(g["id"]) or not g["id"].startswith(prefix + "-") or g["id"] in seen:
            p.add(w, f"id는 '{prefix}-<브랜드>-<등급>[-구분]' 소문자·하이픈, 파일 안에서 고유 (예: {prefix}-mastercard-world)")
        seen.add(g.get("id"))
        if g.get("brand") not in ("Visa", "Mastercard", "American Express", "UnionPay", "JCB", "국내전용"):
            p.add(w, "brand는 Visa·Mastercard·American Express·UnionPay·JCB·국내전용 중 하나")
        if not _text(g.get("tier"), 2, 30):
            p.add(w, "tier는 등급 표기 (예: Platinum, Signature, Infinite, Titanium, World, World Elite, PLATINUM ELITE)")
        if g.get("provider") not in ("issuer_selection", "international_network"):
            p.add(w, "provider는 issuer_selection(카드사 선택 서비스)·international_network(브랜드 기본 서비스)")
        if not _text(g.get("docTitle"), 2, 80):
            p.add(w, "docTitle은 안내문 제목")
        if not _url(g.get("url"), OFFICIAL_CARD + BRAND_DOMAINS):
            p.add(w, "url은 카드사·국제브랜드 공식 안내(PDF 포함) https")
        if not _day(g.get("docDate")):
            p.add(w, "docDate는 안내문 기준일(심의필 날짜 등) YYYY-MM-DD")
        if "validThrough" in g and not _day(g["validThrough"]):
            p.add(w, "validThrough는 YYYY-MM-DD (보통 그해 12-31)")
        if not isinstance(g.get("cards"), list) or not g["cards"] or not all(_text(c, 2, 60) for c in g["cards"]):
            p.add(w, "cards는 안내문에 적힌 대상 카드 이름 배열(1개 이상)")
        svc = g.get("services")
        if not isinstance(svc, list) or not svc:
            p.add(w, "services는 1개 이상 배열")
            continue
        for j, s in enumerate(svc):
            check_service(s, f"{w} services[{j}]", p)


# ---------------- 상품안내장 정밀 칸 (2026-12-11 HJ 요청, docs/data-update.md 7장 '정밀 칸') ----------------
DETAIL_CARD_KEYS = {"spendInclusions", "benefitInclusions", "vouchers", "sources", "variantGroup", "unverified"}
DETAIL_BENEFIT_KEYS = {"annualCap", "minPayment", "countLimit", "countScope", "spendCounted", "source"}
SCOPES = ("일", "주", "월", "분기", "반기", "연", "건")


def _str_list(v, hi: int, n: int) -> bool:
    return isinstance(v, list) and len(v) <= n and all(_text(x, 1, hi) for x in v)


def _source(v) -> bool:
    return (isinstance(v, dict) and set(v) <= {"fileId", "file", "page", "docDate"}
            and (v.get("page") is None or (type(v["page"]) is int and 0 < v["page"] < 1000))
            and (v.get("file") is None or _text(v["file"], 2, 160))
            and (v.get("fileId") is None or (isinstance(v["fileId"], str) and re.fullmatch(r"[\w-]{10,80}", v["fileId"])))
            and (v.get("docDate") is None or _day(v["docDate"])))


def check_card_detail(c: dict, w: str, p: "Problems"):
    for k in ("spendInclusions", "benefitInclusions"):
        if k in c and not _str_list(c[k], 60, 40):
            p.add(w, f"{k}는 항목 단위 배열(각 60자 이내, 최대 40개)")
    if "unverified" in c and not _str_list(c["unverified"], 100, 20):
        p.add(w, "unverified는 원문에서 확인하지 못해 비워 둔 칸 설명 배열(각 100자 이내)")
    if "variantGroup" in c and c["variantGroup"] is not None and not _text(c["variantGroup"], 2, 60):
        p.add(w, "variantGroup은 이름·브랜드·디자인만 다른 카드 묶음 이름(60자 이내)")
    if "sources" in c and (not isinstance(c["sources"], list) or not c["sources"] or len(c["sources"]) > 10 or not all(_source(x) for x in c["sources"])):
        p.add(w, "sources는 [{fileId, file, page, docDate}] 근거 문서 배열(1~10개)")
    vs = c.get("vouchers")
    if vs is None:
        return
    if not isinstance(vs, list) or len(vs) > 10:
        p.add(w, "vouchers는 바우처 배열(최대 10개)")
        return
    for i, v in enumerate(vs):
        vw = f"{w} vouchers[{i}]"
        if not _keys(p, vw, v, {"name", "value"}, {"minimumSpend", "spendPeriod", "spendInclusions", "spendExclusions", "conditions", "source"}):
            continue
        if not _text(v.get("name"), 1, 40) or not _text(v.get("value"), 1, 60):
            p.add(vw, "name(40자)·value(60자) 필수")
        if not _int_or_none(v.get("minimumSpend"), 0, 1_000_000_000):
            p.add(vw, "minimumSpend는 바우처 실적 조건(원) 또는 null")
        if "spendPeriod" in v and v["spendPeriod"] is not None and not _text(v["spendPeriod"], 2, 80):
            p.add(vw, "spendPeriod는 실적 산정 기간 80자 이내")
        for k in ("spendInclusions", "spendExclusions"):
            if k in v and not _str_list(v[k], 60, 40):
                p.add(vw, f"{k}는 항목 단위 배열(각 60자 이내)")
        if "conditions" in v and not _str_list(v["conditions"], 100, 8):
            p.add(vw, "conditions는 0~8개, 각 100자 이내")
        if "source" in v and not _source(v["source"]):
            p.add(vw, "source는 {fileId, file, page, docDate}")


def check_benefit_detail(b: dict, bw: str, p: "Problems"):
    for k in ("annualCap", "minPayment"):
        if k in b and not _int_or_none(b[k]):
            p.add(bw, f"{k}는 원 단위 정수 또는 null (annualCap: 연 한도, minPayment: 건당 최소 결제금액)")
    if "countLimit" in b and b["countLimit"] is not None and not (type(b["countLimit"]) is int and 0 < b["countLimit"] < 1000):
        p.add(bw, "countLimit는 횟수 제한(정수) 또는 null")
    if "countScope" in b and b["countScope"] not in (*SCOPES, None):
        p.add(bw, "countScope는 " + "·".join(SCOPES) + " 또는 null")
    if "spendCounted" in b and b["spendCounted"] not in (True, False, None):
        p.add(bw, "spendCounted는 혜택받은 결제가 전월실적에 들어가면 true, 빠지면 false, 원문에 없으면 null")
    if "source" in b and not _source(b["source"]):
        p.add(bw, "source는 {page} 또는 {fileId, file, page}")


def check_card_terms(doc: dict, where: str, p: Problems):
    if not _keys(p, where, doc, {"type", "issuer", "collectedAt", "collector", "cards"}, set()):
        return
    prepaid = doc.get("issuer") in PREPAID_ISSUERS
    if doc.get("issuer") not in ISSUERS and not prepaid:
        p.add(where, f"issuer는 {', '.join([*ISSUERS, *PREPAID_ISSUERS])} 중 하나")
    official = OFFICIAL_CARD + PREPAID_DOMAINS if prepaid else OFFICIAL_CARD
    if not _day(doc.get("collectedAt")):
        p.add(where, "collectedAt은 YYYY-MM-DD")
    cards = doc.get("cards")
    if not isinstance(cards, list) or not cards:
        p.add(where, "cards는 1개 이상 배열")
        return
    for i, c in enumerate(cards):
        w = f"{where} cards[{i}]"
        if not _keys(p, w, c, {"name", "cardType", "url", "termsUrl", "docDate", "annualFee", "brands", "minimumSpend", "spendExclusions", "benefitExclusions", "benefits"},
                     {"cardId", "queueKey", "spendBasis", "grace", "brandPrograms", "status", "discontinuedAt", "discontinuationSourceUrl", "issueTarget",
                      *DETAIL_CARD_KEYS}):
            continue
        if "cardId" in c and c["cardId"] is not None and not (isinstance(c["cardId"], str) and CARD_ID.match(c["cardId"])):
            p.add(w, "cardId는 catalog-snapshot의 id 또는 null")
        if not _text(c.get("name"), 2, 60):
            p.add(w, "name은 카드사 표기 그대로")
        if c.get("cardType") not in (("prepaid",) if prepaid else ("credit", "debit")):
            p.add(w, "cardType은 credit 또는 debit (선불카드 회사는 prepaid)")
        if not _url(c.get("url"), official):
            p.add(w, "url은 카드사 상품 페이지 https")
        if c.get("termsUrl") is not None and not _url(c.get("termsUrl"), official):
            p.add(w, "termsUrl은 상품설명서 PDF https 또는 null")
        if not _day(c.get("docDate")):
            p.add(w, "docDate는 상품설명서 기준일(심의필 날짜) YYYY-MM-DD")
        if "status" in c and c["status"] not in ("active", "discontinued"):
            p.add(w, "status는 active 또는 discontinued")
        evidence = c.get("discontinuationSourceUrl")
        ended = c.get("discontinuedAt")
        if c.get("status") == "discontinued":
            cid = c.get("cardId")
            if not isinstance(cid, str) or not CARD_ID.fullmatch(cid):
                p.add(w, "status가 discontinued이면 정확한 기존 cardId 필요")
            if not _url(evidence, OFFICIAL_CARD):
                p.add(w, "discontinuationSourceUrl은 신규 발급 중단 시행의 카드사 공식 상세 공지 https")
            if ended is not None:
                if not _day(ended):
                    p.add(w, "discontinuedAt는 신규 발급 중단 시행일 YYYY-MM-DD 또는 null")
                elif _day(doc.get("collectedAt")) and ended > doc["collectedAt"]:
                    p.add(w, "시행 전 신규 발급 중단은 card-products 검토 대기열에만 기록")
        elif "discontinuedAt" in c or "discontinuationSourceUrl" in c:
            p.add(w, "discontinuedAt·discontinuationSourceUrl은 status가 discontinued인 경우만")
        fee = c.get("annualFee")
        if not isinstance(fee, list) or not fee or not all(isinstance(f, dict) and set(f) == {"brand", "amount"} and _text(f["brand"], 2, 20) and _int_or_none(f["amount"]) for f in fee):
            p.add(w, "annualFee는 [{brand: 'Visa'·'국내전용'…, amount: 원 단위 정수}] 배열")
        if not isinstance(c.get("brands"), list) or not all(_text(b, 2, 20) for b in c.get("brands") or []):
            p.add(w, "brands는 발급 브랜드 배열")
        if not _int_or_none(c.get("minimumSpend")):
            p.add(w, "minimumSpend는 기본 전월실적(원) 또는 null, 실적 무관이면 0")
        for k in ("spendExclusions", "benefitExclusions"):
            v = c.get(k)
            if not isinstance(v, list) or len(v) > 40 or not all(_text(x, 2, 60) for x in v):
                p.add(w, f"{k}는 항목 단위로 나눈 배열(각 60자 이내, 최대 40개). 예: '아파트 관리비', '상품권 구매'")
        for k in ("spendBasis", "grace"):
            if k in c and c[k] is not None and not _text(c[k], 2, 100):
                p.add(w, f"{k}는 100자 이내 문장 또는 null")
        if "issueTarget" in c and c["issueTarget"] is not None and not _text(c["issueTarget"], 2, 40):
            p.add(w, "issueTarget은 발급 대상 제한(예: '국제학생증 소지자', '용인시 거주자', '개인사업자') 40자 이내 또는 null")
        if "brandPrograms" in c and (not isinstance(c["brandPrograms"], list) or not all(isinstance(x, str) and ID.match(x) for x in c["brandPrograms"])):
            p.add(w, "brandPrograms는 brand-services 프로그램 id 배열")
        check_card_detail(c, w, p)
        bens = c.get("benefits")
        if not isinstance(bens, list) or not bens:
            p.add(w, "benefits는 1개 이상 배열")
            continue
        for j, b in enumerate(bens):
            bw = f"{w} benefits[{j}]"
            if not _keys(p, bw, b, {"label", "place", "value", "valueType"}, {"group", "minimumSpend", "tiers", "cap", "capScope", "shared", "sharedCap", "sharedTiers", "limits", "conditions",
                                                                  "perPaymentCap", "perPaymentSpendCap", "merchants", *DETAIL_BENEFIT_KEYS}):
                continue
            check_benefit_detail(b, bw, p)
            if not _text(b.get("label"), 1, 20):
                p.add(bw, "label은 구분 칸(20자 이내, 예: 커피·대중교통·해외)")
            if not _text(b.get("place"), 1, 120):
                p.add(bw, "place는 적용처(가맹점·업종) 120자 이내")
            if not _text(b.get("value"), 1, 20):
                p.add(bw, "value는 혜택 크기 (예: 10%, 1,000원, 리터당 60원, 1.5마일)")
            if b.get("valueType") not in VALUE_TYPES:
                p.add(bw, "valueType은 " + "·".join(VALUE_TYPES) + " 중 하나")
            if "group" in b and b["group"] is not None and not _text(b["group"], 1, 20):
                p.add(bw, "group은 묶음 이름(예: 일상, Global) 또는 null")
            if not _int_or_none(b.get("minimumSpend")):
                p.add(bw, "minimumSpend는 이 혜택의 전월실적(원) 또는 null")
            tiers = b.get("tiers")
            if tiers is not None and (not isinstance(tiers, list) or not all(isinstance(t, dict) and set(t) <= {"spend", "cap"} and _int_or_none(t.get("spend")) and _int_or_none(t.get("cap")) for t in tiers)):
                p.add(bw, "tiers는 실적 구간별 한도 [{spend: 30만원 이상이면 300000, cap: 원}] 배열")
            if not _int_or_none(b.get("cap")):
                p.add(bw, "cap은 한도 금액(원) 또는 null")
            pool, pool_tiers = b.get("sharedCap"), b.get("sharedTiers")
            if pool is not None or pool_tiers is not None:
                if not b.get("shared"):
                    p.add(bw, "통합 한도 금액에는 shared 그룹 이름 필요")
                if pool is not None and (not _int_or_none(pool) or pool_tiers is not None):
                    p.add(bw, "sharedCap은 월 통합 금액(원), sharedTiers와 동시에 사용 불가")
                if pool_tiers is not None and (
                    not isinstance(pool_tiers, list) or not pool_tiers
                    or not all(isinstance(t, dict) and set(t) == {"spend", "cap"}
                               and type(t["spend"]) is int and t["spend"] >= 0
                               and type(t["cap"]) is int and t["cap"] >= 0 for t in pool_tiers)
                    or len({t["spend"] for t in pool_tiers}) != len(pool_tiers)
                ):
                    p.add(bw, "sharedTiers는 중복 없는 실적별 월 통합 한도([{spend,cap}])")
            if "capScope" in b and b["capScope"] not in ("일", "월", "연", "건", None):
                p.add(bw, "capScope는 일·월·연·건 또는 null")
            for k in ("shared", "limits"):
                if k in b and b[k] is not None and not _text(b[k], 1, 40):
                    p.add(bw, f"{k}는 40자 이내 (shared: 통합 한도 묶음 이름, limits: '월 1회' 등)")
            for k in ("perPaymentCap", "perPaymentSpendCap"):
                if k in b and not _int_or_none(b[k]):
                    p.add(bw, f"{k}는 원 단위 정수 또는 null (perPaymentCap: 건당 할인·적립 한도, perPaymentSpendCap: 1회 이용금액 한도)")
            merchants = b.get("merchants")
            if merchants is not None and (not isinstance(merchants, list) or not merchants or len(merchants) > 30 or not all(_text(x, 1, 30) for x in merchants)):
                p.add(bw, "merchants는 적용 가맹점 이름 배열(1~30개, 각 30자 이내) 또는 null — 업종 전체에 주는 혜택이면 생략")
            cond = b.get("conditions")
            if cond is not None and (not isinstance(cond, list) or len(cond) > 6 or not all(_text(x, 2, 100) for x in cond)):
                p.add(bw, "conditions는 0~6개, 각 100자 이내")


CHECKS = {"card-events": check_card_events, "hotel-events": check_hotel_events, "card-products": check_card_products,
          "travel-events": check_travel_events, "brand-services": check_brand_services, "card-terms": check_card_terms}


def load_inbox(p: Problems):
    docs = []
    for path in sorted(INBOX.glob("*/*.json")):
        rel = path.relative_to(ROOT).as_posix()
        folder = path.parent.name
        if folder not in CHECKS:
            p.add(rel, f"폴더는 {', '.join(CHECKS)} 중 하나여야 합니다")
            continue
        if not re.match(r"^\d{4}-\d{2}-\d{2}-[a-z0-9-]+\.json$", path.name):
            p.add(rel, "파일 이름은 YYYY-MM-DD-<영문 출처>.json (예: 2026-11-21-hana.json)")
        try:
            doc = json.loads(path.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, UnicodeDecodeError) as err:
            p.add(rel, f"JSON 문법 오류: {err}")
            continue
        if not isinstance(doc, dict) or doc.get("type") != folder:
            p.add(rel, f"type은 폴더 이름과 같은 '{folder}'여야 합니다")
            continue
        CHECKS[folder](doc, rel, p)
        docs.append((folder, path, doc))
    return docs


# ---------------- 합치기 ----------------
norm = lambda s: re.sub(r"[\s·,()\[\]【】<>「」'\"!~-]", "", s or "").lower()


def card_key(issuer: str, name: str) -> str:
    """카드 이름을 느슨하게 비교하는 값. 안내문마다 표기가 달라도 같은 카드로 봅니다.

    '신한카드 The BEST+' = 'The BEST+', 'BeV III' = 'BeV Ⅲ 카드', 'CLUB1 200' = 'CLUB1카드 200',
    '메리어트 본보이™ 더 베스트' = '메리어트 본보이 더 베스트 신한카드'. 카드사 이름·'카드'·™®·기호·대소문자를 빼고 비교하되
    '+'는 남깁니다(The BEST ≠ The BEST+). 발레 화면(assets/js/hotel-valet.js cardNorm)도 같은 규칙입니다.
    """
    s = unicodedata.normalize("NFKC", re.sub(r"[™®©]", "", name or "")).lower()
    for w in sorted({issuer.lower(), issuer.lower().removesuffix("카드")}, key=len, reverse=True):
        if w:
            s = s.replace(w, "")
    s = re.sub(r"카드|\bcard\b", "", s)
    return re.sub(r"[^\w+]|_", "", s)


def card_finder(catalog: list, card_ids: dict):
    """(카드사, 카드 이름) → 카드 DB id 목록. 정확한 이름(norm)이 먼저, 없으면 느슨한 이름(card_key)이 한 장으로만 맞을 때."""
    loose: dict = {}
    for c in catalog:
        for n in {c["name"], c.get("familyName") or c["name"]}:
            loose.setdefault((c["issuer"], card_key(c["issuer"], n)), set()).add(c["id"])

    def find(issuer: str, name: str) -> list:
        exact = card_ids.get((issuer, norm(name)))
        if exact:
            return exact
        ids = loose.get((issuer, card_key(issuer, name))) or set()
        return sorted(ids) if len(ids) == 1 else []
    return find


def to_offer(e: dict, doc: dict, card_ids: dict) -> dict:
    today = date.today().isoformat()
    starts = e.get("startsAt")
    ids = sorted({i for n in e["cards"] for i in card_ids.get((doc["issuer"], norm(n)), [])})
    detail = e["url"] not in doc["listUrls"]
    tags = [e["category"]] + (["발급 캐시백"] if e["kind"] == "cashback" else [])
    offer = {
        "id": e["id"], "kind": e["kind"], "category": e["category"], "issuer": doc["issuer"], "chain": None,
        "title": clean_text(e["title"]), "description": clean_text(e["summary"]), "benefitText": clean_text(e["summary"]), "tags": tags,
        "channel": clean_text(e.get("channel") or "카드사 공식"),
        "startsAt": starts, "endsAt": normalize_end(e["endsAt"]), "bookingEndsAt": None, "stayEndsAt": None,
        "requirements": [clean_text(c) for c in e["conditions"]], "participation": [clean_text(c) for c in e["conditions"]],
        "sourceUrl": e["url"], "sourceDetailUrl": e["url"] if detail else None, "imageUrl": None,
        "status": "upcoming" if starts and starts > today else "active",
        "verificationLevel": "official_detail" if detail else "official_list",
        "verifiedAt": doc["collectedAt"],
        "verificationNote": f"{doc['collector']} 수집 · 공식 {'상세' if detail else '목록'} 페이지 기준",
        "cardIds": ids, "cardNames": [clean_text(n) for n in e["cards"]],
        "cashbackAmount": e.get("cashbackAmount"), "cashbackIsMaximum": bool(e.get("cashbackIsMaximum", False)),
        "annualFeeOnly": False, "entryRequired": e["entryRequired"],
    }
    if not detail:
        del offer["sourceDetailUrl"]
    return offer


def merge(docs) -> None:
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))["cards"]
    card_ids: dict = {}
    for c in catalog:
        for n in {c["name"], c.get("familyName") or c["name"]}:
            card_ids.setdefault((c["issuer"], norm(n)), []).append(c["id"])
    find_card = card_finder(catalog, card_ids)

    events = json.loads(EVENTS.read_text(encoding="utf-8"))
    # 이미 저장된 이벤트도 배포 때 한 번 정리: 엔티티를 풀고, 오늘+2년을 넘는 가짜 종료일은 상시(null)로
    today_date = date.today()
    for o in events:
        o["endsAt"] = normalize_end(o.get("endsAt"), today_date)
        for key in ("title", "description", "benefitText", "channel"):
            if isinstance(o.get(key), str):
                o[key] = clean_text(o[key])
        for key in ("requirements", "participation", "cardNames"):
            if isinstance(o.get(key), list):
                o[key] = [clean_text(v) for v in o[key]]
    # 상태는 날짜에서 다시 계산합니다. 수집 당시 'active'로 저장된 이벤트가 마감일을 지나면
    # 화면의 상시/마감 묶음이 어긋나므로, 배포할 때마다 종료·예정 여부를 날짜 기준으로 맞춥니다.
    # (official_hub·needs_review 처럼 사람이 정한 상태는 그대로 둡니다.)
    today_iso = today_date.isoformat()
    for o in events:
        # 카드 DB가 나중에 들어오면 이벤트의 카드 연결(cardIds)이 비어 있게 됩니다.
        # 배포할 때마다 이름으로 다시 연결해 '내 혜택'에서 그 카드의 이벤트가 보이도록 합니다.
        if o.get("cardNames"):
            ids = sorted({i for n in o["cardNames"] for i in card_ids.get((o.get("issuer"), norm(n)), [])})
            if ids and ids != o.get("cardIds"):
                o["cardIds"] = ids
        if o.get("status") not in ("active", "upcoming", "expired"):
            continue
        if o.get("delistedAt"):  # 공식 목록에서 내려간 이벤트는 날짜와 상관없이 종료로 둡니다(listCheck)
            o["status"] = "expired"
            continue
        starts, ends = o.get("startsAt"), o.get("endsAt")
        o["status"] = "expired" if ends and ends < today_iso else "upcoming" if starts and starts > today_iso else "active"
    by_id = {o["id"]: i for i, o in enumerate(events)}
    by_title = {(o["issuer"], norm(o["title"])): i for i, o in enumerate(events)}
    by_url = {o["sourceDetailUrl"]: i for i, o in enumerate(events) if o.get("sourceDetailUrl")}
    hotel = json.loads(HOTEL_EVENTS.read_text(encoding="utf-8"))
    h_by_id = {o["id"]: i for i, o in enumerate(hotel["events"])}
    added = replaced = h_added = h_replaced = queued = listed = delisted = 0
    vendor, brand, terms = {}, {}, {}
    partner_dropped = []
    if VENDOR_EVENTS.exists():
        vendor = {e["id"]: e for e in json.loads(VENDOR_EVENTS.read_text(encoding="utf-8")).get("events", [])}

    for folder, path, doc in docs:
        if folder == "card-events":
            for e in doc["events"]:
                offer = to_offer(e, doc, card_ids)
                key = (doc["issuer"], norm(e["title"]))
                i = by_id.get(e["id"])
                if i is None:
                    i = by_title.get(key)
                if i is None and offer.get("sourceDetailUrl"):
                    i = by_url.get(offer["sourceDetailUrl"])
                if i is None:
                    i = len(events)
                    events.append(offer)
                    added += 1
                else:
                    events[i] = offer
                    replaced += 1
                by_id[e["id"]] = by_title[key] = i
                if offer.get("sourceDetailUrl"):
                    by_url[offer["sourceDetailUrl"]] = i
            if doc.get("listCheck"):
                a, b = apply_list_check(events, by_id, doc)
                listed += a
                delisted += b
        elif folder == "hotel-events":
            for e in doc["events"]:
                if e["id"] in h_by_id:
                    hotel["events"][h_by_id[e["id"]]] = e
                    h_replaced += 1
                else:
                    h_by_id[e["id"]] = len(hotel["events"])
                    hotel["events"].append(e)
                    h_added += 1
            hotel["updated"] = max(hotel.get("updated") or "", doc["collectedAt"])
        elif folder == "travel-events":
            for e in doc["events"]:
                vendor[e["id"]] = {"id": e["id"], "vendorType": doc["vendorType"], "vendor": doc["vendor"], "title": e["title"], "text": e["summary"],
                                   "start": e.get("startsAt"), "end": e["endsAt"], "url": e["url"], "conditions": e["conditions"],
                                   "cardIssuers": e.get("cardIssuers") or [], "promoCode": e.get("promoCode"), "checkedAt": doc["collectedAt"]}
        elif folder == "brand-services":
            for g in doc["programs"]:
                ids = sorted({i for n in g["cards"] for i in find_card(doc["issuer"], n)})
                brand[g["id"]] = {**g, "issuer": doc["issuer"], "collectedAt": doc["collectedAt"], "collector": doc["collector"], "catalogIds": ids}
        elif folder == "card-terms":
            for c in doc["cards"]:
                cid = c.get("cardId") or next(iter(card_ids.get((doc["issuer"], norm(c["name"])), [])), None)
                kept, dropped = drop_partner_common(c.get("benefits") or [])
                if dropped:
                    partner_dropped.append((c.get("name"), dropped))
                # 이름이 같은 발급 버전(예: Trip to 로카 5종)은 cardId로 나눕니다. cardId가 없으면 예전처럼 이름의 첫 카드.
                terms[(doc["issuer"], norm(c["name"]), cid)] = {**c, "benefits": kept, "cardId": cid, "issuer": doc["issuer"],
                                                                "collectedAt": doc["collectedAt"], "collector": doc["collector"]}
        elif folder == "card-products":
            queued += len(doc["changes"])

    today = date.today().isoformat()
    vend = sorted((v for v in vendor.values() if v["end"] >= today), key=lambda v: (v["end"], v["vendor"]))
    VENDOR_EVENTS.write_text(json.dumps({"built": today, "events": vend}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    BRAND_OUT.write_text(json.dumps({"built": today, "programs": list(brand.values())}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    TERMS_OUT.write_text(json.dumps({"built": today, "cards": list(terms.values())}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    if partner_dropped:
        names = ", ".join(f"{n}({'·'.join(d)})" for n, d in partner_dropped[:5])
        print(f"상품설명서 정리본: 가맹점 공통 제휴 적립 {len(partner_dropped)}장 혜택 표에서 제외 — {names}")
    valet_added, valet_replaced, unmapped, lost = merge_valet(brand.values(), find_card)

    EVENTS.write_text(json.dumps(events, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    HOTEL_EVENTS.write_text(json.dumps(hotel, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"카드 이벤트: 추가 {added} · 교체 {replaced} · 목록 대조 확인 {listed} · 목록에서 내려감 {delisted} / 호텔 이벤트: 추가 {h_added} · 교체 {h_replaced} / 여행 이벤트 {len(vend)}")
    print(f"브랜드·선택 서비스 프로그램 {len(brand)} (발레파킹 추가 {valet_added} · 교체 {valet_replaced}) / 상품설명서 정리 {len(terms)}종 / 카드 상품 알림 {queued}")
    if unmapped:
        print("발레파킹: 서울 호텔 이름을 hotels/valet.json에서 못 찾음 (hotels에 추가하거나 aliases에 넣어 주세요):")
        for name in sorted(unmapped):
            print("  -", name)
    if lost:
        print("발레파킹: 안내문 카드 이름이 valet.json 프로그램에서 빠짐 (확인해 주세요):")
        for name in lost:
            print("  -", name)


def valet_slot(p: dict) -> tuple:
    """같은 프로그램으로 볼 카드사·브랜드·등급. 등급 끝의 안내문 번호('Mastercard World 02')는 같은 등급으로 봅니다."""
    tier = re.sub(r"\s*\d+$", "", str(p.get("tier") or "").strip().lower())
    return (p.get("issuer"), str(p.get("brand") or "").strip().lower(), tier)


def valet_offer(p: dict) -> tuple:
    """대상 호텔과 이용 조건(실적·횟수·이용 방식)이 모두 같은지 비교하는 값.

    카드사·브랜드·등급이 같아도 카드 묶음마다 안내문이 달라 대상 호텔이 다를 수 있습니다(예: KB Mastercard World의
    BeV III 39곳·HERITAGE Classic 13곳). 호텔·조건이 똑같을 때만 같은 안내문(같은 자리)으로 보고 한 프로그램으로 합칩니다.
    """
    overrides = tuple(sorted((k, v.get("monthlyLimit"), v.get("minReceipt")) for k, v in (p.get("hotelOverrides") or {}).items()))
    return (tuple(sorted(p.get("hotelIds") or [])), p.get("minimumSpend"), p.get("monthlyLimit"), p.get("quotaScope"),
            p.get("useRequired"), p.get("freeHours"), p.get("validThrough"), overrides)


def valet_cards(issuer: str, *groups) -> list:
    """프로그램을 합칠 때 카드 목록을 이름(card_key: 'The BEST+' = '신한카드 The BEST+') 기준으로 합치고
    key(c0·c1…)를 다시 매깁니다(화면 카드 참조가 겹치지 않게). 한쪽에만 카드 DB id가 있으면 그 id를 씁니다."""
    out, seen = [], {}
    for cards in groups:
        for c in cards or []:
            name = (c or {}).get("name")
            if not name:
                continue
            k = card_key(issuer, name)
            if k in seen:
                seen[k]["catalogId"] = seen[k]["catalogId"] or c.get("catalogId")
                continue
            seen[k] = {"key": f"c{len(out)}", "name": name, "catalogId": c.get("catalogId")}
            out.append(seen[k])
    return out


def merge_valet(programs, find_card):
    """brand-services의 hotel_valet(서울 호텔)을 발레파킹 화면 프로그램으로 바꿔 hotels/valet.json에 넣음(배포본만).

    카드 이름은 find_card(card_finder)로 카드 DB id(catalogId)와 연결합니다. 손으로 정리한 프로그램에서 id가 빈 카드도
    같은 규칙으로 채워, Mr. Cards 카드 상세·'호텔 발레' 필터와 발레 화면의 '같은 카드 묶기'가 끊기지 않게 합니다.
    """
    data = json.loads(VALET.read_text(encoding="utf-8"))
    for p in data["programs"]:
        for c in p.get("cards") or []:
            if not c.get("catalogId"):
                c["catalogId"] = next(iter(find_card(p["issuer"], c["name"])), None)
    index = {}
    for h in data["hotels"]:
        for n in [h["name"], *(h.get("aliases") or [])]:
            index[norm(n)] = h["id"]

    def find(name):
        k = norm(name)
        if k in index:
            return index[k]
        hits = {v for n, v in index.items() if len(n) >= 4 and (n in k or k in n)}
        return hits.pop() if len(hits) == 1 else None

    added = replaced = 0
    unmapped, collected = set(), set()
    for g in programs:
        for svc in g["services"]:
            if svc["category"] != "hotel_valet":
                continue
            seoul = [h["name"] for h in svc.get("hotels") or [] if h["city"] == "서울"]
            ids = []
            for n in seoul:
                hid = find(n)
                (ids.append(hid) if hid else unmapped.add(n))
            ids = list(dict.fromkeys(ids))  # 별칭이 겹쳐 같은 호텔이 두 번 들어가지 않게
            if not ids:
                continue
            overrides = {}
            for r in svc.get("hotelRules") or []:
                hid = find(r["name"])
                if not hid:
                    continue
                note = " ".join(x for x in [f"당일 호텔 영업장 {r['receiptMin']:,}원 이상 영수증이 있어야 무료예요." if r.get("receiptMin") else "", r.get("note") or ""] if x)
                overrides[hid] = {"monthlyLimit": r.get("monthlyLimit") or svc.get("monthlyLimit"), "note": note or "호텔별 조건이 있어요."}
                if r.get("receiptMin"):
                    overrides[hid]["minReceipt"] = r["receiptMin"]  # 화면의 '조건 없이 무료' 판정(valet-rules.js valetExtra)
            hours = svc.get("freeHours")
            prog = {
                "id": g["id"], "issuer": g["issuer"], "provider": g["provider"], "brand": g["brand"], "tier": g["tier"],
                "minimumSpend": svc.get("minimumSpend") or 0, "spendScope": "전월 이용실적", "spendExclusions": "",
                "monthlyLimit": svc.get("monthlyLimit"), "quotaScope": svc.get("quotaScope") or "hotel_shared", "familyQuota": False,
                "grace": svc.get("grace") or "", "parking": f"일 {hours:g}시간 무료 · 초과 유료" if hours else "무료 주차 시간은 호텔별",
                # 안내문에 '호텔 이용과 관계없이' 등으로 적힌 경우(useRequired false)만 조건 없이 무료로 봄. 모르면 이용 필요
                "visit": "호텔 이용 없이 무료(안내문 기준)" if svc.get("useRequired") is False else
                         next((c for c in svc.get("conditions") or [] if re.search("객실|투숙|식음|업장|레스토랑", c)), "객실·식음료 매장 이용(연회장 제외)"),
                "useRequired": svc.get("useRequired") is not False,
                "proof": "대상 카드·주차권 제시" if svc.get("useRequired") is False else "대상 카드·주차권·당일 호텔 이용 영수증 제시",
                "notes": ([svc["sharedWith"]] if svc.get("sharedWith") else []) + (svc.get("conditions") or [])[:3],
                "source": g["url"], "checkedAt": g["docDate"], "hotelIds": ids, "hotelOverrides": overrides,
                "cards": valet_cards(g["issuer"], [{"name": n, "catalogId": next(iter(find_card(g["issuer"], n)), None)} for n in g["cards"]]),
            }
            if g.get("validThrough"):
                prog["validThrough"] = g["validThrough"]
            collected.update((g["issuer"], card_key(g["issuer"], c["name"])) for c in prog["cards"])
            # 같은 자리(같은 id, 또는 카드사·브랜드·등급과 대상 호텔·조건이 모두 같은 안내문)만 하나로 합칩니다.
            # 같은 등급이라도 대상 호텔이 다른 카드 묶음은 각각 남겨 카드마다 맞는 호텔 수를 보여 줍니다.
            slot, offer = valet_slot(prog), valet_offer(prog)
            same = [i for i, x in enumerate(data["programs"])
                    if x.get("id") == prog["id"] or (valet_slot(x) == slot and valet_offer(x) == offer)]
            if same:
                i, old = same[0], data["programs"][same[0]]
                # 대상 호텔이 더 많은(더 포괄적인) 안내가 남습니다. 같으면 카드가 더 많은 안내. 예전에는 파일 순서상 나중에 온 좁은 안내가 넓은 안내를 덮었습니다.
                keep_new = (len(prog["hotelIds"]), len(prog["cards"])) > (len(old["hotelIds"]), len(old["cards"]))
                base = prog if keep_new else old
                base["cards"] = valet_cards(base["issuer"], base.get("cards"), *[data["programs"][j].get("cards") for j in same[1:]],
                                            (old if keep_new else prog).get("cards"))
                data["programs"][i] = base
                for j in sorted(same[1:], reverse=True):
                    data["programs"].pop(j)
                replaced += 1
            else:
                data["programs"].append(prog)
                added += 1
            data["updatedAt"] = max(data.get("updatedAt") or "", g["collectedAt"])
    VALET.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    kept = {(p["issuer"], card_key(p["issuer"], c["name"])) for p in data["programs"] for c in p.get("cards") or []}
    lost = sorted(f"{i} {k}" for i, k in collected - kept)
    return added, replaced, unmapped, lost


def queue_notes(docs) -> list:
    """수집 대기열과 어긋난 부분을 알려 줍니다(검사를 실패시키지는 않음).

    다른 에이전트가 같은 항목을 또 모으는 일을 줄이려고, (1) queueKey를 빠뜨린 항목, (2) 대기열에 아직
todo·valet-only로 남아 있는 key를 로그에 남깁니다. 대기열은 python tools/data/queue.py로 다시 만듭니다.
    """
    notes = []
    for folder, path, doc in docs:
        if folder not in ("brand-services", "card-terms"):
            continue
        field = "cards" if folder == "card-terms" else "programs"
        rel = path.relative_to(ROOT).as_posix()
        for i, item in enumerate(doc.get(field) or []):
            if not item.get("queueKey"):
                notes.append(f"{rel} {field}[{i}]: queueKey가 없습니다. 대기열 key를 적지 않으면 다음 실행에서 같은 항목을 또 수집합니다")
    try:
        queue = json.loads(QUEUE.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return notes
    status = {x.get("key"): x.get("status") for x in (queue.get("brandPrograms") or []) + (queue.get("cards") or [])}
    stale = []
    for _folder, _path, doc in docs:
        for item in (doc.get("cards") or []) + (doc.get("programs") or []):
            for key in (item.get("queueKey"), item.get("cardId")):
                if key and status.get(key) in ("todo", "valet-only"):
                    stale.append(key)
    if stale:
        keys = sorted(set(stale))
        shown = ", ".join(keys[:6]) + (" 외 %d개" % (len(keys) - 6) if len(keys) > 6 else "")
        notes.append(f"수집 대기열에 아직 todo·valet-only로 남은 key {len(keys)}개({shown}) — python tools/data/queue.py로 대기열을 갱신해 함께 올리세요")
    return notes


def check_submission(docs, names, p: Problems):
    """새 PR 범위만 검사한다. 기존 레코드의 같은 ID를 후속 PR에서 갱신할 수 있다."""
    pending = {Path(name).relative_to(ROOT).as_posix() if Path(name).is_absolute()
               and ROOT in Path(name).parents else Path(name).as_posix() for name in names}
    if not pending:
        p.add("submit", "이번 PR의 새 inbox 파일 경로를 지정하세요")
    seen = {}
    for kind, path, doc in docs:
        rel = path.relative_to(ROOT).as_posix()
        if rel not in pending:
            continue
        pending.remove(rel)
        if doc["collector"] != "Pickle" or not re.search(r"-pickle[0-9]*\.json$", path.name):
            p.add(rel, "수집 담당은 Pickle입니다. collector와 -pickle 접미사를 확인하세요")
        if path.name[:10] != doc["collectedAt"]:
            p.add(rel, "파일 날짜와 collectedAt이 다릅니다")
        rows = {"card-terms": "cards", "brand-services": "programs",
                "card-products": "changes"}.get(kind, "events")
        for i, row in enumerate(doc[rows]):
            where = f"{rel} {rows}[{i}] ({row.get('id') or row.get('queueKey') or i})"
            if kind == "brand-services" or (kind == "card-terms" and (row.get("cardId") is not None or row.get("queueKey") is not None)):
                key = row.get("queueKey")
                if not isinstance(key, str) or not key.strip():
                    p.add(where, "대기열 queueKey가 필요합니다")
                elif kind == "card-terms" and key != row.get("cardId"):
                    p.add(where, "cardId와 queueKey를 대기열 key로 맞추세요")
            if kind == "card-products":
                continue
            for field in ("id", "queueKey", "cardId"):
                value = row.get(field)
                if not isinstance(value, str) or not value:
                    continue
                key = (kind, field, value)
                if key in seen:
                    p.add(where, f"{field} 중복 — {seen[key]}")
                seen[key] = where
            if kind in ("card-events", "travel-events"):
                if row["url"].rstrip("/") in {url.rstrip("/") for url in doc["listUrls"]}:
                    p.add(where, "목록 주소만 확인됨. 공식 상세 링크 재확인 필요")
                if not any(c.strip() not in ("상세 참조", "확인 필요", "미확인", "없음", "-")
                           for c in row["conditions"]):
                    p.add(where, "대상·이용 조건 등 원문 근거가 있는 conditions 필요")
    for name in sorted(pending):
        p.add(name, "검사할 inbox 파일을 찾지 못했습니다")


def main() -> int:
    cmd = sys.argv[1] if len(sys.argv) > 1 else "validate"
    p = Problems()
    docs = load_inbox(p)
    check_list_check_ids(docs, p)
    if cmd == "submit" and not p:
        check_submission(docs, sys.argv[2:], p)
    if p:
        print(f"받은편지함 양식 오류 {len(p)}건 (양식: docs/data-update.md)")
        for line in p:
            print(" -", line)
        if cmd in ("validate", "submit"):
            return 1
        # 배포 때는 틀린 파일만 빼고 계속
        bad = {line.split(":")[0].split(" ")[0] for line in p}
        docs = [d for d in docs if d[1].relative_to(ROOT).as_posix() not in bad]
    for line in queue_notes(docs):
        print("안내:", line)
    if cmd == "merge":
        merge(docs)
    else:
        print(f"받은편지함 {len(docs)}개 파일 양식 통과")
    return 0


if __name__ == "__main__":
    sys.exit(main())
