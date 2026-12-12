// 명세서 올리기(lib/sheet-read.ts · lib/statement-import.ts) 검사.
// 가짜 명세서 파일은 scripts/fixtures/statements/make.py 로 만듭니다(실제 개인 내역 아님).
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createJiti} from 'jiti';

const jiti = createJiti(import.meta.url, {moduleCache: false});
const R = await jiti.import('../lib/sheet-read.ts');
const S = await jiti.import('../lib/statement-import.ts');
const dir = new URL('./fixtures/statements/', import.meta.url);
const TODAY = new Date('2026-12-12T12:00:00+09:00');

async function load(name, password) {
  const sheets = await R.readSheets(readFileSync(new URL(name, dir)), password);
  const {sheet, detected} = S.pickSheet(sheets);
  return S.parseRows(name, sheet.rows, detected, undefined, TODAY);
}
const brief = p => p.txs.map(t => `${t.date} ${t.merchant} ${t.amount} ${t.category}`);

test('xlsx: 제목 줄 아래 머리줄, 엑셀 날짜 값, 취소·연회비 빼기', async () => {
  const p = await load('card-a.xlsx');
  assert.equal(p.source, 'card');
  assert.deepEqual(brief(p).slice(0, 3), ['2026-10-02 스타벅스 역삼점 6300 food', '2026-10-05 GS칼텍스 강남주유소 70000 fuel', '2026-10-07 카카오페이 12000 online']);
  assert.ok(!p.txs.some(t => t.merchant.startsWith('쿠팡')), '취소된 결제는 원래 결제와 함께 빠짐');
  assert.ok(p.dropped.some(d => d.reason === 'fee' && d.merchant === '연회비'));
  assert.equal(p.txs.find(t => t.merchant === '컬쳐랜드').category, 'giftcard');
});

test('예전 xls(BIFF8): 해외 통화 칸, CONTINUE로 끊긴 공유 문자열', async () => {
  const sheets = await R.readSheets(readFileSync(new URL('card-b.xls', dir)));
  assert.equal(sheets.length, 2);
  assert.deepEqual(sheets[1].rows.at(-1), ['가맹점0599호 서울특별시 강남구 테헤란로 599길', '898.5']);
  const p = await load('card-b.xls');
  assert.deepEqual(brief(p), ['2026-11-01 AMAZON.COM 35120 overseas', '2026-11-02 티머니 버스 1500 transit', '2026-11-03 메가커피 선릉점 2000 food', '2026-11-05 넷플릭스 17000 telecom']);
});

test('HTML 표 .xls: 음수 승인취소와 원래 결제를 지움, &amp; 풀기', async () => {
  const p = await load('card-c.xls');
  assert.deepEqual(brief(p), ['2026-11-10 CU 역삼점 3200 mart', '2026-11-15 카카오페이 8900 online']);
  assert.ok(p.dropped.some(d => d.reason === 'cancel' && d.merchant === '올리브영 & 강남'));
});

test('CSV(EUC-KR): 따옴표 속 쉼표, 20261120 날짜', async () => {
  const p = await load('card-d.csv');
  assert.deepEqual(brief(p), ['2026-11-20 현대오일뱅크 (셀프) 60000 fuel', '2026-11-21 교촌치킨 역삼 21000 food', '2026-11-22 코레일 KTX 59800 transit']);
});

test('암호 걸린 카카오페이 xlsx: 암호 요청 · 틀린 암호 · 맞으면 결제만', async () => {
  await assert.rejects(R.readSheets(readFileSync(new URL('kakaopay-19900101.xlsx', dir))), e => e.code === 'password');
  await assert.rejects(R.readSheets(readFileSync(new URL('kakaopay-19900101.xlsx', dir)), '19900102'), e => e.code === 'wrong-password');
  const p = await load('kakaopay-19900101.xlsx', '19900101');
  assert.equal(p.source, 'pay');
  assert.deepEqual(p.txs.map(t => t.merchant), ['올리브영 온라인몰', '이디야커피', 'GS25 선릉점']);
  assert.ok(p.dropped.some(d => d.reason === 'transfer' && d.merchant === '홍길동'), '송금은 소비가 아님');
  assert.ok(p.dropped.some(d => d.reason === 'income'), '충전(들어온 돈)은 소비가 아님');
});

test('토스(부호 있는 금액): 카드대금·이체·급여 빼기', async () => {
  const p = await load('toss.xlsx');
  assert.equal(p.source, 'bank');
  assert.deepEqual(brief(p), ['2026-11-08 무신사 33000 online', '2026-11-13 버거킹 강남 9800 food']);
  assert.deepEqual(p.dropped.map(d => d.reason).sort(), ['cardbill', 'income', 'transfer']);
});

test('페이 맞추기: 카드의 카카오페이·토스페이먼츠 줄을 실제 가맹점으로, 두 번 세지 않음', async () => {
  const files = [];
  for (const [f, pw] of [['card-a.xlsx'], ['card-b.xls'], ['card-c.xls'], ['card-d.csv'], ['kakaopay-19900101.xlsx', '19900101'], ['toss.xlsx']]) files.push(await load(f, pw));
  const m = S.mergeFiles(files);
  assert.equal(m.matchedPay, 3);
  const olive = m.txs.find(t => t.merchant === '올리브영 온라인몰');
  assert.equal(olive.via, '카카오페이');
  assert.equal(olive.category, 'online');
  assert.equal(m.txs.find(t => t.merchant === '무신사').via, '토스페이먼츠');
  assert.equal(m.txs.filter(t => t.merchant === 'GS25 선릉점').length, 1);
  assert.ok(!m.txs.some(t => /카카오페이|토스페이먼츠/.test(t.merchant)), '대행사 이름만 남은 줄 없음');
  const s = S.summarize(m.txs);
  assert.equal(s.count, 20);
  assert.equal(s.total, 590520);
  assert.equal(Object.values(s.shares).reduce((a, b) => a + b, 0), 100);
  assert.equal(Math.round(s.monthly), Math.round(590520 * 30.44 / 59));
  // 같은 파일을 두 번 올려도 겹치지 않음
  const twice = S.mergeFiles([files[0], {...files[0], file: 'card-a (1).xlsx', txs: files[0].txs.map(t => ({...t, file: 'card-a (1).xlsx'}))}]);
  assert.equal(twice.txs.length, files[0].txs.length);
});

test('가맹점 분류 고치기는 요약에 바로 반영', async () => {
  const p = await load('card-d.csv');
  const s = S.summarize(p.txs, {[S.merchantKey('코레일 KTX')]: 'other'});
  assert.equal(s.byCategory.transit, 0);
  assert.equal(s.byCategory.other, 59800);
});

test('날짜·금액 표기', () => {
  for (const [raw, want] of [['2026.11.03', '2026-11-03'], ['2026-11-03 13:00:01', '2026-11-03'], ['20261103', '2026-11-03'], ['26/11/03', '2026-11-03'],
    ['2026년 11월 3일', '2026-11-03'], ['46329', '2026-11-03'], ['11/03', '2026-11-03'], ['12/30', '2025-12-30'], ['', null], ['합계', null]]) {
    assert.equal(S.parseDate(raw, TODAY), want, raw);
  }
  for (const [raw, want] of [['1,234', 1234], ['-1,234원', -1234], ['(5,000)', -5000], ['₩ 12,000', 12000], ['24.99', 24.99], ['1,000-', -1000], ['', null], ['N', null]]) {
    assert.equal(S.parseAmount(raw), want, raw);
  }
});

test('업종 분류: 순서(카카오T 교통, 배달앱 외식, GS25 편의점, GS칼텍스 주유, KTX는 통신 아님)', () => {
  const c = n => S.classify(n);
  assert.equal(c('카카오T 일반택시'), 'transit');
  assert.equal(c('우아한형제들(배달의민족)'), 'food');
  assert.equal(c('GS25 역삼점'), 'mart');
  assert.equal(c('GS칼텍스 셀프'), 'fuel');
  assert.equal(c('코레일 KTX'), 'transit');
  assert.equal(c('케이티 통신요금'), 'telecom');
  assert.equal(c('카카오페이_스타벅스'), 'food');
  assert.equal(c('네이버파이낸셜(주)'), 'online');
  assert.equal(c('동네세탁소'), 'other');
  assert.equal(S.classify('동네세탁소', {rawCategory: '일반음식점'}), 'food');
  assert.equal(S.classify('스타벅스', {overseas: true}), 'overseas');
  assert.ok(S.isGatewayOnly('(주)카카오페이'));
  assert.ok(!S.isGatewayOnly('카카오페이_스타벅스'));
  assert.equal(S.stripGateway('카카오페이_스타벅스'), '스타벅스');
});

test('머리줄이 없으면 ok=false (화면에서 열을 직접 고름)', () => {
  const d = S.detectColumns([['2026-11-01', '어딘가', '1,000'], ['2026-11-02', '다른곳', '2,000']]);
  assert.equal(d.ok, false);
  const p = S.parseRows('x.csv', [['', '', ''], ['2026-11-01', '스타벅스', '1,000']], {header: 0, map: {date: 0, merchant: 1, amount: 2}, ok: true}, 'card', TODAY);
  assert.deepEqual(brief(p), ['2026-11-01 스타벅스 1000 food']);
});

test('입출금 칸이 따로 있는 통장', () => {
  const rows = [['거래일자', '적요', '출금액', '입금액', '잔액'], ['2026.11.01', '체크 스타벅스', '4,500', '', '95,500'], ['2026.11.02', '이자', '', '12', '95,512'], ['2026.11.03', '삼성카드', '300,000', '', '0']];
  const d = S.detectColumns(rows);
  assert.ok(d.ok);
  const p = S.parseRows('통장.csv', rows, d, undefined, TODAY);
  assert.deepEqual(brief(p), ['2026-11-01 체크 스타벅스 4500 food']);
});

test('PDF는 안내', async () => {
  await assert.rejects(R.readSheets(new TextEncoder().encode('%PDF-1.7 ...')), e => e.code === 'unsupported');
});
