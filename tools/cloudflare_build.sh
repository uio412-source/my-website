#!/usr/bin/env bash
# 공개용 복제본 Cloudflare Pages(Git 연결) 빌드 명령:  bash tools/cloudflare_build.sh   → 출력 폴더 _site
# 배포 워크플로(deploy.yml)의 데이터 단계와 같은 순서로 돌고, 루트 주소(/)용으로 묶습니다.
# 환경 변수: SITE_URL(공개 주소, 예 https://프로젝트.pages.dev/ — 대표 주소·공유 미리보기에 씀), GA4_ID(선택)
set -u
python3 -m pip install --quiet numpy pandas exchange-calendars==4.13.4 && python3 tools/ungjup/build.py || echo "줍줍 지표 갱신 실패: 저장소 데이터로 계속"
# QQQ 등 마켓뷰 종목이 빠졌거나 오래된 데이터면 빌드 실패 → Cloudflare는 이전 배포본을 그대로 둠 (2026-12-13)
if ! python3 tools/ungjup/check_deploy.py; then
  python3 tools/ungjup/universe_snapshot.py --core || exit 1
  python3 tools/ungjup/check_deploy.py || exit 1
fi
python3 tools/ungjup/universe_snapshot.py || true
python3 tools/ungjup/universe.py --budget 300 || true
python3 -m pip install -q --retries 1 --timeout 8 youtube-transcript-api==1.2.6 || echo '자막 모듈 설치 실패: RSS·기존 요약 사용'
timeout 120 python3 tools/ungjup/youtube_live.py || true
python3 tools/data/inbox.py merge || exit 1
python3 tools/ai/cards_compact.py || exit 1
python3 tools/data/queue.py || true
python3 tools/travel/benefits.py || true
python3 tools/travel/prep.py || true
python3 tools/travel/pay_events.py || true
# 페이사 해외결제 이벤트·환율·바이낸스 Earn: deploy.yml 14~16단계와 같은 순서 (2026-12-15)
# 이 세 단계가 없으면 운영(cf-public)이 저장소에 커밋된 옛 파일을 그대로 내보냅니다.
python3 tools/travel/pay_events_pay.py || true
python3 tools/travel/fx.py || true
python3 tools/savings/binance_earn.py --offline || true
timeout 300 python3 tools/hotels/images.py || true
sha="${CF_PAGES_COMMIT_SHA:-dev}"
python3 tools/stamp_version.py "${sha:0:7}" >/dev/null || exit 1
python3 tools/site_dist.py --out _site --base / --url "${SITE_URL:-${CF_PAGES_URL:-https://example.pages.dev/}}" --ga "${GA4_ID:-}"
