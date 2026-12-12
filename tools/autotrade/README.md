# 자동매매 실행기 (Mr. Stocks)

Mr. Stocks `자동매매` 페이지에서 내려받은 `autotrade.json`대로 **내 PC에서** 매일 주문을 냅니다.
API 키는 이 PC의 `.env`에만 둡니다. 저장소·웹 페이지·GitHub Actions에 넣지 마세요.

## 준비
1. Python 3.9 이상(추가 패키지 없음).
2. 이 폴더에서 `.env.example`을 `.env`로 복사하고 키를 넣습니다.
   - Binance: API 관리에서 **현물 거래만** 켜고 출금은 끄세요. IP 제한을 걸면 더 안전합니다. `BINANCE_TESTNET=1`이면 테스트넷.
   - 메리츠증권: openapi.imeritz.com에서 계좌별 App Key·Secret 발급. **모의투자 서버가 없어** 키를 넣으면 실계좌입니다.
3. `chmod 600 .env`

## 실행
```bash
python3 run.py --config ~/Downloads/autotrade.json
```
처음엔 항상 이렇게 **모의 실행**으로 주문 목록만 확인하세요(상태 파일을 쓰지 않습니다).

실주문은 세 가지가 모두 있어야 나갑니다.
- 페이지에서 '실주문 허용'을 켜고 다시 내려받은 설정(`"live": true`)
- `--live`
- 실행할 때 셸 환경변수 `AUTOTRADE_LIVE=1` (`.env`에 적으면 무시됩니다)

```bash
AUTOTRADE_LIVE=1 python3 run.py --config ~/Downloads/autotrade.json --live --only crypto
```

시장 시간이 달라 `--only`로 나눠 예약하는 것을 권합니다(한국 시각).
- 코인 `--only crypto`: 아무 때나 하루 한 번
- 국내 `--only kr`: 평일 09:10 무렵
- 미국 `--only us`: 평일 23:40 무렵(서머타임엔 22:40)

macOS 예약(crontab -e) 예:
```
10 9 * * 1-5 cd ~/my-website/tools/autotrade && AUTOTRADE_LIVE=1 /usr/bin/python3 run.py --config ~/autotrade.json --live --only kr >> ~/.mrstocks-autotrade/cron.log 2>&1
```

## 멈추기
`~/.mrstocks-autotrade/STOP` 파일을 만들면 다음 실행부터 주문하지 않습니다(`touch ~/.mrstocks-autotrade/STOP`).

## 기록
- `~/.mrstocks-autotrade/state.json` 오늘 낸 계획·리밸런싱 에피소드
- `~/.mrstocks-autotrade/orders.jsonl` 주문 한 건당 한 줄(성공·실패·사유)

## 규칙 요약
- 매일 모으기 + 줍줍LV 음영 배수(평상시·관심·줍줍)
- 계좌별 주식:현금 목표(기본 70:30): 평상시엔 팔지 않음, 관심 음영에서 준비, 줍줍 음영에서 부족분을 30~90일에 나눠 매수
- 메리츠는 1주 단위로만 사서, 하루 금액이 1주 가격보다 적으면 그날은 건너뜁니다.
- 메리츠가 주문 경고(`warn_cls_code`)를 주면 자동으로 다시 보내지 않고 실패로 남깁니다. 메시지를 보고 직접 판단하세요.

과거 통계와 정해진 규칙으로 주문하는 도구이며 투자 권유가 아닙니다. 손실 책임은 사용자에게 있습니다.

## 개발
```bash
python3 -m unittest -v
```
