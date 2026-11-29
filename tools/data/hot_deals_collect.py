"""Discover hot-deal candidates from official public RSS feeds.

Community RSS items are discovery sources. Games (Steam, console titles, in-game
items, game subscriptions) are dropped. `--emit-inbox` can write inbox-schema
deals with the community posted price and priceVerified=false; merchant final
prices are not required. Network failures are isolated per source. 403/430/401
responses are not retried or bypassed. Coolenjoy, FMKorea, and similar sources
that block generic bots or return 403/430 are not requested.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from html import unescape
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode
from urllib.request import Request, urlopen
import argparse
import json
import re
import sys
import time
import xml.etree.ElementTree as ET

if __package__:
    from . import hot_deals
else:
    import hot_deals

KST = timezone(timedelta(hours=9))
USER_AGENT = "my-website-hotdeal-collector/1.0 (+https://github.com/uio412-source/my-website)"
ACCEPT = "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8"
TIMEOUT_SEC = 15
MAX_BYTES = 2_000_000
RETRY_STATUSES = {0, 500, 502, 503, 504}

# Official public RSS only. robots.txt was checked 2026-11-29 (KST).
SOURCES = (
    {
        "id": "ppomppu",
        "community": "ppomppu",
        "name": "뽐뿌 게시판 RSS",
        "url": "https://www.ppomppu.co.kr/rss.php?id=ppomppu",
        "kind": "rss",
        "default": True,
    },
    {
        "id": "ppomppu4",
        "community": "ppomppu",
        "name": "해외뽐뿌 RSS",
        "url": "https://www.ppomppu.co.kr/rss.php?id=ppomppu4",
        "kind": "rss",
        "default": True,
    },
    {
        "id": "ruliweb",
        "community": "ruliweb",
        "name": "루리웹 유저 핫딜 RSS",
        "url": "https://bbs.ruliweb.com/market/board/1020/rss",
        "kind": "rss",
        "default": True,
    },
    {
        "id": "damoang",
        "community": "damoang",
        "name": "다모앙 알뜰구매 RSS",
        "url": "https://damoang.net/rss/economy",
        "kind": "rss",
        "default": True,
    },
    {
        "id": "slickdeals",
        "community": "slickdeals",
        "name": "Slickdeals Frontpage RSS",
        "url": "https://slickdeals.net/newsearch.php?mode=frontpage&searcharea=deals&searchin=first&rss=1",
        "kind": "rss",
        "default": True,
    },
    {
        "id": "slickdeals-giftcard",
        "community": "slickdeals",
        "name": "Slickdeals gift card 검색 RSS",
        "url": "https://slickdeals.net/newsearch.php?q=gift+card&searcharea=deals&searchin=first&rss=1",
        "kind": "rss",
        "default": False,
    },
)

GIFT_RE = re.compile(r"상품권|기프트\s*카드|기프트코드|gift\s*card|e-?gift|월렛", re.I)
SUB_RE = re.compile(
    r"구독|유튜브\s*프리미엄|youtube\s*premium|google\s*(?:one|ai\s*(?:pro|ultra))|넷플릭스|netflix|디즈니\s*플러스|disney\s*\+|spotify|"
    r"adobe|microsoft\s*365|apple\s*(one|tv|music)|icloud|subscription",
    re.I,
)
ELEC_RE = re.compile(
    r"갤럭시|아이폰|아이패드|에어팟|맥북|노트북|태블릿|모니터|그래픽카드|지포스|라데온|"
    r"ssd|nvme|키보드|마우스|이어폰|버즈|헤드셋|스마트워치|galaxy|iphone|ipad|airpods|macbook|\bheadset\b|\blaptop\b|\bps5\s*pro\b",
    re.I,
)
HREF_RE = re.compile(r"https?://[^\s<>\"']+", re.I)
TAG_RE = re.compile(r"<[^>]+>")
CTRL_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f]")


@dataclass
class FetchResult:
    status: int
    body: bytes = b""
    content_type: str = ""
    url: str = ""
    error: str | None = None


@dataclass
class SourceReport:
    id: str
    name: str
    url: str
    status: int
    ok: bool
    items: int = 0
    fields: list[str] = field(default_factory=list)
    error: str | None = None


class Fetcher:
    """HTTPS GET with a timeout, size cap, and one retry on timeout/5xx."""

    def __init__(self, opener=None):
        self.opener = opener or _default_open

    def get(self, url: str) -> FetchResult:
        last = FetchResult(status=0, error="no attempt")
        for attempt in (1, 2):
            last = self.opener(url)
            if last.status not in RETRY_STATUSES:
                return last
            if attempt == 1:
                time.sleep(0.4)
        return last


def _default_open(url: str) -> FetchResult:
    if not url.startswith("https://"):
        return FetchResult(status=0, url=url, error="https only")
    req = Request(url, headers={"User-Agent": USER_AGENT, "Accept": ACCEPT})
    try:
        with urlopen(req, timeout=TIMEOUT_SEC) as resp:
            body = resp.read(MAX_BYTES + 1)
            if len(body) > MAX_BYTES:
                return FetchResult(status=0, url=resp.geturl(), error="response too large")
            ctype = resp.headers.get("Content-Type", "") or ""
            return FetchResult(status=int(resp.status), body=body, content_type=ctype, url=resp.geturl())
    except HTTPError as exc:
        body = b""
        try:
            body = exc.read(MAX_BYTES) if exc.fp else b""
        except Exception:
            body = b""
        return FetchResult(status=int(exc.code), body=body, url=url, error=f"HTTP {exc.code}")
    except (URLError, TimeoutError, OSError) as exc:
        return FetchResult(status=0, url=url, error=type(exc).__name__ + ": " + str(exc.reason if getattr(exc, "reason", None) else exc))


def _local(tag: str) -> str:
    return tag.rsplit("}", 1)[-1].lower()


def _text(el) -> str:
    if el is None:
        return ""
    chunks = [el.text or ""]
    for child in list(el):
        chunks.append(_text(child))
        chunks.append(child.tail or "")
    return unescape(CTRL_RE.sub("", "".join(chunks))).strip()


def _plain(value: str, limit: int = 350) -> str:
    text = unescape(TAG_RE.sub(" ", value or ""))
    text = re.sub(r"\s+", " ", text).strip()
    return text[:limit]


def guess_category(title: str) -> str | None:
    # The description may mention a sponsor or unrelated cross-sell.
    if GIFT_RE.search(title):
        return "gift-card"
    if ELEC_RE.search(title):
        return "electronics"
    if SUB_RE.search(title):
        return "subscription"
    return None


def extract_merchant_urls(text: str) -> list[str]:
    out, seen = [], set()
    for raw in HREF_RE.findall(text or ""):
        cleaned = raw.rstrip(").,;]}>'\"")
        key = hot_deals.merchant_key(cleaned)
        if key and key not in seen:
            seen.add(key)
            out.append(cleaned)
    return out


def normalize_community_url(community: str, value: str) -> str | None:
    if not value:
        return None
    url = unescape(value).strip()
    if url.startswith("http://"):
        url = "https://" + url[7:]
    parts = urlsplit(url)
    if not parts.scheme:
        return None
    host = (parts.hostname or "").lower()
    if community == "slickdeals":
        url = urlunsplit(("https", host, parts.path, "", ""))
    elif community == "ppomppu":
        query = urlencode([(k, v) for k, v in parse_qsl(parts.query, keep_blank_values=False) if k in {"id", "no"}])
        host = host if host.startswith("www.") or host.startswith("m.") else ("www." + host if host.endswith("ppomppu.co.kr") else host)
        url = urlunsplit(("https", host, parts.path, query, ""))
    else:
        url = urlunsplit(("https", host, parts.path, "", ""))
    if hot_deals.community_permalink(community, url):
        return url
    return None


def parse_rss(body: bytes, community: str, source_id: str) -> tuple[list[dict], list[str]]:
    try:
        root = ET.fromstring(body)
    except ET.ParseError as exc:
        raise ValueError(f"XML parse error: {exc}") from exc
    items = []
    fields: set[str] = set()
    nodes = [el for el in root.iter() if _local(el.tag) in {"item", "entry"}]
    for node in nodes:
        data = {}
        for child in list(node):
            name = _local(child.tag)
            if name == "link":
                href = child.get("href") or _text(child)
                data["link"] = href
                fields.add("link")
            elif name in {"title", "description", "guid", "pubdate", "published", "updated", "category", "author"}:
                data[name] = _text(child)
                fields.add("title" if name == "title" else name)
            elif name in {"encoded", "content"}:
                data["content"] = _text(child)
                fields.add("content")
        title = _plain(data.get("title") or "", 1000)
        if not title:
            continue
        permalink = normalize_community_url(community, data.get("link") or data.get("guid") or "")
        if not permalink:
            continue
        blob = " ".join(filter(None, [data.get("description"), data.get("content"), data.get("title")]))
        summary = _plain(data.get("description") or data.get("content") or "", 350)
        category = guess_category(title)
        merchants = extract_merchant_urls(blob)
        published = _parse_date(data.get("pubdate") or data.get("published") or data.get("updated"))
        items.append({
            "source": source_id,
            "community": community,
            "communityUrl": permalink,
            "title": title,
            "summary": summary,
            "publishedAt": published,
            "categoryGuess": category,
            "merchantUrls": merchants,
            "priority": category in hot_deals.PRIORITY_CATEGORIES,
        })
    return items, sorted(fields)


def _parse_date(value: str | None) -> str | None:
    if not value:
        return None
    try:
        parsed = parsedate_to_datetime(value)
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return parsed.astimezone(KST).isoformat()
    except (TypeError, ValueError, OverflowError):
        return None


def collect(source_ids: list[str] | None = None, fetcher: Fetcher | None = None) -> dict:
    fetcher = fetcher or Fetcher()
    wanted = set(source_ids) if source_ids else {s["id"] for s in SOURCES if s["default"]}
    catalog = [s for s in SOURCES if s["id"] in wanted]
    unknown = wanted - {s["id"] for s in SOURCES}
    reports = []
    candidates = []
    for src in catalog:
        result = fetcher.get(src["url"])
        report = SourceReport(id=src["id"], name=src["name"], url=src["url"],
                              status=result.status, ok=False, error=result.error)
        if result.status == 200 and result.body:
            try:
                rows, fields = parse_rss(result.body, src["community"], src["id"])
                report.ok = True
                report.items = len(rows)
                report.fields = fields
                candidates.extend(rows)
            except ValueError as exc:
                report.error = str(exc)
        elif result.status == 200:
            report.error = "empty body"
        elif not report.error:
            report.error = f"HTTP {result.status}"
        reports.append(report)
    for name in sorted(unknown):
        reports.append(SourceReport(id=name, name=name, url="", status=0, ok=False, error="unknown source"))
    unique = _dedupe(candidates)
    now = datetime.now(KST).replace(microsecond=0).isoformat()
    return {
        "type": "hot-deal-candidates",
        "collectedAt": now,
        "collector": "Grok",
        "sources": [_report_dict(r) for r in reports],
        "candidates": unique,
    }


def _dedupe(rows: list[dict]) -> list[dict]:
    seen = set()
    out = []
    for row in rows:
        key = (row["community"], row["communityUrl"])
        if key in seen:
            continue
        seen.add(key)
        out.append(row)
    return out


def _report_dict(report: SourceReport) -> dict:
    return {
        "id": report.id,
        "name": report.name,
        "url": report.url,
        "status": report.status,
        "ok": report.ok,
        "items": report.items,
        "fields": report.fields,
        "error": report.error,
    }


def format_probe(doc: dict) -> str:
    lines = ["source\tstatus\tok\titems\tfields\terror"]
    for src in doc["sources"]:
        lines.append("\t".join([
            src["id"],
            str(src["status"]),
            "yes" if src["ok"] else "no",
            str(src["items"]),
            ",".join(src["fields"]) or "-",
            src["error"] or "",
        ]))
    lines.append(f"candidates\t{len(doc['candidates'])}\tpriority\t{sum(1 for c in doc['candidates'] if c['priority'])}")
    return "\n".join(lines) + "\n"


DOMESTIC_SOURCES = {"ppomppu", "ruliweb", "damoang"}
WON_RE = re.compile(r"(?<!\d)(\d{1,3}(?:,\d{3})+|\d{1,8})\s*원")
MAN_RE = re.compile(r"(?<!\d)(\d+(?:\.\d+)?)\s*만\s*원")
USD_RE = re.compile(r"\$\s*(\d{1,6}(?:,\d{3})*(?:\.\d{1,2})?)|(\d{1,6}(?:,\d{3})*(?:\.\d{1,2})?)\s*(?:달러|불|USD)\b", re.I)
EUR_RE = re.compile(r"€\s*(\d{1,6}(?:,\d{3})*(?:\.\d{1,2})?)|(\d{1,6}(?:,\d{3})*(?:\.\d{1,2})?)\s*(?:유로|EUR)\b", re.I)
POST_ID_RE = re.compile(r"(?:[?&]no=|/read/|/economy/|/f/)([1-9][0-9]*)")
INBOX_DIR = Path(__file__).resolve().parents[2] / "data" / "inbox" / "hot-deals"


def _amounts(text: str) -> list[tuple[int | float, str]]:
    found: list[tuple[int | float, str]] = []
    for match in MAN_RE.finditer(text or ""):
        found.append((int(round(float(match.group(1)) * 10_000)), "KRW"))
    for match in WON_RE.finditer(text or ""):
        found.append((int(match.group(1).replace(",", "")), "KRW"))
    for match in USD_RE.finditer(text or ""):
        raw = (match.group(1) or match.group(2) or "").replace(",", "")
        amount = float(raw) if "." in raw else int(raw)
        found.append((amount, "USD"))
    for match in EUR_RE.finditer(text or ""):
        raw = (match.group(1) or match.group(2) or "").replace(",", "")
        amount = float(raw) if "." in raw else int(raw)
        found.append((amount, "EUR"))
    return found


# These clauses describe a discount/condition, not a purchase price.
NON_PRICE_RE = re.compile(
    r"\b(?:minimum|min\.?\s+order|up\s+to|save|cash\s*back|on\s+orders?)\b|"
    r"\boff\b(?!icial)|할인\s*(?:금액|한도)|(?:최소|이상)\s*(?:주문|구매|결제)|"
    r"(?:원|달러|유로)\s*(?:이상|부터|대\b|할인(?!가))|"
    r"(?:배송비|배달비|운임)\s*[:=]?\s*\d|[$€]\s*\d[\d,.]*\s*\+(?!\s*free\b)",
    re.I,
)
SUMMARY_PRICE_RE = re.compile(
    r"(?:판매가|최종가|결제액|할인가|특가|sale\s+price|final\s+price|price)"
    r"\s*(?:[:=]|는|가)?\s*(?:[$€₩]\s*)?\d", re.I,
)
GIFT_FACE_RE = re.compile(r"권면가|원\s*권|face\s+value|[$€]\s*\d[\d,.]*\s+(?:\w+\s+){0,3}gift\s*card", re.I)
GIFT_FACE_AND_PRICE_RE = re.compile(
    r"(?P<face>[\d,.]+\s*(?:만\s*)?원)(?:\s*권)?\s*\(\s*"
    r"(?P<price>[\d,.]+\s*(?:만\s*)?원)\s*\)\s*$",
)


def parse_posted_price(title: str, summary: str = "") -> tuple[int | float, str] | None:
    """Return a single posted price only; ambiguous offers need manual review."""
    title_amounts = list(dict.fromkeys(_amounts(title)))
    source = title if title_amounts else summary
    if NON_PRICE_RE.search(source) or (not title_amounts and NON_PRICE_RE.search(title)):
        return None
    found = title_amounts or list(dict.fromkeys(_amounts(summary)))
    if not title_amounts and not SUMMARY_PRICE_RE.search(summary or ""):
        return None
    if len(found) == 1 and GIFT_RE.search(title) and GIFT_FACE_RE.search(source):
        return None
    if len(found) == 2 and title_amounts and GIFT_RE.search(title):
        match = GIFT_FACE_AND_PRICE_RE.search(title)
        if match and _amounts(match["face"]) + _amounts(match["price"]) == found:
            face, price = found
            if price[0] < face[0]:
                found = [price]
    if len(found) != 1:
        return None
    price, currency = found[0]
    return (price, currency) if hot_deals.valid_price(price, currency) else None


def deal_id(candidate: dict) -> str | None:
    source = candidate.get("source") or candidate.get("community") or "deal"
    url = candidate.get("communityUrl") or ""
    match = POST_ID_RE.search(url)
    raw = f"{source}-{match.group(1)}" if match else None
    if raw and hot_deals.ID.fullmatch(raw) and len(raw) <= 64:
        return raw
    return None


def is_domestic(candidate: dict) -> bool:
    return candidate.get("source") in DOMESTIC_SOURCES


def existing_inbox_keys(inbox_dir: Path | None = None) -> tuple[set[str], set[str]]:
    folder = inbox_dir or INBOX_DIR
    ids, posts = set(), set()
    if not folder.exists():
        return ids, posts
    for path in sorted(folder.glob("*.json")):
        try:
            doc = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        if doc.get("type") != "hot-deals":
            continue
        for row in doc.get("deals") or []:
            if isinstance(row.get("id"), str):
                ids.add(row["id"])
            if isinstance(row.get("communityUrl"), str):
                posts.add(row["communityUrl"])
    return ids, posts


def _region_note(candidate: dict, currency: str) -> str:
    if is_domestic(candidate) and currency == "KRW":
        return "한국 커뮤니티 게시가. 판매처 최종가와 재고는 원문·구매 페이지에서 확인하세요."
    return (
        f"해외 직구 후보, 표시 통화 {currency}. 구매 가능 지역·배송·세금은 판매처에서 확인하세요. "
        "지역 변경이나 우회 계정은 안내하지 않습니다."
    )


def candidate_to_deal(candidate: dict, today: str, *, existing_ids=None, existing_posts=None) -> dict | None:
    source_title = candidate.get("title") or ""
    title = _plain(source_title, 100)
    if not hot_deals.plain(title, 2, 100):
        return None
    if hot_deals.is_game_deal(title, candidate.get("summary") or "", " ".join(candidate.get("merchantUrls") or [])):
        return None
    posted = parse_posted_price(source_title, candidate.get("summary") or "")
    if not posted:
        return None
    price, currency = posted
    community = candidate.get("community")
    community_url = candidate.get("communityUrl")
    if not hot_deals.community_permalink(community, community_url):
        return None
    key = deal_id(candidate)
    if not key or (existing_ids and key in existing_ids) or (existing_posts and community_url in existing_posts):
        return None
    merchant = None
    for url in candidate.get("merchantUrls") or []:
        if hot_deals.merchant_key(url) and not hot_deals.is_game_deal(title, candidate.get("summary") or "", url):
            merchant = url
            break
    target = merchant or community_url
    note = _region_note(candidate, currency)
    snippet = _plain(candidate.get("summary") or "", 160)
    summary = _plain(f"{note} {snippet}".strip(), 350)
    if not hot_deals.plain(summary, 2, 350):
        summary = note
    category = guess_category(source_title) or "other"
    return {
        "id": key,
        "title": title,
        "category": category,
        "price": price,
        "currency": currency,
        "summary": summary,
        "url": target,
        "community": community,
        "communityUrl": community_url,
        "verifiedAt": today,
        "endsAt": None,
        "status": "active",
        "priceVerified": False,
        "priceNote": "커뮤니티 게시가, 판매처 최종가 미확인",
    }


def emit_inbox(doc: dict, *, inbox_dir: Path | None = None, prefer_domestic: bool = True,
               today: str | None = None, limit: int = 50) -> tuple[dict, dict]:
    today = today or datetime.now(KST).date().isoformat()
    existing_ids, existing_posts = existing_inbox_keys(inbox_dir)
    chosen: list[dict] = []
    skipped_game = skipped_price = skipped_dup = skipped_overseas = 0
    rows = list(doc.get("candidates") or [])
    rows.sort(key=lambda row: (
        guess_category(row.get("title") or "") in hot_deals.PRIORITY_CATEGORIES,
        row.get("publishedAt") or "",
    ), reverse=True)
    for candidate in rows:
        if prefer_domestic and not is_domestic(candidate):
            skipped_overseas += 1
            continue
        title = candidate.get("title") or ""
        blob = f"{title} {candidate.get('summary') or ''}"
        if prefer_domestic and re.search(r"아마존|amazon\s*us|amazonus|해외\s*직구", blob, re.I):
            skipped_overseas += 1
            continue
        if hot_deals.is_game_deal(title, candidate.get("summary") or "", " ".join(candidate.get("merchantUrls") or [])):
            skipped_game += 1
            continue
        if (existing_posts and candidate.get("communityUrl") in existing_posts) or (
                deal_id(candidate) in existing_ids if deal_id(candidate) else False):
            skipped_dup += 1
            continue
        deal = candidate_to_deal(candidate, today, existing_ids=existing_ids, existing_posts=existing_posts)
        if not deal:
            skipped_price += 1
            continue
        existing_ids.add(deal["id"])
        existing_posts.add(deal["communityUrl"])
        chosen.append(deal)
        if len(chosen) >= limit:
            break
    payload = {
        "type": "hot-deals",
        "collectedAt": today,
        "collector": "Grok",
        "deals": chosen,
    }
    stats = {
        "kept": len(chosen),
        "skippedGame": skipped_game,
        "skippedNoPriceOrInvalid": skipped_price,
        "skippedDuplicate": skipped_dup,
        "skippedOverseas": skipped_overseas,
    }
    return payload, stats


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Collect hot-deal candidates from official public RSS feeds.")
    parser.add_argument("--source", default="", help="comma-separated source ids (default: official enabled set)")
    parser.add_argument("--out", default="", help="write candidates JSON to this path")
    parser.add_argument("--probe", action="store_true", help="print a source status table")
    parser.add_argument("--emit-inbox", default="", dest="emit_inbox_path",
                        help="write inbox-schema unverified deals to this path")
    parser.add_argument("--inbox-dir", default="", help="existing inbox directory used for dedupe")
    parser.add_argument("--include-overseas", action="store_true",
                        help="do not prefer domestic sources when emitting inbox deals")
    args = parser.parse_args(argv)
    ids = [part.strip() for part in args.source.split(",") if part.strip()] or None
    doc = collect(ids)
    if args.probe:
        sys.stdout.write(format_probe(doc))
    if args.out:
        path = Path(args.out)
        path.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if args.emit_inbox_path:
        inbox_dir = Path(args.inbox_dir) if args.inbox_dir else INBOX_DIR
        payload, stats = emit_inbox(doc, inbox_dir=inbox_dir, prefer_domestic=not args.include_overseas)
        out = Path(args.emit_inbox_path)
        if payload["deals"]:
            out.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        sys.stdout.write(
            f"inbox\t{stats['kept']}\tgame\t{stats['skippedGame']}\t"
            f"no-price\t{stats['skippedNoPriceOrInvalid']}\tdupe\t{stats['skippedDuplicate']}\t"
            f"overseas\t{stats['skippedOverseas']}\n"
        )
    elif not args.probe and not args.out:
        json.dump(doc, sys.stdout, ensure_ascii=False, indent=2)
        sys.stdout.write("\n")
    # Partial success is still exit 0; only fail if every requested source failed.
    if doc["sources"] and all(not s["ok"] for s in doc["sources"]):
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
