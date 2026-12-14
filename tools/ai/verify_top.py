"""상품 피킹률 상위 카드의 산식과 공식 페이지 문구를 별도 확인한다.

  python tools/ai/verify_top.py [--limit 12]

- cards.json에서 검수 피킹률이 높은 카드부터 뽑아 termsUrl/sourceUrl을 확인한다.
- 결과: paymorevent/data/verify-top.json (verified / needsCheck / unreachable)
- 배포를 막지 않는다. 주 1회 돌려 순위 상위 카드가 조용히 틀어지는지 감시하는 용도.
"""
import argparse
import json
import re
import subprocess
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CARDS = ROOT / "paymorevent/public/ai/cards.json"
SOURCE = ROOT / "paymorevent/data/catalog-snapshot.json"
OUT = ROOT / "paymorevent/data/verify-top.json"
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/126.0 Safari/537.36")


def fetch(url: str, timeout: int = 15) -> str:
    try:
        out = subprocess.run(["curl", "-sL", "--compressed", "--max-time", str(timeout), "-A", UA, url],
                             capture_output=True, check=True).stdout
        return out.decode("utf-8", "ignore")
    except Exception:
        return ""


def best_rate(card) -> float:
    """개별 매장의 할인율이 아니라 목록과 같은 검수 피킹률로 순위를 매긴다."""
    return card.get("pickingRate") or 0


def math_checked(card) -> bool:
    rows = card.get("pickingScenarios") or []
    return bool(rows) and all(row["monthlySpend"] > 0 and abs(
        100 * row["monthlyBenefit"] / row["monthlySpend"] - best_rate(card)
    ) < 1e-6 for row in rows)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=12)
    args = ap.parse_args()

    cards = json.loads(CARDS.read_text(encoding="utf-8"))["cards"]
    src = {c["id"]: c for c in json.loads(SOURCE.read_text(encoding="utf-8"))["cards"]}

    ranked = sorted(((best_rate(c), c) for c in cards), key=lambda x: -x[0])
    picks = [(r, c) for r, c in ranked if r >= 5][: args.limit]

    now = datetime.now(timezone(timedelta(hours=9)))
    result = {"built": now.strftime("%Y-%m-%dT%H:%M:%S+09:00"), "checked": 0, "verified": 0, "mathChecked": 0,
              "needsCheck": [], "unreachable": []}

    for rate, card in picks:
        calculated = bool(card.get("pickingScenarios"))
        if math_checked(card):
            result["mathChecked"] += 1
        elif calculated:
            result["needsCheck"].append({"id": card["id"], "name": card["name"], "rate": rate, "why": "월 혜택/총결제액 불일치"})
            continue
        meta = src.get(card["id"], {})
        url = meta.get("termsUrl") or meta.get("sourceUrl") or ""
        if not url:
            result["needsCheck"].append({"id": card["id"], "name": card["name"], "rate": rate, "why": "URL 없음"})
            continue
        html = fetch(url)
        result["checked"] += 1
        if not html:
            result["unreachable"].append({"id": card["id"], "name": card["name"], "url": url})
            continue
        text = re.sub(r"<[^>]+>", " ", html)
        if html.startswith("%PDF") or len(text.strip()) < 800:  # JS로만 그리는 페이지는 문구를 볼 수 없다
            result["needsCheck"].append({"id": card["id"], "name": card["name"], "rate": rate, "why": "PDF·동적 문서(원문 대조 필요)"})
            continue
        # 합산 시나리오는 공식 페이지에 같은 백분율이 보여도 약관 검증이 아니다.
        has_rate = re.search(r"(?<![0-9.])" + re.escape(f"{rate:g}") + r"\s*%", text)
        has_name = card["name"].replace(" ", "") in re.sub(r"\s+", "", text)
        if not calculated and has_rate and has_name:
            result["verified"] += 1
        else:
            result["needsCheck"].append({
                "id": card["id"], "name": card["name"], "rate": rate, "url": url,
                "why": ("합산 피킹률: 혜택별 한도·실적 별도 대조" if calculated else
                        "요율 문구 없음" if not has_rate else "상품명 불일치"),
            })

    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"산식 일치 {result['mathChecked']}장 · 원문 접속 시도 {result['checked']}장 · 단일 요율 문구 확인 {result['verified']} · 재확인 {len(result['needsCheck'])} · 접속실패 {len(result['unreachable'])}")
    for row in result["needsCheck"][:6]:
        print(f"  - {row['name']} ({row.get('rate')}%) : {row.get('why')}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())