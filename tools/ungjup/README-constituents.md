# Mr. Stocks: constituent snapshot / manual refresh

The universe is a point-in-time search/chart universe, not a personalized investment list.
No schedule, API key, paid API, or network calls are embedded in the script.

## Sources used December 2026

- **VOO group:** S&P 500 component proxy, not direct Vanguard holdings. SPY issuer [daily XLSX](https://www.ssga.com/library-content/products/fund-data/etfs/us/holdings-daily-us-en-spy.xlsx), cross-check [IVV issuer latest CSV](https://www.ishares.com/us/products/239726/ishares-core-s-p-500-etf/latest-holdings.csv), and [Vanguard benchmark information](https://advisors.vanguard.com/investments/products/voo/vanguard-sp-500-etf). SPY and IVV showed all 503 common ticker symbols in the December 23–24 snapshot. Extra IVV legacy/corporate-action instrument rows are not silently added.
- **QQQ:** [Invesco's fund holdings JSON endpoint](https://dng-api.invesco.com/cache/v1/accounts/en_US/shareclasses/46090E103/holdings/fund?idType=cusip&productType=ETF), found in its official fund page configuration. JSON states effective business date and total row count. Common shares and ADRs only; excludes futures, collateral, cash.
- **SCHD:** [Schwab holdings page 1](https://www.schwabassetmanagement.com/allholdings/schd), [page 2](https://www.schwabassetmanagement.com/allholdings/schd?page=1). Save every page of the official holdings table; use its printed as-of date. If an HTTP fetch is blocked, manually save the provider table as HTML or plain pipe-separated table (one row per holding, columns Name | CUSIP | Symbol | Quantity | % of Assets | Market Value; optional header). As of Dec 24, 102 disclosed rows comprised 98 stocks, two cash/money-market rows and two futures. Share classes are kept distinct; cash and futures are excluded.
- **KOSPI200:** KOSPI 200 equal-weight ETF issuer [TIGER 200 동일가중 holdings export](https://investments.miraeasset.com/tigeretf/ko/product/search/detail/pdf/excel.do?ksdFund=KR7252000005&fixDate=20261224). Change the eight-digit date in `fixDate` to requested actual trading date. This returns Excel-compatible HTML. It provided all 200 equity codes. [Investing.com KOSPI200 index list](https://kr.investing.com/indices/kospi-200-components) matched 200/200 on Dec 24. Ordinary TIGER 200 and TIGER 200 TR held only 199/200, so don't use them alone.

These sources may be unavailable or change format. On failure, do not replace the last validated manifest with a partial list. Membership data is factual security names and symbols only; raw fund weights or copyrighted presentation elements are not published. Respect source access terms.

## Manual commands

Validate the currently published file (no raw downloads needed):

```bash
python3 refresh_constituents.py --validate constituents.json
```

After downloading sources (no credentials required for supported endpoints; if blocked use browser export rather than trying to bypass access controls), run:

```bash
python3 refresh_constituents.py \
  --spy spy.xlsx --ivv ivv.csv --qqq qqq.json \
  --schd schd-page0.html schd-page1.html --schd-date 2026-12-24 --schd-total 102 \
  --tiger tiger-equal.xls --tiger-date 2026-12-24 \
  --kospi-secondary investing-kospi200.html \
  --out constituents.next.json
python3 refresh_constituents.py --validate constituents.next.json
```

Optional secondary KOSPI HTML performs code-for-code matching. Dates above are examples; verify source-reported date and set manual dates accordingly. Set SCHD total to the issuer-reported number of disclosed holdings, including cash and futures. Inspect the new file's group counts, symbol additions/removals and provider mismatches before replacing the live manifest. Do **not** call the output direct Vanguard holdings. Chart identifiers use Yahoo share-class format (`BRK-B`, `BF-B`), Korean exchange suffix `.KS` and support alphanumeric Korean codes (`0126Z0.KS`).

## Snapshot validation (Dec 27, 2026)

```json
{"VOO":503,"QQQ":101,"SCHD":98,"KOSPI200":200,"unique":771}
```

The script was exercised with the downloaded SPY XLSX, IVV CSV, official Invesco JSON, two official Schwab text table extracts, TIGER equal-weight export and secondary KOSPI HTML. The resulting membership sets matched the initial checked manifest for every group. Manual refresh changes require review; suspicious count, missing inputs, malformed symbols, incomplete holdings, conflicting duplicate identifiers or index mismatch fail before writing.
