import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import numpy as np
import pandas as pd
import build
import universe as u
import universe_snapshot as snapshot

class UniverseTest(unittest.TestCase):
    def test_dedup_and_search_contract(self):
        groups=[{"id":"voo","items":[{"symbol":"AAPL","name":"Apple"}]},
                {"id":"qqq","items":[{"symbol":"AAPL","name":"Apple"}]},
                {"id":"kospi200","items":[{"symbol":"005930.KS","name":"삼성전자"}]}]
        members=u.members({"groups":groups})
        self.assertEqual(members["AAPL"]["groups"],["voo","qqq"])
        self.assertEqual(len(members),2)
        with self.assertRaises(ValueError):
            u.members({"groups":[{"id":"voo","items":[{"symbol":"../foo"}]}]})

    def test_same_session_exact_and_pending(self):
        model=json.loads(build.MODEL.read_text())
        dates=pd.bdate_range(end="2026-12-24",periods=300)
        p=100 + np.sin(np.arange(300)/8)*10 + np.arange(300)/10
        raw=pd.DataFrame({"close":p,"open":p-1,"high":p+1,"low":p-2},index=dates)
        meta,rows,vol=u.chart_meta("AAPL",{"name":"Apple","groups":["voo","qqq"]},raw,"2026-12-24",model,None)
        exact=build.indicators(raw.copy(),252)
        self.assertEqual(meta["lv"],round(build.lv_series(exact,vol,model).iloc[-1]))
        self.assertEqual(rows["oc"][-1],float(p[-1]))
        self.assertEqual(meta["date"],meta["expectedDate"])
        with tempfile.TemporaryDirectory() as d:
            d=Path(d)
            manifest={"groups":[{"id":"voo","items":[{"symbol":"AAPL","name":"Apple"},{"symbol":"XYZ","name":"Unknown"}]}]}
            u.atomic_json(d/"constituents.json",manifest)
            u.atomic_json(d/"lv_model.json",model)
            old=raw.iloc[:0]
            with patch.object(u,"OUT",d),patch.object(u,"CACHE",d/"cache"),patch.object(u,"completed_cutoff",return_value="2026-12-24"),patch.object(u,"collect",side_effect=lambda s,*args:(raw,None) if s=="AAPL" else (old,None)):
                u.run()
            index=json.loads((d/"holdings/universe.json").read_text())
            self.assertEqual(index["coverage"],{"total":2,"available":1,"current":1,"pending":{"XYZ":"unavailable"}})
            self.assertTrue((d/"holdings/AAPL.json").exists())
            self.assertTrue((d/"holdings/snapshot/charts-000.zip").exists())
            # Existing current chart is reusable on a cold build without raw history.
            with patch.object(u,"OUT",d),patch.object(u,"CACHE",d/"cache"),patch.object(u,"completed_cutoff",return_value="2026-12-24"),patch.object(u,"collect",return_value=(old,None)) as collect:
                u.run()
                self.assertEqual(collect.call_count,1)
                self.assertEqual(collect.call_args.args[0],"XYZ")

    def test_full_schema_and_private_cache(self):
        groups={"VOO":{"members":[{"symbol":"AAPL","name":"Apple"}]},
                "KOSPI200":{"members":[{"symbol":"0126Z0.KS","name":"삼성에피스홀딩스"}]}}
        self.assertIn("0126Z0.KS",u.members({"groups":groups}))
        import sys
        sys.path.insert(0,str(build.ROOT/"tools"))
        import site_dist
        with tempfile.TemporaryDirectory() as d:
            d=Path(d); root=d/"src"; root.mkdir()
            (root/".ungjup-cache").mkdir(); (root/".ungjup-cache/raw").write_text("private")
            (root/"_site").mkdir(); (root/"_site/old").write_text("old")
            (root/"data").mkdir(); (root/"data/chart.json").write_text("{}")
            dist=d/"dist"; dist.mkdir(); (dist/"index.html").write_text("ok")
            out=d/"out"
            with patch.object(site_dist,"ROOT",root): site_dist.copy_site(out,dist)
            self.assertFalse((out/".ungjup-cache").exists())
            self.assertFalse((out/"_site").exists())
            self.assertTrue((out/"data/chart.json").exists())

    def test_partial_bar_excluded(self):
        times=[int(pd.Timestamp(s,tz="America/New_York").timestamp()) for s in ("2026-12-23","2026-12-24","2026-12-26")]
        res={"timestamp":times,"meta":{"symbol":"AAPL","exchangeTimezoneName":"America/New_York"},"indicators":{"quote":[{"close":[100,101,103],"open":[99,100,102],"high":[101,102,104],"low":[98,99,101]}]}}
        self.assertEqual(len(u.parse("AAPL",res,"2026-12-24")),2)
        with self.assertRaises(ValueError): u.parse("AMZN",res,"2026-12-24")

if __name__=="__main__":
    unittest.main()
