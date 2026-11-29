"""Regression tests for data-only automatic merge paths."""
import unittest

from automerge import file_problems


class DataAutomergeFileTests(unittest.TestCase):
    hot_deal = "data/inbox/hot-deals/2026-11-29-slickdeals-grok.json"

    def test_accepts_new_hot_deal_inbox_json(self):
        self.assertEqual(file_problems([{"filename": self.hot_deal, "status": "added"}]), [])

    def test_rejects_changes_to_existing_hot_deal_json(self):
        for status in ("modified", "removed", "renamed"):
            with self.subTest(status=status):
                self.assertTrue(file_problems([{"filename": self.hot_deal, "status": status}]))

    def test_rejects_mixed_code_or_published_feed(self):
        for filename in ("tools/data/automerge.py", "pay/hot-deals.json", self.hot_deal + ".py"):
            with self.subTest(filename=filename):
                self.assertTrue(file_problems([
                    {"filename": self.hot_deal, "status": "added"},
                    {"filename": filename, "status": "added"},
                ]))


if __name__ == "__main__":
    unittest.main()
