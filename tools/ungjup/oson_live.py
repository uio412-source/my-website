import json
import re
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

CHANNEL_ID = "UC_JJ_NhRqPKcIOj5Ko3W_3w"
OUT_PATH = Path(__file__).resolve().parents[2] / "data" / "ungjup" / "oson_live.json"
NS = {
    "atom": "http://www.w3.org/2005/Atom",
    "yt": "http://www.youtube.com/xml/schemas/2015",
}


def fetch_items(limit=6):
    url = urllib.parse.urlunsplit(
        ("https", "www.youtube.com", "/feeds/videos.xml", f"channel_id={CHANNEL_ID}", "")
    )
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        xml_bytes = resp.read()
    root = ET.fromstring(xml_bytes)
    matched, fallback = [], []
    for entry in root.findall("atom:entry", NS):
        vid = (entry.findtext("yt:videoId", default="", namespaces=NS) or "").strip()
        title = (entry.findtext("atom:title", default="", namespaces=NS) or "").strip()
        pub = (entry.findtext("atom:published", default="", namespaces=NS) or "").strip()
        if not vid or not title:
            continue
        m = re.search(r"(20\d{2})[./-](\d{1,2})[./-](\d{1,2})", title)
        date = f"{m.group(1)}-{int(m.group(2)):02d}-{int(m.group(3)):02d}" if m else pub[:10]
        row = {"id": vid, "date": date, "title": title}
        if "미국 증시 오늘의 요약" in title or "오늘의 요약" in title:
            matched.append(row)
        elif "미국 증시" in title:
            fallback.append(row)
    return (matched or fallback)[:limit]


def main():
    existing = {}
    if OUT_PATH.exists():
        try:
            existing = json.loads(OUT_PATH.read_text(encoding="utf-8"))
        except Exception:
            existing = {}
    try:
        items = fetch_items()
    except Exception as exc:
        print(f"oson_live fetch skipped: {exc}")
        return
    if not items:
        print("oson_live: no matching videos found, keeping existing data")
        return
    payload = {
        "channel": "오선의 미국 증시 라이브",
        "handle": "@futuresnow",
        "channel_id": CHANNEL_ID,
        "updated": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        "items": items,
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"oson_live updated: {len(items)} items (latest: {items[0]['date']})")


if __name__ == "__main__":
    main()
