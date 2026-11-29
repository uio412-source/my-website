"""Discover hot-deal candidates from official public RSS feeds.

This module does not write verified inbox prices. Community posts are discovery
only; final prices still have to be checked on an allow-listed merchant page.
Network failures are isolated per source. 403/430/401 responses are not retried
or bypassed. Coolenjoy, FMKorea, and similar sources that block generic bots or
return 403/430 are not requested.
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
    r"구독|프리미엄|youtube\s*premium|google\s*one|netflix|disney\s*\+|spotify|"
    r"adobe|microsoft\s*365|apple\s*(one|tv|music)|icloud|subscription",
    re.I,
)
ELEC_RE = re.compile(
    r"갤럭시|아이폰|아이패드|에어팟|맥북|노트북|태블릿|모니터|그래픽카드|지포스|라데온|"
    r"ssd|nvme|키보드|마우스|이어폰|버즈|galaxy|iphone|ipad|airpods|macbook",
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


def guess_category(title: str, summary: str = "") -> str | None:
    blob = f"{title} {summary}"
    if GIFT_RE.search(blob):
        return "gift-card"
    if SUB_RE.search(blob):
        return "subscription"
    if ELEC_RE.search(blob):
        return "electronics"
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
        title = _plain(data.get("title") or "", 100)
        if not title:
            continue
        permalink = normalize_community_url(community, data.get("link") or data.get("guid") or "")
        if not permalink:
            continue
        blob = " ".join(filter(None, [data.get("description"), data.get("content"), data.get("title")]))
        summary = _plain(data.get("description") or data.get("content") or "", 350)
        category = guess_category(title, summary)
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
            "priority": bool(category in {"gift-card", "electronics", "subscription"} or merchants),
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


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Collect hot-deal candidates from official public RSS feeds.")
    parser.add_argument("--source", default="", help="comma-separated source ids (default: official enabled set)")
    parser.add_argument("--out", default="", help="write candidates JSON to this path")
    parser.add_argument("--probe", action="store_true", help="print a source status table")
    args = parser.parse_args(argv)
    ids = [part.strip() for part in args.source.split(",") if part.strip()] or None
    doc = collect(ids)
    if args.probe:
        sys.stdout.write(format_probe(doc))
    if args.out:
        path = Path(args.out)
        path.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    elif not args.probe:
        json.dump(doc, sys.stdout, ensure_ascii=False, indent=2)
        sys.stdout.write("\n")
    # Partial success is still exit 0; only fail if every requested source failed.
    if doc["sources"] and all(not s["ok"] for s in doc["sources"]):
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
