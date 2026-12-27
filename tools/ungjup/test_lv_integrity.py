import json, math, unittest
import numpy as np
import pandas as pd
from build import raw_features, lv_series, valid_vol, indicators, MODEL
from freeze_vol import freeze
class LVIntegrity(unittest.TestCase):
    def test_invalid_vol_cannot_emit_score(self):
        m=json.loads(MODEL.read_text())
        d=pd.DataFrame({"dd52":[.10],"gap200":[-.03],"rsi":[45.]})
        for vol in (0,None,float("nan"),float("inf"),-1):
            self.assertFalse(valid_vol(vol))
            self.assertTrue(lv_series(d,vol,m).isna().all())
    def test_frozen_model(self):
        m=json.loads(MODEL.read_text())
        for sym in ("QQQ","000660.KS","VOO","SCHD"):
            self.assertTrue(valid_vol(m["vol"][sym]))
        a=json.loads(json.dumps(m)); a["vol"].pop("QQQ")
        prior=json.loads(json.dumps(m))
        result=freeze(a,["QQQ"],existing=prior)
        self.assertEqual(result,m)
        prior["weights"]["depth"]=.9
        with self.assertRaises(ValueError):freeze(a,["QQQ"],existing=prior)
    def test_zone_independent(self):
        values=np.r_[np.linspace(100,160,230),np.linspace(160,80,40)]
        f=indicators(pd.DataFrame({"close":values}),252)
        mask=f.sma200.notna()&f.rsi.notna()
        np.testing.assert_array_equal(f.loc[mask,"zone"].values, ((f.close<f.sma200).astype(int)+(f.rsi<33).astype(int))[mask].values)
if __name__=="__main__":unittest.main()
