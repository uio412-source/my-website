"""Tests for issuer detail provenance and campaign identity in inbox merge."""
import unittest

if __package__:
    from . import inbox
else:
    import inbox


DETAIL_URL = "https://www.lottecard.co.kr/app/LPBNFDA_V300.lc?evnBultSeq=11390"
DETAIL = dict(
    id="lotte-202611-overseas-11man", issuer="롯데카드", title="해외 결제 시 최대 11만 네이버페이 포인트드려요!",
    verificationLevel="official_detail", sourceDetailUrl=DETAIL_URL, startsAt="2026-11-06", endsAt="2026-12-31",
    verifiedAt="2026-11-28", entryRequired=True, requirements=["응모 필수"],
)
LIST = dict(
    DETAIL, id="lotte-202611-11390", verificationLevel="official_list", sourceDetailUrl=None,
    verifiedAt="2026-11-29", entryRequired=False, requirements=[],
)


class CardEventMergeTests(unittest.TestCase):
    def decision(self, previous, offer):
        return inbox.card_event_replacement(
            [previous], {previous["id"]: 0},
            {(previous["issuer"], inbox.norm(previous["title"])): 0},
            {previous["sourceDetailUrl"]: 0} if previous.get("sourceDetailUrl") else {},
            offer,
        )

    def test_list_discovery_without_existing_event_is_preserved(self):
        self.assertEqual(inbox.card_event_replacement([], {}, {}, {}, LIST), (None, False))

    def test_later_list_repeat_never_overwrites_detail_by_exact_id_or_same_window(self):
        self.assertEqual(self.decision(DETAIL, LIST), (0, True))
        self.assertEqual(self.decision(DETAIL, dict(LIST, startsAt=None)), (0, True))
        self.assertEqual(self.decision(DETAIL, dict(LIST, id=DETAIL["id"], endsAt="2027-01-31")), (0, True))

    def test_reused_title_in_a_different_period_keeps_details_and_new_list(self):
        self.assertEqual(self.decision(DETAIL, dict(LIST, startsAt="2027-01-01", endsAt="2027-02-28")), (None, False))

    def test_next_exact_detail_can_upgrade_list_or_correct_terms(self):
        self.assertEqual(self.decision(LIST, DETAIL), (0, False))
        self.assertEqual(self.decision(DETAIL, dict(DETAIL, endsAt="2026-12-15")), (0, False))

    def test_exact_detail_url_wins_over_title_alias(self):
        other = dict(DETAIL, id="other", sourceDetailUrl=DETAIL_URL[:-1] + "1")
        rewritten = dict(DETAIL, id="new-detail-input")
        self.assertEqual(inbox.card_event_replacement(
            [DETAIL, other], {}, {(other["issuer"], inbox.norm(other["title"])): 1},
            {DETAIL_URL: 0, other["sourceDetailUrl"]: 1}, rewritten,
        ), (0, False))


if __name__ == "__main__":
    unittest.main()
