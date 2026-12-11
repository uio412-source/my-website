"""정리본 이름 대조: 카드사가 이름만 바꾼 카드는 검색 별칭(옛 이름)으로도 같은 카드로 봅니다."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from terms_to_rules import same_card  # noqa: E402


def test_renamed_card_matches_former_name():
    card = {"name": "KB국민 모두의카드", "type": "credit", "searchAliases": ["K-패스카드", "K-패스"]}
    terms = {"name": "K-패스카드", "cardType": "credit"}
    assert same_card(terms, card)
    assert not same_card(terms, {**card, "searchAliases": None})
    assert not same_card({**terms, "cardType": "debit"}, card)


def test_new_name_still_matches():
    card = {"name": "신한 모두의카드(이응패스)", "type": "credit", "searchAliases": ["K-패스 신한카드(이응패스)"]}
    assert same_card({"name": "신한 모두의카드(이응패스)", "cardType": "credit"}, card)
