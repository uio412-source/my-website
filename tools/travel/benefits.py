"""Mr. Travel 혜택 요약 — 2026-12-06 HJ 지시로 폐지했습니다.

Mr. Travel은 카드 혜택을 더 이상 보여 주지 않습니다(카드 혜택은 Mr. Cards & Pay).
`travel/benefits.json`과 화면 연결은 지웠고, 이 파일은 배포 워크플로
(`.github/workflows/deploy.yml`의 "Mr. Travel 혜택 요약" 단계)가 계속 부르기 때문에
아무것도 만들지 않고 정상 종료만 합니다.

워크플로 파일은 GitHub App 권한(workflows)이 없어 이번에 고치지 못했습니다.
그 권한이 있는 작업에서 deploy.yml의 해당 단계를 지우면 이 파일도 함께 지울 수 있습니다.
"""
import sys


def main():
    print("travel/benefits.py: 폐지됨(2026-12-06) — 카드 혜택 요약을 만들지 않습니다.")


if __name__ == "__main__":
    main()
    sys.exit(0)
