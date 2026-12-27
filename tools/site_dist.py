"""배포 파일 묶기: 같은 저장소로 GitHub Pages(/my-website/)와 공개용 복제본(Cloudflare Pages, 루트 /) 둘 다 만듭니다.

  python tools/site_dist.py --out DIR [--base /my-website/] [--url https://.../] [--ga G-XXXX]

- 먼저 배포 워크플로의 데이터 단계(inbox merge·stamp_version 등)가 끝난 상태에서 실행합니다.
- paymorevent(Mr.Cards & Pay)를 --base에 맞춰 빌드해서 DIR/paymorevent/에 넣고, 나머지 파일은 그대로 복사합니다.
- --base가 기본값(/my-website/)이 아니면 HTML·robots.txt·sitemap 안의 GitHub Pages 주소와 404.html의 /my-website/ 경로를
  새 주소로 바꿉니다(대표 주소·공유 미리보기가 공개용 주소를 가리키게). 데이터 JSON과 JS는 건드리지 않습니다.
- --ga를 주면 DIR 안의 모든 HTML에 GA4 태그를 넣습니다(공개용에만 씀).
"""
import argparse, os, re, shutil, subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GH_BASE = "/my-website/"
GH_URL = "https://uio412-source.github.io/my-website/"
SKIP_TOP = {".git", ".github", "paymorevent", "node_modules", ".ungjup-cache", "_site"}
TEXT_SUFFIX = {".html", ".xml", ".txt"}
GA_ID = re.compile(r"^G-[A-Z0-9]{4,20}$")


def build_paymorevent(base, url):
    env = {**os.environ, "SITE_BASE": base + "paymorevent/", "SITE_URL": url + "paymorevent/"}
    app = ROOT / "paymorevent"
    if not (app / "node_modules").exists():
        subprocess.run(["npm", "ci"], cwd=app, env=env, check=True)
    subprocess.run(["npm", "run", "build"], cwd=app, env=env, check=True)
    return app / "dist"


def copy_site(out, dist):
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    for item in ROOT.iterdir():
        if item.name in SKIP_TOP:
            continue
        if item.is_dir():
            shutil.copytree(item, out / item.name, ignore=shutil.ignore_patterns("__pycache__", "*.pyc", "node_modules", ".env"))
        else:
            shutil.copy2(item, out / item.name)
    shutil.copytree(dist, out / "paymorevent")


def rewrite_urls(out, base, url):
    changed = 0
    for path in out.rglob("*"):
        if path.suffix not in TEXT_SUFFIX or not path.is_file():
            continue
        text = path.read_text(encoding="utf-8", errors="surrogateescape")
        new = text.replace(GH_URL, url)
        if path == out / "404.html":
            new = new.replace(f'"{GH_BASE}', f'"{base}')
        if new != text:
            path.write_text(new, encoding="utf-8", errors="surrogateescape")
            changed += 1
    print(f"  주소 바꿈: {changed}개 파일")


def add_ga(out, ga):
    tag = (f'<script async src="https://www.googletagmanager.com/gtag/js?id={ga}"></script>\n'
           f"<script>window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments);}}"
           f"gtag('js',new Date());gtag('config','{ga}');</script>\n")
    count = 0
    for path in out.rglob("*.html"):
        text = path.read_text(encoding="utf-8", errors="surrogateescape")
        if "googletagmanager.com/gtag/js" in text or "</head>" not in text:
            continue
        path.write_text(text.replace("</head>", tag + "</head>", 1), encoding="utf-8", errors="surrogateescape")
        count += 1
    print(f"  GA4 태그: {count}개 HTML")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--base", default=GH_BASE)
    ap.add_argument("--url", default=GH_URL)
    ap.add_argument("--ga", default="")
    args = ap.parse_args()
    base = "/" + args.base.strip("/") + "/" if args.base.strip("/") else "/"
    url = args.url.rstrip("/") + "/"
    out = Path(args.out).resolve()
    if args.ga and not GA_ID.match(args.ga):
        raise SystemExit(f"GA4 측정 ID 형식이 아님: {args.ga}")
    print(f"배포 파일: base={base} url={url} → {out}")
    copy_site(out, build_paymorevent(base, url))
    if base != GH_BASE or url != GH_URL:
        rewrite_urls(out, base, url)
    if args.ga:
        add_ga(out, args.ga)
    files = sum(1 for p in out.rglob("*") if p.is_file())
    print(f"  파일 {files}개")


if __name__ == "__main__":
    main()
