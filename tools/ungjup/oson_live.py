#!/usr/bin/env python3
"""오선의 미국 증시 라이브(@futuresnow) '미국 증시 오늘의 요약' 최신 영상 수집.

매주 월~토 오전 10:00(KST) GitHub Actions 배포 때 실행되어
data/ungjup/oson_live.json을 갱신합니다.
"""
from __future__ import annotations

import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT_PATH = ROOT / "data" / "ungjup" / "oson_live.json"
CHANNEL_ID = "UC_JJ_NhRqPKcIOj5Ko3W_3w"
CHANNEL_NAME = "오선의 미국 증시 라이브"
CHANNEL_HANDLE = "@futuresnow"
NS = {
    "atom": "http://www.w3.org/2005/Atom",
    "yt": "http://www.youtube.com/xml/schemas/2015",
}


def fetch_summary_videos(limit: int = 5) -> list[dict]:
    rss_url = urllib.parse.urlunsplit(
        ("https", "www.youtube.com", "/feeds/videos.xml", f"channel_id={CHANNEL_ID}", "")
    )
    req = urllib.request.Request(
        rss_url,
        headers={"User-Agent": "Mozilla/5.0 (compatible; MrStocksBot/1.0)"},
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        xml_bytes = resp.read()

    root = ET.fromstring(xml_bytes)
    videos: list[dict] = []
    for entry in root.findall("atom:entry", NS):
        title = (entry.findtext("atom:title", "", NS) or "").strip()
        if "미국 증시 오늘의 요약" not in title and "증시 요약" not in title:
            continue
        vid = (entry.findtext("yt:videoId", "", NS) or "").strip()
        if not vid:
            continue
        published = (entry.findtext("atom:published", "", NS) or "").strip()
        m = re.search(r"(20\d{2})[./-](\d{1,2})[./-](\d{1,2})", title)
        if m:
            date_str = f"{m.group(1)}-{int(m.group(2)):02d}-{int(m.group(3)):02d}"
        else:
            date_str = published[:10] if len(published) >= 10 else ""
        videos.append({"id": vid, "title": re.sub(r"\s+", " ", title), "date": date_str})
        if len(videos) >= limit:
            break
    return videos


def main() -> int:
    try:
        videos = fetch_summary_videos()
    except (urllib.error.URLError, TimeoutError, ET.ParseError) as exc:
        print(f"[warn] oson_live RSS fetch failed: {exc}", file=sys.stderr)
        return 0

    if not videos:
        print("[warn] no matching summary videos found; keeping existing file")
        return 0

    payload = {
        "channelName": CHANNEL_NAME,
        "channelHandle": CHANNEL_HANDLE,
        "channelId": CHANNEL_ID,
        "schedule": "매주 월~토 오전 10:00 (KST) 자동 체크",
        "updated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "videos": videos,
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[ok] updated {len(videos)} summary video(s) -> {OUT_PATH}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
  
