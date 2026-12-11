"""Mr. Travel '여행준비' 데이터: 항공권 · 호텔예약 · 이동수단 · 면세점 · 라운지.

  python tools/travel/prep.py

- 입력: paymorevent/data/events.json (카드사 이벤트, 배포 때 data/inbox가 합쳐진 뒤),
        paymorevent/data/cards.json.gz (카드 상품), hotels/events.json (호텔 체인 프로모션)
- 출력: travel/prep.json
배포 때 tools/travel/benefits.py 다음에 실행됩니다. 분류 키워드는 아래 RX에서 고칩니다.
"""
import gzip, html, json, re
from datetime import datetime, timedelta, timezone
from pathlib import Path

from ads import is_ad, page_url

ROOT = Path(__file__).resolve().parents[2]
EVENTS = ROOT / "paymorevent/data/events.json"
CARDS = ROOT / "paymorevent/data/cards.json.gz"
HOTEL_EVENTS = ROOT / "hotels/events.json"
OUT = ROOT / "travel/prep.json"
# 배포 때 tools/data/inbox.py merge가 만드는 파일(없으면 건너뜀)
VENDOR = ROOT / "travel/vendor-events.json"
BRAND = ROOT / "paymorevent/data/brand-services.json"
TODAY = (datetime.now(timezone.utc) + timedelta(hours=9)).strftime("%Y-%m-%d")

RX = {
    "air": re.compile(r"항공권|항공사|국제선|대한항공|아시아나|진에어|제주항공|티웨이|에어부산|에어서울|이스타|에어프레미아|LCC|스카이스캐너|땡처리", re.I),
    "hotel": re.compile(r"호텔|숙박|리조트|아고다|agoda|익스피디아|호텔스닷컴|트립닷컴|부킹닷컴|booking\.com|메리어트|힐튼|하얏트|IHG|아코르|accor", re.I),
    "move": re.compile(r"공항.{0,8}(주차|발레|리무진|픽업|철도|이동)|주차대행|공항버스|리무진|렌터카|hertz|avis|택시|그랩|grab|우버|uber|디디|didi|MOVV|AREX|공항철도", re.I),
    "dutyfree": re.compile(r"면세"),
    "lounge": re.compile(r"라운지"),
}
# 국내 호텔 식사권·패키지처럼 해외여행 준비와 먼 행사는 호텔 칸에서 뺌
HOTEL_SKIP = re.compile(r"식사권|뷔페|다이닝|애프터눈|웨딩|돌잔치|케이크|휘닉스파크|소노|휴양림|하이원|국내 ?호텔")
AIRPORT_LOUNGE = re.compile(r"공항|PP\b|PP카드|priority ?pass|프라이어리티|라운지 ?키|lounge ?key|마티나|스카이허브|드래곤 ?패스|dragon ?pass|인천|김포|라운지", re.I)
NOT_AIRPORT = re.compile(r"호텔 ?라운지|클럽 ?라운지|이그제큐티브|executive|VIP ?라운지(?!.*공항)|백화점|골프", re.I)
# 해외 공항(귀국편 출국 때)까지 되는 라운지: PP·라운지키·드래곤패스·전 세계
OVERSEAS = re.compile(r"전 ?세계|해외 ?공항|국내외|PP|priority ?pass|프라이어리티|라운지 ?키|lounge ?key|드래곤 ?패스|dragon ?pass|\d{3,4}\s*개", re.I)
# '전 세계 공항 라운지'·'국내외 공항'은 인천·김포도 포함하므로 국내로도 봄(예전엔 국내 공항 필터에서 빠졌음)
DOMESTIC = re.compile(r"인천|김포|국내 ?공항|마티나|스카이허브|제주공항|김해|전 ?세계|국내외|국내\s*[·/및,]\s*해외")
# 더라운지 앱 커피 쿠폰처럼 라운지 입장이 아닌 식음료 혜택은 라운지 카드에서 뺌
LOUNGE_FNB = re.compile(r"커피|음료 ?(무료|쿠폰)")
LOUNGE_ENTRY = re.compile(r"입장|라운지 ?(무료 ?)?이용|라운지 이용")
# 카드사 상품설명서 표의 캡션('대상 라운지 안내 표입니다.')은 혜택 문장이 아님
TABLE_CAPTION = re.compile(r"표\s*입니다|나타내는 표")
ARRIVAL = re.compile(r"입국|도착|arrival|패스트 ?트랙|fast ?track|미트 ?앤 ?그리트|meet", re.I)
AIRLINES = [
    ("대한항공", "https://www.koreanair.com"),
    ("아시아나항공", "https://flyasiana.com"),
    ("제주항공", "https://www.jejuair.net"),
    ("진에어", "https://www.jinair.com"),
    ("티웨이항공", "https://www.twayair.com"),
    ("에어부산", "https://www.airbusan.com"),
    ("에어서울", "https://flyairseoul.com"),
    ("에어프레미아", "https://www.airpremia.com"),
]
DUTY_FREE = [
    ("롯데면세점", "https://kor.lottedfs.com"),
    ("신라면세점", "https://www.shilladfs.com"),
    ("신세계면세점", "https://www.ssgdfs.com"),
    ("현대면세점", "https://www.hddfs.com"),
]


def clean(s):
    s = html.unescape(html.unescape(str(s or "")))
    s = re.sub(r"<[^>]+>", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def short(s, n):
    s = clean(s)
    return s if len(s) <= n else s[: n - 1].rstrip() + "…"


# 라운지 문장을 자를 경계: 문장 부호 뒤 공백, 가운데점(·)과 슬래시(/)로 나뉜 항목
# 괄호 안 슬래시('스카이허브라운지(동편/서편)')는 자르지 않음
LOUNGE_SPLIT = re.compile(r"(?<=[.!?。])\s+|\s*[·•]\s*|\s*[/|;；]\s*(?![^()]*\))|\s+▶\s*")


def lounge_sentence(text, limit=130):
    """'라운지'가 들어간 항목 하나를 문장··// 경계에서 잘라 냄.

    예전에는 '라운지' 앞 40자를 아무 데서나 잘라 'ite 서비스'처럼 단어 중간에서 시작했습니다.
    """
    for part in LOUNGE_SPLIT.split(clean(text)):
        p = part.strip(" -—–·•,;:")
        if "라운지" not in p or len(p) < 4 or TABLE_CAPTION.search(p):
            continue
        if len(p) <= limit:
            return p
        # 조각이 길면 라운지 앞쪽에서 시작하되 단어 경계로 맞추고, 끝도 단어 중간이면 버림
        at = p.index("라운지")
        start = max(0, at - 40)
        if start:
            space = p.rfind(" ", 0, start)
            start = space + 1 if space >= 0 else start
        cut = p[start:start + limit]
        if start + limit < len(p):
            space = cut.rfind(" ")
            if space >= limit // 2:
                cut = cut[:space]
        return cut.strip(" -—–·•,;:") + "…"
    return ""


def card_events():
    out, seen = {k: [] for k in RX}, set()
    for e in json.loads(EVENTS.read_text(encoding="utf-8")):
        if is_ad(e.get("title", "")):  # 광고성 이벤트는 Mr. Cards와 같이 뺌(tools/travel/ads.py)
            continue
        if e.get("status") not in ("active", "upcoming", "needs_review"):
            continue
        if (e.get("endsAt") or "9999") < TODAY:
            continue
        title = clean(e.get("title"))
        text = clean(e.get("benefitText") or e.get("description"))
        if (e.get("issuer"), title) in seen:
            continue
        seen.add((e.get("issuer"), title))
        if re.search(r"공식 진행 이벤트|상세 혜택 및 참여|확인 필요$", text):
            text = ""
        hay = f"{title} {text}"
        item = {
            "id": e["id"], "issuer": e.get("issuer") or "", "title": title,
            "text": "" if text == title or text in title else short(text, 90),
            "end": e.get("endsAt"), "url": page_url(e),
            "kind": e.get("kind"), "amount": e.get("cashbackAmount"),
        }
        for k, rx in RX.items():
            if not rx.search(hay):
                continue
            if k == "hotel" and HOTEL_SKIP.search(hay):
                continue
            out[k].append(item)
    for k in out:
        out[k].sort(key=lambda x: (x["end"] or "9999", x["issuer"]))
    return out


def rate_num(r):
    nums = [float(x) for x in re.findall(r"\d+(?:\.\d+)?", str(r or ""))]
    return max(nums) if nums else 0


# ----- 공항 발레파킹: 어느 공항에서, 어떤 조건(전월실적·횟수)으로 되는지 -----
# 표에 '공항발레파킹 서비스'·'티타늄 서비스' 같은 이름만 있으면 내 카드로 인천에서 되는지, 몇 번 되는지 알 수 없어서
# 선택 서비스(brand-services)·카드 DB의 값을 공항·조건 칸으로 나눠 넣습니다. 원문에 없는 값은 비워 둡니다(추측 안 함).
AIRPORTS = [
    ("인천", re.compile(r"인천|T[12](?!\d)|여객\s*터미널|터미널\s*[12]|[12]\s*터미널")),
    ("김포", re.compile(r"김포")),
    ("김해", re.compile(r"김해")),
    ("제주", re.compile(r"제주\s*(?:국제)?\s*공항")),
    ("청주", re.compile(r"청주")),
    ("대구", re.compile(r"대구\s*(?:국제)?\s*공항")),
]
VALET_WORD = re.compile(r"발레|발렛|주차\s*대행")
# '김포·김해 공항 발레는 NH카드 미제공'처럼 안 되는 공항을 적은 괄호·항목은 공항을 읽을 때 뺌
VALET_NEG = re.compile(r"미제공|제외|불가|제공하지|제공되지")
VALET_SPLIT = re.compile(r"\s+-\s+|\s*[;；\n]\s*|(?<=[.。])\s+")


def valet_airports(text):
    text = re.sub(r"\([^()]*\)", lambda m: " " if VALET_NEG.search(m.group(0)) else m.group(0), clean(text))
    text = " ; ".join(p for p in re.split(r"[;；]", text) if not VALET_NEG.search(p))
    return [name for name, rx in AIRPORTS if rx.search(text)]


def won_man(n):
    return f"{n // 10000:,}만원" if n % 10000 == 0 else f"{n:,}원"


def spend_text(n):
    """전월실적 조건. 0은 수집 양식에서 '실적 무관'(docs/data-update.md), None은 모름"""
    if n is None or not isinstance(n, int):
        return ""
    return "실적 무관" if n == 0 else f"전월 {won_man(n)} 이상"


def times_text(s, conds=""):
    parts = []
    if s.get("monthlyLimit"):
        parts.append(f"월 {s['monthlyLimit']}회")
    if s.get("annualLimit"):
        parts.append(f"연 {s['annualLimit']}회")
    t = "·".join(parts)
    shared = clean(s.get("sharedWith") or s.get("sharedLimitGroup") or "")
    if t and "호텔" in shared:
        t += "(호텔 발레와 통합)"
    if not t and re.search(r"(횟수|이용)\s*제한\s*없", conds + " " + shared):
        t = "횟수 제한 없음"
    return t


def service_term(s):
    """선택 서비스·카드 DB networkServices 한 줄 → {공항, 실적, 횟수}"""
    conds = " ; ".join(clean(c) for c in s.get("conditions") or [])
    shared = clean(s.get("sharedWith") or s.get("sharedLimitGroup"))
    text = " ; ".join([clean(s.get("title")), clean(s.get("coverage") or s.get("coverageText")), shared, conds])
    airports, times = valet_airports(text), times_text(s, conds)
    if len(airports) > 1 and times and "통합" in shared and "호텔" not in shared:
        times += "(공항 통합)"
    kind = "parking" if s.get("category") == "airport_parking" else "valet"
    spend = spend_text(s.get("minimumSpend"))
    if not spend and re.search(r"실적.{0,12}상이", conds):
        spend = "실적 조건은 카드마다 다름"
    return {"kind": kind, "what": "주차 할인" if kind == "parking" else "", "airports": airports, "spend": spend, "times": times}


# 우리카드 '공항 주차 할인'처럼 발레가 아니라 주차요금 할인인 혜택(원문에 '발레파킹 요금 … 할인 불가'가 같이 적혀 있어 발레로 잘못 읽혔음)
PARK_WHAT = re.compile(r"주차(?:장|요금)?\s*(\d+만\s*원)\s*이상\s*결제\s*시\s*(\d+만\s*원)\s*(?:청구\s*)?할인")
# 상품 페이지 표를 그대로 옮긴 '월 이용가능 횟수 연 이용가능 횟수 … 50만원 이상 2회 8회'
TABLE_TIMES = re.compile(r"월\s*이용\s*가능\s*횟수.{0,30}?연\s*이용\s*가능\s*횟수.{0,80}?(\d+)\s*회\s+(\d+)\s*회")


def benefit_term(b):
    """카드 혜택 원문 한 줄(구조 없음) → 발레·주차 문구가 있는 부분에서만 공항·횟수를 읽음"""
    t, d = clean(b.get("title")), clean(b.get("detail"))
    parking = "주차" in t and not VALET_WORD.search(t) and "라운지" not in t
    if parking or (VALET_WORD.search(t) and "라운지" not in t):
        text = t + " ; " + d[:300]
    else:  # '공항라운지 연 2회 - 공항/호텔 발레파킹'처럼 다른 혜택과 섞인 줄은 발레가 든 조각만
        text = " ; ".join(p for p in VALET_SPLIT.split(t + " ; " + d) if VALET_WORD.search(p) and not VALET_NEG.search(p))
    m = [(u, int(n)) for u, n in re.findall(r"(월|연|년)\s*(\d{1,2})\s*회", text)]
    lim = {"monthlyLimit": next((n for u, n in m if u == "월"), None), "annualLimit": next((n for u, n in m if u != "월"), None)}
    tt = TABLE_TIMES.search(text)
    if tt and not m:
        lim = {"monthlyLimit": int(tt.group(1)), "annualLimit": int(tt.group(2))}
    what = ""
    if parking:
        w = PARK_WHAT.search(d)
        what = f"주차 {w.group(1)} 이상 결제 시 {w.group(2)} 할인" if w else "주차 할인"
    ms = b.get("minimumSpend")
    return {"kind": "parking" if parking else "valet", "what": what, "airports": valet_airports(text),
            "spend": spend_text(ms) if ms else "", "times": times_text(lim, text)}


def merge_terms(terms):
    """같은 카드(같은 브랜드 안내)의 공항별 서비스를 종류·실적·횟수가 같은 것끼리 묶음"""
    out = []
    for t in terms:
        same = next((o for o in out if all(o[k] == t[k] for k in ("kind", "what", "spend", "times"))), None)
        if same:
            same["airports"] += [a for a in t["airports"] if a not in same["airports"]]
            same["single"] = same["single"] and len(t["airports"]) == 1
        else:
            out.append({**t, "airports": list(t["airports"]), "single": len(t["airports"]) == 1})
    order = [a for a, _ in AIRPORTS]
    for o in out:
        o["airports"].sort(key=order.index)
        # 공항 하나씩인 서비스(인천 월 3회 + 김포 월 3회)를 한 줄로 묶었으면 '공항마다'를 붙여 통합 횟수로 읽히지 않게
        if o.pop("single") and len(o["airports"]) > 1 and o["times"]:
            o["times"] = "공항마다 " + o["times"]
    return out


def cards_index():
    raw = json.loads(gzip.decompress(CARDS.read_bytes()))
    cards = raw if isinstance(raw, list) else raw["cards"]
    lounge, dutyfree, valet, seen = [], [], [], set()
    for c in cards:
        family = c.get("familyName") or c["name"]
        key = (c["issuer"], family)
        if key in seen:
            continue
        seen.add(key)
        base = {"id": c["id"], "issuer": c["issuer"], "name": family, "type": {"credit": "신용", "prepaid": "선불"}.get(c.get("type"), "체크"),
                "fee": c.get("annualFeeMin")}
        # 라운지: 국제브랜드 서비스 + 카드 혜택 원문
        items = []
        for s in c.get("networkServices") or []:
            if s.get("category") == "airport_lounge":
                cond = " · ".join(s.get("conditions") or [])
                items.append({"title": clean(s.get("title")), "text": short(s.get("coverageText") or cond, 110),
                              "arrival": bool(ARRIVAL.search(f"{s.get('title')} {cond}"))})
        for b in c.get("benefits") or []:
            t, d = clean(b.get("title")), clean(b.get("detail"))
            if "라운지" not in t + d or NOT_AIRPORT.search(t) or not AIRPORT_LOUNGE.search(t + " " + d[:200]):
                continue
            # 라운지 문장만 문장··// 경계에 맞춰 잘라서 보여 줌(단어 중간에서 시작하지 않게)
            sent = lounge_sentence(d) or d
            if LOUNGE_FNB.search(t + " " + sent) and not LOUNGE_ENTRY.search(t + " " + sent):
                continue
            items.append({"title": t, "text": short(sent, 110), "arrival": bool(ARRIVAL.search(t + " " + d))})
        if items:
            text = " ".join(i["title"] + " " + i["text"] for i in items)
            lounge.append({**base, "items": items[:4], "arrival": any(i["arrival"] for i in items),
                           "overseas": bool(OVERSEAS.search(text)), "domestic": bool(DOMESTIC.search(text)) or not OVERSEAS.search(text)})
        # 면세점 할인·적립
        for b in c.get("benefits") or []:
            t = clean(b.get("title"))
            if "면세" in t:
                n = rate_num(b.get("rate") or t)
                if n > 50 or "바우처" in t:  # 바우처·연 한도 청구할인은 면세점 할인율이 아님
                    continue
                dutyfree.append({**base, "title": short(t, 60), "rate": clean(b.get("rate")) or "", "n": n})
                break
        # 공항 발레·주차: 카드 DB의 국제브랜드 서비스(구조화) → 없으면 혜택 원문
        svc = [s for s in c.get("networkServices") or [] if s.get("category") == "airport_valet"]
        if svc:
            prog = " ".join(x for x in (svc[0].get("network"), svc[0].get("tier")) if x)
            valet.append({**base, "prog": prog, "terms": merge_terms([service_term(s) for s in svc])})
        else:
            for b in c.get("benefits") or []:
                t, d = clean(b.get("title")), clean(b.get("detail"))
                if re.search(r"공항.{0,6}(발레|주차)|주차대행", t + " " + d[:300]):
                    valet.append({**base, "prog": "", "terms": merge_terms([benefit_term(b)])})
                    break
    lounge.sort(key=lambda x: (not x["overseas"], x["issuer"], x["name"]))
    dutyfree.sort(key=lambda x: (-x["n"], x["issuer"]))
    for x in dutyfree:
        del x["n"]
    return lounge, dutyfree, valet


NETS = ["Visa", "Mastercard", "American Express", "UnionPay", "JCB", "Diners Club"]


def prog_label(progs):
    """['Visa Platinum', 'American Express Platinum'] → 'Visa·AMEX Platinum' (등급이 같으면 묶음)"""
    parts = []
    for p in dict.fromkeys(re.sub(r"\s+\d+$", "", p) for p in progs):  # 'Mastercard World 02'(안내문 번호) → 'Mastercard World'
        net = next((n for n in NETS if p.startswith(n)), "")
        parts.append((net.replace("American Express", "AMEX"), p[len(net):].strip()) if net else ("", p))
    tiers = {t for _, t in parts}
    if len(parts) > 1 and len(tiers) == 1 and all(n for n, _ in parts):
        return "·".join(n for n, _ in parts) + " " + tiers.pop()
    return " / ".join(f"{n} {t}".strip() for n, t in parts)


def merge_valet_rows(valet):
    """같은 카드가 브랜드만 다르고 조건이 같으면 한 줄로(브랜드 이름은 모아서), 주차 할인 줄은 같은 카드의 발레 줄에 붙임"""
    out, by = [], {}
    for c in sorted(valet, key=lambda x: (x["issuer"], x["name"], x["prog"])):
        key = (c["issuer"], c["name"], json.dumps(c["terms"], ensure_ascii=False, sort_keys=True))
        if key in by:
            r = by[key]
            r["progs"] += [c["prog"]] if c["prog"] and c["prog"] not in r["progs"] else []
            r["id"] = r["id"] or c["id"]
        else:
            by[key] = {**c, "progs": [c["prog"]] if c["prog"] else []}
            out.append(by[key])
    for c in [x for x in out if not x["progs"] and all(t["kind"] == "parking" for t in x["terms"])]:
        mate = next((x for x in out if x is not c and (x["issuer"], x["name"]) == (c["issuer"], c["name"])), None)
        if mate:
            mate["terms"] = mate["terms"] + c["terms"]
            out.remove(c)
    for c in out:
        c["prog"] = prog_label(c.pop("progs"))
    return out


def hotel_chain_events():
    data = json.loads(HOTEL_EVENTS.read_text(encoding="utf-8"))
    out = [{"id": e["id"], "brand": e["brand"], "title": e["title"], "text": e.get("benefit") or "",
            # 등록·예약 마감(bookBy)이 남았으면 그날이 행동 마감
            "end": e["bookBy"] if (e.get("bookBy") or "") >= TODAY else e.get("endsAt"),
            "url": e.get("url"), "register": bool(e.get("register"))}
           for e in data.get("events", []) if (e.get("endsAt") or "9999") >= TODAY]
    out.sort(key=lambda x: x["end"] or "9999")
    return out


def vendor_events():
    """항공사·면세점·여행사 자체 이벤트 (data/inbox/travel-events)"""
    if not VENDOR.exists():
        return {}
    out = {}
    for e in json.loads(VENDOR.read_text(encoding="utf-8")).get("events", []):
        if e["end"] < TODAY:
            continue
        out.setdefault(e["vendorType"], []).append({"id": e["id"], "issuer": "", "brand": e["vendor"], "title": e["title"], "text": e["text"],
                                                    "end": e["end"], "url": e["url"], "vendor": True})
    return out


def brand_cards():
    """국제브랜드·카드사 선택 서비스(data/inbox/brand-services)에서 공항 라운지·공항 발레 되는 카드"""
    if not BRAND.exists():
        return [], []
    lounge, valet = [], []
    for g in json.loads(BRAND.read_text(encoding="utf-8")).get("programs", []):
        for s in g["services"]:
            base = {"issuer": g["issuer"], "program": f"{g['brand']} {g['tier']}", "cards": g["cards"], "ids": g.get("catalogIds") or [], "url": g["url"]}
            text = " ".join([s["title"], s.get("coverage") or "", *(s.get("conditions") or [])])
            if s["category"] == "airport_lounge":
                lounge.append({**base, "title": s["title"], "text": short(text, 110), "overseas": bool(OVERSEAS.search(text)), "domestic": bool(DOMESTIC.search(text)) or not OVERSEAS.search(text)})
            elif s["category"] in ("airport_valet", "airport_parking"):
                valet.append({**base, "term": service_term(s)})
    return lounge, valet


def main():
    ev = card_events()
    lounge, dutyfree, valet = cards_index()
    vend = vendor_events()
    b_lounge, b_valet = brand_cards()
    # 선택 서비스로 라운지가 되는 카드: 카드 DB에 없는 카드만 덧붙임
    have = {c["id"] for c in lounge}
    for x in b_lounge:
        for i, name in enumerate(x["cards"]):
            cid = x["ids"][i] if i < len(x["ids"]) else None
            if cid and cid in have:
                continue
            lounge.append({"id": cid or "", "issuer": x["issuer"], "name": name, "type": "", "fee": None, "arrival": bool(ARRIVAL.search(x["text"])),
                           "overseas": x["overseas"], "domestic": x["domestic"], "items": [{"title": f"{x['program']} · {x['title']}", "text": x["text"], "arrival": False}]})
    # 선택 서비스로 공항 발레가 되는 카드: 카드 DB 국제브랜드 서비스에 발레가 없는 카드만. 같은 카드·같은 브랜드 안내의 공항별 서비스(인천·김포·김해)는 한 줄로.
    # 카드 혜택 원문에서 읽은 발레 줄('티타늄 서비스')은 같은 카드의 선택 서비스 안내가 있으면 그쪽(공항·횟수가 적힌 쪽)으로 바꿈
    brand_ids = {cid for x in b_valet for cid in x["ids"] if cid}
    valet = [c for c in valet if c["prog"] or c["id"] not in brand_ids or any(t["kind"] == "parking" for t in c["terms"])]
    have_v = {c["id"] for c in valet if c["prog"]}
    extra = {}
    for x in b_valet:
        for i, name in enumerate(x["cards"]):
            cid = x["ids"][i] if i < len(x["ids"]) else None
            if cid and cid in have_v:
                continue
            row = extra.setdefault((x["issuer"], name, x["program"]), {"id": cid or "", "issuer": x["issuer"], "name": name, "type": "", "fee": None,
                                                                       "prog": x["program"], "terms": []})
            row["id"] = row["id"] or cid or ""
            row["terms"].append(x["term"])
    for row in extra.values():
        row["terms"] = merge_terms(row["terms"])
        valet.append(row)
    valet = merge_valet_rows(valet)
    out = {
        "built": TODAY,
        "air": {"events": vend.get("airline", []) + vend.get("ota", []) + ev["air"], "links": [{"name": n, "url": u} for n, u in AIRLINES]},
        "hotel": {"chains": hotel_chain_events(), "events": ev["hotel"]},
        "move": {"events": vend.get("airport", []) + ev["move"], "valet": valet},
        "dutyfree": {"events": vend.get("dutyfree", []) + ev["dutyfree"], "cards": dutyfree, "links": [{"name": n, "url": u} for n, u in DUTY_FREE]},
        "lounge": {"events": ev["lounge"], "cards": lounge},
    }
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("여행준비:", {k: (len(v.get("events", [])), len(v.get("cards", v.get("valet", v.get("chains", []))))) for k, v in out.items() if isinstance(v, dict)})


if __name__ == "__main__":
    main()
