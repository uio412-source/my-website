"""Regression tests for data-only automatic merge paths."""
import unittest

from automerge import file_problems


class DataAutomergeFileTests(unittest.TestCase):
    card_event = "data/inbox/card-events/2026-12-02-kb-grok.json"

    def test_accepts_new_inbox_json(self):
        self.assertEqual(file_problems([{"filename": self.card_event, "status": "added"}]), [])

    def test_rejects_changes_to_existing_inbox_json(self):
        for status in ("modified", "removed", "renamed"):
            with self.subTest(status=status):
                self.assertTrue(file_problems([{"filename": self.card_event, "status": status}]))

    def test_rejects_mixed_code_or_published_feed(self):
        for filename in ("tools/data/automerge.py", "paymorevent/data/events.json", self.card_event + ".py"):
            with self.subTest(filename=filename):
                self.assertTrue(file_problems([
                    {"filename": self.card_event, "status": "added"},
                    {"filename": filename, "status": "added"},
                ]))

    def test_rejects_retired_hot_deals_inbox(self):
        problems = file_problems([
            {"filename": "data/inbox/hot-deals/2026-12-02-multi-grok.json", "status": "added"},
        ])
        self.assertTrue(problems)


if __name__ == "__main__":
    unittest.main()
