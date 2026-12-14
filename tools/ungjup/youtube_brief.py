"""증시상황 카드용 한국어 요약. 전체 자막과 설명란은 배포하지 않는다."""
import re
from time import monotonic

NOISE = re.compile(r'https?://|www\.|@|#|구독|좋아요|협찬|광고|고객센터|멤버십|무료|채널 가입|투자 권유|오프닝|인트로|아웃트로|클로징|^\d+년 .*증시 요약')
CHAPTER = re.compile(r'^(?:\d{1,2}:)?\d{1,2}:\d{2}\s*[-–:]?\s*(.+)')


def description_brief(text):
    """채널의 요약 목록 또는 주제별 챕터. 제목·해시태그·홍보 문구는 요약으로 쓰지 않는다."""
    bullets, chapters = [], []
    for line in text.splitlines():
        line = line.strip()
        match = CHAPTER.match(line)
        if match:
            group, point = chapters, match[1]
        elif line.startswith(('•', '▪', '▶ ', '- ', '* ', '●')):
            group, point = bullets, line[1:].strip()
        else:
            continue
        if (7 <= len(point) <= 54 and re.search('[가-힣]', point)
                and not NOISE.search(point) and point not in group):
            group.append(point)
    for source, group in [('description', bullets), ('chapters', chapters)]:
        if len(group) >= 4:
            return {'summary': group[:4], 'summarySource': source}
    return {}


# 제목은 문장 관련도 판단에만 사용. 숫자, 부정어, 전망 표현은 원문대로 둔다.
MARKET = re.compile(r'나스닥|다우|S&P|코스피|증시|지수|주가|실적|오라클|마이크론|엔비디아|삼성전자|전력망|관광객|수급|소비|산업|실업|코스닥|소프트웨어|긴축|유동성|신용|생산|수익|매출|영업이익|수요|공급|투자|자금|수주|금리|유가|물가|고용|연준|채권|환율|달러|매도|매수|반도체|메모리|AI|데이터 센터|로봇|관세|수출|수입|규제|경기|인플레이션|원유|자사주|금융|외국인|기업|국채|전력|변동성|FOMC|CPI|GDP')
CHANGE = re.compile(r'상승|하락|올랐|내렸|급락|급등|반등|완화|인상|인하|증가|감소|우려|개선|전망|하향|상향|예상|부담|확대|급반등|결정|조정|대비|과잉|축소|강세|약세|둔화|부진|돌파|경신|부족|회복')
FILLER = re.compile(r'^(?:(?:자|어|아|네|예|뭐|이제|그래서|그다음에|그다음|또|음|일단|저|지금은요)[, ]+)+')


def caption_brief(text, title):
    """한국어 공개 자막의 완결 문장 중 영상 주제와 가까운 서로 다른 요점 네 개를 추린다."""
    keywords = set(re.findall(r'[가-힣]{2,}|[A-Z]{2,}', title)) - {'오늘의', '요약', '시황분석', '미국', '주요', '지금', '시대는', '모두', '과연', '때문', '관심종목', '있는', '해야', '가장', '크게', '투자', '현황', '버디버디', '위폴', '주간시황'}
    text = ' '.join(re.sub(r'\[[^\]]{1,20}\]', ' ', text).split())
    candidates = []
    for pos, line in enumerate(re.split(r'(?<=[.!?])\s+|\s*>>\s*', text)):
        line = FILLER.sub('', line.strip())
        if (not 12 <= len(line) <= 56 or not line.endswith(('다.', '죠.', '요.')) or NOISE.search(line)
                or re.search(r'왼쪽|오른쪽|얘들이|요런|%로 \d+%|^반면에 |보게 되면|뭐가 있었냐면|마찬가지|너도나도|정도입니다|^해당|^저는|아류|^우리가|^그럼|^근데|^그런|이런|오케이|했다면서|^하나|^가상 금리|^그러면|하겠다\.|하겠고|오버웨이트|매수해야|매도해야|사세요|파세요|보내드|목표 주가|상승 여력|갖다|어마어마|(?:19|20)\d\d년|\d+\.\d+ \d+|^\d+\.\d+%|좀 |했더니|(?:차장|부장|대표|위원)님', line)
                or re.search(r'안녕|감사|말씀|보시|보시면|보도록|이야기|여러분|저희|그렇|이렇게|같은데|거든요|거예요|^이게|^그게|\b뭐 |\b어 |아까|있잖아요|했죠|클릭|링크', line)):
            continue
        topics = set(MARKET.findall(line)) | {w for w in keywords if w in line}
        if not topics or (not CHANGE.search(line) and len(topics) < 2 and not topics & keywords):
            continue
        score = (2 * min(len(topics), 3) + 4 * bool(topics & keywords) + 3 * bool(CHANGE.search(line))
                 + 2 * bool(re.search(r'\d(?:%|bp|조|억)', line)) + (pos < 12) - len(line) / 14)
        candidates.append((score, pos, line, topics))
    picked, used = [], set()
    while candidates and len(picked) < 4:
        top = max(candidates, key=lambda r: r[0] - 3 * len(r[3] & used))
        picked.append(top)
        used.update(top[3])
        candidates = [r for r in candidates if r[2] != top[2] and r[3] != top[3]]
    return [p[2] for p in sorted(picked, key=lambda r: r[1])] if len(picked) == 4 else []


def fetch_captions(video_id):
    from requests import Session
    from youtube_transcript_api import YouTubeTranscriptApi

    class TimedSession(Session):
        def request(self, *args, **kwargs):
            kwargs['timeout'] = (3, 5)
            return super().request(*args, **kwargs)

    with TimedSession() as client:
        api = YouTubeTranscriptApi(http_client=client)
        track = api.fetch(video_id, languages=['ko', 'ko-KR'])
        return ' '.join(segment.text for segment in track)


def fill_missing(data, fetch=fetch_captions, budget=40):
    """기존 요약은 재사용하고 최신 영상부터 채운다. 자막이 늦게 뜨면 다음 수집 때 재시도."""
    deadline = monotonic() + budget
    pending = [v for ch in data['channels'] for v in ch['items']
               if len(v.get('summary', [])) < 4 and v.get('summarySource') != 'reviewed']
    for video in sorted(pending, key=lambda v: v['date'], reverse=True):
        if monotonic() >= deadline:
            break
        try:
            lines = caption_brief(fetch(video['id']), video['title'])
        except ImportError:
            print('youtube_live: 자막 모듈 없음, 기존 요약·RSS 사용')
            break
        except Exception as exc:
            print(f"youtube_live: {video['id']} 자막 보류 ({type(exc).__name__})")
            if type(exc).__name__ in ('RequestBlocked', 'IpBlocked', 'TooManyRequests'):
                break
            continue
        if lines:
            video.update(summary=lines, summarySource='captions')