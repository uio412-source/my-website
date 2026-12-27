#!/usr/bin/env python3
"""Manual, fail-closed stock universe refresh. No network calls; stdlib only."""
import argparse
import csv
import datetime as dt
import html
import io
import json
import re
import zipfile
from html.parser import HTMLParser
from pathlib import Path
from xml.etree import ElementTree as ET

SPY = "https://www.ssga.com/library-content/products/fund-data/etfs/us/holdings-daily-us-en-spy.xlsx"
IVV = "https://www.ishares.com/us/products/239726/ishares-core-s-p-500-etf/latest-holdings.csv"
VOO = "https://advisors.vanguard.com/investments/products/voo/vanguard-sp-500-etf"
QQQ = "https://dng-api.invesco.com/cache/v1/accounts/en_US/shareclasses/46090E103/holdings/fund?idType=cusip&productType=ETF"
SCHD = "https://www.schwabassetmanagement.com/allholdings/schd"
TIGER = "https://investments.miraeasset.com/tigeretf/ko/product/search/detail/pdf/excel.do?ksdFund=KR7252000005&fixDate="
KOSPI_SECONDARY = "https://kr.investing.com/indices/kospi-200-components"
GROUPS = ("VOO", "QQQ", "SCHD", "KOSPI200")
RANGES = {"VOO": (495, 510), "QQQ": (98, 105), "SCHD": (95, 105), "KOSPI200": (200, 200)}

def need(ok, why):
    if not ok:
        raise ValueError(why)

def iso(value):
    return dt.date.fromisoformat(value).isoformat()

def clean(value):
    return " ".join(html.unescape(str(value or "")).split())

def member(ticker, name, kr=False):
    ticker, name = clean(ticker), clean(name)
    symbol = ticker + ".KS" if kr else ticker.replace(".", "-").replace(" ", "-")
    need(bool(name), f"empty name: {ticker}")
    need(bool(re.fullmatch(r"[0-9A-Z]{6}\.KS" if kr else r"[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)?", symbol)),
         f"invalid symbol: {ticker!r}")
    return {"name": name, "ticker": ticker, "symbol": symbol}

class Tables(HTMLParser):
    def __init__(self, content):
        super().__init__()
        self.rows, self.row, self.cell = [], None, None
        self.feed(content)
    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self.row = []
        elif self.row is not None and tag in ("td", "th"):
            self.cell = []
    def handle_data(self, data):
        if self.cell is not None:
            self.cell.append(data)
    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.cell is not None:
            self.row.append(clean("".join(self.cell)))
            self.cell = None
        elif tag == "tr" and self.row is not None:
            self.rows.append(self.row)
            self.row = None

def xlsx_rows(file):
    ns = {"x": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    with zipfile.ZipFile(file) as z:
        strings = []
        if "xl/sharedStrings.xml" in z.namelist():
            strings = ["".join(i.itertext()) for i in ET.fromstring(z.read("xl/sharedStrings.xml")).findall("x:si", ns)]
        for row in ET.fromstring(z.read("xl/worksheets/sheet1.xml")).findall(".//x:row", ns):
            result = {}
            for c in row.findall("x:c", ns):
                v = c.find("x:v", ns)
                value = v.text if v is not None else ""
                if c.get("t") == "s":
                    value = strings[int(value)]
                elif c.get("t") == "inlineStr":
                    value = "".join(c.find("x:is", ns).itertext())
                key = re.match(r"^[A-Z]+", c.get("r")).group()
                result[key] = value
            yield result

def source(group, date, url, kind, rows, **extra):
    need(len(rows) == len({r["symbol"] for r in rows}), f"{group} duplicate symbols")
    lo, hi = RANGES[group]
    need(lo <= len(rows) <= hi, f"{group} suspicious constituent count {len(rows)}")
    return dict(group=group, as_of=iso(date), source=url, source_type=kind, count=len(rows), members=rows, **extra)

def parse_spy(file, ivv_file):
    rows, excluded = [], []
    date = None
    found_header = False
    for row in xlsx_rows(file):
        if row.get("A") == "Holdings:":
            date = dt.datetime.strptime(row["B"], "As of %d-%b-%Y").date().isoformat()
        if row.get("A") == "Name" and row.get("B") == "Ticker":
            found_header = True
            continue
        if not found_header or not row.get("B"):
            continue
        tick, name = row["B"], row["A"]
        if (tick == "-" or name.upper().startswith(("CONTRA ", "US DOLLAR"))):
            excluded.append(tick)
            continue
        rows.append(member(tick, name))
    need(date and found_header, "SPY source format/date missing")
    ivv_text = Path(ivv_file).read_text(encoding="utf-8-sig")
    ivv_rows = ivv_text.splitlines()
    header = next(i for i, line in enumerate(ivv_rows) if line.startswith("Ticker,Name,"))
    ivv = list(csv.DictReader(ivv_rows[header:]))
    ivv_symbols = set()
    ivv_excluded = []
    for r in ivv:
        if r.get("Asset Class") != "Equity":
            continue
        t = clean(r.get("Ticker"))
        if not re.fullmatch(r"[A-Z][A-Z0-9]*(?:[ .-][A-Z0-9]+)?", t):
            ivv_excluded.append(t)
            continue
        ivv_symbols.add(member(t, r["Name"])["symbol"])
    spy_symbols = {r["symbol"] for r in rows}
    missing = sorted(spy_symbols - ivv_symbols)
    extra = sorted(ivv_symbols - spy_symbols)
    need(not missing, f"SPY members missing from IVV: {missing}")
    # A fund may hold merger residue, e.g. HOLX on 2026-12-24.
    need(len(extra) <= 5, f"SPY/IVV mismatch beyond tolerance: {extra}")
    return source("VOO", date, SPY, "same_index_issuer_holdings_proxy_SPY", rows,
                  cross_check_sources=[IVV, VOO], ivv_extra_equity=extra,
                  ivv_untradable_equity=ivv_excluded,
                  note="S&P 500 component proxy, not direct VOO holdings")

def parse_qqq(file):
    data = json.loads(Path(file).read_text(encoding="utf-8-sig"))
    allowed = {"Common Stock", "American Depository Receipt", "American Depository Receipt - NY",
               "American Depositary Receipt", "American Depositary Receipt - NY"}
    need(str(data["cusip"]) == "46090E103", "not QQQ")
    holdings = data["holdings"]
    need(data["totalNumberOfHoldings"] == len(holdings), "QQQ holdings truncated")
    excluded = [r.get("ticker") or r["issuerName"] for r in holdings if r["securityTypeName"] not in allowed]
    rows = [member(r["ticker"], r["issuerName"]) for r in holdings if r["securityTypeName"] in allowed]
    return source("QQQ", data["effectiveBusinessDate"], QQQ, "issuer_holdings", rows, excluded=excluded)

def parse_schd(files, date, expected_total):
    date = iso(date)
    all_rows = []
    for file in files:
        text = Path(file).read_text(encoding="utf-8-sig")
        # Provider HTML has desktop table + responsive duplicate cards; parse table.
        # The alternate saved text format is a literal provider table, not a symbol guess.
        rows = Tables(text).rows
        if not rows:
            rows = [re.split(r"\s+\|\s+", re.sub(r"^L\d+:\s*", "", line.strip())) for line in text.splitlines()]
        for row in rows:
            if len(row) < 6 or not re.fullmatch(r"[A-Z0-9]{9}", row[1]):
                continue
            all_rows.append((row[0], row[1], row[2]))
    need(len(all_rows) >= 100, "SCHD source pages incomplete")
    seen = {}
    excluded = []
    for name, cusip, ticker in all_rows:
        if cusip in seen:
            need(seen[cusip] == (name, ticker), f"conflicting SCHD duplicate {cusip}")
            continue
        seen[cusip] = (name, ticker)
        # Exclude issuer cash/contract rows by names/types rather than future-month hardcoding.
        if re.search(r"(US DOLLAR|GOVERNMENT MM|MONEY MARKET|\bEMINI\b|\bMINI E-CBOT\b|\bFUTURE\b)", name, re.I):
            excluded.append(ticker)
    rows = [member(ticker, name) for name, ticker in seen.values() if ticker not in excluded]
    need(len(seen) == expected_total, f"SCHD expected {expected_total} disclosed holdings, got {len(seen)}")
    need(len(seen) - len(rows) == len(excluded), "unexpected SCHD exclusion count")
    return source("SCHD", date, SCHD, "issuer_holdings", rows, excluded=excluded)

def parse_tiger(file, date, secondary_file=None):
    date = iso(date)
    raw = Path(file).read_text(encoding="utf-8-sig")
    # Mirae's .do endpoint returns an Excel-compatible HTML table, not an actual ZIP.
    rows = []
    for r in Tables(raw).rows:
        if len(r) >= 3 and re.fullmatch(r"\d+", r[0]) and re.fullmatch(r"[0-9A-Z]{6}", r[1]):
            rows.append(member(r[1], r[2], kr=True))
    meta = {}
    if secondary_file:
        raw = Path(secondary_file).read_text(encoding="utf-8-sig")
        m = re.search(r'"assetsCollection":\{"_collection":', raw)
        need(m, "KOSPI secondary source format changed")
        collection, _ = json.JSONDecoder().raw_decode(raw[m.end():])
        need({r["symbol"] for r in collection} == {r["ticker"] for r in rows}, "TIGER/secondary KOSPI constituent mismatch")
        meta = {"cross_check_sources": [KOSPI_SECONDARY], "cross_checked_count": len(rows)}
    return source("KOSPI200", date, TIGER + date.replace("-", ""),
                  "same_index_issuer_holdings_proxy_TIGER200_equal_weight", rows, **meta)

def union(groups):
    symbols = {}
    for k in GROUPS:
        for r in groups[k]["members"]:
            entry = symbols.setdefault(r["symbol"], dict(r, groups=[]))
            entry["groups"].append(k)
    return sorted(symbols.values(), key=lambda x: x["symbol"])

def validate(manifest):
    groups = manifest["groups"]
    need(set(groups) == set(GROUPS), "unexpected/missing groups")
    iso(manifest["generated_at"])
    for k, g in groups.items():
        need(g["group"] == k and g.get("source") and g.get("source_type"), f"bad metadata: {k}")
        iso(g["as_of"])
        need(g["count"] == len(g["members"]), f"bad count: {k}")
        lo, hi = RANGES[k]
        need(lo <= g["count"] <= hi, f"bad range: {k}")
        seen = set()
        for r in g["members"]:
            canonical = member(r["ticker"], r["name"], k == "KOSPI200")
            need(canonical["symbol"] == r["symbol"], f"wrong chart symbol: {r}")
            need(r["symbol"] not in seen, f"duplicate {k}: {r['symbol']}")
            seen.add(r["symbol"])
    expected = {r["symbol"]: set(r["groups"]) for r in union(groups)}
    actual = {r["symbol"]: set(r["groups"]) for r in manifest["members"]}
    need(len(manifest["members"]) == len(actual), "duplicate union symbol")
    need(actual == expected, "union membership mismatch")
    return {**{k: groups[k]["count"] for k in GROUPS}, "unique": len(actual)}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--validate")
    parser.add_argument("--spy")
    parser.add_argument("--ivv")
    parser.add_argument("--qqq")
    parser.add_argument("--schd", nargs="+")
    parser.add_argument("--schd-date")
    parser.add_argument("--schd-total", type=int, help="official disclosed total, including cash and futures")
    parser.add_argument("--tiger")
    parser.add_argument("--tiger-date")
    parser.add_argument("--kospi-secondary")
    parser.add_argument("--generated-at", default=dt.date.today().isoformat())
    parser.add_argument("--out")
    args = parser.parse_args()
    if args.validate:
        print(json.dumps(validate(json.loads(Path(args.validate).read_text(encoding="utf-8")))))
        return
    need(all(getattr(args, x) for x in ("spy", "ivv", "qqq", "schd", "schd_date", "schd_total", "tiger", "tiger_date", "out")),
         "provide every raw file, both manual dates and output path")
    groups = dict(VOO=parse_spy(args.spy, args.ivv),
                  QQQ=parse_qqq(args.qqq),
                  SCHD=parse_schd(args.schd, args.schd_date, args.schd_total),
                  KOSPI200=parse_tiger(args.tiger, args.tiger_date, args.kospi_secondary))
    manifest = {"generated_at": iso(args.generated_at), "groups": groups, "members": union(groups)}
    print(json.dumps(validate(manifest)))
    path = Path(args.out)
    temp = path.with_name(path.name + ".tmp")
    temp.write_text(json.dumps(manifest, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    temp.replace(path)

if __name__ == "__main__":
    main()
