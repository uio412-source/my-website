import json
import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import patch
from sessions import completed_cutoff, session_dates
import recent
import check_deploy

def at(s): return datetime.fromisoformat(s).replace(tzinfo=timezone.utc)

class SessionTests(unittest.TestCase):
    def test_crypto_partial(self):
        self.assertEqual(completed_cutoff('BTC-USD', at('2026-12-27T01:00')), '2026-12-26')
        self.assertEqual(completed_cutoff('BTC-USD', at('2026-12-27T00:02')), '2026-12-25')
    def test_us_early_close(self):
        self.assertEqual(completed_cutoff('QQQ', at('2026-12-24T17:55')), '2026-12-23')
        self.assertEqual(completed_cutoff('VOO', at('2026-12-24T18:06')), '2026-12-24')
        self.assertEqual(completed_cutoff('QQQ', at('2026-12-27T01:00')), '2026-12-24')
    def test_kr_holiday_and_intraday(self):
        self.assertEqual(completed_cutoff('069500.KS', at('2026-12-24T06:29')), '2026-12-23')
        self.assertEqual(completed_cutoff('069500.KS', at('2026-12-24T06:36')), '2026-12-24')
        self.assertEqual(completed_cutoff('069500.KS', at('2026-12-31T10:00')), '2026-12-30')
    def test_cache_migration(self):
        with tempfile.TemporaryDirectory() as t, patch.object(recent,'PATH', Path(t)/'close.json'):
            recent.PATH.write_text(json.dumps({'BTC-USD':{'2026-12-26':99}}))
            self.assertEqual(recent.patch('BTC-USD',{'2026-12-25':1,'2026-12-27':2},at('2026-12-27T01:00')),{'2026-12-25':1})
            self.assertEqual(recent.patch('BTC-USD',{'2026-12-26':8},at('2026-12-27T01:00')),{'2026-12-26':8})
            self.assertEqual(recent.patch('BTC-USD',{'2026-12-25':1},at('2026-12-27T01:00')),{'2026-12-25':1,'2026-12-26':8})
    def test_freshness(self):
        now=at('2026-12-27T01:00')
        self.assertEqual(check_deploy.validate_session('QQQ','2026-12-24',now),(None,None))
        self.assertTrue(check_deploy.validate_session('QQQ','2026-12-23',now)[1])
        self.assertTrue(check_deploy.validate_session('QQQ','2026-12-01',now)[0])
        self.assertTrue(check_deploy.validate_session('BTC-USD','2026-12-27',now)[0])

if __name__=='__main__': unittest.main()
