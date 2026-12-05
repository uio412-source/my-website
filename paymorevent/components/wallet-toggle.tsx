// '내 지갑' 버튼 — 목록 줄·카드 상세에서 한 번에 내 카드에 넣고 빼기 (저장은 lib/my-cards.ts, 내 혜택 화면과 같은 목록)
import {useEffect, useState} from 'react';
import {CircleCheck, Wallet} from 'lucide-react';
import {MINE_KEY, MINE_MAX, toggleMine, useStoredIds} from '@/lib/my-cards';

export function WalletButton({id, family, compact = false, label}: {id: string; family?: string[]; compact?: boolean; label?: string}) {
  const ids = useStoredIds(MINE_KEY);
  const group = family ?? [id];
  const on = ids.some(x => group.includes(x));
  const [full, setFull] = useState(false);
  useEffect(() => { if (!full) return; const timer = setTimeout(() => setFull(false), 1800); return () => clearTimeout(timer); }, [full]);
  const toggle = () => {
    if (on) {
      for (const x of ids.filter(x => group.includes(x))) toggleMine(x);
      return;
    }
    if (!toggleMine(id)) setFull(true);
  };
  const text = full ? `최대 ${MINE_MAX}장` : on ? (label ? `${label} ✓` : '내 카드 ✓') : (label ? `+ ${label}` : '+ 내 카드');
  return <button
    type="button"
    className={'cl-wallet' + (compact ? ' compact' : '') + (on ? ' on' : '')}
    aria-pressed={on}
    title={on ? '내 지갑에서 빼기' : `내 지갑에 담기 (최대 ${MINE_MAX}장)`}
    onClick={toggle}
  >
    {on ? <CircleCheck aria-hidden="true"/> : <Wallet aria-hidden="true"/>}
    <span>{text}</span>
  </button>;
}
