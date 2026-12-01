import unittest

from agent_sync import build_status, merge_open_prs


def pr(number, state, created="2026-11-29T00:00:00Z", merged=None):
    return {"number": number, "title": f"PR {number}", "state": state, "headRefName": "ai/grok/x",
            "createdAt": created, "mergedAt": merged, "url": "", "isDraft": False, "files": []}


class AgentSyncOpenPRsTest(unittest.TestCase):
    def test_old_open_pr_outside_recent_is_added_once(self):
        recent = [pr(510, "MERGED", merged="2026-11-29T05:00:00Z"), pr(509, "OPEN")]
        merged = merge_open_prs(recent, [pr(509, "OPEN"), pr(173, "OPEN", created="2026-11-26T23:46:26Z")])
        self.assertEqual([p["number"] for p in merged], [510, 509, 173])

    def test_missing_open_list_keeps_recent(self):
        recent = [pr(510, "MERGED")]
        self.assertEqual(merge_open_prs(recent, None), recent)

    def test_open_prs_appear_in_status_but_not_in_recent(self):
        prs = merge_open_prs([pr(510, "MERGED", merged="2026-11-29T05:00:00Z")], [pr(173, "OPEN")])
        status = build_status({}, {}, prs, {}, 40)
        self.assertEqual([r["number"] for r in status["openPRs"]], [173])
        self.assertEqual([r["number"] for r in status["recentPRs"]], [510])


if __name__ == "__main__":
    unittest.main()
