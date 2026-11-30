import {useState} from 'react';
import {Sparkles} from 'lucide-react';
import {eventPath} from '@/lib/catalog-model';
import {cardPath} from '@/lib/card-presentation';
import {suggestionReward, suggestionSpend, type MineSuggestion} from '@/lib/benefit-suggestions';
import {ymd} from '@/lib/mc-text';

export function BenefitSuggestions({items, registered}: {items: MineSuggestion[]; registered: boolean}) {
  const [expanded, setExpanded] = useState(false);
  const sharedEvent = new Set(items.map(x => x.data.eventId)).size < items.length;
  return <section className="my-proposals" aria-labelledby="my-proposals-title">
    <header className="my-proposals-head"><span className="my-proposals-icon"><Sparkles aria-hidden/></span>
      <div><h2 id="my-proposals-title">제안</h2><p>내 카드로 같이 받을 만한 혜택만 골랐어요.</p></div>
    </header>
    {!items.length && <p className="my-proposals-empty">{registered
      ? '지금 등록한 카드로 추천할 만한 조합은 없어요.'
      : '아래에서 내 카드를 등록하면, 받을 만한 조합을 보여드려요.'}</p>}
    {items.length > 0 && <>
      {sharedEvent && <p className="my-proposals-empty">같은 행사의 제안은 결제 카드 선택지예요. 행사 보상을 두 번 받는다는 뜻은 아니에요.</p>}
      <div className="my-proposals-list">
        {(expanded ? items : items.slice(0, 3)).map(({data: d, cards, verifyBrand, stackConfirmed}) =>
          <article className="my-proposal" key={d.id}>
            <p className="my-proposal-card">{cards[0].familyName ?? cards[0].name} · {d.brand}</p>
            <h3>{suggestionSpend(d)}하면 <strong>{suggestionReward(d)}</strong>{stackConfirmed ? ' + 카드 혜택' : ''}</h3>
            <p className="my-proposal-benefit">{d.cardBenefit}</p>
            {verifyBrand && <p className="my-proposal-warn">실물 카드가 {d.brand}인지 확인하세요.</p>}
            {!stackConfirmed && <p className="my-proposal-warn">두 혜택이 함께 적용되는지 결제 전에 확인하세요.</p>}
            <div className="my-proposal-actions"><a href={eventPath(d.eventId)}>이벤트 조건 →</a><a href={cardPath(cards[0].id)}>카드 상세</a><span>~{ymd(d.endsAt)}</span></div>
            <details className="my-proposal-conditions">
              <summary>응모·한도·수수료 확인</summary>
              <ul>{d.conditions.map(condition => <li key={condition}>{condition}</li>)}</ul>
              {d.feeText && <p>{d.feeText}</p>}
              <div className="my-proposal-sources"><a href={d.sources.card}>카드 혜택 원문</a><a href={d.sources.event}>이벤트 원문</a></div>
            </details>
          </article>)}
      </div>
      {items.length > 3 && <button type="button" className="my-more" aria-expanded={expanded} onClick={() => setExpanded(v => !v)}>{expanded ? '제안 접기' : '다른 제안 더 보기'}</button>}
    </>}
  </section>;
}
