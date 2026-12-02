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
OPTIONAL = {"priceNote", "priceVerified"}
# priceVerified: missing or True = merchant-verified final price; False = community posted price.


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


GAME_URL_RE = re.compile(
    r"store\.steampowered\.com/(?:app|sub|bundle)/|store\.epicgames\.com|"
    r"playstation\.com/.*/(?:games|concept)/|xbox\.com/.*/(?:games|game-pass)|"
    r"nintendo\.com/.*/(?:games|store)/|"
    r"humblebundle\.com|(?:www\.)?greenmangaming\.com|fanatical\.com",
    re.I,
)
GAME_TEXT_RE = re.compile(
    r"(?:\bsteam\b|스팀|에픽\s*게임즈|epic\s*games|"
    r"플레이스테이션|\bplaystation\b|\bps\s*(?:plus|[45]|vr|스토어|store)\b|"
    r"닌텐도|\bnintendo\b|"
    r"xbox\s*game\s*pass|게임\s*패스|\bgame\s*pass\b|"
    r"스팀\s*월렛|steam\s*wallet|스팀\s*기프트|steam\s*(?:gift|wallet)|"
    r"게임\s*(?:아이템|머니|캐시|재화|포인트|쿠폰|타이틀|코드|내역)|"
    r"로블록스|\broblox\b|마인크래프트\s*(?:코인|레알무|마인코인)|"
    r"\bdlc\b|인게임\s*(?:재화|아이템)|콘솔\s*타이틀|"
    r"다이렉트\s*게임즈?|direct\s*games?|픽셀드림즈|"
    r"그린맨\s*게이밍|green\s*man\s*gaming|\bfanatical\b|"
    r"험블\s*(?:초이스|번들|스토어)?|\bhumble\s*(?:choice|bundle|store)\b|"
    r"파이널\s*판타지|\bfinal\s*fantasy\b|"
    r"레드\s*데드(?:\s*리뎀션)?|\bred\s*dead(?:\s*redemption)?\b|"
    r"에이스\s*컴뱃|에이스\s*컴백|\bace\s*combat\b|"
    r"슈퍼\s*마리오|마리오\s*(?:카트|파티|골프|테니스|3d)|마리오\d|"
    r"젤다의\s*전설|\bzelda\b)",
    re.I,
)
HARDWARE_RE = re.compile(
    r"본체|콘솔|하드웨어|스팀\s*덱|steam\s*deck|조이콘|프로콘|듀얼센스|듀얼쇼크|"
    r"컨트롤러|독\b|충전\s*스탠드|"
    r"\bcontrollers?\b|\bjoy-?cons?\b|\bpro\s*controllers?\b|"
    r"dual\s*sense|dualshock|charging\s*stand|\bdocks?\b",
    re.I,
)
GAME_STORE_TAG_RE = re.compile(
    r"\[(?:\s*(?:스팀|steam|험블|humble(?:\s*(?:choice|bundle))?|"
    r"닌텐도|nintendo|스위치|switch|"
    r"psn|ps\s*[45]|playstation|xbox|에픽|epic|gog|"
    r"그린맨(?:\s*게이밍)?|green\s*man\s*gaming|"
    r"다이렉트\s*게임즈?|direct\s*games?|픽셀드림즈)\s*)\]",
    re.I,
)
GAME_SOFTWARE_TAG_RE = re.compile(
    r"게임\s*s\s*/?\s*w|게임\s*소프트웨어|게임\s*타이틀|game\s*s\s*/?\s*w",
    re.I,
)
GAME_HARDWARE_TAG_RE = re.compile(
    r"게임\s*h\s*/?\s*w|게임\s*하드웨어|game\s*h\s*/?\s*w",
    re.I,
)
# 루리웹 게임S/W 오분류(식품·생활용품) 보정. 제목에 게임 신호가 있으면 쓰지 않는다.
PACKAGED_GOODS_RE = re.compile(
    r"\d+(?:\.\d+)?\s*(?:mg|g|kg|ml|l)\b|\d+\s*(?:입|봉|캔|팩|매)\b",
    re.I,
)
SOFTWARE_IN_HARDWARE_RE = re.compile(
    r"게임\s*(?:아이템|타이틀|소프트웨어|구독)|game\s*pass|게임\s*패스|\bdlc\b",
    re.I,
)


def _tag_text(tags):
    if not tags:
        return ""
    if isinstance(tags, str):
        return tags
    return " ".join(str(part) for part in tags if part)


def is_game_deal(title="", summary="", url="", category=None, tags=None):
    """Video games, in-game items, and game subscriptions. Console hardware is not a game."""
    blob = " ".join(part for part in (title, summary, url or "") if part)
    tag_blob = _tag_text(tags)
    if url and GAME_URL_RE.search(url):
        return True
    hardware_title = bool(
        re.search(
            r"닌텐도\s*스위치\s*2|스위치\s*(?:올레드|oled|본체)|"
            r"nintendo\s*switch\s*(?:2|oled|lite)|"
            r"switch\s*(?:2|oled|lite)\s*(?:console)?",
            blob, re.I)
        or HARDWARE_RE.search(blob)
    )
    if (hardware_title or GAME_HARDWARE_TAG_RE.search(tag_blob)) and not SOFTWARE_IN_HARDWARE_RE.search(blob):
        # 게임H/W로만 올라온 소프트웨어·구독은 제목 신호로 다시 제외한다.
        if not hardware_title and (
                GAME_TEXT_RE.search(blob) or GAME_STORE_TAG_RE.search(title or "")):
            return True
        return False
    if GAME_SOFTWARE_TAG_RE.search(tag_blob):
        if (PACKAGED_GOODS_RE.search(blob)
                and not GAME_TEXT_RE.search(blob)
                and not GAME_STORE_TAG_RE.search(title or "")):
            return False
        return True
    if re.search(r"(?:^|\[)\s*스위치\s*(?:\]|\s+\S)", title or "", re.I):
        return True
    if GAME_STORE_TAG_RE.search(title or ""):
        return True
    return bool(GAME_TEXT_RE.search(blob))


def listing_target(row):
    """Allow-listed merchant URL, or the community permalink when price is unverified."""
    merchant = merchant_key(row.get("url"))
    if merchant:
        return merchant
    if row.get("priceVerified") is False and community_permalink(row.get("community"), row.get("url") or ""):
        if row.get("url") == row.get("communityUrl"):
            return "community:" + row["url"]
    return None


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
        if not isinstance(row, dict) or not FIELDS <= set(row) <= FIELDS | OPTIONAL:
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
        if "priceVerified" in row and row["priceVerified"] not in (True, False):
            problems.add(w, "priceVerified는 true 또는 false")
        unverified = row.get("priceVerified") is False
        target = listing_target(row)
        if not target or target in urls:
            problems.add(w, "url은 승인 목록의 직접 판매 주소이거나, 가격 미확인일 때 원문 커뮤니티 글 주소")
        else:
            urls.add(target)
        if not community_permalink(row["community"], row["communityUrl"]):
            problems.add(w, "communityUrl은 허용된 커뮤니티의 직접 글 주소")
        verified = as_day(row["verifiedAt"])
        end = as_day(row["endsAt"])
        status = row["status"]
        # 이미 병합된 확인 게임 기록은 철회 파일과 publish()가 내립니다.
        if status == "active" and row.get("priceVerified") is False and is_game_deal(
                row.get("title") or "", row.get("summary") or "", row.get("url") or ""):
            problems.add(w, "게임(Steam·콘솔 타이틀·게임 아이템·게임 구독)은 핫딜에서 제외")
        if status == "active" and row["price"] is None:
            problems.add(w, "활성 딜은 게시가 또는 판매처 확인 가격이 필요합니다")
        if status == "active" and not unverified and row["price"] is not None and merchant_key(row["url"]) is None:
            problems.add(w, "가격 확인 딜의 url은 승인된 공식 판매처 주소여야 합니다")
        if unverified and not plain(row.get("priceNote"), 2, 200):
            problems.add(w, "가격 미확인 딜은 priceNote에 미확인 사유를 적습니다")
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
            target = listing_target(row)
            if target is None:
                continue
            anchor = ("id", row["id"])
            parent[root(("url", target))] = root(anchor)
            if community_permalink(row.get("community"), row.get("communityUrl") or ""):
                parent[root(("community", row["community"], row["communityUrl"]))] = root(anchor)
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
                and (end is None or today <= end)
                and not is_game_deal(row.get("title") or "", row.get("summary") or "", row.get("url") or "")):
            live.append({k: row[k] for k in sorted(FIELDS | OPTIONAL) if k in row})
    return {"deals": live}

