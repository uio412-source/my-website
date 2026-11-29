"""Hot-deal validation and publishing. No network I/O."""
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
import re
import unicodedata
from urllib.parse import parse_qsl, unquote, urlencode, urlsplit, urlunsplit

CATEGORIES = {"gift-card", "electronics", "subscription", "other"}
CURRENCIES = {"KRW", "USD", "EUR", "JPY", "GBP", "CAD", "AUD"}
# Exact direct merchant hosts only. Expand with normal code review.
MERCHANT_PATHS = {
    "www.apple.com": r"/(?:kr/)?shop/buy-[a-z0-9-]+(?:/[a-z0-9-]+)*/?",
    "apple.com": r"/(?:kr/)?shop/buy-[a-z0-9-]+(?:/[a-z0-9-]+)*/?",
    "www.samsung.com": r"/(?:sec|us)/[a-z0-9-]+(?:/[a-z0-9-]+){1,7}/?",
    "www.lge.co.kr": r"/[a-z0-9-]+/[a-z0-9-]+/?",
    "www.coupang.com": r"/vp/products/[1-9][0-9]*/?",
    "www.11st.co.kr": r"/products/[1-9][0-9]*/?",
    "item.gmarket.co.kr": r"/Item/?",
    "www.ssg.com": r"/item/itemView\.ssg",
    "www.lotteon.com": r"/p/product/[A-Za-z0-9_-]+/?",
    "www.costco.co.kr": r"/(?:[^/]+/){1,8}p/[A-Za-z0-9_-]+/?",
    "www.amazon.com": r"/(?:[A-Za-z0-9_-]+/)?dp/[A-Z0-9]{10}/?",
    "www.bestbuy.com": r"/site/[A-Za-z0-9_-]+/[1-9][0-9]*\.p/?",
    "www.walmart.com": r"/ip/(?:[A-Za-z0-9_-]+/)?[1-9][0-9]*/?",
    "www.microsoft.com": r"/(?:ko-kr|en-us)/(?:d|microsoft-365)/[A-Za-z0-9_-]+(?:/[A-Za-z0-9_-]+)*/?",
    "www.adobe.com": r"/(?:kr/)?(?:creativecloud/plans|products/[A-Za-z0-9_-]+)\.html",
    "www.netflix.com": r"/(?:kr/)?plans/?",
    "www.disneyplus.com": r"/(?:ko-kr/)?(?:plans|subscription)/?",
    "one.google.com": r"/(?:about/(?:google-ai-plans|plans)|intl/ko_kr/about/google-ai-plans)/?",
    "www.youtube.com": r"/premium/?",
    "www.spotify.com": r"/(?:kr-ko/|us/)?premium/?",
    "store.steampowered.com": r"/app/[1-9][0-9]*(?:/[^/]+)?/?",
}
COMMUNITY_HOSTS = {
    "ppomppu": {"ppomppu.co.kr", "www.ppomppu.co.kr", "m.ppomppu.co.kr"},
    "fmkorea": {"fmkorea.com", "www.fmkorea.com", "m.fmkorea.com"},
    "slickdeals": {"slickdeals.net", "www.slickdeals.net"},
    "ruliweb": {"bbs.ruliweb.com", "www.ruliweb.com", "m.ruliweb.com"},
    "damoang": {"damoang.net", "www.damoang.net"},
}
PRODUCT_KEYS = {"itemid", "vendoritemid", "goodscode", "productid", "prdno", "sku"}
ID = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")
DATE = re.compile(r"\d{4}-\d{2}-\d{2}", re.ASCII)
QUERY_VALUE = re.compile(r"[A-Za-z0-9_-]{1,80}")
KST = timezone(timedelta(hours=9))
MAX_FRESHNESS_DAYS = 1  # verification day plus next calendar day in Korea
FIELDS = {"id", "title", "category", "price", "currency", "summary", "url", "community",
          "communityUrl", "verifiedAt", "endsAt", "status"}


def kst_today():
    return datetime.now(KST).date()


def as_day(value):
    if isinstance(value, str) and DATE.fullmatch(value):
        try:
            ans = date.fromisoformat(value)
            if 2000 <= ans.year <= 2099:
                return ans
        except ValueError:
            pass
    return None


def plain(value, low, high):
    return (isinstance(value, str) and value == value.strip() and low <= len(value) <= high
            and not any(unicodedata.category(ch).startswith("C") or ch in "<>" for ch in value)
            and not re.search(r"(?:https?://|www\.)", value, re.I))


def safe_https(value):
    if not isinstance(value, str) or not value.startswith("https://") or len(value) > 500:
        return None
    try:
        if re.search(r"[\s\\\x00-\x1f\x7f]", value) or "#" in value:
            return None
        u = urlsplit(value)
        if not u.hostname or u.netloc != u.hostname or not re.fullmatch(r"[a-z0-9.-]+", u.hostname):
            return None  # no credentials, ports, obfuscated hosts or userinfo
        decoded = unquote(u.path, errors="strict")
        if (re.search(r"[:?#%\\\x00-\x1f\x7f]", decoded) or "//" in decoded
                or any(seg in (".", "..") for seg in decoded.split("/"))
                or re.search(r"%(?:2f|5c)", u.path, re.I)
                or re.search(r"(?:^|/)(?:redirect|outbound|affiliate|click|track|goto|link|login|signin|checkout|cart|search)(?:[./_-]|$)", decoded, re.I)):
            return None
        pairs = parse_qsl(u.query, keep_blank_values=True, strict_parsing=True, max_num_fields=8)
        if any(not QUERY_VALUE.fullmatch(v) for _, v in pairs) or len({k.lower() for k, _ in pairs}) != len(pairs):
            return None
        return u, pairs
    except (ValueError, UnicodeError):
        return None


def merchant_key(value):
    safe = safe_https(value)
    if not safe:
        return None
    u, pairs = safe
    route = MERCHANT_PATHS.get(u.hostname)
    if route is None or not re.fullmatch(route, unquote(u.path, errors="strict")):
        return None
    if u.hostname == "store.steampowered.com":
        app = re.fullmatch(r"/app/([1-9][0-9]*)(?:/[^/]+)?/?", u.path)
        if not app or any((k, v) not in {("cc", "kr"), ("l", "koreana")} for k, v in pairs):
            return None
        return "https://store.steampowered.com/app/" + app[1]
    if u.hostname in {"one.google.com", "www.youtube.com"} and pairs:
        return None
    if any(k.lower() not in PRODUCT_KEYS for k, _ in pairs):
        return None
    if u.hostname in {"item.gmarket.co.kr", "www.ssg.com"} and not pairs:
        return None
    host = u.hostname.removeprefix("www.")
    path = unquote(u.path, errors="strict").rstrip("/")
    return urlunsplit(("https", host, path, urlencode(sorted((k.lower(), v) for k, v in pairs)), ""))


def community_permalink(name, value):
    if not isinstance(name, str) or name not in COMMUNITY_HOSTS:
        return False
    safe = safe_https(value)
    if not safe:
        return False
    u, pairs = safe
    if u.hostname not in COMMUNITY_HOSTS[name]:
        return False
    q = dict(pairs)
    if name == "ppomppu":
        return (u.path == "/zboard/view.php" and set(q) == {"id", "no"}
                and q["id"] in {"ppomppu", "ppomppu4"} and bool(re.fullmatch(r"[1-9][0-9]*", q["no"])))
    if name == "fmkorea":
        return (not q and bool(re.fullmatch(r"/[1-9][0-9]*/?", u.path))) or (
            u.path == "/index.php" and set(q) == {"mid", "document_srl"} and q["mid"] == "hotdeal"
            and bool(re.fullmatch(r"[1-9][0-9]*", q["document_srl"])))
    if name == "ruliweb":
        return not q and bool(re.fullmatch(r"/market/board/1020/read/[1-9][0-9]*/?", u.path))
    if name == "damoang":
        return not q and bool(re.fullmatch(r"/economy/[1-9][0-9]*/?", u.path))
    return not q and bool(re.fullmatch(r"/f/[1-9][0-9]*(?:-[A-Za-z0-9_%-]+)?/?", u.path))


def valid_price(value, currency):
    if value is None:
        return currency is None
    if not isinstance(currency, str) or currency not in CURRENCIES or type(value) not in (int, float):
        return False
    if not 0 < value <= 100_000_000:
        return False  # bool, NaN, infinity and placeholder zero cannot pass
    amount = Decimal(str(value))
    return amount == amount.quantize(Decimal("1" if currency in {"KRW", "JPY"} else "0.01"))


def check(doc, where, problems, *, today=None):
    today = today or kst_today()
    if not isinstance(doc, dict) or set(doc) != {"type", "collectedAt", "collector", "deals"} or doc["type"] != "hot-deals":
        problems.add(where, "hot-deals 파일은 type, collectedAt, collector, deals만 허용")
        return
    collected = as_day(doc["collectedAt"])
    if not collected or collected > today or not where.rsplit("/", 1)[-1].startswith(doc["collectedAt"] + "-"):
        problems.add(where, "collectedAt은 파일명과 같은 YYYY-MM-DD이며 미래 날짜를 허용하지 않습니다")
    if not plain(doc["collector"], 1, 32):
        problems.add(where, "collector는 1~32자 텍스트")
    deals = doc["deals"]
    if not isinstance(deals, list) or not 1 <= len(deals) <= 50:
        problems.add(where, "deals는 1~50개 배열")
        return
    ids, urls = set(), set()
    for i, row in enumerate(deals):
        w = f"{where} deals[{i}]"
        if not isinstance(row, dict) or not FIELDS <= set(row) <= FIELDS | {"priceNote"}:
            problems.add(w, "필수 항목 또는 허용 필드가 hot-deals 양식과 다릅니다")
            continue
        key = row["id"]
        if not isinstance(key, str) or len(key) > 64 or not ID.fullmatch(key) or key in ids:
            problems.add(w, "id는 파일 내 고유한 소문자·숫자·하이픈 64자 이내")
        else:
            ids.add(key)
        if not plain(row["title"], 2, 100) or not plain(row["summary"], 2, 350):
            problems.add(w, "title(2~100자)·summary(2~350자)는 링크/HTML 없는 텍스트")
        if not isinstance(row["category"], str) or row["category"] not in CATEGORIES:
            problems.add(w, "category는 gift-card/electronics/subscription/other")
        if not valid_price(row["price"], row["currency"]):
            problems.add(w, "가격은 검증한 양의 숫자와 ISO 통화 또는 둘 다 null")
        if ("priceNote" in row or row["price"] is None) and not plain(row.get("priceNote"), 2, 200):
            problems.add(w, "price가 null이면 priceNote(2~200자)로 가격 미확정 이유를 표시")
        target = merchant_key(row["url"])
        if not target or target in urls:
            problems.add(w, "url은 파일 내 고유한 승인 목록의 직접 판매 HTTPS 주소(리디렉션·추적 금지)")
        else:
            urls.add(target)
        if not community_permalink(row["community"], row["communityUrl"]):
            problems.add(w, "communityUrl은 ppomppu/fmkorea/slickdeals의 직접 글 주소")
        verified = as_day(row["verifiedAt"])
        end = as_day(row["endsAt"])
        status = row["status"]
        if status == "active" and row["price"] is None:
            problems.add(w, "활성 딜의 최종 가격은 판매처에서 검증한 숫자만 허용")
        if status not in ("active", "expired"):
            problems.add(w, "status는 active 또는 expired")
        if not verified or (collected and verified > collected):
            problems.add(w, "verifiedAt은 수집일 이전 또는 당일의 실제 확인 날짜")
        if row["endsAt"] is not None and not end:
            problems.add(w, "endsAt은 판매처 종료 YYYY-MM-DD 또는 null")
        if status == "active" and verified and collected:
            if verified + timedelta(days=MAX_FRESHNESS_DAYS) < collected:
                problems.add(w, "활성 혜택은 수집일 직전 또는 당일에 확인 필요")
            if end is not None and (end < collected or end > verified + timedelta(days=366)):
                problems.add(w, "활성 혜택 종료일이 수집일보다 과거이거나 확인일 1년 이후입니다")


def publish(docs, today=None):
    """Resolve stale/expired replacements before filtering to avoid resurrection."""
    today = today or kst_today()
    parent = {}
    revisions = []

    def root(key):
        parent.setdefault(key, key)
        while key != parent[key]:
            parent[key] = parent[parent[key]]
            key = parent[key]
        return key

    for folder, _path, doc in docs:
        if folder != "hot-deals":
            continue
        for row in doc["deals"]:
            merchant = merchant_key(row["url"])
            if merchant is None:
                continue
            anchor = ("id", row["id"])
            parent[root(("url", merchant))] = root(anchor)
            revisions.append((anchor, (row["verifiedAt"], doc["collectedAt"], len(revisions)), row))
    latest = {}
    for anchor, rank, row in revisions:
        group = root(anchor)
        if group not in latest or rank > latest[group][0]:
            latest[group] = (rank, row)
    live = []
    for _rank, row in sorted(latest.values(), key=lambda entry: entry[0], reverse=True):
        checked = as_day(row["verifiedAt"])
        end = as_day(row["endsAt"])
        if (row["status"] == "active" and row["price"] is not None and valid_price(row["price"], row["currency"])
                and checked and checked <= today <= checked + timedelta(days=MAX_FRESHNESS_DAYS)
                and (end is None or today <= end)):
            live.append({k: row[k] for k in sorted(FIELDS | {"priceNote"}) if k in row})
    return {"deals": live}

