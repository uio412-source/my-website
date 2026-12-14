import unittest

from picking_audit import picking_options


class PickingAuditTest(unittest.TestCase):
    def test_all_verified_tiers_and_shared_tiers(self):
        from terms_to_plans import spend_tiers
        rows = [{'tiers': [{'spend': 300000}, {'spend': 700000}],
                 'sharedTiers': [{'spend': x} for x in (0, 200000, 300000, 1000000)]}]
        self.assertEqual(spend_tiers(rows, 100000), [100000, 200000, 300000, 700000, 1000000])

    def test_shared_equal_rate_uses_feasible_unrestricted_daily_variant(self):
        from terms_to_plans import build_plan
        common = dict(value='20%', valueType='캐시백', minimumSpend=0, cap=100000, capScope='월',
                      place='군마트', shared='군마트 통합', sharedCap=100000)
        small = dict(common, label='군마트(3만원 미만)', perPaymentCap=1000, countLimit=1, countScope='일')
        large = dict(common, label='군마트(3만원 이상)', minPayment=30000)
        plan = build_plan({'benefits': [small, large], 'url':'https://example.org'}, {}, 500000)
        assert plan is not None
        self.assertEqual(len(plan['rules']), 1)
        self.assertIn('3만원 이상', plan['rules'][0]['label'])
        self.assertEqual(plan['groups'][0]['cap'], 100000)
        self.assertTrue(plan['rules'][0]['groupIds'])

    def setUp(self):
        self.base = {
            "verified": True, "maximumVerified": True, "calculation": "tier-cap",
            "basis": "minimum-tier", "minimumEligibleSpend": 300_000,
            "monthlySpend": 300_000, "monthlyBenefit": 12_000, "label": "자동납부 정액할인",
        }

    def options(self, **changes):
        return picking_options({"benefitSpendExcluded": True, "pickingScenarios": [{**self.base, **changes}]})

    def test_recurring_flat_uses_spend_as_bill(self):
        """자동납부 정액(렌탈·통신)도 청구액을 실적과 같은 금액으로 봄 (Ahn 결정 2026-12-01 08:38, 보수적 기준)"""
        result, = self.options()
        self.assertEqual(result["spend"], 600_000)
        self.assertAlmostEqual(result["value"], 2.0)

    def test_source_minimum_bill(self):
        """원문에 최소 청구액이 있으면 그 금액(benefitSpend)을 할인 대상 결제로 씀"""
        result, = self.options(benefitSpend=50_000)
        self.assertEqual(result["spend"], 350_000)

    def test_verified_actual_total_has_precedence(self):
        result, = self.options(totalSpend=340_000)
        self.assertEqual(result["spend"], 340_000)
        self.assertAlmostEqual(result["value"], 12_000 / 340_000 * 100)

    def test_unverified_and_impossible_total_never_published(self):
        self.assertEqual(self.options(verified=False), [])
        self.assertEqual(self.options(maximumVerified=False), [])
        self.assertEqual(self.options(totalSpend=299_999), [])


class FlatBenefitExclusionTest(unittest.TestCase):
    """정액·입장형 혜택 제외 (Ahn 결정 2026-12-01, docs/data-update.md 14장)"""

    def plan(self, *rules):
        return {"label": "전월 30만원 · 혜택 영역 한도 배분", "minimumSpend": 300_000, "budget": 300_000,
                "verified": True, "exclusiveStreamsVerified": True, "groups": [], "sourceUrl": "", "notes": [],
                "rules": [{"id": f"r{i}", "groupIds": [], "sourceUrl": "", "note": "", **r} for i, r in enumerate(rules)]}

    def test_examples_excluded(self):
        from picking_audit import picking_exclusion
        for label, note in [("아웃백 20%", ""), ("VIPS 20%", ""), ("패밀리레스토랑 30%", ""), ("CJ 외식 20%", ""),
                            ("CGV 35%", ""), ("영화 4,000원", "건당 1만원 이상 결제 시"), ("롯데시네마 동반 1인", ""),
                            ("놀이공원 50%", ""), ("아쿠아리움 30%", ""), ("전시 20%", ""),
                            ("커피 20%", "월 1회·연 6회"), ("스타벅스 아메리카노 무료", ""), ("웰컴 캐시백 100%", ""),
                            ("[외식] 외식 할인", "패밀리레스토랑 10% 할인 / 월 할인한도 3천원"),
                            ("의료 33.33%", "1,000원 ÷ 최소 결제 3,000원 = 33.33%"),
                            # 쿠폰형 건당 정액은 비율과 관계없이 모두 뺌 (Ahn 결정 2026-12-01 08:17)
                            ("대형마트 5%", "5,000원 ÷ 최소 결제 100,000원 = 5.00%"),
                            ("주유 10%", "3,000원 ÷ 최소 결제 30,000원 = 10.00%"),
                            ("배달 1,000원", "건당 10,000원 결제 가정(1회)으로 환산")]:
            self.assertIsNotNone(picking_exclusion(label, None, note), label)

    def test_daily_and_recurring_kept(self):
        from picking_audit import picking_exclusion
        for label, note in [("커피 10%", "월 한도 5,000원"), ("영화·외식·편의점 캐시백", ""), ("통신·영화 할인 5%", ""),
                            ("이동통신 2,500원", "건당 5만원 이상 결제 시 월 1회 → 건당 50,000원 결제 가정(1회)으로 환산"),
                            ("렌탈 20%", "월 청구액 기준"),
                            ("항공·호텔·면세점·레저·해외 3%", "")]:
            self.assertIsNone(picking_exclusion(label, None, note), label)

    def test_annual_only_benefit_excluded(self):
        """연 1~2회만 제공하는 부가 혜택은 월간 피킹률이 아닙니다 (Ahn 결정 2026-12-01).

        생일·기념일 이벤트, 연간 바우처·기프트, 연 1~2회 무료입장처럼 1년에 한두 번 나오는 혜택을
        요율·배분 규칙·시나리오에 남기면 월 혜택이 부풀려집니다. '연 1회'만이 아니라 '년 1회',
        '매년 1회', '연간 2회', '연 1~2회' 표기도 같은 뜻으로 봅니다. 자동납부 영역이어도 뺍니다.
        """
        from picking_audit import picking_exclusion
        for label, note in [("생일 축하 쿠폰", "연 1회 제공"),
                            ("연간 기프트", "매년 1회 지급"), ("바우처", "매년 1회"),
                            ("라운지", "년 2회 무료"), ("기념일 캐시백", "연간 2회"),
                            ("리조트 할인", "연 1~2회"), ("렌탈 20%", "연 1회"),
                            ("할인", "반기 1회 제공")]:
            self.assertEqual(picking_exclusion(label, None, note), "연 1~2회 부가 혜택", label)
        # 연 6회·12회처럼 월 단위로 나눠 쓰는 조건은 기존 '연 n회' 규칙이 뺍니다(다른 이유).
        self.assertIsNotNone(picking_exclusion("커피 20%", None, "월 1회·연 6회"))

    def test_annual_plan_rule_dropped(self):
        """정리본에 '년 2회'로 적힌 줄은 배분 계획에 남지 않습니다."""
        card = {"spendingPlans": [self.plan(
            {"label": "생일 기념일 할인 10%", "ratePercent": 10, "monthlyCap": 10_000, "note": "년 2회 제공"},
            {"label": "커피 10%", "ratePercent": 10, "monthlyCap": 5_000})]}
        best, = picking_options(card)
        self.assertAlmostEqual(best["value"], 5_000 / 350_000 * 100)

    def test_override(self):
        from picking_audit import picking_exclusion
        self.assertIsNone(picking_exclusion("아웃백 20%", override=False))
        self.assertEqual(picking_exclusion("커피 10%", override="원문상 쿠폰형"), "원문상 쿠폰형")

    def test_plan_drops_family_restaurant(self):
        card = {"spendingPlans": [self.plan(
            {"label": "패밀리레스토랑 20%", "ratePercent": 20, "monthlyCap": 40_000},
            {"label": "커피 10%", "ratePercent": 10, "monthlyCap": 5_000})]}
        best, = picking_options(card)
        # 커피 5만원(한도 5천원)은 실적 30만원 밖에서 따로 씀
        self.assertAlmostEqual(best["value"], 5_000 / 350_000 * 100)

    def test_rate_dropped(self):
        rate = {"label": "아웃백", "spendUnit": 100, "rewardUnits": 20, "unitValue": 1, "minimumSpend": 0,
                "monthlyCapValue": None, "verified": True, "rewardUnit": "원"}
        self.assertEqual(picking_options({"rewardModelComplete": True, "rewardRates": [rate]}), [])

    def test_scenario_component_subtracted(self):
        s = {"label": "라이프스타일·교통·통신·영화 할인 최초 30만원 구간", "verified": True, "maximumVerified": True,
             "calculation": "tier-cap", "basis": "minimum-tier", "minimumEligibleSpend": 300_000,
             "monthlySpend": 300_000, "monthlyBenefit": 35_000,
             "components": [{"label": "커피", "amount": 25_000, "cap": ""}, {"label": "영화", "amount": 10_000, "cap": ""}]}
        best, = picking_options({"pickingScenarios": [s]})
        # 할인 대상 결제를 모르면 실적과 같은 30만원으로 가정 (둘째 달 기준)
        self.assertAlmostEqual(best["value"], 25_000 / 600_000 * 100)

    def test_same_rules_as_screen(self):
        """catalog-model.ts 와 picking_audit.py 의 판정 식이 같아야 화면과 검수 결과가 같습니다."""
        import re
        from pathlib import Path
        import picking_audit as pa
        ts = (Path(__file__).resolve().parents[2] / "paymorevent" / "lib" / "catalog-model.ts").read_text(encoding="utf-8")

        def ts_regex(name):
            return re.search(rf"const {name}=/(.+?)/[a-z]*;\n", ts).group(1)
        for name in ("NICHE_PICKING", "FLAT_PLACE", "GENERIC_AREA", "ANNUAL_ONLY", "FLAT_FORM_LABEL", "FLAT_FORM_NOTE", "RECURRING", "RATE_WORDS",
                     "ONSITE_DISCOUNT", "COUPON_FORM", "CLAUSE_SKIP"):
            self.assertEqual(ts_regex(name).replace("\\/", "/"), getattr(pa, name).pattern, name)
        self.assertIn(f"FLAT_COUPON_PERCENT={pa.FLAT_COUPON_PERCENT};", ts)

    def test_terms_place_marks_rule(self):
        """라벨은 '외식'이어도 정리본 적용처가 아웃백·빕스뿐이면 변환기가 pickingExclude를 답니다."""
        from terms_to_plans import place_exclusion
        self.assertTrue(place_exclusion({"label": "외식", "place": "아웃백·빕스·온더보더"}))
        self.assertTrue(place_exclusion({"label": "키즈할인", "place": "딸기가 좋아 키즈파크"}))
        self.assertIsNone(place_exclusion({"label": "외식", "place": "일반음식점·패스트푸드"}))
        self.assertIsNone(place_exclusion({"label": "영화", "place": "CGV"}))  # 라벨로 이미 빠짐
        rule = {"id": "외식-0", "label": "외식 10%", "ratePercent": 10, "monthlyCap": 10_000,
                "pickingExclude": place_exclusion({"label": "외식", "place": "아웃백·빕스"})}
        plan = {"budget": 300_000, "verified": True, "rules": [rule]}
        self.assertEqual(picking_options({"spendingPlans": [plan]}), [])


class SecondMonthTest(unittest.TestCase):
    """둘째 달 기준 (Ahn 결정 2026-12-01 08:17): 혜택받은 결제는 전월실적에서 빠짐"""

    rate = {"label": "생활 5%", "spendUnit": 100, "rewardUnits": 5, "unitValue": 1, "minimumSpend": 400_000,
            "monthlyCapValue": 20_000, "verified": True, "rewardUnit": "원"}

    def plan(self, *rules, budget=400_000):
        return {"label": "전월 40만원", "minimumSpend": budget, "budget": budget, "verified": True,
                "exclusiveStreamsVerified": True, "groups": [], "sourceUrl": "", "notes": [],
                "rules": [{"id": f"r{i}", "groupIds": [], "sourceUrl": "", "note": "", **r} for i, r in enumerate(rules)]}

    def test_ahn_example_rate(self):
        """실적 40만·5%·한도 2만 → 할인 대상 40만 + 실적 40만 = 80만에 2만 = 2.5%"""
        best, = picking_options({"rewardModelComplete": True, "rewardRates": [self.rate]})
        self.assertEqual(best["spend"], 800_000)
        self.assertAlmostEqual(best["value"], 2.5)

    def test_ahn_example_plan(self):
        best, = picking_options({"spendingPlans": [self.plan({"label": "생활 5%", "ratePercent": 5, "monthlyCap": 20_000})]})
        self.assertEqual(best["spend"], 800_000)
        self.assertAlmostEqual(best["value"], 2.5)

    def test_uncapped_purchase_not_reused_as_minimum(self):
        rate = dict(self.rate, monthlyCapValue=None)
        plan = self.plan({'label': '생활 5%', 'ratePercent': 5, 'monthlyCap': None})
        for c in [{'rewardModelComplete': True, 'rewardRates': [rate]}, {'spendingPlans': [plan]}]:
            result, = picking_options(c)
            self.assertEqual(result['spend'], 800000)
            self.assertEqual(result['benefit'], 20000)
            self.assertAlmostEqual(result['value'], 2.5)
            allowed, = picking_options(dict(c, benefitSpendExcluded=False))
            self.assertEqual(allowed['spend'], 400000)

    def test_other_area_qualifying_spend_cannot_also_earn(self):
        rate = dict(self.rate, minimumSpendArea='국내', minimumSpendAreaRewardUnits=1, monthlyCapValue=None)
        opt, = picking_options({'rewardModelComplete': True, 'rewardRates': [rate]})
        self.assertEqual((opt['spend'], opt['benefit']), (800000, 20000))

    def test_incomplete_model_capped_rate(self):
        """요율 모델 완성 표시가 없어도 한도 있는 실적 요율은 5%가 아니라 2.5%"""
        free = dict(self.rate, label="기본 0.5%", rewardUnits=0.5, minimumSpend=0, monthlyCapValue=None)
        values = {o["label"]: o["value"] for o in picking_options({"rewardRates": [self.rate, free]})}
        self.assertAlmostEqual(values["생활 5%"], 2.5)

    def test_source_says_included(self):
        """원문에 '할인분도 실적 포함'이면(benefitSpendExcluded false) 40만원 안에서 5%"""
        best, = picking_options({"benefitSpendExcluded": False, "rewardModelComplete": True, "rewardRates": [self.rate]})
        self.assertAlmostEqual(best["value"], 5.0)

    def test_low_rate_area_not_added(self):
        """실적 밖에서 따로 쓰는 영역은 전체 피킹률보다 요율이 높을 때만 씀"""
        best, = picking_options({"spendingPlans": [self.plan(
            {"label": "생활 5%", "ratePercent": 5, "monthlyCap": 20_000},
            {"label": "기타 0.5%", "ratePercent": 0.5, "monthlyCap": 5_000})]})
        self.assertAlmostEqual(best["value"], 2.5)

    def test_original_purchase_beats_discount_only_total(self):
        s = dict(label='실적 제외', verified=True, maximumVerified=True, calculation='tier-cap', basis='minimum-tier',
                 minimumEligibleSpend=100000, benefitSpend=33334, monthlyBenefit=10000, totalSpend=110000, monthlySpend=110000)
        corrected, = picking_options({'pickingScenarios':[s]})
        self.assertEqual(corrected['spend'], 133334)
        kept, = picking_options({'pickingScenarios':[dict(s, totalSpend=160000, monthlySpend=160000)]})
        self.assertEqual(kept['spend'], 160000)

    def test_explicit_total_kept(self):
        s = {"label": "통합", "verified": True, "maximumVerified": True, "calculation": "tier-cap", "basis": "minimum-tier",
             "minimumEligibleSpend": 300_000, "monthlySpend": 300_000, "monthlyBenefit": 15_000, "totalSpend": 500_000}
        best, = picking_options({"pickingScenarios": [s]})
        self.assertAlmostEqual(best["value"], 3.0)
        best, = picking_options({"pickingScenarios": [dict(s, totalSpend=None, benefitSpend=100_000)]})
        self.assertAlmostEqual(best["value"], 15_000 / 400_000 * 100)


class RentalTierTest(unittest.TestCase):
    def test_scenario_uses_tier_cap(self):
        """'렌탈료 최대 3만원'은 가장 높은 구간 한도라 전월 30만원 구간에는 그 구간 한도(1만원)를 씀"""
        from terms_to_plans import build_scenarios
        card = {"benefits": [{"label": "렌탈료 할인", "valueType": "할인", "value": "최대 3만원",
                              "conditions": ["렌탈료 3만원 이상 자동이체 시"],
                              "tiers": [{"spend": 300_000, "cap": 10_000}, {"spend": 2_000_000, "cap": 30_000}]}]}
        s = build_scenarios(card, [300_000])[0]
        self.assertEqual(s["monthlyBenefit"], 10_000)
        self.assertEqual(s["benefitSpend"], 30_000)
        best, = picking_options({"pickingScenarios": [s]})
        self.assertAlmostEqual(best["value"], 10_000 / 330_000 * 100)


class MonthlyFlatNotCouponTest(unittest.TestCase):
    """전월실적 조건만 있는 월 정액은 건당 쿠폰이 아님 (2026-12-01 15:47 점검, 에스원 안심 신한카드)"""

    def test_monthly_flat_kept_with_second_month(self):
        from terms_to_plans import build_plan
        card = {"benefits": [{"label": "보안서비스 할인", "valueType": "할인", "value": "10,000원",
                              "conditions": ["전월 이용금액 50만원 이상"], "place": "에스원 보안 서비스 요금"}]}
        plan = build_plan(card, {"sourceUrl": "https://example.com"}, 500_000)
        rule, = plan["rules"]
        self.assertNotIn("최소 결제", rule["note"])
        self.assertEqual(rule["monthlyCap"], 10_000)
        best, = picking_options({"spendingPlans": [plan]})
        self.assertAlmostEqual(best["value"], 1.0)  # 1만원 ÷ (실적 50만 + 할인 대상 50만)

    def test_duty_free_only_is_out(self):
        from picking_audit import duty_free_place, picking_exclusion
        for label in ["면세점", "롯데면세점", "JDC 면세점 8%", "온라인 면세점 5%", "국내 면세점 10%", "롯데·신라 면세점", "면세점 할인 5%"]:
            self.assertTrue(duty_free_place(label), label)
            self.assertEqual(picking_exclusion(label), "면세점 할인", label)
        for label in ["백화점·면세점", "쇼핑", "롯데백화점", "공항 라운지"]:
            self.assertFalse(duty_free_place(label), label)

    def test_saint_augustin_is_named_restaurant(self):
        from picking_audit import picking_exclusion
        self.assertIsNotNone(picking_exclusion("생어거스틴"))

    def test_per_transaction_coupon_still_out(self):
        from terms_to_plans import build_plan
        card = {"benefits": [{"label": "주유", "valueType": "할인", "value": "3,000원", "limits": "건당 3만원 이상",
                              "cap": 6_000, "capScope": "월", "conditions": ["전월 이용금액 40만원 이상"]}]}
        plan = build_plan(card, {"sourceUrl": "https://example.com"}, 400_000)
        self.assertIn("최소 결제 30,000원", plan["rules"][0]["note"])
        self.assertEqual(picking_options({"spendingPlans": [plan]}), [])

    def test_quarterly_flat_not_monthly(self):
        from terms_to_plans import build_plan
        card = {"benefits": [{"label": "가족카드 캐시백", "valueType": "캐시백", "value": "1만원",
                              "limits": "분기 1회", "conditions": ["가족카드 분기 실적 150만원 이상"]}]}
        self.assertIsNone(build_plan(card, {"sourceUrl": "https://example.com"}, 500_000))

    def test_prior_month_condition_is_not_min_payment(self):
        from terms_to_plans import min_payment
        self.assertIsNone(min_payment({"conditions": ["전월 50만원 이상"], "limits": "월 3회"}))
        self.assertEqual(min_payment({"limits": "건당 2만원 이상", "conditions": ["전월 30만원 이상"]}), 20_000)


class CouponOnsiteTest(unittest.TestCase):
    """쿠폰으로 주는 % 할인·현장할인형 제외 (Ahn 결정 2026-12-01 17:01)"""

    def test_text_rules(self):
        from picking_audit import picking_exclusion
        self.assertEqual(picking_exclusion("e-쿠폰 5%"), "쿠폰형 할인(e쿠폰 등)")
        self.assertEqual(picking_exclusion("신세계백화점 5%", note="이용실적에 따라 전자할인쿠폰 월 2~5매 / 정상가 상품만"), "쿠폰형 할인(e쿠폰 등)")
        self.assertEqual(picking_exclusion("CU 10%", note=" / 현장할인, 국군의날 30%"), "현장할인형")
        self.assertEqual(picking_exclusion("메가박스 현장할인 30%"), "정액·입장형 업종")  # 업종 판정이 먼저
        # 청구할인과 함께 적힌 설명, '제외' 문장 속 쿠폰, 결제 채널 '현장결제'는 빼지 않음
        self.assertIsNone(picking_exclusion("갤러리아", note="갤러리아 현장할인과 중복 적용(현장할인 적용 후 금액의 5% 청구할인)"))
        self.assertIsNone(picking_exclusion("한 주만 2% 구간", note="백화점 e-쿠폰·영화 정액할인은 대표 피킹률에서 제외"))
        self.assertIsNone(picking_exclusion("편의점", note="편의점 오프라인 현장결제 5%, 건당 1만원 이상"))
        self.assertIsNone(picking_exclusion("NH pay 국내 온라인", note="상품권(모바일상품권/쿠폰 포함) 구매는 적립 제외"))

    def test_onsite_wording_preserves_separate_statement_discount(self):
        from picking_audit import picking_exclusion
        for text in ("현장(즉시)할인", "현장에서 5% 할인", "현장 결제 시 즉시 10% 할인", "현장할인(일부 매장 제외)"):
            self.assertEqual(picking_exclusion("가맹점", note=text), "현장할인형")
        for text in ("현장할인 적용 후 결제일 할인", "현장결제에 한해 5% 할인", "현장할인 대상 제외"):
            self.assertIsNone(picking_exclusion("가맹점", note=text))

    def test_terms_amount_removed_without_removing_statement_discount(self):
        from picking_audit import mark_terms_exclusion
        card = {"pickingScenarios":[{"label":"합산", "calculation":"tier-cap", "basis":"minimum-tier",
            "verified":True, "maximumVerified":True, "totalSpend":400000, "minimumEligibleSpend":300000,
            "monthlyBenefit":20000, "components":[{"label":"제휴점","amount":15000},{"label":"청구할인","amount":5000}]}]}
        fixed = mark_terms_exclusion(card, "제휴점", "현장할인형")
        self.assertAlmostEqual(picking_options(fixed)[0]["value"], 1.25)

    def test_terms_line(self):
        from picking_audit import terms_coupon_onsite
        lotte = {"label": "롯데백화점", "value": "5%", "valueType": "할인", "place": "롯데백화점 전점",
                 "conditions": ["쿠폰 발행월 직전 6개월간 롯데백화점 30만원 이상 이용 회원"], "limits": "월 2매 e-쿠폰"}
        self.assertEqual(terms_coupon_onsite(lotte)[0], "쿠폰형 할인(e쿠폰 등)")
        self.assertEqual(terms_coupon_onsite({"label": "헤어살롱", "value": "15~20%", "limits": "현장할인"})[0], "현장할인형")
        reason, hint = terms_coupon_onsite({"label": "AK플라자", "value": "5%", "limits": "즉시할인"})
        self.assertIsNone(reason)
        self.assertEqual(hint, "즉시할인")
        self.assertIsNone(terms_coupon_onsite({"label": "KT멤버십", "value": "할인",
                                               "conditions": ["쿠폰 및 결제를 동반하지 않는 할인 제외"]})[0])

    def test_terms_exclusion_marks_items(self):
        from picking_audit import mark_terms_exclusion
        card = {"rewardModelComplete": True, "rewardRates": [
            {"label": "롯데백화점", "verified": True, "spendUnit": 100, "rewardUnits": 5, "unitValue": 1, "minimumSpend": 0,
             "monthlyCapValue": None, "rewardUnit": "원"}]}
        self.assertAlmostEqual(picking_options(card)[0]["value"], 5.0)
        self.assertEqual(picking_options(mark_terms_exclusion(card, "롯데백화점", "정리본 쿠폰형 할인(e쿠폰 등)")), [])
        kept = {**card, "rewardRates": [{**card["rewardRates"][0], "pickingExclude": False}]}
        self.assertEqual(len(picking_options(mark_terms_exclusion(kept, "롯데백화점", "x"))), 1)

    def test_converter_marks_rule(self):
        from terms_to_plans import place_exclusion
        self.assertEqual(place_exclusion({"label": "롯데백화점", "value": "5%", "limits": "월 2매 e-쿠폰"}),
                         "정리본 쿠폰형 할인(e쿠폰 등)")


class SubscriptionWordTest(unittest.TestCase):
    def test_lotte_is_not_ott(self):
        # 'LOTTE ON'의 OTT를 구독(OTT)으로 읽어 월 3만원 상한을 걸던 문제 (2026-12-01 롯데 재수집)
        from picking_audit import RECURRING, SUBSCRIPTION
        self.assertIsNone(SUBSCRIPTION.search("LOTTE ON 특별 적립 3%"))
        self.assertIsNone(RECURRING.search("LOTTE ON 특별 적립"))
        self.assertIsNotNone(SUBSCRIPTION.search("OTT 30%"))
        self.assertIsNotNone(SUBSCRIPTION.search("넷플릭스·OTT"))
