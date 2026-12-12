"use client";
// 카드 계산기 '월 조합' — 카드사·페이·통장 이용내역 파일(엑셀·CSV)을 올리면 한 달 소비와 업종 비중을 채웁니다.
// 파일은 이 브라우저 안에서만 읽습니다(서버로 보내지 않음). 읽기는 lib/sheet-read.ts, 거르기·맞추기·분류는 lib/statement-import.ts.
// calc.tsx가 '내역 파일로 채우기'를 눌렀을 때만 import()로 받아 첫 화면을 무겁게 하지 않습니다.
import {useEffect, useMemo, useRef, useState} from 'react';
import {FileSpreadsheet, Lock, Upload, X} from 'lucide-react';
import {readSheets, SheetError} from '@/lib/sheet-read';
import {
  detectColumns, mergeFiles, merchantKey, parseRows, pickSheet, summarize,
  type Detected, type Dropped, type ParsedFile, type SourceKind,
} from '@/lib/statement-import';
import {CATEGORIES, CATEGORY_LABEL, type CategoryMix, type SpendCategory} from '@/lib/spend-engine';
import {won} from '@/lib/mc-text';

const MAX_BYTES = 30 * 1024 * 1024;
const SOURCE_LABEL: Record<SourceKind, string> = {card: '카드', pay: '페이', bank: '통장'};
const DROP_LABEL: Partial<Record<Dropped['reason'], string>> = {
  // 취소는 취소 줄(refund)만 셉니다 — 지운 원래 결제(cancel)까지 세면 같은 취소가 두 번 보입니다.
  refund: '취소·환불', transfer: '송금·충전·이체', income: '입금',
  cardbill: '카드대금 출금', fee: '연회비·이자·수수료', invalid: '날짜·금액 없는 줄',
};

type Entry = {
  id: number; name: string; bytes: ArrayBuffer;
  status: 'reading' | 'password' | 'decrypting' | 'manual' | 'ok' | 'error';
  message?: string;
  rows?: string[][]; detected?: Detected; source?: SourceKind; parsed?: ParsedFile;
};

type Props = {onApply: (total: number, shares: CategoryMix) => void; onReset: () => void};

let seq = 0;
const shortDate = (d: string) => d.slice(2).replace(/-/g, '.');

export default function StatementUpload({onApply, onReset}: Props) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [overrides, setOverrides] = useState<Record<string, SpendCategory>>({});
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const patch = (id: number, p: Partial<Entry>) => setEntries(list => list.map(e => e.id === id ? {...e, ...p} : e));

  const finish = (entry: Entry, rows: string[][], detected: Detected, source?: SourceKind): Partial<Entry> => {
    if (!detected.ok) return {status: 'manual', rows, detected, message: undefined};
    const parsed = parseRows(entry.name, rows, detected, source);
    if (!parsed.txs.length && !parsed.dropped.length) return {status: 'manual', rows, detected, message: '읽은 결제가 없어요. 날짜·가맹점·금액 열을 직접 골라 주세요.'};
    return {status: 'ok', rows, detected, parsed, source: parsed.source, message: undefined};
  };

  const read = async (entry: Entry, password?: string) => {
    try {
      const sheets = await readSheets(entry.bytes, password);
      const picked = pickSheet(sheets);
      if (!picked || !picked.sheet.rows.length) { patch(entry.id, {status: 'error', message: '표에 내용이 없어요.'}); return; }
      patch(entry.id, finish(entry, picked.sheet.rows, picked.detected));
    } catch (error) {
      if (error instanceof SheetError && (error.code === 'password' || error.code === 'wrong-password')) {
        patch(entry.id, {status: 'password', message: error.code === 'wrong-password' ? '암호가 맞지 않아요. 다시 입력해 주세요.' : undefined});
      } else {
        patch(entry.id, {status: 'error', message: error instanceof SheetError ? error.message : '이 파일은 읽지 못했어요. 엑셀(xlsx·xls)이나 CSV로 받아 올려 주세요.'});
      }
    }
  };

  const addFiles = async (list: FileList | null) => {
    if (!list?.length) return;
    for (const file of Array.from(list)) {
      if (file.size > MAX_BYTES) {
        setEntries(prev => [...prev, {id: ++seq, name: file.name, bytes: new ArrayBuffer(0), status: 'error', message: '30MB보다 큰 파일은 못 읽어요. 기간을 나눠 받아 주세요.'}]);
        continue;
      }
      const entry: Entry = {id: ++seq, name: file.name, bytes: await file.arrayBuffer(), status: 'reading'};
      setEntries(prev => [...prev, entry]);
      void read(entry);
    }
    if (inputRef.current) inputRef.current.value = '';
  };

  const unlock = (entry: Entry, password: string) => {
    patch(entry.id, {status: 'decrypting', message: undefined});
    // 암호 풀기는 1초 가까이 걸려 '푸는 중'이 먼저 그려지도록 한 박자 쉽니다.
    setTimeout(() => void read(entry, password.trim()), 30);
  };

  const setSource = (entry: Entry, source: SourceKind) => {
    if (!entry.rows || !entry.detected) return;
    patch(entry.id, {...finish(entry, entry.rows, entry.detected, source), source});
  };

  const setColumns = (entry: Entry, detected: Detected) => {
    if (!entry.rows) return;
    patch(entry.id, finish(entry, entry.rows, detected, entry.source));
  };

  const remove = (id: number) => setEntries(list => list.filter(e => e.id !== id));

  const merged = useMemo(() => {
    const files = entries.filter(e => e.status === 'ok' && e.parsed).map(e => e.parsed!);
    return files.length ? mergeFiles(files) : null;
  }, [entries]);
  const summary = useMemo(() => merged ? summarize(merged.txs, overrides) : null, [merged, overrides]);

  // 내역이 바뀔 때마다 계산기 금액·비중을 채웁니다. 파일을 모두 빼면 올리기 전 값으로 돌아갑니다.
  const hadSummary = useRef(false);
  useEffect(() => {
    if (summary) { onApply(Math.round(summary.monthly), summary.shares); hadSummary.current = true; }
    else if (hadSummary.current) { onReset(); hadSummary.current = false; }
    // onApply·onReset은 부모가 매번 새로 만들어도 같은 일을 합니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summary]);

  const dropCounts = useMemo(() => {
    const counts = new Map<string, {n: number; amount: number}>();
    for (const d of merged?.dropped ?? []) {
      const label = DROP_LABEL[d.reason];
      if (!label) continue;
      const c = counts.get(label) ?? {n: 0, amount: 0};
      c.n++; c.amount += Math.abs(d.amount);
      counts.set(label, c);
    }
    return [...counts];
  }, [merged]);

  return <div className="su">
    <label className={`su-drop${drag ? ' on' : ''}`}
      onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
      onDrop={e => { e.preventDefault(); setDrag(false); void addFiles(e.dataTransfer.files); }}>
      <Upload aria-hidden="true"/>
      <span><b>이용내역 파일 고르기</b><small>카드사·카카오페이·토스 등 엑셀(xlsx·xls)·CSV, 여러 개 가능</small></span>
      <input ref={inputRef} type="file" multiple accept=".xlsx,.xls,.csv,.tsv,.txt,.htm,.html,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
        onChange={e => void addFiles(e.target.files)}/>
    </label>
    <p className="su-privacy"><Lock aria-hidden="true"/>파일은 이 기기 안에서만 읽고 어디에도 보내지 않아요.</p>

    {entries.length > 0 && <ul className="su-files">
      {entries.map(entry => <li key={entry.id} className={`su-file is-${entry.status}`}>
        <div className="su-file-head">
          <FileSpreadsheet aria-hidden="true"/>
          <span className="su-file-name">{entry.name}</span>
          {entry.status === 'ok' && entry.parsed && <select className="su-source" value={entry.source} aria-label={`${entry.name} 내역 종류`}
            onChange={e => setSource(entry, e.target.value as SourceKind)}>
            {(Object.keys(SOURCE_LABEL) as SourceKind[]).map(k => <option key={k} value={k}>{SOURCE_LABEL[k]}</option>)}
          </select>}
          <button type="button" className="su-x" aria-label={`${entry.name} 빼기`} onClick={() => remove(entry.id)}><X aria-hidden="true"/></button>
        </div>
        <FileStatus entry={entry} onUnlock={pw => unlock(entry, pw)} onColumns={d => setColumns(entry, d)}/>
      </li>)}
    </ul>}

    {summary && merged && <div className="su-sum" role="status">
      <p className="su-sum-main"><b>월 평균 약 {won(Math.round(summary.monthly / 1000) * 1000)}</b>을 계산기에 넣었어요.</p>
      <p className="su-sum-sub">{shortDate(summary.from)}~{shortDate(summary.to)} ({summary.days}일) · {summary.count.toLocaleString('ko-KR')}건 · 합계 {won(summary.total)}
        {merged.matchedPay > 0 && <> · 페이 내역 {merged.matchedPay}건을 카드 결제와 맞춰 한 번만 셌어요</>}</p>
      {summary.days < 25 && <p className="su-sum-sub warn">기간이 한 달보다 짧아 한 달로 보고 계산했어요. 두세 달 내역이면 더 정확해요.</p>}
      {dropCounts.length > 0 && <p className="su-sum-sub">소비에서 뺀 줄: {dropCounts.map(([label, c]) => `${label} ${c.n}건`).join(' · ')}</p>}
      <details className="su-merchants">
        <summary>가맹점별 업종 확인·고치기 <small>{summary.merchants.length}곳</small></summary>
        <ul>
          {summary.merchants.slice(0, 60).map(m => <li key={m.key}>
            <span className="su-m-name">{m.name}<small>{m.count}건 · {won(m.total)}</small></span>
            <select value={m.category} aria-label={`${m.name} 업종`}
              onChange={e => setOverrides(prev => ({...prev, [merchantKey(m.name)]: e.target.value as SpendCategory}))}>
              {CATEGORIES.map(c => <option key={c.id} value={c.id}>{CATEGORY_LABEL[c.id]}</option>)}
            </select>
          </li>)}
        </ul>
        {summary.merchants.length > 60 && <p className="su-sum-sub">결제 금액이 큰 60곳만 보여 줘요.</p>}
      </details>
      <button type="button" className="mc-link" onClick={() => { setEntries([]); setOverrides({}); }}>파일 모두 빼고 원래 값으로</button>
    </div>}
  </div>;
}

function FileStatus({entry, onUnlock, onColumns}: {entry: Entry; onUnlock: (pw: string) => void; onColumns: (d: Detected) => void}) {
  const [pw, setPw] = useState('');
  if (entry.status === 'reading') return <p className="su-file-msg">읽는 중…</p>;
  if (entry.status === 'decrypting') return <p className="su-file-msg">암호 푸는 중…</p>;
  if (entry.status === 'error') return <p className="su-file-msg err">{entry.message}</p>;
  if (entry.status === 'password') return <form className="su-pw" onSubmit={e => { e.preventDefault(); if (pw.trim()) onUnlock(pw); }}>
    <label htmlFor={`su-pw-${entry.id}`}>{entry.message ?? '암호가 걸린 파일이에요. 카카오페이 거래내역서는 보통 생년월일 8자리예요.'}</label>
    <span>
      <input id={`su-pw-${entry.id}`} type="password" inputMode="text" autoComplete="off" value={pw} onChange={e => setPw(e.target.value)} placeholder="예: 19900101"/>
      <button type="submit" className="mc-btn primary">열기</button>
    </span>
  </form>;
  if (entry.status === 'manual') return <ManualColumns entry={entry} onColumns={onColumns}/>;
  const p = entry.parsed!;
  const dates = p.txs.map(t => t.date).sort();
  return <p className="su-file-msg">
    소비 {p.txs.length.toLocaleString('ko-KR')}건{dates.length > 0 && ` · ${shortDate(dates[0])}~${shortDate(dates[dates.length - 1])}`}
    {p.dropped.length > 0 && ` · 뺀 줄 ${p.dropped.length}건`}
  </p>;
}

/** 머리줄을 못 찾은 파일 — 날짜·가맹점·금액 열을 직접 고릅니다 */
function ManualColumns({entry, onColumns}: {entry: Entry; onColumns: (d: Detected) => void}) {
  const rows = entry.rows ?? [];
  const guess = entry.detected && entry.detected.header >= 0 ? entry.detected.header : Math.max(0, rows.findIndex(r => r.filter(Boolean).length >= 3));
  const [header, setHeader] = useState(guess);
  const [map, setMap] = useState(() => ({date: entry.detected?.map.date ?? -1, merchant: entry.detected?.map.merchant ?? -1, amount: entry.detected?.map.amount ?? -1}));
  const head = rows[header] ?? [];
  const sample = rows[header + 1] ?? [];
  const width = Math.max(head.length, sample.length);
  const columns = Array.from({length: width}, (_, i) => ({i, label: `${head[i] || `${i + 1}번째 열`}${sample[i] ? ` (예: ${sample[i].slice(0, 14)})` : ''}`}));
  const ready = map.date >= 0 && map.merchant >= 0 && map.amount >= 0 && new Set([map.date, map.merchant, map.amount]).size === 3;
  const pick = (field: keyof typeof map, label: string) => <label>
    <span>{label}</span>
    <select value={map[field]} onChange={e => setMap(prev => ({...prev, [field]: Number(e.target.value)}))}>
      <option value={-1}>고르기</option>
      {columns.map(c => <option key={c.i} value={c.i}>{c.label}</option>)}
    </select>
  </label>;
  return <div className="su-manual">
    <p className="su-file-msg">{entry.message ?? '열 이름을 알아보지 못했어요. 어느 열이 무엇인지 골라 주세요.'}</p>
    <label>
      <span>열 이름 줄</span>
      <select value={header} onChange={e => { setHeader(Number(e.target.value)); setMap({date: -1, merchant: -1, amount: -1}); }}>
        {rows.slice(0, 30).map((r, i) => <option key={i} value={i}>{i + 1}번째 줄: {r.filter(Boolean).slice(0, 4).join(' · ').slice(0, 40) || '(빈 줄)'}</option>)}
      </select>
    </label>
    {pick('date', '날짜')}
    {pick('merchant', '가맹점')}
    {pick('amount', '금액')}
    <button type="button" className="mc-btn primary" disabled={!ready}
      onClick={() => {
        // 고른 세 열 말고 알아본 칸(취소·국내외·업종 등)은 그대로 쓰되, 고른 열과 겹치거나 입·출금 칸이면 뺍니다.
        const chosen = new Set([map.date, map.merchant, map.amount]);
        const auto = Object.fromEntries(Object.entries(detectColumns([head]).map)
          .filter(([field, col]) => field !== 'out' && field !== 'in' && !chosen.has(col as number)));
        onColumns({header, ok: true, map: {...auto, date: map.date, merchant: map.merchant, amount: map.amount}});
      }}>이 열로 읽기</button>
  </div>;
}
