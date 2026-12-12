"""python3 tools/ungjup/test_youtube_live.py — youtube_live.py 규칙 확인(네트워크 없이)"""
import copy, sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import youtube_live as y

OSON, ORL, JIEUN = (copy.deepcopy(c) for c in y.CHANNELS)

FEED = """<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns="http://www.w3.org/2005/Atom">
 <entry><yt:videoId>AAAAAAAAAA1</yt:videoId><title>【미국 증시 오늘의 요약】 새 영상 - 2026/12/12</title><link rel="alternate" href="https://www.youtube.com/watch?v=AAAAAAAAAA1"/><published>2026-12-12T00:10:00+00:00</published></entry>
 <entry><yt:videoId>BBBBBBBBBB2</yt:videoId><title>오선 라이브 쇼츠</title><link rel="alternate" href="https://www.youtube.com/shorts/BBBBBBBBBB2"/><published>2026-12-12T03:00:00+00:00</published></entry>
 <entry><yt:videoId>CCCCCCCCCC3</yt:videoId><title>【미국 증시 오늘의 요약】 날짜 없는 제목</title><link rel="alternate" href="https://www.youtube.com/watch?v=CCCCCCCCCC3"/><published>2026-12-10T22:00:00+00:00</published></entry>
</feed>""".encode()
NOW = datetime(2026, 12, 13, 1, 0, tzinfo=timezone.utc)

# 오선: '오늘의 요약'만, 제목 날짜 우선, 없으면 게시일(한국 날짜: 12-10 22:00 UTC → 12-11)
rows = y.parse_feed(FEED, OSON)
assert [(r["id"], r["date"]) for r in rows] == [("AAAAAAAAAA1", "2026-12-12"), ("CCCCCCCCCC3", "2026-12-11")], rows
# 올랜도: 제목 조건 없음, 쇼츠 제외
rows2 = y.parse_feed(FEED, ORL)
assert [r["id"] for r in rows2] == ["AAAAAAAAAA1", "CCCCCCCCCC3"], rows2

REPO = {"updated": "2026-12-12 01:00 UTC", "channels": [
    {"key": "oson", "updated": "2026-12-12 01:00 UTC", "items": [
        {"id": "IeUnJgShE9E", "date": "2026-12-11", "title": "t11"}, {"id": "c3xApHfXQlA", "date": "2026-12-10", "title": "t10"},
        {"id": "gzJplXJirmA", "date": "2026-12-09", "title": "t09"}, {"id": "RJg4U-MbwBM", "date": "2026-12-08", "title": "t08"}]},
    {"key": "orlando", "channel_id": "UCxxxxxxxxxxxxxxxxxxxxxx", "updated": "", "items": [{"id": "wE6-Y8NlfKk", "date": "2026-12-12", "title": "o"}]},
    {"key": "jieun", "updated": "", "items": []}]}

d = y.build(REPO, None, {"oson": rows}, NOW)
o = d["channels"][0]
assert [c["key"] for c in d["channels"]] == ["oson", "orlando", "jieun"]
assert [i["date"] for i in o["items"]] == ["2026-12-12", "2026-12-11", "2026-12-11", "2026-12-10"], o["items"]
assert o["updated"] == "2026-12-13 01:00 UTC"
# RSS가 없거나 실패한 채널은 기존 목록·updated·찾아 둔 채널 id 그대로, 빈 채널은 빈 채로
assert d["channels"][1]["items"] == REPO["channels"][1]["items"] and d["channels"][1]["channel_id"] == "UCxxxxxxxxxxxxxxxxxxxxxx"
assert d["channels"][2]["items"] == [] and d["channels"][2]["playlist"]
for fail in (None, []):
    k = y.build(REPO, None, {"oson": fail}, NOW)
    assert k["channels"][0]["items"] == REPO["channels"][0]["items"] and k["channels"][0]["updated"] == "2026-12-12 01:00 UTC", k

# 공개 파일이 저장소보다 새로우면 RSS가 실패해도 공개본 기준(옛 목록으로 돌아가지 않음)
LIVE = copy.deepcopy(REPO)
LIVE["channels"][0]["items"] = [{"id": "AAAAAAAAAA1", "date": "2026-12-12", "title": "new"}] + REPO["channels"][0]["items"][:3]
LIVE["channels"][0]["updated"] = "2026-12-13 01:00 UTC"
k = y.build(REPO, LIVE, {}, NOW)
assert k["channels"][0]["items"][0]["id"] == "AAAAAAAAAA1" and k["channels"][0]["updated"] == "2026-12-13 01:00 UTC"
assert len(k["channels"][0]["items"]) == 4

# 쓸 게 하나도 없으면 None(빈 파일을 쓰지 않음)
assert y.build(None, None, {}, NOW) is None
assert y.build({"channels": [{"key": "oson", "items": "x"}]}, None, {"oson": []}, NOW) is None

# 핸들 페이지에서 채널 id 찾기
assert y.resolve_channel_id('<link rel="canonical" href="https://www.youtube.com/channel/UC84OTRAO0FMDgMY1u9pbOBg">') == "UC84OTRAO0FMDgMY1u9pbOBg"
assert y.resolve_channel_id('..."externalId":"UCn7NS6hWwvD9ga1z22emTDA"...') == "UCn7NS6hWwvD9ga1z22emTDA"
assert y.resolve_channel_id("없음") == ""

# 저장 형식이 JSON으로 다시 읽힘
import json
assert json.loads(y.dump(d)) == d
print("youtube_live 테스트 통과")
