// 명세서 파일 읽기 — 브라우저 안에서만 읽고 서버로 보내지 않습니다. 외부 라이브러리 없이:
//  · xlsx(zip + XML)            · 예전 xls(BIFF8, 복합 문서)
//  · 엑셀인 척하는 HTML 표(.xls)  · CSV/TSV(UTF-8·UTF-16·EUC-KR)
//  · 암호 걸린 xlsx(Agile 암호화 — 카카오페이 거래내역서처럼 생년월일 암호)
// 결과는 시트마다 문자열 2차원 배열입니다. 숫자 칸은 원래 숫자를 문자열로 둡니다(날짜 일련번호 포함).

export type Sheet = {name: string; rows: string[][]};

export class SheetError extends Error {
  /** password: 암호가 필요함(또는 틀림) */
  constructor(message: string, readonly code: 'password' | 'wrong-password' | 'unsupported' | 'empty' | 'broken') {
    super(message);
  }
}

const td = (label: string, fatal = false) => new TextDecoder(label, {fatal});

export async function readSheets(input: ArrayBuffer | Uint8Array, password?: string): Promise<Sheet[]> {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (bytes.length < 4) throw new SheetError('빈 파일이에요.', 'empty');
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return readXlsx(bytes);
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0) {
    const cfb = readCfb(bytes);
    if (cfb.has('EncryptionInfo') && cfb.has('EncryptedPackage')) {
      if (!password) throw new SheetError('암호가 걸린 파일이에요.', 'password');
      return readXlsx(await decryptAgile(cfb.get('EncryptionInfo')!, cfb.get('EncryptedPackage')!, password));
    }
    const book = cfb.get('Workbook') ?? cfb.get('Book');
    if (!book) throw new SheetError('엑셀 파일 안에서 표를 찾지 못했어요.', 'broken');
    if (cfb.has('Book') && !cfb.has('Workbook')) throw new SheetError('아주 오래된 엑셀(95) 형식이에요. 엑셀에서 xlsx로 다시 저장해 올려 주세요.', 'unsupported');
    return readBiff(book);
  }
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    throw new SheetError('PDF는 아직 못 읽어요. 카드사·페이 앱에서 엑셀(xlsx·xls)이나 CSV로 받아 올려 주세요.', 'unsupported');
  }
  const text = decodeText(bytes);
  if (/^\s*(<!doctype|<html|<\?xml|<table|<meta|<head|<body)/i.test(text) || /<table[\s>]/i.test(text.slice(0, 20000))) {
    const sheets = readHtmlTables(text);
    if (sheets.length) return sheets;
  }
  return [{name: 'CSV', rows: readDelimited(text)}];
}

// ---------- 글자 ----------
export function decodeText(bytes: Uint8Array) {
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) return td('utf-8').decode(bytes.subarray(3));
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return td('utf-16le').decode(bytes.subarray(2));
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return td('utf-16be').decode(bytes.subarray(2));
  try { return td('utf-8', true).decode(bytes); } catch { /* 국내 카드사 CSV는 대부분 EUC-KR(CP949) */ }
  return td('euc-kr').decode(bytes);
}

const ENT: Record<string, string> = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' '};
export function decodeEntities(s: string) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m;
    }
    return ENT[e.toLowerCase()] ?? m;
  });
}

// ---------- CSV / TSV ----------
export function readDelimited(text: string): string[][] {
  const sample = text.slice(0, 5000);
  const count = (ch: string) => sample.split('\n').slice(0, 20).reduce((n, line) => n + line.split(ch).length - 1, 0);
  const delim = [',', '\t', ';', '|'].map(ch => [ch, count(ch)] as const).sort((a, b) => b[1] - a[1])[0][0];
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"' && cell.trim() === '') { quoted = true; cell = ''; continue; }
    if (ch === delim) { row.push(cell); cell = ''; continue; }
    if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
      continue;
    }
    cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.map(r => r.map(c => c.trim())).filter(r => r.some(Boolean));
}

// ---------- HTML 표 (.xls로 저장된 웹 페이지) ----------
export function readHtmlTables(html: string): Sheet[] {
  const clean = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, '');
  const sheets: Sheet[] = [];
  const tables = clean.match(/<table[\s\S]*?<\/table>/gi) ?? [];
  tables.forEach((table, t) => {
    const rows: string[][] = [];
    for (const tr of table.match(/<tr[\s\S]*?(?=<tr[\s>]|<\/table>)/gi) ?? []) {
      const cells: string[] = [];
      for (const m of tr.matchAll(/<t([dh])([^>]*)>([\s\S]*?)(?=<t[dh][\s>]|<\/tr>|$)/gi)) {
        const text = decodeEntities(m[3].replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
        const span = Number(/colspan\s*=\s*["']?(\d+)/i.exec(m[2])?.[1] ?? 1);
        cells.push(text);
        for (let k = 1; k < Math.min(span, 30); k++) cells.push('');
      }
      if (cells.some(Boolean)) rows.push(cells);
    }
    if (rows.length) sheets.push({name: `표 ${t + 1}`, rows});
  });
  return sheets;
}

// ---------- ZIP ----------
const u16 = (b: Uint8Array, o: number) => b[o] | (b[o + 1] << 8);
const u32 = (b: Uint8Array, o: number) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function unzip(bytes: Uint8Array): Promise<Map<string, () => Promise<Uint8Array>>> {
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (u32(bytes, i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new SheetError('압축이 깨진 엑셀 파일이에요.', 'broken');
  const count = u16(bytes, eocd + 10);
  let p = u32(bytes, eocd + 16);
  const files = new Map<string, () => Promise<Uint8Array>>();
  for (let i = 0; i < count && u32(bytes, p) === 0x02014b50; i++) {
    const method = u16(bytes, p + 10), size = u32(bytes, p + 20);
    const nameLen = u16(bytes, p + 28), extraLen = u16(bytes, p + 30), commentLen = u16(bytes, p + 32);
    const local = u32(bytes, p + 42);
    const name = td('utf-8').decode(bytes.subarray(p + 46, p + 46 + nameLen)).replace(/\\/g, '/').replace(/^\//, '');
    p += 46 + nameLen + extraLen + commentLen;
    const start = local + 30 + u16(bytes, local + 26) + u16(bytes, local + 28);
    const data = bytes.subarray(start, start + size);
    files.set(name, async () => method === 0 ? data : method === 8 ? inflateRaw(data) : Promise.reject(new SheetError('지원하지 않는 압축 방식이에요.', 'unsupported')));
  }
  return files;
}

// ---------- XLSX ----------
const attr = (tag: string, name: string) => new RegExp(`\\s${name}\\s*=\\s*"([^"]*)"`).exec(tag)?.[1] ?? new RegExp(`\\s${name}\\s*=\\s*'([^']*)'`).exec(tag)?.[1];
/** <t> 안의 글자만(읽는 법 <rPh>는 빼고) */
const runText = (xml: string) => decodeEntities((xml.replace(/<rPh[\s\S]*?<\/rPh>/g, '').match(/<t(?:\s[^>]*)?>[\s\S]*?<\/t>/g) ?? []).map(t => t.replace(/^<t[^>]*>|<\/t>$/g, '')).join(''));

const colIndex = (ref: string) => {
  const letters = /^[A-Z]+/.exec(ref)?.[0] ?? '';
  let n = 0;
  for (const ch of letters) n = n * 26 + ch.charCodeAt(0) - 64;
  return n - 1;
};

async function readXlsx(bytes: Uint8Array): Promise<Sheet[]> {
  const zip = await unzip(bytes);
  const text = async (name: string) => { const f = zip.get(name); return f ? td('utf-8').decode(await f()) : ''; };
  if (!zip.has('xl/workbook.xml')) throw new SheetError('엑셀 파일 안에서 표를 찾지 못했어요.', 'broken');
  const shared = (await text('xl/sharedStrings.xml')).match(/<si>[\s\S]*?<\/si>/g)?.map(runText) ?? [];
  const book = await text('xl/workbook.xml');
  const rels = await text('xl/_rels/workbook.xml.rels');
  const target = new Map<string, string>();
  for (const rel of rels.match(/<Relationship\s[^>]*>/g) ?? []) {
    const id = attr(rel, 'Id'), t = attr(rel, 'Target');
    if (id && t) target.set(id, t.startsWith('/') ? t.slice(1) : `xl/${t}`.replace(/xl\/\.\.\//, ''));
  }
  const sheets: Sheet[] = [];
  for (const tag of book.match(/<sheet\s[^>]*>/g) ?? []) {
    const rid = attr(tag, 'r:id') ?? attr(tag, 'id');
    const path = rid ? target.get(rid) : undefined;
    if (!path || !zip.has(path)) continue;
    const xml = await text(path);
    const rows: string[][] = [];
    for (const rm of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      const r = Number(attr(rm[1], 'r') ?? rows.length + 1) - 1;
      const row: string[] = [];
      let next = 0;
      for (const cm of (rm[2] ?? '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const ref = attr(cm[1], 'r');
        const c = ref ? colIndex(ref) : next;
        next = c + 1;
        const type = attr(cm[1], 't'), body = cm[2] ?? '';
        const v = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1];
        let value = '';
        if (type === 's') value = shared[Number(v)] ?? '';
        else if (type === 'inlineStr') value = runText(body);
        else if (type === 'b') value = v === '1' ? 'TRUE' : 'FALSE';
        else if (v != null) value = decodeEntities(v);
        row[c] = value.trim();
      }
      if (r >= 0 && r < 200000) rows[r] = Array.from(row, x => x ?? '');
    }
    sheets.push({name: decodeEntities(attr(tag, 'name') ?? `시트 ${sheets.length + 1}`), rows: Array.from(rows, x => x ?? []).filter(x => x.some(Boolean))});
  }
  return sheets;
}

// ---------- 복합 문서(CFB): 예전 xls와 암호 걸린 xlsx의 껍데기 ----------
export function readCfb(b: Uint8Array): Map<string, Uint8Array> {
  const sectorSize = 1 << u16(b, 30), miniSize = 1 << u16(b, 32);
  const sector = (n: number) => b.subarray(512 + n * sectorSize, 512 + (n + 1) * sectorSize);
  const difat: number[] = [];
  for (let i = 0; i < 109; i++) difat.push(u32(b, 76 + i * 4));
  let d = u32(b, 68);
  for (let guard = 0; d < 0xfffffffa && guard < 10000; guard++) {
    const s = sector(d);
    for (let i = 0; i < sectorSize / 4 - 1; i++) difat.push(u32(s, i * 4));
    d = u32(s, sectorSize - 4);
  }
  const fat: number[] = [];
  for (const f of difat) {
    if (f >= 0xfffffffa) continue;
    const s = sector(f);
    for (let i = 0; i < sectorSize / 4; i++) fat.push(u32(s, i * 4));
  }
  const chain = (start: number, table: number[]) => {
    const out: number[] = [];
    for (let n = start; n < 0xfffffffa && out.length <= table.length; n = table[n]) out.push(n);
    return out;
  };
  const read = (start: number) => {
    const ids = chain(start, fat);
    const out = new Uint8Array(ids.length * sectorSize);
    ids.forEach((id, i) => out.set(sector(id), i * sectorSize));
    return out;
  };
  const dir = read(u32(b, 48));
  const mini = (() => {
    const start = u32(b, 60);
    if (start >= 0xfffffffa) return [] as number[];
    const raw = read(start), table: number[] = [];
    for (let i = 0; i < raw.length / 4; i++) table.push(u32(raw, i * 4));
    return table;
  })();
  const cutoff = u32(b, 56);
  let miniStream = new Uint8Array(0);
  const streams = new Map<string, Uint8Array>();
  for (let i = 0; i < dir.length / 128; i++) {
    const e = dir.subarray(i * 128, (i + 1) * 128);
    const nameLen = u16(e, 64), type = e[66];
    if (!nameLen || (type !== 2 && type !== 5)) continue;
    const name = td('utf-16le').decode(e.subarray(0, Math.max(0, nameLen - 2)));
    const start = u32(e, 116), size = u32(e, 120);
    if (type === 5) { miniStream = start < 0xfffffffa ? read(start).subarray(0, size) : miniStream; continue; }
    if (size < cutoff) {
      const ids = chain(start, mini);
      const out = new Uint8Array(ids.length * miniSize);
      ids.forEach((id, k) => out.set(miniStream.subarray(id * miniSize, (id + 1) * miniSize), k * miniSize));
      streams.set(name, out.subarray(0, size));
    } else streams.set(name, read(start).subarray(0, size));
  }
  return streams;
}

// ---------- 예전 xls(BIFF8) ----------
function rk(v: number) {
  const n = (v & 2) ? (v >> 2) : (() => {
    const buf = new DataView(new ArrayBuffer(8));
    buf.setUint32(4, v & 0xfffffffc, true);
    return buf.getFloat64(0, true);
  })();
  return (v & 1) ? n / 100 : n;
}
const num = (n: number) => Number.isInteger(n) ? String(n) : String(Number(n.toFixed(6)));

export function readBiff(w: Uint8Array): Sheet[] {
  type Rec = {type: number; data: Uint8Array};
  const recs: Rec[] = [];
  for (let p = 0; p + 4 <= w.length;) {
    const type = u16(w, p), len = u16(w, p + 2);
    recs.push({type, data: w.subarray(p + 4, p + 4 + len)});
    p += 4 + len;
  }
  if (recs.some(r => r.type === 0x002f)) throw new SheetError('암호 걸린 예전 xls는 못 읽어요. 엑셀에서 암호를 풀거나 xlsx로 다시 저장해 올려 주세요.', 'unsupported');
  const dv = (d: Uint8Array) => new DataView(d.buffer, d.byteOffset, d.byteLength);
  // 공유 문자열(SST) — CONTINUE로 끊긴 글자는 끊긴 곳에서 1바이트 글꼴 표시를 새로 읽습니다.
  const sst: string[] = [];
  const names: string[] = [];
  for (let i = 0; i < recs.length; i++) {
    if (recs[i].type === 0x0085) {
      const d = recs[i].data, cch = d[6], hi = d[7] & 1;
      names.push(hi ? td('utf-16le').decode(d.subarray(8, 8 + cch * 2)) : td('latin1').decode(d.subarray(8, 8 + cch)));
    }
    if (recs[i].type !== 0x00fc) continue;
    const parts = [recs[i].data];
    for (let j = i + 1; j < recs.length && recs[j].type === 0x003c; j++) parts.push(recs[j].data);
    let part = 0, p = 8;
    const total = u32(parts[0], 4);
    const need = (n: number) => { if (p + n > parts[part].length && part + 1 < parts.length && p >= parts[part].length) { part++; p = 0; } };
    const byte = () => { need(1); return parts[part][p++]; };
    const word = () => { const a = byte(); return a | (byte() << 8); };
    const dword = () => (word() | (word() << 16)) >>> 0;
    const skip = (n: number) => { while (n > 0) { need(1); const k = Math.min(n, parts[part].length - p); p += k; n -= k; if (k === 0) break; } };
    for (let s = 0; s < total && part < parts.length; s++) {
      const cch = word();
      let flags = byte();
      const runs = flags & 8 ? word() : 0, ext = flags & 4 ? dword() : 0;
      let out = '', left = cch;
      while (left > 0) {
        if (p >= parts[part].length) { if (part + 1 >= parts.length) break; part++; p = 0; flags = parts[part][p++]; }
        const hi = flags & 1, avail = Math.floor((parts[part].length - p) / (hi ? 2 : 1)), n = Math.min(left, avail);
        if (n <= 0) { if (part + 1 >= parts.length) break; part++; p = 0; flags = parts[part][p++]; continue; }
        const slice = parts[part].subarray(p, p + n * (hi ? 2 : 1));
        out += hi ? td('utf-16le').decode(slice) : td('latin1').decode(slice);
        p += slice.length; left -= n;
      }
      skip(runs * 4 + ext);
      sst.push(out);
    }
  }
  const xlString = (d: Uint8Array, o: number) => {
    const cch = u16(d, o), hi = d[o + 2] & 1;
    const s = d.subarray(o + 3, o + 3 + cch * (hi ? 2 : 1));
    return hi ? td('utf-16le').decode(s) : td('latin1').decode(s);
  };
  const sheets: Sheet[] = [];
  let rows: string[][] | null = null, depth = 0, pendingFormula: [number, number] | null = null;
  const put = (r: number, c: number, v: string) => { if (!rows || r > 200000 || c > 512) return; (rows[r] ??= [])[c] = v.trim(); };
  for (const {type, data: d} of recs) {
    if (type === 0x0809) { depth++; if (depth === 1 && u16(d, 2) === 0x0010) rows = []; continue; }
    if (type === 0x000a) {
      depth = Math.max(0, depth - 1);
      if (rows) { sheets.push({name: names[sheets.length] ?? `시트 ${sheets.length + 1}`, rows: Array.from(rows, r => Array.from(r ?? [], x => x ?? '')).filter(r => r.some(Boolean))}); rows = null; }
      continue;
    }
    if (!rows || d.length < 6) continue;
    const r = u16(d, 0), c = u16(d, 2);
    switch (type) {
      case 0x00fd: put(r, c, sst[u32(d, 6)] ?? ''); break;
      case 0x0203: put(r, c, num(dv(d).getFloat64(6, true))); break;
      case 0x027e: put(r, c, num(rk(u32(d, 6)))); break;
      case 0x00bd: { const last = u16(d, d.length - 2); for (let k = 0; c + k <= last; k++) put(r, c + k, num(rk(u32(d, 6 + k * 6)))); break; }
      case 0x0204: case 0x00d6: put(r, c, xlString(d, 6)); break;
      case 0x0006:
        if (u16(d, 12) === 0xffff) { if (d[6] === 0) pendingFormula = [r, c]; else if (d[6] === 1) put(r, c, d[8] ? 'TRUE' : 'FALSE'); }
        else put(r, c, num(dv(d).getFloat64(6, true)));
        break;
      case 0x0207: if (pendingFormula) { const [fr, fc] = pendingFormula; pendingFormula = null; const cch = u16(d, 0), hi = d[2] & 1; const s = d.subarray(3, 3 + cch * (hi ? 2 : 1)); (rows[fr] ??= [])[fc] = (hi ? td('utf-16le').decode(s) : td('latin1').decode(s)).trim(); } break;
    }
  }
  return sheets;
}

// ---------- 암호 걸린 xlsx (ECMA-376 Agile) ----------
const b64 = (s: string) => Uint8Array.from(atob(s), ch => ch.charCodeAt(0));
const cat = (...parts: Uint8Array[]) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };
const le32 = (n: number) => new Uint8Array([n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255]);
const HASH: Record<string, string> = {SHA1: 'SHA-1', 'SHA-1': 'SHA-1', SHA256: 'SHA-256', 'SHA-256': 'SHA-256', SHA384: 'SHA-384', 'SHA-384': 'SHA-384', SHA512: 'SHA-512', 'SHA-512': 'SHA-512'};

async function aesCbcRaw(keyBytes: Uint8Array, iv: Uint8Array, data: Uint8Array) {
  // WebCrypto는 PKCS#7 채움을 꼭 확인하므로, 마지막 블록 뒤에 '채움만 든 블록'을 만들어 붙여 원문을 그대로 꺼냅니다.
  const key = await crypto.subtle.importKey('raw', keyBytes as BufferSource, 'AES-CBC', false, ['encrypt', 'decrypt']);
  const last = data.length >= 16 ? data.subarray(data.length - 16) : iv;
  const pad = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-CBC', iv: last as BufferSource}, key, new Uint8Array(0)));
  return new Uint8Array(await crypto.subtle.decrypt({name: 'AES-CBC', iv: iv as BufferSource}, key, cat(data, pad.subarray(0, 16)) as BufferSource));
}

async function decryptAgile(info: Uint8Array, pkg: Uint8Array, password: string): Promise<Uint8Array> {
  const major = u16(info, 0), minor = u16(info, 2);
  if (!(major === 4 && minor === 4)) throw new SheetError('이 암호 방식은 아직 못 읽어요. 파일을 열어 암호를 풀고 다시 저장해 올려 주세요.', 'unsupported');
  const xml = td('utf-8').decode(info.subarray(8));
  const keyData = /<(?:\w+:)?keyData\b[^>]*>/.exec(xml)?.[0] ?? '';
  const enc = /<(?:\w+:)?encryptedKey\b[^>]*>/.exec(xml)?.[0] ?? '';
  const get = (tag: string, name: string) => attr(tag, name) ?? '';
  const hashName = HASH[get(enc, 'hashAlgorithm')] ?? 'SHA-512';
  const digest = async (data: Uint8Array) => new Uint8Array(await crypto.subtle.digest(hashName, data as BufferSource));
  const spin = Number(get(enc, 'spinCount') || 100000);
  const keyBytes = Number(get(enc, 'keyBits') || 256) / 8;
  const block = Number(get(enc, 'blockSize') || 16);
  const salt = b64(get(enc, 'saltValue'));
  const pw = new Uint8Array(password.length * 2);
  for (let i = 0; i < password.length; i++) { const c = password.charCodeAt(i); pw[i * 2] = c & 255; pw[i * 2 + 1] = c >> 8; }
  let h = await digest(cat(salt, pw));
  const buf = new Uint8Array(4 + h.length);
  // 10만 번 되풀이는 WebCrypto를 매번 부르면 수 초가 걸려, SHA-512는 같은 계산을 바로 합니다.
  if (hashName === 'SHA-512') for (let i = 0; i < spin; i++) { buf.set(le32(i), 0); buf.set(h, 4); h = sha512(buf); }
  else for (let i = 0; i < spin; i++) { buf.set(le32(i), 0); buf.set(h, 4); h = await digest(buf); }
  const derive = async (blockKey: number[]) => {
    const k = await digest(cat(h, new Uint8Array(blockKey)));
    const out = new Uint8Array(keyBytes).fill(0x36);
    out.set(k.subarray(0, keyBytes));
    return out;
  };
  const iv0 = salt.subarray(0, block);
  const vIn = await aesCbcRaw(await derive([0xfe, 0xa7, 0xd2, 0x76, 0x3b, 0x4b, 0x9e, 0x79]), iv0, b64(get(enc, 'encryptedVerifierHashInput')));
  const vHash = await aesCbcRaw(await derive([0xd7, 0xaa, 0x0f, 0x6d, 0x30, 0x61, 0x34, 0x4e]), iv0, b64(get(enc, 'encryptedVerifierHashValue')));
  const expect = await digest(vIn.subarray(0, salt.length));
  if (!expect.every((x, i) => x === vHash[i])) throw new SheetError('암호가 맞지 않아요.', 'wrong-password');
  const secret = (await aesCbcRaw(await derive([0x14, 0x6e, 0x0b, 0xe7, 0xab, 0xac, 0xd0, 0xd6]), iv0, b64(get(enc, 'encryptedKeyValue')))).subarray(0, Number(get(keyData, 'keyBits') || 256) / 8);
  const dataSalt = b64(get(keyData, 'saltValue'));
  const dataHash = HASH[get(keyData, 'hashAlgorithm')] ?? hashName;
  const size = u32(pkg, 0) + u32(pkg, 4) * 2 ** 32;
  const out = new Uint8Array(Math.ceil((pkg.length - 8) / 16) * 16);
  for (let seg = 0, off = 8; off < pkg.length; seg++, off += 4096) {
    const iv = new Uint8Array(await crypto.subtle.digest(dataHash, cat(dataSalt, le32(seg)) as BufferSource)).subarray(0, block);
    const chunk = pkg.subarray(off, Math.min(off + 4096, pkg.length));
    const plain = await aesCbcRaw(secret, iv, chunk.subarray(0, chunk.length - (chunk.length % 16)));
    out.set(plain, seg * 4096);
  }
  return out.subarray(0, size);
}

// SHA-512 (짧은 입력용, 32비트 두 개로 64비트를 나눠 계산) — 암호 풀기 되풀이에만 씁니다.
const K512 = (() => {
  const hex = '428a2f98d728ae22 7137449123ef65cd b5c0fbcfec4d3b2f e9b5dba58189dbbc 3956c25bf348b538 59f111f1b605d019 923f82a4af194f9b ab1c5ed5da6d8118 d807aa98a3030242 12835b0145706fbe 243185be4ee4b28c 550c7dc3d5ffb4e2 72be5d74f27b896f 80deb1fe3b1696b1 9bdc06a725c71235 c19bf174cf692694 e49b69c19ef14ad2 efbe4786384f25e3 0fc19dc68b8cd5b5 240ca1cc77ac9c65 2de92c6f592b0275 4a7484aa6ea6e483 5cb0a9dcbd41fbd4 76f988da831153b5 983e5152ee66dfab a831c66d2db43210 b00327c898fb213f bf597fc7beef0ee4 c6e00bf33da88fc2 d5a79147930aa725 06ca6351e003826f 142929670a0e6e70 27b70a8546d22ffc 2e1b21385c26c926 4d2c6dfc5ac42aed 53380d139d95b3df 650a73548baf63de 766a0abb3c77b2a8 81c2c92e47edaee6 92722c851482353b a2bfe8a14cf10364 a81a664bbc423001 c24b8b70d0f89791 c76c51a30654be30 d192e819d6ef5218 d69906245565a910 f40e35855771202a 106aa07032bbd1b8 19a4c116b8d2d0c8 1e376c085141ab53 2748774cdf8eeb99 34b0bcb5e19b48a8 391c0cb3c5c95a63 4ed8aa4ae3418acb 5b9cca4f7763e373 682e6ff3d6b2b8a3 748f82ee5defb2fc 78a5636f43172f60 84c87814a1f0ab72 8cc702081a6439ec 90befffa23631e28 a4506cebde82bde9 bef9a3f7b2c67915 c67178f2e372532b ca273eceea26619c d186b8c721c0c207 eada7dd6cde0eb1e f57d4f7fee6ed178 06f067aa72176fba 0a637dc5a2c898a6 113f9804bef90dae 1b710b35131c471b 28db77f523047d84 32caab7b40c72493 3c9ebe0a15c9bebc 431d67c49c100d4c 4cc5d4becb3e42b6 597f299cfc657e2a 5fcb6fab3ad6faec 6c44198c4a475817';
  const out = new Uint32Array(160);
  hex.split(' ').forEach((h, i) => { out[i * 2] = parseInt(h.slice(0, 8), 16); out[i * 2 + 1] = parseInt(h.slice(8), 16); });
  return out;
})();
const H512 = [0x6a09e667, 0xf3bcc908, 0xbb67ae85, 0x84caa73b, 0x3c6ef372, 0xfe94f82b, 0xa54ff53a, 0x5f1d36f1, 0x510e527f, 0xade682d1, 0x9b05688c, 0x2b3e6c1f, 0x1f83d9ab, 0xfb41bd6b, 0x5be0cd19, 0x137e2179];
const W512 = new Uint32Array(160);

export function sha512(msg: Uint8Array): Uint8Array {
  const len = msg.length, blocks = Math.ceil((len + 17) / 128);
  const m = new Uint8Array(blocks * 128);
  m.set(msg); m[len] = 0x80;
  const bits = len * 8;
  m[m.length - 4] = (bits >>> 24) & 255; m[m.length - 3] = (bits >>> 16) & 255; m[m.length - 2] = (bits >>> 8) & 255; m[m.length - 1] = bits & 255;
  m[m.length - 5] = Math.floor(bits / 2 ** 32) & 255;
  const h = Uint32Array.from(H512), w = W512;
  for (let b = 0; b < blocks; b++) {
    for (let i = 0; i < 32; i++) { const o = b * 128 + i * 4; w[i] = (m[o] << 24 | m[o + 1] << 16 | m[o + 2] << 8 | m[o + 3]) >>> 0; }
    for (let i = 32; i < 160; i += 2) {
      let xh = w[i - 30], xl = w[i - 29];
      const s0h = ((xh >>> 1) | (xl << 31)) ^ ((xh >>> 8) | (xl << 24)) ^ (xh >>> 7);
      const s0l = ((xl >>> 1) | (xh << 31)) ^ ((xl >>> 8) | (xh << 24)) ^ ((xl >>> 7) | (xh << 25));
      xh = w[i - 4]; xl = w[i - 3];
      const s1h = ((xh >>> 19) | (xl << 13)) ^ ((xl >>> 29) | (xh << 3)) ^ (xh >>> 6);
      const s1l = ((xl >>> 19) | (xh << 13)) ^ ((xh >>> 29) | (xl << 3)) ^ ((xl >>> 6) | (xh << 26));
      let lo = (s0l >>> 0) + (s1l >>> 0) + w[i - 13] + w[i - 31];
      const hi = s0h + s1h + w[i - 14] + w[i - 32] + Math.floor(lo / 2 ** 32);
      w[i] = hi >>> 0; w[i + 1] = lo >>> 0;
    }
    let [ah, al, bh, bl, ch, cl, dh, dl, eh, el, fh, fl, gh, gl, hh, hl] = h;
    for (let i = 0; i < 160; i += 2) {
      const S1h = ((eh >>> 14) | (el << 18)) ^ ((eh >>> 18) | (el << 14)) ^ ((el >>> 9) | (eh << 23));
      const S1l = ((el >>> 14) | (eh << 18)) ^ ((el >>> 18) | (eh << 14)) ^ ((eh >>> 9) | (el << 23));
      const chh = (eh & fh) ^ (~eh & gh), chl = (el & fl) ^ (~el & gl);
      let t1l = (hl >>> 0) + (S1l >>> 0) + (chl >>> 0) + K512[i + 1] + w[i + 1];
      const t1h = hh + S1h + chh + K512[i] + w[i] + Math.floor(t1l / 2 ** 32);
      t1l >>>= 0;
      const S0h = ((ah >>> 28) | (al << 4)) ^ ((al >>> 2) | (ah << 30)) ^ ((al >>> 7) | (ah << 25));
      const S0l = ((al >>> 28) | (ah << 4)) ^ ((ah >>> 2) | (al << 30)) ^ ((ah >>> 7) | (al << 25));
      const mjh = (ah & bh) ^ (ah & ch) ^ (bh & ch), mjl = (al & bl) ^ (al & cl) ^ (bl & cl);
      const t2l = (S0l >>> 0) + (mjl >>> 0);
      const t2h = S0h + mjh + Math.floor(t2l / 2 ** 32);
      hh = gh; hl = gl; gh = fh; gl = fl; fh = eh; fl = el;
      const el2 = (dl >>> 0) + t1l;
      eh = (dh + t1h + Math.floor(el2 / 2 ** 32)) >>> 0; el = el2 >>> 0;
      dh = ch; dl = cl; ch = bh; cl = bl; bh = ah; bl = al;
      const al2 = t1l + (t2l >>> 0);
      ah = (t1h + t2h + Math.floor(al2 / 2 ** 32)) >>> 0; al = al2 >>> 0;
    }
    const add = [ah, al, bh, bl, ch, cl, dh, dl, eh, el, fh, fl, gh, gl, hh, hl];
    for (let i = 0; i < 16; i += 2) {
      const lo = h[i + 1] + (add[i + 1] >>> 0);
      h[i] = (h[i] + (add[i] >>> 0) + Math.floor(lo / 2 ** 32)) >>> 0; h[i + 1] = lo >>> 0;
    }
  }
  const out = new Uint8Array(64);
  for (let i = 0; i < 16; i++) { out[i * 4] = h[i] >>> 24; out[i * 4 + 1] = (h[i] >>> 16) & 255; out[i * 4 + 2] = (h[i] >>> 8) & 255; out[i * 4 + 3] = h[i] & 255; }
  return out;
}
