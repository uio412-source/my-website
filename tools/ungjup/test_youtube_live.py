"""python3 tools/ungjup/test_youtube_live.py — youtube_live.py 규칙 확인(네트워크 없이)"""
import copy, sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import youtube_live as y

by_key = {ch['key']: copy.deepcopy(ch) for ch in y.CHANNELS}
OSON, ORL, JIEUN = (by_key[k] for k in ('oson', 'orlando', 'jieun'))
assert 'supe' in by_key, '수페TV 채널 누락'
SUPE = by_key['supe']
assert (SUPE['name'], SUPE['handle'], SUPE['channel_id']) == ('수페TV', '@supe-tv', 'UCfnqgWlC5IvJEAPTmyjaixA')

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
assert y.parse_feed(FEED, SUPE) == rows2  # 일반 영상만, 쇼츠 제외

REPO = {"updated": "2026-12-12 01:00 UTC", "channels": [
    {"key": "oson", "updated": "2026-12-12 01:00 UTC", "items": [
        {"id": "IeUnJgShE9E", "date": "2026-12-11", "title": "t11"}, {"id": "c3xApHfXQlA", "date": "2026-12-10", "title": "t10"},
        {"id": "gzJplXJirmA", "date": "2026-12-09", "title": "t09"}, {"id": "RJg4U-MbwBM", "date": "2026-12-08", "title": "t08"}]},
    {"key": "orlando", "channel_id": "UCxxxxxxxxxxxxxxxxxxxxxx", "updated": "", "items": [{"id": "wE6-Y8NlfKk", "date": "2026-12-12", "title": "o"}]},
    {"key": "jieun", "updated": "", "items": []}]}

d = y.build(REPO, None, {"oson": rows}, NOW)
o = d["channels"][0]
assert [c["key"] for c in d["channels"]] == ["oson", "orlando", "jieun", "wepoll", "supe", "developmong"]
mong = y.channel_of(d, "developmong")
assert (mong["handle"], mong["channel_id"]) == ("@developmong", "UCvrOll07bwpNzGhBHRB5_yw")
assert mong["link_only"] and not mong["items"]
loaded = y.build(REPO, None, {"developmong": rows2}, NOW)
assert y.channel_of(loaded, "developmong")["items"] == rows2
assert not y.channel_of(loaded, "developmong").get("link_only")
assert y.channel_of(y.build(REPO, loaded, {}, NOW), "developmong")["items"] == rows2
supe = y.build(REPO, None, {'supe': rows2}, NOW)
assert y.channel_of(supe, 'supe')['items'] == rows2
assert y.channel_of(y.build(REPO, supe, {}, NOW), 'supe')['items'] == rows2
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
# 같은 날 올린 영상도 ID로 구분. 날짜·제목은 RSS, 검증된 요약은 같은 ID에서만 보존.
brief = ["반도체주가 반등했습니다.", "유가가 하락했습니다.", "국채 금리는 상승했습니다."]
old = dict(rows[0], title="옛 제목", summary=brief, summarySource="captions")
other = dict(rows[1], date=old["date"])
merged = y.merge([rows[0], other], [old])
assert merged[0].get("summary") == brief and merged[0]["title"] == rows[0]["title"], merged
assert merged[0]["summarySource"] == "captions" and "summary" not in merged[1]
# 제작자가 쓴 핵심요약/타임라인만 선별. 후원 링크나 날짜, 제목을 되풀이하지 않음.
def with_description(desc):
    media = '<media:group xmlns:media="http://search.yahoo.com/mrss/"><media:description>' + desc + '</media:description></media:group>'
    return y.parse_feed(FEED.replace(b'</entry>', media.encode() + b'</entry>', 1), JIEUN)[0]

points = ['메모리 수요 회복과 공급 부족', '미국 장기 국채 금리의 하락', '반도체 기업의 자사주 매입 확대', '원유 선물 가격의 하락']
creator = with_description('#광고\n[핵심요약]\n• 구독 이벤트 https://example.org/\n• ' + '\n• '.join(points))
assert with_description('[핵심요약]\n* ' + '\n* '.join(points)).get('summary') == points
assert creator.get('summary') == points and creator['summarySource'] == 'description', creator
chapters = with_description('00:00 인트로\n01:23 금리 인상과 연준의 메시지\n04:09 AI 투자와 Nscale 변수\n23:41 로봇주의 핵심은 수주\n26:00 수출 증가와 원화 강세\n28:00 주요 이벤트 일정\n32:49 아웃트로')
assert chapters.get('summary') == ['금리 인상과 연준의 메시지', 'AI 투자와 Nscale 변수', '로봇주의 핵심은 수주', '수출 증가와 원화 강세']
assert chapters['summarySource'] == 'chapters'
assert 'summary' not in with_description('#미국주식\n구독권 : https://example.org\n00:00 26년 12월 11일 (금) 증시 요약')
assert y.merge([chapters], [old])[0]['summary'] == chapters['summary']
# 새 영상은 자막에서 핵심 문장을 뽑고, 빈 자막·실패는 이전 날짜의 요약을 가져오지 않음.
from youtube_brief import caption_brief
script = '안녕하세요. 구독과 좋아요 부탁드립니다. 미국 증시는 상승 마감했습니다. 나스닥은 1.3% 올랐습니다. 나스닥은 1.3% 올랐습니다. 연준은 추가 금리 인상을 예고했습니다. 유가는 공급 우려 완화로 하락했습니다. 감사합니다.'
selected = caption_brief(script, '미국 증시 오늘의 요약 · 나스닥과 금리')
assert len(set(selected)) == len(selected) == 4, selected
assert any('1.3%' in line for line in selected) and all('구독' not in line for line in selected), selected
assert not caption_brief('안녕하세요. 감사합니다.', '나스닥이 상승했습니다.')
# 자막 조회는 요약이 없는 영상만 대상. 실패해도 다른 영상은 채우고 재실행 때 다시 시도한다.
import youtube_brief as b
attempts = []
def fetch_text(vid):
    attempts.append(vid)
    if vid == 'AAAAAAAAAA2':
        raise TimeoutError()
    return script

unavailable = dict(rows[0], id='AAAAAAAAAA2')
pending = dict(rows[0], id='AAAAAAAAAA3')
channel = {'items': [dict(old, summarySource='reviewed'), unavailable, pending, dict(creator, id='AAAAAAAAAA4')]}
b.fill_missing({'channels': [channel]}, fetch_text)
assert attempts == ['AAAAAAAAAA2', 'AAAAAAAAAA3'] and 'summary' not in unavailable
assert pending['summarySource'] == 'captions' and old['summary'] == brief
b.fill_missing({'channels': [channel]}, fetch_text)
assert attempts == ['AAAAAAAAAA2', 'AAAAAAAAAA3', 'AAAAAAAAAA2']
assert y.merge([old], [dict(old, summary=points, summarySource='reviewed')])[0]['summary'] == points
assert y.merge([dict(old, summarySource='reviewed')], [dict(old, summary=points, summarySource='reviewed')])[0]['summary'] == points
upgrade = dict(old)
b.fill_missing({'channels': [{'items': [upgrade]}]}, fetch_text)
assert len(upgrade['summary']) == 4
assert len(pending['summary']) == 4

# 4줄 요약이 없는 새 영상은 배포본 목록에 내보내지 않는다(이전 요약 영상 4개 유지).
# 요약이 붙으면(로컬 수집·reviewed) 날짜순으로 다시 들어온다.
def sm(vid, day): return {'id': vid, 'date': day, 'title': vid, 'summary': ['가', '나', '다', '라'], 'summarySource': 'reviewed'}
old4 = [sm('OLD00000001', '2026-12-04'), sm('OLD00000002', '2026-12-03'), sm('OLD00000003', '2026-12-02'), sm('OLD00000004', '2026-12-01')]
repo4 = {'channels': [{'key': 'oson', 'items': old4}]}
fresh = {'id': 'NEW00000001', 'date': '2026-12-12', 'title': 'new'}
out = {'channels': [{'key': 'oson', 'items': [fresh] + old4[:3]}]}
y.ensure_summaries(out, repo4, None)
assert [i['id'] for i in out['channels'][0]['items']] == ['OLD00000001', 'OLD00000002', 'OLD00000003', 'OLD00000004'], out
out = {'channels': [{'key': 'oson', 'items': [dict(fresh, summary=['하나', '둘', '셋'], summarySource='captions')] + old4[:3]}]}
y.ensure_summaries(out, repo4, None)
assert [i['id'] for i in out['channels'][0]['items']] == ['OLD00000001', 'OLD00000002', 'OLD00000003', 'OLD00000004'], '3줄은 미완성'
out = {'channels': [{'key': 'oson', 'items': [dict(fresh, summary=['하나', '둘', '셋', '넷'], summarySource='captions')] + old4[:3]}]}
y.ensure_summaries(out, repo4, None)
assert [i['id'] for i in out['channels'][0]['items']] == ['NEW00000001', 'OLD00000001', 'OLD00000002', 'OLD00000003'], out
print("youtube_live 테스트 통과")
