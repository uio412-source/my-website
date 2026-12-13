"""간편결제사(네이버페이·페이코·토스페이) 공식 페이지에서 해외결제 혜택을 모아 travel/pay-events-pay.json으로 저장한다.

  python tools/travel/pay_events_pay.py

- 입력: 각사 공식 페이지(공지·쿠폰·혜택 정리)
    · 네이버페이 공지(이벤트): https://pay.naver.com/member/notice?categoryCode=EVENT
    · PAYCO 쿠폰 목록: https://coupons.payco.com/coupon-list
    · 토스페이 월간 혜택 정리: https://toss.im/tossfeed/article/tosspay-promotion
- 출력: travel/pay-events-pay.json  (travel-events.js가 pay-events.json과 합쳐 화면에 뿌린다)
- 원칙: 공식 페이지에 실제로 적힌 것만 넣는다. 기간이 지난 항목은 버린다. 해외·여행 관련만 남긴다.
  페이지가 막히거나 구조가 바뀌면 그 출처만 조용히 건너뛰고 나머지를 쓴다(빌드는 계속).
"""
import json
import re
import sys
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "travel/pay-events-pay.json"
PLACES = ROOT / "travel/places.json"

NOW = datetime.now(timezone.utc) + timedelta(hours=9)
TODAY = NOW.strftime("%Y-%m-%d")
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/126.0 Safari/537.36")

# 해외·여행 결제 맥락만 남긴다(국내 가맹점 할인은 '해외이벤트' 화면과 무관).
OVERSEAS = re.compile(
    r"해외|외화|현지|트래블|면세|공항|환전|라운지|유니온\s*페이|union\s*pay|JCB|알리\s*페이|alipay|위챗|wechat|"
    r"일본|중국|홍콩|마카오|대만|베트남|태국|싱가포르|필리핀|말레이시아|인도네시아|미국|하와이|괌|사이판|캐나다|호주|"
    r"유럽|프랑스|이탈리아|스페인|영국|스위스|튀르키예|두바이|오사카|도쿄|방콕|다낭|하노이|호치민|세부|발리|"
    r"돈키호테|빅\s*카메라|bic\s*camera|H\s*Mart|그랩|grab|우버|uber|아고다|agoda|부킹|booking|익스피디아|클룩|klook|"
    r"항공|airline|호텔|hotel", re.I)

COUNTRY = [
    ("JP", r"일본|오사카|도쿄|교토|삿포로|후쿠오카|돈키호테|빅\s*카메라|bic\s*camera"),
    ("CN", r"중국|상하이|베이징|선전|광저우|알리페이|위챗"),
    ("HK", r"홍콩|마카오"),
    ("TW", r"대만|타이베이"),
    ("VN", r"베트남|다낭|하노이|호치민|푸꾸옥"),
    ("TH", r"태국|방콕|치앙마이|푸켓"),
    ("SG", r"싱가포르"),
    ("PH", r"필리핀|세부|보라카이"),
    ("MY", r"말레이시아|쿠알라룸푸르"),
    ("ID", r"인도네시아|발리"),
    ("US", r"미국|하와이|괌|사이판|뉴욕|LA|라스베이거스"),
    ("AU", r"호주|시드니"),
    ("AE", r"두바이|아랍에미리트"),
    ("TR", r"튀르키예|터키|이스탄불"),
    ("FR", r"프랑스|파리"),
    ("IT", r"이탈리아|로마|밀라노"),
    ("ES", r"스페인|바르셀로나"),
    ("GB", r"영국|런던"),
]


def fetch(url: str, timeout: int = 30) -> str:
    # 일부 사이트(PAYCO)는 파이썬 기본 TLS로 거절한다. curl이 있으면 curl로 받는다.
    try:
        import subprocess
        out = subprocess.run(
            ["curl", "-sL", "--compressed", "--max-time", str(timeout), "-A", UA, url],
            capture_output=True, check=True).stdout
        if out:
            raw = out
            for enc in ("utf-8", "euc-kr"):
                try:
                    return raw.decode(enc)
                except UnicodeDecodeError:
                    continue
            return raw.decode("utf-8", "ignore")
    except Exception:
        pass
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "ko,en;q=0.8"})
    with urllib.request.urlopen(req, timeout=timeout) as response:
        raw = response.read()
    for enc in ("utf-8", "euc-kr"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", "ignore")


def clean(text: str) -> str:
    text = re.sub(r"<[^>]+>", " ", text)
    text = text.replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">").replace("&#39;", "'").replace("&quot;", '"')
    return re.sub(r"\s+", " ", text).strip()


def places_of(text: str):
    found = []
    for pid, rx in COUNTRY:
        if re.search(rx, text, re.I):
            found.append(pid)
    return found


def month_end(day: datetime) -> str:
    nxt = (day.replace(day=28) + timedelta(days=4)).replace(day=1)
    return (nxt - timedelta(days=1)).strftime("%Y-%m-%d")


def keep(title: str) -> bool:
    return bool(OVERSEAS.search(title))


def add(events, seen, *, eid, issuer, title, benefit, start, end, url, channel=""):
    key = re.sub(r"\s+", "", title)[:60]
    if not title or not url or eid in seen or key in seen:
        return
    if end and end < TODAY:  # 이미 끝난 행사
        return
    seen.add(eid); seen.add(key)
    events.append({
        "id": eid, "issuer": issuer, "channel": channel, "title": title, "benefit": benefit or title,
        "start": start, "end": end, "register": False, "places": places_of(title + " " + (benefit or "")), "url": url,
    })


def collect_payco(events, seen):
    html = fetch("https://coupons.payco.com/coupon-list")
    rows = [r for r in html.split("<tr") if "event-detail" in r]
    for row in rows:
        cells = re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)
        if len(cells) < 4:
            continue
        merchant = clean(cells[0])
        rate = clean(cells[1])
        period = clean(cells[3])
        kind = clean(cells[5]) if len(cells) > 5 else ""
        detail = re.search(r"event-detail/([A-Za-z0-9]+)", row)
        if not merchant or not detail:
            continue
        title = f"{merchant} {rate} {kind}".strip()
        if not keep(title + " " + merchant):
            continue
        m = re.search(r"~?\s*(\d{2})-(\d{2})-(\d{2})", period)
        end = f"20{m.group(1)}-{m.group(2)}-{m.group(3)}" if m else None
        add(events, seen, eid=f"payco-{detail.group(1)}", issuer="페이코", title=title,
            benefit=f"{merchant} {rate} {kind}".strip(), start=None, end=end,
            url=f"https://coupons.payco.com/event-detail/{detail.group(1)}")
    return len(rows)


def collect_naver_notice(events, seen):
    html = fetch("https://pay.naver.com/member/notice?categoryCode=EVENT")
    items = re.findall(
        r'href="(/member/notice/(\d+)[^"]*)"[^>]*>\s*<strong[^>]*>(.*?)</strong>.*?'
        r'(?:공지 일자 및 시간</span>)?(\d{4}-\d{2}-\d{2})', html, re.S)
    for href, nid, raw_title, posted in items:
        title = clean(raw_title)
        if not title or not keep(title):
            continue
        # 제목에 적힌 기간 (12/14~12/31) 또는 (~12/31)
        end = None
        if re.search(r"\(\s*\d{1,2}월\s*\)", title):  # '(12월)' 같은 표기는 그 달 말일까지
            end = month_end(NOW)
        m = re.search(r"[\(~]\s*(\d{1,2})/(\d{1,2})", title)
        if m:
            month, day = int(m.group(1)), int(m.group(2))
            year = NOW.year if month >= NOW.month else NOW.year + 1
            end = f"{year}-{month:02d}-{day:02d}"
        add(events, seen, eid=f"npay-{nid}", issuer="네이버페이", title=title,
            benefit="네이버페이 공지 이벤트", start=posted, end=end,
            url=f"https://pay.naver.com{href}")
    return len(items)


def collect_toss(events, seen):
    url = "https://toss.im/tossfeed/article/tosspay-promotion"
    html = fetch(url)
    text = clean(html)
    m = re.search(r"(20\d{2})년\s*(\d{1,2})월\s*토스페이\s*자동\s*할인", text)
    if not m:
        return 0
    year, month = int(m.group(1)), int(m.group(2))
    start = f"{year}-{month:02d}-01"
    end = month_end(datetime(year, month, 1))
    names = [n for n in ["맥도날드", "아고다", "클룩", "지그재그", "더블유컨셉", "KB국민카드"] if n in text]
    benefit = " 자동 할인·적립" + (f" · {', '.join(names[:4])}" if names else "")
    add(events, seen, eid=f"tosspay-{year}-{month:02d}", issuer="토스페이",
        title=f"{year}년 {month}월 토스페이 자동 할인·적립 혜택", benefit=benefit.strip(),
        start=start, end=end, url=url)
    return 1


def main() -> int:
    events, seen = [], set()
    stats = {}
    for name, fn in (("payco", collect_payco), ("naver", collect_naver_notice), ("toss", collect_toss)):
        try:
            stats[name] = fn(events, seen)
        except Exception as exc:  # 한 출처가 막혀도 나머지는 살린다
            print(f"pay_events_pay: {name} 실패({exc}) → 건너뜀", file=sys.stderr)
            stats[name] = -1
    events.sort(key=lambda e: (e.get("end") or "9999", e["title"]))
    payload = {"built": NOW.strftime("%Y-%m-%dT%H:%M:%S+09:00"), "count": len(events), "events": events}
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"pay_events_pay: {len(events)}건 저장 → {OUT.relative_to(ROOT)}  (원본 {stats})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
