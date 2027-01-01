"""Run with python3 tools/data/test_pickle_submission.py."""
import unittest
from unittest.mock import patch

import automerge
import inbox


class Submission(unittest.TestCase):
    def setUp(self):
        self.path = inbox.INBOX / "card-events/2027-01-01-kb-pickle.json"
        self.event = dict(id="kb-1", url="https://card.kbcard.com/detail", conditions=["국내 5만원 이상"])
        self.doc = dict(collector="Pickle", collectedAt="2027-01-01",
                        listUrls=["https://card.kbcard.com/list"], events=[self.event])

    def check(self, *files):
        problems = inbox.Problems()
        inbox.check_submission(files, [str(path) for _, path, _ in files], problems)
        return problems

    def test_only_new(self):
        p = inbox.Problems()
        old = self.path.with_name("2026-12-01-kb.json")
        inbox.check_submission([("card-events", old, {}), ("card-events", self.path, self.doc)],
                               [str(self.path)], p)
        self.assertFalse(p)

    def test_list_and_empty(self):
        self.event.update(url=self.doc["listUrls"][0], conditions=[])
        for kind in ("travel-events", "card-events"):
            self.assertEqual(len(self.check((kind, self.path, self.doc))), 2)

    def test_list_check_only(self):
        self.doc.update(events=[])
        self.assertFalse(self.check(("card-events", self.path, self.doc)))

    def test_duplicate(self):
        other = self.path.with_name("2027-01-01-kb-pickle2.json")
        self.assertEqual(len(self.check(("card-events", self.path, self.doc),
                                        ("card-events", other, self.doc))), 1)

    def test_collector_date_and_filename(self):
        for key, value in (("collector", "Claude"), ("collectedAt", "2027-01-02")):
            self.assertTrue(self.check(("card-events", self.path, {**self.doc, key: value})))
        self.assertTrue(self.check(("card-events", self.path.with_name("2027-01-01-kb.json"), self.doc)))

    def test_queue(self):
        card = dict(cardId="kb-1")
        doc = {**self.doc, "cards": [card]}
        self.assertTrue(self.check(("card-terms", self.path, doc)))
        card["queueKey"] = "kb-1"
        self.assertFalse(self.check(("card-terms", self.path, doc)))
        self.assertTrue(self.check(("brand-services", self.path, {**self.doc, "programs": [{}]})))

    def test_branch(self):
        head = dict(sha="abc", repo={"full_name": automerge.REPO})
        pr = dict(number=1, state="open", head=head, base={"ref": "main"})
        with patch.object(automerge, "age_minutes", return_value=0):
            for suffix, expected in [("", "blocked"), ("-grok", "blocked"),
                                     ("-pickle", "wait"), ("-pickle2", "wait")]:
                head["ref"] = "ai/chatgpt/data-2027-01-01" + suffix
                self.assertEqual(automerge.handle(pr, True, 10), expected)


if __name__ == "__main__":
    unittest.main()
