"""python3 tools/ungjup/test_oson_live.py — oson_live.py 규칙 확인(네트워크 없이)"""
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import oson_live as o

FEED = """<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns="http://www.w3.org/2005/Atom">
 <entry><yt:videoId>AAAAAAAAAA1</yt:videoId><title>【미국 증시 오늘의 요약】 새 영상 - 2026/12/12</title><published>2026-12-12T00:10:00+00:00</published></entry>
 <entry><yt:videoId>BBBBBBBBBB2</yt:videoId><title>오선 라이브 쇼츠</title><published>2026-12-12T03:00:00+00:00</published></entry>
 <entry><yt:videoId>CCCCCCCCCC3</yt:videoId><title>【미국 증시 오늘의 요약】 날짜 없는 제목</title><published>2026-12-10T22:00:00+00:00</published></entry>
</feed>""".encode()
NOW = datetime(2026, 12, 13, 1, 0, tzinfo=timezone.utc)
REPO = {"channel": "오선의 미국 증시 라이브", "handle": "@futuresnow", "updated": "2026-12-12 01:00 UTC", "items": [
    {"id": "IeUnJgShE9E", "date": "2026-12-11", "title": "t11"}, {"id": "c3xApHfXQlA", "date": "2026-12-10", "title": "t10"},
    {"id": "gzJplXJirmA", "date": "2026-12-09", "title": "t09"}, {"id": "RJg4U-MbwBM", "date": "2026-12-08", "title": "t08"}]}

rows = o.parse_feed(FEED)
assert [r["id"] for r in rows] == ["AAAAAAAAAA1", "CCCCCCCCCC3"], rows
assert rows[0]["date"] == "2026-12-12" and rows[1]["date"] == "2026-12-10"

d = o.build(REPO, None, rows, NOW)
assert [i["date"] for i in d["items"]] == ["2026-12-12", "2026-12-11", "2026-12-10", "2026-12-10"], d["items"]
assert len(d["items"]) == 4 and d["updated"] == "2026-12-13 01:00 UTC"

# RSS 실패/빈 결과: 기존 목록·updated 그대로
for fail in (None, []):
    k = o.build(REPO, None, fail, NOW)
    assert k["items"] == REPO["items"] and k["updated"] == REPO["updated"], k

# 공개 파일이 저장소보다 새로우면 RSS가 실패해도 공개본 기준(옛 목록으로 돌아가지 않음)
LIVE = {"updated": "2026-12-13 01:00 UTC", "items": [{"id": "AAAAAAAAAA1", "date": "2026-12-12", "title": "new"}] + REPO["items"][:3]}
k = o.build(REPO, LIVE, None, NOW)
assert k["items"][0]["id"] == "AAAAAAAAAA1" and k["updated"] == "2026-12-13 01:00 UTC" and len(k["items"]) == 4

# 쓸 게 없으면 None(빈 목록을 쓰지 않음)
assert o.build(None, None, None, NOW) is None
assert o.build({"items": []}, {"items": "x"}, [], NOW) is None
print("oson_live 테스트 통과")
