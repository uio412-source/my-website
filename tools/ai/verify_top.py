"""피킹률(혜택률) 높은 카드 검산 — 공식 약관·상품 페이지에서 요율 문구가 실제로 보이는지 확인.

  python tools/ai/verify_top.py [--limit 12]

- cards.json에서 요율이 높은 카드부터 뽑아 termsUrl/sourceUrl을 확인한다.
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
    """엔진과 같은 규칙: 당첨·무이자·경품 문구는 요율이 아니고, 30%를 넘는 값은 조건부라 눌러 본다."""
    best = 0.0
    for b in card.get("benefits") or []:
        text = f"{b.get('rate', '')} {b.get('title', '')} {b.get('detail', '')}"
        if re.search(r"당첨|추첨|경품|무이자|이벤트", text):
            continue
        m = re.search(r"(\d+(?:\.\d+)?)\s*%", text)
        if not m:
            continue
        v = float(m.group(1))
        if v >= 50:  # '100% 당첨' 같은 홍보 문구
            continue
        if "최대" in text and v > 3:  # '최대 30%'는 조건부 → 기본 3%로 본다
            v = 3
        best = max(best, min(v, 30))
    return best


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=12)
    args = ap.parse_args()

    cards = json.loads(CARDS.read_text(encoding="utf-8"))["cards"]
    src = {c["id"]: c for c in json.loads(SOURCE.read_text(encoding="utf-8"))["cards"]}

    ranked = sorted(((best_rate(c), c) for c in cards), key=lambda x: -x[0])
    picks = [(r, c) for r, c in ranked if r >= 5][: args.limit]

    now = datetime.now(timezone(timedelta(hours=9)))
    result = {"built": now.strftime("%Y-%m-%dT%H:%M:%S+09:00"), "checked": 0, "verified": 0,
              "needsCheck": [], "unreachable": []}

    for rate, card in picks:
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
        if len(text.strip()) < 800:  # JS로만 그리는 페이지는 문구를 볼 수 없다
            result["needsCheck"].append({"id": card["id"], "name": card["name"], "rate": rate, "why": "JS 페이지(본문 없음)"})
            continue
        rate_txt = f"{rate:g}%"
        has_rate = rate_txt in text or rate_txt.replace(".0", "") in text
        has_name = card["name"].replace(" ", "")[:6] in text.replace(" ", "")
        if has_rate and has_name:
            result["verified"] += 1
        else:
            result["needsCheck"].append({
                "id": card["id"], "name": card["name"], "rate": rate, "url": url,
                "why": "요율 문구 없음" if not has_rate else "상품명 불일치",
            })

    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"검산 {result['checked']}장 · 확인 {result['verified']} · 재확인 {len(result['needsCheck'])} · 접속실패 {len(result['unreachable'])}")
    for row in result["needsCheck"][:6]:
        print(f"  - {row['name']} ({row.get('rate')}%) : {row.get('why')}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
