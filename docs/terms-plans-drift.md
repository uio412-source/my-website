# terms-plans 재생성 차이 리포트

> `python3 tools/data/terms_plans_diff.py --md docs/terms-plans-drift.md`가 만든 결과입니다. 손으로 고치지 말고 다시 생성하세요.
> 검사일 2026-12-01 16:13 · 카드 1,579장 · 비교 기준 `paymorevent/data/terms-plans.json.gz`(커밋) vs 현재 변환기 `tools/data/terms_to_plans.py`

## 요약

| 항목 | 커밋된 계획 | 지금 코드로 재생성 |
|---|---|---|
| 배분 계획(패치) | 930장 | 600장 |
| 화면 피킹률 | 1,153장 | 831장 |

- 같은 카드인데 **값이 달라짐** 150장
- 재생성에서 **빠짐**(지금 코드가 건너뜀) 330장
- **새로 생김** 0장
- 화면 영향: 피킹률이 **사라지는 카드** 322장 · 새로 생기는 카드 0장 · 값이 바뀌는 카드 25장(올라감 4 · 내려감 21)

## 재생성에서 빠진 카드 — 건너뛴 사유

| 사유 | 장수 | 예 |
|---|---|---|
| 실적 구간별 통합 한도 근거 부족 | 211 | `bc-100980` 그린카드, `bc-101010` MACAO 카드, `bc-101874` 신세계 콰트로 플러스 |
| 무실적 기본과 조건부 혜택 구분 검수 | 71 | `bc-101686` 로스트아크 카드, `busan-0600000015` BNK 프렌즈 신용카드, `busan-0600000504` 빵빵체크카드 |
| 전월 외 또는 혼합 실적 기간: 별도 검수 | 34 | `lotte-C01278-A01278` SUPER PLUS 체크카드, `lotte-P00646-A00646` 롯데카드, `lotte-P00646-B00294` 롯데교통카드 |
| 손 검수한 배분 계획이 있음 | 6 | `busan-0600000031` BNK 부자되세요 홈쇼핑카드, `im-311621` 부자되세요 홈쇼핑카드(신용), `im-311651` 부자되세요 홈쇼핑카드(체크) |
| 이름이 같은 서로 다른 혜택표의 통합한도: 별도 검수 | 4 | `cu-1140` 신협 밥 체크카드, `jb-credit-6` JB 골든에이지, `kb-01690` 직장인보너스체크카드 |
| 제휴 할인액·포인트 연동: 검증된 지출 모델 필요 | 4 | `internet-10` KT멤버십 더블혜택 체크카드, `lotte-C00284-A00284` 롯데 포인트플러스 체크카드, `lotte-C00284-B10455` 롯데 포인트플러스 체크카드 은련 (UPI) |

### 빠진 카드 전체

**실적 구간별 통합 한도 근거 부족** — 211장

- `bc-100980` 그린카드
- `bc-101010` MACAO 카드
- `bc-101874` 신세계 콰트로 플러스
- `bc-101877` 신세계 리워드 플러스
- `bc-101881` 신세계 클리어 플러스
- `bc-101883` 신세계 SEVEN FLEX
- `bc-102095` 밥바라밥 페이북머니 체크카드
- `bc-103125` kt DC PLUS 카드
- `bc-103127` KT 마이알뜰폰 BC 바로카드
- `bc-104520` BC 바로 ZONE 카드
- `bc-105052` 페이북카드
- `bc-105424` 모두의그린카드
- `busan-0600000010` 딩딩 신용카드
- `busan-0600000019` SK OIL&LPG카드
- `busan-0600000020` ZipL 신용카드
- `busan-0600000024` 팟(pod) 카드
- `busan-0600000025` 부산체육사랑카드
- `busan-0600000062` 국민행복카드
- `busan-0600000103` ZipL 체크카드
- `busan-0600000114` 오늘은e 체크카드
- `busan-0600000115` 2030 언택트 체크카드
- `busan-0600000116` 어디로든 그린체크카드
- `busan-0600000124` 부산 동백전 체크카드
- `busan-0600000128` 국민행복체크카드
- `busan-0600000557` REX2_대한항공마일리지형(개인)
- `cu-1000` 장보고
- `cu-1060` 세로움 체크카드
- `cu-3` CUbig SIMPLE (일반형)
- `cu-4` CUbig PAY
- `cu-credit-1` 신협-신한카드 Shopping
- `hana-11306` L.PAY 하나 체크카드
- `hana-12796` 국민행복 체크카드
- `hana-12802` 국민 행복 카드
- `hana-13799` Young Hana+ 체크카드
- `hana-13824` MULTI Any 체크카드
- `hana-15431` 스포츠꿈나무 특기장려금 1Q 체크카드
- `hana-16773` 에너지 더블 카드
- `hana-17056` 대전사랑 1Q 체크카드
- `hana-17583` 원더 K리그 축덕카드
- `hana-17601` 하나 주거래 생활 체크카드
- `hana-18054` 달달 하나 체크카드
- `hana-18641` HERO 체크카드
- `hana-19521` PBA 하나 체크카드
- `hana-2635` 해피포인트 하나 체크카드
- `hana-4228` 하나멤버스 1Q 체크카드
- `hana-9525` 그린 카드
- `hyundai-msce2` 현대카드M-경차전용카드 Edition2
- `hyundai-nolhc` NOL 카드
- `hyundai-nxnx` 넥슨 현대카드 Edition2
- `hyundai-phhc` 국민행복 현대카드
- `hyundai-zfe2` 현대카드Z family Edition2
- `hyundai-zkfe2` 케이뱅크-현대카드Z family Edition2
- `hyundai-zkoe2` 케이뱅크-현대카드Z Play
- `hyundai-zkwe2` 케이뱅크-현대카드Z work Edition2
- `hyundai-zoe2` 현대카드Z play
- `hyundai-zwe2` 현대카드Z work Edition2
- `hyundai-zwk` 현대카드Z everyday
- `ibk-103118` I-Pet
- `ibk-103937` IBK포인트
- `ibk-756053` IBK 나라사랑카드
- `ibk-756066` 카카오페이 체크카드
- `ibk-756273` 그린카드 v2
- `im-310868` iM ONE 카드
- `im-311359` iM 쇼핑카드
- `im-311605` 카카오페이 체크카드
- `im-311692` 그린카드 v2
- `im-311744` 부자되세요 아파트카드
- `im-311919` NEW 현대백화점 체크카드
- `im-312031` 똑디체크카드(비교통)
- `im-554132` 대백-iM 뱅크카드(공통)
- `jb-credit-7` SK OIL n LPG
- `jb-credit-8` 1st Link On
- `kb-02066` 국민행복체크카드
- `kb-04459` E1 LPG KB국민카드
- `kb-09297` WE:SH All+ 카드
- `kb-09310` BeV Ⅲ 카드
- `kb-09701` On the Go 체크카드
- `kb-09923` My WE:SH 카드
- `kj-CDR20171202007` 국민행복카드
- `kj-CDR20180228001` 광주·전남愛사랑카드
- `kj-CDR20200421001` 멍이냥이카드
- `kj-CDR20240710002` 에듀플러스카드
- `kj-CDR20250319001` 기아 챔피언스카드
- `kj-CDR20260324001` 기아챔피언스 체크카드
- `kn-0000017065` THE CARD 1472(일사천리카드)
- `kn-0000017208` 카카오페이 체크카드
- `kn-0000017218` Daily＃1 체크카드
- `kn-0000200586` BNK 2030 플래티늄 카드 골드
- `kn-0000203947` 울산페이 체크카드
- `kn-0000205945` BNK 2030 플래티늄 카드 실버
- `kn-0000209313` 어디로든 그린카드
- `kn-0000211223` REXⅡ(TOP포인트형)
- `kn-0000211612` 경남은행 K패스 체크카드
- `kn-0000211632` 경남은행 K패스 카드
- `lotte-P14744-A14744` 어디로든 그린카드 X LOCA
- `lotte-P15648-A15648` 롯데멤버스 카드
- `mg-104064` 라이프핏 체크카드
- `mg-105023` 시장愛 온 체크카드
- `mg-15272` MG+ Blue 하나카드
- `mg-15486` MG+ W 하나카드
- `mg-15822` MG+ 트래블로그 하나카드
- `nh-90000237` ME+(미플러스)카드
- `nh-90000349` NH올원 파이카드
- `nh-90000357` SolSol(쏠쏠)카드
- `nh-90000358` SolSol++(쏠쏠투플러스)카드
- `nh-90000367` NH올원 Shopping&AMOREPACIFIC카드
- `nh-90000372` NH20해봄카드
- `nh-90000379` NH올원 LGU+카드
- `nh-90000380` NH올원 Shopping&TLC카드
- `nh-90000385` NH올원 LG전자BEST카드
- `nh-90010006` 할인조아카드
- `nh-90010019` 올바른MYPICK 카드
- `nh-90010020` New 경기 i-PLUS카드(신용)
- `nh-90010030` 어피치 스윗 체크카드
- `nh-90010137` 별다줄카드
- `nh-90010158` 올바른지구카드
- `nh-90010161` 올바른HOMETOWN카드
- `nh-90010467` zgm.play카드
- `nh-90010468` zgm.play++카드
- `nh-90010600` NH대한민국히어로카드(신용)
- `nh-90010618` zgm 저장체크카드
- `nh-90010629` zgm 러닝
- `post-650103900101` 우체국 드림플러스 아시아나 체크카드(MASTER)
- `post-650110242401` 우체국 LUCK-KEY 체크카드(기본형)(비교통)(MASTER)
- `post-660110350801` 우체국 어디서나plus 하이브리드카드(VISA)
- `post-allpass` 우체국 건설올패스 전자카드(비교통)
- `post-anywhere-plus` 우체국 어디서나plus 체크카드(비교통)(VISA)
- `post-myallday` 우체국 MY ALL DAY 체크카드(MASTER)
- `post-mytype-t` 우체국 MY-TYPE 체크카드_T(VISA)
- `samsung-aap1602` 트레이더스신세계 삼성카드
- `samsung-aap1666` taptap DIGITAL
- `samsung-aap1668` taptap SHOPPING
- `samsung-aap1671` American Express Blue
- `samsung-aap1683` SSG.COM 삼성카드
- `samsung-aap1688` 국민행복 삼성카드 V2
- `samsung-aap1694` 신세계 Art & Science 삼성카드
- `samsung-aap1713` 삼성카드 더블포인트
- `samsung-aap1724` 삼성 모바일플러스카드
- `samsung-aap1727` 삼성 iD ALL 카드
- `samsung-aap1728` 삼성 SFC iD ALL 카드
- `samsung-aap1731` 삼성 iD ON 카드
- `samsung-aap1732` 삼성 SFC iD ON 카드
- `samsung-aap1737` 삼성 햇살론카드
- `samsung-aap1741` 신세계 아울렛 BENEFIT 삼성카드
- `samsung-aap1742` 모니모카드
- `samsung-aap1785` 네이버웹툰 삼성 iD 카드
- `samsung-aap1801` 에버랜드 삼성카드
- `samsung-aap1812` W컨셉 삼성카드
- `samsung-aap1819` 이마트신세계 삼성카드
- `samsung-aap1830` K-패스 삼성카드
- `samsung-aap1837` 삼성 iD ONE 카드
- `samsung-aap1856` 삼성 iD STATION 카드 (GS칼텍스)
- `samsung-aap1889` G마켓 삼성카드
- `samsung-aap1896` 롯데홈쇼핑 삼성카드
- `samsung-aap1907` 넥센타이어 삼성카드
- `samsung-aap1918` 모니모페이카드
- `samsung-abp1689` 국민행복 삼성체크카드 V2
- `sc-4625` SC제일은행 데일리 삼성카드
- `sc-4628` SC제일은행 라이프 삼성카드
- `sc-5600` SC제일은행 디지털 삼성카드
- `shinhan-201509030001` 신한카드 Mr.Life
- `shinhan-201605310001` 신한카드 Shopping
- `shinhan-201707170003` 신한카드 The ACE BLUE LABEL
- `shinhan-202001160004` 교직원복지 신한카드 LOVE
- `shinhan-202309260001` 신한카드 Pick I 체크 캐릭터형(맹구)
- `shinhan-202309260002` 신한카드 Pick E 체크 캐릭터형(오수)
- `shinhan-202406240001` 네스프레소 신한카드
- `shinhan-202504150002` 여댕냥 PET 신한카드 Point Plan 체크
- `shinhan-202507090001` 신한카드 처음 체크
- `shinhan-202512040001` 이마트 신한카드
- `shinhan-202606010001` 신한카드 SOL Plan+
- `shinhan-202606010002` SOL메이트 신한카드 SOL Plan+
- `suhyup-139` 국민행복카드 (체크)
- `suhyup-239` 국민행복카드 (신용)
- `suhyup-910` 樂SEA(락시)
- `suhyup-924-1` 섬섬여수페이체크카드
- `suhyup-924-10` 서천사랑체크카드
- `suhyup-924-11` 강진사랑체크카드
- `suhyup-924-12` 정남진장흥사랑체크카드
- `suhyup-924-13` 전남의수도플랫폼무안사랑체크카드
- `suhyup-924-14` 고성사랑체크카드
- `suhyup-924-2` 완도사랑체크카드
- `suhyup-924-3` 울릉사랑체크카드
- `suhyup-924-4` 남해화폐화전체크카드
- `suhyup-924-5` 진도아리랑체크카드
- `suhyup-924-6` 태안사랑체크카드
- `suhyup-924-7` 보령사랑체크카드
- `suhyup-924-8` 서산사랑체크카드
- `suhyup-924-9` 해남사랑체크카드
- `woori-102492` 카드의정석2 SHOPPING+
- `woori-102861` U&I우리카드(체크)+
- `woori-103496` 카드의정석2 ExK 체크
- `woori-103500` the OPUS silver
- `woori-103686` 카드의정석 TEN
- `woori-103755` 카드의정석2 7CORE
- `woori-104140` 국민연금증 우리카드
- `woori-104151` 카드의정석2 SHOPPER
- `woori-104153` 우리카드 UniMile
- `woori-104156` KREAM Platinum 우리카드
- `woori-500001` 카드의정석2 원더라이프
- `woori-500002` 카드의정석2 원더라이프 CHECK
- `woori-500007` the OPUS silver Biz
- `woori-500045` 카드의정석2 ROUTINE
- `woori-500049` the OPUS blue
- `woori-500053` 카드의정석2 T-WON 체크
- `woori-500055` 카드의정석2 EVERYDAY CHECK
- `woori-500058` 카드의정석2 DAILY
- `woori-500102` THE SHOPPER
- `woori-500103` 카드의정석2 SPIKE
- `woori-500104` 카드의정석2 SPIKE CHECK
- `woori-500106` 카드의정석2 PAY

**무실적 기본과 조건부 혜택 구분 검수** — 71장

- `bc-101686` 로스트아크 카드
- `busan-0600000015` BNK 프렌즈 신용카드
- `busan-0600000504` 빵빵체크카드
- `cu-credit-3` 신한카드 Simple+
- `cu-credit-5` 신협-신한카드 Love Platinum#
- `hana-10120` CLUB Primus Skypass 카드
- `hana-14410` 밀리언달러 하나카드
- `hana-15860` 원더카드 2.0 FREE
- `hana-16640` 트래블로그 신용카드
- `hana-16948` 원더카드 2.0 FREE+
- `hana-16950` 원더카드 2.0 HAPPY+
- `hana-17307` 건설올패스 MULTI Any 체크카드
- `hana-17503` JADE Classic
- `hana-18242` 카카오페이 트래블로그 체크카드
- `hana-18601` 원더 소상공인시장진흥공단
- `hana-18899` ONE PICK STYLE 하나 체크카드
- `hana-18901` ONE PICK PLAY 하나 체크카드
- `hana-18908` 트래블로그+(플러스) 신용카드
- `hana-19159` MOVING카드 ALLDAY모드
- `hyundai-nexon-unlimited` 넥슨 현대카드 UNLIMITED
- `ibk-103214` I-어디로든그린카드
- `ibk-104073` I-기후동행카드
- `jb-credit-10` 1st TRIPLE PLATINUM
- `jb-credit-11` 1st(레드)
- `jb-credit-12` 1st플래티늄
- `jb-credit-3` 4TRACK 신용카드
- `kb-09127` HERITAGE Reserve [포인트형]
- `kb-09129` HERITAGE Exclusive
- `kb-09152` 가온플래티늄카드
- `kb-09314` LFmall 신용카드
- `kb-09922` ALL 카드
- `kj-CDR20171202002` 1st플래티늄카드
- `kj-CDR20171202003` 1st카드
- `kn-0000204104` ANY카드
- `lotte-C12667-A12667` LIKIT all 체크카드
- `lotte-C12807-A12807` LIKIT all 체크플러스 카드
- `lotte-C15817-A15817` LIKIT all 기본교통 체크카드
- `lotte-P11198-A11198` 개인택시 운송사업자 롯데카드
- `lotte-P13383-A13383` LOCA PLATINUM 할인형
- `lotte-P13984-A13984` 카카오뱅크 롯데 터치카드
- `lotte-P14724-A14724` 디지로카 Monaco
- `nh-90000081` 공무원연금체크카드(재직)(비씨)
- `nh-90000319` 국민행복카드(신용)
- `nh-90000320` 국민행복카드(체크)
- `nh-90000359` NH20해봄체크카드
- `nh-90010003` 강원 청년 카드(채움)
- `nh-90010004` NH1934 체크카드
- `nh-90010033` 강원여성경력이음카드
- `nh-90010117` NH1961체크카드
- `nh-90010133` 올바른NEW HAVE(원이)체크카드
- `nh-90010162` GS리테일 NH농협카드
- `nh-90010461` zgm.고향으로체크카드
- `nh-90010476` zgm.일본여행중 카드
- `nh-90010538` 충북 다자녀 행복카드(체크)
- `nh-90010565` 이응패스-여민전 체크카드
- `post-650103500101` 우체국 多Dream 체크카드(MASTER)
- `post-660109442101` 우체국 개이득 체크카드(교통)(VISA)
- `samsung-aap1777` THE iD. TITANIUM (포인트)
- `samsung-aap1778` SFC THE iD. TITANIUM (포인트)
- `samsung-aap1779` THE iD. PLATINUM (포인트)
- `samsung-aap1780` SFC THE iD. PLATINUM (포인트)
- `sc-4231` THE 1(SC제일은행)
- `shinhan-202103120001` 탑마트 보너스포인트 신한카드
- `shinhan-202103120002` 탑마트 보너스포인트 Plus 신한카드
- `shinhan-202103120003` 탑마트 보너스포인트 신한카드 체크
- `shinhan-202508290001` 신한카드 Simple Platinum# Splendor Plus
- `shinhan-202607130001` 신한카드 Hi-Point Plan+
- `suhyup-905` RealReal 1.0
- `woori-102486` 카드의정석 Dear, Traveler
- `woori-102717` 카드의정석 I&U+
- `woori-103116` 카드의정석 LCK 우리체크

**전월 외 또는 혼합 실적 기간: 별도 검수** — 34장

- `lotte-C01278-A01278` SUPER PLUS 체크카드
- `lotte-P00646-A00646` 롯데카드
- `lotte-P00646-B00294` 롯데교통카드
- `lotte-P02387-A02387` 쌍용자동차 AUTO 롯데카드
- `shinhan-201910140001` 신한카드 D-day
- `shinhan-202101270001` 신한카드 국민행복
- `shinhan-202101270002` 신한카드 국민행복 체크
- `shinhan-202501150002` 알리익스프레스 신한카드
- `shinhan-202501200001` 신한카드 The BEST-XO
- `shinhan-202503040002` 전통시장사랑 체크 신한카드
- `shinhan-202505230001` GS ALL 신한카드
- `shinhan-202506090001` LG전자 The 구독케어 신한카드
- `shinhan-202506190002` 넥센타이어 신한카드
- `shinhan-202506240001` 배민 신한카드 밥친구
- `shinhan-202506240002` New T 우주 신한카드
- `shinhan-202507310001` 신한라이프 THE PRIDE PLUS 신한카드
- `shinhan-202508080001` KT 으랏차차 신한카드
- `shinhan-202508180003` 신한카드 SOL Plan
- `shinhan-202508180004` SOL메이트 신한카드 SOL Plan
- `shinhan-202509150001` 세라젬 신한카드
- `shinhan-202509150002` 교원 교육 신한카드
- `shinhan-202510220001` 하이마트 신한카드
- `shinhan-202511240001` 스카이라이프 신한카드
- `shinhan-202603060001` 신한카드 The CLASSIC Air
- `shinhan-202603110003` Mercedes-Benz Avantgarde 신한카드
- `shinhan-202604090001` 신한카드 ECO Plan
- `shinhan-202605190001` SOL 메이트 신한카드 SOL Plan 체크
- `shinhan-202606090001` 카카오뱅크 착붙 신한카드
- `shinhan-202606100001` SKT T&Life 신한카드
- `shinhan-202606100002` Toss One 신한카드
- `shinhan-202607020001` SK브로드밴드 신한카드
- `shinhan-202607130002` 신한카드 Hi-Point Plan
- `shinhan-202608030001` 지그재그 신한카드
- `shinhan-202608270001` SOL LINK 신한카드 Point Plan 체크

**손 검수한 배분 계획이 있음** — 6장

- `busan-0600000031` BNK 부자되세요 홈쇼핑카드
- `im-311621` 부자되세요 홈쇼핑카드(신용)
- `im-311651` 부자되세요 홈쇼핑카드(체크)
- `lotte-P11024-A11024` 올마이쇼핑 카드 (해외)
- `nh-90010007` 쇼핑조아카드
- `shinhan-202103160001` IKEA Family with 신한카드

**이름이 같은 서로 다른 혜택표의 통합한도: 별도 검수** — 4장

- `cu-1140` 신협 밥 체크카드
- `jb-credit-6` JB 골든에이지
- `kb-01690` 직장인보너스체크카드
- `woori-102482` 카드의정석2 칼퇴 CHECK

**제휴 할인액·포인트 연동: 검증된 지출 모델 필요** — 4장

- `internet-10` KT멤버십 더블혜택 체크카드
- `lotte-C00284-A00284` 롯데 포인트플러스 체크카드
- `lotte-C00284-B10455` 롯데 포인트플러스 체크카드 은련 (UPI)
- `lotte-P00276-A00276` 롯데포인트 플러스 카드


## 값이 달라진 카드 — 화면 피킹률이 바뀌는 것

올라감 4장 · 내려감 21장. 차이가 큰 순.

| 카드 | 커밋 | 재생성 |
|---|---|---|
| `kb-09176` 가온 Biz카드 | 5.0% | 1.0% |
| `ibk-756151` Hola ISIC 국제학생증 체크카드 | 4.0% | 1.33% |
| `samsung-aap1656` 트레이더스 삼성카드 BIZ | 3.0% | 0.5% |
| `lotte-C01261-A01261` 롯데 비즈니스 체크 카드 | 5.0% | 3.57% |
| `woori-102535` LG전자 우리카드 | 1.67% | 0.5% |
| `kj-CDR20191107001` 1st A - Check 카드 | 1.25% | 0.13% |
| `kj-CDR20241021001` TOGETHER 체크카드 | 1.25% | 0.13% |
| `shinhan-202510100002` 더한섬 신한카드 | 3.75% | 2.65% |
| `shinhan-201907110001` 신한카드 Deep Taking | 2.08% | 1.0% |
| `suhyup-941` All드림 | 3.74% | 2.75% |
| `samsung-aap1869` T PREMIUM 삼성카드 | 3.12% | 2.57% |
| `nh-90010141` SOHO 다사로이OIL카드 | 1.78% | 1.27% |
| `hyundai-mskte3` SKT-현대카드M Edition3(라이트할부형2.0) | 1.5% | 2.0% |
| `kb-09063` 굿데이올림카드 | 2.5% | 2.0% |
| `shinhan-201309240001` 신한카드 Hi-Point MyShop PLATINUM# | 2.5% | 2.0% |
| `hana-15005` HoYoverse 체크카드 | 2.14% | 1.67% |
| `hana-16351` 등유나눔카드 하나멤버스 1Q 체크카드 | 2.14% | 1.67% |
| `hana-16736` 국민연금증 하나멤버스 1Q 체크카드 | 2.14% | 1.67% |
| `woori-102997` 카드의정석2 | 0.6% | 1.03% |
| `hyundai-mlgte3` LG U+-현대카드M Edition3(통신할인형2.0) | 1.67% | 2.0% |
| `lotte-P13679-A13679` 롯데백화점 리빙 by 롤라 롯데카드 | 3.75% | 3.5% |
| `nh-90000377` 콕카드 | 0.25% | 0.01% |
| `kb-04287` Wavve 카드 | 2.53% | 2.37% |
| `kj-CDR20191107002` 1st Y - Check 카드 | 1.25% | 1.15% |
| `shinhan-201305060004` New LG전자 베스트샵 PLUS 신한카드 | 0.25% | 0.33% |

## 계획 값이 달라진 카드 (패치 기준)

150장. 화면 피킹률까지 바뀌는 카드는 바로 위 표에 있습니다.

- `bc-103862` KaPick
- `bc-105000` 케이뱅크 히든카드
- `cu-1120` 신협 K-패스 체크카드
- `cu-credit-7` 신협-신한카드 The CLASSIC+
- `hana-10223` 길한통 체크카드
- `hana-11459` VIVA+ Allpoint 체크카드
- `hana-12933` MULTI Oil 모바일카드
- `hana-15005` HoYoverse 체크카드
- `hana-15858` 원더카드 2.0 DAILY
- `hana-15862` 원더카드 2.0 HAPPY
- `hana-15864` 원더카드 2.0 LIVING
- `hana-15866` 원더카드 2.0 T
- `hana-16145` 금쪽이 Young Hana+ 체크카드
- `hana-16351` 등유나눔카드 하나멤버스 1Q 체크카드
- `hana-16736` 국민연금증 하나멤버스 1Q 체크카드
- `hana-17017` K-패스 하나 신용카드
- `hana-17034` K-패스 하나 체크카드
- `hana-17130` 원더 2.0 HEALTH
- `hana-17478` 원더카드 2.0 Life
- `hana-18370` 하나 더 넥스트 멤버스
- `hana-18408` 하나 더 소호 카드
- `hana-18679` 하나 소상공인 특례 햇살론카드
- `hana-9049` VIVA+ 체크카드
- `hyundai-cmsc` 현대카드M CHECK-경차전용카드(유류세 환급)
- `hyundai-gephc` 에너지플러스 현대카드
- `hyundai-hehc` Hyundai EV카드
- `hyundai-hmhc` Hyundai Mobility카드
- `hyundai-hmhcp` Hyundai Mobility Platinum카드
- `hyundai-mcje2` The CJ-현대카드M Edition2
- `hyundai-mcwye3` coway-현대카드M Edition3
- `hyundai-mkte3` kt-현대카드M Edition3(청구할인형)
- `hyundai-mlgte3` LG U+-현대카드M Edition3(통신할인형2.0)
- `hyundai-mrdev` Kia Members 전기차 신용카드
- `hyundai-mskte3` SKT-현대카드M Edition3(라이트할부형2.0)
- `hyundai-sge2` SSG.COM카드 Edition2
- `ibk-756151` Hola ISIC 국제학생증 체크카드
- `im-554129` 대구단디 체크카드
- `im-554792` iM 해피포인트 체크카드(일반형)
- `jb-credit-2` K패스 신용카드
- `kb-00230` EV 카드
- `kb-00235` 에버온 EV 카드
- `kb-00236` 볼트업 KB EV 카드
- `kb-01142` The CJ KB국민카드
- `kb-01664` 노리 체크카드
- `kb-04088` 스타트럭플러스 S-OIL카드
- `kb-04092` 스타트럭 플러스 HD현대오일뱅크카드
- `kb-04284` 요기패스 신용카드(가로형)
- `kb-04287` Wavve 카드
- `kb-04289` 랭킹닭컴 신용카드
- `kb-04404` KB국민 펫코노미 카드
- `kb-04431` GS SHOP KB국민카드
- `kb-04444` AK KB국민카드
- `kb-09063` 굿데이올림카드
- `kb-09115` American Express Blue Card
- `kb-09116` American Express Rose Gold Card
- `kb-09176` 가온 Biz카드
- `kb-09180` 롯데마트 KB국민카드
- `kb-09183` 탄탄대로 Biz카드
- `kb-09231` 톡톡 Pay카드
- `kb-09244` Easy on카드
- `kb-09247` 마이핏카드(적립형)
- `kb-09250` The Easy카드
- `kb-09253` Easy ring 티타늄카드
- `kb-09283` 스마트 지킴이카드
- `kb-09291` 사장님카드
- `kb-09298` YOU Wish up 카드
- `kb-09348` 전통시장온누리카드
- `kb-09570` WE:SH Daily 카드
- `kb-09771` YOU Prime 카드
- `kb-09924` YOU With 카드
- `kj-CDR20191107001` 1st A - Check 카드
- `kj-CDR20191107002` 1st Y - Check 카드
- `kj-CDR20241021001` TOGETHER 체크카드
- `lotte-C01261-A01261` 롯데 비즈니스 체크 카드
- `lotte-C12833-A12833` LIKIT on 체크카드
- `lotte-C12846-A12846` LIKIT on 체크플러스 카드
- `lotte-P11714-A11714` 롯데백화점 롯데카드
- `lotte-P13571-A13571` 뱅크샐러드 빨대카드
- `lotte-P13679-A13679` 롯데백화점 리빙 by 롤라 롯데카드
- `lotte-P14349-A14349` LOCA for 롯데마트
- `lotte-P14728-A14728` 디지로카 Paris
- `lotte-P15766-A15766` LOCA Biz
- `mg-104566` K-패스 체크카드 (하이브리드)
- `mg-15066` MG+ 신용카드 Primo
- `mg-15273` MG+ BLACK 하나카드
- `nh-90000233` #ing(샵핑)카드
- `nh-90000234` #ing+(샵핑플러스)카드
- `nh-90000323` NH올원 All100카드
- `nh-90000377` 콕카드
- `nh-90000378` 콕체크카드
- `nh-90000411` 펫블리(PETvely) 카드
- `nh-90000412` 올바른Edu 카드
- `nh-90010012` NH농협 올바른하나로(Hanaro) 카드
- `nh-90010021` 올바른GIVE 카드
- `nh-90010141` SOHO 다사로이OIL카드
- `nh-90010166` 나무 NH농협카드
- `nh-90010504` zgm living카드
- `samsung-aap1656` 트레이더스 삼성카드 BIZ
- `samsung-aap1690` 요기요 삼성카드
- `samsung-aap1705` 삼성스토어 BENEFIT 삼성카드
- `samsung-aap1716` 삼성카드 BIZ LEADERS
- `samsung-aap1748` NS홈쇼핑 삼성카드
- `samsung-aap1762` 삼성 iD MOVE 카드
- `samsung-aap1773` 삼성 iD PET 카드
- `samsung-aap1787` 삼성 iD CLASSY 카드
- `samsung-aap1790` 삼성 iD VITA 카드
- `samsung-aap1792` MY S-OIL 삼성카드
- `samsung-aap1802` BIZ THE iD. PLATINUM (포인트)
- `samsung-aap1825` 삼성 iD PLUG-IN 카드
- `samsung-aap1834` 하나투어 삼성카드
- `samsung-aap1850` 알라딘 만권당 삼성카드
- `samsung-aap1865` 삼성라이온즈카드
- `samsung-aap1869` T PREMIUM 삼성카드
- `samsung-aap1875` 삼성 iD SELECT ALL 카드
- `samsung-aap1876` 삼성 SFC iD SELECT ALL 카드
- `samsung-aap1877` 삼성 iD SELECT ON 카드
- `samsung-aap1878` 삼성 SFC iD SELECT ON 카드
- `samsung-aap1883` 하이마트 삼성카드
- `samsung-aap1891` 오아시스 삼성카드
- `samsung-aap1895` 트라이플러스 삼성카드
- `samsung-aap1909` 한화이글스 삼성카드
- `samsung-aap1911` 무신사 삼성카드
- `samsung-aap1913` 삼성 iD SELECT UP 카드
- `samsung-aap1920` 이마트신세계 PLUS 삼성카드
- `samsung-abp0288` 신세계 삼성애니패스포인트 체크카드
- `samsung-abp0291` 신세계 삼성지엔미포인트 체크카드
- `samsung-abp1159` 새마을금고 삼성애니패스포인트체크카드
- `samsung-abp1383` 삼성체크카드 & CASHBACK
- `samsung-abp1384` 삼성체크카드 & POINT
- `samsung-abp1459` SC제일은행 삼성체크카드 CASHBACK
- `samsung-abp1460` SC제일은행 삼성체크카드 POINT
- `sc-4753` SC제일은행 글로벌 삼성체크카드
- `shinhan-201305060004` New LG전자 베스트샵 PLUS 신한카드
- `shinhan-201309240001` 신한카드 Hi-Point MyShop PLATINUM#
- `shinhan-201612150001` LF SQUARE 신한카드
- `shinhan-201702200001` 신한카드 Edu
- `shinhan-201804090001` 리디 신한카드
- `shinhan-201907110001` 신한카드 Deep Taking
- `shinhan-202102250001` (대전신세계 엑스포점)신세계 신한카드
- `shinhan-202205230002` 수소차 충전할인 신한카드
- `shinhan-202208030001` 신세계 The BLOSSOM 신한카드
- `shinhan-202211210005` 신한카드 EVerywhere
- `shinhan-202211300002` 신세계사이먼 프리미엄 아울렛 신한카드
- `shinhan-202510100002` 더한섬 신한카드
- `shinhan-202609080001` FOCUS 신한카드 체크
- `suhyup-802` 찐카드(ZZIN CARD)
- `suhyup-941` All드림
- `woori-102535` LG전자 우리카드
- `woori-102997` 카드의정석2
- `woori-103305` D4카드의정석Ⅱ

## 피킹률이 사라지는 카드

`bc-104520` BC 바로 ZONE 카드(3.41%), `bc-103127` KT 마이알뜰폰 BC 바로카드(1.33%), `bc-101010` MACAO 카드(1.71%), `bc-103125` kt DC PLUS 카드(1.17%), `bc-100980` 그린카드(2.5%), `bc-101686` 로스트아크 카드(1.5%), `bc-105424` 모두의그린카드(3.64%), `bc-102095` 밥바라밥 페이북머니 체크카드(1.0%), `bc-101883` 신세계 SEVEN FLEX(3.41%), `bc-101877` 신세계 리워드 플러스(3.0%), `bc-101874` 신세계 콰트로 플러스(2.5%), `bc-101881` 신세계 클리어 플러스(2.12%), `bc-105052` 페이북카드(1.41%), `ibk-103118` I-Pet(1.2%), `ibk-104073` I-기후동행카드(1.5%), `ibk-103214` I-어디로든그린카드(5.0%), `ibk-756053` IBK 나라사랑카드(4.0%), `ibk-103937` IBK포인트(1.83%), `ibk-756273` 그린카드 v2(2.82%), `ibk-756066` 카카오페이 체크카드(2.14%), `kb-09922` ALL 카드(2.0%), `kb-09310` BeV Ⅲ 카드(5.0%), `kb-04459` E1 LPG KB국민카드(2.0%), `kb-09129` HERITAGE Exclusive(3.0%), `kb-09127` HERITAGE Reserve [포인트형](3.0%), `kb-09314` LFmall 신용카드(1.67%), `kb-09923` My WE:SH 카드(3.67%), `kb-09701` On the Go 체크카드(0.62%), `kb-09297` WE:SH All+ 카드(1.6%), `kb-09152` 가온플래티늄카드(2.0%), `kb-02066` 국민행복체크카드(0.83%), `kb-01690` 직장인보너스체크카드(5.0%), `nh-90010162` GS리테일 NH농협카드(2.0%), `nh-90000237` ME+(미플러스)카드(1.88%), `nh-90010004` NH1934 체크카드(0.3%), `nh-90010117` NH1961체크카드(1.0%), `nh-90000359` NH20해봄체크카드(2.67%), `nh-90000372` NH20해봄카드(2.92%), `nh-90010600` NH대한민국히어로카드(신용)(2.0%), `nh-90000379` NH올원 LGU+카드(3.33%), `nh-90000385` NH올원 LG전자BEST카드(5.0%), `nh-90000367` NH올원 Shopping&AMOREPACIFIC카드(3.33%), `nh-90000380` NH올원 Shopping&TLC카드(5.0%), `nh-90000349` NH올원 파이카드(3.89%), `nh-90010020` New 경기 i-PLUS카드(신용)(1.31%), `nh-90000357` SolSol(쏠쏠)카드(0.63%), `nh-90000358` SolSol++(쏠쏠투플러스)카드(0.63%), `nh-90010629` zgm 러닝(3.08%), `nh-90010618` zgm 저장체크카드(0.6%), `nh-90010468` zgm.play++카드(2.5%), `nh-90010467` zgm.play카드(1.58%), `nh-90010461` zgm.고향으로체크카드(0.2%), `nh-90010476` zgm.일본여행중 카드(1.5%), `nh-90010003` 강원 청년 카드(채움)(0.3%), `nh-90010033` 강원여성경력이음카드(0.3%), `nh-90000081` 공무원연금체크카드(재직)(비씨)(2.0%), `nh-90000319` 국민행복카드(신용)(5.0%), `nh-90000320` 국민행복카드(체크)(3.0%), `nh-90010137` 별다줄카드(2.31%), `nh-90010030` 어피치 스윗 체크카드(0.6%), `nh-90010161` 올바른HOMETOWN카드(2.0%), `nh-90010019` 올바른MYPICK 카드(2.14%), `nh-90010133` 올바른NEW HAVE(원이)체크카드(0.6%), `nh-90010158` 올바른지구카드(3.36%), `nh-90010565` 이응패스-여민전 체크카드(0.3%), `nh-90010538` 충북 다자녀 행복카드(체크)(2.0%), `nh-90010006` 할인조아카드(0.56%), `sc-4625` SC제일은행 데일리 삼성카드(0.83%), `sc-5600` SC제일은행 디지털 삼성카드(2.39%), `sc-4628` SC제일은행 라이프 삼성카드(0.83%), `sc-4231` THE 1(SC제일은행)(1.5%), `im-311919` NEW 현대백화점 체크카드(3.98%), `im-310868` iM ONE 카드(2.0%), `im-311359` iM 쇼핑카드(1.34%), `im-554132` 대백-iM 뱅크카드(공통)(5.0%), `im-312031` 똑디체크카드(비교통)(1.2%), `im-311744` 부자되세요 아파트카드(2.86%), `im-311605` 카카오페이 체크카드(2.5%), `kn-0000204104` ANY카드(3.33%), `kn-0000200586` BNK 2030 플래티늄 카드 골드(0.68%), `kn-0000205945` BNK 2030 플래티늄 카드 실버(0.65%), `kn-0000017218` Daily＃1 체크카드(1.15%), `kn-0000211223` REXⅡ(TOP포인트형)(1.0%), `kn-0000017065` THE CARD 1472(일사천리카드)(0.48%), `kn-0000211612` 경남은행 K패스 체크카드(2.5%), `kn-0000211632` 경남은행 K패스 카드(2.11%), `kn-0000209313` 어디로든 그린카드(1.54%), `kn-0000203947` 울산페이 체크카드(0.83%), `kn-0000017208` 카카오페이 체크카드(2.5%), `kj-CDR20171202003` 1st카드(1.2%), `kj-CDR20171202002` 1st플래티늄카드(0.7%), `kj-CDR20180228001` 광주·전남愛사랑카드(2.5%), `kj-CDR20171202007` 국민행복카드(1.72%), `kj-CDR20250319001` 기아 챔피언스카드(2.73%), `kj-CDR20260324001` 기아챔피언스 체크카드(3.44%), `kj-CDR20200421001` 멍이냥이카드(0.91%), `kj-CDR20240710002` 에듀플러스카드(2.25%), `lotte-C15817-A15817` LIKIT all 기본교통 체크카드(0.2%), `lotte-C12667-A12667` LIKIT all 체크카드(0.2%), `lotte-C12807-A12807` LIKIT all 체크플러스 카드(0.2%), `lotte-P13383-A13383` LOCA PLATINUM 할인형(0.5%), `lotte-P11198-A11198` 개인택시 운송사업자 롯데카드(5.0%), `lotte-P14724-A14724` 디지로카 Monaco(5.0%), `lotte-C00284-A00284` 롯데 포인트플러스 체크카드(5.0%), `lotte-C00284-B10455` 롯데 포인트플러스 체크카드 은련 (UPI)(5.0%), `lotte-P00646-B00294` 롯데교통카드(0.2%), `lotte-P15648-A15648` 롯데멤버스 카드(2.67%), `lotte-P00646-A00646` 롯데카드(0.2%), `lotte-P00276-A00276` 롯데포인트 플러스 카드(5.0%), `lotte-P02387-A02387` 쌍용자동차 AUTO 롯데카드(5.0%), `lotte-P14744-A14744` 어디로든 그린카드 X LOCA(1.54%), `lotte-P13984-A13984` 카카오뱅크 롯데 터치카드(5.0%), `busan-0600000115` 2030 언택트 체크카드(2.22%), `busan-0600000015` BNK 프렌즈 신용카드(1.0%), `busan-0600000557` REX2_대한항공마일리지형(개인)(2.86%), `busan-0600000019` SK OIL&LPG카드(1.43%), `busan-0600000020` ZipL 신용카드(3.33%), `busan-0600000103` ZipL 체크카드(2.5%), `busan-0600000128` 국민행복체크카드(1.34%), `busan-0600000062` 국민행복카드(1.72%), `busan-0600000010` 딩딩 신용카드(3.0%), `busan-0600000124` 부산 동백전 체크카드(1.0%), `busan-0600000025` 부산체육사랑카드(2.5%), `busan-0600000504` 빵빵체크카드(2.0%), `busan-0600000116` 어디로든 그린체크카드(2.35%), `busan-0600000114` 오늘은e 체크카드(1.2%), `busan-0600000024` 팟(pod) 카드(3.77%), `samsung-aap1671` American Express Blue(4.01%), `samsung-aap1889` G마켓 삼성카드(2.67%), `samsung-aap1830` K-패스 삼성카드(2.0%), `samsung-aap1780` SFC THE iD. PLATINUM (포인트)(3.33%), `samsung-aap1778` SFC THE iD. TITANIUM (포인트)(1.5%), `samsung-aap1683` SSG.COM 삼성카드(2.71%), `samsung-aap1779` THE iD. PLATINUM (포인트)(3.33%), `samsung-aap1777` THE iD. TITANIUM (포인트)(1.5%), `samsung-aap1812` W컨셉 삼성카드(3.71%), `samsung-aap1666` taptap DIGITAL(2.73%), `samsung-aap1668` taptap SHOPPING(2.97%), `samsung-abp1689` 국민행복 삼성체크카드 V2(1.33%), `samsung-aap1688` 국민행복 삼성카드 V2(1.3%), `samsung-aap1785` 네이버웹툰 삼성 iD 카드(1.67%), `samsung-aap1907` 넥센타이어 삼성카드(1.67%), `samsung-aap1896` 롯데홈쇼핑 삼성카드(4.17%), `samsung-aap1742` 모니모카드(5.85%), `samsung-aap1918` 모니모페이카드(1.67%), `samsung-aap1728` 삼성 SFC iD ALL 카드(1.54%), `samsung-aap1732` 삼성 SFC iD ON 카드(3.58%), `samsung-aap1727` 삼성 iD ALL 카드(1.54%), `samsung-aap1731` 삼성 iD ON 카드(3.58%), `samsung-aap1837` 삼성 iD ONE 카드(0.9%), `samsung-aap1856` 삼성 iD STATION 카드 (GS칼텍스)(3.53%), `samsung-aap1724` 삼성 모바일플러스카드(5.36%), `samsung-aap1737` 삼성 햇살론카드(1.7%), `samsung-aap1713` 삼성카드 더블포인트(2.45%), `samsung-aap1694` 신세계 Art & Science 삼성카드(2.4%), `samsung-aap1741` 신세계 아울렛 BENEFIT 삼성카드(4.94%), `samsung-aap1801` 에버랜드 삼성카드(2.37%), `samsung-aap1819` 이마트신세계 삼성카드(2.22%), `samsung-aap1602` 트레이더스신세계 삼성카드(3.75%), `suhyup-905` RealReal 1.0(0.4%), `suhyup-924-11` 강진사랑체크카드(1.0%), `suhyup-924-14` 고성사랑체크카드(1.0%), `suhyup-239` 국민행복카드 (신용)(4.44%), `suhyup-139` 국민행복카드 (체크)(2.24%), `suhyup-924-4` 남해화폐화전체크카드(1.0%), `suhyup-924-7` 보령사랑체크카드(1.0%), `suhyup-924-8` 서산사랑체크카드(1.0%), `suhyup-924-10` 서천사랑체크카드(1.0%), `suhyup-924-1` 섬섬여수페이체크카드(1.0%), `suhyup-924-2` 완도사랑체크카드(1.0%), `suhyup-924-3` 울릉사랑체크카드(1.0%), `suhyup-924-13` 전남의수도플랫폼무안사랑체크카드(1.0%), `suhyup-924-12` 정남진장흥사랑체크카드(1.0%), `suhyup-924-5` 진도아리랑체크카드(1.0%), `suhyup-924-6` 태안사랑체크카드(1.0%), `suhyup-924-9` 해남사랑체크카드(1.0%), `suhyup-910` 樂SEA(락시)(3.82%), `shinhan-202505230001` GS ALL 신한카드(3.33%), `shinhan-202508080001` KT 으랏차차 신한카드(1.2%), `shinhan-202506090001` LG전자 The 구독케어 신한카드(2.17%), `shinhan-202603110003` Mercedes-Benz Avantgarde 신한카드(4.09%), `shinhan-202506240002` New T 우주 신한카드(3.66%), `shinhan-202606100001` SKT T&Life 신한카드(1.25%), `shinhan-202607020001` SK브로드밴드 신한카드(2.17%), `shinhan-202608270001` SOL LINK 신한카드 Point Plan 체크(1.25%), `shinhan-202605190001` SOL 메이트 신한카드 SOL Plan 체크(0.5%), `shinhan-202508180004` SOL메이트 신한카드 SOL Plan(1.25%), `shinhan-202606010002` SOL메이트 신한카드 SOL Plan+(1.25%), `shinhan-202606100002` Toss One 신한카드(2.87%), `shinhan-202509150002` 교원 교육 신한카드(2.17%), `shinhan-202001160004` 교직원복지 신한카드 LOVE(3.33%), `shinhan-202406240001` 네스프레소 신한카드(2.65%), `shinhan-202506190002` 넥센타이어 신한카드(2.17%), `shinhan-202506240001` 배민 신한카드 밥친구(2.5%), `shinhan-202509150001` 세라젬 신한카드(2.17%), `shinhan-202511240001` 스카이라이프 신한카드(2.17%), `shinhan-202507310001` 신한라이프 THE PRIDE PLUS 신한카드(3.85%), `shinhan-202604090001` 신한카드 ECO Plan(4.0%), `shinhan-202607130002` 신한카드 Hi-Point Plan(1.0%), `shinhan-202607130001` 신한카드 Hi-Point Plan+(1.0%), `shinhan-201509030001` 신한카드 Mr.Life(2.86%), `shinhan-202309260002` 신한카드 Pick E 체크 캐릭터형(오수)(3.33%), `shinhan-202309260001` 신한카드 Pick I 체크 캐릭터형(맹구)(3.33%), `shinhan-202508180003` 신한카드 SOL Plan(1.25%), `shinhan-202606010001` 신한카드 SOL Plan+(1.25%), `shinhan-201605310001` 신한카드 Shopping(2.59%), `shinhan-202508290001` 신한카드 Simple Platinum# Splendor Plus(2.0%), `shinhan-201707170003` 신한카드 The ACE BLUE LABEL(4.35%), `shinhan-202501200001` 신한카드 The BEST-XO(2.72%), `shinhan-202603060001` 신한카드 The CLASSIC Air(1.0%), `shinhan-202101270001` 신한카드 국민행복(2.0%), `shinhan-202101270002` 신한카드 국민행복 체크(0.98%), `shinhan-202507090001` 신한카드 처음 체크(0.83%), `shinhan-202501150002` 알리익스프레스 신한카드(3.33%), `shinhan-202504150002` 여댕냥 PET 신한카드 Point Plan 체크(1.25%), `shinhan-202512040001` 이마트 신한카드(2.5%), `shinhan-202503040002` 전통시장사랑 체크 신한카드(1.43%), `shinhan-202608030001` 지그재그 신한카드(3.66%), `shinhan-202606090001` 카카오뱅크 착붙 신한카드(3.85%), `shinhan-202103120002` 탑마트 보너스포인트 Plus 신한카드(3.0%), `shinhan-202103120001` 탑마트 보너스포인트 신한카드(3.0%), `shinhan-202103120003` 탑마트 보너스포인트 신한카드 체크(1.0%), `shinhan-202510220001` 하이마트 신한카드(1.5%), `cu-4` CUbig PAY(1.72%), `cu-3` CUbig SIMPLE (일반형)(1.67%), `cu-1060` 세로움 체크카드(2.0%), `cu-credit-3` 신한카드 Simple+(0.7%), `cu-1140` 신협 밥 체크카드(2.59%), `cu-credit-5` 신협-신한카드 Love Platinum#(5.0%), `cu-credit-1` 신협-신한카드 Shopping(3.33%), `cu-1000` 장보고(1.0%), `woori-104156` KREAM Platinum 우리카드(3.0%), `woori-102861` U&I우리카드(체크)+(0.75%), `woori-500049` the OPUS blue(2.5%), `woori-103500` the OPUS silver(1.67%), `woori-500007` the OPUS silver Biz(1.0%), `woori-104140` 국민연금증 우리카드(1.25%), `woori-104153` 우리카드 UniMile(3.0%), `woori-102717` 카드의정석 I&U+(0.7%), `woori-103116` 카드의정석 LCK 우리체크(0.2%), `woori-103686` 카드의정석 TEN(1.11%), `woori-103755` 카드의정석2 7CORE(0.74%), `woori-500058` 카드의정석2 DAILY(0.8%), `woori-500055` 카드의정석2 EVERYDAY CHECK(1.67%), `woori-103496` 카드의정석2 ExK 체크(2.22%), `woori-500045` 카드의정석2 ROUTINE(1.23%), `woori-104151` 카드의정석2 SHOPPER(2.82%), `woori-102492` 카드의정석2 SHOPPING+(2.31%), `woori-500103` 카드의정석2 SPIKE(1.54%), `woori-500104` 카드의정석2 SPIKE CHECK(1.4%), `woori-500053` 카드의정석2 T-WON 체크(0.83%), `woori-500001` 카드의정석2 원더라이프(2.5%), `woori-500002` 카드의정석2 원더라이프 CHECK(0.5%), `woori-102482` 카드의정석2 칼퇴 CHECK(1.67%), `post-650110242401` 우체국 LUCK-KEY 체크카드(기본형)(비교통)(MASTER)(1.67%), `post-myallday` 우체국 MY ALL DAY 체크카드(MASTER)(0.91%), `post-mytype-t` 우체국 MY-TYPE 체크카드_T(VISA)(4.74%), `post-650103500101` 우체국 多Dream 체크카드(MASTER)(1.67%), `post-660109442101` 우체국 개이득 체크카드(교통)(VISA)(3.33%), `post-allpass` 우체국 건설올패스 전자카드(비교통)(2.71%), `post-650103900101` 우체국 드림플러스 아시아나 체크카드(MASTER)(1.25%), `post-anywhere-plus` 우체국 어디서나plus 체크카드(비교통)(VISA)(1.89%), `post-660110350801` 우체국 어디서나plus 하이브리드카드(VISA)(1.89%), `jb-credit-8` 1st Link On(0.69%), `jb-credit-10` 1st TRIPLE PLATINUM(1.5%), `jb-credit-11` 1st(레드)(2.0%), `jb-credit-12` 1st플래티늄(1.2%), `jb-credit-3` 4TRACK 신용카드(1.5%), `jb-credit-6` JB 골든에이지(3.41%), `jb-credit-7` SK OIL n LPG(1.43%), `hana-10120` CLUB Primus Skypass 카드(1.67%), `hana-18641` HERO 체크카드(1.67%), `hana-17503` JADE Classic(3.33%), `hana-11306` L.PAY 하나 체크카드(3.33%), `hana-19159` MOVING카드 ALLDAY모드(2.0%), `hana-13824` MULTI Any 체크카드(0.6%), `hana-18901` ONE PICK PLAY 하나 체크카드(0.33%), `hana-18899` ONE PICK STYLE 하나 체크카드(0.33%), `hana-19521` PBA 하나 체크카드(0.83%), `hana-13799` Young Hana+ 체크카드(0.95%), `hana-17307` 건설올패스 MULTI Any 체크카드(1.0%), `hana-12802` 국민 행복 카드(2.5%), `hana-12796` 국민행복 체크카드(1.0%), `hana-9525` 그린 카드(2.0%), `hana-18054` 달달 하나 체크카드(0.62%), `hana-17056` 대전사랑 1Q 체크카드(1.67%), `hana-14410` 밀리언달러 하나카드(1.67%), `hana-15431` 스포츠꿈나무 특기장려금 1Q 체크카드(1.67%), `hana-16773` 에너지 더블 카드(3.08%), `hana-17583` 원더 K리그 축덕카드(2.0%), `hana-18601` 원더 소상공인시장진흥공단(2.0%), `hana-15860` 원더카드 2.0 FREE(3.0%), `hana-16948` 원더카드 2.0 FREE+(2.0%), `hana-16950` 원더카드 2.0 HAPPY+(2.0%), `hana-18242` 카카오페이 트래블로그 체크카드(1.0%), `hana-16640` 트래블로그 신용카드(3.0%), `hana-18908` 트래블로그+(플러스) 신용카드(3.0%), `hana-17601` 하나 주거래 생활 체크카드(0.62%), `hana-4228` 하나멤버스 1Q 체크카드(1.67%), `hana-2635` 해피포인트 하나 체크카드(1.82%), `hyundai-nolhc` NOL 카드(3.33%), `hyundai-phhc` 국민행복 현대카드(0.83%), `hyundai-nxnx` 넥슨 현대카드 Edition2(4.23%), `hyundai-zkoe2` 케이뱅크-현대카드Z Play(1.07%), `hyundai-zkfe2` 케이뱅크-현대카드Z family Edition2(1.07%), `hyundai-zkwe2` 케이뱅크-현대카드Z work Edition2(1.07%), `hyundai-msce2` 현대카드M-경차전용카드 Edition2(0.75%), `hyundai-zwk` 현대카드Z everyday(1.07%), `hyundai-zfe2` 현대카드Z family Edition2(1.07%), `hyundai-zoe2` 현대카드Z play(1.07%), `hyundai-zwe2` 현대카드Z work Edition2(1.07%), `mg-105023` 시장愛 온 체크카드(3.75%), `mg-104064` 라이프핏 체크카드(4.17%), `mg-15272` MG+ Blue 하나카드(5.0%), `mg-15486` MG+ W 하나카드(2.22%), `mg-15822` MG+ 트래블로그 하나카드(0.91%), `woori-500102` THE SHOPPER(3.75%), `woori-500106` 카드의정석2 PAY(2.71%), `lotte-P11024-A11024` 올마이쇼핑 카드 (해외)(2.5%), `woori-102486` 카드의정석 Dear, Traveler(5.0%), `shinhan-201910140001` 신한카드 D-day(4.17%), `hyundai-nexon-unlimited` 넥슨 현대카드 UNLIMITED(3.0%)

## 이 차이를 어떻게 다루나

- 커밋된 `terms-plans.json.gz`는 **마지막 전체 재생성 때의 코드·정리본 결과**입니다. 그 뒤 변환기 코드가 바뀌고(#725 통합 한도 근거 규칙, #731·#732·#733 계산 수정) 정리본도 늘어서, 지금 코드로 다시 만들면 위 숫자만큼 달라집니다.
- 그래서 전체 재생성은 **지금 안전하지 않습니다**: 근거가 부족하다고 변환기가 건너뛰는 카드의 기존 계획까지 지워져 화면 피킹률이 사라집니다(위 '피킹률이 사라지는 카드').
- 대신 영향받은 카드만 `terms-plans.json.gz`에서 패치로 바꾸고, 이 리포트로 차이와 사유를 남깁니다. 재생성 차이가 커졌다면 PR 본문에 이 리포트를 붙입니다.
- 재생성을 다시 안전하게 하려면 정리본이 통합 한도를 `sharedTiers`·`sharedCap`으로 적어 주어야 합니다(현재 1,409개 통합 한도 줄 중 7줄만 있음). 그 뒤에는 이 리포트의 '빠짐'이 줄어듭니다.
