"""자동납부 정액을 요율 1·월 한도로 적은 줄은 '실적 + 실적'으로 나눈다 (14장, 2026-12-11)."""
import picking_audit as pa


def card(**extra):
    r = {"label": "지정 요금 자동납부 월 7,000원 할인", "spendUnit": 1, "rewardUnits": 1, "rewardUnit": "원",
         "unitValue": 1, "minimumSpend": 300000, "monthlyCapValue": 7000, "verified": True}
    r.update(extra)
    return {"id": "t", "name": "t", "rewardModelComplete": True, "rewardRates": [r]}


def test_fixed_autopay_rate_uses_spend_equal_to_minimum():
    best = pa.best(pa.picking_options(card()))
    assert best["spend"] == 600000
    assert round(best["value"], 2) == 1.17


def test_fixed_rate_counted_in_spend_keeps_minimum_only():
    best = pa.best(pa.picking_options(card(spendExcluded=False)))
    assert best["spend"] == 300000
    assert round(best["value"], 2) == 2.33
