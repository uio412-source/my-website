"""인사이트 '증시상황' 유튜브 6채널 최신 영상 4개씩과 요약 자동 갱신 → data/ungjup/youtube_live.json

  python tools/ungjup/youtube_live.py            # 배포 때 실행(deploy.yml·cloudflare_build.sh). 결과는 배포본에만, 커밋 안 함
  python tools/ungjup/youtube_live.py --offline  # 네트워크 없이 저장소 파일만 정리(테스트용)

- 어디서: 유튜브 RSS(키 필요 없음). 채널 RSS(channel_id=UC…) 또는 재생목록 RSS(playlist_id=PL…).
  채널 id가 비어 있으면 핸들 페이지(https://www.youtube.com/@핸들)에서 한 번 찾아 파일에 적어 둡니다.
- 무엇을(채널마다 CHANNELS의 규칙)
  · 오선의 미국 증시: 제목에 '오늘의 요약'이 든 영상. 날짜는 제목 끝 날짜, 없으면 게시일.
  · 올랜도 킴 미국주식: 채널 새 영상(쇼츠 제외).
  · 이지은의 이지스탁: '핵심 이슈 요약' 재생목록(쇼츠 제외).
  · 위폴·수페TV·디벨롭몽: 채널 새 영상(쇼츠 제외).
  요약은 검토본·기존 자료와 RSS 요점/챕터를 합치고, 없는 영상만 자막에서 추립니다. 같은 영상 ID에만 재사용.
  게시일은 한국 날짜로 적습니다.
- 언제: deploy.yml 일정 '0 1 * * 1-6'(월~토 한국시간 10:00)과 그 밖의 모든 배포 때.
- 지키는 규칙(채널마다 따로)
  1) 저장소 파일 + 지금 공개된 사이트의 파일(배포 때만 만들어져 저장소보다 새로울 수 있음) + RSS를 영상 id로 합쳐
     날짜 최신순 4개만 남깁니다. 그래서 RSS가 하루 실패해도 공개된 최신 목록이 저장소의 옛 목록으로 돌아가지 않습니다.
  2) RSS를 못 받거나(차단·시간 초과·형식 오류) 맞는 영상이 0개면 그 채널은 1)의 목록을 그대로 둡니다. 빈 목록으로 덮지 않습니다.
  3) 채널의 `updated`는 RSS를 실제로 읽어 맞는 영상을 찾았을 때만 바꿉니다.
  4) 4줄 요약이 없는 영상은 목록에 내보내지 않고 그 채널의 이전 요약 영상 4개를 유지합니다.
     (GitHub Actions는 YouTube 자막 요청을 차단하므로 요약은 Mac 로컬 동기화가 채워 커밋)
"""
import json, re, sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from pathlib import Path

from youtube_brief import description_brief, fill_missing

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "data/ungjup/youtube_live.json"
LIVE = "https://uio412-source.github.io/my-website/data/ungjup/youtube_live.json"  # 지금 공개된 GitHub Pages 파일
KEEP = 4
KST = timezone(timedelta(hours=9))
NS = {"atom": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}
DATE_IN_TITLE = re.compile(r"(20\d{2})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{1,2})")
ID_OK = re.compile(r"^[A-Za-z0-9_-]{11}$")
CH_OK = re.compile(r"^UC[A-Za-z0-9_-]{22}$")

# 화면에 나오는 순서 그대로(첫 장이 오선)
CHANNELS = [
    {"key": "oson", "name": "오선의 미국 증시", "handle": "@futuresnow", "channel_id": "UC_JJ_NhRqPKcIOj5Ko3W_3w",
     "topic": "오늘의 요약", "must": "오늘의 요약", "title_date": True},
    {"key": "orlando", "name": "올랜도 킴 미국주식", "handle": "@orlandocampus", "channel_id": "",
     "topic": "시황분석·종목"},
    {"key": "jieun", "name": "이지은의 이지스탁", "handle": "@easyunstock", "channel_id": "UCn7NS6hWwvD9ga1z22emTDA",
     "playlist": "PLUN6uKXPg5wdrbF-keSP49rzC5dKbQqnC", "topic": "핵심 이슈 요약"},
    {"key": "wepoll", "name": "위폴 WePoll", "handle": "@wepoll_original", "channel_id": "UCMnFS27HnroIc1D4ct37TUA",
     "topic": "라이브 방송"},
    {"key": "supe", "name": "수페TV", "handle": "@supe-tv", "channel_id": "UCfnqgWlC5IvJEAPTmyjaixA",
     "topic": "미국주식·ETF·배당"},
    {"key": "developmong", "name": "웅덩이매매법 디벨롭몽 - 미국주식", "handle": "@developmong",
     "channel_id": "UCvrOll07bwpNzGhBHRB5_yw", "topic": "미국주식·웅덩이매매법", "link_only": True},
]


def get(url, timeout=20):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (my-website youtube_live)", "Accept-Language": "ko-KR,ko;q=0.9"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def resolve_channel_id(html):
    """핸들 페이지 HTML에서 그 채널의 UC… id. 대표 주소(canonical)·externalId 순."""
    for pat in (r'<link rel="canonical" href="https://www\.youtube\.com/channel/(UC[A-Za-z0-9_-]{22})"',
                r'"externalId":"(UC[A-Za-z0-9_-]{22})"',
                r'<meta itemprop="identifier" content="(UC[A-Za-z0-9_-]{22})"'):
        m = re.search(pat, html)
        if m:
            return m.group(1)
    return ""


def kst_date(published):
    try:
        return datetime.fromisoformat(published.replace("Z", "+00:00")).astimezone(KST).strftime("%Y-%m-%d")
    except ValueError:
        return ""


def parse_feed(xml_bytes, ch):
    """RSS(Atom)에서 채널 규칙에 맞는 영상만 [{id,date,title}]로."""
    root = ET.fromstring(xml_bytes)
    rows = []
    for e in root.findall("atom:entry", NS):
        vid = (e.findtext("yt:videoId", "", NS) or "").strip()
        title = " ".join((e.findtext("atom:title", "", NS) or "").split())
        pub = (e.findtext("atom:published", "", NS) or "").strip()
        link = e.find("atom:link", NS)
        href = link.get("href", "") if link is not None else ""
        if not ID_OK.match(vid) or not title or "/shorts/" in href or "#shorts" in title.lower():
            continue
        if ch.get("must") and ch["must"] not in title:
            continue
        m = DATE_IN_TITLE.search(title) if ch.get("title_date") else None
        date = f"{m.group(1)}-{int(m.group(2)):02d}-{int(m.group(3)):02d}" if m else kst_date(pub)
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", date):
            continue
        desc = e.findtext('.//{http://search.yahoo.com/mrss/}description') or ''
        rows.append({"id": vid, "date": date, "title": title, **description_brief(desc)})
    return rows


def valid_items(d):
    items = (d or {}).get("items") if isinstance(d, dict) else None
    if not isinstance(items, list):
        return []
    return [i for i in items if isinstance(i, dict) and ID_OK.match(str(i.get("id", ""))) and i.get("title") and i.get("date")]


def has_full_summary(item):
    """화면에 내보낼 수 있는 4줄 요약인지(빈 줄·90자 초과 없음)."""
    lines = item.get("summary") if isinstance(item, dict) else None
    return (isinstance(lines, list) and len(lines) == 4
            and all(isinstance(s, str) and 0 < len(s.strip()) <= 90 for s in lines))


def merge(*lists, keep=KEEP):
    """앞 목록이 우선(같은 id면 앞의 제목·날짜). 날짜 최신순, 같은 날이면 먼저 나온 순."""
    by_id = {}
    quality = {"chapters": 1, "captions": 2, "description": 3, "reviewed": 4}
    for lst in lists:
        for i in lst:
            row = by_id.setdefault(i["id"], {k: i[k] for k in ("id", "date", "title")})
            source, lines = i.get("summarySource"), i.get("summary")
            # 배포 중에는 이전 공개본의 3줄과 저장소 4줄이 섞인다. 같은 ID의 4줄을 우선한다.
            if (isinstance(source, str) and source in quality and isinstance(lines, list) and len(lines) in (3, 4)
                    and all(isinstance(s, str) and 0 < len(s.strip()) <= 90 for s in lines)
                    and (len(lines), quality[source]) > (len(row.get('summary', [])), quality.get(row.get('summarySource'), 0))):
                row.update(summary=lines, summarySource=source)
    out = sorted(by_id.values(), key=lambda i: i["date"], reverse=True)
    return out if keep is None else out[:keep]


def ensure_summaries(data, *sources):
    """요약 없는 영상은 목록에 내보내지 않는다. 대신 그 채널의 이전 4줄 요약 영상을 남긴다.

    GitHub Actions 러너는 YouTube 자막 요청을 차단(RequestBlocked)해서 배포 때
    새 영상 요약을 채우지 못한다. 그런 날에도 화면이 빈 요약으로 바뀌지 않도록,
    새 영상은 요약이 붙기 전까지 공개 목록에서 보류하고 기존 요약 영상 4개를 유지한다.
    요약이 생기면(로컬 요약 작업·reviewed 커밋) 날짜순으로 다시 앞에 들어온다.
    """
    for ch in data.get("channels", []):
        extra = []
        for src in sources:
            other = src if isinstance(src, dict) and "items" in src and "channels" not in src else channel_of(src, ch.get("key"))
            extra.append(valid_items(other))
        pool = merge(ch.get("items", []), *extra, keep=None)
        complete = [i for i in pool if has_full_summary(i)]
        if complete:
            ch["items"] = complete[:KEEP]
    return data


def channel_of(d, key):
    if isinstance(d, dict):
        for c in d.get("channels") or []:
            if isinstance(c, dict) and c.get("key") == key:
                return c
    return None


def build_channel(ch, repo_c, live_c, feed_rows, now):
    """한 채널의 저장 내용. feed_rows가 None/빈 목록이면 RSS 실패로 보고 기존 목록만 합침."""
    items = merge(feed_rows or [], merge(valid_items(live_c), valid_items(repo_c)))
    olds = [c for c in (live_c, repo_c) if isinstance(c, dict)]
    updated = max((c.get("updated", "") for c in olds), default="")
    if feed_rows:
        updated = now.strftime("%Y-%m-%d %H:%M UTC")
    cid = ch.get("channel_id") or next((c.get("channel_id") for c in olds if CH_OK.match(str(c.get("channel_id", "")))), "")
    out = {"key": ch["key"], "name": ch["name"], "handle": ch["handle"], "channel_id": cid, "topic": ch["topic"],
           "updated": updated, "items": items}
    if ch.get("playlist"):
        out["playlist"] = ch["playlist"]
    if ch.get("link_only") and not items:
        out["link_only"] = True
    return out


def build(repo, live, feeds, now):
    """feeds: {key: rows 또는 None}. 쓸 영상이 하나도 없으면 None."""
    chans = [build_channel(ch, channel_of(repo, ch["key"]), channel_of(live, ch["key"]), feeds.get(ch["key"]), now) for ch in CHANNELS]
    if not any(c["items"] for c in chans):
        return None
    return {"updated": max((c["updated"] for c in chans), default=""), "channels": chans}


def fetch_rows(ch, known_id):
    cid = ch.get("channel_id") or known_id
    if not cid and not ch.get("playlist"):
        cid = resolve_channel_id(get(f"https://www.youtube.com/{ch['handle']}", timeout=15).decode("utf-8", "replace"))
        if not cid:
            raise RuntimeError("핸들 페이지에서 채널 id를 못 찾음")
        ch["channel_id"] = cid
        print(f"youtube_live: {ch['name']} 채널 id {cid}")
    q = f"playlist_id={ch['playlist']}" if ch.get("playlist") else f"channel_id={cid}"
    return parse_feed(get(f"https://www.youtube.com/feeds/videos.xml?{q}"), ch)


def dump(data):
    out = ["{", f'  "updated": {json.dumps(data["updated"])},', '  "channels": [']
    for n, c in enumerate(data["channels"]):
        head = {k: v for k, v in c.items() if k != "items"}
        items = ",\n".join("        " + json.dumps(i, ensure_ascii=False) for i in c["items"])
        body = "    {\n" + "".join(f"      {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)},\n" for k, v in head.items())
        body += f'      "items": [\n{items}\n      ]\n    }}' if c["items"] else '      "items": []\n    }'
        out.append(body + ("," if n < len(data["channels"]) - 1 else ""))
    out += ["  ]", "}", ""]
    text = "\n".join(out)
    json.loads(text)  # 형식 확인
    return text


def main(argv):
    offline = "--offline" in argv
    try:
        repo = json.loads(OUT.read_text(encoding="utf-8"))
    except Exception as exc:
        print(f"youtube_live: 저장소 파일 읽기 실패({exc})")
        repo = None
    live, feeds = None, {}
    if not offline:
        try:
            live = json.loads(get(LIVE, timeout=15).decode("utf-8"))
        except Exception as exc:
            print(f"youtube_live: 공개된 파일 못 읽음({exc}) → 저장소 파일 기준")
        for ch in CHANNELS:
            known = next((c.get("channel_id") for c in (channel_of(live, ch["key"]), channel_of(repo, ch["key"]))
                          if c and CH_OK.match(str(c.get("channel_id", "")))), "")
            try:
                feeds[ch["key"]] = fetch_rows(ch, known)
                print(f"youtube_live: {ch['name']} RSS {len(feeds[ch['key']])}개")
            except Exception as exc:
                print(f"youtube_live: {ch['name']} RSS 실패({exc}) → 기존 목록 유지")
    data = build(repo, live, feeds, datetime.now(timezone.utc))
    if not data:
        print("youtube_live: 쓸 영상이 없어 파일을 그대로 둠")
        return 0
    if not offline:
        fill_missing(data)
    ensure_summaries(data, live, repo)
    items = [v for ch in data['channels'] for v in ch['items']]
    print(f"youtube_live: 요약 {sum(bool(v.get('summary')) for v in items)}/{len(items)}개")
    if data == repo:
        print("youtube_live: 바뀐 것 없음")
        return 0
    OUT.write_text(dump(data), encoding="utf-8")
    for c in data["channels"]:
        print(f"youtube_live: {c['name']} {len(c['items'])}개" + (f" (최신 {c['items'][0]['date']})" if c["items"] else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
