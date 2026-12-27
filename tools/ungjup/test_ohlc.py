"""OHLC export uses true available values, never invents a candle from a cached close."""
import unittest, json, io
from unittest.mock import patch
from pathlib import Path
import pandas as pd
from build import candle_rows, fetch
class CandleTest(unittest.TestCase):
    def test_real_and_missing(self):
        df = pd.DataFrame({"open":[101, None,103],"high":[104,None,102],"low":[99,None,100],"close":[103,101,103]})
        self.assertEqual(candle_rows(df),{"o":[101.0,None,None],"h":[104.0,None,None],"l":[99.0,None,None],"oc":[103.0,None,None]})
    def test_close_only(self):
        self.assertEqual(candle_rows(pd.DataFrame({"close":[101]})),{"o":[None],"h":[None],"l":[None],"oc":[None]})
    def test_fetch_keep_ohlc_when_recent_close_appended(self):
        payload={"chart":{"result":[{"timestamp":[1796688000],"meta":{"gmtoffset":0},"indicators":{"quote":[{"close":[103],"open":[101],"high":[104],"low":[99]}]}}]}}
        fake=io.BytesIO(json.dumps(payload).encode())
        with patch("urllib.request.urlopen",return_value=fake), patch("recent.patch",side_effect=lambda symbol,closes:{**closes,"2026-12-10":108}):
            df=fetch("TEST")
        self.assertEqual(df["close"].tolist(),[103,108])
        self.assertEqual(candle_rows(df),{"o":[101.0,None],"h":[104.0,None],"l":[99.0,None],"oc":[103.0,None]})
    def test_watchlist_has_own_tickers(self):
        groups=json.loads((Path(__file__).parents[2]/"data/watchlist.json").read_text())["groups"]
        symbols=[v["symbol"] for g in groups for v in g["items"]]
        self.assertEqual(symbols.count("VOO"),1); self.assertEqual(symbols.count("SCHD"),1)
if __name__=="__main__": unittest.main()
