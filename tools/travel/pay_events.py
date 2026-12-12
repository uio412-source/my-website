"""Mr. Hotel & Travel '여행지' 탭의 해외결제 카드·페이 이벤트 → travel/pay-events.json

  python tools/travel/pay_events.py

- 입력: paymorevent/data/events.json (카드사 이벤트 DB, 배포 때 data/inbox가 합쳐진 뒤 — 간편결제사 행사는 `channel`이
        네이버페이·카카오페이·토스페이)
- 출력: travel/pay-events.json (배포 때 다시 만듦. 저장소의 파일은 미리보기용 스냅샷)
- 뽑는 기준: 이미 가진 카드로 해외에서 결제할 때 받는 행사(`kind: card`)만. 새 발급 지원금(`cashback`)·광고성(`ads.is_ad`)·
  공식 목록 안내(`official_hub`)·끝난 행사는 뺍니다. 항공권·호텔 예약·면세점·라운지 행사는 '여행준비' 탭(prep.py)이 맡으므로
  여기서는 빼고, 현지 결제(해외 가맹점·현지 결제·해외 ATM·국가별 가맹점·유니온페이/JCB/알리페이 등)만 남깁니다.
- 나라 표시: 제목·혜택 문구에 나라 이름이 있으면 `places`에 travel/places.json의 id(JP·CN…)를 넣어, 화면에서 고른 나라의
  행사를 먼저 보여 줍니다. 없으면 해외 전체.
뽑는 키워드는 아래 OVERSEAS·SKIP·PLACES에서 고칩니다. 바꾸면 docs/data-update.md 0장 Travel 줄도 같이 고칩니다.
"""
import json, re
from datetime import datetime, timedelta, timezone
from pathlib import Path

from ads import is_ad, page_url
from prep import RX as PREP_RX, clean, short

ROOT = Path(__file__).resolve().parents[2]
EVENTS = ROOT / "paymorevent/data/events.json"
OUT = ROOT / "travel/pay-events.json"
NOW = datetime.now(timezone.utc) + timedelta(hours=9)
TODAY = NOW.strftime("%Y-%m-%d")
SOON = (NOW + timedelta(days=14)).strftime("%Y-%m-%d")  # 2주 안에 시작하는 행사는 '예정'으로 같이

PAY_CHANNELS = {"네이버페이": "네이버페이", "카카오페이": "카카오페이", "토스페이": "토스페이", "토스": "토스페이"}
# 카드사 공식 목록에 걸린 간편결제 결제 행사(예: 'OO카드로 토스페이 해외 결제 시'). 'OO페이 포인트 드려요'처럼 보상만 페이 포인트인 건 카드사 행사.
PAY_IN_TITLE = re.compile(r"(네이버|카카오|토스)\s*페이\s*(로|에서|에|를|등록|해외|현지|결제)", re.I)
# 현지(해외) 결제 행사
OVERSEAS = re.compile(
    r"해외|외화|현지|트래블|ATM|유니온\s*페이|union\s*pay|JCB|알리\s*페이|alipay|위챗\s*페이|wechat|"
    r"일본|중국|홍콩|마카오|대만|베트남|태국|싱가포르|필리핀|말레이시아|인도네시아|미국|하와이|괌|사이판|캐나다|호주|"
    r"유럽|프랑스|이탈리아|스페인|영국|스위스|튀르키예|두바이|돈키호테|빅\s*카메라|bic\s*camera|H\s*Mart|그랩|grab|우버|uber|디디|didi",
    re.I)
# 여행과 먼 해외 결제(직구·구독)와 카드 발급 홍보
SKIP = re.compile(
    r"직구|배송\s*대행|배송비|몰테일|아이포터|구독|챗\s*GPT|클로드|넷플릭스|유튜브|아마존|NordVPN|VPN|쇼핑몰?|마이아멕스|쿠팡|"
    r"발급|신규\s*회원|연회비|분할|여행자?\s*보험|체류\s*보험|투어|패키지|전세기|골프|일출|국내|KTX|SRT|트래블\s*버킷|"
    r"展|전시|미술|뮤지엄|공연|콘서트|멤버십|렌탈카|렌터카|에어비앤비|airbnb|hotels\.com|마이리얼트립|라쿠텐|트립닷컴|아고다|"
    r"클룩|klook|kkday|여행사|공항|주차|프라이빗\s*밴|리무진", re.I)
# 나라 이름 → travel/places.json id
PLACES = [
    ("JP", r"일본|도쿄|오사카|후쿠오카|돈키호테|빅\s*카메라|bic\s*camera|엔화|JPY"),
    ("CN", r"중국|상하이|베이징|위안|CNY|알리\s*페이|alipay|위챗"),
    ("TW", r"대만|타이베이"), ("HK", r"홍콩|circle\s*k"), ("MO", r"마카오"),
    ("VN", r"베트남|다낭|하노이|호치민|나트랑"), ("TH", r"태국|방콕|푸켓"), ("PH", r"필리핀|세부|마닐라"),
    ("SG", r"싱가포르"), ("MY", r"말레이시아|코타키나발루"), ("ID", r"인도네시아|발리"),
    ("GU", r"괌|사이판"), ("AU", r"호주|시드니"), ("NZ", r"뉴질랜드"),
    ("US", r"미국|뉴욕|로스앤젤레스|\bLA\b|H\s*Mart"), ("HI", r"하와이"), ("CA", r"캐나다"),
    ("FR", r"프랑스|파리"), ("IT", r"이탈리아|로마"), ("ES", r"스페인|바르셀로나"), ("GB", r"영국|런던"),
    ("CH", r"스위스"), ("TR", r"튀르키예|터키|이스탄불"), ("AE", r"두바이|아랍에미리트|UAE"),
]
PLACES = [(pid, re.compile(rx, re.I)) for pid, rx in PLACES]
GENERIC_BENEFIT = re.compile(r"^(카드사 이벤트 안내|공식 혜택·이벤트 확인|공식 진행 이벤트 · 상세 혜택 및 참여 조건 확인)?$")


def booking_or_airport(text):
    """항공권·호텔 예약·면세점·라운지는 여행준비 탭 몫(그랩·우버 같은 현지 이동은 여기 남김)."""
    return any(PREP_RX[k].search(text) for k in ("air", "hotel", "dutyfree", "lounge"))


def pick(e):
    if e.get("kind") != "card" or e.get("status") in ("expired", "official_hub"):
        return None
    end, start = e.get("endsAt"), e.get("startsAt")
    if end and end < TODAY:
        return None
    if start and start > SOON:
        return None
    title = clean(e.get("title"))
    benefit = clean(e.get("benefitText"))
    text = f"{title} {benefit} {clean(e.get('category'))}"
    if not title or is_ad(title) or SKIP.search(f"{title} {benefit}"):
        return None
    if not OVERSEAS.search(text) or booking_or_airport(f"{title} {benefit}"):
        return None
    channel = PAY_CHANNELS.get((e.get("channel") or "").strip(), "")
    if not channel:
        m = PAY_IN_TITLE.search(title)
        if m and not re.search(r"페이\s*포인트", title[m.start():m.end() + 4]):
            channel = m.group(1) + "페이"
    places = [pid for pid, rx in PLACES if rx.search(f"{title} {benefit}")]
    # 혜택 문구가 제목을 되풀이만 하면(제목 일부·끝 문장부호만 다름) 화면에 두 번 보이지 않게 비움
    squash = lambda t: re.sub(r"[\s!·,.~?\[\]()]", "", t).lower()
    if GENERIC_BENEFIT.match(benefit) or not squash(benefit) or squash(benefit) in squash(title):
        benefit = ""
    return {
        "id": e.get("id"),
        "issuer": e.get("issuer") or "",
        "channel": channel,  # 비면 카드사 공식, 아니면 간편결제사 단독 행사
        "title": short(title, 70),
        "benefit": short(benefit, 60),
        "start": start if start and start > TODAY else None,
        "end": end,
        "register": bool(e.get("entryRequired")),
        "places": places,
        "url": page_url(e),
    }


def main():
    events = json.loads(EVENTS.read_text(encoding="utf-8"))
    rows = []
    for e in events:
        r = pick(e)
        if not r:
            continue
        # 같은 카드사·마감에 제목이 같거나 한쪽이 다른 쪽 앞부분(예: '… 10% 혜택' / '… 10% 혜택 제공')이면 하나만
        t = re.sub(r"[\s!·,.~?]", "", r["title"]).lower()
        dup = next((x for x in rows if x["issuer"] == r["issuer"] and x["end"] == r["end"]
                    and (lambda u: u.startswith(t) or t.startswith(u))(re.sub(r"[\s!·,.~?]", "", x["title"]).lower())), None)
        if dup:
            if not dup["benefit"] and r["benefit"]:
                dup["benefit"] = r["benefit"]
            continue
        rows.append(r)
    rows.sort(key=lambda r: (r["start"] is not None, r["end"] or "9999-12-31", r["issuer"], r["title"]))
    out = {"built": TODAY, "count": len(rows), "events": rows}
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    pay = sum(1 for r in rows if r["channel"])
    print(f"해외결제 이벤트 {len(rows)}건(간편결제사 {pay}) → {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
