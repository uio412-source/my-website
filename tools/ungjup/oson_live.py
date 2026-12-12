"""인사이트 '오선의 미국 증시' 영상 4개 자동 갱신 → data/ungjup/oson_live.json

  python tools/ungjup/oson_live.py            # 배포 때 실행(deploy.yml·cloudflare_build.sh). 결과는 배포본에만, 커밋 안 함
  python tools/ungjup/oson_live.py --offline  # 네트워크 없이 저장소 파일만 정리(테스트용)

- 어디서: 유튜브 채널 RSS(https://www.youtube.com/feeds/videos.xml?channel_id=UC_JJ_NhRqPKcIOj5Ko3W_3w, 키 필요 없음)
- 무엇을: 제목에 '오늘의 요약'이 들어간 영상(예: 【미국 증시 오늘의 요약】 … - 2026/12/11). 날짜는 제목 끝 날짜, 없으면 게시일.
- 언제: deploy.yml 일정 '0 1 * * 1-6'(월~토 한국시간 10:00)과 그 밖의 모든 배포 때.
- 지키는 규칙
  1) 저장소 파일 + 지금 공개된 사이트의 파일(배포 때만 만들어져 저장소보다 새로울 수 있음) + RSS를 영상 id로 합쳐
     날짜 최신순 4개만 남깁니다. 그래서 RSS가 하루 실패해도 이미 공개된 최신 목록이 저장소의 옛 목록으로 돌아가지 않습니다.
  2) RSS를 못 받거나(차단·시간 초과·형식 오류) 맞는 영상이 0개면 RSS 없이 1)의 목록을 그대로 둡니다. 빈 목록은 절대 쓰지 않습니다.
  3) `updated`는 RSS를 실제로 읽어 맞는 영상을 찾았을 때만 바꿉니다.
"""
import json, re, sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

CHANNEL_ID = "UC_JJ_NhRqPKcIOj5Ko3W_3w"
FEED = f"https://www.youtube.com/feeds/videos.xml?channel_id={CHANNEL_ID}"
LIVE = "https://uio412-source.github.io/my-website/data/ungjup/oson_live.json"  # 지금 공개된 GitHub Pages 파일
OUT = Path(__file__).resolve().parents[2] / "data/ungjup/oson_live.json"
KEEP = 4
NS = {"atom": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}
DATE_IN_TITLE = re.compile(r"(20\d{2})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{1,2})")
ID_OK = re.compile(r"^[A-Za-z0-9_-]{11}$")


def get(url, timeout=20):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (my-website oson_live)"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def parse_feed(xml_bytes):
    """RSS(Atom)에서 '오늘의 요약' 영상만 [{id,date,title}]로."""
    root = ET.fromstring(xml_bytes)
    rows = []
    for e in root.findall("atom:entry", NS):
        vid = (e.findtext("yt:videoId", "", NS) or "").strip()
        title = " ".join((e.findtext("atom:title", "", NS) or "").split())
        pub = (e.findtext("atom:published", "", NS) or "").strip()
        if not ID_OK.match(vid) or "오늘의 요약" not in title:
            continue
        m = DATE_IN_TITLE.search(title)
        date = f"{m.group(1)}-{int(m.group(2)):02d}-{int(m.group(3)):02d}" if m else pub[:10]
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", date):
            continue
        rows.append({"id": vid, "date": date, "title": title})
    return rows


def valid_items(d):
    items = (d or {}).get("items") if isinstance(d, dict) else None
    if not isinstance(items, list):
        return []
    return [i for i in items if isinstance(i, dict) and ID_OK.match(str(i.get("id", ""))) and i.get("title") and i.get("date")]


def merge(*lists, keep=KEEP):
    """앞 목록이 우선(같은 id면 앞의 제목·날짜). 날짜 최신순, 같은 날이면 먼저 나온 순."""
    seen, out = set(), []
    for lst in lists:
        for i in lst:
            if i["id"] in seen:
                continue
            seen.add(i["id"])
            out.append({"id": i["id"], "date": i["date"], "title": i["title"]})
    out.sort(key=lambda i: i["date"], reverse=True)  # 안정 정렬
    return out[:keep]


def build(repo, live, feed_rows, now):
    """저장 내용을 돌려줌. feed_rows가 None/빈 목록이면 RSS 실패로 보고 기존 목록만 합침. 쓸 게 없으면 None."""
    base = repo if isinstance(repo, dict) else {}
    old_items = merge(valid_items(live), valid_items(repo))
    items = merge(feed_rows or [], old_items)
    if not items:
        return None
    newer = [d for d in (live, repo) if isinstance(d, dict) and d.get("updated")]
    updated = max((d["updated"] for d in newer), default=base.get("updated", ""))
    if feed_rows:
        updated = now.strftime("%Y-%m-%d %H:%M UTC")
    return {
        "channel": base.get("channel", "오선의 미국 증시 라이브"),
        "handle": base.get("handle", "@futuresnow"),
        "channel_id": CHANNEL_ID,
        "updated": updated,
        "items": items,
    }


def main(argv):
    offline = "--offline" in argv
    try:
        repo = json.loads(OUT.read_text(encoding="utf-8"))
    except Exception as exc:
        print(f"oson_live: 저장소 파일 읽기 실패({exc})")
        repo = None
    live = feed_rows = None
    if not offline:
        try:
            live = json.loads(get(LIVE, timeout=15).decode("utf-8"))
        except Exception as exc:
            print(f"oson_live: 공개된 파일 못 읽음({exc}) → 저장소 파일 기준")
        try:
            feed_rows = parse_feed(get(FEED))
            print(f"oson_live: RSS '오늘의 요약' {len(feed_rows)}개")
        except Exception as exc:
            print(f"oson_live: RSS 실패({exc}) → 기존 목록 유지")
    data = build(repo, live, feed_rows, datetime.now(timezone.utc))
    if not data:
        print("oson_live: 쓸 영상이 없어 파일을 그대로 둠")
        return 0
    if data == repo:
        print("oson_live: 바뀐 것 없음")
        return 0
    lines = ",\n".join("    " + json.dumps(i, ensure_ascii=False) for i in data["items"])
    head = {k: v for k, v in data.items() if k != "items"}
    text = "{\n" + "".join(f"  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)},\n" for k, v in head.items()) + f'  "items": [\n{lines}\n  ]\n}}\n'
    json.loads(text)  # 형식 확인
    OUT.write_text(text, encoding="utf-8")
    print(f"oson_live: {len(data['items'])}개 저장 (최신 {data['items'][0]['date']}, updated {data['updated']})")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
