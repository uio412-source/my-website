// 카드·페이 이용내역 → 월 소비 업종 비중 (카드 계산기 '월 조합'에 채움)
// 파일 읽기는 lib/sheet-read.ts. 여기는 순수 함수만 두어 node 검사(scripts/statement-import.test.mjs)로 확인합니다.
//  1) 머리줄 찾기: 카드사·페이 앱마다 열 이름이 달라 흔한 표기를 모두 보고 점수가 가장 높은 줄을 고릅니다.
//     못 찾으면 사용자가 날짜·가맹점·금액 열을 직접 고릅니다(화면).
//  2) 줄 읽기: 취소·환불은 같은 금액 결제와 지우고, 연회비·이자·수수료·송금·충전·카드대금은 소비에서 뺍니다.
//  3) 맞추기: 카드 내역에 '카카오페이·토스페이먼츠'처럼 결제대행사만 찍힌 줄은 같은 날(±2일)·같은 금액의
//     페이 내역 가맹점으로 바꾸고, 맞춘 페이 내역은 두 번 세지 않습니다.
//  4) 분류: 가맹점 이름(→ 카드사 업종 칸)으로 계산기의 9개 업종에 넣습니다.
import {CATEGORIES, type CategoryMix, type SpendCategory} from './spend-engine';

export type Field = 'date' | 'merchant' | 'amount' | 'out' | 'in' | 'cancel' | 'type' | 'overseas' | 'currency' | 'category' | 'approval' | 'balance' | 'install';
export type ColumnMap = Partial<Record<Field, number>>;
export type SourceKind = 'card' | 'pay' | 'bank';

/** 열 이름 표기(띄어쓰기·괄호를 뺀 뒤 비교). 앞에 있을수록 우선. */
const HEADERS: Record<Field, RegExp[]> = {
  date: [/^(이용|사용|거래|승인|매출|결제)(일자|일시|일|날짜)$/, /^(이용|거래|승인)일자?시간?$/, /^(일자|날짜|일시|거래시간|date)$/i, /(이용|거래|승인|사용)일/],
  merchant: [/^(이용|사용)?(하신)?가맹점(명|정보)?$/, /^(이용|사용)(처|하신곳)$/, /^(가맹점|상호|상점|결제처|거래처)(명|이름)?$/, /^(거래)?내용$|^적요$|^(사용|이용)내역$|^상세내역$|^받는분$|^내역$/, /가맹점|상호|사용처|이용처|거래처/],
  amount: [/^(이용|승인|매출|사용)(금액|원금)(\(?원\)?)?$/, /^(거래|결제)금액(\(?원\)?)?$/, /^(원화)?(환산)?(이용)?금액(\(?원\)?)?$/, /^금액$/, /^청구(금액|원금)$/, /(이용|승인|결제|거래)금액/],
  out: [/^(출금|지출)(액|금액)?(\(?원\)?)?$/, /찾으신금액/],
  in: [/^(입금|수입)(액|금액)?(\(?원\)?)?$/, /맡기신금액/],
  cancel: [/^취소(여부|상태|구분)?$/, /^(승인|매출)(구분|상태)$/, /^(거래)?상태$/],
  type: [/^(거래)?(구분|유형|종류)$/, /^(결제|이용)(구분|유형)$/],
  overseas: [/^(국내\/?해외|해외(여부|구분)?|국내외(구분)?)$/],
  currency: [/^(통화|통화코드|결제통화|현지통화)$/],
  category: [/^(가맹점)?업종(명)?$/, /^(카테고리|분류|소비분류)$/],
  approval: [/^승인번호$/],
  balance: [/잔액$/],
  install: [/^(할부|할부개월|할부기간|이용구분|결제방법)$/, /할부/],
};

const norm = (s: string) => s.replace(/[\s_·.]/g, '').replace(/[[\]]/g, '').toLowerCase();

function headerScore(row: string[]) {
  const map: ColumnMap = {};
  const used = new Set<number>();
  let score = 0;
  // 중요한 칸부터 고르고, 한 열은 한 칸에만 씁니다.
  for (const field of ['date', 'amount', 'out', 'in', 'merchant', 'type', 'cancel', 'overseas', 'currency', 'category', 'approval', 'balance', 'install'] as Field[]) {
    let best = -1, rank = 99;
    row.forEach((cell, c) => {
      if (used.has(c) || !cell || cell.length > 24) return;
      const n = norm(cell);
      if (/잔액|수수료|포인트|적립|할인금액|결제예정|청구예정|결제일$|입금예정/.test(n) && field !== 'balance') return;
      const k = HEADERS[field].findIndex(rx => rx.test(n));
      if (k >= 0 && k < rank) { rank = k; best = c; }
    });
    if (best >= 0) { map[field] = best; used.add(best); score += field === 'date' || field === 'merchant' ? 3 : field === 'amount' || field === 'out' ? 3 : 1; }
  }
  return {map, score};
}

export type Detected = {header: number; map: ColumnMap; ok: boolean};

/** 머리줄 찾기 — 위 40줄 중 날짜·금액·가맹점이 모두 있는 줄 */
export function detectColumns(rows: string[][]): Detected {
  let best: Detected = {header: -1, map: {}, ok: false};
  let bestScore = 0;
  rows.slice(0, 40).forEach((row, i) => {
    const {map, score} = headerScore(row);
    const ok = map.date != null && map.merchant != null && (map.amount != null || map.out != null);
    if ((ok && !best.ok) || (ok === best.ok && score > bestScore)) { best = {header: i, map, ok}; bestScore = score; }
  });
  return best;
}

// ---------- 값 읽기 ----------
export function parseAmount(raw: string | undefined): number | null {
  if (raw == null) return null;
  let s = String(raw).trim();
  if (!s) return null;
  let neg = false;
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
  s = s.replace(/[₩원,\s]|KRW/gi, '');
  if (/^[-−–]/.test(s)) { neg = !neg; s = s.slice(1); }
  if (/-$/.test(s)) { neg = !neg; s = s.slice(0, -1); }
  if (s.startsWith('+')) s = s.slice(1);
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return neg ? -n : n;
}

const pad = (n: number) => String(n).padStart(2, '0');
/** 'YYYY-MM-DD' — 엑셀 날짜 값·2026.11.03·20261103·26/11/03·11/03(올해)·'2026년 11월 3일' */
export function parseDate(raw: string | undefined, today = new Date()): string | null {
  if (raw == null) return null;
  const s = String(raw).trim();
  if (!s) return null;
  if (/^\d{5}(\.\d+)?$/.test(s)) {
    const serial = Number(s);
    if (serial > 30000 && serial < 80000) {
      const d = new Date(Math.round((serial - 25569) * 86400000));
      return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
    }
  }
  let y: number, m: number, d: number;
  let r = /^(\d{4})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})/.exec(s);
  if (r) [y, m, d] = [Number(r[1]), Number(r[2]), Number(r[3])];
  else if ((r = /^(\d{4})(\d{2})(\d{2})(?:\d{4,6})?$/.exec(s))) [y, m, d] = [Number(r[1]), Number(r[2]), Number(r[3])];
  else if ((r = /^(\d{2})[-./](\d{1,2})[-./](\d{1,2})(?!\d)/.exec(s))) [y, m, d] = [2000 + Number(r[1]), Number(r[2]), Number(r[3])];
  else if ((r = /^(\d{1,2})\s*[-./월]\s*(\d{1,2})일?(?:\s|$)/.exec(s))) {
    m = Number(r[1]); d = Number(r[2]);
    // 연도 없는 날짜는 오늘 이후가 되지 않게(지난 결제만 있으므로) 올해 또는 작년
    y = today.getFullYear();
    if (m * 100 + d > (today.getMonth() + 1) * 100 + today.getDate() + 1) y -= 1;
  } else return null;
  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 2000 || y > 2100) return null;
  return `${y}-${pad(m)}-${pad(d)}`;
}

// ---------- 거르기 ----------
/** 결제대행사·간편결제 이름(카드 내역에 실제 가맹점 대신 찍힘) */
const GATEWAY = /카카오\s*페이|kakao\s*pay|네이버\s*페이|네이버파이낸셜|naver\s*pay|npay|토스\s*페이(먼츠)?|토스페이먼츠|비바리퍼블리카|toss\s*pay|tosspayments|페이코|payco|nhn\s*페이코|kg\s*이니시스|이니시스|inicis|nhn\s*kcp|한국사이버결제|나이스\s*페이(먼츠)?|nicepay|다날|danal|kicc|한국정보통신|스마일\s*페이|ssg\s*pay|쓱페이|삼성\s*페이|애플\s*페이|apple\s*pay|google\s*pay|구글\s*페이|페이팔|paypal|엘페이|l\.?pay|페이북|isp/i;
const CORP = /\(주\)|㈜|주식회사|\(유\)|유한회사|co\.?,?\s*ltd\.?|inc\.?|corp\.?/gi;

export function cleanMerchant(s: string) {
  return s.replace(CORP, ' ').replace(/\s+/g, ' ').trim();
}
/** '카카오페이'·'(주)카카오페이'·'토스페이먼츠'처럼 대행사 이름만 있는 줄 */
export function isGatewayOnly(merchant: string) {
  const rest = cleanMerchant(merchant).replace(new RegExp(GATEWAY.source, 'gi'), '').replace(/[\s_\-:*/().]|결제|간편|온라인|주문/g, '');
  return GATEWAY.test(merchant) && rest.length <= 1;
}
/** '카카오페이_스타벅스' → '스타벅스' */
export function stripGateway(merchant: string) {
  const stripped = cleanMerchant(merchant).replace(new RegExp(`^(${GATEWAY.source})[\\s_\\-:*/]*`, 'i'), '').replace(new RegExp(`[\\s_\\-:*/(]*(${GATEWAY.source})\\)?$`, 'i'), '').trim();
  return stripped || cleanMerchant(merchant);
}

/** 소비가 아닌 줄(카드) */
const NOT_SPEND = /연회비|이자|수수료|현금\s*서비스|단기\s*카드\s*대출|장기\s*카드\s*대출|카드론|리볼빙|결제\s*대금|선결제|즉시\s*결제|연체|분할\s*납부|포인트\s*(사용|차감|결제)|캐시백|할인\s*금액|청구\s*할인|소계|합계|총\s*(이용|결제|청구)/;
/** 페이·통장에서 소비가 아닌 거래 유형 */
const NOT_SPEND_TYPE = /충전|송금|이체|입금|환불|취소|출금|인출|atm|환전|이자|적금|예금|투자|증권|보험금|급여|대출|상환|선물\s*받|받기|보내기|정산|용돈|모으기|저금/i;
/** 통장에서 카드 대금 빠져나감(카드 내역과 겹침) */
const CARD_BILL = /(신한|삼성|현대|국민|kb|롯데|하나|우리|비씨|bc|nh|농협|씨티|시티|ibk|기업|수협|광주|전북|제주|카카오뱅크|케이뱅크)\s*카드(\s*(대금|결제|자동|출금))?$|카드\s*(대금|값)|카드\s*결제\s*대금/i;
const CANCEL = /취소|환불|반품|매입\s*취소|부분\s*취소/;

export type Tx = {
  date: string; merchant: string; amount: number; category: SpendCategory;
  source: SourceKind; file: string; via?: string; matched?: boolean; rawCategory?: string; overseas?: boolean;
};
export type Dropped = {reason: 'cancel' | 'refund' | 'fee' | 'transfer' | 'cardbill' | 'income' | 'invalid' | 'matched'; date?: string; merchant: string; amount: number; file: string};
export type ParsedFile = {file: string; source: SourceKind; txs: Tx[]; dropped: Dropped[]; header: number; map: ColumnMap};

/** 파일 종류: 이름·열 모양으로 카드 / 페이(카카오페이·네이버페이·토스페이·페이코) / 통장(토스뱅크 등) */
export function guessSource(file: string, rows: string[][], d: Detected): SourceKind {
  const name = file.toLowerCase();
  if (/카카오\s*페이|kakaopay|네이버\s*페이|naverpay|npay|페이코|payco|토스\s*페이|tosspay/.test(name)) return 'pay';
  if (/토스|toss|은행|bank|뱅크|통장|입출금/.test(name)) return 'bank';
  if (/카드|card/.test(name)) return 'card';
  const top = rows.slice(0, Math.max(0, d.header) + 1).flat().join(' ');
  if (/카카오\s*페이|네이버\s*페이|페이코|토스\s*페이/.test(top)) return 'pay';
  if (/은행|뱅크|입출금|통장/.test(top) || (d.map.balance != null && (d.map.out != null || d.map.in != null))) return 'bank';
  if (d.map.balance != null) return 'pay';
  return 'card';
}

export function parseRows(file: string, rows: string[][], d: Detected, source = guessSource(file, rows, d), today = new Date()): ParsedFile {
  const m = d.map;
  const txs: Tx[] = [], dropped: Dropped[] = [], cancels: {date: string; merchant: string; amount: number}[] = [];
  const cell = (row: string[], f: Field) => (m[f] != null ? row[m[f]!] ?? '' : '').trim();
  const signedColumn = (() => {
    // 부호 있는 금액 칸(토스 '거래 금액' -33,000)인지: 페이·통장에서 음수가 보이면 음수가 나간 돈
    if (source === 'card' || m.amount == null) return false;
    return rows.slice(d.header + 1, d.header + 300).some(r => (parseAmount(r[m.amount!]) ?? 0) < 0);
  })();
  for (const row of rows.slice(d.header + 1)) {
    const date = parseDate(cell(row, 'date'), today);
    const merchantRaw = cell(row, 'merchant');
    const type = cell(row, 'type'), cancelText = cell(row, 'cancel'), install = cell(row, 'install');
    let amount: number | null;
    if (m.out != null || m.in != null) {
      const out = parseAmount(cell(row, 'out')) ?? 0, inn = parseAmount(cell(row, 'in')) ?? 0;
      amount = out ? Math.abs(out) : inn ? -Math.abs(inn) : (m.amount != null ? parseAmount(cell(row, 'amount')) : null);
    } else amount = parseAmount(cell(row, 'amount'));
    if (!date || amount == null || amount === 0) {
      if (merchantRaw || amount) dropped.push({reason: 'invalid', merchant: merchantRaw || row.filter(Boolean).join(' ').slice(0, 30), amount: amount ?? 0, file});
      continue;
    }
    const merchant = cleanMerchant(merchantRaw || type || '이름 없음');
    const label = `${merchantRaw} ${type} ${cell(row, 'category')}`;
    // 페이·통장: 나간 돈만 소비
    if (source !== 'card') {
      const spent = signedColumn ? -amount : amount;
      if (spent <= 0 && !CANCEL.test(type)) { dropped.push({reason: 'income', date, merchant, amount: Math.abs(amount), file}); continue; }
      if (CANCEL.test(type) || CANCEL.test(cancelText)) { cancels.push({date, merchant, amount: Math.abs(amount)}); dropped.push({reason: 'refund', date, merchant, amount: Math.abs(amount), file}); continue; }
      if (CARD_BILL.test(merchantRaw) || CARD_BILL.test(cell(row, 'category')) || /카드\s*대금/.test(row.join(' '))) { dropped.push({reason: 'cardbill', date, merchant, amount: spent, file}); continue; }
      const kind = `${type} ${cancelText}`.trim();
      if (kind && NOT_SPEND_TYPE.test(kind) && !/결제|구매|페이|체크|카드|승인/.test(kind)) { dropped.push({reason: 'transfer', date, merchant, amount: spent, file}); continue; }
      if (NOT_SPEND.test(merchantRaw)) { dropped.push({reason: 'fee', date, merchant, amount: spent, file}); continue; }
      amount = spent;
    } else {
      if (amount < 0 || CANCEL.test(cancelText) || CANCEL.test(type) || /^(y|yes|o|취소)$/i.test(cancelText)) {
        cancels.push({date, merchant, amount: Math.abs(amount)});
        dropped.push({reason: 'refund', date, merchant, amount: Math.abs(amount), file});
        continue;
      }
      if (NOT_SPEND.test(merchantRaw) || (/^(이자|수수료|연회비)/.test(install))) { dropped.push({reason: 'fee', date, merchant, amount, file}); continue; }
    }
    const currency = cell(row, 'currency').toUpperCase();
    const overseas = /해외|외국/.test(cell(row, 'overseas')) || (!!currency && !/^(KRW|원|₩|)$/.test(currency));
    const rawCategory = cell(row, 'category') || undefined;
    txs.push({date, merchant, amount, source, file, overseas, rawCategory, category: classify(merchant, {rawCategory, overseas, label})});
  }
  // 취소: 같은 가맹점·같은 금액 결제 하나를 지웁니다(없으면 같은 금액·60일 안).
  for (const c of cancels) {
    let i = txs.findIndex(t => t.amount === c.amount && sameMerchant(t.merchant, c.merchant) && t.date <= c.date);
    if (i < 0) i = txs.findIndex(t => t.amount === c.amount && Math.abs(days(t.date, c.date)) <= 60);
    if (i >= 0) {
      const [t] = txs.splice(i, 1);
      dropped.push({reason: 'cancel', date: t.date, merchant: t.merchant, amount: t.amount, file});
    }
  }
  return {file, source, txs, dropped, header: d.header, map: m};
}

const key = (s: string) => stripGateway(s).replace(/[^0-9a-z가-힣]/gi, '').toLowerCase();
const sameMerchant = (a: string, b: string) => { const x = key(a), y = key(b); return !!x && !!y && (x === y || x.includes(y) || y.includes(x)); };
const days = (a: string, b: string) => (Date.parse(a) - Date.parse(b)) / 86400000;

// ---------- 분류 ----------
// 순서가 중요합니다(카카오T는 교통, 배달앱은 외식, GS25는 편의점·GS칼텍스는 주유).
const RULES: [SpendCategory, RegExp][] = [
  ['giftcard', /상품권|기프트\s*카드|컬쳐랜드|컬처랜드|해피머니|북앤라이프|문화상품권|도서문화|모바일팝|기프티쇼|선불\s*충전|머니\s*충전|캐시\s*충전|쿠팡캐시|스마일캐시|ssg\s*머니|페이\s*머니\s*충전|google\s*play\s*gift/i],
  ['fuel', /주유|오일뱅크|칼텍스|gs\s*caltex|sk\s*에너지|sk에너지|s-?oil|에쓰오일|에스오일|알뜰\s*주유|lpg|충전소|전기차\s*충전|ev\s*충전|차지비|에버온|슈퍼차저|supercharger/i],
  ['transit', /티머니|t-?money|캐시비|레일플러스|후불\s*교통|교통\s*카드|버스|지하철|도시철도|메트로|코레일|korail|ktx|srt|에스알|공항철도|택시|카카오\s*t\b|카카오t|카카오모빌리티|우티|uber|타다|아이엠택시|i\.m|고속버스|시외버스|버스타고|티머니\s*go/i],
  ['telecom', /sk\s*텔레콤|skt|에스케이텔레콤|(^|[^a-z])kt([^a-z]|$)|케이티|lg\s*u\+|lgu\+|엘지유플러스|유플러스|헬로모바일|알뜰폰|세븐모바일|sk\s*브로드밴드|스카이라이프|통신\s*요금|휴대폰\s*요금|넷플릭스|netflix|유튜브|youtube|디즈니|disney|웨이브|wavve|티빙|tving|왓챠|watcha|쿠팡\s*플레이|멜론|melon|지니\s*뮤직|flo\b|스포티파이|spotify|애플\s*뮤직|apple\.com\/bill|itunes|밀리의\s*서재|리디|ridi|윌라|네이버\s*플러스|와우\s*멤버십|스마일\s*클럽|정기\s*결제|구독|chatgpt|openai/i],
  ['online', /온라인|닷컴|이마트몰|ssg\.?com|쓱닷컴|롯데\s*on|현대\s*h\s*mall/i],
  ['food', /배달의\s*민족|배민|우아한형제들|요기요|위대한상상|쿠팡\s*이츠|땡겨요|스타벅스|starbucks|투썸|이디야|ediya|메가\s*(커피|mgc)|메가엠지씨|컴포즈|빽다방|폴바셋|커피빈|할리스|탐앤탐스|파스쿠찌|엔제리너스|블루보틀|카페|커피|coffee|cafe|베이커리|파리바게|뚜레쥬르|던킨|배스킨|맥도날드|mcdonald|버거킹|burger|롯데리아|kfc|맘스터치|서브웨이|subway|도미노|피자|pizza|치킨|bbq|bhc|교촌|굽네|푸라닭|식당|한식|중식|일식|양식|분식|김밥|국밥|고기|갈비|삼겹|족발|보쌈|횟집|초밥|스시|라멘|우동|냉면|칼국수|짬뽕|반점|포차|주점|호프|이자카야|아웃백|빕스|vips|애슐리|본죽|떡볶이|샐러디|베트남|쌀국수|음식|푸드|food|레스토랑|restaurant|다이닝|bistro/i],
  ['mart', /이마트|e-?mart|롯데마트|홈플러스|코스트코|costco|트레이더스|하나로\s*마트|농협\s*하나로|메가마트|노브랜드|더\s*프레시|gs\s*수퍼|롯데슈퍼|킴스클럽|탑마트|식자재|마트|mart|슈퍼|편의점|gs25|지에스25|(^|[^a-z])cu([^a-z]|$)|씨유|세븐일레븐|7-?eleven|코리아세븐|이마트24|emart24|미니스톱|다이소|daiso|올리브영|olive\s*young|롭스|랄라블라|시장/i],
  ['online', /쿠팡|coupang|네이버|naver|스마트스토어|11번가|십일번가|g마켓|지마켓|gmarket|옥션|auction|ssg\.?com|에스에스지닷컴|위메프|티몬|인터파크|컬리|kurly|무신사|musinsa|29cm|지그재그|에이블리|오늘의집|버킷플레이스|알리\s*익스프레스|aliexpress|테무|temu|아마존|amazon|롯데\s*on|롯데온|hmall|gs\s*shop|gs샵|cj\s*온스타일|홈앤쇼핑|공영홈쇼핑|sk\s*스토아|하프클럽|w\s*컨셉|번개장터|중고나라|선물하기|토스\s*쇼핑|앱스토어|app\s*store|google\s*play|구글\s*플레이|온라인|인터넷|\.com|\.co\.kr|쇼핑몰|몰$|shop|store|스토어/i],
];
/** 카드사 업종 칸 → 계산기 업종 */
const RAW_RULES: [SpendCategory, RegExp][] = [
  ['overseas', /해외/],
  ['giftcard', /상품권|선불/],
  ['fuel', /주유|충전소|lpg/i],
  ['transit', /교통|택시|철도|버스|지하철/],
  ['telecom', /통신|정기결제|디지털\s*콘텐츠|구독|방송/],
  ['food', /음식|휴게|제과|커피|카페|주점|요식|외식|한식|중식|일식|양식|패스트푸드|베이커리/],
  ['mart', /할인점|대형마트|마트|슈퍼|편의점|생활\s*잡화|잡화|화장품|드럭/],
  ['online', /인터넷|온라인|통신\s*판매|전자\s*상거래|오픈마켓|쇼핑몰|pg|결제\s*대행|간편결제/i],
];

export function classify(merchant: string, opt: {rawCategory?: string; overseas?: boolean; label?: string} = {}): SpendCategory {
  if (opt.overseas) return 'overseas';
  const name = stripGateway(merchant);
  for (const [cat, rx] of RULES) if (rx.test(name)) return cat;
  if (opt.rawCategory) for (const [cat, rx] of RAW_RULES) if (rx.test(opt.rawCategory)) return cat;
  // 대행사 이름만 남은 결제는 온라인·앱 결제로 봅니다.
  if (GATEWAY.test(merchant)) return 'online';
  return 'other';
}

// ---------- 여러 파일 합치기 · 페이 맞추기 ----------
export type Merged = {txs: Tx[]; dropped: Dropped[]; matchedPay: number};

export function mergeFiles(files: ParsedFile[]): Merged {
  const cards = files.filter(f => f.source === 'card').flatMap(f => f.txs.map(t => ({...t})));
  const others = files.filter(f => f.source !== 'card').flatMap(f => f.txs.map(t => ({...t})));
  const dropped = files.flatMap(f => f.dropped);
  let matchedPay = 0;
  const kept: Tx[] = [];
  // 페이·통장 결제 하나마다 같은 금액·±2일 카드 줄을 찾습니다. 대행사 이름만 있는 카드 줄을 먼저 씁니다.
  const order = [...others].sort((a, b) => a.date.localeCompare(b.date));
  for (const p of order) {
    const candidates = cards.filter(c => !c.matched && c.amount === p.amount && Math.abs(days(c.date, p.date)) <= 2);
    const pick = candidates.find(c => isGatewayOnly(c.merchant) || GATEWAY.test(c.merchant)) ?? candidates.find(c => sameMerchant(c.merchant, p.merchant));
    if (pick) {
      matchedPay++;
      pick.matched = true;
      if (isGatewayOnly(pick.merchant) || GATEWAY.test(pick.merchant)) {
        pick.via = stripGateway(pick.merchant) === cleanMerchant(pick.merchant) ? cleanMerchant(pick.merchant) : pick.merchant;
        pick.merchant = p.merchant;
        pick.category = pick.overseas ? 'overseas' : classify(p.merchant, {rawCategory: p.rawCategory});
      }
      dropped.push({reason: 'matched', date: p.date, merchant: p.merchant, amount: p.amount, file: p.file});
    } else kept.push(p);
  }
  // 같은 파일을 두 번 올렸을 때 같은 줄이 겹치지 않게(날짜·가맹점·금액·파일 종류가 모두 같고 다른 파일)
  const seen = new Map<string, string>();
  const txs: Tx[] = [];
  for (const t of [...cards, ...kept].sort((a, b) => a.date.localeCompare(b.date))) {
    const k = `${t.source}|${t.date}|${key(t.merchant)}|${t.amount}`;
    const prev = seen.get(k);
    if (prev && prev !== t.file) continue;
    seen.set(k, t.file);
    txs.push(t);
  }
  return {txs, dropped, matchedPay};
}

// ---------- 요약 ----------
export type Summary = {
  count: number; total: number; monthly: number; from: string; to: string; days: number;
  byCategory: Record<SpendCategory, number>; shares: CategoryMix;
  months: {month: string; total: number}[];
  merchants: {key: string; name: string; category: SpendCategory; total: number; count: number}[];
};

export const merchantKey = (name: string) => key(name) || name;

export function summarize(txs: Tx[], overrides: Record<string, SpendCategory> = {}): Summary | null {
  if (!txs.length) return null;
  const byCategory = Object.fromEntries(CATEGORIES.map(c => [c.id, 0])) as Record<SpendCategory, number>;
  const months = new Map<string, number>();
  const merchants = new Map<string, Summary['merchants'][number]>();
  let total = 0, from = txs[0].date, to = txs[0].date;
  for (const t of txs) {
    const k = merchantKey(t.merchant);
    const cat = overrides[k] ?? t.category;
    byCategory[cat] += t.amount;
    total += t.amount;
    if (t.date < from) from = t.date;
    if (t.date > to) to = t.date;
    months.set(t.date.slice(0, 7), (months.get(t.date.slice(0, 7)) ?? 0) + t.amount);
    const row = merchants.get(k) ?? {key: k, name: t.merchant, category: cat, total: 0, count: 0};
    row.total += t.amount; row.count++; row.category = cat;
    merchants.set(k, row);
  }
  // 한 달 평균: 첫 결제일~마지막 결제일 기간으로 나눕니다(한 달보다 짧으면 한 달로 봄).
  const span = Math.max(28, days(to, from) + 1);
  const monthly = total * 30.44 / span;
  return {
    count: txs.length, total, monthly, from, to, days: Math.round(days(to, from) + 1), byCategory, shares: toShares(byCategory, total),
    months: [...months].sort().map(([month, v]) => ({month, total: v})),
    merchants: [...merchants.values()].sort((a, b) => b.total - a.total),
  };
}

/** 업종 금액 → 정수 % (합계 100, 큰 나머지 순으로 반올림) */
export function toShares(byCategory: Record<SpendCategory, number>, total: number): CategoryMix {
  const raw = CATEGORIES.map(c => ({id: c.id, v: total > 0 ? byCategory[c.id] / total * 100 : 0}));
  const out = Object.fromEntries(raw.map(r => [r.id, Math.floor(r.v)])) as CategoryMix;
  let left = 100 - raw.reduce((n, r) => n + Math.floor(r.v), 0);
  for (const r of [...raw].sort((a, b) => (b.v % 1) - (a.v % 1))) { if (left <= 0 || total <= 0) break; out[r.id]++; left--; }
  return out;
}

/** 시트가 여러 개면 머리줄을 찾은 시트 중 줄이 가장 많은 것 */
export function pickSheet<T extends {rows: string[][]}>(sheets: T[]): {sheet: T; detected: Detected} | null {
  let best: {sheet: T; detected: Detected} | null = null;
  for (const sheet of sheets) {
    const detected = detectColumns(sheet.rows);
    if (!best || (detected.ok && !best.detected.ok) || (detected.ok === best.detected.ok && sheet.rows.length - detected.header > best.sheet.rows.length - best.detected.header)) best = {sheet, detected};
  }
  return best;
}
